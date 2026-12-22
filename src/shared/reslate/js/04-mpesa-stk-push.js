        // =========================================================
        // M-PESA STK PUSH  (number -> amount -> push -> wait -> record)
        // =========================================================
        // Your Daraja keys (consumer key/secret, passkey, shortcode) must stay on YOUR server.
        // Point these two URLs at the backend that talks to Safaricom:
        //   POST pushUrl   body {phone:"2547XXXXXXXX", amount, account, unit, plot}
        //                  -> {checkoutRequestId:"ws_CO_..."}   (or {error:"..."})
        //   GET  statusUrl ?checkoutRequestId=ws_CO_...
        //                  -> {status:"pending"|"success"|"failed"|"cancelled", receipt:"QGH7...", message:"..."}
        // While pushUrl is empty the portal runs in DEMO mode (no money moves).
        const STK_CONFIG = {
            pushUrl: '',
            statusUrl: '',
            headers: {},
            pollMs: 3000,
            timeoutMs: 90000
        };
        try { Object.assign(STK_CONFIG, (window.parent && window.parent.RS_STK_CONFIG) || {}); } catch (e) { /* standalone: keep defaults */ }
        let stkRun = 0;
        const stkDemo = {};

        function normalizeKePhone(raw) {
            let d = String(raw || '').replace(/\D/g, '');
            if (d.startsWith('254')) { /* ok */ }
            else if (d.startsWith('0')) d = '254' + d.slice(1);
            else if (/^[17]\d{8}$/.test(d)) d = '254' + d;
            return /^254[17]\d{8}$/.test(d) ? d : '';
        }

        function unitAccount() {
            const unitNo = String(currentUnit.name || '').replace(/^Unit\s+/i, '');
            const plot = String((currentPlot && currentPlot.name) || '').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase();
            return currentUnit.acct || `U${unitNo}-${plot}`;
        }

        function stkView(html) {
            document.getElementById('modal-card').innerHTML = html;
        }

        function stkSpinner() {
            return '<div class="w-14 h-14 mx-auto rounded-full border-4 border-emerald-100 border-t-emerald-600 animate-spin"></div>';
        }

        function openPaymentModal() {
            stkRun++;
            const totalBalance = getUnitTotalDue(currentUnit);
            if (rentPaid || totalBalance === 0) {
                stkView(`
                    <div class="flex items-center justify-between mb-4">
                        <h3 class="text-lg font-bold text-ink">Rent Already Paid</h3>
                        <button onclick="closeModal()" class="w-8 h-8 rounded-full bg-surface flex items-center justify-center text-ink-muted hover:text-ink">${closeIconSVG}</button>
                    </div>
                    <p class="text-sm text-ink-muted mb-5">${currentUnit.name} at ${currentPlot.name} has no pending balance for this month.</p>
                    <button onclick="closeModal()" class="w-full py-3 rounded-2xl bg-espresso text-white text-sm font-semibold">Done</button>
                `);
                document.getElementById('modal-overlay').classList.remove('hidden');
                return;
            }

            stkView(`
                <div class="flex items-center justify-between mb-4">
                    <div>
                        <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold uppercase tracking-wider mb-1">M-Pesa STK Push${STK_CONFIG.pushUrl ? '' : (stkDirect() ? ' \u2022 ' + (STK_CONFIG.env === 'production' ? 'Live' : 'Sandbox') : ' \u2022 Demo')}</span>
                        <h3 class="text-lg font-bold text-ink">Pay Rent \u2022 ${currentUnit.name}</h3>
                    </div>
                    <button onclick="closeModal()" class="w-8 h-8 rounded-full bg-surface flex items-center justify-center text-ink-muted hover:text-ink">${closeIconSVG}</button>
                </div>
                <form onsubmit="submitMpesaPayment(event)" class="space-y-4" novalidate>
                    <div class="p-4 rounded-2xl bg-surface flex items-center justify-between">
                        <span class="text-xs font-medium text-ink-muted">Balance due</span>
                        <span class="text-lg font-bold text-ink tabular-nums">Ksh ${totalBalance.toLocaleString()}</span>
                    </div>
                    <div>
                        <label for="mpesa-phone-input" class="block text-xs font-semibold text-ink-muted mb-1.5">1. Your M-Pesa number</label>
                        <input id="mpesa-phone-input" type="tel" inputmode="tel" autocomplete="tel" value="${currentUnit.phone || ''}" placeholder="07XX XXX XXX" class="w-full px-4 py-3 rounded-xl bg-surface text-sm font-medium text-ink focus:outline-none focus:ring-2 focus:ring-emerald-600/20">
                    </div>
                    <div>
                        <div class="flex items-center justify-between mb-1.5">
                            <label for="mpesa-amount-input" class="block text-xs font-semibold text-ink-muted">2. Amount (Ksh)</label>
                            <button type="button" onclick="document.getElementById('mpesa-amount-input').value=${totalBalance}" class="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800">Pay full balance</button>
                        </div>
                        <input id="mpesa-amount-input" type="text" inputmode="numeric" autocomplete="off" value="${totalBalance}" placeholder="Enter amount" class="w-full px-4 py-3 rounded-xl bg-surface text-sm font-semibold text-ink tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/20">
                    </div>
                    <p id="mpesa-form-error" class="hidden text-xs font-medium text-red-600"></p>
                    <button type="submit" class="w-full py-3.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-all active:scale-[0.985]">Send STK Push</button>
                    <p class="text-[11px] text-ink-subtle text-center">You will get an M-Pesa prompt on your phone. Enter your PIN to approve.</p>
                </form>
            `);
            document.getElementById('modal-overlay').classList.remove('hidden');
        }

        // ---- direct Daraja calls (sandbox testing: keys live in RS_STK_CONFIG on the main page) ----
        const stkTok = { v: '', exp: 0 };
        function stkDirect() { return !STK_CONFIG.pushUrl && !!(STK_CONFIG.consumerKey && STK_CONFIG.consumerSecret && STK_CONFIG.shortcode && STK_CONFIG.passkey); }
        function stkBase() { const px = STK_CONFIG.proxy ? String(STK_CONFIG.proxy).replace(/\/*$/, '/') : ''; return px + (STK_CONFIG.env === 'production' ? 'https://api.safaricom.co.ke' : 'https://sandbox.safaricom.co.ke'); }
        function stkStamp() {
            const d = new Date(), q = (n) => String(n).padStart(2, '0');
            return d.getFullYear() + q(d.getMonth() + 1) + q(d.getDate()) + q(d.getHours()) + q(d.getMinutes()) + q(d.getSeconds());
        }
        async function stkFetch(url, opt) {
            try { return await fetch(url, opt); }
            catch (e) { throw new Error(STK_CONFIG.proxy ? 'Could not reach the proxy. Check the proxy address in RS_STK_CONFIG and that the worker is deployed.' : 'The browser blocks direct calls to Safaricom. Deploy cors-worker.js (2 minutes, free) and put its address in RS_STK_CONFIG proxy.'); }
        }
        async function stkToken() {
            if (stkTok.v && Date.now() < stkTok.exp) return stkTok.v;
            const r = await stkFetch(stkBase() + '/oauth/v1/generate?grant_type=client_credentials', {
                headers: { Authorization: 'Basic ' + btoa(STK_CONFIG.consumerKey + ':' + STK_CONFIG.consumerSecret) }
            });
            const d = await r.json().catch(() => ({}));
            if (!r.ok || !d.access_token) throw new Error('M-Pesa login failed. Check the consumer key and secret.');
            stkTok.v = d.access_token; stkTok.exp = Date.now() + (Number(d.expires_in || 3600) - 60) * 1000;
            return stkTok.v;
        }
        async function stkDaraja(path, body) {
            const r = await stkFetch(stkBase() + path, {
                method: 'POST',
                headers: { Authorization: 'Bearer ' + (await stkToken()), 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            return { ok: r.ok, data: await r.json().catch(() => ({})) };
        }

        // ---- server mode: your own /api/mpesa function on Vercel (no CORS, keys stay out of the relay) ----
        function stkSrv() { const p = String(STK_CONFIG.proxy || ''); return /\/api\/mpesa$/.test(p) ? p : ''; }
        async function stkSrvCall(body) {
            const k = { env: STK_CONFIG.env, consumerKey: STK_CONFIG.consumerKey, consumerSecret: STK_CONFIG.consumerSecret, shortcode: STK_CONFIG.shortcode, passkey: STK_CONFIG.passkey, callbackUrl: STK_CONFIG.callbackUrl };
            let r;
            try { r = await fetch(stkSrv(), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({}, k, body)) }); }
            catch (e) { throw new Error('Could not reach /api/mpesa. Open the live site address (not a preview) and make sure api/mpesa.js is deployed.'); }
            const j = await r.json().catch(() => ({}));
            if (r.status === 404) throw new Error('/api/mpesa was not found. Deploy the api folder with mpesa.js on Vercel.');
            if (!r.ok || j.error) throw new Error(j.error || 'The payment server returned an error (' + r.status + ').');
            return j;
        }

        async function stkRequest(phone, amount) {
            if (stkSrv()) {
                const d = await stkSrvCall({ action: 'push', amount: amount, phone: phone, accountRef: String(unitAccount()).slice(0, 12), desc: 'Rent' });
                if (!d.cid) throw new Error('M-Pesa rejected the request.');
                return d.cid;
            }
            if (stkDirect()) {
                const ts = stkStamp();
                const { ok, data } = await stkDaraja('/mpesa/stkpush/v1/processrequest', {
                    BusinessShortCode: STK_CONFIG.shortcode,
                    Password: btoa(STK_CONFIG.shortcode + STK_CONFIG.passkey + ts),
                    Timestamp: ts,
                    TransactionType: STK_CONFIG.txnType || 'CustomerPayBillOnline',
                    Amount: amount, PartyA: phone, PartyB: STK_CONFIG.shortcode, PhoneNumber: phone,
                    CallBackURL: STK_CONFIG.callbackUrl || 'https://example.com/stk-callback',
                    AccountReference: String(unitAccount()).slice(0, 12),
                    TransactionDesc: 'Rent'
                });
                if (!ok || String(data.ResponseCode) !== '0') throw new Error(data.errorMessage || data.ResponseDescription || 'M-Pesa rejected the request.');
                return data.CheckoutRequestID;
            }
            if (!STK_CONFIG.pushUrl) {
                const id = 'DEMO-' + Date.now();
                stkDemo[id] = Date.now();
                return id;
            }
            const res = await fetch(STK_CONFIG.pushUrl, {
                method: 'POST',
                headers: Object.assign({ 'Content-Type': 'application/json' }, STK_CONFIG.headers),
                body: JSON.stringify({ phone, amount, account: unitAccount(), unit: currentUnit.name, plot: currentPlot.name })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || data.error) throw new Error(data.error || data.message || data.errorMessage || 'Could not send the M-Pesa request.');
            const id = data.checkoutRequestId || data.CheckoutRequestID || data.id;
            if (!id) throw new Error('The payment service did not return a request id.');
            return id;
        }

        async function stkStatus(id) {
            if (String(id).startsWith('DEMO-')) {
                if (Date.now() - stkDemo[id] < 4500) return { state: 'pending' };
                const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
                let ref = ''; for (let i = 0; i < 10; i++) ref += chars[Math.floor(Math.random() * chars.length)];
                return { state: 'success', receipt: ref };
            }
            if (stkSrv()) {
                const d = await stkSrvCall({ action: 'status', cid: id });
                if (d.status === 'paid') return { state: 'success', receipt: 'STK' + String(id).slice(-7).toUpperCase() };
                if (d.status === 'cancelled') return { state: 'failed', message: 'You cancelled the request on your phone.' };
                if (d.status === 'failed') return { state: 'failed', message: d.desc || 'The payment did not go through.' };
                return { state: 'pending' };
            }
            if (stkDirect()) {
                const ts = stkStamp();
                const { data } = await stkDaraja('/mpesa/stkpushquery/v1/query', {
                    BusinessShortCode: STK_CONFIG.shortcode,
                    Password: btoa(STK_CONFIG.shortcode + STK_CONFIG.passkey + ts),
                    Timestamp: ts, CheckoutRequestID: id
                });
                if (data.ResultCode === undefined) return { state: 'pending' }; // "being processed" until the customer answers
                const rc = Number(data.ResultCode);
                if (rc === 0) return { state: 'success', receipt: 'STK' + String(id).slice(-7).toUpperCase() };
                return { state: 'failed', message: rc === 1032 ? 'You cancelled the request on your phone.' : (data.ResultDesc || 'The payment did not go through.') };
            }
            const url = STK_CONFIG.statusUrl + (STK_CONFIG.statusUrl.includes('?') ? '&' : '?') + 'checkoutRequestId=' + encodeURIComponent(id);
            const res = await fetch(url, { headers: STK_CONFIG.headers });
            const d = await res.json().catch(() => ({}));
            const st = String(d.status || d.state || '').toLowerCase();
            const code = d.resultCode !== undefined ? Number(d.resultCode) : (d.ResultCode !== undefined ? Number(d.ResultCode) : null);
            const receipt = d.receipt || d.mpesaReceiptNumber || d.MpesaReceiptNumber || '';
            if (['success', 'paid', 'completed', 'complete'].includes(st) || code === 0) return { state: 'success', receipt };
            if (['failed', 'cancelled', 'canceled', 'timeout', 'error'].includes(st) || (code !== null && code !== 0)) {
                return { state: 'failed', message: d.message || d.resultDesc || d.ResultDesc || (st === 'cancelled' || code === 1032 ? 'You cancelled the request on your phone.' : 'The payment did not go through.') };
            }
            return { state: 'pending' };
        }

        function stkFail(title, msg) {
            stkView(`
                <div class="text-center py-2">
                    <div class="w-14 h-14 mx-auto rounded-full bg-red-50 text-red-600 flex items-center justify-center mb-4">
                        <svg class="w-7 h-7" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
                    </div>
                    <h3 class="text-lg font-bold text-ink mb-1">${title}</h3>
                    <p class="text-sm text-ink-muted mb-5">${msg}</p>
                </div>
                <div class="grid grid-cols-2 gap-3">
                    <button onclick="closeModal()" class="py-3 rounded-2xl bg-surface text-ink text-sm font-semibold">Close</button>
                    <button onclick="openPaymentModal()" class="py-3 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold">Try again</button>
                </div>
            `);
        }

        function recordStkPayment(amount, receipt, phone) {
            const MONS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
            const now = new Date();
            const dateStr = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
            const balBefore = getUnitTotalDue(currentUnit);
            const remaining = Math.max(0, balBefore - amount);

            if (!Array.isArray(currentUnit.paymentHistory)) currentUnit.paymentHistory = [];
            currentUnit.paymentHistory.unshift({
                title: `${now.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })} Rent (${currentUnit.name})`,
                date: `${dateStr} \u2022 ${phone}`,
                ref: receipt,
                amount
            });
            paymentHistory = currentUnit.paymentHistory;

            currentUnit._bal = remaining;
            if (remaining === 0) { currentUnit.isPaid = true; rentPaid = true; }

            if (Array.isArray(currentUnit.hist)) {
                const label = `${MONS[now.getMonth()]} ${now.getFullYear()}`;
                let h = currentUnit.hist.find(x => x.m === label);
                if (!h) { h = { m: label, due: balBefore, paid: 0, st: 'overdue', date: '' }; currentUnit.hist.unshift(h); }
                h.paid = (Number(h.paid) || 0) + amount;
                h.date = `${MONS[now.getMonth()]} ${now.getDate()}`;
                h.st = h.paid >= (Number(h.due) || 0) ? 'paid' : 'partial';
            }

            activityFeed.unshift({
                type: 'payment',
                plotId: currentPlot.id,
                title: `M-Pesa Received \u2022 ${currentUnit.name} (${currentPlot.shortName || currentPlot.name})`,
                sub: `Ref: ${receipt}`,
                amount: `+Ksh ${amount.toLocaleString()}`,
                time: 'Just now'
            });

            try { parent.postMessage({ rs: 'pay', plot: currentPlot.id, unit: currentUnit.id, amount: amount, ref: receipt, phone: phone }, '*'); } catch (e) { /* standalone */ }
            saveAppState();
            updateRentUI();
            renderPaymentHistory();
            renderCaretakerAll();
        }

        async function submitMpesaPayment(e) {
            e.preventDefault();
            const errEl = document.getElementById('mpesa-form-error');
            const showErr = (t) => { errEl.textContent = t; errEl.classList.remove('hidden'); };
            const balance = getUnitTotalDue(currentUnit);
            const phone = normalizeKePhone(document.getElementById('mpesa-phone-input').value);
            const amount = Math.floor(Number(String(document.getElementById('mpesa-amount-input').value).replace(/[^\d.]/g, '')));

            if (!phone) return showErr('Enter a valid Safaricom number, e.g. 0712 345 678.');
            if (!amount || amount < 1) return showErr('Enter the amount you want to pay.');
            if (amount > balance) return showErr(`The most you can pay is Ksh ${balance.toLocaleString()}.`);

            const run = ++stkRun;
            const shown = '0' + phone.slice(3, 6) + ' ' + '***' + ' ' + phone.slice(-3);
            stkView(`
                <div class="text-center py-4">
                    ${stkSpinner()}
                    <h3 class="text-lg font-bold text-ink mt-5 mb-1">Sending request\u2026</h3>
                    <p class="text-sm text-ink-muted">Ksh ${amount.toLocaleString()} to ${shown}</p>
                </div>
            `);

            let id;
            try { id = await stkRequest(phone, amount); }
            catch (err) { if (run === stkRun) stkFail('Could not send the request', (err && err.message) || 'Please try again.'); return; }
            if (run !== stkRun) return;

            stkView(`
                <div class="text-center py-2">
                    ${stkSpinner()}
                    <h3 class="text-lg font-bold text-ink mt-5 mb-1">Check your phone</h3>
                    <p class="text-sm text-ink-muted mb-1">An M-Pesa prompt for <b class="text-ink">Ksh ${amount.toLocaleString()}</b> was sent to <b class="text-ink">${shown}</b>.</p>
                    <p class="text-xs text-ink-subtle mb-5">Enter your M-Pesa PIN to approve. This page updates by itself.</p>
                </div>
                <button onclick="stkRun++; closeModal()" class="w-full py-3 rounded-2xl bg-surface text-ink text-sm font-semibold">Cancel</button>
            `);

            const started = Date.now();
            while (run === stkRun) {
                await new Promise(r => setTimeout(r, STK_CONFIG.pollMs));
                if (run !== stkRun) return;
                let r;
                try { r = await stkStatus(id); } catch (err) { r = { state: 'pending' }; }
                if (run !== stkRun) return;
                if (r.state === 'success') {
                    const receipt = r.receipt || id;
                    recordStkPayment(amount, receipt, phone);
                    stkView(`
                        <div class="text-center py-2">
                            <div class="w-14 h-14 mx-auto rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
                                <svg class="w-7 h-7" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5"/></svg>
                            </div>
                            <h3 class="text-lg font-bold text-ink mb-1">Payment received</h3>
                            <p class="text-2xl font-bold text-emerald-700 tabular-nums mb-1">Ksh ${amount.toLocaleString()}</p>
                            <p class="text-xs text-ink-subtle mb-5">M-Pesa code <span class="font-mono font-semibold text-ink-muted">${receipt}</span></p>
                        </div>
                        <button onclick="closeModal(); switchTab('history')" class="w-full py-3.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold">View payment history</button>
                    `);
                    return;
                }
                if (r.state === 'failed') { stkFail('Payment not completed', r.message || 'The payment did not go through.'); return; }
                if (Date.now() - started > STK_CONFIG.timeoutMs) { stkFail('No response yet', 'We did not hear back from M-Pesa. If money was taken, it will show in your history shortly.'); return; }
            }
        }

        function openMaintenanceModal() {
            switchTab('support');
            const descInput = document.getElementById('support-description');
            if (descInput) descInput.focus();
        }

        // Initialize App
        renderPlots();
        renderTenantNotices();
        renderTenantHelpers();
        renderCaretakerAll();
        const pinToggle = document.getElementById('setting-pin-toggle');
        if (pinToggle) pinToggle.checked = pinVerificationEnabled;
        const rentNotifToggle = document.getElementById('setting-notif-rent');
        if (rentNotifToggle) rentNotifToggle.checked = notificationsEnabled.rent;
        const noticeNotifToggle = document.getElementById('setting-notif-notices');
        if (noticeNotifToggle) noticeNotifToggle.checked = notificationsEnabled.notices;

