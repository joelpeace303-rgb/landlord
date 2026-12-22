(function(){
  if(window.rfs) return;
  const $=s=>document.querySelector(s), esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const PAL=['#5ED3A8','#6f9bff','#b57bff','#ff7ab6','#F0B45A','#A9B8F5','#FF7A6B','#7FD6C2'];
  const raf2=f=>requestAnimationFrame(()=>requestAnimationFrame(f));
  let grp=null;
  function build(){
    if($('#rfs')) return;
    document.head.insertAdjacentHTML('beforeend','');
    const d=document.createElement('section'); d.id='rfs'; d.setAttribute('aria-label','Chart');
//#if app
    d.innerHTML='<div class="rfs-in"><div class="rfs-top"><div><small>RentFlow Assistant</small><h2 id="rfs-t"></h2></div><button id="rfs-x" type="button">Close ✕</button></div><div id="rfs-a"></div><div id="rfs-c"></div><div id="rfs-act"></div><div id="rfs-ask"><input id="rfs-q" type="text" placeholder="Ask another question" autocomplete="off"><button id="rfs-go" type="button" aria-label="Ask">&#10140;</button></div></div>';
//#else
    d.innerHTML='<div class="rfs-in"><div class="rfs-top"><div><h2 id="rfs-t"></h2></div><button id="rfs-x" type="button">Close ✕</button></div><div id="rfs-a"></div><div id="rfs-c"></div><div id="rfs-act"></div><div id="rfs-ask"><input id="rfs-q" type="text" placeholder="Ask another question" autocomplete="off"><button id="rfs-go" type="button" aria-label="Ask">&#10140;</button></div></div>';
//#endif
    document.body.appendChild(d);
    $('#rfs-x').onclick=close;
    const ask=()=>{ const i=$('#rfs-q'),t=i.value.trim(); if(!t||!window.__ai) return; i.value=''; window.__ai.send(t); };
    $('#rfs-go').onclick=ask; $('#rfs-q').onkeydown=e=>{ if(e.key==='Enter') ask(); };
    // on small screens the round assistant button leaves the chart and opens the chat
    document.addEventListener('click',e=>{ if(e.target.closest&&e.target.closest('#ai-fab')&&d.classList.contains('on')&&innerWidth<900) close(); },true);
    document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&d.classList.contains('on')) close(); });
    // sign-out or switching accounts should never leave a chart behind
    const so=window.signOut; if(so) window.signOut=function(){ close(); return so.apply(this,arguments); };
  }
  function open(){ build(); $('#rfs').classList.add('on'); document.body.classList.add('rfs-on'); }
  function close(){ const d=$('#rfs'); if(d) d.classList.remove('on'); document.body.classList.remove('rfs-on'); }
  function reset(title,text){ build(); grp=null; $('#rfs-c').innerHTML=''; $('#rfs-act').innerHTML=''; $('#rfs-a').textContent=text||''; $('#rfs-t').textContent=title||'Your data'; close(); }
  function put(el){ open(); $('#rfs-c').appendChild(el); return el; }
  const div=(c,h)=>{ const e=document.createElement('div'); e.className=c; if(h!=null) e.innerHTML=h; return e; };
  function say(t){ build(); $('#rfs-a').textContent=t; }
  function head(t){ grp=null; put(div('rfs-h',esc(t))); }
  function note(t){ grp=null; put(div('rfs-n',esc(t))); }
  function row(l,p,text,color){
    if(!grp||!grp.isConnected) grp=put(div('rfs-rows'));
    const r=div('rfs-r',`<span class="l" title="${esc(l)}">${esc(l)}</span><span class="t"><i style="--c:${color||'var(--teal)'}"></i></span><span class="v">${esc(text)}</span>`);
    grp.appendChild(r); raf2(()=>{ r.classList.add('in'); r.querySelector('i').style.width=Math.max(3,Math.min(100,+p||0))+'%'; });
  }
  function count(node,to,suf){ const t0=performance.now(); (function f(t){ const k=Math.min(1,(t-t0)/1100); node.textContent=Math.round(to*(1-Math.pow(1-k,3)))+suf; if(k<1) requestAnimationFrame(f); })(t0); }
  function gauge(v,color,label,suf){
    grp=null; const el=div('rfs-g',`<svg viewBox="0 0 140 86"><path d="M10 74A60 60 0 0 1 130 74" fill="none" stroke="var(--line)" stroke-width="11" stroke-linecap="round"/><path class="gp" d="M10 74A60 60 0 0 1 130 74" fill="none" stroke="${color}" stroke-width="11" stroke-linecap="round" stroke-dasharray="188.5" stroke-dashoffset="188.5" style="transition:stroke-dashoffset 1.2s cubic-bezier(.22,1,.36,1)"/><text x="70" y="62" text-anchor="middle" font-size="26" font-weight="700" fill="currentColor">0</text><text x="70" y="80" text-anchor="middle" font-size="8" fill="var(--ink-faint)">${esc(label)}</text></svg>`);
    put(el); raf2(()=>{ el.querySelector('.gp').style.strokeDashoffset=188.5*(1-Math.min(100,v)/100); count(el.querySelector('text'),v,suf||''); });
  }
  function months(rows){
    grp=null; const el=div('rfs-m',`<div class="rfs-h">${window.__rfsYear?window.__rfsYear+' · month by month':'Last '+rows.length+' months'} · % of rent paid</div><div class="rfs-cols">${rows.map(r=>`<div><b>${Math.round(r.p)}%</b><i style="--c:${r.c||'var(--teal)'}"></i></div>`).join('')}</div><div class="rfs-cl">${rows.map(r=>`<span>${esc(r.l)}</span>`).join('')}</div>`);
    put(el); el.querySelectorAll('.rfs-cols i').forEach((b,i)=>setTimeout(()=>{ b.style.height=Math.max(3,rows[i].p)+'%'; },120+i*90));
  }
  /* rows with a Bars / Columns / Donut switch (used for typed questions) */
  const short=v=>innerWidth>=700?v:String(v).replace(/KSh\s?([\d,]+)/g,(m,n)=>{n=+n.replace(/,/g,'');return 'KSh '+(n>=1e6?(n/1e6).toFixed(1)+'M':n>=1e3?(n/1e3).toFixed(n>=1e5?0:1).replace(/\.0$/,'')+'K':n);});
  function rowsBlock(rows,modes,fit){
    grp=null; const prep=a=>a.map((r,i)=>({...r,c:r.c||PAL[i%PAL.length]})); rows=prep(rows);
    const hasModes=!!(modes&&modes.length>1); let view=innerWidth<700?'bars':'cols', drill=null, mi=0;
    const w=div('rfs-blk','<div class="rfs-tgs">'+(hasModes?'<div class="rfs-tg rfs-md">'+modes.map((m,i)=>`<button data-m="${i}" class="${i?'':'on'}">${esc(m.k)}</button>`).join('')+'</div>':'')+'<div class="rfs-tg rfs-vw"><button data-k="cols" class="on">Columns</button><button data-k="bars">Bars</button><button data-k="donut">Donut</button></div></div><div class="rfs-bk"></div><div class="rfs-body"></div>'), body=w.querySelector('.rfs-body'), bk=w.querySelector('.rfs-bk');
    function draw(k){
      view=k; const R=drill?drill.sub.rows:rows;
      /* when a landlord is opened, show their categories and a way back */
      const canDrill=!drill&&R.some(r=>r.sub);
      bk.style.display=(drill||canDrill)?'flex':'none';
      bk.innerHTML=drill?`<button type="button">← ${esc(modes&&modes[mi]?modes[mi].k:'Back')}</button><span><b>${esc(drill.l)}</b> · ${esc(drill.v)}</span>`:(canDrill?'<span>Each column is split by expense type. Tap a landlord to see only theirs.</span>':'');
      if(drill) bk.querySelector('button').onclick=()=>{ drill=null; if(modes&&modes[mi]&&modes[mi].text) say(modes[mi].text); draw(view); };
      body.classList.toggle('rfs-click',canDrill);
      const mx=fit?Math.max(1,...R.map(r=>r.p)):100, sc=p=>fit?p/mx*100:p;
      /* rows with category parts are drawn stacked, e.g. each landlord's column split into Water, Garbage, ... */
      const stacked=!drill&&k!=='donut'&&R.some(r=>r.parts);
      const segs=(r,lbl)=>{ const tt=r.parts.reduce((a,x)=>a+x.amt,0)||1; return r.parts.map(pt=>`<span style="--c:${pt.c};--f:${pt.amt}" title="${esc(pt.l)} · ${esc(pt.v)}">${lbl&&innerWidth>=700&&pt.amt/tt>=.2?esc(pt.l):''}</span>`).join(''); };
      let key=''; if(stacked){ const m={}; R.forEach(r=>(r.parts||[]).forEach(pt=>{ (m[pt.l]||(m[pt.l]={l:pt.l,c:pt.c,amt:0})).amt+=pt.amt; })); key='<div class="rfs-key">'+Object.values(m).sort((a,b)=>b.amt-a.amt).map(x=>`<span><i style="background:${x.c}"></i>${esc(x.l)}</span>`).join('')+'</div>'; }
      const rowStack=(r,p)=>{ const el=div('rfs-r',`<span class="l" title="${esc(r.l)}">${esc(r.l)}</span><span class="t"><i class="stkh" style="width:0">${segs(r,false)}</i></span><span class="v">${esc(r.v)}</span>`); body.appendChild(el); raf2(()=>{ el.classList.add('in'); el.querySelector('i').style.width=Math.max(3,Math.min(100,+p||0))+'%'; }); };
      w.querySelectorAll('.rfs-vw button').forEach(b=>b.classList.toggle('on',b.dataset.k===k));
      if(k==='bars'){ body.innerHTML=key; grp=body; R.forEach((r,i)=>setTimeout(()=>{ if(stacked&&r.parts) rowStack(r,sc(r.p)); else row(r.l,sc(r.p),r.v,r.c); },i*120)); }
      else if(k==='cols'){
        body.innerHTML=key+`<div class="rfs-cols">${R.map(r=>`<div><b>${esc(short(r.v))}</b>${stacked&&r.parts?`<i class="stk">${segs(r,true)}</i>`:`<i style="--c:${r.c}"></i>`}</div>`).join('')}</div><div class="rfs-cl">${R.map(r=>`<span title="${esc(r.l)}">${esc(r.l)}</span>`).join('')}</div>`;
        body.querySelectorAll('.rfs-cols>div>i').forEach((b,i)=>setTimeout(()=>{ b.style.height=Math.max(3,sc(R[i].p))+'%'; },80+i*90));
      } else {
        const tot=R.reduce((a,r)=>a+Math.max(0,r.p),0)||1, C=2*Math.PI*70; let off=0;
        const seg=R.map(r=>{ const len=Math.max(0,r.p)/tot*C, o=off; off+=len; return `<circle cx="100" cy="100" r="70" fill="none" stroke="${r.c}" stroke-width="34" stroke-dasharray="0 ${C}" data-d="${len} ${C-len}" stroke-dashoffset="${-o}"/>`; }).join('');
        body.innerHTML=`<div class="rfs-dn"><svg viewBox="0 0 200 200">${seg}</svg><div class="rfs-lg">${R.map(r=>`<div><i style="background:${r.c}"></i>${esc(r.l)}<span>${esc(r.v)}</span></div>`).join('')}</div></div>`;
        raf2(()=>body.querySelectorAll('circle').forEach(c=>c.setAttribute('stroke-dasharray',c.dataset.d)));
      }
    }
    /* tap a column, bar, label or legend entry that has a breakdown behind it */
    body.addEventListener('click',e=>{
      if(drill) return; const t=e.target; let i=-1, el;
      if(el=t.closest('.rfs-r')) i=[...body.querySelectorAll('.rfs-r')].indexOf(el);
      else if(el=t.closest('.rfs-cols>div')) i=[...el.parentNode.children].indexOf(el);
      else if(el=t.closest('.rfs-cl span')) i=[...el.parentNode.children].indexOf(el);
      else if(el=t.closest('.rfs-lg>div')) i=[...el.parentNode.children].indexOf(el);
      const x=rows[i]; if(x&&x.sub){ drill=x; if(x.sub.text) say(x.sub.text); draw(view); }
    });
    w.querySelectorAll('.rfs-vw button').forEach(b=>b.onclick=()=>draw(b.dataset.k));
    if(hasModes) w.querySelectorAll('.rfs-md button').forEach(b=>b.onclick=()=>{
      const m=modes[+b.dataset.m]; mi=+b.dataset.m; drill=null; w.querySelectorAll('.rfs-md button').forEach(x=>x.classList.toggle('on',x===b));
      rows=prep(m.rows); if(m.text) say(m.text); draw(view);
    });
    put(w); draw(view);
  }
  function profiles(list){
    grp=null; let sel=0;
    const kvf=(p,k)=>{ const x=p.tenant.find(a=>a[0]===k); return x?x[1]:'-'; };
    const root=div('rfp','<div class="rfp-list" role="tablist"></div><div class="rfp-det"></div>'); put(root);
    const L=root.querySelector('.rfp-list'), D=root.querySelector('.rfp-det');
    const drawList=()=>{ L.innerHTML=list.map((p,i)=>`<button type="button" role="tab" class="rfp-it${i===sel?' on':''}" data-i="${i}" style="--c:${p.color};--p:${p.score}"><span class="rfp-ring"><b>${p.score}</b></span><span class="rfp-in"><b>${esc(p.name)}</b><small>Unit ${esc(kvf(p,'Unit'))} · ${esc(p.sub.split(' · ').pop())}</small></span><em>${esc(p.level)}</em></button>`).join(''); };
    const drawDet=()=>{ const p=list[sel], kv=a=>a.map(x=>`<div><span>${esc(x[0])}</span><b>${esc(x[1])}</b></div>`).join('');
      const fac=p.factors.map(f=>`<div class="rfs-r in"><span class="l">${esc(f.l)}<small>${esc(f.d)}</small></span><span class="t"><i style="--c:${p.color};width:0" data-w="${Math.max(3,Math.min(100,f.p))}"></i></span><span class="v">${esc(f.v)}</span></div>`).join('');
      D.innerHTML=`<div class="rfp-head" style="--c:${p.color};--p:${p.score}"><div class="rfp-big"><b>${p.score}</b><small>${esc(p.level)} risk</small></div><div class="rfp-title"><h3>${esc(p.name)}</h3><small>${esc(p.sub)}</small></div></div>
        <div class="rfp-facts"><div><small>Owes now</small><b>${esc(kvf(p,'Balance due'))}</b></div><div><small>Months behind</small><b>${esc(kvf(p,'Months behind'))}</b></div><div><small>Pays late</small><b>${esc(kvf(p,'Pays late'))}</b></div><div><small>Paid in full</small><b>${esc(kvf(p,'Paid in full (12 mo)'))}</b></div></div>
        <div class="rfp-rec" style="--c:${p.color}"><b>What I would do</b><span>${esc(p.recommend)}</span></div>
        ${fac?`<h4 class="rfs-h">What drives the score</h4>${fac}`:''}
        ${p.months.length?`<h4 class="rfs-h">Last ${p.months.length} months, % of rent paid</h4><div class="rfs-cols">${p.months.map(m=>`<div><b>${Math.round(m.p)}%</b><i style="--c:${m.c}"></i></div>`).join('')}</div><div class="rfs-cl">${p.months.map(m=>`<span>${esc(m.l)}</span>`).join('')}</div>`:''}
        <details class="rfp-more"><summary>Full tenant and landlord details</summary><div class="rfs-two"><div class="rfs-kv"><h4>Tenant</h4>${kv(p.tenant)}</div><div class="rfs-kv"><h4>Landlord</h4>${kv(p.landlord)}</div></div></details>
        <div class="rfs-pa"></div>`;
      (p.actions||[]).forEach(a=>{ const b=document.createElement('button'); b.textContent=a.label; b.onclick=()=>{ close(); try{a.fn();}catch(e){} }; D.querySelector('.rfs-pa').appendChild(b); });
      setTimeout(()=>{ D.querySelectorAll('[data-w]').forEach(b=>b.style.width=b.dataset.w+'%'); D.querySelectorAll('.rfs-cols i').forEach((b,k)=>setTimeout(()=>{ b.style.height=Math.max(3,p.months[k].p)+'%'; },k*50)); },80); };
    L.onclick=e=>{ const b=e.target.closest('.rfp-it'); if(!b) return; sel=+b.dataset.i; drawList(); drawDet(); };
    drawList(); drawDet();
  }
  /* ---- who owes me: every tenant, interactive ---- */
  function debtors(D){
    grp=null;
    const items=D.items.map((x,i)=>({...x,i})), M=n=>'KSh '+Math.round(n).toLocaleString();
    const COL={overdue:'#FF7A6B',partial:'#F0B45A'}, tot=items.reduce((a,x)=>a+x.owed,0);
    const over=items.filter(x=>x.st==='overdue'), part=items.filter(x=>x.st==='partial');
    let view='tenants', filt='all', sort='owed', q='', sel=items.length?[...items].sort((a,b)=>b.owed-a.owed)[0].i:-1;
    const sum=a=>a.reduce((s,x)=>s+x.owed,0);
    const root=div('rfd',`
      <div class="rfd-kpis">
        <div class="rfd-k"><small>Outstanding</small><b data-to="${tot}" data-m="1">0</b><span>of ${M(D.due)} rent due</span></div>
        <div class="rfd-k"><small>Tenants owing</small><b data-to="${items.length}">0</b><span>of ${D.tenants} tenants</span></div>
        <div class="rfd-k red"><small>Nothing paid</small><b data-to="${over.length}">0</b><span>${M(sum(over))}</span></div>
        <div class="rfd-k amber"><small>Part-paid</small><b data-to="${part.length}">0</b><span>${M(sum(part))} left</span></div>
      </div>
      <div class="rfd-ctl">
        <div class="rfd-tabs" role="tablist"><button data-v="tenants" class="on">Tenants</button><button data-v="landlords">Landlords</button><button data-v="bubbles">Bubbles</button></div>
        <div class="rfd-chips"><button data-f="all" class="on">All ${items.length}</button><button data-f="overdue">Nothing paid ${over.length}</button><button data-f="partial">Part-paid ${part.length}</button></div>
        <select class="rfd-sort" aria-label="Sort"><option value="owed">Biggest balance</option><option value="pct">Least paid</option><option value="name">Name</option><option value="ll">Landlord</option></select>
        <input class="rfd-search" type="search" placeholder="Search tenant or landlord" autocomplete="off">
      </div>
      <div class="rfd-grid"><div class="rfd-chart"></div><aside class="rfd-det"></aside></div>`);
    put(root);
    const chart=root.querySelector('.rfd-chart'), det=root.querySelector('.rfd-det');
    root.querySelectorAll('.rfd-k b').forEach(b=>{ const to=+b.dataset.to, m=b.dataset.m, t0=performance.now(); (function f(t){ const k=Math.min(1,(t-t0)/1000), v=Math.round(to*(1-Math.pow(1-k,3))); b.textContent=m?M(v):v; if(k<1) requestAnimationFrame(f); })(t0); });
    const list=()=>{ let a=items.filter(x=>(filt==='all'||x.st===filt)&&(!q||(x.n+' '+x.ll+' '+x.u+' '+x.pl).toLowerCase().includes(q)));
      const s={owed:(a,b)=>b.owed-a.owed,pct:(a,b)=>a.pp-b.pp||b.owed-a.owed,name:(a,b)=>a.n.localeCompare(b.n),ll:(a,b)=>a.ll.localeCompare(b.ll)||b.owed-a.owed}[sort]; return a.sort(s); };
    const empty='<div class="rfd-empty">No tenants match that filter.</div>';
    function tenantsView(L){
      if(!L.length) return empty; const mx=Math.max(...L.map(x=>x.rent));
      return `<div class="rfd-legend"><span><i style="background:#5ED3A8"></i>Paid</span><span><i style="background:#FF7A6B"></i>Still owed</span><em>Bar length = monthly rent</em></div>`+L.map((x,k)=>`<button type="button" class="rfd-row${x.i===sel?' sel':''}" data-i="${x.i}" style="--d:${Math.min(k,24)*35}ms"><span class="nm">${esc(x.n)}<small>${esc(x.u)} · ${esc(x.ll)}</small></span><span class="trk"><span class="bar" style="--w:${x.rent/mx*100}%"><i class="pd" style="--w:${x.pp}%"></i><i class="ow" style="--c:${COL[x.st]||'#FF7A6B'}"></i></span></span><span class="am">${M(x.owed)}</span></button>`).join('');
    }
    function landlordsView(L){
      if(!L.length) return empty; const g={}; L.forEach(x=>(g[x.ll]=g[x.ll]||[]).push(x));
      const G=Object.entries(g).map(([n,a])=>({n,a,t:sum(a)})).sort((a,b)=>b.t-a.t), mx=G[0].t||1;
      return G.map((x,k)=>`<button type="button" class="rfd-row ll" data-ll="${esc(x.n)}" style="--d:${k*60}ms"><span class="nm">${esc(x.n)}<small>${x.a.length} tenant${x.a.length>1?'s':''} owing</small></span><span class="trk"><span class="bar" style="--w:${x.t/mx*100}%">${[...x.a].sort((a,b)=>b.owed-a.owed).map(t=>`<i class="sg" style="flex:${t.owed};--c:${COL[t.st]||'#FF7A6B'}" title="${esc(t.n)}: ${M(t.owed)}"></i>`).join('')}</span></span><span class="am">${M(x.t)}</span></button>`).join('')+'<div class="rfd-hint">Tap a landlord to see their tenants.</div>';
    }
    function bubblesView(L){
      if(!L.length) return empty; const W=760,H=380,P={l:62,r:18,t:14,b:44}, mxO=Math.max(...L.map(x=>x.owed))*1.1||1, mxR=Math.max(...L.map(x=>x.rent))||1;
      const X=p=>P.l+p/100*(W-P.l-P.r), Y=o=>H-P.b-o/mxO*(H-P.t-P.b);
      let g=''; for(let p=0;p<=100;p+=25) g+=`<line x1="${X(p)}" x2="${X(p)}" y1="${P.t}" y2="${H-P.b}" class="gl"/><text x="${X(p)}" y="${H-P.b+20}" text-anchor="middle" class="ax">${p}%</text>`;
      for(let k=0;k<=4;k++){ const o=mxO*k/4; g+=`<line x1="${P.l}" x2="${W-P.r}" y1="${Y(o)}" y2="${Y(o)}" class="gl"/><text x="${P.l-8}" y="${Y(o)+4}" text-anchor="end" class="ax">${o>=1000?Math.round(o/1000*10)/10+'k':Math.round(o)}</text>`; }
      const dots=L.map((x,k)=>{ const jx=((x.i*37)%9-4)*.5, cx=X(Math.max(0,Math.min(100,x.pp+jx))), cy=Y(x.owed), r=7+x.rent/mxR*12; return `<g class="bub${x.i===sel?' sel':''}" data-i="${x.i}" style="--d:${Math.min(k,30)*30}ms;transform-origin:${cx}px ${cy}px"><circle cx="${cx}" cy="${cy}" r="${r}" fill="${COL[x.st]||'#FF7A6B'}"/></g>`; }).join('');
      return `<div class="rfd-bw"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Amount owed against share of rent paid">${g}<text x="${(W+P.l)/2}" y="${H-4}" text-anchor="middle" class="axt">Share of this month's rent already paid</text><text transform="translate(14 ${H/2}) rotate(-90)" text-anchor="middle" class="axt">KSh still owed</text>${dots}</svg><div class="rfd-tip" hidden></div></div><div class="rfd-legend"><span><i style="background:#FF7A6B"></i>Nothing paid</span><span><i style="background:#F0B45A"></i>Part-paid</span><em>Bubble size = monthly rent</em></div>`;
    }
    function detail(){
      const x=items.find(t=>t.i===sel); if(!x){ det.innerHTML='<div class="rfd-empty">Pick a tenant to see the details.</div>'; return; }
      const agent=typeof session!=='undefined'&&session&&session.role==='agent';
      det.innerHTML=`<div class="dh"><div><h3>${esc(x.n)}</h3><small>Unit ${esc(x.u)}${x.pl?' · '+esc(x.pl):''}</small></div><span class="rfd-st ${x.st}">${x.st==='overdue'?'Nothing paid':'Part-paid'}</span></div>
        <div class="dow">${M(x.owed)}<small>still owed</small></div>
        <div class="dbar"><i class="pd" style="width:${x.pp}%"></i><i class="ow" style="width:${100-x.pp}%;--c:${COL[x.st]||'#FF7A6B'}"></i></div><div class="dpp">${x.pp}% of the rent paid</div>
        <dl><div><dt>Landlord</dt><dd>${esc(x.ll)}</dd></div><div><dt>Monthly rent</dt><dd>${M(x.rent)}</dd></div><div><dt>Paid so far</dt><dd>${M(x.paid)}</dd></div><div><dt>Due day</dt><dd>${x.due?x.due+'th of the month':'Not set'}</dd></div><div><dt>Risk</dt><dd>${esc(x.lvl)} · ${x.risk}/100</dd></div><div><dt>Account</dt><dd>${esc(x.acct)}</dd></div></dl>
        <div class="dact"><button type="button" data-a="hist">Payment history</button><button type="button" data-a="risk">Risk details</button>${agent?'<button type="button" data-a="ll">Open landlord</button>':''}</div>`;
    }
    function draw(){
      const L=list(); chart.className='rfd-chart v-'+view;
      chart.innerHTML=view==='tenants'?tenantsView(L):view==='landlords'?landlordsView(L):bubblesView(L);
      requestAnimationFrame(()=>requestAnimationFrame(()=>chart.classList.add('go')));
      if(sel<0||!L.some(x=>x.i===sel)){ if(L.length&&view!=='landlords'){ sel=L[0].i; } } detail(); mark();
    }
    function mark(){ chart.querySelectorAll('[data-i]').forEach(e=>e.classList.toggle('sel',+e.dataset.i===sel)); }
    root.querySelector('.rfd-tabs').onclick=e=>{ const b=e.target.closest('button'); if(!b) return; view=b.dataset.v; root.querySelectorAll('.rfd-tabs button').forEach(x=>x.classList.toggle('on',x===b)); root.classList.toggle('no-sort',view!=='tenants'); draw(); };
    root.querySelector('.rfd-chips').onclick=e=>{ const b=e.target.closest('button'); if(!b) return; filt=b.dataset.f; root.querySelectorAll('.rfd-chips button').forEach(x=>x.classList.toggle('on',x===b)); draw(); };
    root.querySelector('.rfd-sort').onchange=e=>{ sort=e.target.value; draw(); };
    root.querySelector('.rfd-search').oninput=e=>{ q=e.target.value.trim().toLowerCase(); draw(); };
    chart.onclick=e=>{
      const ll=e.target.closest('[data-ll]'); if(ll){ const s=root.querySelector('.rfd-search'); s.value=ll.dataset.ll; q=s.value.toLowerCase(); view='tenants'; root.querySelectorAll('.rfd-tabs button').forEach(x=>x.classList.toggle('on',x.dataset.v==='tenants')); draw(); return; }
      const el=e.target.closest('[data-i]'); if(!el) return; sel=+el.dataset.i; mark(); detail(); if(innerWidth<900) det.scrollIntoView({behavior:'smooth',block:'nearest'});
    };
    chart.onmouseover=e=>{ const el=e.target.closest('.bub'); const tip=chart.querySelector('.rfd-tip'); if(!tip) return; if(!el){ tip.hidden=true; return; } const x=items.find(t=>t.i===+el.dataset.i), r=el.getBoundingClientRect(), c=chart.querySelector('.rfd-bw').getBoundingClientRect(); tip.innerHTML=`<b>${esc(x.n)}</b>${M(x.owed)} owed · ${x.pp}% paid`; tip.hidden=false; tip.style.left=Math.min(c.width-170,Math.max(0,r.left-c.left+r.width/2-80))+'px'; tip.style.top=(r.top-c.top-46)+'px'; };
    chart.onmouseleave=()=>{ const tip=chart.querySelector('.rfd-tip'); if(tip) tip.hidden=true; };
    det.onclick=e=>{ const b=e.target.closest('button[data-a]'); if(!b) return; const x=items.find(t=>t.i===sel); if(!x) return; close();
      try{ if(b.dataset.a==='hist') showTenantHistory(x.acct); else if(b.dataset.a==='risk') openRiskModal(x.acct); else renderLandlordDrilldown(x.lid); }catch(err){} };
    draw();
  }
  /* typed questions: full answer + chart */
  function show(r){
    reset(r.title||'Here is the data',r.text); const v=r.viz; if(!v) return;
    if(v.debtors) debtors(v.debtors);
    else if(v.profiles) profiles(v.profiles);
    else if(v.type==='ring') gauge(v.pct,'var(--teal)',v.label,'%');
    else if(v.type==='months') months(v.rows);
    else if(v.type==='flow'&&window.rfFlowHTML){ grp=null; put(div('rfs-flowwrap',window.rfFlowHTML(v,true))); }
    else rowsBlock(v.rows,v.modes,v.fit);
    $('#rfs-act').innerHTML=''; (r.actions||[]).filter(a=>a.label!=='Full-page chart').forEach(a=>{ const b=document.createElement('button'); b.textContent=a.label; b.onclick=()=>{ close(); try{a.fn();}catch(e){} }; $('#rfs-act').appendChild(b); });
    if(innerWidth<700){ const x=$('#ai-x'); if(x&&$('#ai-panel')&&$('#ai-panel').classList.contains('on')) x.click(); }
  }
  window.rfs={show,reset,say,head,note,row,gauge,months,profiles,debtors,close};
})();
