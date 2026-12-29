        // ==========================================
        // STEP 3: TENANT TABS & UI UPDATES
        // ==========================================
        function switchTab(tabName) {
            document.querySelectorAll('.portal-tab').forEach(tab => tab.classList.add('hidden'));
            const target = document.getElementById(`tab-${tabName}`);
            if (target) target.classList.remove('hidden');

            const titles = {
                home: ['Welcome back, Tenant', 'Manage your rent, utilities, and residence requests.'],
                bills: ['Bills', 'Detailed breakdown of your monthly charges and utilities.'],
                history: ['Payment History', 'Every rent payment you have made, with M-Pesa receipts.'],
                support: ['Support & Maintenance', 'Report issues directly to your caretaker or reach out by phone.'],
                settings: ['Settings & Preferences', 'Your unit profile and notification controls.']
            };
            document.getElementById('desktop-page-title').textContent = titles[tabName][0];
            const subEl = document.getElementById('desktop-page-subtitle');
            if (subEl) subEl.textContent = titles[tabName][1];

            document.querySelectorAll('.sidebar-nav-btn').forEach(btn => {
                if (btn.dataset.tab === tabName) {
                    btn.className = 'sidebar-nav-btn w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold bg-espresso text-white shadow-sm transition-all';
                } else {
                    btn.className = 'sidebar-nav-btn w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-ink-muted hover:bg-surface hover:text-ink transition-all';
                }
            });

            document.querySelectorAll('.mobile-nav-btn').forEach(btn => {
                if (btn.dataset.tab === tabName) {
                    btn.className = 'mobile-nav-btn flex flex-col items-center gap-1 w-16 text-espresso transition-colors';
                } else {
                    btn.className = 'mobile-nav-btn flex flex-col items-center gap-1 w-16 text-ink-subtle hover:text-ink transition-colors';
                }
            });
        }

        function updateRentUI() {
            const amountEl = document.getElementById('rent-amount-display');
            const badgeEl = document.getElementById('rent-status-badge');
            const btnEl = document.getElementById('pay-rent-primary-btn');
            const totalDue = getUnitTotalDue(currentUnit);

            if (rentPaid || totalDue === 0) {
                if (amountEl) amountEl.textContent = 'Ksh 0';
                if (badgeEl) {
                    badgeEl.textContent = 'Paid';
                    badgeEl.className = 'text-[11px] font-semibold px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-200 shrink-0';
                }
                if (btnEl) {
                    btnEl.innerHTML = '<span>Rent Paid</span>' + checkCircleIconSVG;
                }
            } else {
                if (amountEl) amountEl.textContent = `Ksh ${totalDue.toLocaleString()}`;
                if (badgeEl) {
                    badgeEl.textContent = 'Due ' + (currentUnit._due || 'soon');
                    badgeEl.className = 'text-[11px] font-semibold px-3 py-1 rounded-full bg-gold/20 text-[#F3D999] shrink-0';
                }
                if (btnEl) {
                    btnEl.innerHTML = '<span>Pay Rent (M-Pesa)</span><svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"/></svg>';
                }
            }
        }

        function parsePaymentDate(dateStr) {
            if (!dateStr) return 0;
            const mainPart = String(dateStr).split('•')[0].trim();
            const ts = Date.parse(mainPart);
            return Number.isNaN(ts) ? 0 : ts;
        }

        function toDateInputValue(timestamp) {
            if (!timestamp) return '';
            const d = new Date(timestamp);
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${y}-${m}-${day}`;
        }

        function clearPaymentHistoryDateFilter() {
            const input = document.getElementById('payment-history-date-filter');
            if (input) input.value = '';
            renderPaymentHistory();
        }

        function renderPaymentHistory() {
            const body = document.getElementById('payment-history-list');
            if (!body) return;
            const dateInput = document.getElementById('payment-history-date-filter');
            const clearBtn = document.getElementById('payment-history-clear-date');
            const selectedDate = dateInput ? dateInput.value : '';
            if (clearBtn) clearBtn.classList.toggle('hidden', !selectedDate);

            const homeCount = document.getElementById('home-receipt-count');
            if (homeCount) homeCount.textContent = `${paymentHistory.length} receipts`;

            const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
            const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
            const FULL = ['January','February','March','April','May','June','July','August','September','October','November','December'];
            const pad = (n) => String(n).padStart(2, '0');
            const plotName = (typeof currentPlot !== 'undefined' && currentPlot && currentPlot.name) ? currentPlot.name : '';
            const unitName = (currentUnit && currentUnit.name) || '';
            const unitNo = String(unitName).replace(/^Unit\s+/i, '');
            const acct = (currentUnit && currentUnit.acct) || (`U${unitNo}-${plotName.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase()}`);
            const dueDay = parseInt(currentUnit && (currentUnit.due || currentUnit._due), 10) || 5;

            const eye = document.getElementById('payment-history-eyebrow');
            if (eye) eye.textContent = `${plotName}${plotName ? ' \u2022 ' : ''}${unitName}`;

            const sorted = [...paymentHistory].sort((a, b) => parsePaymentDate(b.date) - parsePaymentDate(a.date));
            const filtered = selectedDate
                ? sorted.filter(item => toDateInputValue(parsePaymentDate(item.date)) === selectedDate)
                : sorted;

            const cnt = document.getElementById('payment-history-count');
            if (cnt) cnt.textContent = filtered.length;

            if (!filtered.length) {
                body.innerHTML = `<tr><td colspan="8" class="phx-empty">${selectedDate
                    ? `No payments found on ${esc(selectedDate)} for ${esc(unitName)}. <button type="button" onclick="clearPaymentHistoryDateFilter()" class="phx-clr">Show all</button>`
                    : `No payments recorded yet for ${esc(unitName)}.`}</td></tr>`;
                return;
            }

            body.innerHTML = filtered.map(item => {
                const paidTs = parsePaymentDate(item.date);
                const pd = paidTs ? new Date(paidTs) : null;
                const my = String(item.title || '').match(/(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})/i);
                let mi = my ? FULL.findIndex(m => m.toLowerCase() === my[1].toLowerCase()) : (pd ? pd.getMonth() : -1);
                let yr = my ? my[2] : (pd ? pd.getFullYear() : '');
                const period = mi >= 0 ? `${FULL[mi]} ${yr} Rent` : String(item.title || 'Rent').replace(/\s*&\s*Utilities/i, '').replace(/\s*\(.*\)\s*$/, '');
                const dueTxt = mi >= 0 ? `${pad(dueDay)} ${MON[mi]} ${yr}` : '\u2014';
                const paidTxt = pd ? `Paid: ${pad(pd.getDate())} ${MON[pd.getMonth()]} ${pd.getFullYear()}` : '';
                const amount = Number(item.amount) || 0;
                const due = Number(item.due) || amount;
                const pct = due ? Math.min(100, Math.round(amount * 100 / due)) : 100;
                const partial = amount < due;
                return `<tr>
                    <td class="phx-per">${esc(period)}</td>
                    <td class="phx-soft">${esc(plotName || '\u2014')}</td>
                    <td>${esc(unitName)}</td>
                    <td><span class="phx-acct">${esc(acct)}</span></td>
                    <td><div class="phx-d">${esc(dueTxt)}</div>${paidTxt ? `<small>${esc(paidTxt)}</small>` : ''}</td>
                    <td class="phx-soft">Ksh ${due.toLocaleString()}</td>
                    <td><b class="phx-pd">Ksh ${amount.toLocaleString()}</b><div class="phx-bar"><i class="${partial ? 'partial' : ''}" style="width:${pct}%"></i></div></td>
                    <td class="phx-st"><span class="phx-chip ${partial ? 'partial' : ''}"><i></i>${partial ? 'Partial' : 'Paid'}</span></td>
                </tr>`;
            }).join('');
        }

        function renderTickets() {
            const container = document.getElementById('tickets-list');
            const homeSub = document.getElementById('home-maintenance-sub');
            const displayTickets = maintenanceTickets.filter(t =>
                t.plotId === currentPlot.id &&
                (t.unitId === currentUnit.id || (!t.unitId && t.unit && t.unit.startsWith(currentUnit.name)))
            );

            if (!container) { if (homeSub) { const n = displayTickets.filter(t => t.status !== 'Resolved').length; homeSub.textContent = n ? `${n} active ticket${n > 1 ? 's' : ''}` : 'Report an issue'; } return; }
            if (homeSub) {
                const openCount = displayTickets.filter(t => t.status !== 'Resolved').length;
                homeSub.textContent = openCount ? `${openCount} active ticket${openCount > 1 ? 's' : ''}` : 'Report an issue';
            }

            if (!displayTickets.length) {
                container.innerHTML = `<div class="text-xs text-ink-subtle">No open tickets for ${currentUnit.name}.</div>`;
                return;
            }
            container.innerHTML = displayTickets.map(t => {
                const badgeClass = t.status === 'Resolved'
                    ? 'bg-emerald-50 text-emerald-700'
                    : t.status === 'In Progress'
                        ? 'bg-gold-soft text-[#8C6D23]'
                        : 'bg-red-50 text-red-700';
                return `
                    <div class="p-5 sm:p-6 rounded-2xl bg-surface">
                        <div class="flex items-center justify-between mb-1.5">
                            <span class="text-xs sm:text-sm font-bold text-ink">${t.category}</span>
                            <span class="text-[10px] font-semibold px-2.5 py-0.5 rounded-full ${badgeClass}">${t.status}</span>
                        </div>
                        <p class="text-xs sm:text-sm text-ink-muted leading-relaxed">${t.desc}</p>
                        ${t.caretakerNote ? `<p class="text-[11px] text-espresso bg-white/80 rounded-lg px-2.5 py-1.5 mt-2 border border-black/[0.04]"><strong>Caretaker:</strong> ${t.caretakerNote}</p>` : ''}
                        <div class="text-[10px] text-ink-subtle mt-2">${t.id} • Priority: ${t.priority || 'Normal'}</div>
                    </div>
                `;
            }).join('');
        }

        function handleSupportFormSubmit(e) {
            e.preventDefault();
            const category = document.getElementById('support-category').value;
            const priority = document.getElementById('support-priority').value;
            const desc = document.getElementById('support-description').value.trim();
            if (!desc) return;

            maintenanceTickets.unshift({
                id: `TKT-${Math.floor(105 + Math.random() * 890)}`,
                plotId: currentPlot.id,
                unitId: currentUnit.id,
                unit: `${currentUnit.name} • ${currentPlot.name}`,
                category,
                priority,
                desc,
                status: 'Open',
                caretakerNote: ''
            });
            activityFeed.unshift({
                type: 'ticket',
                plotId: currentPlot.id,
                title: `New Ticket • ${currentUnit.name} (${currentPlot.shortName || currentPlot.name})`,
                sub: `${category}: ${desc}`,
                amount: priority,
                time: 'Just now'
            });
            document.getElementById('support-description').value = '';
            saveAppState();
            renderTickets();
            renderCaretakerKPIs();
            renderCaretakerAttention();
            renderCaretakerActivity();
            renderCaretakerTickets();
            showToast('Maintenance ticket submitted.');
        }

        function renderCaretakerPlotFilters() {
            const overviewFilters = document.getElementById('caretaker-overview-filters');
            const plotFilters = document.getElementById('caretaker-plot-filters');
            const options = [
                { id: 'all', label: 'All Estates' },
                ...plotsData.map(p => ({ id: p.id, label: p.name }))
            ];
            const cnt = p => (p.units || []).filter(u => u.status !== 'Available').length;
            const cols = {};
            try { const LL = parent.eval('DATA').landlords || []; LL.forEach(L => (L.plots || []).forEach(q => { try { cols[String(q.id)] = parent.plotColor(L, q.id); } catch (e) {} })); } catch (e) {}
            const html = options.map(opt => {
                const active = caretakerPlotFilter === opt.id;
                const n = opt.id === 'all' ? plotsData.reduce((a, p) => a + cnt(p), 0) : cnt(plotsData.find(p => p.id === opt.id) || {});
                const col = cols[String(opt.id)];
                return `<button type="button" onclick="setCaretakerPlotFilter('${opt.id}')" class="cp-tab${active ? ' on' : ''}"${col ? ` style="--pc:${col}"` : ''}><i></i>${opt.label}<em>${n}</em></button>`;
            }).join('');
            ['caretaker-overview-filters', 'caretaker-plot-filters', 'caretaker-rent-plot-filters'].forEach(id => { const e = document.getElementById(id); if (e) { e.classList.add('cp-tabs'); e.classList.remove('flex-wrap'); } });
            if (overviewFilters) overviewFilters.innerHTML = html;
            if (plotFilters) plotFilters.innerHTML = html;
            const rentPlotFilters = document.getElementById('caretaker-rent-plot-filters');
            if (rentPlotFilters) rentPlotFilters.innerHTML = html;
        }

        function setCaretakerRentStatusFilter(status) {
            caretakerRentStatusFilter = status;
            renderCaretakerRent();
        }

        function renderCaretakerRent() {
            const listEl = document.getElementById('caretaker-rent-list');
            const statusFiltersEl = document.getElementById('caretaker-rent-status-filters');
            const countEl = document.getElementById('rent-tab-count');
            const collectedEl = document.getElementById('rent-tab-collected');
            const collectedSubEl = document.getElementById('rent-tab-collected-sub');
            const pendingEl = document.getElementById('rent-tab-pending');
            const pendingSubEl = document.getElementById('rent-tab-pending-sub');
            const rateEl = document.getElementById('rent-tab-rate');
            const rateBarEl = document.getElementById('rent-tab-rate-bar');
            if (!listEl) return;

            if (statusFiltersEl) {
                statusFiltersEl.innerHTML = ['All', 'Pending', 'Paid'].map(st => {
                    const active = caretakerRentStatusFilter === st;
                    return `
                        <button
                            type="button"
                            onclick="setCaretakerRentStatusFilter('${st}')"
                            class="px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all active:scale-95 ${active ? 'bg-espresso text-white shadow-sm' : 'bg-white text-ink-muted border border-black/[0.06] hover:text-ink'}"
                        >
                            ${st}
                        </button>
                    `;
                }).join('');
            }

            const targetPlots = caretakerPlotFilter === 'all'
                ? plotsData
                : plotsData.filter(p => p.id === caretakerPlotFilter);

            let collected = 0;
            let pending = 0;
            let paidCount = 0;
            let pendingCount = 0;
            const rows = [];

            targetPlots.forEach(plot => {
                plot.units.forEach(unit => {
                    if (unit.status === 'Available') return;
                    const rent = Number(unit.rent || 0);
                    const util = Number(unit.water || 0) + Number(unit.serviceFee || 0);
                    const gross = rent + util;

                    if (unit.isPaid) {
                        collected += gross;
                        paidCount += 1;
                    } else {
                        pending += gross;
                        pendingCount += 1;
                    }

                    if (caretakerRentStatusFilter === 'Paid' && !unit.isPaid) return;
                    if (caretakerRentStatusFilter === 'Pending' && unit.isPaid) return;

                    rows.push({ plot, unit, rent, util, gross });
                });
            });

            const totalOccupied = paidCount + pendingCount;
            const rate = totalOccupied > 0 ? Math.round((paidCount / totalOccupied) * 100) : 100;

            if (collectedEl) collectedEl.textContent = `Ksh ${collected.toLocaleString()}`;
            if (collectedSubEl) collectedSubEl.textContent = `${paidCount} paid ${paidCount === 1 ? 'unit' : 'units'}`;
            if (pendingEl) pendingEl.textContent = `Ksh ${pending.toLocaleString()}`;
            if (pendingSubEl) pendingSubEl.textContent = `${pendingCount} unpaid ${pendingCount === 1 ? 'unit' : 'units'}`;
            if (rateEl) rateEl.textContent = `${rate}%`;
            if (rateBarEl) rateBarEl.style.width = `${rate}%`;
            if (countEl) countEl.textContent = `${rows.length} ${rows.length === 1 ? 'unit' : 'units'}`;

            if (!rows.length) {
                listEl.innerHTML = `<div class="p-8 text-center text-xs sm:text-sm text-ink-subtle">No occupied units match the selected filter.</div>`;
                return;
            }

            listEl.innerHTML = rows.map(({ plot, unit, rent, util, gross }) => `
                <div class="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-surface/40 transition-colors">
                    <div class="flex items-center gap-3.5 min-w-0">
                        <div class="w-10 h-10 rounded-full ${unit.isPaid ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'} flex items-center justify-center shrink-0">
                            ${unit.isPaid
                                ? '<svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>'
                                : '<svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>'}
                        </div>
                        <div class="min-w-0">
                            <div class="flex items-center gap-2 flex-wrap">
                                <span class="text-sm font-bold text-ink truncate">${unit.name} • ${plot.name}</span>
                                <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full ${unit.isPaid ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}">${unit.isPaid ? 'Paid' : 'Pending'}</span>
                            </div>
                            <div class="text-xs text-ink-muted truncate mt-0.5">${unit.tenant} • Rent Ksh ${rent.toLocaleString()} + Utilities Ksh ${util.toLocaleString()}</div>
                        </div>
                    </div>
                    <div class="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <span class="text-sm font-bold ${unit.isPaid ? 'text-emerald-700' : 'text-ink'} tabular-nums">Ksh ${gross.toLocaleString()}</span>
                        <button
                            type="button"
                            onclick="toggleUnitPaid('${plot.id}', '${unit.id}')"
                            class="px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all active:scale-95 ${unit.isPaid ? 'bg-surface hover:bg-[#EAE7E0] text-ink-muted' : 'bg-espresso hover:bg-espresso-hover text-white'}"
                        >
                            ${unit.isPaid ? 'Mark Pending' : 'Mark Paid'}
                        </button>
                    </div>
                </div>
            `).join('');
        }

        function openAddHelperModal() {
            const card = document.getElementById('modal-card');
            card.innerHTML = `
                <div class="flex items-center justify-between mb-5">
                    <h3 class="text-lg font-bold text-ink">Add Helper Contact</h3>
                    <button onclick="closeModal()" class="w-8 h-8 rounded-full bg-surface flex items-center justify-center text-ink-muted hover:text-ink">${closeIconSVG}</button>
                </div>
                <form onsubmit="submitAddHelper(event)" class="space-y-4">
                    <div>
                        <label class="block text-xs font-semibold text-ink-muted mb-1.5">Full Name</label>
                        <input id="helper-name-input" required type="text" placeholder="e.g. Samuel Kimani" class="w-full px-4 py-3 rounded-xl bg-surface text-sm text-ink focus:outline-none focus:ring-2 focus:ring-espresso/15">
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block text-xs font-semibold text-ink-muted mb-1.5">Category</label>
                            <select id="helper-category-input" class="w-full px-4 py-3 rounded-xl bg-surface text-sm font-medium text-ink focus:outline-none">
                                <option value="Plumbers">Plumbers</option>
                                <option value="Electricians">Electricians</option>
                                <option value="Security">Security</option>
                                <option value="Cleaning">Cleaning</option>
                                <option value="General">General</option>
                            </select>
                        </div>
                        <div>
                            <label class="block text-xs font-semibold text-ink-muted mb-1.5">Phone Number</label>
                            <input id="helper-phone-input" required type="tel" placeholder="+254 7XX XXX XXX" class="w-full px-4 py-3 rounded-xl bg-surface text-sm text-ink focus:outline-none focus:ring-2 focus:ring-espresso/15">
                        </div>
                    </div>
                    <div>
                        <label class="block text-xs font-semibold text-ink-muted mb-1.5">Assigned Area / Estate</label>
                        <select id="helper-area-input" class="w-full px-4 py-3 rounded-xl bg-surface text-sm font-medium text-ink focus:outline-none">
                            <option value="All Estates">All Estates</option>
                            <option value="Ken Estate">Ken Estate</option>
                            <option value="Jogo Estate">Jogo Estate</option>
                            <option value="Wek Estate">Wek Estate</option>
                            <option value="Ondu Estate">Ondu Estate</option>
                        </select>
                    </div>
                    <div>
                        <label class="block text-xs font-semibold text-ink-muted mb-1.5">Notes (Optional)</label>
                        <input id="helper-note-input" type="text" placeholder="e.g. Available 8am–6pm for emergencies" class="w-full px-4 py-3 rounded-xl bg-surface text-sm text-ink focus:outline-none focus:ring-2 focus:ring-espresso/15">
                    </div>
                    <button type="submit" class="w-full py-3.5 rounded-2xl bg-espresso hover:bg-espresso-hover text-white text-sm font-semibold transition-all">
                        Save Helper Contact
                    </button>
                </form>
            `;
            document.getElementById('modal-overlay').classList.remove('hidden');
        }

        function submitAddHelper(e) {
            e.preventDefault();
            const name = document.getElementById('helper-name-input').value.trim();
            const category = document.getElementById('helper-category-input').value;
            const phone = document.getElementById('helper-phone-input').value.trim();
            const area = document.getElementById('helper-area-input').value;
            const note = document.getElementById('helper-note-input').value.trim();
            if (!name || !phone) return;
            helperContacts.unshift({ id: `HLP-${Date.now()}`, name, category, phone, area, note });
            saveAppState();
            renderCaretakerHelpers();
            renderTenantHelpers();
            closeModal();
            showToast(`${name} added to Helper Contacts.`);
        }

        function renderCaretakerActiveEstateBanner() {
            const banner = document.getElementById('caretaker-active-estate-banner');
            const hint = document.getElementById('overview-filter-hint');
            if (!banner) return;
            const targetPlots = caretakerPlotFilter === 'all' ? plotsData : plotsData.filter(p => p.id === caretakerPlotFilter);
            const activeName = caretakerPlotFilter === 'all' ? `All ${plotsData.length} Estates Combined` : (targetPlots[0]?.name || 'Selected Estate');
            if (hint) hint.textContent = caretakerPlotFilter === 'all' ? `Viewing portfolio across ${plotsData.length} estates` : `Filtered to ${activeName}`;

            let expected = 0, collected = 0, occupied = 0, totalUnits = 0;
            targetPlots.forEach(p => p.units.forEach(u => {
                totalUnits++;
                if (u.status !== 'Available') {
                    occupied++;
                    const gross = Number(u.rent || 0) + Number(u.water || 0) + Number(u.serviceFee || 0);
                    expected += gross;
                    if (u.isPaid) collected += gross;
                }
            }));
            const pct = expected > 0 ? Math.round((collected / expected) * 100) : 100;
            const paidN = targetPlots.reduce((a,p)=>a+p.units.filter(u=>u.status!=='Available'&&u.isPaid).length,0);
            const pendN = Math.max(0, occupied - paidN), vacN = Math.max(0, totalUnits - occupied);
            const C = 263.9, dash = (pct/100*C).toFixed(1);
            banner.innerHTML = `
                <div class="ovh">
                    <div class="ovh-ring">
                        <svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="ovg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5CE0A8"/><stop offset="1" stop-color="#2FA7C9"/></linearGradient></defs>
                            <circle class="bg" cx="50" cy="50" r="42"/><circle class="fg" cx="50" cy="50" r="42" stroke-dasharray="${dash} ${C}" transform="rotate(-90 50 50)"/></svg>
                        <div><b>${pct}<i>%</i></b><span>collected</span></div>
                    </div>
                    <div class="ovh-main">
                        <div class="ovh-name">${activeName}</div>
                        <div class="ovh-amt"><b>Ksh ${collected.toLocaleString()}</b> of Ksh ${expected.toLocaleString()} expected &middot; ${occupied} of ${totalUnits} units occupied</div>
                        <div class="ovh-seg">${paidN?`<i class="p" style="flex:${paidN}"></i>`:''}${pendN?`<i class="a" style="flex:${pendN}"></i>`:''}${vacN?`<i class="v" style="flex:${vacN}"></i>`:''}</div>
                        <div class="ovh-leg"><span><i class="p"></i>${paidN} paid</span><span><i class="a"></i>${pendN} pending</span><span><i class="v"></i>${vacN} vacant</span></div>
                    </div>
                    <button type="button" onclick="openShareLinkModal()" class="ovh-share">Share Tenant Link</button>
                </div>
            `;
        }

                /* ---- Tenants, Past tenants and Payout breakdown (same pages the landlord has) ---- */
        let evTenQ = '', evTenF = 'all', evPastQ = '', evNavDone = false;
        const evEsc = x => String(x == null ? '' : x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
        const evK = n => 'KSh ' + Math.round(Number(n) || 0).toLocaleString();
        const evIni = n => String(n || '?').split(/\s+/).slice(0, 2).map(w => w.charAt(0)).join('').toUpperCase();
        const evPh = p => { p = String(p || '').replace(/[^0-9+]/g, ''); if (!p) return ''; if (p[0] === '+') return p.slice(1); if (p.indexOf('254') === 0) return p; if (p[0] === '0') return '254' + p.slice(1); return p; };
        const EV_ICO = {
            tenants: '<path stroke-linecap="round" stroke-linejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z"/>',
            past: '<path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0M17.5 12.5l3 3m0 0l-3 3m3-3h-5"/>',
            payout: '<path stroke-linecap="round" stroke-linejoin="round" d="M10.5 6a7.5 7.5 0 107.5 7.5h-7.5V6z"/><path stroke-linecap="round" stroke-linejoin="round" d="M13.5 10.5H21A7.5 7.5 0 0013.5 3v7.5z"/>'
        };
        const EV_TABS = [['tenants', 'Tenants', 'Tenants'], ['past', 'Past tenants', 'Past']];
        function evBuildNav() {
            if (evNavDone) return; evNavDone = true;
            const CFG = window.__RS_CFG || {};
            if (CFG.full === false) return;
            const main = (document.getElementById('ctab-overview') || {}).parentElement;
            const sb = document.querySelector('.caretaker-sidebar-btn[data-ctab="rent"]');
            const mb = document.querySelector('.caretaker-mobile-btn[data-ctab="rent"]');
            let sAnchor = sb, mAnchor = mb;
            EV_TABS.forEach(([id, label, short]) => {
                const svg = `<svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24">${EV_ICO[id]}</svg>`;
                if (sAnchor) { const b = document.createElement('button'); b.setAttribute('onclick', `switchCaretakerTab('${id}')`); b.dataset.ctab = id; b.className = sb.className; b.innerHTML = svg + label; sAnchor.after(b); sAnchor = b; }
                if (mAnchor) { const b = document.createElement('button'); b.setAttribute('onclick', `switchCaretakerTab('${id}')`); b.dataset.ctab = id; b.className = mb.className; b.innerHTML = svg + `<span class="text-[10px] font-semibold">${short}</span>`; mAnchor.after(b); mAnchor = b; }
                if (main) { const d = document.createElement('div'); d.id = 'ctab-' + id; d.className = 'caretaker-tab hidden animate-fade-up ev-page'; main.appendChild(d); }
            });
            if (mb && mb.parentElement) mb.parentElement.classList.add('ev-mnav');
        }
        /* the agent or landlord can lock jobs for the caretaker: hide what is locked, and never land on it */
        const EV_NEED = { overview: 'rent', plots: 'rent', rent: 'rent', tenants: 'rent', payout: 'rent', expenses: 'expenses', maintenance: 'requests', notices: 'requests', helpers: 'requests' };
        const EV_ORDER = ['overview', 'plots', 'rent', 'tenants', 'expenses', 'past', 'maintenance', 'notices', 'helpers'];
        function evCan(tab) {
            const P = (window.__RS_CFG || {}).perm; if (!P) return true;
            if (tab === 'past') return !!(P.rent || P.moveout);
            const k = EV_NEED[tab]; return !k || !!P[k];
        }
        function evApplyPerm() {
            const P = (window.__RS_CFG || {}).perm; if (!P) return;
            document.querySelectorAll('[data-ctab]').forEach(b => { if (!evCan(b.dataset.ctab)) b.style.display = 'none'; });
            document.querySelectorAll('[data-ct-extra="signups"]').forEach(b => { if (!evCan('tenants')) b.style.display = 'none'; });
            document.querySelectorAll('button[onclick*="openRecordExpenseModal"]').forEach(b => { if (!P.expenses) b.style.display = 'none'; });
            document.querySelectorAll('button[onclick*="openAddUnitModal"]').forEach(b => { if (!P.rent) b.style.display = 'none'; });
            const cur = document.querySelector('.caretaker-tab:not(.hidden)'), id = cur && cur.id.replace('ctab-', '');
            if (!id || !evCan(id)) { const f = EV_ORDER.find(evCan); if (f) switchCaretakerTab(f); }
        }
        function evRenderTab(t) {
            if (t === 'tenants') evTenants(); else if (t === 'past') evPast(); else if (t === 'payout') evPayout();
        }
        function evTenantList() {
            const out = [];
            plotsData.forEach(p => (p.units || []).forEach(u => {
                if (u.status === 'Available') return;
                const gross = Number(u.rent || 0) + Number(u.water || 0) + Number(u.serviceFee || 0);
                const paid = u.isPaid ? gross : (Number(u._bal) > 0 ? Math.max(0, gross - Number(u._bal)) : 0);
                out.push({ name: u.tenant || 'Tenant', unit: String(u.name || '').replace(/^Unit\s+/i, ''), plot: p.name, phone: u.phone || '', rent: gross, paid, bal: Math.max(0, gross - paid), st: u.isPaid ? 'paid' : paid > 0 ? 'partial' : 'overdue', dep: Number(u.dep || 0), due: u._due || '', since: u.since || '', depOn: u.depOn || '' });
            }));
            return out;
        }
        let evTenP = 'all';
        const evPlotCol = ['#2E6B62', '#B5834A', '#5B7FD6', '#A05BC4', '#D9822B'];
        function evSince(txt) {
            const MON = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
            const m = /^([A-Za-z]{3})[a-z]*\.?\s+(\d{4})$/.exec(String(txt || '').trim()); if (!m || MON[m[1].toLowerCase()] === undefined) return '';
            const now = new Date(), months = (now.getFullYear() - (+m[2])) * 12 + (now.getMonth() - MON[m[1].toLowerCase()]); if (months < 0) return '';
            const y = Math.floor(months / 12), mo = months % 12; let r = (y ? y + (y === 1 ? ' yr' : ' yrs') : '') + (y && mo ? ' ' : '') + (mo ? mo + (mo === 1 ? ' mo' : ' mos') : '');
            return r || 'This month';
        }
        function evTenants() {
            const el = document.getElementById('ctab-tenants'); if (!el) return;
            const all = evTenantList(), plots = [];
            all.forEach(t => { if (plots.indexOf(t.plot) < 0) plots.push(t.plot); });
            const multi = plots.length > 1, col = p => evPlotCol[Math.max(0, plots.indexOf(p)) % evPlotCol.length];
            if (evTenP !== 'all' && plots.indexOf(evTenP) < 0) evTenP = 'all';
            const subEl = document.getElementById('caretaker-page-subtitle'), ttl = document.getElementById('caretaker-page-title');
            if (subEl && ttl && ttl.textContent === 'Tenants') subEl.textContent = all.length + ' tenant' + (all.length === 1 ? '' : 's') + ' \u00b7 who they are, when they moved in and their deposit';
            const chips = multi ? `<div class="evt-chips" id="evt-chips"><button type="button" class="evt-chip${evTenP === 'all' ? ' on' : ''}" data-p="all">All plots<em>${all.length}</em></button>${plots.map(p => `<button type="button" class="evt-chip${evTenP === p ? ' on' : ''}" data-p="${evEsc(p)}">${evEsc(p)}<em>${all.filter(t => t.plot === p).length}</em></button>`).join('')}</div>` : '';
            el.innerHTML = `<div class="evt-panel"><div class="evt-head"><span>Tenants</span><span class="evt-count" id="evt-count">0</span></div>
                <div class="evt-tools">${chips}<input id="ev-tq" class="evt-q" type="search" placeholder="Search name, house or phone" value="${evEsc(evTenQ)}"></div>
                <div class="evt-wrap"><table class="evt-t"><thead><tr><th>Tenant</th><th>House</th>${multi ? '<th>Plot</th>' : ''}<th>Phone</th><th>Moved in</th><th>Deposit</th></tr></thead><tbody id="evt-rows"></tbody></table></div></div>`;
            const paint = () => {
                const s = evTenQ.trim().toLowerCase();
                const r = all.filter(t => (evTenP === 'all' || t.plot === evTenP) && (!s || (t.name + ' ' + t.unit + ' ' + (t.phone || '')).toLowerCase().includes(s)));
                el.querySelector('#evt-count').textContent = r.length;
                const tb = el.querySelector('#evt-rows');
                if (!r.length) { tb.innerHTML = `<tr><td colspan="${multi ? 6 : 5}"><div class="evt-empty">${all.length ? 'No tenants to show.' : 'Tenants appear here once they are added to a unit.'}</div></td></tr>`; return; }
                tb.innerHTML = r.map(t => {
                    const since = t.since || '', ago = evSince(since), c = col(t.plot);
                    const dep = t.dep > 0 ? `<span class="evt-dep">${evK(t.dep)}</span>${t.depOn && t.depOn !== '\u2014' ? `<span class="evt-sub">Paid ${evEsc(t.depOn)}</span>` : ''}` : '<span class="evt-nodep">No deposit</span>';
                    return `<tr class="evt-row" data-st="${t.st}"><td><span class="evt-av" style="--c:${c}">${evEsc(evIni(t.name))}</span><span class="evt-nm">${evEsc(t.name)}</span></td>
                        <td><span class="evt-hs">${evEsc(t.unit)}</span></td>
                        ${multi ? `<td><span class="evt-pill"><i style="background:${c}"></i>${evEsc(t.plot)}</span></td>` : ''}
                        <td>${t.phone ? evEsc(t.phone) : '<span class="evt-none">Not added</span>'}</td>
                        <td>${since ? evEsc(since) : '\u2014'}${ago ? `<span class="evt-sub">${ago}</span>` : ''}</td>
                        <td>${dep}</td></tr>`;
                }).join('');
            };
            paint();
            el.querySelector('#ev-tq').oninput = e => { evTenQ = e.target.value; paint(); };
            el.querySelectorAll('#evt-chips .evt-chip').forEach(bn => bn.onclick = () => { evTenP = bn.dataset.p; el.querySelectorAll('#evt-chips .evt-chip').forEach(x => x.classList.toggle('on', x === bn)); paint(); });
        }
        function evPast() {
            const el = document.getElementById('ctab-past'); if (!el) return;
            const all = (window.__RS_STATE && window.__RS_STATE.past) || [];
            const tot = all.reduce((a, x) => a + (+x.paid || 0), 0), ref = all.reduce((a, x) => a + (+x.refund || 0), 0);
            const avg = all.length ? Math.round(all.reduce((a, x) => a + (+x.ontime || 0), 0) / all.length) : 0;
            el.innerHTML = `<div class="ev-ph"><h2 class="ev-h2">Past tenants</h2><p class="ev-p">Everyone who has moved out, with a PDF analysis of the whole tenancy.</p></div>
                <div class="ev-stats"><div><small>Past tenants</small><b>${all.length}</b></div><div><small>Rent they paid</small><b>${evK(tot)}</b></div><div><small>Average on-time</small><b>${avg}%</b></div><div><small>Deposits refunded</small><b>${evK(ref)}</b></div></div>
                <div class="ev-bar2"><input id="ev-pq" class="ev-search" type="search" placeholder="Search name, unit or property" value="${evEsc(evPastQ)}"></div><div id="ev-plist" class="ev-list"></div>`;
            const paint = () => {
                const s = evPastQ.trim().toLowerCase(), L = el.querySelector('#ev-plist');
                const r = all.filter(x => !s || (x.name + ' ' + x.unit + ' ' + x.plot).toLowerCase().includes(s));
                if (!r.length) { L.innerHTML = `<div class="ev-empty"><b>${all.length ? 'No match' : 'No past tenants yet'}</b>${all.length ? 'Try another name or unit.' : 'Once a tenant is signed out, they appear here with their full payment history and a PDF analysis.'}</div>`; return; }
                L.innerHTML = r.map((x, n) => `<div class="ev-card"><div class="ev-row1"><span class="ev-av paid">${evEsc(evIni(x.name))}</span><div class="ev-who"><b>${evEsc(x.name)}</b><small>Unit ${evEsc(x.unit)} &middot; ${evEsc(x.plot)}</small></div><span class="ev-st ${x.ontime >= 80 ? 'paid' : x.ontime >= 50 ? 'partial' : 'overdue'}">${evEsc(x.grade)}</span></div>
                    <div class="ev-m"><div><small>Moved out</small><b>${evEsc(x.out)}</b></div><div><small>On time</small><b>${x.ontime}%</b></div><div><small>Paid</small><b>${evK(x.paid)}</b></div></div>
                    <div class="ev-acts"><button type="button" class="ev-btn pri" data-i="${x.i}" data-j="${evEsc(x.j)}">View PDF analysis</button></div></div>`).join('');
                L.querySelectorAll('[data-i]').forEach(b => b.onclick = () => evPastPdf(b.dataset.i, b.dataset.j));
            };
            paint();
            el.querySelector('#ev-pq').oninput = e => { evPastQ = e.target.value; paint(); };
        }
        function evPastPdf(i, j) {
            let html = '';
            try { html = window.parent.rfPastReportHTML(+i, j) || ''; } catch (e) { }
            if (!html) { try { showToast('Could not open the analysis'); } catch (e) { } return; }
            const old = document.getElementById('ev-pdf'); if (old) old.remove();
            const o = document.createElement('div'); o.id = 'ev-pdf';
            o.innerHTML = '<div class="ev-sheet"><div class="ev-sh"><b>Tenancy analysis</b><button type="button" class="ev-btn pri" id="ev-pdf-save">Save as PDF</button><button type="button" class="ev-btn" id="ev-pdf-x">Close</button></div><iframe id="ev-pdf-fr" title="Tenancy analysis"></iframe></div>';
            document.body.appendChild(o);
            const fr = o.querySelector('#ev-pdf-fr'); fr.srcdoc = html;
            const close = () => { o.remove(); document.removeEventListener('keydown', esc); }, esc = e => { if (e.key === 'Escape') close(); };
            document.addEventListener('keydown', esc);
            o.querySelector('#ev-pdf-x').onclick = close; o.onclick = e => { if (e.target === o) close(); };
            o.querySelector('#ev-pdf-save').onclick = () => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { try { showToast('Use your browser print and choose Save as PDF'); } catch (x) { } } };
        }
        function evPayout() {
            const el = document.getElementById('ctab-payout'); if (!el) return;
            const rate = Number((window.__RS_CFG || {}).rate != null ? window.__RS_CFG.rate : 0.03) || 0;
            const rows = plotsData.map(p => {
                let due = 0, coll = 0;
                (p.units || []).forEach(u => { if (u.status === 'Available') return; const g = Number(u.rent || 0) + Number(u.water || 0) + Number(u.serviceFee || 0); due += g; coll += u.isPaid ? g : (Number(u._bal) > 0 ? Math.max(0, g - Number(u._bal)) : 0); });
                const ex = (expensesData || []).filter(e => e.plotId === p.id).reduce((a, e) => a + Number(e.amount || 0), 0);
                return { name: p.name, due, coll, mine: Math.round(coll * rate), ex };
            });
            const sharedEx = (expensesData || []).filter(e => !plotsData.some(p => p.id === e.plotId)).reduce((a, e) => a + Number(e.amount || 0), 0);
            const coll = rows.reduce((a, r) => a + r.coll, 0), due = rows.reduce((a, r) => a + r.due, 0), mine = Math.round(coll * rate);
            const ex = rows.reduce((a, r) => a + r.ex, 0) + sharedEx, net = coll - mine - ex;
            const pc = v => coll > 0 ? Math.max(0, Math.round(v / coll * 100)) : 0;
            const segs = [['Your earnings', mine, '#F2B04B', rate ? (Math.round(rate * 1000) / 10) + '% of rent collected' : 'No share set yet'], ['Expenses', ex, '#A9B8F5', 'Water, repairs, security and more'], ['Landlord payout', Math.max(0, net), '#5ED3A8', 'What is left for the landlord']];
            const C = { earn: '#A78BFA', ex: '#FF8F77', net: '#5ED3A8' };
            const parts = [['earn', mine], ['ex', ex], ['net', Math.max(0, net)]];
            const tot = parts.reduce((x, y) => x + y[1], 0), R = 48, CIR = 2 * Math.PI * R;
            let off = 0;
            const arcs = tot > 0 ? parts.filter(x => x[1] > 0).map(x => { const len = x[1] / tot * CIR, d = Math.max(0.5, len - 3); const o = off; off += len; return `<circle cx="60" cy="60" r="${R}" fill="none" stroke="${C[x[0]]}" stroke-width="13" stroke-dasharray="${d} ${CIR - d}" stroke-dashoffset="${-o}" transform="rotate(-90 60 60)"/>`; }).join('') : '';
            const ic = {
                earn: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11l8-7 8 7"/><path d="M6 10v9h12v-9"/><path d="M10 19v-5h4v5"/></svg>',
                ex: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg>',
                net: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18"/><path d="M7 15h3"/></svg>'
            };
            const tile = (k, name, sub, amt, neg, note, pctv) => `<div class="evp-tile ${k}" style="--c:${C[k]}"><span class="evp-ic">${ic[k]}</span><div class="evp-tx"><b>${name}</b><small>${sub}</small></div><div class="evp-am"><b>${neg ? '&minus; ' : ''}${evK(amt)}</b><small>${note}</small></div><div class="evp-bar"><i style="width:${Math.min(100, pctv)}%"></i></div></div>`;
            const nEx = (expensesData || []).length;
            el.innerHTML = `<div class="evt-panel evp-panel"><div class="evt-head"><span>Where this month's rent goes</span></div>
                <div class="evp-body"><div class="evp-donut"><svg viewBox="0 0 120 120" width="210" height="210"><circle cx="60" cy="60" r="${R}" fill="none" stroke="currentColor" stroke-opacity=".08" stroke-width="13"/>${arcs}</svg>
                    <div class="evp-mid"><small>Landlord payout</small><b>${evK(net)}</b><small>${pc(Math.max(0, net))}% of ${evK(coll)}</small></div></div>
                    <div class="evp-tiles">
                        ${tile('earn', 'Your earnings', rate ? (Math.round(rate * 1000) / 10) + '% of rent collected' : 'No share set yet', mine, false, pc(mine) + '% of rent', pc(mine))}
                        ${tile('ex', 'Expenses', nEx ? nEx + ' item' + (nEx === 1 ? '' : 's') + ' logged' : 'Water, repairs, security and more', ex, true, pc(ex) + '% of rent', pc(ex))}
                        ${tile('net', 'Landlord payout', 'What is left for the landlord', net, false, pc(Math.max(0, net)) + '% of rent', pc(Math.max(0, net)))}
                    </div></div>
                <div class="evp-foot"><span>Rent collected <b>${evK(coll)}</b></span><span>of ${evK(due)} due &middot; ${due ? Math.round(coll / due * 100) : 0}% collected</span></div></div>
                <div class="evt-panel evp-est"><div class="evt-head"><span>By estate</span></div><div class="evt-wrap"><table class="evt-t evp-t"><thead><tr><th>Estate</th><th class="r">Collected</th><th class="r">Your share</th><th class="r">Expenses</th><th class="r">Landlord payout</th></tr></thead><tbody>
                    ${rows.map(r => `<tr class="evt-row"><td><span class="evt-nm">${evEsc(r.name)}</span></td><td class="r">${evK(r.coll)}</td><td class="r">${evK(r.mine)}</td><td class="r">${evK(r.ex)}</td><td class="r">${evK(r.coll - r.mine - r.ex)}</td></tr>`).join('')}
                    ${sharedEx ? `<tr class="evt-row"><td><span class="evt-nm">Shared expenses</span></td><td class="r">&mdash;</td><td class="r">&mdash;</td><td class="r">${evK(sharedEx)}</td><td class="r">&minus;${evK(sharedEx)}</td></tr>` : ''}
                    <tr class="evt-row evp-tot"><td><span class="evt-nm">Total</span></td><td class="r">${evK(coll)}</td><td class="r">${evK(mine)}</td><td class="r">${evK(ex)}</td><td class="r">${evK(net)}</td></tr></tbody></table></div></div>
                <p class="ev-note">Your earnings are ${rate ? (Math.round(rate * 1000) / 10) + '%' : 'your share'} of the rent actually collected. The landlord payout is what remains after your earnings and expenses.</p>`;
        }

        function renderCaretakerEarnings() {
            try { evBuildNav(); } catch (err) { console.warn('nav', err); }
            try { evApplyPerm(); } catch (err) { console.warn('perm', err); }
            const root = document.getElementById('ev-root');
            if (!root) return;
            const CFG = window.__RS_CFG || {};
            const rate = Number(CFG.rate != null ? CFG.rate : 0.03) || 0;
            const K = n => 'KSh ' + Math.round(n || 0).toLocaleString();
            let due = 0, coll = 0, occ = 0, total = 0, paidN = 0, partN = 0, overN = 0, dep = 0, depN = 0;
            plotsData.forEach(p => (p.units || []).forEach(u => {
                total++;
                if (u.status === 'Available') return;
                occ++;
                const gross = Number(u.rent || 0) + Number(u.water || 0) + Number(u.serviceFee || 0);
                const paid = u.isPaid ? gross : (Number(u._bal) > 0 ? Math.max(0, gross - Number(u._bal)) : 0);
                due += gross; coll += paid;
                if (u.isPaid) paidN++; else if (paid > 0) partN++; else overN++;
                const d = Number(u.dep || 0); dep += d; if (d > 0) depN++;
            }));
            const pct = due > 0 ? Math.round(coll / due * 100) : 0;
            const receive = Math.round(coll * rate), potential = Math.round(due * rate), still = Math.max(0, potential - receive);
            const ratePct = Math.round(rate * 1000) / 10;
            const badge = pct >= 90 ? 'Strong' : pct >= 70 ? 'Steady' : 'Behind';
            const owe = partN + overN, vac = Math.max(0, total - occ);
            const exps = (expensesData || []).reduce((a, e) => a + Number(e.amount || 0), 0), expN = (expensesData || []).length;
            const expPct = coll ? Math.round(exps / coll * 100) : 0, occPct = total ? Math.round(occ / total * 100) : 0, depPct = occ ? Math.round(depN / occ * 100) : 0;
            const plots = plotsData.length, first = String(CFG.name || '').split(' ')[0];
            const L = 157.08, C = 2 * Math.PI * 34;
            const share = n => occ ? Math.round(n / occ * 100) : 0;
            const sc = (cls, n, t, sub) => `<div class="ev-sc ${cls}"><div class="ev-ring"><svg viewBox="0 0 80 80"><circle class="t" cx="40" cy="40" r="34"/><circle class="v" cx="40" cy="40" r="34" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${C.toFixed(1)}" data-off="${(C * (1 - share(n) / 100)).toFixed(1)}"/></svg><b>${share(n)}%</b></div><div><div class="t">${t}</div><div class="v">${n}<small>of ${occ}</small></div><div class="s">${sub}</div></div></div>`;
            const ico = {
                exp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg>',
                dep: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="12" rx="3"/><path d="M8 8V6a4 4 0 0 1 8 0v2M12 13v3"/></svg>',
                home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>'
            };
            root.innerHTML = `
                <section class="ev-hero">
                    <div class="ev-left">
                        <div class="ev-gauge"><svg viewBox="0 0 120 70"><path class="ev-trk" d="M10 62 A50 50 0 0 1 110 62"/><path class="ev-val" d="M10 62 A50 50 0 0 1 110 62" stroke-dasharray="0 ${L}" data-dash="${(pct / 100 * L).toFixed(2)}"/></svg>
                            <div class="ev-gnum"><b data-n="${receive}" data-f="k">${K(receive)}</b><span>you will receive</span></div></div>
                        <div class="ev-title">Your earnings <span class="ev-badge">${badge}</span></div>
                        <div class="ev-sub">${rate ? ratePct + '% of rent collected' : 'No share set yet'} · ${occ} tenant${occ === 1 ? '' : 's'}</div>
                    </div>
                    <div class="ev-tiles">
                        <div class="ev-tile"><div class="l">Collected this month</div><div class="v" data-n="${coll}" data-f="k">${K(coll)}</div><div class="s">of ${K(due)} due</div></div>
                        <div class="ev-tile"><div class="l">Still to collect</div><div class="v" data-n="${Math.max(0, due - coll)}" data-f="k">${K(Math.max(0, due - coll))}</div><div class="s">${owe} tenant${owe === 1 ? '' : 's'} still owe</div></div>
                        <div class="ev-tile"><div class="l">If everyone pays</div><div class="v" data-n="${potential}" data-f="k">${K(potential)}</div><div class="s">${rate ? (still ? K(still) + ' more to come' : 'Fully earned') : 'Ask your landlord to set your share'}</div></div>
                        <div class="ev-tile"><div class="l">Occupied units</div><div class="v">${occ}<small> of ${total}</small></div><div class="s">${vac ? vac + ' vacant' : 'Fully let'}</div></div>
                    </div>
                </section>
                <div class="ev-pcs">
                    <button type="button" class="ev-pc amb go" onclick="switchCaretakerTab('expenses')"><div class="k">${ico.exp}Expenses<em>&rsaquo;</em></div><div class="v">${K(exps)}</div><div class="s">${expN} item${expN === 1 ? '' : 's'} this month</div><div class="ev-bar"><i data-w="${Math.min(100, expPct)}"></i></div><div class="ev-row"><span>Share of rent collected</span><b>${expPct}%</b></div></button>
                    <div class="ev-pc"><div class="k">${ico.dep}Deposits</div><div class="v">${K(dep)}</div><div class="s">${depN} of ${occ} tenant${occ === 1 ? '' : 's'} with a deposit</div><div class="ev-bar"><i data-w="${depPct}"></i></div><div class="ev-row"><span>Deposits recorded</span><b>${depPct}%</b></div></div>
                    <button type="button" class="ev-pc go" onclick="switchCaretakerTab('plots')"><div class="k">${ico.home}Properties<em>&rsaquo;</em></div><div class="v">${plots}<small>plot${plots === 1 ? '' : 's'}</small></div><div class="s">${total} houses · ${occ} occupied · ${vac} vacant</div><div class="ev-bar"><i data-w="${occPct}"></i></div><div class="ev-row"><span>Occupancy</span><b>${occPct}%</b></div></button>
                </div>`;
            window.__evSub = 'Welcome back' + (first ? ', ' + first : '') + ' · ' + plots + ' plot' + (plots === 1 ? '' : 's') + ' · ' + total + ' houses · ' + occ + ' tenants';
            const ov = document.getElementById('ctab-overview'), subEl = document.getElementById('caretaker-page-subtitle');
            if (subEl && ov && !ov.classList.contains('hidden')) subEl.textContent = window.__evSub;
            requestAnimationFrame(() => requestAnimationFrame(() => {
                root.querySelectorAll('.ev-val').forEach(el => el.setAttribute('stroke-dasharray', el.dataset.dash + ' ' + L));
                root.querySelectorAll('.ev-ring .v').forEach(el => el.setAttribute('stroke-dashoffset', el.dataset.off));
                root.querySelectorAll('.ev-bar i').forEach(el => { el.style.width = el.dataset.w + '%'; });
            }));
            if (!window.__evCounted) {
                window.__evCounted = true;
                root.querySelectorAll('[data-n]').forEach(el => {
                    const to = Number(el.dataset.n) || 0, t0 = performance.now();
                    const step = t => { const k = Math.min(1, (t - t0) / 800), e = 1 - Math.pow(1 - k, 3); el.textContent = K(to * e); if (k < 1) requestAnimationFrame(step); };
                    requestAnimationFrame(step);
                });
            }
        }

        function renderCaretakerKPIs() {
            const targetPlots = caretakerPlotFilter === 'all' ? plotsData : plotsData.filter(p => p.id === caretakerPlotFilter);
            let collected = 0, pending = 0, paidCount = 0, unpaidCount = 0;
            targetPlots.forEach(p => p.units.forEach(u => {
                if (u.status === 'Available') return;
                const gross = Number(u.rent || 0) + Number(u.water || 0) + Number(u.serviceFee || 0);
                if (u.isPaid) { collected += gross; paidCount++; } else { pending += gross; unpaidCount++; }
            }));
            const totalExpected = collected + pending;
            const rate = totalExpected > 0 ? Math.round((collected / totalExpected) * 100) : 100;
            const filteredExpenses = caretakerPlotFilter === 'all' ? expensesData : expensesData.filter(e => e.plotId === caretakerPlotFilter || e.plotId === 'all');
            const totalExpenses = filteredExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
            const filteredTickets = caretakerPlotFilter === 'all' ? maintenanceTickets : maintenanceTickets.filter(t => t.plotId === caretakerPlotFilter);
            const openTickets = filteredTickets.filter(t => t.status !== 'Resolved').length;
            const urgentTickets = filteredTickets.filter(t => t.status !== 'Resolved' && (t.priority === 'Emergency' || t.priority === 'High')).length;

            const collectedEl = document.getElementById('kpi-collected');
            const collectedSubEl = document.getElementById('kpi-collected-sub');
            const pendingEl = document.getElementById('kpi-pending');
            const pendingSubEl = document.getElementById('kpi-pending-sub');
            const expensesEl = document.getElementById('kpi-expenses');
            const expensesSubEl = document.getElementById('kpi-expenses-sub');
            const ticketsEl = document.getElementById('kpi-tickets');
            const ticketsSubEl = document.getElementById('kpi-tickets-sub');

            if (collectedEl) collectedEl.textContent = `Ksh ${collected.toLocaleString()}`;
            if (collectedSubEl) collectedSubEl.textContent = `${rate}% of expected rent`;
            if (pendingEl) pendingEl.textContent = `Ksh ${pending.toLocaleString()}`;
            if (pendingSubEl) pendingSubEl.textContent = `${unpaidCount} unpaid ${unpaidCount === 1 ? 'unit' : 'units'}`;
            if (expensesEl) expensesEl.textContent = `Ksh ${totalExpenses.toLocaleString()}`;
            if (expensesSubEl) expensesSubEl.textContent = `Net: Ksh ${(collected - totalExpenses).toLocaleString()}`;
            if (ticketsEl) ticketsEl.textContent = String(openTickets);
            if (ticketsSubEl) ticketsSubEl.textContent = urgentTickets ? `${urgentTickets} urgent/high priority` : 'All under control';
            try { renderCaretakerEarnings(); } catch (err) { console.warn('overview', err); }
        }

        function renderCaretakerAttention() {
            const rentList = document.getElementById('caretaker-rent-attention-list');
            const rentCount = document.getElementById('rent-attention-count');
            const maintList = document.getElementById('caretaker-maint-attention-list');
            const maintCount = document.getElementById('maint-attention-count');
            const targetPlots = caretakerPlotFilter === 'all' ? plotsData : plotsData.filter(p => p.id === caretakerPlotFilter);

            const unpaid = [];
            targetPlots.forEach(p => p.units.forEach(u => {
                if (u.status !== 'Available' && !u.isPaid) unpaid.push({ plot: p, unit: u, due: getUnitTotalDue(u) });
            }));
            if (rentCount) rentCount.textContent = String(unpaid.length);
            if (rentList) {
                rentList.innerHTML = unpaid.length ? unpaid.map(({ plot, unit, due }) => `
                    <div class="p-3.5 rounded-2xl bg-amber-50/60 border border-amber-100 flex items-center justify-between gap-3">
                        <div class="min-w-0">
                            <div class="text-xs sm:text-sm font-bold text-ink truncate">${unit.name} • ${plot.shortName || plot.name}</div>
                            <div class="text-[11px] text-ink-muted truncate">${unit.tenant} • Ksh ${due.toLocaleString()}</div>
                        </div>
                        <button type="button" onclick="toggleUnitPaid('${plot.id}', '${unit.id}')" class="px-3 py-1.5 rounded-full bg-espresso hover:bg-espresso-hover text-white text-[11px] font-semibold shrink-0 transition-all">Mark Paid</button>
                    </div>
                `).join('') : `<div class="p-4 rounded-2xl bg-emerald-50/60 text-emerald-700 text-xs font-medium text-center">All occupied units are paid up!</div>`;
            }

            const openTickets = (caretakerPlotFilter === 'all' ? maintenanceTickets : maintenanceTickets.filter(t => t.plotId === caretakerPlotFilter)).filter(t => t.status !== 'Resolved');
            if (maintCount) maintCount.textContent = String(openTickets.length);
            if (maintList) {
                maintList.innerHTML = openTickets.length ? openTickets.map(t => `
                    <div class="p-3.5 rounded-2xl bg-red-50/50 border border-red-100 flex items-center justify-between gap-3">
                        <div class="min-w-0">
                            <div class="text-xs sm:text-sm font-bold text-ink truncate">${t.unit}</div>
                            <div class="text-[11px] text-ink-muted truncate">${t.category}: ${t.desc}</div>
                        </div>
                        <button type="button" onclick="switchCaretakerTab('maintenance')" class="px-3 py-1.5 rounded-full bg-white border border-black/[0.08] hover:bg-surface text-ink text-[11px] font-semibold shrink-0 transition-all">View</button>
                    </div>
                `).join('') : `<div class="p-4 rounded-2xl bg-emerald-50/60 text-emerald-700 text-xs font-medium text-center">No open maintenance issues.</div>`;
            }
        }

        function renderCaretakerActivity() {
            const list = document.getElementById('caretaker-activity-list');
            if (!list) return;
            const items = caretakerPlotFilter === 'all' ? activityFeed : activityFeed.filter(a => a.plotId === caretakerPlotFilter || a.plotId === 'all');
            if (!items.length) {
                list.innerHTML = `<div class="p-4 rounded-2xl bg-surface text-xs text-ink-subtle text-center">No recent activity yet.</div>`;
                return;
            }
            list.innerHTML = items.slice(0, 8).map(a => `
                <div class="p-3.5 rounded-2xl bg-surface/75 flex items-center justify-between gap-3">
                    <div class="min-w-0">
                        <div class="text-xs sm:text-sm font-semibold text-ink truncate">${a.title}</div>
                        <div class="text-[11px] text-ink-muted truncate">${a.sub} • ${a.time}</div>
                    </div>
                    <span class="text-xs font-bold shrink-0 tabular-nums ${a.type === 'payment' ? 'text-emerald-700' : a.type === 'expense' ? 'text-red-600' : 'text-amber-700'}">${a.amount}</span>
                </div>
            `).join('');
        }

        function renderCaretakerEstateBreakdown() {
            const list = document.getElementById('caretaker-estate-breakdown-list');
            if (!list) return;
            list.innerHTML = plotsData.map(p => {
                let collected = 0, expected = 0, occupied = 0;
                p.units.forEach(u => {
                    if (u.status !== 'Available') {
                        occupied++;
                        const gross = Number(u.rent || 0) + Number(u.water || 0) + Number(u.serviceFee || 0);
                        expected += gross;
                        if (u.isPaid) collected += gross;
                    }
                });
                const pct = expected > 0 ? Math.round((collected / expected) * 100) : 100;
                const active = caretakerPlotFilter === p.id;
                return `
                    <button type="button" onclick="setCaretakerPlotFilter('${p.id}')" class="text-left p-4 rounded-2xl border transition-all ${active ? 'bg-surface border-espresso/30 ring-1 ring-espresso/15' : 'bg-[#FAF9F7] border-black/[0.04] hover:border-black/[0.1]'}">
                        <div class="flex items-center justify-between gap-2 mb-1.5">
                            <span class="text-sm font-bold text-ink">${p.name}</span>
                            <span class="text-xs font-bold text-emerald-700 tabular-nums">${pct}%</span>
                        </div>
                        <div class="text-[11px] text-ink-muted mb-2">${occupied}/${p.units.length} occupied • Ksh ${collected.toLocaleString()} / Ksh ${expected.toLocaleString()}</div>
                        <div class="w-full h-1.5 rounded-full bg-white overflow-hidden">
                            <div class="h-full rounded-full bg-espresso" style="width:${pct}%"></div>
                        </div>
                    </button>
                `;
            }).join('');
        }

        function ensurePropCss() {
            if (document.getElementById('rs-propcss')) return;
            let css = '';
            try {
                const re = /\.(pp|pc2|plot-grid|plot-card|plot-ic|plot-name|plot-loc|pc-id)\b/;
                const walk = rules => { for (const r of rules) { if (r.cssRules && !r.selectorText) { if (r.media) { const inner = []; for (const x of r.cssRules) { if (x.selectorText && re.test(x.selectorText)) inner.push(x.cssText); } if (inner.length) css += '@media ' + r.media.mediaText + '{' + inner.join('') + '}'; } } else if (r.selectorText && re.test(r.selectorText)) css += r.cssText; } };
                for (const sh of parent.document.styleSheets) { try { walk(sh.cssRules); } catch (e) {} }
            } catch (e) {}
            const st = document.createElement('style'); st.id = 'rs-propcss'; st.textContent = css + '.plot-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px;grid-column:1/-1}'; document.head.appendChild(st);
        }
        function renderCaretakerUnits() {
            const container = document.getElementById('caretaker-units-list');
            if (!container) return;
            ensurePropCss();
            const esc = x => String(x == null ? '' : x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
            const targetPlots = caretakerPlotFilter === 'all' ? plotsData : plotsData.filter(p => p.id === caretakerPlotFilter);
            let LL = []; try { LL = parent.eval('DATA').landlords || []; } catch (e) {}
            const PIC = '<svg viewBox="0 0 24 24"><path d="M4 21V8l8-5 8 5v13"/><path d="M9 21v-6h6v6"/><path d="M9 11h.01M15 11h.01"/></svg>';
            const PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg>';
            const cards = targetPlots.map(plot => {
                let real = null, own = null; LL.forEach(L => (L.plots || []).forEach(q => { if (String(q.id) === String(plot.id)) { real = q; own = L; } }));
                let col = '#2E6B62'; try { if (own) col = parent.plotColor(own, plot.id); } catch (e) {}
                const n = (plot.units || []).filter(u => u.status !== 'Available').length;
                const hs = (real && +real.houses) || (plot.units || []).length, vac = Math.max(0, hs - n);
                const pct = hs ? Math.min(100, Math.round(n / hs * 100)) : 0, full = hs > 0 && vac === 0;
                const county = (real && real.county) || '';
                return `<div class="plot-card pc2 pp" style="--pc:${col}">
                    <div class="pp-top"><div class="plot-ic">${PIC}</div>
                    <div class="pc-id"><div class="plot-name">${esc(plot.name)}</div>${county ? `<div class="plot-loc">${PIN}<span>${esc(county)} County</span></div>` : ''}</div>
                    <span class="pp-occ${full ? ' full' : ''}">${full ? 'Fully let' : pct + '% let'}</span></div>
                    <div class="pp-bar"><i style="width:${pct}%"></i></div>
                    <div class="pp-stats"><div><b>${hs}</b><span>Houses</span></div><div><b>${n}</b><span>Tenants</span></div><div class="${vac ? 'vac' : ''}"><b>${vac}</b><span>Vacant</span></div></div>
                    <div class="pp-acts"><a class="pp-btn props-go" href="#" onclick="setCaretakerPlotFilter('${plot.id}');switchCaretakerTab('rent');return false">View tenants</a>
                    <a class="pp-btn pri props-go add" href="#" onclick="try{parent.rfOpenAddTenant('${plot.id}')}catch(e){showToast('Ask the landlord to add tenants.')}return false">+ Add tenant</a></div></div>`;
            });
            container.innerHTML = cards.length ? `<div class="plot-grid">${cards.join('')}</div>` : `<div class="col-span-full text-center text-xs text-ink-subtle py-6">No properties found.</div>`;
        }

        function toggleAddStagedExpenseForm(forceShow) {
            const form = document.getElementById('batch-add-item-form');
            if (!form) return;
            if (forceShow === true) form.classList.remove('hidden');
            else form.classList.toggle('hidden');
        }

        function addStagedExpenseItem(e) {
            e.preventDefault();
            const plotId = getSelectedBatchPlotId();
            const targetPlotId = plotId === 'all' ? ((plotsData[0] || {}).id || 'all') : plotId;
            const category = document.getElementById('batch-item-category').value;
            const amount = parseInt(document.getElementById('batch-item-amount').value, 10) || 0;
            const note = document.getElementById('batch-item-note').value.trim();
            if (!amount) return;
            if (!stagedExpensesByPlot[targetPlotId]) stagedExpensesByPlot[targetPlotId] = [];
//#if app
            stagedExpensesByPlot[targetPlotId].unshift({ id: `STG-${Date.now()}`, category, amount, note });
//#else
            const day = document.getElementById('batch-item-date').value || xcKey(new Date());
            const date = new Date(day + 'T12:00:00').toISOString();
            xcShow(day);
            stagedExpensesByPlot[targetPlotId].unshift({ id: `STG-${Date.now()}`, category, amount, note, date });
//#endif
            document.getElementById('batch-item-amount').value = '';
            document.getElementById('batch-item-note').value = '';
            renderStagedExpenses();
            showToast(`Added ${category} expense.`);
        }

        function removeStagedExpenseItem(plotId, id) {
            if (!stagedExpensesByPlot[plotId]) return;
            stagedExpensesByPlot[plotId] = stagedExpensesByPlot[plotId].filter(i => i.id !== id);
            renderStagedExpenses();
        }

        function clearStagedExpenses() {
//#if app
            const plotId = getSelectedBatchPlotId();
            if (plotId === 'all') {
                Object.keys(stagedExpensesByPlot).forEach(k => stagedExpensesByPlot[k] = []);
            } else {
                stagedExpensesByPlot[plotId] = [];
            }
//#else
            const shown = getActiveBatchItems();
            if (!shown.length || !confirm('Remove the ' + shown.length + ' expense(s) shown?')) return;
            const ids = new Set(shown.map(i => i.id));
            Object.keys(stagedExpensesByPlot).forEach(k => stagedExpensesByPlot[k] = stagedExpensesByPlot[k].filter(i => !ids.has(i.id)));
//#endif
            renderStagedExpenses();
//#if app
            showToast('Cleared expenses list.');
//#else
            showToast('Removed expenses.');
//#endif
        }

        function renderStagedExpenses() {
            const listEl = document.getElementById('batch-staged-list');
            const labelEl = document.getElementById('batch-staged-plot-label');
            const summaryCountEl = document.getElementById('batch-summary-count');
            const summaryLinesEl = document.getElementById('batch-summary-lines');
            const summaryTotalEl = document.getElementById('batch-summary-total');
            if (!listEl) return;

            const plotId = getSelectedBatchPlotId();
            const plotObj = plotsData.find(p => p.id === plotId);
//#if app
            if (labelEl) labelEl.textContent = plotId === 'all' ? 'Whole plot (All Estates Combined)' : (plotObj?.name || plotId);
//#else
            if (labelEl) labelEl.textContent = (plotId === 'all' ? 'Whole plot' : (plotObj?.name || plotId)) + ' · ' + xcTitle();
            xcDraw();
//#endif

            const items = getActiveBatchItems();
            const total = items.reduce((s, i) => s + Number(i.amount || 0), 0);

            if (!items.length) {
//#if app
                listEl.innerHTML = `<div class="p-6 text-center text-xs text-ink-subtle">No expenses added yet. Click "+ Add Expense" above.</div>`;
//#else
                listEl.innerHTML = `<div class="p-6 text-center text-xs text-ink-subtle">No expenses for this date. Click "+ Add Expense" above.</div>`;
//#endif
            } else {
                listEl.innerHTML = items.map(item => `
                    <div class="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3">
                        <div class="min-w-0">
                            <div class="text-xs sm:text-sm font-semibold text-ink truncate">${item.category} <span class="text-ink-subtle font-normal">• ${item.plotName}</span></div>
//#if app
                            ${item.note ? `<div class="text-[11px] text-ink-muted truncate">${item.note}</div>` : ''}
//#else
                            <div class="text-[11px] text-ink-muted truncate">${new Date(xcKey(item.date) + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}${item.note ? ' · ' + item.note : ''}</div>
//#endif
                        </div>
                        <div class="flex items-center gap-3 shrink-0">
                            <span class="text-xs sm:text-sm font-bold text-ink tabular-nums">${Number(item.amount).toLocaleString()} KSh</span>
                            <button type="button" onclick="removeStagedExpenseItem('${item.plotId}', '${item.id}')" class="text-ink-subtle hover:text-red-600 transition-colors" title="Remove">${closeIconSVG}</button>
                        </div>
                    </div>
                `).join('');
            }

            if (summaryCountEl) summaryCountEl.textContent = `${items.length} ${items.length === 1 ? 'item' : 'items'}`;
            if (summaryTotalEl) summaryTotalEl.textContent = `${total.toLocaleString()} KSh`;
            if (summaryLinesEl) {
                const byCat = {};
                items.forEach(i => { byCat[i.category] = (byCat[i.category] || 0) + Number(i.amount || 0); });
                summaryLinesEl.innerHTML = Object.entries(byCat).map(([cat, amt]) => `
                    <div class="py-2 flex items-center justify-between text-xs">
                        <span class="text-white/75">${cat}</span>
                        <span class="font-semibold tabular-nums">${amt.toLocaleString()} KSh</span>
                    </div>
                `).join('') || `<div class="py-2 text-xs text-white/50">No items staged</div>`;
            }
        }

        function renderCaretakerExpenses() {
            renderStagedExpenses();
        }

        function updateTicketStatus(idx, status) {
            if (!maintenanceTickets[idx]) return;
            maintenanceTickets[idx].status = status;
            saveAppState();
            renderCaretakerTickets();
            renderCaretakerAttention();
            renderCaretakerKPIs();
            renderTickets();
            showToast(`Ticket marked as ${status}.`);
        }

        function renderCaretakerTickets() {
            const container = document.getElementById('caretaker-tickets-list');
            if (!container) return;
            if (!maintenanceTickets.length) {
                container.innerHTML = `<div class="col-span-full p-6 rounded-2xl bg-white text-center text-xs text-ink-subtle">No maintenance tickets.</div>`;
                return;
            }
            container.innerHTML = maintenanceTickets.map((t, idx) => {
                const badgeClass = t.status === 'Resolved' ? 'bg-emerald-50 text-emerald-700' : t.status === 'In Progress' ? 'bg-gold-soft text-[#8C6D23]' : 'bg-red-50 text-red-700';
                return `
                    <div class="bg-white rounded-[1.5rem] p-5 shadow-soft border border-black/[0.04] space-y-3">
                        <div class="flex items-start justify-between gap-2">
                            <div>
                                <div class="text-sm font-bold text-ink">${t.unit}</div>
                                <div class="text-[11px] text-ink-muted">${t.id} • ${t.category} • Priority: ${t.priority}</div>
                            </div>
                            <span class="text-[10px] font-semibold px-2.5 py-0.5 rounded-full ${badgeClass}">${t.status}</span>
                        </div>
                        <p class="text-xs sm:text-sm text-ink-muted">${t.desc}</p>
                        <div class="flex flex-wrap gap-2 pt-1">
                            ${['Open', 'In Progress', 'Resolved'].map(st => `
                                <button type="button" onclick="updateTicketStatus(${idx}, '${st}')" class="px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all ${t.status === st ? 'bg-espresso text-white' : 'bg-surface text-ink-muted hover:text-ink'}">${st}</button>
                            `).join('')}
                        </div>
                    </div>
                `;
            }).join('');
        }

        function handlePostNotice(e) {
            e.preventDefault();
            const title = document.getElementById('notice-title-input').value.trim();
            const plot = document.getElementById('notice-plot-input').value;
            const message = document.getElementById('notice-msg-input').value.trim();
            if (!title || !message) return;
            noticesData.unshift({ id: `NTC-${Date.now()}`, title, plot, message, date: 'Just now' });
            document.getElementById('notice-title-input').value = '';
            document.getElementById('notice-msg-input').value = '';
            saveAppState();
            renderCaretakerNotices();
            renderTenantNotices();
            showToast('Notice published to tenants.');
        }

        function renderCaretakerNotices() {
            const container = document.getElementById('caretaker-notices-list');
            if (!container) return;
            if (!noticesData.length) {
                container.innerHTML = `<div class="p-4 rounded-2xl bg-surface text-xs text-ink-subtle">No notices published yet.</div>`;
                return;
            }
            container.innerHTML = noticesData.map(n => `
                <div class="p-4 rounded-2xl bg-surface border border-black/[0.03]">
                    <div class="flex items-center justify-between gap-2 mb-1">
                        <span class="text-sm font-bold text-ink">${n.title}</span>
                        <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white text-ink-muted">${n.plot}</span>
                    </div>
                    <p class="text-xs text-ink-muted leading-relaxed">${n.message}</p>
                    <div class="text-[10px] text-ink-subtle mt-1.5">${n.date || 'Recent'}</div>
                </div>
            `).join('');
        }

        function setCaretakerHelperFilter(cat) {
            caretakerHelperFilter = cat;
            renderCaretakerHelpers();
        }

        function setTenantHelperCategoryFilter(cat) {
            tenantHelperFilter = cat;
            renderTenantHelpers();
        }

        function helperRowHTML(h) {
            const E = x => String(x == null ? '' : x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
            const num = String(h.phone || '').replace(/[^0-9+]/g, '');
            let wa = num.replace(/\D/g, ''); if (wa.length === 10 && wa[0] === '0') wa = '254' + wa.slice(1); else if (wa.length === 9) wa = '254' + wa;
            const btn = 'display:inline-flex;align-items:center;justify-content:center;padding:9px 15px;border-radius:999px;border:1px solid rgba(128,128,128,.3);font-size:13px;font-weight:700;text-decoration:none;cursor:pointer;color:inherit;';
            const acts = num ? `<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end">
                <a href="tel:${num}" aria-label="Call ${E(h.name)}" style="${btn}background:#2e6d64;color:#fff">Call</a>
                <a href="sms:${num}" aria-label="SMS ${E(h.name)}" style="${btn}">SMS</a>
                <a href="https://wa.me/${wa}" target="_blank" rel="noopener" aria-label="WhatsApp ${E(h.name)}" style="${btn}">WhatsApp</a>
                <button type="button" data-n="${num}" onclick="copyHelperNumber(this.dataset.n)" aria-label="Copy number of ${E(h.name)}" style="${btn}background:transparent">Copy</button></div>` : '';
            return `
                <div class="group w-full bg-white rounded-[1.75rem] p-5 sm:p-6 shadow-soft border border-black/[0.04] flex flex-wrap items-center gap-4 sm:gap-5">
                    <div class="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl ${getHelperCategoryBadge(h.category)} flex items-center justify-center shrink-0">
                        <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"/></svg>
                    </div>
                    <div class="flex-1 min-w-0" style="flex-basis:180px">
                        <h3 class="text-base sm:text-lg font-bold text-ink truncate">${E(h.name)}</h3>
                        <p class="text-xs sm:text-sm text-ink-muted mt-1 truncate">${E(h.category)} \u2022 ${E(h.phone)} \u2022 ${E(h.area || 'All Estates')}</p>
                        ${h.note ? `<p class="text-xs text-ink-subtle mt-1 truncate">${E(h.note)}</p>` : ''}
                    </div>
                    ${acts}
                </div>`;
        }

        function copyHelperNumber(n) {
            const done = () => showToast('Number copied: ' + n);
            const fallback = () => { const t = document.createElement('textarea'); t.value = n; document.body.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} t.remove(); ok ? done() : showToast('Copy this number: ' + n); };
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(n).then(done, fallback); else fallback();
        }

        function renderCaretakerHelpers() {
            const filterContainer = document.getElementById('caretaker-helper-filters');
            const listContainer = document.getElementById('caretaker-helpers-list');
            if (!filterContainer || !listContainer) return;
            const categories = ['All', 'Plumbers', 'Electricians', 'Security', 'Cleaning', 'General'];
            filterContainer.innerHTML = categories.map(cat => `
                <button type="button" onclick="setCaretakerHelperFilter('${cat}')" class="px-4 py-2 rounded-full text-xs sm:text-sm font-semibold shrink-0 transition-all ${caretakerHelperFilter === cat ? 'bg-espresso text-white shadow-sm' : 'bg-white border border-black/[0.06] text-ink-muted hover:text-ink'}">${cat}</button>
            `).join('');
            const filtered = caretakerHelperFilter === 'All' ? helperContacts : helperContacts.filter(h => h.category === caretakerHelperFilter);
            listContainer.innerHTML = filtered.map(h => helperRowHTML(h)).join('') || `<div class="col-span-full p-6 rounded-2xl bg-white text-center text-xs text-ink-subtle">No helpers found.</div>`;
        }

        function renderCaretakerAll() {
            renderCaretakerPlotFilters();
            renderCaretakerActiveEstateBanner();
            renderCaretakerKPIs();
            renderCaretakerAttention();
            renderCaretakerActivity();
            renderCaretakerEstateBreakdown();
            renderCaretakerUnits();
            renderCaretakerRent();
            renderStagedExpenses();
            renderCaretakerExpenses();
            renderCaretakerTickets();
            renderCaretakerNotices();
            renderCaretakerHelpers();
        }
        function setCaretakerPlotFilter(filterId) {
            caretakerPlotFilter = filterId;
            renderCaretakerPlotFilters();
            renderCaretakerActiveEstateBanner();
            renderCaretakerKPIs();
            renderCaretakerAttention();
            renderCaretakerActivity();
            renderCaretakerEstateBreakdown();
            renderCaretakerUnits();
            renderCaretakerRent();
        }
        function toggleUnitPaid(plotId, unitId) {
            const plot = plotsData.find(p => p.id === plotId);
            const unit = plot.units.find(u => u.id === unitId);
            unit.isPaid = !unit.isPaid;
            const gross = Number(unit.rent || 0) + Number(unit.water || 0) + Number(unit.serviceFee || 0);

            if (currentPlot.id === plotId && currentUnit.id === unitId) {
                rentPaid = unit.isPaid;
                updateRentUI();
            }
            activityFeed.unshift({
                type: 'payment',
                plotId,
                title: `${unit.isPaid ? 'Marked Paid' : 'Marked Pending'} • ${unit.name} (${plot.shortName})`,
                sub: unit.tenant,
                amount: unit.isPaid ? `+Ksh ${gross.toLocaleString()}` : `Ksh ${gross.toLocaleString()}`,
                time: 'Just now'
            });
            saveAppState();
            renderCaretakerKPIs();
            renderCaretakerAttention();
            renderCaretakerActivity();
            renderCaretakerEstateBreakdown();
            renderCaretakerUnits();
            renderCaretakerRent();
            showToast(`${unit.name} marked as ${unit.isPaid ? 'Paid' : 'Pending'}.`);
        }

        function getHelperCategoryBadge(category) {
            const styles = {
                'Plumbers': 'bg-blue-50 text-blue-700',
                'Electricians': 'bg-amber-50 text-amber-700',
                'Security': 'bg-purple-50 text-purple-700',
                'Cleaning': 'bg-emerald-50 text-emerald-700',
                'General': 'bg-surface text-ink-muted'
            };
            return styles[category] || 'bg-surface text-ink-muted';
        }

        function renderTenantHelpers() {
            const filterContainer = document.getElementById('tenant-helper-filters');
            const listContainer = document.getElementById('tenant-helpers-list');
            if (!filterContainer || !listContainer) return;

            const categories = ['All', 'Plumbers', 'Electricians', 'Security', 'Cleaning', 'General'];
            filterContainer.innerHTML = categories.map(cat => {
                const active = tenantHelperFilter === cat;
                return `
                    <button
                        type="button"
                        onclick="setTenantHelperCategoryFilter('${cat}')"
                        class="px-4 py-2 rounded-full text-xs sm:text-sm font-semibold shrink-0 transition-all ${active ? 'bg-espresso text-white shadow-sm' : 'bg-surface text-ink-muted hover:text-ink'}"
                    >
                        ${cat}
                    </button>
                `;
            }).join('');

            const plotName = (currentPlot && currentPlot.name ? currentPlot.name : '').toLowerCase();
            const plotShort = (currentPlot && currentPlot.shortName ? currentPlot.shortName : '').toLowerCase();

            const helperSrc = (Array.isArray(helperContacts) && helperContacts.length) ? helperContacts : (typeof defaultHelperContacts !== 'undefined' ? defaultHelperContacts : []);
            const filtered = helperSrc.filter(h => {
                const area = (h.area || 'All Estates').toLowerCase();
                const matchesPlot = helperSrc === (typeof defaultHelperContacts !== 'undefined' ? defaultHelperContacts : null) || !plotName || area.includes('all') || area.includes(plotName) || (plotShort && area.includes(plotShort));
                const matchesCat = tenantHelperFilter === 'All' || h.category === tenantHelperFilter;
                return matchesPlot && matchesCat;
            });

            if (!filtered.length) {
                listContainer.innerHTML = `<div class="col-span-full rounded-2xl bg-surface p-6 text-center text-xs sm:text-sm text-ink-subtle">No helper contacts available for ${tenantHelperFilter === 'All' ? 'your estate' : tenantHelperFilter}.</div>`;
                return;
            }

            listContainer.innerHTML = filtered.map(h => helperRowHTML(h)).join('');
        }

        function openAddUnitModal() {
            const card = document.getElementById('modal-card');
            card.innerHTML = `
                <div class="flex items-center justify-between mb-5">
                    <h3 class="text-lg font-bold text-ink">Add New Unit</h3>
                    <button onclick="closeModal()" class="w-8 h-8 rounded-full bg-surface flex items-center justify-center text-ink-muted hover:text-ink">${closeIconSVG}</button>
                </div>
                <form onsubmit="submitAddUnit(event)" class="space-y-4">
                    <div>
                        <label class="block text-xs font-semibold text-ink-muted mb-1.5">Estate / Plot</label>
                        <select id="new-unit-plot" class="w-full px-4 py-3 rounded-xl bg-surface text-sm font-medium text-ink focus:outline-none">
                            ${plotsData.map(p => `<option value="${p.id}">${p.name}</option>`).join('')}
                        </select>
                    </div>
                    <div>
                        <label class="block text-xs font-semibold text-ink-muted mb-1.5">Unit Name</label>
                        <input id="new-unit-name" required type="text" placeholder="e.g. Unit 6" class="w-full px-4 py-3 rounded-xl bg-surface text-sm text-ink focus:outline-none">
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block text-xs font-semibold text-ink-muted mb-1.5">Floor / Block</label>
                            <input id="new-unit-floor" required type="text" placeholder="First Floor" class="w-full px-4 py-3 rounded-xl bg-surface text-sm text-ink focus:outline-none">
                        </div>
                        <div>
                            <label class="block text-xs font-semibold text-ink-muted mb-1.5">Rent (Ksh)</label>
                            <input id="new-unit-rent" required type="number" min="1000" value="18000" class="w-full px-4 py-3 rounded-xl bg-surface text-sm text-ink focus:outline-none">
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block text-xs font-semibold text-ink-muted mb-1.5">Tenant Name</label>
                            <input id="new-unit-tenant" type="text" placeholder="Vacant if empty" class="w-full px-4 py-3 rounded-xl bg-surface text-sm text-ink focus:outline-none">
                        </div>
                        <div>
                            <label class="block text-xs font-semibold text-ink-muted mb-1.5">4-Digit PIN</label>
                            <input id="new-unit-pin" type="text" maxlength="4" value="1106" class="w-full px-4 py-3 rounded-xl bg-surface text-sm font-mono text-ink focus:outline-none">
                        </div>
                    </div>
                    <button type="submit" class="w-full py-3.5 rounded-2xl bg-espresso hover:bg-espresso-hover text-white text-sm font-semibold transition-all">
                        Add Unit
                    </button>
                </form>
            `;
            document.getElementById('modal-overlay').classList.remove('hidden');
        }

        function submitAddUnit(e) {
            e.preventDefault();
            const plotId = document.getElementById('new-unit-plot').value;
            const name = document.getElementById('new-unit-name').value.trim();
            const floor = document.getElementById('new-unit-floor').value.trim();
            const rent = parseInt(document.getElementById('new-unit-rent').value, 10) || 18000;
            const tenant = document.getElementById('new-unit-tenant').value.trim();
            const pin = (document.getElementById('new-unit-pin').value || '1234').trim();

            const plot = plotsData.find(p => p.id === plotId);
            plot.units.push({
                id: `${Date.now()}`,
                name,
                floor,
                status: tenant ? 'Occupied' : 'Available',
                rent,
                water: tenant ? 650 : 0,
                serviceFee: 500,
                phone: '0712 555 099',
                pin,
                tenant: tenant || 'Vacant',
                isPaid: false
            });
            saveAppState();
            renderCaretakerAll();
            closeModal();
            showToast(`${name} added to ${plot.name}.`);
        }

        function openRecordExpenseModal() {
            switchCaretakerTab('expenses');
            const composer = document.getElementById('new-expenses-composer');
            if (composer) {
                composer.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
            toggleAddStagedExpenseForm(true);
        }

        function submitRecordExpense(e) {
            e.preventDefault();
            const [plotId, plot] = document.getElementById('exp-plot').value.split('|');
            const category = document.getElementById('exp-category').value;
            const desc = document.getElementById('exp-desc').value.trim();
            const amount = parseInt(document.getElementById('exp-amount').value, 10) || 0;
            const date = document.getElementById('exp-date').value || 'Today';

            expensesData.unshift({ id: `EXP-${Date.now()}`, date, plotId, plot, category, desc, amount });
            activityFeed.unshift({
                type: 'expense',
                plotId,
                title: `Expense Logged • ${plot}`,
                sub: `${category}: ${desc}`,
                amount: `-Ksh ${amount.toLocaleString()}`,
                time: 'Just now'
            });
            saveAppState();
            renderCaretakerAll();
            closeModal();
            showToast(`Expense of Ksh ${amount.toLocaleString()} recorded.`);
        }

        function copyShareLink() {
            const el = document.getElementById('share-link-text');
            const linkText = el ? el.textContent : 'reslate.app/portal/join';
            const tempInput = document.createElement('input');
            tempInput.value = linkText;
            document.body.appendChild(tempInput);
            tempInput.select();
            document.execCommand('copy');
            document.body.removeChild(tempInput);
            showToast('Tenant portal link copied to clipboard!');
        }

        function closeModal() {
            document.getElementById('modal-overlay').classList.add('hidden');
        }

        function handleOverlayClick(e) {
            if (e.target.id === 'modal-overlay') closeModal();
        }

        function showToast(msg) {
            const toast = document.getElementById('toast');
            document.getElementById('toast-message').textContent = msg;
            toast.classList.remove('hidden');
            setTimeout(() => {
                toast.classList.add('hidden');
            }, 3200);
        }

        function renderTenantNotices() {
            const container = document.getElementById('tenant-notices-list');
            if (!container) return;
            const visibleNotices = noticesData.filter(n =>
                !n.plot || n.plot === 'All Estates' || (currentPlot && n.plot === currentPlot.name)
            );
            if (!visibleNotices.length) {
                container.innerHTML = `<div class="p-4 rounded-2xl bg-surface text-xs text-ink-subtle">No estate notices right now.</div>`;
                return;
            }
            container.innerHTML = visibleNotices.map(n => `
                <div class="p-4 sm:p-5 rounded-2xl bg-surface">
                    <div class="flex items-center justify-between gap-2 mb-1">
                        <span class="text-sm font-bold text-ink">${n.title}</span>
                        <span class="text-[11px] font-medium text-ink-subtle">${n.date || 'Recent'}</span>
                    </div>
                    <p class="text-xs sm:text-sm text-ink-muted leading-relaxed">${n.message}</p>
                </div>
            `).join('');
        }

        function openCaretakerPortal() {
            goToStep('caretaker');
            switchCaretakerTab('overview');
            renderCaretakerAll();
        }

        function switchCaretakerTab(tabName) {
            if (!evCan(tabName)) { const f = EV_ORDER.find(evCan); if (f && f !== tabName) return switchCaretakerTab(f); }
            try { evRenderTab(tabName); } catch (err) { console.warn(err); }
            document.querySelectorAll('.caretaker-tab').forEach(tab => tab.classList.add('hidden'));
            const target = document.getElementById(`ctab-${tabName}`);
            if (target) target.classList.remove('hidden');
            document.body.classList.toggle('ev-helpers', tabName === 'helpers');

            const titles = {
                overview: ['Overview', (window.__evSub || 'Rent still to collect and issues to fix.')],
                plots: ['Plots & Units', 'Manage occupancy, rent status, and unit PINs across estates.'],
                rent: ['Rent', 'Track monthly rent collection, filter by status, and mark units paid.'],
                expenses: ['Expenses', 'Track and batch-record property expenses per estate.'],
                maintenance: ['Maintenance Tickets', 'Review tenant issues, add notes, and update status.'],
                notices: ['Estate Notices', 'Publish announcements to tenants across your estates.'],
                helpers: ['Helper Contacts', 'Trusted plumbers, electricians, cleaners, and security contacts.'],
                tenants: ['Tenants', 'Who they are, when they moved in and their deposit.'],
                past: ['Past tenants', 'Everyone who has moved out, with a PDF analysis of the tenancy.'],
                payout: ['Payout breakdown', 'Where this month\'s rent goes.']
            };
            const titleEl = document.getElementById('caretaker-page-title');
            const subEl = document.getElementById('caretaker-page-subtitle');
            if (titles[tabName]) {
                if (titleEl) titleEl.textContent = titles[tabName][0];
                if (subEl) subEl.textContent = titles[tabName][1];
            }

            document.querySelectorAll('.caretaker-sidebar-btn').forEach(btn => {
                if (btn.dataset.ctab === tabName) {
                    btn.className = 'caretaker-sidebar-btn w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold bg-espresso text-white shadow-sm transition-all';
                } else {
                    btn.className = 'caretaker-sidebar-btn w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-ink-muted hover:bg-surface hover:text-ink transition-all';
                }
            });

            document.querySelectorAll('.caretaker-mobile-btn').forEach(btn => {
                if (btn.dataset.ctab === tabName) {
                    btn.className = 'caretaker-mobile-btn flex flex-col items-center gap-1 w-14 text-espresso transition-colors';
                } else {
                    btn.className = 'caretaker-mobile-btn flex flex-col items-center gap-1 w-14 text-ink-subtle hover:text-ink transition-colors';
                }
            });
        }

        function openShareLinkModal() {
            const card = document.getElementById('modal-card');
            card.innerHTML = `
                <div class="flex items-center justify-between mb-4">
                    <h3 class="text-lg font-bold text-ink">Share Tenant Portal Link</h3>
                    <button onclick="closeModal()" class="w-8 h-8 rounded-full bg-surface flex items-center justify-center text-ink-muted hover:text-ink">${closeIconSVG}</button>
                </div>
                <p class="text-xs text-ink-muted mb-4">Send this universal link to tenants so they can select their estate, verify their unit PIN, and pay rent.</p>
                <div class="flex items-center justify-between gap-2 p-3.5 rounded-2xl bg-surface border border-black/[0.06] mb-5">
                    <span id="share-link-text" class="text-xs sm:text-sm font-mono font-semibold text-ink truncate">__RS_SHARE__</span>
                    <button onclick="copyShareLink()" class="px-3.5 py-1.5 rounded-xl bg-espresso text-white text-xs font-semibold shrink-0 hover:bg-espresso-hover transition-all">Copy</button>
                </div>
                <button onclick="closeModal()" class="w-full py-3 rounded-2xl bg-surface hover:bg-[#EAE7E0] text-ink text-xs font-semibold transition-all">Done</button>
            `;
            document.getElementById('modal-overlay').classList.remove('hidden');
        }

        function togglePinVerificationSetting(enabled) {
            pinVerificationEnabled = Boolean(enabled);
            saveAppState();
            showToast(`PIN verification ${pinVerificationEnabled ? 'enabled' : 'disabled'}.`);
        }

        function toggleNotificationPref(key, enabled) {
            notificationsEnabled[key] = Boolean(enabled);
            saveAppState();
            showToast('Notification preference updated.');
        }

        function resetDemoState() {
            localStorage.removeItem(STORAGE_KEY);
            location.reload();
        }

