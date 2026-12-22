function renderAgentFinance(){
  setActiveNav(event ? event.currentTarget : null);
  const main = document.getElementById('main');
  main.innerHTML = `
    <div class="page-fade">
    <div class="topline"><h1>Finance</h1></div>
    <div class="toolbar" id="finLandlordChips"></div>
    <div id="financeArea"></div>
    </div>
  `;
  document.getElementById('finLandlordChips').innerHTML = `
    <div class="filter-chip ${!financeLandlordId?'active':''}" data-lid="all" onclick="selectFinanceLandlord('all')">All landlords</div>
    ${DATA.landlords.map(l=>`<div class="filter-chip ${financeLandlordId===l.id?'active':''}" data-lid="${l.id}" onclick="selectFinanceLandlord('${l.id}')">${l.name}</div>`).join('')}
  `;
  drawFinance();
}
let finSnap = null;
function closeChartModal(){ const m=document.getElementById('chartModal'); if(m) m.classList.remove('show'); }
function liabFocus(i){
  const c=document.getElementById('lqCenter'); if(!c||!finSnap) return;
  const segs=finSnap.segs.filter(x=>x.v>0), sum=segs.reduce((a,x)=>a+x.v,0);
  const x = i==null ? null : segs[i];
  c.innerHTML = x ? `<div class="lq-c-val">${money(x.v)}</div><div class="lq-c-sub">${x.k} · ${Math.round(x.v/sum*100)}%</div>`
                  : `<div class="lq-c-val">${money(finSnap.total)}</div><div class="lq-c-sub">Total liabilities &amp; equity</div>`;
  document.querySelectorAll('#chartModal .lq-seg').forEach(el=>el.classList.toggle('dim', x && Number(el.dataset.i)!==i));
  document.querySelectorAll('#chartModal .lq-row').forEach(el=>el.classList.toggle('dim', x && Number(el.dataset.i)!==i));
}
function openLiabEquityChart(){
  if(!finSnap) return;
  let m=document.getElementById('chartModal');
  if(!m){
    m=document.createElement('div'); m.className='modal-overlay'; m.id='chartModal';
    m.onclick=e=>{ if(e.target===m) closeChartModal(); };
    m.innerHTML='<div class="modal-card" id="chartModalCard"></div>';
    document.body.appendChild(m);
    document.addEventListener('keydown',e=>{ if(e.key==='Escape') closeChartModal(); });
  }
  const LCOL={'Payable to landlords':'#FF7A6B','Payable to caretakers':'#F0B45A','Payable for expenses':'#A9B8F5','Net position (equity)':'#5ED3A8'};
  const DESC={'Payable to landlords':'Rent you hold and must send on to landlords','Payable to caretakers':'Caretaker commission still to be paid','Payable for expenses':'Bills to settle on the landlords\' behalf','Net position (equity)':'Your commission, the part that is yours'};
  const segs=finSnap.segs.filter(x=>x.v>0).map(x=>({...x,c:LCOL[x.k]||x.c})), sum=segs.reduce((a,x)=>a+x.v,0);
  const eq=segs.filter(x=>x.k.includes('equity')).reduce((a,x)=>a+x.v,0), liab=sum-eq;
  const R=48, C=2*Math.PI*R, gap=segs.length>1?1.6:0;
  let acc=0;
  const arcs=segs.map((x,i)=>{
    const len=x.v/sum*C, dash=Math.max(0,len-gap), off=-acc; acc+=len;
    return `<circle class="lq-seg" data-i="${i}" cx="60" cy="60" r="${R}" transform="rotate(-90 60 60)" style="stroke:${x.c}" data-dash="${dash}" data-off="${off}" stroke-dasharray="0 ${C}" stroke-dashoffset="${off}" onmouseenter="liabFocus(${i})" onmouseleave="liabFocus(null)" onclick="liabFocus(${i})"/>`;
  }).join('');
  const LIC={
    'Payable to landlords':'<svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/></svg>',
    'Payable to caretakers':'<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6"/></svg>',
    'Payable for expenses':'<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg>',
    'Net position (equity)':'<svg viewBox="0 0 24 24"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg>'};
  const eqPct=sum?Math.round(eq/sum*100):0, liabPct=100-eqPct;
  const lqCard=(x,i)=>`<div class="lq-card lq-row" data-i="${i}" style="--c:${x.c}" onmouseenter="liabFocus(${i})" onmouseleave="liabFocus(null)" onclick="liabFocus(${i})">
      <span class="lq-ic">${LIC[x.k]||''}</span>
      <div class="m"><b>${x.k}</b><small>${DESC[x.k]||''}</small><div class="bar"><i data-w="${(x.v/sum*100).toFixed(1)}"></i></div></div>
      <div class="a"><b>${tmNum(x.v,'money')}</b><span class="lq-pill">${Math.round(x.v/sum*100)}%</span></div>
    </div>`;
  const liabCards=segs.map((x,i)=>({x,i})).filter(o=>!o.x.k.includes('equity')).map(o=>lqCard(o.x,o.i)).join('');
  const eqCards=segs.map((x,i)=>({x,i})).filter(o=>o.x.k.includes('equity')).map(o=>lqCard(o.x,o.i)).join('');
  document.getElementById('chartModalCard').innerHTML=`
    <div class="modal-head">
      <div class="info"><div class="name">Total liabilities &amp; equity</div><div class="meta">${finSnap.scopeLabel}</div></div>
      <div class="modal-close" onclick="closeChartModal()">✕</div>
    </div>
    <div class="modal-body">
      ${sum ? `<div class="lq-banner">
        <div class="lq-donut"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="lq-track" cx="60" cy="60" r="${R}"/>${arcs}</svg><div class="lq-center" id="lqCenter"></div></div>
        <div class="lq-eq">
          <div class="lq-eq-bar"><i style="width:${liab/sum*100}%;background:#FF7A6B"></i><i style="width:${eq/sum*100}%;background:#5ED3A8"></i></div>
          <div class="lq-eq-tiles">
            <div class="t"><span><i style="background:#FF7A6B"></i>Liabilities</span><b>${tmNum(liab,'money')}</b><em>${liabPct}% of total</em></div>
            <div class="t"><span><i style="background:#5ED3A8"></i>Equity</span><b>${tmNum(eq,'money')}</b><em>${eqPct}% of total</em></div>
          </div>
        </div>
      </div>
      ${liabCards ? `<div class="lq-sec"><span>Liabilities<small>what you owe</small></span><b>${tmNum(liab,'money')}</b></div><div class="lq-cards">${liabCards}</div>` : ''}
      ${eqCards ? `<div class="lq-sec"><span>Equity<small>what is yours</small></span><b>${tmNum(eq,'money')}</b></div><div class="lq-cards">${eqCards}</div>` : ''}
      <div class="lq-total"><div><span class="l">Total liabilities &amp; equity</span><small>Liabilities + equity</small></div><b>${tmNum(finSnap.total,'money')}</b></div>` : `<div class="empty-note">Nothing to chart yet.</div>`}
    </div>`;
  m.classList.add('show');
  liabFocus(null);
  const lqc=document.getElementById('lqCenter'); if(lqc && finSnap){ lqc.innerHTML=`<div class="lq-c-val">${tmNum(finSnap.total,'money')}</div><div class="lq-c-sub">Total liabilities &amp; equity</div>`; }
  tmRunCounts(document.getElementById('chartModalCard'));
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    document.querySelectorAll('#chartModal .lq-seg').forEach(el=>{ el.setAttribute('stroke-dasharray', el.dataset.dash+' '+(el.dataset.c||C)); });
    document.querySelectorAll('#chartModal .lq-card .bar i').forEach(el=>{ el.style.width=el.dataset.w+'%'; });
  }));
}
function selectFinanceLandlord(id){
  financeLandlordId = id==='all' ? null : id;
  document.querySelectorAll('#finLandlordChips .filter-chip').forEach(c=>c.classList.toggle('active', c.dataset.lid===id));
  drawFinance();
}
function drawFinance(){
  const scope = financeLandlordId ? DATA.landlords.filter(l=>l.id===financeLandlordId) : DATA.landlords;
  const scopeLabel = financeLandlordId ? DATA.landlords.find(l=>l.id===financeLandlordId).name : 'all landlords';
  const collected = scope.reduce((s,l)=>s+l.tenants.reduce((a,t)=>a+t.paid,0),0);
  const due = scope.reduce((s,l)=>s+l.tenants.reduce((a,t)=>a+t.rent,0),0);
  const receivable = Math.max(0, due - collected);
  const agentCommission = scope.reduce((s,l)=>{const c=l.tenants.reduce((a,t)=>a+t.paid,0); return s+Math.round(c*l.commissionRate);},0);
  const caretakerCommission = scope.reduce((s,l)=>{const c=l.tenants.reduce((a,t)=>a+t.paid,0); return s+Math.round(c*l.caretakerRate);},0);
  const expensesTotal = scope.reduce((s,l)=>s+l.expenses.reduce((a,e)=>a+e.amount,0),0);
  const payableLandlords = collected - agentCommission - caretakerCommission - expensesTotal;
  const assets = collected + receivable;
  const liabilities = payableLandlords + caretakerCommission + expensesTotal;
  const equity = assets - liabilities;
  finSnap = {scopeLabel, total: liabilities+equity, segs:[
    {k:'Payable to landlords', v:payableLandlords,   c:'var(--red)'},
    {k:'Payable to caretakers',v:caretakerCommission, c:'var(--amber)'},
    {k:'Payable for expenses', v:expensesTotal,       c:'var(--ink-faint)'},
    {k:'Net position (equity)',v:equity,              c:'var(--teal)'}]};

  const area = document.getElementById('financeArea');
  area.innerHTML = `
    <div class="net-hero">
      <div class="net-hero-label">Where the collected cash goes — ${scopeLabel}</div>
      <div class="net-hero-value count-up" data-target="${collected}">${money(0)}</div>
      <div class="net-hero-sub">Collected across ${scope.length} landlord${scope.length===1?'':'s'} this month</div>
      ${collected ? `
      <div class="split-bar">
        <div class="split-seg" style="width:${agentCommission/collected*100}%;background:var(--red)"></div>
        <div class="split-seg" style="width:${caretakerCommission/collected*100}%;background:var(--amber)"></div>
        <div class="split-seg" style="width:${expensesTotal/collected*100}%;background:var(--ink-faint)"></div>
        <div class="split-seg" style="width:${Math.max(0,payableLandlords)/collected*100}%;background:#9FF0D0"></div>
      </div>
      <div class="split-legend">
        <span><span class="dot" style="background:var(--red)"></span>Agent commission · ${money(agentCommission)}</span>
        <span><span class="dot" style="background:var(--amber)"></span>Caretaker commission · ${money(caretakerCommission)}</span>
        <span><span class="dot" style="background:var(--ink-faint)"></span>Expenses · ${money(expensesTotal)}</span>
        <span><span class="dot" style="background:#9FF0D0"></span>Payable to landlords · ${money(payableLandlords)}</span>
      </div>` : `<div class="empty-note" style="padding:0;color:rgba(255,255,255,.8)">Nothing collected yet this month.</div>`}
    </div>

    <div class="panel">
      <div class="panel-head" style="display:flex;justify-content:space-between;align-items:center">Balance sheet — ${scopeLabel} <span class="balance-check">✓ Books balance</span></div>
      <div class="bs-columns">
        <div class="bs-col">
          <div class="breakdown">
            <div class="bd-row" style="border-bottom:none"><span style="font-weight:640">Assets</span><span></span></div>
            <div class="bd-row"><span><span class="row-dot" style="background:var(--teal)"></span>Cash collected</span><span class="count-up" data-target="${collected}">${money(0)}</span></div>
            <div class="bd-row"><span><span class="row-dot" style="background:var(--amber)"></span>Accounts receivable</span><span class="count-up" data-target="${receivable}">${money(0)}</span></div>
            <div class="bd-row total"><span>Total assets</span><span class="count-up" data-target="${assets}">${money(0)}</span></div>
          </div>
        </div>
        <div class="bs-col">
          <div class="breakdown">
            <div class="bd-row" style="border-bottom:none"><span style="font-weight:640">Liabilities &amp; equity</span><span></span></div>
            <div class="bd-row"><span><span class="row-dot" style="background:var(--red)"></span>Payable to landlords</span><span class="count-up" data-target="${payableLandlords}">${money(0)}</span></div>
            <div class="bd-row"><span><span class="row-dot" style="background:var(--amber)"></span>Payable to caretakers</span><span class="count-up" data-target="${caretakerCommission}">${money(0)}</span></div>
            <div class="bd-row"><span><span class="row-dot" style="background:var(--ink-faint)"></span>Payable for expenses</span><span class="count-up" data-target="${expensesTotal}">${money(0)}</span></div>
            <div class="bd-row"><span><span class="row-dot" style="background:var(--teal)"></span>Net position (equity)</span><span class="count-up" style="color:var(--teal-ink)" data-target="${equity}">${money(0)}</span></div>
            <div class="bd-row total"><span>Total liabilities &amp; equity</span><span class="count-up" data-target="${liabilities+equity}">${money(0)}</span></div>
          </div>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-head">Income statement — this month</div>
      <div id="incomeList"></div>
      <div class="breakdown">
        <div class="bd-row total"><span>Net income</span><span class="count-up" style="color:var(--teal-ink)" data-target="${agentCommission}">${money(0)}</span></div>
      </div>
    </div>

  `;

  document.getElementById('incomeList').innerHTML = scope.map(l=>{
    const c = l.tenants.reduce((a,t)=>a+t.paid,0);
    const earned = Math.round(c*l.commissionRate);
    return `<div class="list-row" onclick="renderLandlordDrilldown('${l.id}')">
      <div class="avatar">${initials(l.name)}</div>
      <div class="info"><div class="name">${l.name}</div><div class="meta">Commission revenue · ${(l.commissionRate*100).toFixed(1).replace('.0','')}%</div></div>
      <div class="right"><div class="amt" style="color:var(--teal-ink)">${money(earned)}</div></div>
      <div class="chev">›</div>
    </div>`;
  }).join('');

  runCountUps(area);
}
