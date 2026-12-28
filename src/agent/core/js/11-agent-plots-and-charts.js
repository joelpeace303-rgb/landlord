/* ---------- Agent views ---------- */
const OV_ICONS = {
  coins:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.5c0-1 1.1-1.7 2.5-1.7s2.5.7 2.5 1.7-1.1 1.6-2.5 1.9-2.5.9-2.5 1.9 1.1 1.7 2.5 1.7 2.5-.7 2.5-1.7"/></svg>',
  check:'<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  half:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 010 18z" fill="currentColor"/></svg>',
  alert:'<svg viewBox="0 0 24 24"><path d="M12 8v5M12 16.5v.01"/><path d="M10.3 3.9L2.4 17.5A2 2 0 004.1 20.5h15.8a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z"/></svg>'
};
const PLOT_COLORS=['#2E6B62','#B5834A','#5B7FD6','#A05BC4','#D9822B'];
const CAT_FALLBACK=['#FF8F7A','#5ED3A8','#C7A2FF','#F5A524','#5B7FD6','#D9822B'];
function catColor(c,i){
  const h=String(c&&c.color||'').trim(); let m=/^#?([0-9a-f]{6})$/i.exec(h);
  if(!m&&(m=/^#?([0-9a-f]{3})$/i.exec(h))) m=[0,m[1].split('').map(x=>x+x).join('')];
  if(m){ const n=parseInt(m[1],16), r=n>>16, g=(n>>8)&255, b=n&255; if(0.299*r+0.587*g+0.114*b<205) return '#'+m[1]; }
  return CAT_FALLBACK[i%CAT_FALLBACK.length];
}
function catCardsHTML(cats){
  const fd=d=>{ try{ const x=new Date(d); return isNaN(x)?'':x.toLocaleDateString('en-GB',{day:'numeric',month:'short'}); }catch(e){ return ''; } };
  return `<div class="cat-grid">${cats.map((c,i)=>{ const col=catColor(c,i), pct=Math.max(0,Math.min(100,Math.round(c.pct||0))), d=fd(c.date);
    const sub=c.n>1?`${c.n} entries${d?' · latest '+d:''}`:(d||'1 entry');
    return `<div class="cat-card" style="--c:${col};animation-delay:${i*45}ms">
      <div class="cat-top"><span class="cat-dot"></span><span class="cat-pct">${pct}% of expenses</span></div>
      <div class="cat-name">${c.label}</div>
      <div class="cat-sub">${sub}${c.ph?` · <button type="button" class="cat-photo" onclick="ctView('${c.ph.l}','${c.ph.e}')">View photo</button>`:''}</div>
      <div class="cat-amt">− ${money(c.amount)}</div>
      <div class="cat-bar"><i style="width:${pct}%"></i></div>
    </div>`; }).join('')}</div>`;
}

const PLOT_ICON='<svg viewBox="0 0 24 24"><path d="M4 21V8l8-5 8 5v13"/><path d="M9 21v-6h6v6"/><path d="M9 11h.01M15 11h.01"/></svg>';
const KE_COUNTIES=['Baringo','Bomet','Bungoma','Busia','Elgeyo-Marakwet','Embu','Garissa','Homa Bay','Isiolo','Kajiado','Kakamega','Kericho','Kiambu','Kilifi','Kirinyaga','Kisii','Kisumu','Kitui','Kwale','Laikipia','Lamu','Machakos','Makueni','Mandera','Marsabit','Meru','Migori','Mombasa',"Murang'a",'Nairobi','Nakuru','Nandi','Narok','Nyamira','Nyandarua','Nyeri','Samburu','Siaya','Taita-Taveta','Tana River','Tharaka-Nithi','Trans Nzoia','Turkana','Uasin Gishu','Vihiga','Wajir','West Pokot'];
const PIN_ICON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg>';
function rfCountyNorm(v){
  v=String(v||'').trim().replace(/\s+county$/i,'').replace(/\s+/g,' '); if(!v) return '';
  const k=x=>x.toLowerCase().replace(/[^a-z]/g,''), f=KE_COUNTIES.find(c=>k(c)===k(v));
  return f||v.replace(/\b\w/g,c=>c.toUpperCase());
}
function plotCountyHTML(l,pl){
  const agent=session&&(session.role==='agent'||session.role==='landlord');
  if(pl.county) return `<div class="plot-loc${agent?' edit':''}" ${agent?`role="button" tabindex="0" title="Change county" onclick="event.stopPropagation();rfEditCounty('${l.id}','${pl.id}')"`:''}>${PIN_ICON}<span>${rfEsc(pl.county)} County</span></div>`;
  return agent?`<div class="plot-loc add" role="button" tabindex="0" onclick="event.stopPropagation();rfEditCounty('${l.id}','${pl.id}')">${PIN_ICON}<span>Add county</span></div>`:'';
}
const plotFilterState = {};
function plotName(l,t){ const p=(l.plots||[]).find(x=>x.id===t.plot); return p?p.name:''; }
function plotColor(l,pid){ const i=(l.plots||[]).findIndex(x=>x.id===pid); return PLOT_COLORS[(i<0?0:i)%PLOT_COLORS.length]; }
function plotStats(l,pl){
  const ts=l.tenants.filter(t=>t.plot===pl.id);
  const collected=ts.reduce((a,t)=>a+t.paid,0), due=ts.reduce((a,t)=>a+t.rent,0);
  return {ts, collected, due, c:ovCounts(ts), pct: due?Math.round(collected/due*100):0, vacant:Math.max(0,pl.houses-ts.length)};
}
function plotPillHTML(l,t){
  const n=plotName(l,t); if(!n) return '<span style="color:var(--ink-soft)">—</span>';
  return `<span class="plot-pill"><i style="background:${plotColor(l,t.plot)}"></i>${n}</span>`;
}
function plotSectionHTML(l, wb){
  const f=plotFilterState[l.id]||'all';
  return `<div class="ov-sec-h"><b>Plots</b><span class="ov-count">${l.plots.length}</span></div>
  <div class="plot-grid">${l.plots.map(pl=>{
    const st=plotStats(l,pl), cls=st.pct>=90?'':st.pct>=60?'warn':'low', col=plotColor(l,pl.id);
    const tot=Math.max(1,st.c.paid+st.c.partial+st.c.overdue+st.vacant), owe=Math.max(0,st.due-st.collected), occ=pl.houses?Math.round(st.ts.length/pl.houses*100):0;
    return `<div class="plot-card pc2 ${f===pl.id?'on':''}" data-pid="${pl.id}" style="--pc:${col}" onclick="setPlotFilter('${l.id}', plotFilterState['${l.id}']==='${pl.id}'?'all':'${pl.id}', ${wb}, true)">
      <div class="plot-top"><div class="plot-ic" style="background:color-mix(in srgb,${col} 16%,var(--panel));color:${col}">${PLOT_ICON}</div>
        <div class="pc-id"><div class="plot-name">${pl.name}</div><div class="plot-sub">${pl.houses} houses · ${st.ts.length} tenant${st.ts.length===1?'':'s'}</div></div>
        <span class="pc-pct ${cls||'ok'}">${st.pct}%</span></div>
      ${plotCountyHTML(l,pl)}
      <div class="plot-amt">${money(st.collected)}<span>of ${money(st.due)} collected</span></div>
      <div class="pc-seg" title="Paid / partial / overdue / vacant">
        ${st.c.paid?`<i class="p" style="flex:${st.c.paid}"></i>`:''}${st.c.partial?`<i class="a" style="flex:${st.c.partial}"></i>`:''}${st.c.overdue?`<i class="r" style="flex:${st.c.overdue}"></i>`:''}${st.vacant?`<i class="v" style="flex:${st.vacant}"></i>`:''}
      </div>
      <div class="ov-mix">
        <span><i class="d paid"></i>${st.c.paid} paid</span>
        ${st.c.partial?`<span><i class="d partial"></i>${st.c.partial} partial</span>`:''}
        ${st.c.overdue?`<span><i class="d overdue"></i>${st.c.overdue} overdue</span>`:''}
        ${st.vacant?`<span><i class="d" style="background:var(--ink-faint)"></i>${st.vacant} vacant</span>`:''}
      </div>
      <div class="pc-foot"><span>Outstanding<b class="${owe?'owing':''}">${money(owe)}</b></span><span>Occupancy<b>${occ}%</b></span></div>
    </div>`; }).join('')}</div>`;
}
//#if app
function plotOneHTML(l,key){
  const all=!key||key==='all', pls=all?(l.plots||[]):(l.plots||[]).filter(p=>p.id===key);
  if(!pls.length) return '';
  const ts=all?l.tenants:l.tenants.filter(t=>t.plot===key);
  const houses=pls.reduce((a,p)=>a+(+p.houses||0),0);
  const collected=ts.reduce((a,t)=>a+t.paid,0), due=ts.reduce((a,t)=>a+t.rent,0), c=ovCounts(ts);
  const pct=due?Math.round(collected/due*100):0, vacant=Math.max(0,houses-ts.length), owe=Math.max(0,due-collected), occ=houses?Math.round(ts.length/houses*100):0;
  const cls=pct>=90?'ok':pct>=60?'warn':'low', col=all?'#1F6F8B':plotColor(l,key);
  const name=all?'All plots':pls[0].name;
  const sub=all?`${pls.length} plot${pls.length===1?'':'s'} · ${houses} houses · ${ts.length} tenant${ts.length===1?'':'s'}`:`${houses} houses · ${ts.length} tenant${ts.length===1?'':'s'}`;
  let loc;
  if(all){ const cs=[...new Set(pls.map(p=>p.county).filter(Boolean))]; loc=cs.length?`<div class="plot-loc">${PIN_ICON}<span>${cs.map(rfEsc).join(' · ')} ${cs.length===1?'County':'Counties'}</span></div>`:''; }
  else loc=plotCountyHTML(l,pls[0]);
  return `<div class="plot-card pc2 on" data-pid="${all?'all':key}" style="--pc:${col};cursor:default">
      <div class="plot-top"><div class="plot-ic" style="background:color-mix(in srgb,${col} 16%,var(--panel));color:${col}">${PLOT_ICON}</div>
        <div class="pc-id"><div class="plot-name">${name}</div><div class="plot-sub">${sub}</div></div>
        <span class="pc-pct ${cls}">${pct}%</span></div>
      ${loc}
      <div class="plot-amt">${money(collected)}<span>of ${money(due)} collected</span></div>
      <div class="pc-seg" title="Paid / partial / overdue / vacant">
        ${c.paid?`<i class="p" style="flex:${c.paid}"></i>`:''}${c.partial?`<i class="a" style="flex:${c.partial}"></i>`:''}${c.overdue?`<i class="r" style="flex:${c.overdue}"></i>`:''}${vacant?`<i class="v" style="flex:${vacant}"></i>`:''}
      </div>
      <div class="ov-mix">
        <span><i class="d paid"></i>${c.paid} paid</span>
        ${c.partial?`<span><i class="d partial"></i>${c.partial} partial</span>`:''}
        ${c.overdue?`<span><i class="d overdue"></i>${c.overdue} overdue</span>`:''}
        ${vacant?`<span><i class="d" style="background:var(--ink-faint)"></i>${vacant} vacant</span>`:''}
      </div>
      <div class="pc-foot"><span>Outstanding<b class="${owe?'owing':''}">${money(owe)}</b></span><span>Occupancy<b>${occ}%</b></span></div>
    </div>`;
}
function plotPanelHTML(l){
  const f=plotFilterState[l.id]||'all';
  return `<div class="ov-sec-h"><b>Plots</b><span class="ov-count">${l.plots.length}</span></div><div id="tpPlots">${plotOneHTML(l,f)}</div>`;
}
//#endif
function lordTenantRows(l,pid,wb){
  const multi=l.plots.length>1;
  const rows=l.tenants.filter(t=>pid==='all'||t.plot===pid);
  if(!rows.length) return `<tr><td colspan="9"><div class="empty-note">No tenants on this plot yet.</div></td></tr>`;
  return rows.map(t=>`<tr data-acct="${t.acct}" data-st="${t.status}" style="--pct:${Math.max(0,Math.min(100,Math.round(t.rent?t.paid/t.rent*100:0)))}" onclick="showTenantHistory('${t.acct}')">
    <td data-label="Tenant"><span class="t-av" style="--c:${plotColor(l,t.plot)}">${(t.name||'?').trim().split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase()}</span><span class="t-nm">${t.name}</span></td>
    ${multi?`<td data-label="Plot">${plotPillHTML(l,t)}</td>`:''}
    <td data-label="House"><span class="hs-chip">${t.unit}</span></td>
    <td data-label="Account no."><span class="acct-code">${t.acct}</span></td>
    <td data-label="Due date">${dueLabel(t.due)}</td>
    <td data-label="Rent">${money(t.rent)}</td>
    <td data-label="Paid">${money(t.paid)}</td>
    ${wb?`<td data-label="Balance" class="${t.rent-t.paid>0?'owing':''}">${money(t.rent-t.paid)}</td>`:''}
    <td data-label="Status">${badge(t.status)}</td>
  </tr>`).join('');
}
//#if app
function tenantsPanelHTML(l, wb, title, pre){
//#else
function tenantsPanelHTML(l, wb, title){
//#endif
  const multi=l.plots.length>1, f=plotFilterState[l.id]||'all';
  return `<div class="panel" id="tenantsPanel">
    <div class="panel-head ov-panel-head"><span>${title}</span><span class="ov-count" id="ltCount">${l.tenants.filter(t=>f==='all'||t.plot===f).length}</span></div>
//#if app
    ${pre?`<div class="tp-plots">${pre}</div>`:''}
//#endif
    ${multi?`<div class="plot-filter">
      <div class="filter-chip ${f==='all'?'active':''}" data-plot="all" onclick="setPlotFilter('${l.id}','all',${wb})">All plots<em>${l.tenants.length}</em></div>
      ${l.plots.map(pl=>`<div class="filter-chip ${f===pl.id?'active':''}" data-plot="${pl.id}" onclick="setPlotFilter('${l.id}','${pl.id}',${wb})">${pl.name}<em>${l.tenants.filter(t=>t.plot===pl.id).length}</em></div>`).join('')}
    </div>`:''}
    <div class="table-wrap responsive-table"><table>
      <thead><tr><th>Tenant</th>${multi?'<th>Plot</th>':''}<th>House</th><th>Account no.</th><th>Due date</th><th>Rent</th><th>Paid</th>${wb?'<th>Balance</th>':''}<th>Status</th></tr></thead>
      <tbody id="ltBody">${lordTenantRows(l,f,wb)}</tbody>
    </table></div>
  </div>`;
}
function setPlotFilter(lid,pid,wb,scroll){
  const l=DATA.landlords.find(x=>x.id===lid); if(!l) return;
  plotFilterState[lid]=pid;
//#if app
  const body=document.getElementById('ltBody'); if(body){ if(window.rfSmoothRows) rfSmoothRows(body,()=>{ body.innerHTML=lordTenantRows(l,pid,wb); }); else body.innerHTML=lordTenantRows(l,pid,wb); }
//#else
  const body=document.getElementById('ltBody'); if(body) rfSmoothRows(body,()=>{ body.innerHTML=lordTenantRows(l,pid,wb); });
//#endif
  const cnt=document.getElementById('ltCount'); if(cnt) cnt.textContent=l.tenants.filter(t=>pid==='all'||t.plot===pid).length;
  document.querySelectorAll('.plot-filter .filter-chip').forEach(c=>c.classList.toggle('active',c.dataset.plot===pid));
  { const ac=document.querySelector('.plot-filter .filter-chip.active'); if(ac&&ac.scrollIntoView) ac.scrollIntoView({inline:'center',block:'nearest',behavior:'smooth'}); }
  document.querySelectorAll('.plot-card').forEach(c=>c.classList.toggle('on',c.dataset.pid===pid));
//#if app
  { const tp=document.getElementById('tpPlots'); if(tp) tp.innerHTML=plotOneHTML(l,pid); }
//#endif
  if(scroll && pid!=='all'){ const t=document.getElementById('tenantsPanel'); if(t) t.scrollIntoView({behavior:'smooth',block:'nearest'}); }
}
const OV_MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
let ovChartRedraw=null, ovResizeT=null;
window.addEventListener('resize',()=>{ clearTimeout(ovResizeT); ovResizeT=setTimeout(()=>{ if(ovChartRedraw) ovChartRedraw(); },120); });
function ovTip(e,el){
  let t=document.getElementById('ovTip');
  if(!t){ t=document.createElement('div'); t.id='ovTip'; t.className='ov-tip'; document.body.appendChild(t); }
  t.innerHTML=el.getAttribute('data-tip')||''; t.classList.add('show');
  const w=t.offsetWidth, h=t.offsetHeight;
  let x=e.clientX+14, y=e.clientY-h-12;
  if(x+w>window.innerWidth-8) x=e.clientX-w-14;
  if(y<8) y=e.clientY+18;
  t.style.left=x+'px'; t.style.top=y+'px';
}
function ovTipHide(){ const t=document.getElementById('ovTip'); if(t) t.classList.remove('show'); }
function ovK(v){ return v>=1e6 ? (v/1e6).toFixed(v%1e6?1:0)+'M' : v>=1e3 ? Math.round(v/1e3)+'k' : String(v); }
function ovMonthly(tenants,n){
  const m={};
  tenants.forEach(t=>(t.history||[]).forEach(h=>{
    const [mn,y]=h.month.split(' '); const k=(+y)*12+OV_MON.indexOf(mn);
    const r=m[k]||(m[k]={k,label:mn,year:+y,due:0,paid:0}); r.due+=h.due; r.paid+=h.paid;
  }));
  return Object.values(m).sort((a,b)=>a.k-b.k).slice(-n);
}
function drawOvTrend(el,months){
  if(!months.length){ el.innerHTML='<div class="empty-note">No payment history yet.</div>'; return; }
  const W=Math.max(280,el.clientWidth||600), H=250, pl=44, pr=8, pt=24, pb=30;
  const iw=W-pl-pr, ih=H-pt-pb;
  const maxV=Math.max(1,...months.map(m=>Math.max(m.due,m.paid)));
  const rough=maxV/4, mag=Math.pow(10,Math.floor(Math.log10(rough)));
  const step=[1,2,2.5,5,10].map(x=>x*mag).find(x=>x>=rough);
  const top=Math.ceil(maxV/step)*step;
  const y=v=>pt+ih-(v/top)*ih;
  const gw=iw/months.length, bw=Math.min(28,Math.max(8,gw*.3));
  let g='';
  for(let v=0; v<=top+1e-6; v+=step){
    g+=`<line x1="${pl}" x2="${W-pr}" y1="${y(v)}" y2="${y(v)}" style="stroke:var(--line)" stroke-dasharray="${v===0?'0':'3 4'}"/>`;
    g+=`<text x="${pl-8}" y="${y(v)+4}" text-anchor="end" font-size="11" style="fill:var(--ink-faint)">${ovK(v)}</text>`;
  }
  months.forEach((m,i)=>{
    const cx=pl+gw*i+gw/2, rate=m.due?Math.round(m.paid/m.due*100):0;
    const tip=`<b>${m.label} ${m.year}</b><br>Collected: ${money(m.paid)}<br>Due: ${money(m.due)}<br>Rate: <b>${rate}%</b>`.replace(/"/g,'&quot;');
    const hd=Math.max(2,y(0)-y(m.due)), hp=Math.max(m.paid?2:0,y(0)-y(m.paid));
    g+=`<g class="ovg" data-tip="${tip}" onmousemove="ovTip(event,this)" onmouseleave="ovTipHide()">
      <rect class="hl" x="${cx-gw/2+3}" y="${pt-16}" width="${gw-6}" height="${ih+16}" rx="10"/>
      <rect class="bar" x="${cx-bw-2}" y="${y(m.due)}" width="${bw}" height="${hd}" rx="5" style="fill:var(--teal-dim);animation-delay:${i*60}ms"/>
      <rect class="bar" x="${cx+2}" y="${y(m.paid)}" width="${bw}" height="${hp}" rx="5" style="fill:var(--teal);animation-delay:${i*60+80}ms"/>
      <text x="${cx}" y="${y(Math.max(m.due,m.paid))-8}" text-anchor="middle" font-size="11" font-weight="650" style="fill:${rate>=90?'var(--teal-ink)':rate>=60?'var(--amber-ink)':'var(--red-ink)'}">${rate}%</text>
      <text x="${cx}" y="${H-9}" text-anchor="middle" font-size="11.5" style="fill:var(--ink-soft)">${m.label}</text>
    </g>`;
  });
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Rent collected versus due by month">${g}</svg>`;
}
function ovDonutHTML(tenants){
  const c=ovCounts(tenants), n=tenants.length;
  if(!n) return '<div class="empty-note">No tenants yet.</div>';
  const R=58, C=2*Math.PI*R, gap=3;
  const defs=[['paid','var(--teal)','paid in full'],['partial','var(--amber)','partial'],['overdue','var(--red)','overdue']];
  let off=0, segs='';
  defs.forEach(([k,col,lab],i)=>{
    if(!c[k]) return;
    const full=c[k]/n*C, len=Math.max(1,full-(n>c[k]?gap:0));
    const tip=`<b>${c[k]}</b> tenant${c[k]===1?'':'s'} ${lab}<br>${Math.round(c[k]/n*100)}% of all tenants`.replace(/"/g,'&quot;');
    segs+=`<circle class="seg" cx="84" cy="84" r="${R}" fill="none" stroke-width="18" stroke-dasharray="${len} ${C-len}" stroke-dashoffset="${-off}" transform="rotate(-90 84 84)" style="stroke:${col};animation-delay:${i*120}ms" data-tip="${tip}" onmousemove="ovTip(event,this)" onmouseleave="ovTipHide()"/>`;
    off+=full;
  });
  return `<div class="ov-donut-wrap">
    <div class="ov-donut"><svg viewBox="0 0 168 168" role="img" aria-label="Tenants by payment status"><circle cx="84" cy="84" r="${R}" fill="none" stroke-width="18" style="stroke:var(--panel-2)"/>${segs}</svg>
      <div class="ov-donut-c"><b>${Math.round(c.paid/n*100)}%</b><span>paid in full</span></div></div>
    <div class="ov-dl">${defs.map(([k,col,lab])=>`<div><i class="d" style="background:${col}"></i><span class="t">${lab[0].toUpperCase()+lab.slice(1)}</span><b>${c[k]}</b><em>${Math.round(c[k]/n*100)}%</em></div>`).join('')}</div>
  </div>`;
}
function ovChartsHTML(tenants, donutTitle, noDonut){
  const months=ovMonthly(tenants,6);
  const cur=months[months.length-1], prev=months[months.length-2];
  const rate=m=>m&&m.due?Math.round(m.paid/m.due*100):0;
  const d=prev?rate(cur)-rate(prev):0;
  return `<div class="ov-charts${noDonut?' solo':''}">
    <div class="panel ov-chart-panel ov-p-trend">
      <div class="ov-chart-h"><div><b>Collection trend</b><span class="sub">Rent collected vs rent due, last ${months.length} months</span></div>
        <div class="ov-chart-leg"><span><i style="background:var(--teal-dim);border:1px solid var(--line)"></i>Due</span><span><i style="background:var(--teal)"></i>Collected</span>
        ${prev?`<span class="ov-delta ${d>=0?'up':'down'}">${d>=0?'▲':'▼'} ${Math.abs(d)} pts vs last month</span>`:''}</div></div>
      <div id="ovTrend" class="ov-trend"></div>
    </div>
    ${noDonut?'':`<div class="panel ov-chart-panel ov-p-status">
      <div class="ov-chart-h"><div><b>${donutTitle}</b><span class="sub">This month, by tenant</span></div></div>
      ${ovDonutHTML(tenants)}
    </div>`}
  </div>`;
}
function ovMountTrend(tenants){
  const draw=()=>{ const el=document.getElementById('ovTrend'); if(el) drawOvTrend(el, ovMonthly(tenants,6)); };
  draw(); ovChartRedraw=draw;
}
function ovBarsHTML(items){
  const maxDue=Math.max(1,...items.map(i=>i.due));
  return items.map(i=>{
    const pct=i.due?Math.round(i.collected/i.due*100):0, cls=pct>=90?'':pct>=60?'warn':'low';
    return `<div class="ov-hb" onclick="${i.click}">
      <div class="ov-hb-l"><b>${i.label}</b><span>${i.sub}</span></div>
      <div class="ov-hb-t"><div class="ov-hb-due" style="width:${Math.max(6,i.due/maxDue*100)}%"><div class="ov-hb-fill ${cls}" style="width:${pct}%"></div></div></div>
      <div class="ov-hb-r"><b>${pct}%</b><span>${money(i.collected)}</span></div>
    </div>`;
  }).join('');
}
function ovCounts(tenants){
  const c={paid:0,partial:0,overdue:0};
  tenants.forEach(t=>{ if(c[t.status]!==undefined) c[t.status]++; });
  return c;
}
function ovKpi(icon, tone, label, valueHTML, sub, toneClass, bar){
  return `<div class="ov-kpi">
    <div class="ov-kpi-top"><div class="ov-ic ${tone}">${OV_ICONS[icon]}</div><div class="l">${label}</div></div>
    <div class="n ${toneClass||''}">${valueHTML}</div>
    <div class="s">${sub}</div>
    ${bar==null?'':`<div class="ov-kbar" title="${Math.round(bar)}%"><i style="width:${Math.max(0,Math.min(100,bar))}%"></i></div>`}
  </div>`;
}
/* hero sparkline: collection rate for the last months, with hover details */
function ovSparkHTML(tenants){
  const ms=ovMonthly(tenants,6).filter(m=>m.due>0);
  if(ms.length<2) return '';
  const P=ms.map(m=>({l:m.label,p:Math.round(m.paid/m.due*100),paid:m.paid,due:m.due}));
  const W=520,H=150,pl=14,pr=14,pt=30,pb=28;
  const lo=Math.max(0,Math.floor((Math.min(...P.map(x=>x.p))-10)/10)*10), hi=Math.max(lo+10,Math.min(100,Math.ceil((Math.max(...P.map(x=>x.p))+5)/10)*10));
  const X=i=>pl+i*(W-pl-pr)/(P.length-1), Y=v=>pt+(1-(v-lo)/(hi-lo))*(H-pt-pb);
  let d='M'+X(0)+' '+Y(P[0].p);
  for(let i=1;i<P.length;i++){ const mx=(X(i-1)+X(i))/2; d+=` C${mx} ${Y(P[i-1].p)} ${mx} ${Y(P[i].p)} ${X(i)} ${Y(P[i].p)}`; }
  const area=d+` L${X(P.length-1)} ${H-pb} L${X(0)} ${H-pb} Z`;
  const last=P[P.length-1], prev=P[P.length-2], dl=last.p-prev.p;
  const grid=[0,1,2].map(k=>{ const y=pt+k*(H-pt-pb)/2; return `<line x1="${pl}" x2="${W-pr}" y1="${y}" y2="${y}" class="sp-g"/>`; }).join('');
  const cols=P.map((x,i)=>{ const isL=i===P.length-1;
    return `<g class="sp-col${isL?' last':''}" data-t="${x.l} · ${x.p}% collected|${money(x.paid)} of ${money(x.due)}">
      <rect x="${X(i)-(W-pl-pr)/(P.length-1)/2}" y="0" width="${(W-pl-pr)/(P.length-1)}" height="${H}" fill="transparent"/>
      <line x1="${X(i)}" x2="${X(i)}" y1="${Y(x.p)}" y2="${H-pb}" class="sp-stem"/>
      ${isL?`<circle cx="${X(i)}" cy="${Y(x.p)}" r="9" class="sp-pulse"/>`:''}
      <circle cx="${X(i)}" cy="${Y(x.p)}" r="${isL?5:3.6}" class="sp-dot"/>
      <text x="${X(i)}" y="${Y(x.p)-12}" text-anchor="middle" class="sp-v">${x.p}%</text>
      <text x="${X(i)}" y="${H-8}" text-anchor="middle" class="sp-m">${x.l}</text></g>`; }).join('');
  return `<div class="ah-spark">
    <div class="ah-spark-h"><span>Collection rate · last ${P.length} months</span><b class="ah-chip ${dl>=0?'up':'down'}">${dl>=0?'▲':'▼'} ${Math.abs(dl)} pts</b></div>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Collection rate by month">
      <defs><linearGradient id="spA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <linearGradient id="spL" x1="0" x2="1"><stop offset="0" stop-color="#CFE6FF"/><stop offset="1" stop-color="#fff"/></linearGradient></defs>
      ${grid}<path d="${area}" class="sp-area" fill="url(#spA)"/><path d="${d}" class="sp-line" pathLength="1" stroke="url(#spL)"/>${cols}
    </svg><div class="ah-tip" hidden></div></div>`;
}
function ovSparkMount(){
  const box=document.querySelector('.ah-spark'); if(!box) return;
  const tip=box.querySelector('.ah-tip');
  box.onmousemove=e=>{ const g=e.target.closest('.sp-col'); box.querySelectorAll('.sp-col').forEach(x=>x.classList.toggle('on',x===g));
    if(!g){ tip.hidden=true; return; } const [a,b]=g.dataset.t.split('|'); tip.innerHTML='<b>'+a+'</b>'+b; tip.hidden=false;
    const r=box.getBoundingClientRect(); tip.style.left=Math.min(r.width-190,Math.max(0,e.clientX-r.left-90))+'px'; tip.style.top=Math.max(0,e.clientY-r.top-62)+'px'; };
  box.onmouseleave=()=>{ tip.hidden=true; box.querySelectorAll('.sp-col').forEach(x=>x.classList.remove('on')); };
}
function ovStatusPanel(tenants, title){
  const c = ovCounts(tenants), n = tenants.length;
  if(!n) return '';
  const seg = k => c[k] ? `<i class="${k}" style="width:${c[k]/n*100}%" title="${c[k]} ${k}"></i>` : '';
  const leg = (k,lab) => `<span><i class="d ${k}"></i><b>${c[k]}</b> ${lab} <em style="font-style:normal;opacity:.6">· ${Math.round(c[k]/n*100)}%</em></span>`;
  return `<div class="panel ov-status">
    <div class="ov-status-h"><b>${title}</b><span>${n} tenant${n===1?'':'s'}</span></div>
    <div class="ov-bar">${seg('paid')}${seg('partial')}${seg('overdue')}</div>
    <div class="ov-legend">${leg('paid','paid in full')}${leg('partial','partial')}${leg('overdue','overdue')}</div>
  </div>`;
}

