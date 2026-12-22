let collectionsFilter = 'all';
let collectionsQuery = '';
function renderAgentCollections(){
  setActiveNav(event ? event.currentTarget : null);
  const main = document.getElementById('main');
  main.innerHTML = `
    <div class="page-fade">
    <div class="topline tl-center" data-title="Rent collection"><h1>Rent collection</h1></div>
    <div class="panel exp-hero coll-hero" id="collHero" data-f="all">
      <div class="net-hero-label" id="chLabel">Collected this month</div>
      <div class="net-hero-value" id="chVal">${money(0)}</div>
      <div class="net-hero-sub" id="chSub"></div>
      <div class="split-bar" id="chBar">
        <div class="split-seg ch-seg" data-f="paid" style="background:#7FE0CF"></div>
        <div class="split-seg ch-seg" data-f="partial" style="background:#FFE08A"></div>
        <div class="split-seg ch-seg" data-f="overdue" style="background:#FF8FB1"></div>
      </div>
      <div class="exp-legend" id="chLeg">
        <button type="button" class="exp-legend-item ch-pill" data-f="paid"><span class="dot" style="background:#7FE0CF"></span><span class="t"></span><span class="amt"></span></button>
        <button type="button" class="exp-legend-item ch-pill" data-f="partial"><span class="dot" style="background:#FFE08A"></span><span class="t"></span><span class="amt"></span></button>
        <button type="button" class="exp-legend-item ch-pill" data-f="overdue"><span class="dot" style="background:#FF8FB1"></span><span class="t"></span><span class="amt"></span></button>
      </div>
    </div>
    <div class="toolbar">
      <input class="search-input" id="collSearch" placeholder="Search tenant, landlord, plot, or unit" oninput="collectionsQuery=this.value; drawCollections()">
      <div class="filter-chip active" data-f="all" onclick="setCollFilter('all')">All</div>
      <div class="filter-chip" data-f="paid" onclick="setCollFilter('paid')">Paid</div>
      <div class="filter-chip" data-f="partial" onclick="setCollFilter('partial')">Partial</div>
      <div class="filter-chip" data-f="overdue" onclick="setCollFilter('overdue')">Overdue</div>
    </div>
    <div class="panel">
      <div class="table-wrap responsive-table">
      <table>
        <thead><tr><th>Tenant</th>${session.role==='landlord'?'':'<th>Landlord</th>'}<th>Plot</th><th>Unit</th><th>Account</th><th>Due date</th><th>Rent</th><th>Paid</th><th>Status</th></tr></thead>
        <tbody id="collBody"></tbody>
      </table>
      </div>
      <div id="collEmpty"></div>
    </div>
    </div>
  `;
  collHeroShown = 0;
  document.getElementById('collHero').onclick=e=>{
    const el=e.target.closest('[data-f]'); if(!el) return;
    setCollFilter(collectionsFilter===el.dataset.f ? 'all' : el.dataset.f);
  };
  drawCollections();
}
let collHeroShown = 0;
function drawCollHero(rows, q){
  const hero=document.getElementById('collHero'); if(!hero) return;
  const G={paid:{n:0,rent:0,paid:0},partial:{n:0,rent:0,paid:0},overdue:{n:0,rent:0,paid:0}};
  rows.forEach(t=>{ const g=G[t.status]||G.overdue; g.n++; g.rent+=t.rent; g.paid+=t.paid; });
  const due=G.paid.rent+G.partial.rent+G.overdue.rent, got=G.paid.paid+G.partial.paid+G.overdue.paid;
  const pct=due?Math.round(got/due*100):0;
//#if app
  document.getElementById('chLabel').textContent='Collected this month — '+(q?'matching “'+q+'”':(session.role==='landlord'?(DATA.landlords.find(x=>x.id===session.landlordId)||{}).name:((window.collLandlord&&window.collLandlord!=='all'&&(DATA.landlords.find(x=>x.id===window.collLandlord)||{}).name)||'all landlords')));
//#else
  document.getElementById('chLabel').textContent='Collected this month — '+(q?'matching “'+q+'”':(session.role==='landlord'?(DATA.landlords.find(x=>x.id===session.landlordId)||{}).name:'all landlords'));
//#endif
  document.getElementById('chSub').textContent=rows.length?pct+'% collected · '+money(due-got)+' still to come · '+rows.length+' tenant'+(rows.length===1?'':'s'):'No tenants match that search.';
  const txt={paid:['Paid in full · '+G.paid.n, money(G.paid.paid)],
             partial:['Part-paid · '+G.partial.n, money(G.partial.rent-G.partial.paid)+' left'],
             overdue:['Nothing paid · '+G.overdue.n, money(G.overdue.rent)+' owed']};
  const name={paid:'Paid in full',partial:'Part-paid',overdue:'Nothing paid'};
  hero.querySelectorAll('.ch-seg').forEach(el=>{ const g=G[el.dataset.f], w=due?g.rent/due*100:0;
    el.style.width=w+'%'; el.style.display=g.n?'':'none';
    el.title=name[el.dataset.f]+' · '+g.n+' tenant'+(g.n===1?'':'s')+' · '+Math.round(w)+'% of rent due'; });
  hero.querySelectorAll('.ch-pill').forEach(el=>{ const f=el.dataset.f;
    el.querySelector('.t').textContent=txt[f][0]; el.querySelector('.amt').textContent=txt[f][1];
    el.title='Click to show only '+name[f].toLowerCase()+' tenants'; });
  hero.dataset.f=collectionsFilter;
  const el=document.getElementById('chVal'), from=collHeroShown, to=got, t0=performance.now();
  collHeroShown=to;
  (function f(t){ const k=Math.min(1,(t-t0)/700), e=1-Math.pow(1-k,3); el.textContent=money(Math.round(from+(to-from)*e)); if(k<1) requestAnimationFrame(f); })(t0);
}
function setCollFilter(f){
  collectionsFilter = f;
  document.querySelectorAll('.filter-chip').forEach(c=>c.classList.toggle('active', c.dataset.f===f));
  drawCollections();
}
function drawCollections(){
  const rows = [];
  DATA.landlords.filter(l=>session.role!=='landlord'||l.id===session.landlordId).forEach(l=>l.tenants.forEach(t=>rows.push({...t, landlord:l.name, plotNm:plotName(l,t)})));
  const q = collectionsQuery.trim().toLowerCase();
  const matchQ = t=>!q || t.name.toLowerCase().includes(q) || t.landlord.toLowerCase().includes(q) || (t.plotNm||'').toLowerCase().includes(q) || t.unit.toLowerCase().includes(q);
  const filtered = rows.filter(t=>(collectionsFilter==='all' || t.status===collectionsFilter) && matchQ(t));
  drawCollHero(rows.filter(matchQ), collectionsQuery.trim());
  document.getElementById('collBody').innerHTML = filtered.map(t=>`<tr data-acct="${t.acct}" style="--pct:${t.rent?Math.max(0,Math.min(100,Math.round(t.paid/t.rent*100))):0}" onclick="showTenantHistory('${t.acct}')">
    <td data-label="Tenant">${t.name}</td>
    ${session.role==='landlord'?'':`<td data-label="Landlord">${t.landlord}</td>`}
    <td data-label="Plot">${t.plotNm || '—'}</td>
    <td data-label="Unit">${t.unit}</td>
    <td data-label="Account"><span class="acct-code">${t.acct}</span></td>
    <td data-label="Due date">${dueLabel(t.due)}</td>
    <td data-label="Rent">${money(t.rent)}</td>
    <td data-label="Paid">${money(t.paid)}</td>
    <td data-label="Status">${badge(t.status)}</td>
  </tr>`).join('');
  document.getElementById('collEmpty').innerHTML = filtered.length===0 ? '<div class="empty-note">No tenants match that search.</div>' : '';
}

