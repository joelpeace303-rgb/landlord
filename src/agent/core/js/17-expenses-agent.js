/* ---------- Expenses (agent) ---------- */
function renderAgentExpenses(){
  setActiveNav(event ? event.currentTarget : null);
  if(!expensesLandlordId) expensesLandlordId = DATA.landlords[0].id;
  const main = document.getElementById('main');
  main.innerHTML = `
    <div class="page-fade">
    <div class="topline"><h1>Expenses</h1></div>
    <div class="exp-mode" id="expModeTabs">
      <button data-m="total" onclick="setExpensesMode('total')">Total</button>
      <button data-m="landlord" onclick="setExpensesMode('landlord')">Per landlord</button>
    </div>
    <div class="toolbar" id="expLandlordChips"></div>
    <div id="expensesArea"></div>
    </div>
  `;
  document.getElementById('expLandlordChips').innerHTML = expPickHTML();
  syncExpPick();
  syncExpensesMode();
  drawExpenses();
}
function syncExpensesMode(){
  document.querySelectorAll('#expModeTabs button').forEach(b=>b.classList.toggle('on', b.dataset.m===expensesMode));
  const chips = document.getElementById('expLandlordChips');
  if(chips) chips.style.display = expensesMode==='landlord' ? '' : 'none';
}
function setExpensesMode(m){
  expensesMode = m;
  syncExpensesMode();
  drawExpenses();
}
/* landlord picker for the Per landlord view: a custom drop-down (menu on desktop, bottom sheet on phones) */
const EXP_DD_COLORS=['#5ED3A8','#FFB4A2','#b57bff','#ff7ab6','#F0B45A','#FFD27A','#FF7A6B','#C9E58F'];
let expDDEl=null;
function expPickHTML(){
  return `<button type="button" class="exp-pick" id="expPickBtn" aria-haspopup="listbox" aria-expanded="false" onclick="expDDToggle()">
    <span class="exp-pick-av" id="expPickAv"></span>
    <span class="exp-pick-tx"><small>Landlord</small><b id="expPickName"></b></span>
    <span class="exp-pick-amt" id="expPickAmt"></span>
    <svg class="exp-pick-chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>
  </button>`;
}
function syncExpPick(){
  const cur=DATA.landlords.find(x=>x.id===expensesLandlordId); if(!cur||!document.getElementById('expPickBtn')) return;
  const set=(id,v)=>{ const e=document.getElementById(id); if(e) e.textContent=v; };
  set('expPickAv',initials(cur.name)); set('expPickName',cur.name); set('expPickAmt',money(cur.expenses.reduce((a,e)=>a+e.amount,0)));
}
function expDDClose(){
  if(!expDDEl) return;
  const {back,menu}=expDDEl; expDDEl=null;
  back.classList.remove('on'); menu.classList.remove('on');
  const btn=document.getElementById('expPickBtn'); if(btn){ btn.setAttribute('aria-expanded','false'); }
  document.removeEventListener('keydown',expDDKey,true);
  setTimeout(()=>{ back.remove(); menu.remove(); },320);
}
function expDDToggle(){ if(expDDEl) expDDClose(); else expDDOpen(); }
function expDDOpen(){
  const btn=document.getElementById('expPickBtn'); if(!btn) return;
  const back=document.createElement('div'); back.className='exp-dd-back'; back.addEventListener('click',expDDClose);
  const menu=document.createElement('div'); menu.className='exp-dd-menu'; menu.setAttribute('role','dialog'); menu.setAttribute('aria-label','Choose a landlord');
  menu.innerHTML=`<div class="exp-dd-grab"></div>
    <div class="exp-dd-head"><b>Choose a landlord</b><button type="button" aria-label="Close" onclick="expDDClose()">✕</button></div>
    ${DATA.landlords.length>6?`<div class="exp-dd-search"><input id="expDDQ" type="search" placeholder="Search landlords" autocomplete="off" oninput="expDDRender()"></div>`:''}
    <div class="exp-dd-list" id="expDDList" role="listbox"></div>`;
  document.body.append(back,menu); expDDEl={back,menu};
  if(innerWidth>600){
    const r=btn.getBoundingClientRect();
    menu.style.left=r.left+'px'; menu.style.top=(r.bottom+8)+'px'; menu.style.width=Math.min(Math.max(r.width,320),460)+'px';
    menu.style.maxHeight=Math.max(220,Math.min(440,innerHeight-r.bottom-24))+'px';
  }
  expDDRender();
  btn.setAttribute('aria-expanded','true');
  requestAnimationFrame(()=>{ back.classList.add('on'); menu.classList.add('on'); });
  document.addEventListener('keydown',expDDKey,true);
  const on=menu.querySelector('.exp-dd-item.on'); if(on&&on.scrollIntoView) on.scrollIntoView({block:'center'});
  if(innerWidth>600){ const q=document.getElementById('expDDQ'); if(q) setTimeout(()=>q.focus(),60); }
}
function expDDRender(){
  const list=document.getElementById('expDDList'); if(!list) return;
  const qEl=document.getElementById('expDDQ'), q=qEl?qEl.value.trim().toLowerCase():'';
  const tot=l=>l.expenses.reduce((a,e)=>a+e.amount,0);
  const all=DATA.landlords.reduce((a,l)=>a+tot(l),0), maxT=Math.max(1,...DATA.landlords.map(tot));
  const rows=DATA.landlords.map((l,i)=>({l,i,t:tot(l)})).filter(x=>!q||x.l.name.toLowerCase().includes(q));
  list.innerHTML=rows.length?rows.map(({l,i,t})=>{
    const c=EXP_DD_COLORS[i%EXP_DD_COLORS.length], n=l.expenses.length, sel=l.id===expensesLandlordId;
    return `<div class="exp-dd-item${sel?' on':''}" role="option" aria-selected="${sel}" tabindex="0" data-id="${l.id}" style="--c:${c}" onclick="expDDPick('${l.id}')">
      <span class="exp-dd-av">${initials(l.name)}</span>
      <span class="exp-dd-mid"><span class="exp-dd-name">${l.name}</span>
        <span class="exp-dd-meta">${n?n+' item'+(n===1?'':'s')+' · '+Math.round(all?t/all*100:0)+'% of total':'No expenses yet'}</span>
        <span class="exp-dd-bar"><i style="width:${t/maxT*100}%"></i></span></span>
      <span class="exp-dd-amt">${money(t)}</span>
      <svg class="exp-dd-check" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>
    </div>`; }).join('') : `<div class="exp-dd-empty">No landlord matches “${SE(q)}”</div>`;
}
function expDDPick(id){ expDDClose(); selectExpensesLandlord(id); }
function expDDKey(e){
  if(!expDDEl) return;
  if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); expDDClose(); const b=document.getElementById('expPickBtn'); if(b) b.focus(); return; }
  const items=[...expDDEl.menu.querySelectorAll('.exp-dd-item')], q=document.getElementById('expDDQ');
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    e.preventDefault(); if(!items.length) return;
    const cur=items.indexOf(document.activeElement);
    const next=e.key==='ArrowDown'?(cur<0?0:Math.min(items.length-1,cur+1)):(cur<=0?(q?-1:0):cur-1);
    if(next<0&&q) q.focus(); else items[next].focus();
  } else if((e.key==='Enter'||e.key===' ')&&document.activeElement&&document.activeElement.classList.contains('exp-dd-item')){
    e.preventDefault(); document.activeElement.click();
  } else if(e.key==='Enter'&&q&&document.activeElement===q&&items[0]){ e.preventDefault(); items[0].click(); }
}
function selectExpensesLandlord(id){
  expensesLandlordId = id;
  syncExpPick();
  drawExpenses();
}
/* from the Total view: tap a landlord to open their own expenses */
function openLandlordExpenses(id){
  expensesLandlordId = id;
  syncExpPick();
  setExpensesMode('landlord');
}
function categoryColor(label){
  const s = label.toLowerCase();
  if(s.includes('paint')) return 'var(--red)';
  if(s.includes('maint')||s.includes('repair')||s.includes('plumb')||s.includes('electric')) return 'var(--amber)';
  if(s.includes('water')||s.includes('secur')) return 'var(--teal)';
  if(s.includes('garbage')||s.includes('trash')) return 'var(--ink-soft)';
  return 'var(--red)';
}
/* colours for the expenses hero: chosen to stay visible on its red-to-amber gradient */
function heroColor(label){
  const s=label.toLowerCase();
  if(s.includes('paint')) return '#FF8FB1';
  if(s.includes('maint')) return '#B8F060';
  if(s.includes('plumb')||s.includes('repair')) return '#FF9F5A';
  if(s.includes('electric')) return '#B58CFF';
  if(s.includes('water')) return '#7FE0CF';
  if(s.includes('secur')) return '#FFFFFF';
  if(s.includes('garbage')||s.includes('trash')) return '#E9E7F2';
  return '#FFE08A';
}
function expensesHeroHTML(l, emptyMsg){
  const total = l.expenses.reduce((a,e)=>a+e.amount,0);
  const segs = l.expenses.map(e=>({...e, color: heroColor(e.label), pct: total ? (e.amount/total*100) : 0}));
  return `<div class="panel exp-hero">
      <div class="net-hero-label">Total expenses this month — ${l.name}</div>
      <div class="net-hero-value count-up" data-target="${total}">${money(0)}</div>
      <div class="net-hero-sub">${l.expenses.length} item${l.expenses.length===1?'':'s'} logged</div>
      ${segs.length ? `
      <div class="split-bar">
        ${segs.map(s=>`<div class="split-seg" style="width:${s.pct}%;background:${s.color}"></div>`).join('')}
      </div>
      <div class="exp-legend">${segs.map(s=>`<div class="exp-legend-item"><span class="dot" style="background:${s.color}"></span>${s.label}<span class="amt">${money(s.amount)}</span></div>`).join('')}</div>`
        : `<div class="empty-note" style="padding:0;color:rgba(255,255,255,.8)">${emptyMsg}</div>`}
    </div>`;
}
function drawExpensesTotal(){
  const spare=['#5ED3A8','#FFB4A2','#b57bff','#ff7ab6','#F0B45A','#FFD27A','#FF7A6B','#C9E58F'];
  const all = DATA.landlords.flatMap(l=>l.expenses);
  const total = all.reduce((a,e)=>a+e.amount,0);
  /* same-name expenses are added together, in the same colours as the per landlord view */
  const by = {};
  all.forEach(e=>{ const k=e.label.trim().toLowerCase(); const g=by[k]||(by[k]={label:e.label.trim(),amount:0,n:0}); g.amount+=e.amount; g.n++; if(e.date&&(!g.date||new Date(e.date)>new Date(g.date))) g.date=e.date; });
  const used = new Set();
  const cats = Object.values(by).sort((a,b)=>b.amount-a.amount).map(g=>{
    let c = heroColor(g.label); if(used.has(c)) c = spare.find(x=>!used.has(x)) || c; used.add(c);
    return {...g, color:c, pct: total ? g.amount/total*100 : 0};
  });
  const perLl = DATA.landlords.map(l=>({l, t:l.expenses.reduce((a,e)=>a+e.amount,0)})).sort((a,b)=>b.t-a.t);
  const withExp = perLl.filter(x=>x.t>0).length;
  const maxT = perLl.length ? Math.max(1, perLl[0].t) : 1;
  document.getElementById('expensesArea').innerHTML = `
    <div class="panel exp-hero">
//#if app
      <div class="net-hero-label">Total expenses — all landlords</div>
//#else
      <div class="net-hero-label">Total expenses this month — all landlords</div>
//#endif
      <div class="net-hero-value count-up" data-target="${total}">${money(0)}</div>
      <div class="net-hero-sub">${all.length} item${all.length===1?'':'s'} across ${withExp} landlord${withExp===1?'':'s'}</div>
      ${cats.length ? `
      <div class="split-bar">${cats.map(c=>`<div class="split-seg" style="width:${c.pct}%;background:${c.color}"></div>`).join('')}</div>
      <div class="exp-legend">${cats.map(c=>`<div class="exp-legend-item"><span class="dot" style="background:${c.color}"></span>${c.label}<span class="amt">${money(c.amount)}</span></div>`).join('')}</div>`
        : `<div class="empty-note" style="padding:0;color:rgba(255,255,255,.8)">No expenses logged yet.</div>`}
    </div>
    <div class="panel exl-panel">
      <div class="panel-head exl-head"><span>By landlord</span><small>Ranked by spending · tap a card to see and edit</small></div>
      <div class="exl-grid">${perLl.map((x,i)=>{ const c=spare[i%spare.length]; const pct = total ? Math.round(x.t/total*100) : 0;
        const top = x.l.expenses.slice().sort((p,q)=>q.amount-p.amount)[0], n=x.l.expenses.length;
        return `<div class="exl-card" style="--c:${c};--p:${pct};animation-delay:${i*50}ms" role="button" tabindex="0" onclick="openLandlordExpenses('${x.l.id}')" onkeydown="if(event.key==='Enter')openLandlordExpenses('${x.l.id}')" title="Open ${x.l.name}'s expenses">
          <span class="exl-rank">${i+1}</span>
          <div class="exl-ring"><span>${initials(x.l.name)}</span></div>
          <div class="exl-body">
            <div class="exl-name">${x.l.name}</div>
            <div class="exl-amt">${x.t ? money(x.t) : money(0)}</div>
            <div class="exl-meta">${n ? n+' item'+(n===1?'':'s')+(top?' · mostly '+top.label.toLowerCase():'') : 'No expenses yet'}</div>
          </div>
          <div class="exl-share"><b>${pct}%</b><small>of total</small></div>
          <div class="exl-bar"><i style="width:${x.t/maxT*100}%"></i></div>
        </div>`; }).join('')}</div>
    </div>
    <div class="panel">
      <div class="panel-head">By category</div>
      ${cats.length ? catCardsHTML(cats) : `<div class="empty-note">Nothing logged yet.</div>`}
    </div>
  `;
  runCountUps(document.getElementById('expensesArea'));
}
function drawExpenses(){
  syncExpPick();
  if(expensesMode==='total') return drawExpensesTotal();
  const l = DATA.landlords.find(x=>x.id===expensesLandlordId);
  const total = l.expenses.reduce((a,e)=>a+e.amount,0);
  const segs = l.expenses.map(e=>({...e, color: heroColor(e.label), pct: total ? (e.amount/total*100) : 0}));
  let acc = 0;
  const donutBg = total
    ? `conic-gradient(${segs.map(s=>{ const start=acc; acc+=s.pct; return `${s.color} ${start}% ${acc}%`; }).join(', ')})`
    : `var(--panel-2)`;
  const quickCats = ['Water','Garbage collection','Maintenance','Painting','Plumbing repair','Security'];
  document.getElementById('expensesArea').innerHTML = `
    ${expensesHeroHTML(l,'Nothing logged yet — add one below.')}
    <div class="panel">
      <div class="panel-head">Itemized</div>
      <div id="expList">
      ${segs.map((s,i)=>`<div class="exp-item" style="animation-delay:${i*45}ms">
          <div class="exp-dot" style="background:${s.color}"></div>
          <div class="exp-info"><div class="lbl">${s.label}</div></div>
          <div class="exp-amt">− ${money(s.amount)}</div>
          <div class="exp-remove" onclick="removeExpense('${l.id}','${s.id}')" title="Remove">✕</div>
        </div>`).join('')}
      </div>
    </div>
    <div class="panel">
      <div class="panel-head">Add an expense</div>
      <div class="exp-quick">
        ${quickCats.map(c=>`<div class="exp-quick-chip" onclick="quickFillExpense('${c}')"><span class="qdot" style="background:${categoryColor(c)}"></span>${c}</div>`).join('')}
      </div>
      <div class="exp-compose">
        <div class="exp-compose-field grow">
          <label>Description</label>
          <input id="expLabel" placeholder="e.g. Painting, plumbing repair">
        </div>
        <div class="exp-compose-field amt">
          <label>Amount</label>
          <div class="exp-amount-wrap"><span class="cur">KSh</span><input id="expAmount" type="number" min="0" placeholder="0"></div>
        </div>
        <button class="exp-add-btn" onclick="addExpense('${l.id}')" title="Add expense">+</button>
      </div>
    </div>
  `;
  runCountUps(document.getElementById('expensesArea'));
}
function updateExpenseRate(id, field, value){
  const l = DATA.landlords.find(x=>x.id===id);
  const v = parseFloat(value);
  l[field] = isNaN(v) || v<0 ? 0 : v/100;
  drawExpenses();
}
function quickFillExpense(label){
  document.getElementById('expLabel').value = label;
  document.getElementById('expAmount').focus();
}
function addExpense(landlordId){
  const label = document.getElementById('expLabel').value.trim();
  const amount = parseFloat(document.getElementById('expAmount').value);
  if(!label || isNaN(amount) || amount<=0) return;
  const l = DATA.landlords.find(x=>x.id===landlordId);
  l.expenses.push({id:'e'+Date.now(), label, amount, date:new Date().toISOString()});
  drawExpenses();
}
function removeExpense(landlordId, expId){
  const l = DATA.landlords.find(x=>x.id===landlordId);
  l.expenses = l.expenses.filter(e=>e.id!==expId);
  drawExpenses();
}

