/* ---------- Expenses (landlord) ---------- */
/* same-name expenses are added together (two "Water" entries become one Water line), same colours as the agent's Total view */
function renderLandlordExpenses(id){
  setActiveNav(event ? event.currentTarget : null);
  const l = DATA.landlords.find(x=>x.id===id);
  if(!l){ var m=document.getElementById('main'); if(m) m.innerHTML='<div class="panel empty-note">No expenses yet. Add a landlord to get started.</div>'; return; }
  const spare=['#5ED3A8','#FFB4A2','#b57bff','#ff7ab6','#F0B45A','#FFD27A','#FF7A6B','#C9E58F'];
  const total = l.expenses.reduce((a,e)=>a+e.amount,0);
  const by = {};
  l.expenses.forEach(e=>{ const k=e.label.trim().toLowerCase(); const g=by[k]||(by[k]={label:e.label.trim(),amount:0,n:0}); g.amount+=e.amount; g.n++; if(e.date&&(!g.date||new Date(e.date)>new Date(g.date))) g.date=e.date; g.ph=(g.n===1&&e.photo)?{l:l.id,e:e.id}:null; });
  const used = new Set();
  const cats = Object.values(by).sort((a,b)=>b.amount-a.amount).map(g=>{
    let c = heroColor(g.label); if(used.has(c)) c = spare.find(x=>!used.has(x)) || c; used.add(c);
    return {...g, color:c, pct: total ? g.amount/total*100 : 0};
  });
  const collected = l.tenants.reduce((a,t)=>a+t.paid,0);
  const main = document.getElementById('main');
  main.innerHTML = `
    <div class="page-fade">
    <div class="topline"><h1>Expenses</h1></div>
    <div class="panel exp-hero">
      <div class="net-hero-label">Total expenses this month — ${l.name}</div>
      <div class="net-hero-value count-up" data-target="${total}">${money(0)}</div>
      <div class="net-hero-sub">${l.expenses.length} item${l.expenses.length===1?'':'s'} across ${cats.length} categor${cats.length===1?'y':'ies'}${collected ? ` · ${Math.round(total/collected*100)}% of ${money(collected)} collected` : ''}</div>
      ${cats.length ? `
      <div class="split-bar">${cats.map(c=>`<div class="split-seg" style="width:${c.pct}%;background:${c.color}"></div>`).join('')}</div>
      <div class="exp-legend">${cats.map(c=>`<div class="exp-legend-item"><span class="dot" style="background:${c.color}"></span>${c.label}<span class="amt">${money(c.amount)}</span></div>`).join('')}</div>`
        : `<div class="empty-note" style="padding:0;color:rgba(255,255,255,.8)">No expenses logged yet.</div>`}
    </div>
    ${(()=>{ const ac=Math.round(collected*l.commissionRate), cc=Math.round(collected*l.caretakerRate), pay=collected-ac-cc-total, base=Math.max(collected,1);
      const rate=r=>(r*100).toFixed((r*1000)%10?1:0)+'%', P=v=>Math.max(0,v)/base*100, pc=v=>Math.round(P(v));
      const ic={a:'<path d="M4 8h16v11H4zM9 8V5.5h6V8M4 13h16"/>',c:'<path d="M4 11l8-6 8 6v9H4zM10 20v-5h4v5"/>',e:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',p:'<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18"/><circle cx="16.5" cy="14.5" r="1.2"/>'};
      const items=[
                {n:'Caretaker',s:rate(l.caretakerRate)+' of rent collected',v:cc,c:'#C7A2FF',i:ic.c},
        {n:'Other expenses',s:l.expenses.length+' item'+(l.expenses.length===1?'':'s')+' logged',v:total,c:'#FF8F7A',i:ic.e},
        {n:'Your payout',s:'What is left for you',v:pay,c:'#5ED3A8',i:ic.p,pay:1}];
      let st=0; const GAP=1.4;
      const segs=items.map((x,i)=>{ const share=P(x.v), len=Math.max(share-GAP,0.01), o=st; st+=share; return `<circle class="rg-seg" data-i="${i}" cx="110" cy="110" r="84" pathLength="100" style="--c:${x.c};--len:${len};stroke-dasharray:${len} ${100-len};stroke-dashoffset:${-(o+GAP/2)};animation-delay:${i*120}ms" onmouseenter="rgSel(this,${i})" onmouseleave="rgOff(this)" ontouchstart="rgSel(this,${i})"/>`; }).join('');
      return `<div class="panel rg" data-n="Your payout" data-v="${money(pay)}" data-p="${pc(pay)}% of ${money(collected)}"><div class="panel-head">Where your rent goes</div><div class="rg-body">
        <div class="rg-donut2"><svg viewBox="0 0 220 220" aria-hidden="true"><circle cx="110" cy="110" r="84" fill="none" stroke="var(--line)" stroke-width="20" opacity=".35"/>${segs}</svg>
          <div class="rg-in"><small>Your payout</small><b>${money(pay)}</b><span>${pc(pay)}% of ${money(collected)}</span></div></div>
        <div class="rg-list">${items.map((x,i)=>`<div class="rg-card${x.pay?' pay':''}" data-i="${i}" style="--c:${x.c};animation-delay:${i*60}ms" onmouseenter="rgSel(this,${i})" onmouseleave="rgOff(this)">
          <span class="rg-ic"><svg viewBox="0 0 24 24">${x.i}</svg></span>
          <div class="rg-tx"><b>${x.n}</b><small>${x.s}</small></div>
          <div class="rg-am"><b>${x.pay?'':'− '}${money(x.v)}</b><small>${pc(x.v)}% of rent</small></div>
          <div class="rg-bar"><i style="width:${Math.min(100,P(x.v))}%"></i></div></div>`).join('')}</div>
      </div></div>`; })()}
    <div class="panel">
      <div class="panel-head">By category</div>
      ${cats.length ? catCardsHTML(cats) : `<div class="empty-note">Nothing logged yet.</div>`}
      ${cats.length ? `<div class="exp-total-note">These are deducted from your payout. See the full calculation in Payout breakdown.</div>` : ''}
    </div>
    </div>
  `;
  runCountUps(main);
}

