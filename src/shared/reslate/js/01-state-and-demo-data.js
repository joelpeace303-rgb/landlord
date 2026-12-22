        const STORAGE_KEY = 'reslate_portal_state_v2';

        const closeIconSVG = '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>';
        const checkCircleIconSVG = '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>';

        const plotIcons = {
            ken: '<svg class="w-7 h-7" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25"/></svg>',
            jogo: '<svg class="w-7 h-7" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 3.75h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008z"/></svg>',
            wek: '<svg class="w-7 h-7" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13.5 21v-7.5a.75.75 0 01.75-.75h3a.75.75 0 01.75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349m-16.5 11.65V9.35m0 0a3.001 3.001 0 003.75-.615A2.993 2.993 0 009.75 9.75c.896 0 1.7-.393 2.25-1.016a2.993 2.993 0 002.25 1.016c.896 0 1.7-.393 2.25-1.016a3.001 3.001 0 003.75.614m-16.5 0a3.004 3.004 0 01-.621-4.72L4.318 3.44A1.5 1.5 0 015.378 3h13.243a1.5 1.5 0 011.06.44l1.19 1.189a3 3 0 01-.621 4.72m-13.5 8.65h3.75a.75.75 0 00.75-.75V13.5a.75.75 0 00-.75-.75H6.75a.75.75 0 00-.75.75v3.75c0 .415.336.75.75.75z"/></svg>',
            ondu: '<svg class="w-7 h-7" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8.25 21v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21m0 0h4.5V3.545M12.75 21h7.5V10.75M2.25 21h1.5m18 0h-18M2.25 9l4.5-1.636M18.75 3l-1.5.545m0 6.205l3 1m1.5.5l-1.5-.5M6.75 7.364V3h-3v18m3-13.636l10.5-3.819"/></svg>'
        };

        const defaultLandlords = {
            ken: 'Kenneth Kamau',
            jogo: 'Joseph Gathogo',
            wek: 'Wekesa Barasa',
            ondu: 'Peter Onduso'
        };

        const defaultPlotsData = [
            {
                id: 'ken',
                name: 'Ken Estate',
                shortName: 'Ken',
                landlord: 'Kenneth Kamau',
                category: 'Residential, Zone A',
                badgeBg: 'bg-blue-50 text-blue-700',
                icon: plotIcons.ken,
                units: [
                    { id: '1', name: 'Unit 1', floor: 'Ground Floor', status: 'Occupied', rent: 18500, water: 750, serviceFee: 500, phone: '0712 401 101', pin: '1101', tenant: 'Brian Otieno', isPaid: true },
                    { id: '2', name: 'Unit 2', floor: 'Ground Floor', status: 'Occupied', rent: 18500, water: 600, serviceFee: 500, phone: '0722 401 102', pin: '1102', tenant: 'Faith Njeri', isPaid: false },
                    { id: '3', name: 'Unit 3', floor: 'First Floor', status: 'Active Tenant', rent: 18500, water: 750, serviceFee: 500, phone: '0711 401 103', pin: '1103', tenant: 'Kevin Kiprop', isPaid: false },
                    { id: '4', name: 'Unit 4', floor: 'First Floor', status: 'Occupied', rent: 19500, water: 900, serviceFee: 500, phone: '0733 401 104', pin: '1104', tenant: 'Mercy Wambui', isPaid: true },
                    { id: '5', name: 'Unit 5', floor: 'Second Floor', status: 'Available', rent: 19500, water: 0, serviceFee: 500, phone: '0700 401 105', pin: '1105', tenant: 'Vacant', isPaid: true }
                ]
            },
            {
                id: 'jogo',
                name: 'Jogo Estate',
                shortName: 'Jogo',
                landlord: 'Joseph Gathogo',
                category: 'Apartments, Zone B',
                badgeBg: 'bg-emerald-50 text-emerald-700',
                icon: plotIcons.jogo,
                units: [
                    { id: '1', name: 'Unit 1', floor: 'Ground Floor', status: 'Occupied', rent: 14000, water: 500, serviceFee: 400, phone: '0714 502 201', pin: '2201', tenant: 'Samuel Mwangi', isPaid: true },
                    { id: '2', name: 'Unit 2', floor: 'Ground Floor', status: 'Active Tenant', rent: 14000, water: 650, serviceFee: 400, phone: '0725 502 202', pin: '2202', tenant: 'Grace Akinyi', isPaid: false },
                    { id: '3', name: 'Unit 3', floor: 'First Floor', status: 'Occupied', rent: 15000, water: 550, serviceFee: 400, phone: '0708 502 203', pin: '2203', tenant: 'Peter Karanja', isPaid: true },
                    { id: '4', name: 'Unit 4', floor: 'First Floor', status: 'Available', rent: 15000, water: 0, serviceFee: 400, phone: '0719 502 204', pin: '2204', tenant: 'Vacant', isPaid: true }
                ]
            },
            {
                id: 'wek',
                name: 'Wek Estate',
                shortName: 'Wek',
                landlord: 'Wekesa Barasa',
                category: 'Commercial, Zone C',
                badgeBg: 'bg-amber-50 text-amber-700',
                icon: plotIcons.wek,
                units: [
                    { id: '1', name: 'Unit 1', floor: 'Street Level Shop', status: 'Occupied', rent: 28000, water: 1100, serviceFee: 800, phone: '0721 603 301', pin: '3301', tenant: 'Nyeri Fresh Mart', isPaid: true },
                    { id: '2', name: 'Unit 2', floor: 'Street Level Shop', status: 'Active Tenant', rent: 28000, water: 950, serviceFee: 800, phone: '0716 603 302', pin: '3302', tenant: 'Highland Optics', isPaid: false },
                    { id: '3', name: 'Unit 3', floor: 'First Floor Office', status: 'Occupied', rent: 24000, water: 600, serviceFee: 800, phone: '0734 603 303', pin: '3303', tenant: 'Rift Legal Chambers', isPaid: false }
                ]
            },
            {
                id: 'ondu',
                name: 'Ondu Estate',
                shortName: 'Ondu',
                landlord: 'Peter Onduso',
                category: 'Residential, Zone C',
                badgeBg: 'bg-purple-50 text-purple-700',
                icon: plotIcons.ondu,
                units: [
                    { id: '1', name: 'Unit 1', floor: 'Block A', status: 'Occupied', rent: 16000, water: 700, serviceFee: 450, phone: '0710 704 401', pin: '4401', tenant: 'Daniel Muthoni', isPaid: false },
                    { id: '2', name: 'Unit 2', floor: 'Block A', status: 'Active Tenant', rent: 16000, water: 600, serviceFee: 450, phone: '0729 704 402', pin: '4402', tenant: 'Esther Chebet', isPaid: false },
                    { id: '3', name: 'Unit 3', floor: 'Block B', status: 'Available', rent: 16500, water: 0, serviceFee: 450, phone: '0702 704 403', pin: '4403', tenant: 'Vacant', isPaid: true },
                    { id: '4', name: 'Unit 4', floor: 'Block B', status: 'Occupied', rent: 16500, water: 800, serviceFee: 450, phone: '0717 704 404', pin: '4404', tenant: 'Joseph Maina', isPaid: true }
                ]
            }
        ];

        const defaultPaymentHistory = [
            { title: 'December 2026 Rent & Utilities', date: '02 Dec 2026', ref: 'SJK892LM1P', amount: 19750 },
            { title: 'November 2026 Rent & Utilities', date: '01 Nov 2026', ref: 'RGH210KP4Q', amount: 19750 },
            { title: 'October 2026 Rent & Utilities', date: '03 Oct 2026', ref: 'QWE541MN9Z', amount: 19750 }
        ];

        const defaultTickets = [
            {
                id: 'TKT-104',
                plotId: 'ken',
                unitId: '3',
                unit: 'Unit 3 • Ken Estate',
                category: 'Plumbing',
                priority: 'Normal',
                desc: 'Kitchen sink tap dripping slowly.',
                status: 'In Progress',
                caretakerNote: 'Plumber scheduled for tomorrow morning with replacement washer.'
            },
            {
                id: 'TKT-108',
                plotId: 'ken',
                unitId: '2',
                unit: 'Unit 2 • Ken Estate',
                category: 'Electrical',
                priority: 'High',
                desc: 'Balcony socket tripping the main breaker when used.',
                status: 'Open',
                caretakerNote: ''
            },
            {
                id: 'TKT-112',
                plotId: 'jogo',
                unitId: '2',
                unit: 'Unit 2 • Jogo Estate',
                category: 'Security / Locks',
                priority: 'Normal',
                desc: 'Backdoor padlock hinge feels loose.',
                status: 'In Progress',
                caretakerNote: 'Carpenter coming on Friday to tighten screws.'
            },
            {
                id: 'TKT-115',
                plotId: 'wek',
                unitId: '2',
                unit: 'Unit 2 • Wek Estate',
                category: 'General',
                priority: 'Normal',
                desc: 'Shopfront rolling shutter needs lubrication.',
                status: 'Open',
                caretakerNote: ''
            },
            {
                id: 'TKT-119',
                plotId: 'ondu',
                unitId: '1',
                unit: 'Unit 1 • Ondu Estate',
                category: 'Plumbing',
                priority: 'Emergency',
                desc: 'Bathroom shower mixer leaking behind the tile.',
                status: 'In Progress',
                caretakerNote: 'Main riser checked; replacing cartridge today.'
            }
        ];

        const defaultExpenses = [
            { id: 'EXP-201', date: '15 Dec 2026', plotId: 'ken', plot: 'Ken Estate', category: 'Plumbing', desc: 'Main riser pipe valve & water line check', amount: 6400 },
            { id: 'EXP-202', date: '12 Dec 2026', plotId: 'all', plot: 'All Estates', category: 'Cleaning', desc: 'Compound sweeping, bin clearance & garbage collection', amount: 4500 },
            { id: 'EXP-203', date: '08 Dec 2026', plotId: 'jogo', plot: 'Jogo Estate', category: 'Maintenance', desc: 'Perimeter gate hinge & padlock servicing', amount: 2800 },
            { id: 'EXP-204', date: '01 Dec 2026', plotId: 'wek', plot: 'Wek Estate', category: 'Electrical', desc: 'Corridor floodlight sensor & breaker replacement', amount: 12000 }
        ];

        const defaultNotices = [
            { id: 'NTC-1', title: 'Water Maintenance', plot: 'All Estates', message: 'Water maintenance on Tuesday at 10 AM. Supply may be interrupted until 2:00 PM during tank cleaning.', date: 'Today' },
            { id: 'NTC-2', title: 'Garbage Collection Schedule', plot: 'All Estates', message: 'Every Wednesday & Saturday morning by 7:30 AM. Kindly place bins at the gate area.', date: '2 days ago' }
        ];

        const defaultActivity = [
            { type: 'payment', plotId: 'ken', title: 'M-Pesa Received • Unit 1 (Ken)', sub: 'Ref: TJK491LM2A', amount: '+Ksh 19,750', time: '2h ago' },
            { type: 'ticket', plotId: 'ken', title: 'New Ticket • Unit 3 (Ken)', sub: 'Plumbing: Kitchen sink tap dripping', amount: 'In Progress', time: '5h ago' },
            { type: 'expense', plotId: 'ken', title: 'Expense Logged • Ken Estate', sub: 'Plumbing: Main riser pipe valve', amount: '-Ksh 6,400', time: '2d ago' }
        ];

        const defaultHelperContacts = [
            { id: 'HLP-1', name: 'David Mwenda', category: 'Plumbers', phone: '+254 712 880 114', area: 'All Estates', note: 'Main riser pipes, taps & water pumps' },
            { id: 'HLP-2', name: 'Simon Kariuki', category: 'Electricians', phone: '+254 722 334 902', area: 'All Estates', note: 'Breakers, floodlights & meter wiring' },
            { id: 'HLP-3', name: 'Grace Wanjiru', category: 'Cleaning', phone: '+254 701 445 618', area: 'Ken & Jogo Estates', note: 'Compound sweeping & tank cleaning' },
            { id: 'HLP-4', name: 'Patrick Ochieng', category: 'Security', phone: '+254 733 519 240', area: 'Wek & Ondu Estates', note: 'Gate locks, alarms & night patrol backup' },
            { id: 'HLP-5', name: 'John Njoroge', category: 'General', phone: '+254 715 772 309', area: 'All Estates', note: 'Painting, carpentry & door hinges' }
        ];

        function loadAppState() {
            if (window.__RS_STATE) { const S = window.__RS_STATE; return { plotsData: S.plotsData, paymentHistory: [], maintenanceTickets: S.maintenanceTickets, expensesData: S.expensesData, noticesData: S.noticesData, activityFeed: S.activityFeed, helperContacts: S.helperContacts, pinVerificationEnabled: true, notificationsEnabled: { rent: true, notices: true } }; }
            try {
                const raw = localStorage.getItem(STORAGE_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    return {
                        plotsData: parsed.plotsData || defaultPlotsData,
                        paymentHistory: parsed.paymentHistory || defaultPaymentHistory,
                        maintenanceTickets: parsed.maintenanceTickets || defaultTickets,
                        expensesData: parsed.expensesData || defaultExpenses,
                        noticesData: parsed.noticesData || defaultNotices,
                        activityFeed: parsed.activityFeed || defaultActivity,
                        helperContacts: parsed.helperContacts || defaultHelperContacts,
                        pinVerificationEnabled: typeof parsed.pinVerificationEnabled === 'boolean' ? parsed.pinVerificationEnabled : true,
                        notificationsEnabled: {
                            rent: parsed.notificationsEnabled?.rent ?? true,
                            notices: parsed.notificationsEnabled?.notices ?? true
                        }
                    };
                }
            } catch (err) {
//#if app
                console.warn('Could not read saved Reslate state:', err);
//#else
                console.warn('Could not read saved RentFlow state:', err);
//#endif
            }
            return {
                plotsData: defaultPlotsData,
                paymentHistory: defaultPaymentHistory,
                maintenanceTickets: defaultTickets,
                expensesData: defaultExpenses,
                noticesData: defaultNotices,
                activityFeed: defaultActivity,
                helperContacts: defaultHelperContacts,
                pinVerificationEnabled: true,
                notificationsEnabled: { rent: true, notices: true }
            };
        }

        const initialState = loadAppState();
        let plotsData = initialState.plotsData;

        // ---- Sandbox test tenant (for trying the M-Pesa STK push). Remove this block for live. ----
        (function addSandboxTenant() {
            if (!Array.isArray(plotsData) || plotsData.some(pl => pl.id === 'sandbox')) return;
            const MONS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
            const now = new Date();
            plotsData.unshift({
                id: 'sandbox',
                name: 'Sandbox Test Estate',
                shortName: 'Sandbox',
                landlord: 'Test Landlord',
                category: 'M-Pesa testing',
                badgeBg: 'bg-emerald-50 text-emerald-700',
                icon: (typeof plotIcons !== 'undefined' && plotIcons.ken) || '',
                units: [{
                    id: 'T1', name: 'Unit T1', floor: 'Test unit \u2022 PIN 1234', status: 'Occupied',
                    rent: 100, water: 0, serviceFee: 0, phone: '0708 374 149', pin: '1234',
                    tenant: 'Test Tenant', isPaid: false, acct: 'SBX-T1', dueDay: 5,
                    hist: [{ m: `${MONS[now.getMonth()]} ${now.getFullYear()}`, due: 100, paid: 0, st: 'overdue', date: '' }],
                    paymentHistory: []
                }]
            });
        })();
        let paymentHistory = initialState.paymentHistory;
        let maintenanceTickets = initialState.maintenanceTickets;
        let expensesData = initialState.expensesData;
        let noticesData = initialState.noticesData;
        let activityFeed = initialState.activityFeed;
        let helperContacts = initialState.helperContacts;
        let pinVerificationEnabled = initialState.pinVerificationEnabled;
        let notificationsEnabled = initialState.notificationsEnabled;

        let currentPlot = plotsData[0] || { id: '', name: '', units: [] };
        let currentUnit = (plotsData[0] && plotsData[0].units[0]) || {};
        let rentPaid = Boolean(currentUnit.isPaid);
        let caretakerPlotFilter = 'all';
        let caretakerRentStatusFilter = 'All';
        let caretakerExpenseFilter = 'All';
        let caretakerHelperFilter = 'All';
        let tenantHelperFilter = 'All';

        let stagedExpensesByPlot = window.__RS_STATE ? window.__RS_STATE.staged : {
            ken: [
                { id: 'STG-KEN-1', category: 'Water', amount: 1850, note: 'Borehole pump & tank refill' },
                { id: 'STG-KEN-2', category: 'Electricity', amount: 950, note: 'Compound & staircase lights' },
                { id: 'STG-KEN-3', category: 'Garbage', amount: 600, note: 'Weekly bin collection' },
                { id: 'STG-KEN-4', category: 'Security', amount: 1200, note: 'Night guard & gate lock' }
            ],
            jogo: [
                { id: 'STG-JOGO-1', category: 'Water', amount: 1100, note: 'Metered estate supply' },
                { id: 'STG-JOGO-2', category: 'Electricity', amount: 650, note: 'Security floodlights' },
                { id: 'STG-JOGO-3', category: 'Garbage', amount: 450, note: 'Estate waste pickup' },
                { id: 'STG-JOGO-4', category: 'Cleaning', amount: 500, note: 'Corridor & yard sweeping' }
            ],
            wek: [
                { id: 'STG-WEK-1', category: 'Water', amount: 2400, note: 'Commercial shops water line' },
                { id: 'STG-WEK-2', category: 'Electricity', amount: 1800, note: 'Signage & corridor meters' },
                { id: 'STG-WEK-3', category: 'Security', amount: 1500, note: '24/7 commercial patrol' },
                { id: 'STG-WEK-4', category: 'Garbage', amount: 800, note: 'Market waste clearance' }
            ],
            ondu: [
                { id: 'STG-ONDU-1', category: 'Water', amount: 900, note: 'Block A & B supply' },
                { id: 'STG-ONDU-2', category: 'Electricity', amount: 520, note: 'Shared outdoor bulbs' },
                { id: 'STG-ONDU-3', category: 'Plumbing', amount: 750, note: 'Main valve gasket fix' },
                { id: 'STG-ONDU-4', category: 'Security', amount: 600, note: 'Gate padlock servicing' }
            ]
        };
        let editingStagedId = null;

        function getSelectedBatchPlotId() {
            const plotSelect = document.getElementById('batch-exp-plot');
            if (!plotSelect) return 'all';
            return (plotSelect.value || 'all|Whole plot').split('|')[0];
        }

        function toggleBatchPlotDropdown(forceClose) {
            const menu = document.getElementById('batch-plot-dropdown-menu');
            const chevron = document.getElementById('batch-plot-dropdown-chevron');
            if (!menu) return;
            const willOpen = forceClose === true ? false : menu.classList.contains('hidden');
            if (willOpen) {
                renderBatchPlotDropdownOptions();
                menu.classList.remove('hidden');
                if (chevron) chevron.classList.add('rotate-180');
            } else {
                menu.classList.add('hidden');
                if (chevron) chevron.classList.remove('rotate-180');
            }
        }

        function renderBatchPlotDropdownOptions() {
            const container = document.getElementById('batch-plot-dropdown-options');
            if (!container) return;
            const currentId = getSelectedBatchPlotId();
            const options = [
                { id: 'all', label: 'Whole plot', sub: 'All estates combined' },
                ...plotsData.map(p => ({ id: p.id, label: p.name, sub: `${(stagedExpensesByPlot[p.id] || []).length} expense items` }))
            ];
            container.innerHTML = options.map(opt => {
                const active = opt.id === currentId;
                return `
                    <button
                        type="button"
                        onclick="selectBatchPlot('${opt.id}', '${opt.label}')"
                        class="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left transition-colors ${active ? 'bg-surface/90 text-espresso' : 'hover:bg-surface/60 text-ink'}"
                    >
                        <div class="min-w-0">
                            <div class="text-xs sm:text-sm font-semibold truncate">${opt.label}</div>
                            <div class="text-[11px] text-ink-muted truncate">${opt.sub}</div>
                        </div>
                        ${active ? '<svg class="w-4 h-4 text-espresso shrink-0" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5"/></svg>' : ''}
                    </button>
                `;
            }).join('');
        }

        function selectBatchPlot(plotId, label) {
            const select = document.getElementById('batch-exp-plot');
            const labelEl = document.getElementById('batch-plot-dropdown-label');
            if (select) select.value = `${plotId}|${label}`;
            if (labelEl) labelEl.textContent = label;
            toggleBatchPlotDropdown(true);
            renderStagedExpenses();
        }

        document.addEventListener('click', (e) => {
            const wrap = document.getElementById('batch-plot-dropdown-wrap');
            if (wrap && !wrap.contains(e.target)) {
                toggleBatchPlotDropdown(true);
            }
        });

        function getActiveBatchItems() {
//#if portal
            return xcAll().filter(i => { const k = xcKey(i.date); return XC.day ? k === XC.day : k.slice(0, 7) === XC.month; })
                .sort((a, b) => xcKey(b.date).localeCompare(xcKey(a.date)));
        }

        function xcAll() {
//#endif
            const plotId = getSelectedBatchPlotId();
            if (plotId === 'all') {
                const combined = [];
                plotsData.forEach(p => {
                    (stagedExpensesByPlot[p.id] || []).forEach(item => {
                        combined.push({ ...item, plotId: p.id, plotName: p.name });
                    });
                });
                return combined;
            }
            const plotObj = plotsData.find(p => p.id === plotId);
            const pName = plotObj ? plotObj.name : plotId;
            return (stagedExpensesByPlot[plotId] || []).map(item => ({ ...item, plotId, plotName: pName }));
        }

        function saveAppState() {
            try { rsPost(); } catch (e) {}
            return;
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify({
                    plotsData,
                    paymentHistory,
                    maintenanceTickets,
                    expensesData,
                    noticesData,
                    activityFeed,
                    helperContacts,
                    pinVerificationEnabled,
                    notificationsEnabled
                }));
            } catch (err) {
//#if app
                console.warn('Could not persist Reslate state:', err);
//#else
                console.warn('Could not persist RentFlow state:', err);
//#endif
            }
        }

        function getUnitTotalDue(unit) {
            if (!unit || unit.isPaid) return 0;
            if (typeof unit._bal === 'number') return unit._bal;
            return Number(unit.rent || 0) + Number(unit.water || 0) + Number(unit.serviceFee || 0);
        }

        const chevronSVG = '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5"/></svg>';

