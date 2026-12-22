/* ---------- Risk analysis: page ---------- */
let riskCache = null;
const RK_WARN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2.5 20h19L12 3z"/><path d="M12 10v4M12 17.3v.01"/></svg>';
const RK_INFO = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.7v.01"/></svg>';
function rkFind(acct){ let out=null; DATA.landlords.forEach(l=>l.tenants.forEach(t=>{ if(t.acct===acct) out={t,l}; })); return out; }
function rkBadge(level, extra){ return `<span class="rk-badge ${level.k}">${level.label}${extra||''}</span>`; }
function rkTrend(tr){ return `<span class="rk-trend ${tr}">${tr==='worse'?'↑ Worsening':tr==='better'?'↓ Improving':'→ Steady'}</span>`; }
let riskQuery='';
function setRiskQuery(v){ riskQuery=v.trim().toLowerCase(); drawRiskTenants(); }
let rkYear='all';
function rkAgg(P){
  const MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], A={};
  P.tenants.forEach(r=>(r.t.history||[]).forEach(m=>{
    const [mo,yr]=(m.month||'').split(' '), i=MN.indexOf(mo); if(i<0||!yr) return;
    const y=A[yr]=A[yr]||{m:{}}; const c=y.m[i]=y.m[i]||{due:0,paid:0}; c.due+=m.due; c.paid+=m.paid;
  }));
  const yrs=Object.keys(A).sort().slice(-5);
  return {A,yrs,MN};
}
function rkColInner(P){
  const {A,yrs,MN}=rkAgg(P); if(!yrs.length) return '<div class="empty-note">No payment history yet.</div>';
  const col=p=>p>=90?'#5ED3A8':p>=70?'#F0B45A':'#FF7A6B';
  let bars=[], kind='month';
  if(rkYear==='all'){
    kind='year';
    bars=yrs.map(y=>{let d=0,pd=0; Object.values(A[y].m).forEach(c=>{d+=c.due;pd+=c.paid}); return {label:y,pct:d?Math.round(pd/d*100):0,due:d,paid:pd};});
  } else {
    const y=A[rkYear]; if(!y) return '<div class="empty-note">No data for this year.</div>';
    for(let i=0;i<12;i++){const c=y.m[i]; if(c&&c.due) bars.push({label:MN[i],pct:Math.round(c.paid/c.due*100),due:c.due,paid:c.paid});}
  }
  const lo=bars.reduce((a,m)=>m.pct<a.pct?m:a), hi=bars.reduce((a,m)=>m.pct>a.pct?m:a);
  const what=kind==='year'?'Share of rent collected each year over the last '+bars.length+' years.':'Share of rent collected each month in '+rkYear+(bars.length<12?' so far':'')+'.';
  return `<div class="rk-col"><div class="rk-col-plot ${kind}"><div class="rk-col-line" style="bottom:calc((100% - 22px)*.68)"><span>80% goal</span></div>`+
    bars.map(m=>`<div class="rk-col-b" title="${m.label}: ${money(m.paid)} of ${money(m.due)}"><span class="v">${m.pct}%</span><i style="height:0;background:${col(m.pct)}" data-h="${m.pct}"></i></div>`).join('')+
    `</div><div class="rk-col-x">${bars.map(m=>`<span>${m.label}</span>`).join('')}</div>
    <div class="rk-col-note">${what} Best: <b>${hi.label} (${hi.pct}%)</b>. Weakest: <b>${lo.label} (${lo.pct}%)</b>. Green is 90% or more, amber 70-89%, red below 70%.</div></div>`;
}
function rkHeatHTML(P){
  const {yrs}=rkAgg(P); if(rkYear!=='all'&&!yrs.includes(rkYear)) rkYear='all';
  const tabs=['all',...[...yrs].reverse()];
  return `<div class="rk-ytabs" id="rkYtabs">${tabs.map(y=>`<button type="button" class="rk-ytab ${rkYear===y?'on':''}" data-y="${y}" onclick="setRkYear('${y}')">${y==='all'?yrs.length+' years':y}</button>`).join('')}</div><div id="rkColBody">${rkColInner(P)}</div>`;
}
function setRkYear(y){
  rkYear=y; const b=document.getElementById('rkColBody'); if(!b||!riskCache) return;
  document.querySelectorAll('#rkYtabs .rk-ytab').forEach(t=>t.classList.toggle('on',t.dataset.y===y));
  b.innerHTML=rkColInner(riskCache); riskAnimate(b);
}
function riskGaugeHTML(score, level, caption){
  const L = 157.08;
  return `<div class="rk-gauge"><svg viewBox="0 0 120 70" aria-hidden="true"><path class="rk-g-track" d="M10 62 A50 50 0 0 1 110 62"/><path class="rk-g-val" d="M10 62 A50 50 0 0 1 110 62" style="stroke:${level.color}" stroke-dasharray="0 ${L}" data-dash="${(score/100*L).toFixed(2)}"/></svg><div class="rk-g-num"><b>${score}</b><span>${caption}</span></div></div>`;
}
function riskAnimate(root){
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    root.querySelectorAll('.rk-g-val').forEach(el=>el.setAttribute('stroke-dasharray', el.dataset.dash+' 157.08'));
    root.querySelectorAll('.rk-lc-ring .vl').forEach(el=>el.setAttribute('stroke-dasharray', el.dataset.dash+' 213.63'));
    root.querySelectorAll('[data-l]').forEach(el=>{ el.style.left = el.dataset.l+'%'; });
    root.querySelectorAll('[data-h]').forEach(el=>{ el.style.height = el.dataset.h*.85+'%'; });
    root.querySelectorAll('[data-w]').forEach(el=>{ el.style.width = el.dataset.w+'%'; });
  }));
}

