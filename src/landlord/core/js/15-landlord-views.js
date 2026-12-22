/* ---------- Landlord views ---------- */
function renderLandlordOverview(id){
  setActiveNav(event ? event.currentTarget : document.querySelectorAll('.nav-item')[0]);
  const l = DATA.landlords.find(x=>x.id===id);
  const collected = l.tenants.reduce((a,t)=>a+t.paid,0);
  const due = l.tenants.reduce((a,t)=>a+t.rent,0);
  const pct = due ? Math.round(collected/due*100) : 0;
  const c = ovCounts(l.tenants);
  const paidCount = c.paid;
  const first = l.name.split(' ')[0];
  plotFilterState[l.id]='all';
  const main = document.getElementById('main');
  main.innerHTML = `
    <div class="page-fade">
    <div class="topline"><div><h1>Overview</h1><div class="ov-sub">Welcome back, ${first} · ${l.plots.length} plot${l.plots.length===1?'':'s'} · ${l.houses} houses · ${l.tenants.length} tenants</div></div></div>
    ${ovHeroHTML(ovStats([l]), 'your properties', true)}
    ${ovCardsHTML(ovStats([l]), true, [l])}
    ${ovTrendPanelHTML(l.tenants)}
    ${ovFollowHTML([l])}
    </div>
  `;
  runCountUps(main);
  riskAnimate(main);
  ovTpAnimate(main);
}

function renderLandlordBreakdown(id){
  setActiveNav(event ? event.currentTarget : null);
  renderBreakdownBody(id);
}
function renderBreakdownBody(id){
  const l = DATA.landlords.find(x=>x.id===id);
  const collected = l.tenants.reduce((a,t)=>a+t.paid,0);
  const agentCommission = Math.round(collected * l.commissionRate);
  const caretakerCommission = Math.round(collected * l.caretakerRate);
  const expTotal = l.expenses.reduce((a,e)=>a+e.amount,0);
  const net = collected - agentCommission - caretakerCommission - expTotal;
  const isAgent = session.role==='agent';
  const main = document.getElementById('main');
  const segs = collected ? [
    {label:'Net to you', amt:net, color:'#fff'},
    {label:'Agent', amt:agentCommission, color:'rgba(255,255,255,.6)'},
    {label:'Caretaker', amt:caretakerCommission, color:'rgba(255,255,255,.4)'},
    {label:'Expenses', amt:expTotal, color:'rgba(255,255,255,.22)'},
  ] : [];
  main.innerHTML = `
    <div class="page-fade">
    <div class="topline"><h1>Payout breakdown</h1></div>
    ${isAgent ? `
    <div class="panel">
      <div class="panel-head">Rates agreed with ${l.name}</div>
      <div class="breakdown">
        <div class="bd-row"><span>Your commission</span><span class="rate-field"><input type="number" min="0" max="100" step="0.5" value="${l.commissionRate*100}" class="rate-input" onchange="updateRate('${l.id}','commissionRate',this.value)"><span class="pct">%</span></span></div>
        <div class="bd-row"><span>Caretaker's commission</span><span class="rate-field"><input type="number" min="0" max="100" step="0.5" value="${l.caretakerRate*100}" class="rate-input" onchange="updateRate('${l.id}','caretakerRate',this.value)"><span class="pct">%</span></span></div>
      </div>
    </div>` : `
    <div class="net-hero">
      <div class="net-hero-label">Net payable to you, ${l.name.split(' ')[0]}</div>
      <div class="net-hero-value count-up" data-target="${net}">${money(0)}</div>
      <div class="net-hero-sub">${money(collected)} collected this month</div>
      ${collected ? `
      <div class="split-bar">
        ${segs.map(s=>`<div class="split-seg" style="width:${(s.amt/collected*100)}%;background:${s.color}"></div>`).join('')}
      </div>
      <div class="split-legend">
        ${segs.map(s=>`<span><span class="dot" style="background:${s.color}"></span>${s.label} · ${money(s.amt)}</span>`).join('')}
      </div>` : ''}
    </div>`}
    <div class="panel">
      <div class="panel-head">This month, ${l.name}</div>
      <div class="breakdown">
        <div class="bd-row"><span><span class="row-dot" style="background:var(--teal)"></span>Total collected</span><span class="pos count-up" data-target="${collected}">${money(0)}</span></div>
        <div class="bd-row" style="display:none"><span><span class="row-dot" style="background:var(--red)"></span>Agent commission (${l.commissionRate*100}%)</span><span style="color:var(--red-ink)">− <span class="count-up" data-target="${agentCommission}">${money(0)}</span></span></div>
        <div class="bd-row"><span><span class="row-dot" style="background:var(--amber)"></span>Caretaker commission (${l.caretakerRate*100}%)</span><span style="color:var(--amber-ink)">− <span class="count-up" data-target="${caretakerCommission}">${money(0)}</span></span></div>
        ${l.expenses.map(e=>{ const c=categoryColor(e.label); return `<div class="bd-row"><span><span class="row-dot" style="background:${c}"></span>${e.label}</span><span style="color:${c}">− <span class="count-up" data-target="${e.amount}">${money(0)}</span></span></div>`; }).join('')}
        <div class="bd-row total"><span><span class="row-dot" style="background:var(--ink)"></span>Net payable to you</span><span class="count-up" style="color:var(--teal-ink)" data-target="${net}">${money(0)}</span></div>
      </div>
    </div>
    </div>
  `;
  runCountUps(main);
}
function ovCu(v, f){ return `<span class="count-up"${f?` data-fmt="${f}"`:''} data-target="${v}">${f==='int'?'0':f==='pct'?'0%':money(0)}</span>`; }
function animateCountUp(el, target, duration){
  duration = duration || 900;
  const f = el.dataset.fmt, fmt = f==='int' ? (v=>String(v)) : f==='pct' ? (v=>v+'%') : money;
  const t0 = performance.now();
  function tick(now){
    const p = Math.min((now - t0) / duration, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = fmt(Math.round(target * eased));
    if(p < 1) requestAnimationFrame(tick);
    else el.textContent = fmt(target);
  }
  requestAnimationFrame(tick);
}
function runCountUps(scope){
  const els = (scope || document).querySelectorAll('.count-up');
  els.forEach((el, i) => {
    const target = parseFloat(el.dataset.target || '0');
    setTimeout(() => animateCountUp(el, target, 850), i * 70);
  });
}
function animateRing(ringEl, pctEl, target, duration){
  if(!ringEl && !pctEl) return;
  duration = duration || 900;
  const t0 = performance.now();
  function tick(now){
    const p = Math.min((now - t0) / duration, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    const val = Math.round(target * eased);
    if(pctEl) pctEl.textContent = val + '%';
    if(ringEl) ringEl.style.setProperty('--p', val);
    if(p < 1) requestAnimationFrame(tick);
    else {
      if(pctEl) pctEl.textContent = target + '%';
      if(ringEl) ringEl.style.setProperty('--p', target);
    }
  }
  requestAnimationFrame(tick);
}
function updateRate(id, field, value){
  const l = DATA.landlords.find(x=>x.id===id);
  const v = parseFloat(value);
  l[field] = isNaN(v) || v<0 ? 0 : v/100;
  renderBreakdownBody(id);
}

