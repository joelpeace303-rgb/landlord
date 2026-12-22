/* collection trend: a column per month, the outline is rent due and the fill is what was collected */
let ovTpMode='6', ovTpTenants=[], ovTpYear=null;
function ovTpData(tenants, mode){
  if(mode==='year' && ovTpYear){
    return ovMonthly(tenants, 9999).filter(m=>m.year===+ovTpYear).map(m=>({label:m.label,full:m.label+' '+m.year,due:m.due,paid:m.paid}));
  }
  if(mode==='year'){
    const {A,yrs}=rkAgg({tenants:tenants.map(t=>({t}))});
    return yrs.map(y=>{ let d=0,p=0; Object.values(A[y].m).forEach(c=>{ d+=c.due; p+=c.paid; }); return {label:y,full:y,due:d,paid:p}; });
  }
  return ovMonthly(tenants, mode==='12'?12:6).map(m=>({label:m.label,full:m.label+' '+m.year,due:m.due,paid:m.paid}));
}
function ovTpBodyHTML(){
  const rows=ovTpData(ovTpTenants, ovTpMode).filter(m=>m.due>0||m.paid>0);
  if(!rows.length) return '<div class="empty-note" style="color:rgba(255,255,255,.8)">No payment history yet.</div>';
  const col=p=>p>=90?'#5ED3A8':p>=70?'#F0B45A':'#FF7A6B', rate=m=>m.due?Math.round(m.paid/m.due*100):0;
  const maxDue=Math.max(1,...rows.map(m=>Math.max(m.due,m.paid)));
  const lo=rows.reduce((a,m)=>rate(m)<rate(a)?m:a), hi=rows.reduce((a,m)=>rate(m)>rate(a)?m:a);
  const totD=rows.reduce((a,m)=>a+m.due,0), totP=rows.reduce((a,m)=>a+m.paid,0), avg=totD?Math.round(totP/totD*100):0;
  const kind=ovTpMode==='year'&&!ovTpYear?'year':(ovTpMode==='12'||ovTpYear)?'dense':'';
  const pick=ovTpMode==='year'&&!ovTpYear;
  const yrs=pick||ovTpYear?rkAgg({tenants:ovTpTenants.map(t=>({t}))}).yrs:[];
  const head=ovTpYear?`<div class="ov-tp-back"><button type="button" onclick="ovTpPick(null)">← All years</button><span class="yr-h">${ovTpYear} month by month</span><span class="yr-chips">${yrs.map(y=>`<button type="button" class="rk-ytab ${String(y)===String(ovTpYear)?'on':''}" onclick="ovTpPick('${y}')">${y}</button>`).join('')}</span></div>`:(pick?'<div class="ov-tp-hint">Tap a year to see its months</div>':'');
  return head+`<div class="ov-tp-plot ${kind}">${rows.map(m=>{ const r=rate(m), c=col(r);
      const tip=`<b>${m.full}</b><br>Collected: ${money(m.paid)}<br>Due: ${money(m.due)}<br>Rate: <b>${r}%</b>`.replace(/"/g,'&quot;');
      return `<div class="ov-tp-col${pick?' pick':''}" ${pick?`role="button" tabindex="0" onclick="ovTpPick('${m.label}')" onkeydown="if(event.key==='Enter')ovTpPick('${m.label}')"`:''} data-tip="${tip}" onmousemove="ovTip(event,this)" onmouseleave="ovTipHide()">
        <div class="ov-tp-bar"><span class="ov-tp-pct" style="color:${c}">${r}<em>%</em></span>
          <div class="ov-tp-track" data-f="${Math.max(m.due,m.paid)/maxDue}"><i class="ov-tp-fill" data-r="${Math.min(100,r)}" style="background:${c};box-shadow:0 0 16px ${c}66"></i></div></div>
        <div class="ov-tp-x">${m.label}<small>${ovK(m.paid)}</small></div>
      </div>`; }).join('')}</div>
    <div class="ov-tp-stats">
      <div><span>Average</span><b>${avg}%</b></div>
      <div><span>Best</span><b>${hi.label} · ${rate(hi)}%</b></div>
      <div><span>Weakest</span><b>${lo.label} · ${rate(lo)}%</b></div>
      <div><span>Collected</span><b>${money(totP)}</b></div>
    </div>${ovTpYear?`<div class="ov-tp-stats ov-tp-yr2"><div><span>Rent due</span><b>${money(totD)}</b></div><div><span>Still owed</span><b>${money(Math.max(0,totD-totP))}</b></div><div><span>Months recorded</span><b>${rows.length}</b></div><div><span>Year rate</span><b>${avg}%</b></div></div>`:''}
    <div class="ov-tp-note"><i class="o"></i>Rent due <i class="f"></i>Collected. Green is 90% or more, amber 70-89%, coral below 70%. The figure above each bar is the percent collected, and the small figure under each month is what was collected, in thousands.</div>`;
}
function ovTpAnimate(root){
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    (root||document).querySelectorAll('.ov-tp-track').forEach(t=>{ t.style.height=`calc((100% - 30px) * ${t.dataset.f})`; });
    (root||document).querySelectorAll('.ov-tp-fill').forEach(f=>{ f.style.height=f.dataset.r+'%'; });
  }));
}
function ovTpPick(y){
  ovTpYear=y?+y:null;
  const body=document.getElementById('ovTpBody'); if(!body) return;
  body.innerHTML=ovTpBodyHTML(); ovTpAnimate(body);
}
function setOvTp(mode){
  ovTpMode=mode; ovTpYear=null;
  document.querySelectorAll('#ovTpTabs .rk-ytab').forEach(b=>b.classList.toggle('on',b.dataset.m===mode));
  const body=document.getElementById('ovTpBody'); if(!body) return;
  body.innerHTML=ovTpBodyHTML(); ovTpAnimate(body);
}
function ovTrendPanelHTML(tenants){
  return ''; /* Collection trend panel removed */
  ovTpTenants=tenants;
  const has12=ovMonthly(tenants,12).filter(m=>m.due>0).length>6, hasYr=rkAgg({tenants:tenants.map(t=>({t}))}).yrs.length>1;
  const tabs=[['6','6 months'],...(has12?[['12','12 months']]:[]),...(hasYr?[['year','By year']]:[])];
  if(!tabs.some(t=>t[0]===ovTpMode)) ovTpMode='6';
  const m6=ovMonthly(tenants,6).filter(m=>m.due>0), cur=m6[m6.length-1], prev=m6[m6.length-2];
  const d = cur&&prev ? Math.round(cur.paid/cur.due*100)-Math.round(prev.paid/prev.due*100) : null;
  return `<div class="panel ov-tp">
    <div class="ov-tp-h"><div><b>Collection trend</b><span class="sub">Rent collected against rent due</span></div>
      ${d===null?'':`<span class="ov-tp-chip ${d>=0?'up':'down'}">${d>=0?'▲':'▼'} ${Math.abs(d)} pts vs last month</span>`}</div>
    <div class="rk-ytabs" id="ovTpTabs">${tabs.map(([k,t])=>`<button type="button" class="rk-ytab ${ovTpMode===k?'on':''}" data-m="${k}" onclick="setOvTp('${k}')">${t}</button>`).join('')}</div>
    <div id="ovTpBody">${ovTpBodyHTML()}</div>
  </div>`;
}
let overviewLandlordId = null;
/* summary cards under the hero: same look as the collection-rate card (gradient + gauge) */
function ovGCard(tone, pct, caption, title, valueHTML, sub){
  pct=Math.max(0,Math.min(100,Math.round(pct||0)));
  const C=2*Math.PI*34, off=C*(1-pct/100);
  return `<div class="panel ov-gc ${tone}"><div class="ov-gc-ring" title="${pct}% ${caption}"><svg viewBox="0 0 80 80" aria-hidden="true"><circle class="t" cx="40" cy="40" r="34"/><circle class="v" cx="40" cy="40" r="34" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}" style="--c:${C.toFixed(1)};--o:${off.toFixed(1)}"/></svg><b>${ovCu(pct,'pct')}</b></div><div class="ov-gc-body"><div class="ov-gc-t">${title}</div><div class="ov-gc-v">${valueHTML}</div><div class="ov-gc-s">${sub}</div></div></div>`;
}
function ovCardsHTML(S, solo, scope){
  const n=S.tenants.length, c=S.counts, share=k=>n?c[k]/n*100:0;
  const first = solo
    ? (()=>{ return ''; const l=scope[0], cut=Math.round(S.collected*l.commissionRate);
        return ovGCard('', l.commissionRate*100, 'of rent', 'Agent commission', `<span class="count-up" data-target="${cut}">${money(0)}</span>`, `${Math.round(l.commissionRate*1000)/10}% of what was collected`); })()
    : '';
  return `<div class="ov-gcards${solo?'':' n3'}">
    ${first}
    ${ovGCard('', share('paid'), 'of tenants', 'Paid in full', `${ovCu(c.paid,'int')} <small>of ${n}</small>`, c.paid===1?'tenant settled this month':'tenants settled this month')}
    ${ovGCard('med', share('partial'), 'of tenants', 'Partial', `${ovCu(c.partial,'int')} <small>of ${n}</small>`, 'tenants part-paid')}
    ${ovGCard('high', share('overdue'), 'of tenants', 'Overdue', `${ovCu(c.overdue,'int')} <small>of ${n}</small>`, 'tenants with nothing paid')}
  </div>`;
}
function ovStats(scope){
  const tenants = scope.flatMap(l=>l.tenants);
  const sum=(arr,f)=>arr.reduce((a,x)=>a+f(x),0);
  const collected = sum(tenants,t=>t.paid), due = sum(tenants,t=>t.rent);
  const earned = sum(scope,l=>Math.round(sum(l.tenants,t=>t.paid)*l.commissionRate));
  const potential = sum(scope,l=>Math.round(sum(l.tenants,t=>t.rent)*l.commissionRate));
  const care = sum(scope,l=>Math.round(sum(l.tenants,t=>t.paid)*l.caretakerRate));
  const exps = sum(scope,l=>sum(l.expenses,e=>e.amount));
  return {tenants, collected, due, pct: due?Math.round(collected/due*100):0, earned, potential,
    net: collected-earned-care-exps, houses: sum(scope,l=>l.houses), counts: ovCounts(tenants)};
}
/* hero: same layout as the Risk analysis hero (gauge, four tiles, one bar) */
function ovHeroHTML(S, label, solo){
  const n=S.tenants.length, c=S.counts, tile=(l,v,sub)=>`<div class="rk-tile"><div class="l">${l}</div><div class="v">${v}</div><div class="s">${sub}</div></div>`;
  const lvl = S.pct>=90 ? {k:'low',label:'Strong'} : S.pct>=70 ? {k:'med',label:'Steady'} : {k:'high',label:'Behind'};
  const vacant = Math.max(0,S.houses-n);
  const dist = [['Paid in full','paid','#8FE6C8'],['Partial','partial','#FFD27A'],['Overdue','overdue','#FF9A8F']].map(([t,k,col])=>({t,col,c:c[k]}));
  const gauge = riskGaugeHTML(S.pct,{color:'#fff'},'collected').replace(`<b>${S.pct}</b>`,`<b>${ovCu(S.pct,'pct')}</b>`);
  return `<div class="panel rk-hero ov-hero">
    <div class="rk-hero-left">
      ${gauge}
      <div class="rk-hero-title">Collection rate ${rkBadge(lvl)}</div>
      <div class="rk-hero-sub">${label} · ${n} tenant${n===1?'':'s'}</div>
    </div>
    <div class="rk-tiles">
      ${tile('Collected this month', ovCu(S.collected), 'of '+money(S.due)+' due')}
      ${tile('Outstanding', ovCu(S.due-S.collected), (c.partial+c.overdue)+' tenant'+((c.partial+c.overdue)===1?'':'s')+' still owe')}
      ${solo ? tile('Your payout', ovCu(S.net), 'after commission, fees and expenses')
             : tile('Your commission', ovCu(S.earned), S.potential?'of '+money(S.potential)+' if all rent is paid':'No commission yet')}
      ${tile('Occupied units', ovCu(n,'int')+' <small>of '+S.houses+'</small>', vacant?vacant+' vacant':'Fully let')}
    </div>
    <div class="rk-dist">
      <div class="rk-dist-h">Payment status</div>
      <div class="rk-bar">${dist.filter(d=>d.c>0).map(d=>`<i style="width:0;background:${d.col}" data-w="${d.c/(n||1)*100}" title="${d.t}: ${d.c}"></i>`).join('')}</div>
      <div class="rk-legend">${dist.map(d=>`<span><span class="dot" style="background:${d.col}"></span>${d.t}<b>${d.c}</b><em>${n?Math.round(d.c/n*100):0}%</em></span>`).join('')}</div>
    </div>
  </div>`;
}
/* rows in the Expenses style: dot, name, share bar, amount */
function ovBreakdownHTML(items, title, note){
  const col = r => r>=90?'var(--teal)':r>=60?'var(--amber)':'var(--red)';
  return `<div class="panel">
    <div class="panel-head">${title} <span class="rk-count">${items.length}</span></div>
    ${items.map((x,i)=>{ const r=x.due?Math.round(x.coll/x.due*100):0;
      return `<div class="exp-ll-row" style="animation-delay:${i*45}ms${x.click?'':';cursor:default'}" ${x.click?`onclick="${x.click}"`:''}>
        <div class="exp-ll-top"><div class="nm"><span class="dot" style="background:${col(r)}"></span>${x.name}</div><div class="pc">${r}% of ${money(x.due)}</div><div class="am ok">${money(x.coll)}</div></div>
        <div class="exp-ll-bar"><span style="width:${r}%;background:${col(r)}"></span></div>
      </div>`; }).join('')}
    ${note?`<div class="exp-total-note">${note}</div>`:''}
  </div>`;
}
/* follow-up list in the Risk "Tenants by risk" style */
function ovFollowHTML(scope){
  return ''; /* Needs follow-up list removed from the Overview */
  const list=[]; scope.forEach(l=>l.tenants.forEach(t=>{ if(t.status==='overdue'||t.status==='partial') list.push({...t,landlord:l.name,plotNm:plotName(l,t)}); }));
  list.sort((a,b)=>(b.rent-b.paid)-(a.rent-a.paid));
  return `<div class="panel">
    <div class="panel-head">Needs follow-up ${list.length?`<span class="rk-count">${list.length}</span>`:''}</div>
    ${list.length ? list.slice(0,8).map(t=>{ const k=t.status==='overdue'?'high':'med';
      return `<div class="rk-row" onclick="showTenantHistory('${t.acct}')">
        <span class="rk-av ${k}">${initials(t.name)}</span>
        <div class="rk-info"><div class="rk-name">${t.name}</div><div class="rk-meta">${scope.length>1?t.landlord+' · ':''}${t.plotNm?t.plotNm+' · ':''}Unit ${t.unit}${t.due?' · due '+dueLabel(t.due).replace(' of month',''):''}</div></div>
        <div class="ov-owe"><b class="${k}">${money(t.rent-t.paid)}</b><span>${t.status}</span></div>
        <span class="rk-go">›</span>
      </div>`; }).join('') + (list.length>8?`<div class="empty-note">+ ${list.length-8} more in Collections</div>`:'')
    : '<div class="empty-note">All caught up. Nothing outstanding right now.</div>'}
  </div>`;
}