function renderRisk(){
  const ev = window.event, cur = ev && ev.currentTarget && ev.currentTarget.classList && ev.currentTarget.classList.contains('nav-item') ? ev.currentTarget : null;
  setActiveNav(cur || [...document.querySelectorAll('.nav-item')].find(n=>/Risk/.test(n.textContent)));
  const solo = session.role==='landlord';
  if(solo) riskLandlordId = session.landlordId;
  else if(riskLandlordId && !DATA.landlords.find(l=>l.id===riskLandlordId)) riskLandlordId = null;
  document.getElementById('main').innerHTML = `
    <div class="page-fade">
    <div class="topline"><h1>Risk analysis</h1></div>
    ${solo ? '' : `<div class="toolbar" id="riskChips">
      <div class="filter-chip ${!riskLandlordId?'active':''}" data-lid="all" onclick="selectRiskLandlord('all')">All landlords</div>
      ${DATA.landlords.map(l=>`<div class="filter-chip ${riskLandlordId===l.id?'active':''}" data-lid="${l.id}" onclick="selectRiskLandlord('${l.id}')">${l.name}</div>`).join('')}
    </div>`}
    <div id="riskArea"></div>
    </div>`;
  drawRisk();
}
function selectRiskLandlord(id){
  riskLandlordId = id==='all' ? null : id;
  document.querySelectorAll('#riskChips .filter-chip').forEach(c=>c.classList.toggle('active', c.dataset.lid===id));
  drawRisk();
}
function setRiskFilter(f){ riskFilter = f; drawRiskTenants(); }

