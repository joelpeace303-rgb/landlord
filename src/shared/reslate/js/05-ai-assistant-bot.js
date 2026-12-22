        // =========================================================
        // RESLATE AI ASSISTANT BOT (Gemini API + Live App Context)
        // =========================================================
        function toggleReslateBot(forceOpen) {
            const panel = document.getElementById('reslate-bot-panel');
            if (!panel) return;
            const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : panel.classList.contains('hidden');
            if (shouldOpen) {
                panel.classList.remove('hidden');
                const input = document.getElementById('reslate-bot-input');
                if (input) setTimeout(() => input.focus(), 60);
            } else {
                panel.classList.add('hidden');
            }
        }

        function appendBotMessage(role, text, id) {
            const container = document.getElementById('reslate-bot-messages');
            if (!container) return;
            const wrap = document.createElement('div');
            if (id) wrap.id = id;
            const safeText = String(text)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                .replace(/\n/g, '<br>');

            if (role === 'user') {
                wrap.className = 'flex justify-end';
                wrap.innerHTML = `<div class="max-w-[82%] bg-espresso text-white rounded-2xl rounded-tr-sm px-3.5 py-2.5 text-xs leading-relaxed shadow-sm">${safeText}</div>`;
            } else {
                wrap.className = 'flex items-start gap-2.5';
                wrap.innerHTML = `
                    <div class="w-7 h-7 rounded-lg bg-espresso text-gold flex items-center justify-center text-[10px] font-bold shrink-0">AI</div>
                    <div class="max-w-[82%] bg-white border border-black/[0.05] rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-xs text-ink leading-relaxed shadow-sm">${safeText}</div>
                `;
            }
            container.appendChild(wrap);
            container.scrollTop = container.scrollHeight;
        }

        function buildReslateContext() {
            const unpaidUnits = [];
            plotsData.forEach(p => {
                p.units.forEach(u => {
                    if (!u.isPaid && u.status !== 'Available') {
                        unpaidUnits.push(`${u.name} (${p.name}, ${u.tenant}: Ksh ${getUnitTotalDue(u).toLocaleString()})`);
                    }
                });
            });
            const openTickets = maintenanceTickets
                .filter(t => t.status !== 'Resolved')
                .map(t => `${t.id} - ${t.unit}: ${t.category} (${t.priority}, ${t.status}) - ${t.desc}`);
            const helpers = helperContacts.map(h => `${h.name} (${h.category}): ${h.phone} [${h.area}]`);

            return [
                `Active unit: ${currentUnit ? `${currentUnit.name} at ${currentPlot.name} (${currentUnit.tenant}), Balance: Ksh ${getUnitTotalDue(currentUnit).toLocaleString()}, Paid: ${currentUnit.isPaid}` : 'None'}`,
                `Unpaid occupied units (${unpaidUnits.length}): ${unpaidUnits.join('; ') || 'None'}`,
                `Open maintenance tickets (${openTickets.length}): ${openTickets.join('; ') || 'None'}`,
                `Helper contacts: ${helpers.join('; ')}`,
                `Active notices: ${noticesData.map(n => `${n.title} (${n.plot}): ${n.message}`).join('; ')}`
            ].join('\n');
        }

        function sendQuickBotPrompt(promptText) {
            const input = document.getElementById('reslate-bot-input');
            if (!input) return;
            input.value = promptText;
            handleReslateBotSubmit(new Event('submit'));
        }

        async function handleReslateBotSubmit(e) {
            if (e && e.preventDefault) e.preventDefault();
            const input = document.getElementById('reslate-bot-input');
            const sendBtn = document.getElementById('reslate-bot-send-btn');
            if (!input) return;
            const userQuery = input.value.trim();
            if (!userQuery) return;

            input.value = '';
            appendBotMessage('user', userQuery);

            const loadingId = `bot-loading-${Date.now()}`;
            appendBotMessage('bot', 'Thinking...', loadingId);
            if (sendBtn) sendBtn.disabled = true;

            try {
//#if app
                const systemPrompt = `You are Reslate Assistant, a concise, friendly AI helper embedded inside the Reslate Rental Management App (Kenya, currency Ksh). Answer using the live app context below. Keep replies short (1-4 lines max).\n\nLIVE CONTEXT:\n${buildReslateContext()}`;
//#else
                const systemPrompt = `You are RentFlow Assistant, a concise, friendly AI helper embedded inside the RentFlow Rental Management App (Kenya, currency Ksh). Answer using the live app context below. Keep replies short (1-4 lines max).\n\nLIVE CONTEXT:\n${buildReslateContext()}`;
//#endif
                const apiKey = "";
                const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;

                const response = await fetch(apiUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: userQuery }] }],
                        systemInstruction: { parts: [{ text: systemPrompt }] }
                    })
                });
                const result = await response.json();
                const reply = result?.candidates?.[0]?.content?.parts?.[0]?.text || 'I could not generate a response right now. Please try again.';
                const loadingEl = document.getElementById(loadingId);
                if (loadingEl) loadingEl.remove();
                appendBotMessage('bot', reply);
            } catch (err) {
                const loadingEl = document.getElementById(loadingId);
                if (loadingEl) loadingEl.remove();
                appendBotMessage('bot', 'Sorry, I am having trouble connecting right now. Please check your connection and try again.');
            } finally {
                if (sendBtn) sendBtn.disabled = false;
            }
        }
    