function renderLandlordDrilldown(id){
  const l = DATA.landlords.find(x=>x.id===id);
  const main = document.getElementById('main');
  const collected = l.tenants.reduce((a,t)=>a+t.paid,0);
  plotFilterState[l.id]='all';
  main.innerHTML = `
    <div class="page-fade">
    <div class="topline ld-head">
      <button type="button" class="ld-back" onclick="session.role==='finance' ? renderAgentFinance() : renderAgentLandlords()" aria-label="Back to all landlords"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg><span>All landlords</span></button>
      <h1>${l.name}</h1>
      <div class="ld-sub">${l.plots.length} plot${l.plots.length===1?'':'s'} · ${l.houses} houses${[...new Set(l.plots.map(x=>x.county).filter(Boolean))].length?' · '+[...new Set(l.plots.map(x=>x.county).filter(Boolean))].join(', '):''}</div>
    </div>
    <div class="stat-row">
      <div class="stat-card"><div class="label">Plots</div><div class="value count-up" data-fmt="int" data-target="${l.plots.length}">0</div></div>
      <div class="stat-card"><div class="label">Houses</div><div class="value count-up" data-fmt="int" data-target="${l.houses}">0</div></div>
      <div class="stat-card"><div class="label">Tenants</div><div class="value count-up" data-fmt="int" data-target="${l.tenants.length}">0</div></div>
      <div class="stat-card"><div class="label">Collected</div><div class="value teal count-up" data-target="${collected}">${money(0)}</div></div>
      <div class="stat-card"><div class="label">Your earnings (${(l.commissionRate*100).toFixed(1).replace('.0','')}%)</div><div class="value teal count-up" data-target="${Math.round(collected*l.commissionRate)}">${money(0)}</div></div>
    </div>
//#if app
    ${tenantsPanelHTML(l, true, 'Tenants &amp; payment history', plotPanelHTML(l))}
//#else
    ${expensesHeroHTML(l,'No expenses logged for this landlord yet.')}
    ${plotSectionHTML(l, true)}
    ${tenantsPanelHTML(l, true, 'Tenants &amp; payment history')}
//#endif
    </div>
  `;
  runCountUps(main);
}