function drawRisk(){
  const solo = session.role==='landlord';
  const scope = solo ? DATA.landlords.filter(l=>l.id===session.landlordId)
              : riskLandlordId ? DATA.landlords.filter(l=>l.id===riskLandlordId) : DATA.landlords;
  const P = riskCache = portfolioRisk(scope);
  const label = solo ? 'your properties' : riskLandlordId ? scope[0].name : 'all landlords';
  const n = P.tenants.length || 1;
  const rentPct = P.rent ? Math.round(P.atRisk/P.rent*100) : 0;
  const needAttn = P.count.high + P.count.med;
  const payoutAtRisk = scope.reduce((a,l)=>a+Math.round(P.lr.find(x=>x.l===l).atRisk*(1-l.commissionRate-l.caretakerRate)),0);
  const tile = (l,v,s,cls)=>`<div class="rk-tile"><div class="l">${l}</div><div class="v ${cls||''}">${v}</div><div class="s">${s}</div></div>`;
  const dist = [['high','High'],['med','Medium'],['low','Low']].map(([k,t])=>({k,t,c:P.count[k],col:RISK_LEVELS[k].color}));
  const AL = P.alerts.filter(x=>!x.tenant);
  const area = document.getElementById('riskArea');
  area.innerHTML = `
    <div class="panel rk-hero ${P.level.k}">
      <div class="rk-hero-left">
        ${riskGaugeHTML(P.score, P.level, 'out of 100')}
        <div class="rk-hero-title">${needAttn ? needAttn+' tenant'+(needAttn===1?' needs':'s need')+' attention' : 'All tenants are on track'}</div>
        <div class="rk-hero-sub">${label} · ${P.tenants.length} tenant${P.tenants.length===1?'':'s'}</div>
      </div>
      <div class="rk-tiles">
        ${tile('High-risk tenants', P.count.high+' <small>of '+P.tenants.length+'</small>', P.count.med+' more on watch', P.count.high?'red':'')}
        ${tile('Rent at risk', money(P.atRisk), rentPct+'% of monthly rent', P.atRisk?'red':'')}
        ${solo ? tile('Your payout at risk', money(payoutAtRisk), 'after commission and fees', payoutAtRisk?'amber':'')
               : tile('Commission at risk', money(P.commissionAtRisk), 'your share of that rent', P.commissionAtRisk?'amber':'')}
      </div>
    </div>


    <div class="panel">
      <div class="panel-head">Tenants by risk</div>
      <div class="rk-filter" id="riskFilter">
        ${[['all','All',P.tenants.length],['high','High',P.count.high],['med','Medium',P.count.med],['low','Low',P.count.low]].map(([f,t,c])=>`<div class="filter-chip ${riskFilter===f?'active':''}" data-f="${f}" onclick="setRiskFilter('${f}')">${t} · ${c}</div>`).join('')}
        <input class="rk-search" type="search" placeholder="Search tenant or unit" value="${riskQuery}" oninput="setRiskQuery(this.value)">
      </div>
      <div id="riskTenants"></div>
    </div>
`;
  drawRiskTenants();
  riskAnimate(area);
}

function drawRiskTenants(){
  const box = document.getElementById('riskTenants'); if(!box || !riskCache) return;
  document.querySelectorAll('#riskFilter .filter-chip').forEach(c=>c.classList.toggle('active', c.dataset.f===riskFilter));
  const list = riskCache.tenants.filter(r=>(riskFilter==='all'||r.level.k===riskFilter)&&(!riskQuery||(r.t.name+' '+r.t.unit+' '+r.l.name).toLowerCase().includes(riskQuery))).sort((a,b)=>b.score-a.score||b.t.rent-a.t.rent);
  box.innerHTML = list.length ? `<div class="rkc-grid">`+list.map((r,i)=>`
    <div class="rkc ${r.level.k}" style="animation-delay:${Math.min(i,12)*30}ms" role="button" tabindex="0" onclick="openRiskModal('${r.t.acct}')" onkeydown="if(event.key==='Enter')openRiskModal('${r.t.acct}')">
      <div class="rkc-top"><span class="rk-av ${r.level.k}">${initials(r.t.name)}</span>
        <div class="rk-info"><div class="rk-name">${r.t.name}</div><div class="rk-meta">Unit ${r.t.unit} · ${r.l.name}</div></div>${rkBadge(r.level)}</div>
      <div class="rkc-mid">${riskGaugeHTML(r.score, r.level, 'risk score')}</div>
      <div class="rkc-foot">${rkTrend(r.trend)}<span class="rk-go">›</span></div>
    </div>`).join('')+`</div>` : '<div class="empty-note">No tenants in this group.</div>';
  riskAnimate(box);
}

