/* ---------- Agent: Landlords tab ---------- */
OV_ICONS.users='<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.6a3.5 3.5 0 010 6.8M18 14.3c2.1.6 3.5 2.4 3.5 5.7"/></svg>';
OV_ICONS.plot=PLOT_ICON;
OV_ICONS.home='<svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/></svg>';
let llQuery='', llFilter='all';
function setNavByLabel(label){
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.toggle('active', n.textContent.trim()===label));
  closeSidebar();
}
function llStats(l){
  const collected=l.tenants.reduce((a,t)=>a+t.paid,0), due=l.tenants.reduce((a,t)=>a+t.rent,0);
  const c=ovCounts(l.tenants);
  return {collected,due,c,pct:due?Math.round(collected/due*100):0,earned:Math.round(collected*l.commissionRate)};
}
function renderAgentLandlords(){
  setNavByLabel('Landlords');
  llQuery=''; llFilter='all';
  const L=DATA.landlords;
  const totalPlots=L.reduce((a,l)=>a+l.plots.length,0);
  const houses=L.reduce((a,l)=>a+l.houses,0), occ=L.reduce((a,l)=>a+l.tenants.length,0);
  const earned=L.reduce((a,l)=>a+llStats(l).earned,0);
  const potential=L.reduce((a,l)=>a+Math.round(l.tenants.reduce((x,t)=>x+t.rent,0)*l.commissionRate),0);
  const attention=L.filter(l=>llStats(l).c.overdue>0).length;
  const onTrack=L.filter(l=>llStats(l).pct>=90).length;
  const main=document.getElementById('main');
  main.innerHTML=`
    <div class="page-fade">
    <div class="topline"><div><h1>Landlords</h1><div class="ov-sub">Everyone you collect rent for, with their plots and tenants</div></div>${session.role==='agent'?`<div class="ll-actions"><button class="rfa-add" type="button" onclick="openAddLandlord()">+ Add landlord</button><button class="rfa-add ghost" type="button" onclick="openAddFinance()">+ Add finance user</button></div>`:''}</div>
    <div class="ov-kpis">
      ${ovKpi('users','','Landlords',`<span class="count-up" data-fmt="int" data-target="${L.length}">0</span>`,'under your management','teal')}
      ${ovKpi('plot','','Plots',`<span class="count-up" data-fmt="int" data-target="${totalPlots}">0</span>`,`${houses} houses in total`)}
      ${ovKpi('home','amber','Occupancy',`<span class="count-up" data-fmt="pct" data-target="${houses?Math.round(occ/houses*100):0}">0%</span>`,`${occ} of ${houses} houses let`,'amber')}
      ${ovKpi('coins','','Commission earned',`<span class="count-up" data-target="${earned}">${money(0)}</span>`,`of ${money(potential)} if all rent is paid`,'teal')}
    </div>
    <div class="toolbar">
      <input class="search-input" id="llSearch" placeholder="Search landlord or plot" oninput="llQuery=this.value; drawLandlords()">
      <div id="llChips" style="display:contents">
        <div class="filter-chip active" data-f="all" onclick="setLlFilter('all')">All (${L.length})</div>
        <div class="filter-chip" data-f="ontrack" onclick="setLlFilter('ontrack')">On track (${onTrack})</div>
        <div class="filter-chip" data-f="attention" onclick="setLlFilter('attention')">Has overdue (${attention})</div>
      </div>
    </div>
    <div class="ll-grid" id="llGrid"></div>
    <div id="llEmpty"></div>
//#if portal
    <div id="teamArea"></div>
//#endif
    </div>`;
//#if app
  drawLandlords(true);
//#else
  drawLandlords(true); drawTeam();
//#endif
  runCountUps(main);
}
function setLlFilter(f){
  llFilter=f;
  document.querySelectorAll('#llChips .filter-chip').forEach(c=>c.classList.toggle('active',c.dataset.f===f));
  drawLandlords();
}
function drawLandlords(anim){
  const cu=(v,f)=>anim?`<span class="count-up" data-fmt="${f}" data-target="${v}">${f==='money'?money(0):f==='pct'?'0%':'0'}</span>`:(f==='money'?money(v):f==='pct'?v+'%':String(v));
  const q=llQuery.trim().toLowerCase();
  const list=DATA.landlords.filter(l=>{
    const st=llStats(l);
    if(llFilter==='ontrack' && st.pct<90) return false;
    if(llFilter==='attention' && st.c.overdue===0) return false;
    if(q && !(l.name.toLowerCase().includes(q) || l.plots.some(pl=>pl.name.toLowerCase().includes(q)))) return false;
    return true;
  });
  document.getElementById('llGrid').innerHTML=list.map((l,i)=>{
    const st=llStats(l), cls=st.pct>=90?'':st.pct>=60?'warn':'low';
    return `<div class="ll-card" style="animation-delay:${Math.min(i,8)*40}ms" onclick="renderLandlordDrilldown('${l.id}')">
      <div class="ll-top">
        <div class="avatar">${initials(l.name)}</div>
        <div class="ll-id"><div class="ll-name">${l.name}</div><div class="ll-meta">${l.plots.length} plot${l.plots.length===1?'':'s'} · ${l.houses} houses</div></div>
        ${l.tenants.length?rkBadge(landlordRisk(l).level,' risk'):'<span class="rk-badge low">New</span>'}
      </div>
      <div class="ll-plots">${l.plots.map(pl=>`<span class="plot-pill"><i style="background:${plotColor(l,pl.id)}"></i>${pl.name}${pl.county?`<em class="plot-cty">${pl.county}</em>`:''}</span>`).join('')}</div>
      <div class="ll-stats">
        <div><div class="l">Tenants</div><div class="v">${cu(l.tenants.length,'int')}<small> / ${l.houses}</small></div></div>
        <div><div class="l">Collected</div><div class="v">${cu(st.collected,'money')}</div></div>
        <div><div class="l">Your earnings</div><div class="v">${cu(st.earned,'money')}</div></div>
      </div>
      <div class="ll-bar"><div class="progress-track"><div class="progress-fill ${cls}" style="width:${st.pct}%"></div></div><b>${cu(st.pct,'pct')}</b></div>
      <div class="ll-foot">
        <div class="ov-mix"><span><i class="d paid"></i>${st.c.paid} paid</span>${st.c.partial?`<span><i class="d partial"></i>${st.c.partial} partial</span>`:''}${st.c.overdue?`<span><i class="d overdue"></i>${st.c.overdue} overdue</span>`:''}</div>
        <span class="ll-open">Open <i>›</i></span>
      </div>
    </div>`;
  }).join('');
  document.getElementById('llEmpty').innerHTML=list.length===0?'<div class="empty-note">No landlords match that search.</div>':'';
}

