        // ==========================================
        // STEP 1 & 2 RENDERING + PIN VERIFICATION
        // ==========================================
        function renderPlots() {
            const container = document.getElementById('plots-list');
            container.innerHTML = plotsData.map(plot => {
                const landlordName = plot.landlord || defaultLandlords[plot.id] || 'Estate Landlord';
                return `
                <button
                    onclick="selectPlot('${plot.id}')"
                    class="group w-full bg-white rounded-[1.75rem] p-6 sm:p-8 shadow-soft hover:shadow-card-hover hover:-translate-y-0.5 border border-black/[0.04] flex items-center gap-5 sm:gap-6 text-left transition-all duration-200 active:scale-[0.985]"
                >
                    <div class="w-16 h-16 rounded-2xl ${plot.badgeBg} flex items-center justify-center shrink-0">
                        ${plot.icon || plotIcons[plot.id] || plotIcons.ken}
                    </div>
                    <div class="flex-1 min-w-0">
                        <h3 class="text-lg sm:text-xl font-bold text-ink truncate">${plot.name}</h3>
                        <p class="text-xs sm:text-sm text-ink-muted mt-1.5 truncate">${plot.category} • Landlord: ${landlordName} • ${plot.units.length} units</p>
                    </div>
                    <div class="circle-chevron-btn">${chevronSVG}</div>
                </button>
            `;
            }).join('');
        }

        function selectPlot(plotId) {
            currentPlot = plotsData.find(p => p.id === plotId) || plotsData[0];
            const landlordName = currentPlot.landlord || defaultLandlords[currentPlot.id] || 'Estate Landlord';
            document.getElementById('selected-plot-title').textContent = currentPlot.name;
            const landlordEl = document.getElementById('selected-plot-landlord');
            if (landlordEl) {
                landlordEl.innerHTML = `
                    <svg class="w-3.5 h-3.5 text-ink-muted shrink-0" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"/>
                    </svg>
                    <span>Landlord: ${landlordName}</span>
                `;
            }
            document.getElementById('selected-plot-subtitle').textContent = `${currentPlot.category} • Select your unit`;
            document.getElementById('unit-search-input').value = '';
            renderUnits(currentPlot.units);
            goToStep('units');
        }

        function renderUnits(unitsList) {
            const container = document.getElementById('units-list');
            if (!unitsList.length) {
                container.innerHTML = `<div class="text-center py-10 text-sm text-ink-subtle col-span-full">No matching units found.</div>`;
                return;
            }
            container.innerHTML = unitsList.map(unit => {
                const statusStyle = unit.status === 'Available'
                    ? 'bg-gold-soft text-[#8C6D23]'
                    : 'bg-emerald-50 text-emerald-700';
                return `
                    <button
                        onclick="selectUnit('${unit.id}')"
                        class="group w-full bg-white rounded-[1.75rem] p-6 sm:p-8 shadow-soft hover:shadow-card-hover hover:-translate-y-0.5 border border-black/[0.04] flex items-center justify-between gap-4 text-left transition-all duration-200 active:scale-[0.985]"
                    >
                        <div class="min-w-0">
                            <div class="flex items-center gap-2.5 flex-wrap">
                                <h3 class="text-lg sm:text-xl font-bold text-ink">${unit.name}</h3>
                                <span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${statusStyle}">${unit.status}</span>
                            </div>
                            <p class="text-xs sm:text-sm text-ink-muted mt-1.5 truncate">${unit.floor} • Ksh ${Number(unit.rent).toLocaleString()}/mo</p>
                        </div>
                        <div class="circle-chevron-btn">${chevronSVG}</div>
                    </button>
                `;
            }).join('');
        }

        function filterUnits(query) {
            const q = query.trim().toLowerCase();
            const filtered = currentPlot.units.filter(u =>
                u.name.toLowerCase().includes(q) ||
                u.floor.toLowerCase().includes(q) ||
                u.status.toLowerCase().includes(q) ||
                (u.tenant && u.tenant.toLowerCase().includes(q))
            );
            renderUnits(filtered);
        }

        function selectUnit(unitId) {
            const targetUnit = currentPlot.units.find(u => u.id === unitId);
            if (!targetUnit) return;
//#if app
            let staff = false; try { const r = parent.eval('session && session.role'); staff = r === 'caretaker' || r === 'landlord' || r === 'agent'; } catch (e) {}
            if (pinVerificationEnabled && !staff) {
//#else
            if (pinVerificationEnabled) {
//#endif
                openUnitVerificationModal(targetUnit);
            } else {
                enterUnitPortal(targetUnit);
            }
        }

        function openUnitVerificationModal(unit) {
            const card = document.getElementById('modal-card');
            card.innerHTML = `
                <div class="flex items-center justify-between mb-4">
                    <div>
                        <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-gold-soft text-[#8C6D23] text-[10px] font-semibold uppercase tracking-wider mb-1.5">
                            Quick Unit Check
                        </span>
                        <h3 class="text-lg font-bold text-ink">${unit.name} • ${currentPlot.name}</h3>
                    </div>
                    <button onclick="closeModal()" class="w-8 h-8 rounded-full bg-surface flex items-center justify-center text-ink-muted hover:text-ink">${closeIconSVG}</button>
                </div>
                <p class="text-xs text-ink-muted mb-4 leading-relaxed">
                    Verify your registered phone number or 4-digit unit PIN to open your tenant portal.
                </p>
                <form onsubmit="submitUnitVerification(event, '${unit.id}')" class="space-y-4">
                    <div>
                        <label class="block text-xs font-semibold text-ink-muted mb-1.5">Phone Number or 4-Digit PIN</label>
                        <input id="verify-credential-input" required type="text" placeholder="e.g. ${unit.pin} or ${unit.phone}" class="w-full px-4 py-3 rounded-xl bg-surface text-sm font-medium text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-espresso/20">
                        <p id="verify-error-msg" class="hidden text-xs text-red-600 font-medium mt-1.5">Enter your unit PIN or registered phone number, or tap Demo Autofill.</p>
                    </div>
                    <div class="flex items-center justify-between bg-surface rounded-xl px-3.5 py-2.5 text-[11px] text-ink-muted">
//#if app
                        <span>Demo PIN: <strong class="font-mono text-ink">${unit.pin}</strong> • <strong class="text-ink">${unit.phone}</strong></span>
                        <button type="button" onclick="autofillDemoCredential('${unit.pin}')" class="text-espresso font-bold underline hover:text-espresso-hover">
//#else
                        <span>Demo PIN: <strong class="font-mono text-ink">1234</strong> or <strong class="font-mono text-ink">${unit.pin}</strong> • <strong class="text-ink">${unit.phone}</strong></span>
                        <button type="button" onclick="autofillDemoCredential('1234')" class="text-espresso font-bold underline hover:text-espresso-hover">
//#endif
                            Demo Autofill
                        </button>
                    </div>
                    <button type="button" onclick="unitGoogleSignIn('${unit.id}')" class="w-full flex items-center justify-center gap-2.5 py-3 rounded-2xl bg-white border border-[#D9D5CC] text-sm font-semibold text-ink hover:bg-surface transition-all">
                        <svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z"/><path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 019.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 000 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>
                        Continue with Google
                    </button>
                    <p id="unit-google-msg" class="hidden text-[11px] text-red-600 font-medium"></p>
                    <div class="flex gap-2.5 pt-1">
                        <button type="button" onclick="enterUnitPortal(currentPlot.units.find(u => u.id === '${unit.id}')); closeModal();" class="px-4 py-3 rounded-2xl bg-surface hover:bg-[#EAE7E0] text-xs font-semibold text-ink-muted transition-all">
                            Skip
                        </button>
                        <button type="submit" class="flex-1 py-3.5 rounded-2xl bg-espresso hover:bg-espresso-hover text-white text-sm font-semibold transition-all">
                            Enter Portal
                        </button>
                    </div>
                </form>
            `;
            document.getElementById('modal-overlay').classList.remove('hidden');
            setTimeout(() => {
                const inp = document.getElementById('verify-credential-input');
                if (inp) inp.focus();
            }, 50);
        }

        async function unitGoogleSignIn(unitId) {
            const unit = currentPlot.units.find(u => u.id === unitId), msg = document.getElementById('unit-google-msg');
            const say = t => { if (msg) { msg.textContent = t; msg.classList.remove('hidden'); } };
            let fn = null; try { fn = window.top.rfTenantGoogle; } catch (e) {}
            if (!fn) { say('Google sign-in works from your real plot link. Ask your caretaker for it.'); return; }
            const r = await fn({ token: currentPlot.token || '', unit: String(unit.name || '').replace(/^Unit\s+/i, '') });
            if (r) say(r);
        }

        function autofillDemoCredential(pin) {
            const inp = document.getElementById('verify-credential-input');
            const err = document.getElementById('verify-error-msg');
            if (inp) inp.value = pin;
            if (err) err.classList.add('hidden');
        }

//#if portal
        const DEMO_PIN = '1234'; // demo password - remove before going live
//#endif
        function submitUnitVerification(e, unitId) {
            e.preventDefault();
            const unit = currentPlot.units.find(u => u.id === unitId);
            const rawVal = (document.getElementById('verify-credential-input').value || '').trim().toLowerCase();
            const cleanPhone = (unit.phone || '').replace(/\s+/g, '').toLowerCase();
            const inputCompact = rawVal.replace(/\s+/g, '');
//#if app
            const matchesPin = rawVal === String(unit.pin).toLowerCase();
//#else
            const matchesPin = rawVal === String(unit.pin).toLowerCase() || (!!window.RF_DEMO && rawVal === DEMO_PIN);
//#endif
            const matchesPhone = cleanPhone && (inputCompact === cleanPhone || cleanPhone.endsWith(inputCompact));

            if (!matchesPin && !matchesPhone) {
                document.getElementById('verify-error-msg').classList.remove('hidden');
                return;
            }
            closeModal();
            enterUnitPortal(unit);
            showToast(`Verified ${unit.name} • Welcome, ${unit.tenant || 'Tenant'}`);
        }

        function enterUnitPortal(unit) {
            if (!unit) return;
            currentUnit = unit;
            rentPaid = Boolean(currentUnit.isPaid);

            // Generate deterministic, unique payment history per plot + unit
            const baseSeed = `${currentPlot.id}-${currentUnit.id}`.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
            const makeRef = (monthOffset) => {
                const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
                let out = '';
                for (let i = 0; i < 10; i++) {
                    out += chars[(baseSeed * (i + 3) + monthOffset * 17 + i * 7) % chars.length];
                }
                return out;
            };
            const baseMonthly = Number(currentUnit.rent || 0) + Number(currentUnit.water || 0) + Number(currentUnit.serviceFee || 0);
            const waterDrift = (baseSeed % 3) * 100;
            const decAmt = baseMonthly;
            const novAmt = Math.max(0, baseMonthly - waterDrift);
            const octAmt = baseMonthly + ((baseSeed % 2 === 0 ? 1 : -1) * 50);

            if (!Array.isArray(currentUnit.paymentHistory)) {
                currentUnit.paymentHistory = currentUnit.status === 'Available' ? [] : [
                    { title: 'December 2026 Rent & Utilities', date: `0${(baseSeed % 5) + 1} Dec 2026`, ref: makeRef(1), amount: decAmt },
                    { title: 'November 2026 Rent & Utilities', date: `0${(baseSeed % 4) + 1} Nov 2026`, ref: makeRef(2), amount: novAmt },
                    { title: 'October 2026 Rent & Utilities', date: `0${(baseSeed % 6) + 1} Oct 2026`, ref: makeRef(3), amount: octAmt }
                ];
            }
            paymentHistory = currentUnit.paymentHistory;

            const residentLabel = currentUnit.tenant && currentUnit.tenant !== 'Vacant' ? currentUnit.tenant : 'Tenant';
            document.getElementById('sidebar-unit-name').textContent = `${currentUnit.name} • ${residentLabel}`;
            document.getElementById('sidebar-plot-name').textContent = `${currentPlot.name} • ${currentPlot.category}`;
            document.getElementById('mobile-header-title').textContent = `${currentUnit.name} • ${currentPlot.name}`;
            document.getElementById('desktop-status-pill').textContent = `${currentUnit.name} • ${currentPlot.name}`;
            document.getElementById('settings-unit').textContent = `${currentUnit.name} (${residentLabel})`;
            document.getElementById('settings-plot').textContent = currentPlot.name;
            document.getElementById('settings-rent').textContent = `Ksh ${Number(currentUnit.rent).toLocaleString()}/mo`;
            document.getElementById('settings-phone').textContent = `${currentUnit.phone || '0712 345 678'} • PIN ${currentUnit.pin || '1103'}`;

            const waterAmt = Number(currentUnit.water || 0);
            const serviceAmt = Number(currentUnit.serviceFee || 0);
            const utilTotal = waterAmt + serviceAmt;
            document.getElementById('home-utilities-total').textContent = `Ksh ${utilTotal.toLocaleString()}`;
            document.getElementById('bill-rent-line').textContent = `Ksh ${Number(currentUnit.rent).toLocaleString()}`;
            document.getElementById('bill-water-line').textContent = `Ksh ${waterAmt.toLocaleString()}`;
            document.getElementById('bill-service-line').textContent = `Ksh ${serviceAmt.toLocaleString()}`;
            document.getElementById('bill-util-subtotal').textContent = `Ksh ${utilTotal.toLocaleString()}`;

            saveAppState();
            updateRentUI();
            renderPaymentHistory();
            renderTickets();
            renderTenantNotices();
            renderTenantHelpers();
            switchTab('home');
            goToStep('portal');
        }

        function goToStep(step) {
            ['plots', 'units', 'portal', 'caretaker'].forEach(id => {
                const el = document.getElementById(`view-${id}`);
                if (!el) return;
                if (id === step) {
                    el.classList.remove('hidden');
                    el.classList.add('flex');
                } else {
                    el.classList.add('hidden');
                    el.classList.remove('flex');
                }
            });
            window.scrollTo({ top: 0, behavior: 'instant' });
        }