function renderAgentOverview(){
  setActiveNav(event ? event.currentTarget : document.querySelectorAll('.nav-item')[0]);
  overviewLandlordId = null; /* Overview shows the overall total only */
  document.getElementById('main').innerHTML = `
    <div class="page-fade">
    <div class="topline"><div><h1>Overview</h1><div class="ov-sub" id="ovSub"></div></div></div>
    <div id="ovArea"></div>
    </div>`;
  drawOverview();
}
function selectOverviewLandlord(id){ overviewLandlordId = null; drawOverview(); }
function drawOverview(){
  const scope = DATA.landlords;
  const S = ovStats(scope);
  const plots = scope.reduce((a,l)=>a+l.plots.length,0);
  document.getElementById('ovSub').textContent = `${scope.length} landlords · ${plots} plots · ${S.houses} houses · ${S.tenants.length} tenants`;
  const area = document.getElementById('ovArea');
  area.innerHTML = ovHeroHTML(S, 'all landlords', false)
    + ovCardsHTML(S, false, scope)
    + ovTrendPanelHTML(S.tenants)
    + ovFollowHTML(scope);
  runCountUps(area);
  riskAnimate(area);
  ovTpAnimate(area);
}

function renderAgentEarnings(){
  setActiveNav(event ? event.currentTarget : null);
  const totalCollected = DATA.landlords.reduce((s,l)=>s+l.tenants.reduce((a,t)=>a+t.paid,0),0);
  const totalEarnings = DATA.landlords.reduce((s,l)=>s+Math.round(l.tenants.reduce((a,t)=>a+t.paid,0)*l.commissionRate),0);
  const potential = DATA.landlords.reduce((s,l)=>s+Math.round(l.tenants.reduce((a,t)=>a+t.rent,0)*l.commissionRate),0);
  const earnPct = potential ? Math.min(100,Math.round(totalEarnings/potential*100)) : 0;
  const EARN_COLORS=['#7FE0CF','#FFE08A','#FF8FB1','#FFFFFF','#B8F060'];
  const shares = DATA.landlords.map((l,i)=>({l, color:EARN_COLORS[i%EARN_COLORS.length], earned:Math.round(l.tenants.reduce((a,t)=>a+t.paid,0)*l.commissionRate)}));
  const avgRate = DATA.landlords.length ? (DATA.landlords.reduce((s,l)=>s+l.commissionRate,0)/DATA.landlords.length*100) : 0;
  const main = document.getElementById('main');
  main.innerHTML = `
    <div class="page-fade">
    <div class="topline"><h1>Earnings</h1></div>
    <div class="agent-hero">
      <div class="earn-hero">
        <div>
          <div class="earn-label">Your commission this month, across all landlords</div>
          <div class="earn-value count-up" data-target="${totalEarnings}">${money(0)}</div>
          ${potential ? `<div class="earn-sub"><b>${earnPct}%</b> of the ${money(potential)} you'd earn if every rent were paid in full</div>
          <div class="earn-prog"><i style="width:${earnPct}%"></i></div>` : ''}
        </div>
        <div class="earn-tiles">
          <div class="earn-tile"><div class="n">${avgRate.toFixed(1).replace('.0','')}%</div><div class="l">Avg. commission</div></div>
        </div>
        ${totalEarnings ? `<div class="earn-split">
          <div class="earn-split-h">Where it comes from<span>Share of your earnings</span></div>
          <div class="split-bar">${shares.filter(x=>x.earned>0).map(x=>`<div class="split-seg" style="width:${x.earned/totalEarnings*100}%;background:${x.color}" title="${x.l.name}"></div>`).join('')}</div>
          <div class="earn-legend">${shares.filter(x=>x.earned>0).map(x=>`<div class="earn-legend-item"><span class="dot" style="background:${x.color}"></span>${x.l.name}<b>${money(x.earned)}</b><em>${Math.round(x.earned/totalEarnings*100)}%</em></div>`).join('')}</div>
        </div>` : ''}
      </div>
    </div>
    </div>
  `;
  runCountUps(main);
}

