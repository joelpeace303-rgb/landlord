(function(){
  if(window.__lv) return; window.__lv=1;
  const $=s=>document.querySelector(s), SR=window.SpeechRecognition||window.webkitSpeechRecognition, synth=window.speechSynthesis;
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const sum=(a,f)=>a.reduce((x,y)=>x+f(y),0), pc=(a,b)=>b?Math.round(a/b*100):0;
  const scope=()=>session&&(session.role==='landlord'||session.role==='caretaker')?DATA.landlords.filter(l=>l.id===session.landlordId):DATA.landlords;
  const first=()=>((session&&session.name)||'').split(' ')[0]||'there';
  const norm=s=>String(s).toLowerCase().replace(/[^a-z0-9\s]/g,' ').split(/\s+/).filter(Boolean);
  let allowSpeak=false; /* with the chat closed, only tab commands are spoken aloud */
  const panelOpen=()=>{const p=$('#ai-panel');return !!(p&&p.classList.contains('on'));};
  const LC={low:'var(--teal)',med:'var(--amber)',high:'var(--red)'}, SC={paid:'var(--teal)',partial:'var(--amber)',overdue:'var(--red)'};
  const lev=(a,b)=>{const d=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const t=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]===b[j-1]?0:1));p=t;}}return d[b.length];};
  const near=(a,b)=>a===b||(a.length>3&&b.length>3&&lev(a,b)<=(b.length>5?2:1));
  const hit=(name,q)=>norm(name).filter(w=>w.length>2).some(w=>q.some(x=>near(x,w)));
  const findTenant=q=>{let r=null;scope().forEach(l=>l.tenants.forEach(t=>{if(!r&&hit(t.name,q))r={t,l};}));return r;};
  const findLandlord=q=>scope().find(l=>hit(l.name,q));
  const go=label=>{const el=[...document.querySelectorAll('#navItems .nav-item')].find(n=>n.textContent.trim().toLowerCase()===label.toLowerCase());if(el)el.click();};
  let live=false,muted=false,paused=false,blocked=false,state='idle',tok=0,sid=0,rec=null,cur=null,resume=null,last=null,voice=null,endSpeech=null,spoken=new Set(),lastEnd=0,buf='',flushT=null,greeted=false,ctx={},fails=0;

  /* ---------- stage: things that draw themselves ---------- */
  const add=el=>{$('#lv-c').appendChild(el);const b=$('#lv-body');b.scrollTop=b.scrollHeight;};
  const later=(ms,fn)=>{const m=sid;setTimeout(()=>{if(m===sid)fn();},ms);};
  const head=t=>{window.rfs&&rfs.head(t);const h=document.createElement('div');h.className='lv-h';h.textContent=t;add(h);};
  const note=t=>{window.rfs&&rfs.note(t);const n=document.createElement('div');n.className='lv-n';n.textContent=t;add(n);requestAnimationFrame(()=>{n.style.opacity=1;});};
  function count(node,to,suf){const t0=performance.now();(function f(t){const k=Math.min(1,(t-t0)/1100);node.textContent=Math.round(to*(1-Math.pow(1-k,3)))+suf;if(k<1)requestAnimationFrame(f);})(t0);}
  function gauge(v,color,label,suf){window.rfs&&rfs.gauge(v,color,label,suf);
    const el=document.createElement('div');el.className='lv-g';
    el.innerHTML=`<svg viewBox="0 0 140 86" width="230"><path d="M10 74A60 60 0 0 1 130 74" fill="none" stroke="var(--line)" stroke-width="11" stroke-linecap="round"/><path class="gp" d="M10 74A60 60 0 0 1 130 74" fill="none" stroke="${color}" stroke-width="11" stroke-linecap="round" stroke-dasharray="188.5" stroke-dashoffset="188.5" style="transition:stroke-dashoffset 1.2s cubic-bezier(.22,1,.36,1)"/><text x="70" y="62" text-anchor="middle" font-size="26" font-weight="700" fill="currentColor">0</text><text x="70" y="80" text-anchor="middle" font-size="9" fill="var(--ink-faint)">${esc(label)}</text></svg>`;
    add(el);requestAnimationFrame(()=>requestAnimationFrame(()=>{el.querySelector('.gp').style.strokeDashoffset=188.5*(1-Math.min(100,v)/100);count(el.querySelector('text'),v,suf||'');}));
  }
  function row(l,p,text,color){window.rfs&&rfs.row(l,p,text,color);
    const r=document.createElement('div');r.className='lv-r';
    r.innerHTML=`<span title="${esc(l)}">${esc(l)}</span><span class="lv-t2"><i style="--c:${color||'var(--teal)'}"></i></span><span class="lv-v">${esc(text)}</span>`;
    add(r);requestAnimationFrame(()=>requestAnimationFrame(()=>{r.classList.add('in');r.querySelector('i').style.width=Math.max(3,Math.min(100,p))+'%';}));
  }
  function months(rows){window.rfs&&rfs.months(rows);
    const el=document.createElement('div');
    el.innerHTML=`<div class="lv-h">Last ${rows.length} months · % of rent paid</div><div class="lv-m">${rows.map(r=>`<div><i style="--c:${r.c}"></i></div>`).join('')}</div><div class="lv-ml">${rows.map(r=>`<span>${esc(r.l)}</span>`).join('')}</div>`;
    add(el);const bars=el.querySelectorAll('.lv-m i');bars.forEach((b,i)=>later(150+i*110,()=>{b.style.height=Math.max(5,rows[i].p)+'%';}));
  }
  function vizDraw(v){
    if(v.debtors&&window.rfs){ rfs.debtors(v.debtors); return; }
    if(v.profiles&&window.rfs){ rfs.profiles(v.profiles); return; }
    if(v.type==='ring') gauge(v.pct,'var(--teal)',v.label,'%');
    else if(v.type==='months') months(v.rows.map(r=>({l:r.l,p:r.p,c:r.c})));
    else if(v.type==='bars') v.rows.forEach((r,i)=>later(i*380,()=>row(r.l,r.p,r.v,r.c)));
  }
  function reset(title){window.rfs&&rfs.reset(title);sid++;$('#lv-c').innerHTML=title?`<div class="lv-h">${esc(title)}</div>`:'';$('#lv-act').innerHTML='';$('#lv-cap').textContent='';}
  function acts(a){const el=$('#lv-act');el.innerHTML='';(a||[]).forEach(x=>{const b=document.createElement('button');b.className='lv-a';b.textContent=x.label;b.onclick=x.fn;el.appendChild(b);});}
  function idle(){const t=(scope()[0]||{tenants:[]}).tenants[0];$('#lv-c').innerHTML=`<div class="lv-hint">Just talk. I'm always listening, and you can cut in any time.<br>Try "How risky is ${esc(t?t.name.split(' ')[0]:'a tenant')}?", "Who hasn't paid?" or "How is my portfolio doing?"</div>`;}
  function setState(s,msg){
    state=s;const el=$('#lv');if(!el)return;
    el.dataset.s=muted?'off':({listening:'listen',speaking:'speak',thinking:'think'}[s]||'listen');
    $('#lv-st').textContent=msg||(muted?'Mic off':({listening:'Listening…',speaking:'Speaking · talk to interrupt',thinking:'Thinking…'}[s]||''));
  }

  /* ---------- scenes: what to say, and what to draw while saying it ---------- */
  function tenantScene(t,l,mode){
    const R=tenantRisk(t,l),k=R.level.k,lbl=R.level.label.toLowerCase(),h=(t.history||[]).slice(0,12).reverse();
    const F=R.factors.filter(f=>f.pts>0).sort((a,b)=>b.pts-a.pts).slice(0,3),B=[];
    const A=[{label:'Payment history',fn:()=>showTenantHistory(t.acct)},{label:'Full risk details',fn:()=>openRiskModal(t.acct)}];
    ctx={t,l};
    if(mode==='act') return {title:'Next step · '+t.name,beats:[{s:R.recommend,d:()=>note(R.recommend)}],actions:A};
    const tw=R.trend==='worse'?'getting worse':R.trend==='better'?'improving':'steady';
    B.push({s:`${t.name}, unit ${t.unit}, under ${l.name}. Risk is ${lbl}, ${R.score} out of 100.`,d:()=>gauge(R.score,LC[k],'risk score','')});
    if(!F.length) B.push({s:`Nothing is pushing the score up. ${t.name} pays reliably.`,d:()=>note('No risk factors found')});
    F.forEach((f,i)=>B.push({s:`${f.label}. ${f.detail}.`,d:()=>{if(!i)head('What drives the score');row(f.label,f.pts/f.max*100,'+'+f.pts,LC[k]);}}));
    if(h.length) B.push({s:`Over the last ${h.length} months, ${R.onTime12} percent were paid in full, and ${money(R.arrears12)} is unpaid.`,d:()=>months(h.map(m=>({l:(m.month||'').slice(0,3),p:pc(m.paid,m.due),c:SC[m.status]||'var(--ink-faint)'})))});
    B.push({s:`The trend is ${tw}.${R.streak?` ${R.streak} month${R.streak>1?'s':''} behind in a row.`:''}`,d:()=>note('Trend: '+tw+(R.streak?' · '+R.streak+' behind in a row':''))});
    B.push({s:R.recommend,d:()=>note(R.recommend)});
    return {title:'Risk · '+t.name,beats:B,actions:A};
  }
  function portfolioScene(S,ll){
    const P=portfolioRisk(S),top=[...P.tenants].sort((a,b)=>b.score-a.score).slice(0,3),nm=ll?ll.name:'Your portfolio';
    if(top[0]) ctx={t:top[0].t,l:top[0].l};
    return {title:'Risk · '+(ll?ll.name:'portfolio'),actions:[{label:'Open Risk analysis',fn:()=>go('Risk analysis')}],beats:[
      {s:`${nm} risk is ${P.level.label.toLowerCase()}, ${P.score} out of 100.`,d:()=>gauge(P.score,LC[P.level.k],'portfolio risk','')},
      {s:`${P.count.high} high risk, ${P.count.med} medium, and ${P.count.low} low.`,d:()=>{head('Tenants by risk');[['High',P.count.high,'high'],['Medium',P.count.med,'med'],['Low',P.count.low,'low']].forEach(([a,n,k],i)=>later(i*450,()=>row(a,pc(n,P.tenants.length),n,LC[k])));}},
      {s:`The riskiest are ${top.map(r=>r.t.name.split(' ')[0]).join(', ')}.`,d:()=>{head('Riskiest tenants');top.forEach((r,i)=>later(i*500,()=>row(r.t.name,r.score,r.score,LC[r.level.k])));}},
      {s:`About ${money(P.atRisk)} of monthly rent is at risk.`,d:()=>note(money(P.atRisk)+' of monthly rent is at risk')}]};
  }
  function unpaidScene(S){
    const all=S.flatMap(l=>l.tenants.map(t=>({t,l}))).filter(x=>x.t.status!=='paid').sort((a,b)=>(b.t.rent-b.t.paid)-(a.t.rent-a.t.paid));
    if(!all.length) return {title:'Collections',beats:[{s:'Everyone is paid up. Nothing is outstanding.',d:()=>note('All paid up')}],actions:[]};
    const out=sum(all,x=>x.t.rent-x.t.paid);
    /* every tenant who owes goes into the interactive chart (same data as the typed "who owes me" answer) */
    const items=all.map(x=>{ const r=tenantRisk(x.t,x.l); return {n:x.t.name,u:x.t.unit,pl:plotName(x.l,x.t)||'',ll:x.l.name,lid:x.l.id,rent:x.t.rent,paid:x.t.paid,owed:Math.max(0,x.t.rent-x.t.paid),st:x.t.status,pp:pc(x.t.paid,x.t.rent),acct:x.t.acct,risk:r.score,lvl:r.level.label,due:x.t.due||0}; });
    const viz={debtors:{items,due:sum(S,l=>sum(l.tenants,t=>t.rent)),tenants:sum(S,l=>l.tenants.length)}};
    const B=[{s:`${all.length} tenant${all.length>1?'s haven’t':' hasn’t'} paid in full. ${money(out)} is outstanding.`,d:()=>vizDraw(viz)}];
    all.slice(0,3).forEach(x=>B.push({s:`${x.t.name.replace(/\.$/,'')} owes ${money(x.t.rent-x.t.paid)}.`}));
    if(all.length>3) B.push({s:`The other ${all.length-3} are on the chart. Tap any tenant for details.`});
    ctx={t:all[0].t,l:all[0].l};
    return {title:'Who hasn’t paid',beats:B,actions:[{label:'Open Collections',fn:()=>go('Collections')}]};
  }
  function collectScene(S){
    const c=sum(S,l=>sum(l.tenants,t=>t.paid)),d=sum(S,l=>sum(l.tenants,t=>t.rent)),p=pc(c,d);
    const B=[{s:`${money(c)} collected out of ${money(d)}, that's ${p} percent.`,d:()=>gauge(p,'var(--teal)','collected','%')}];
    if(S.length>1) S.forEach(l=>{const a=sum(l.tenants,t=>t.paid),b=sum(l.tenants,t=>t.rent),x=pc(a,b);B.push({s:`${l.name.split(' ')[0]}, ${x} percent.`,d:()=>row(l.name.split(' ')[0],x,x+'%',x<60?'var(--red)':x<85?'var(--amber)':'var(--teal)')});});
    B.push({s:`${money(d-c)} is still outstanding.`,d:()=>note(money(d-c)+' outstanding')});
    return {title:'Collections',beats:B,actions:[{label:'Open Collections',fn:()=>go('Collections')}]};
  }
  /* ---------- full briefing: everything, in order, one spoken beat at a time (interruptible) ---------- */
  let briefPause=null;
  function briefBeats(S,ll){
    const all=S.flatMap(l=>l.tenants.map(t=>({t,l}))), c=sum(S,l=>sum(l.tenants,t=>t.paid)), d=sum(S,l=>sum(l.tenants,t=>t.rent)), p=pc(c,d);
    const owing=all.filter(x=>x.t.status!=='paid').sort((a,b)=>(b.t.rent-b.t.paid)-(a.t.rent-a.t.paid));
    const cnt=k=>all.filter(x=>x.t.status===k).length, today=new Date().getDate(), B=[];
    const agent=session&&session.role==='agent', nm=ll?ll.name:'your portfolio';
    B.push({s:`Here's the full picture for ${nm}, ${first()}. ${money(c)} is collected out of ${money(d)}, that's ${p} percent.`,d:()=>gauge(p,'var(--teal)','collected','%')});
    try{ const nb=window.rfNewBeat&&window.rfNewBeat(S); if(nb) B.push({s:nb.s,d:()=>note(nb.n)}); }catch(e){}
    B.push({s:`${S.reduce((a,l)=>a+l.plots.length,0)} plots, ${all.length} tenants. ${cnt('paid')} paid in full, ${cnt('partial')} part paid, and ${cnt('overdue')} have paid nothing.`,
      d:()=>{[['Paid',cnt('paid'),'var(--teal)'],['Partial',cnt('partial'),'var(--amber)'],['Overdue',cnt('overdue'),'var(--red)']].forEach(([a,n,col],i)=>later(i*400,()=>row(a,pc(n,all.length),n,col)));}});
    if(S.length>1){
      const rk=S.map(l=>({l,x:pc(sum(l.tenants,t=>t.paid),sum(l.tenants,t=>t.rent))})).sort((a,b)=>b.x-a.x), best=rk[0], worst=rk[rk.length-1];
      B.push({s:`Across your ${S.length} landlords, ${best.l.name.split(' ')[0]} leads at ${best.x} percent, and ${worst.l.name.split(' ')[0]} is lowest at ${worst.x} percent.`,
        d:()=>rk.forEach((r,i)=>later(i*350,()=>row(r.l.name.split(' ')[0],r.x,r.x+'%',r.x<60?'var(--red)':r.x<85?'var(--amber)':'var(--teal)')))});
    }
    if(owing.length){
      const out=d-c, top=owing.slice(0,3).map(x=>`${x.t.name.replace(/\.$/,'')} owes ${money(x.t.rent-x.t.paid)}`).join(', ');
      B.push({s:`${money(out)} is still outstanding across ${owing.length} tenant${owing.length===1?'':'s'}. The biggest: ${top}.`,
        d:()=>{owing.slice(0,5).forEach((x,i)=>later(i*350,()=>row(x.t.name,pc(x.t.paid,x.t.rent),money(x.t.rent-x.t.paid),x.t.status==='overdue'?'var(--red)':'var(--amber)')));}});
      const soon=owing.filter(x=>x.t.due&&x.t.due>=today&&x.t.due<=today+3);
      B.push({s:soon.length?`${soon.length} unpaid tenant${soon.length===1?' is':'s are'} due within three days: ${soon.slice(0,3).map(x=>x.t.name.replace(/\.$/,'')).join(', ')}.`:'Nobody unpaid is due in the next three days.',d:()=>note(soon.length?soon.length+' due in the next 3 days':'No payments due in 3 days')});
    } else B.push({s:'Everyone is paid up. Nothing is outstanding.',d:()=>note('All paid up')});
    try{
      const houses=sum(S,l=>l.houses||0), occ=all.length, vac=Math.max(0,houses-occ);
      B.push({s:`You have ${houses} houses and ${occ} are let${vac?`, so ${vac} ${vac===1?'is':'are'} vacant`:', none vacant'}. That's ${pc(occ,houses)} percent occupancy.`,d:()=>gauge(pc(occ,houses),'var(--teal)','occupied','%')});
    }catch(e){}
    try{
      const pt=owing.filter(x=>x.t.status==='partial'), od=owing.filter(x=>x.t.status==='overdue');
      if(pt.length) B.push({s:`${pt.length} tenant${pt.length===1?' has':'s have'} paid part: ${pt.slice(0,4).map(x=>`${x.t.name.replace(/\.$/,'')} still owes ${money(x.t.rent-x.t.paid)}`).join(', ')}.`,d:()=>note(pt.length+' part paid')});
      if(od.length) B.push({s:`${od.length} tenant${od.length===1?' has':'s have'} paid nothing yet: ${od.slice(0,4).map(x=>x.t.name.replace(/\.$/,'')).join(', ')}${od.length>4?' and others':''}.`,d:()=>note(od.length+' paid nothing')});
    }catch(e){}
    if(S.length>1){ S.slice(0,6).forEach(l=>{ const lc=sum(l.tenants,t=>t.paid), ld=sum(l.tenants,t=>t.rent), lo=l.tenants.filter(t=>t.status!=='paid').length;
      B.push({s:`${l.name.split(' ')[0]}: ${money(lc)} of ${money(ld)} collected, ${pc(lc,ld)} percent, with ${lo===0?'everyone paid':lo+' tenant'+(lo===1?'':'s')+' still to pay'}.`,d:()=>gauge(pc(lc,ld),'var(--teal)',l.name.split(' ')[0],'%')}); }); }
    try{
      const m=(typeof ovMonthly==='function'?ovMonthly(all.map(x=>x.t),9999):[]).filter(x=>x.due>0);
      if(m.length>=2){ const a=m[m.length-1], b=m[m.length-2], ra=pc(a.paid,a.due), rb=pc(b.paid,b.due), df=ra-rb;
        B.push({s:`Compared with ${b.label}, ${a.label} is ${df===0?'level':Math.abs(df)+' points '+(df>0?'better':'worse')} at ${ra} percent against ${rb} percent.`,d:()=>note(a.label+' '+ra+'% vs '+b.label+' '+rb+'%')}); }
    }catch(e){}
    try{
      const P=portfolioRisk(S), top=[...P.tenants].sort((a,b)=>b.score-a.score).slice(0,3);
      B.push({s:`Risk is ${P.level.label.toLowerCase()}, ${P.score} out of 100. ${P.count.high} high risk, ${P.count.med} medium. The ones to watch are ${top.map(r=>r.t.name.split(' ')[0]).join(', ')}, with about ${money(P.atRisk)} of monthly rent at risk.`,
        d:()=>gauge(P.score,LC[P.level.k],'portfolio risk','')});
    }catch(e){}
    const ex=sum(S,l=>sum(l.expenses||[],e=>e.amount));
    if(ex){ const by={}; S.forEach(l=>(l.expenses||[]).forEach(e=>{const k=String(e.label||'Other').trim();by[k]=(by[k]||0)+e.amount;})); const tc=Object.entries(by).sort((a,b)=>b[1]-a[1])[0];
      B.push({s:`Expenses so far come to ${money(ex)}${tc?`, mostly ${tc[0].toLowerCase()} at ${money(tc[1])}`:''}.`,d:()=>note(money(ex)+' in expenses')}); }
    if(agent){ const cut=sum(S,l=>Math.round(sum(l.tenants,t=>t.paid)*l.commissionRate)), pot=sum(S,l=>Math.round(sum(l.tenants,t=>t.rent)*l.commissionRate));
      B.push({s:`Your commission this month is ${money(cut)}, out of ${money(pot)} if every tenant pays.`,d:()=>note('Commission '+money(cut)+' of '+money(pot))}); }
    B.push({s:`That's everything. You can ask me about anyone, or say stop at any time and I'll wait.`});
    return B;
  }
  window.__rfBrief=briefBeats;
  window.__lvBrief=function(){ try{ if(!live) startLive(); const sc=briefScene(scope(),null); briefPause=null; setTimeout(()=>play(sc,0),live?60:400); }catch(e){} };
  function briefScene(S,ll){ return {brief:1,title:'Your briefing',beats:briefBeats(S,ll),actions:[{label:'Open Overview',fn:()=>go('Overview')},{label:'Collections',fn:()=>go('Collections')},{label:'Risk analysis',fn:()=>go('Risk analysis')}]}; }
  function fromReply(r){
    const ss=(r.text||'').match(/[^.!?]+[.!?]*/g)||[r.text||''];
    return {title:'',actions:(r.actions||[]).map(a=>({label:a.label,fn:a.fn})),beats:ss.map((x,i)=>({s:x.trim(),d:i===0&&r.viz?()=>vizDraw(r.viz):null})).filter(b=>b.s)};
  }
  function scene(q,s){
    const ll=findLandlord(q),tn=findTenant(q),S=ll?[ll]:scope();
    const nav=/ (go to|open|take me|navigate|switch to|bring up|head to|jump to) /.test(s);
    const riskish=/ (risk|risky|safe|reliable|analy[sz]e|analysis|trust|doing|worried|danger|default) /.test(s);
    if(!nav&&/ (br(?:ie|ei|ee)f(?:ing)?|catch me up|what did i miss|update me|summary|summari[sz]e|full picture|everything|overview) /.test(s)&&!/ (continue|carry on) /.test(s)) { briefPause=null; return briefScene(S,ll); }
    if(tn&&(riskish||!nav)) return tenantScene(tn.t,tn.l,'full');
    if(!tn&&ctx.t&&/ (why|explain|him|her|he|she|they|them|this tenant|that tenant) /.test(s)){
      if(/ (what should|do about|recommend|action|next step|handle|deal) /.test(s)) return tenantScene(ctx.t,ctx.l,'act');
      if(/ (why|explain|risk|risky) /.test(s)) return tenantScene(ctx.t,ctx.l,'full');
    }
    if(!nav&&!tn){
      if(/ (risk|risky|watch list|danger|worried|problem tenants) /.test(s)) return portfolioScene(S,ll);
      if(/ (outstanding|owe|owing|unpaid|overdue|behind|arrears|not paid|haven t paid|hasn t paid) /.test(s)) return unpaidScene(S);
      if(/ (collect|collected|collection|brought in) /.test(s)) return collectScene(S);
    }
    return null;
  }

  /* ---------- voice out (with beats) ---------- */
  function stopSpeak(){if(synth)synth.cancel();if(endSpeech)endSpeech();}
  window.__lvQuiet=function(){tok++;stopSpeak();try{setState('listening');}catch(e){}};
  function say(text,onStart){
    return new Promise(res=>{
      let started=false;const go2=()=>{if(!started){started=true;try{onStart&&onStart();}catch(e){}}};
      spoken=new Set(norm(text));
      const fin=()=>{endSpeech=null;lastEnd=Date.now();res();};endSpeech=fin;
      if(!allowSpeak&&!panelOpen()){go2();setTimeout(fin,Math.max(900,text.length*55));return;} /* quiet: show the caption, no voice */
      if(!synth){go2();setTimeout(fin,Math.max(900,text.length*55));return;}
      const u=new SpeechSynthesisUtterance(text.replace(/KSh\s?([\d,\.]+k?)/gi,'$1 Kenya shillings').replace(/%/g,' percent'));
      if(voice)u.voice=voice;u.lang=(voice&&voice.lang)||'en-US';u.rate=.97;
      let began=false; u.onstart=()=>{began=true;go2();}; u.onend=u.onerror=fin; setTimeout(go2,450);
      try{ synth.resume(); }catch(e){}
      synth.speak(u);
      setTimeout(()=>{ if(!began&&endSpeech===fin){ try{synth.cancel();}catch(e){} $('#lv-cap').textContent=text; setState('listening','I could not play my voice here. Your answer is on the screen. Check your volume, that this tab is not muted, and that Windows has a voice installed.'); fin(); } },3500);
      setTimeout(()=>{ if(endSpeech===fin) fin(); },Math.max(12000,text.length*160));
    });
  }
  async function play(sc,from){
    const my=++tok;cur={sc,i:from};
    if(!from){if(!sc.keep)reset(sc.title);sc.beats.forEach(b=>{b.drawn=false;});}
    $('#lv').classList.remove('fz');setState('speaking');
    for(let i=from;i<sc.beats.length;i++){
      if(my!==tok)return;cur.i=i;const b=sc.beats[i];
      await say(b.s,()=>{if(my!==tok)return;$('#lv-cap').textContent=b.s;window.rfs&&rfs.say(b.s);if(!b.drawn){b.drawn=true;if(b.d)b.d();}});
    }
    if(my!==tok)return;cur.done=true;resume=null;setState('listening');acts(sc.actions);
  }

  /* ---------- listening: always on, interruptible ---------- */
  const echo=t=>{ const sp=state==='speaking'; if(!sp&&Date.now()-lastEnd>800) return false; const w=norm(t); if(!w.length) return true; const hit=w.filter(x=>spoken.has(x)).length/w.length; return w.length<3?hit===1:hit>=.7; };
  function barge(t){
    const w=norm(t);
    if(!(w.length>=2||/^(stop|wait|pause|hold|enough|sorry|no|hey|okay|ok|skip|next|quiet|cancel|actually|listen|but|yes|yeah|hello|hi|howdy)$/.test(w[0]||'')))return false;
    tok++;stopSpeak();if(cur&&!cur.done){resume={sc:cur.sc,i:cur.i};if(cur.sc.brief)briefPause={sc:cur.sc,i:cur.i};}
    $('#lv').classList.add('fz');setState('listening');return true;
  }
  let pend='',interimT=null; /* words the browser has heard but not marked as finished */
  function flush(){const t=buf.trim();buf='';if(t)handle(t);}
  setInterval(()=>{ try{ if(!live||muted||paused||blocked||!SR) return; if(!rec){ startRec(); return; } if(!rec._audio&&Date.now()-rec._t0>5000){ if(state==='listening') setState('listening','Waiting for the microphone… If this stays, tap Mic check.'); try{rec.abort();}catch(e){} } else if(rec._audio&&Date.now()-rec._t0>55000&&state==='listening'&&!buf){ try{rec.abort();}catch(e){} } }catch(e){} },1500); /* restart a session that never started hearing audio, or has run long (browsers quietly stop long ones) */
  function startRec(){
    if(!live||muted||paused||blocked||rec||!SR)return;
    const r=new SR();r.lang='en-US';r.continuous=true;r.interimResults=true;rec=r;r._t0=Date.now();r._audio=false;
    r.onresult=e=>{
      let fin='',inter='';
      for(let i=e.resultIndex;i<e.results.length;i++){const x=e.results[i];if(x.isFinal)fin+=x[0].transcript+' ';else inter+=x[0].transcript;}
      const heard=(fin+' '+inter).trim();if(!heard)return;fails=0;
      if(echo(heard))return;
      if(state==='speaking'&&!barge(heard))return;
      clearTimeout(interimT);
      if(fin.trim()) pend=''; else if(inter.trim()){ pend=inter.trim(); interimT=setTimeout(()=>{ if(pend){ buf=(buf+' '+pend).trim(); pend=''; flush(); try{ r.abort(); }catch(e){} } },1300); } /* some browsers never mark speech as final: treat a short pause as the end of your sentence */
      clearTimeout(flushT);$('#lv-you').textContent='“'+heard+'”';
      if(fin.trim()){buf=(buf+' '+fin).trim();flushT=setTimeout(flush,750);}
    };
    r.onerror=e=>{
      const er=e&&e.error;
      if(er==='not-allowed'||er==='service-not-allowed'){blocked=true;setState('listening','The browser is blocking speech recognition. Allow the microphone in the address bar, then tap the wave button.');}
      else if(er==='audio-capture'){setState('listening','No microphone found. Check the one selected in your browser or system settings.');}
      else if(er==='network'){setState('listening','Speech recognition needs the internet. Check your connection.');}
      else if(er==='language-not-supported'){setState('listening','This language is not supported by your browser.');}
    };
    r.onaudiostart=()=>{ r._audio=true; if(state==='listening') setState('listening','Listening… go ahead and talk.'); };
    r.onspeechstart=()=>{ if(state==='listening') setState('listening','Hearing you…'); };
    r.onend=()=>{if(rec===r)rec=null;if(pend){clearTimeout(interimT);buf=(buf+' '+pend).trim();pend='';}if(buf){clearTimeout(flushT);flush();}
      /* A page opened straight from a file makes the browser ask for the microphone on every start, so do not restart by itself there: wait for a tap */
      if(live&&!muted&&!paused&&!blocked&&location.protocol==='file:'&&!micLive()){ muted=true; const mb=$('#lv-mic'); if(mb) mb.textContent='Unmute'; setState('listening','Tap Unmute to talk again. (Open the app from localhost or https and this stops asking.)'); return; }
      if(live&&!muted&&!paused&&!blocked)setTimeout(startRec,fails++>4?1500:200);};
    try{r.start();}catch(e){rec=null;}
  }
  async function handle(t){
    const q=norm(t),s=' '+q.join(' ')+' ';
    if(q.length<2&&!/^ (stop|continue|bye|hello|hi|hey|thanks|again) $/.test(s))return;
    const my=++tok;$('#lv-you').textContent='“'+t+'”';stopSpeak();
    allowSpeak=true; window.__rfAllow=true; if(/ (go to|open|take me|navigate|switch to|bring up|head to|jump to) /.test(s)) window.__rfTabUntil=Date.now()+20000;
    if(/^ (stop|quiet|enough|pause|wait|hold on|cancel|okay stop) $/.test(s)){setState('listening','Paused. Say continue when you are ready.');return;}
    if(/^ (skip|next|next one|skip that|skip this) $/.test(s)&&(cur||briefPause)){ const c=cur&&!cur.done?cur:briefPause; if(c){ play(c.sc,Math.min((c.i||0)+1,c.sc.beats.length-1)); return; } }
    if(/ (continue|carry on|go on|resume|keep going|proceed) /.test(s)&&q.length<=4){
      if(resume){const r=resume;resume=null;play(r.sc,r.i);}
      else if(briefPause){const r=briefPause;briefPause=null;play(r.sc,r.i);}
      else play({keep:1,beats:[{s:'There is nothing to continue. Ask me anything.'}],actions:[]},0);
      return;
    }
    if(/ (goodbye|bye|end live|stop listening|close live|turn off) /.test(s)){await play({keep:1,beats:[{s:'Okay. Tap the wave button when you need me.'}],actions:[]},0);stopLive();return;}
    if(/ (again|repeat|replay) /.test(s)&&last&&!/^ (hello|hi|hey|howdy) /.test(s)){play(last,0);return;}
    setState('thinking');
    let sc=null;try{sc=scene(q,s);}catch(e){sc=null;}
    if(!sc){
      let r=null;try{r=window.__ai.intent(t);}catch(e){r=null;}
      if(!r)r=await window.__ai.smart(t);
      if(my!==tok)return;sc=fromReply(r);
    }
    if(my!==tok||!sc)return;
    last=sc;resume=null;play(sc,0);
  }

  /* ---------- lifecycle ---------- */
  function build(){
    if($('#lv'))return;
    const d=document.createElement('section');d.id='lv';d.setAttribute('aria-label','Live voice assistant');
    d.innerHTML=`<header><span class="lv-o"></span><div class="lv-t"><b>Live</b><small id="lv-st">Listening…</small></div><button id="lv-mic" type="button">Mute</button><button id="lv-x" type="button" aria-label="End live mode">End</button></header><div id="lv-body"><div id="lv-you"></div><div id="lv-c"></div><div id="lv-cap"></div><div id="lv-act"></div></div>`;
    document.body.appendChild(d);
    $('#lv-x').onclick=()=>stopLive();
    $('#lv-mic').onclick=()=>{muted=!muted;$('#lv-mic').textContent=muted?'Unmute':'Mute';if(muted){tok++;stopSpeak();if(rec)rec.abort();}else holdMic().then(()=>startRec());setState('listening');};
    if(synth){const pv=()=>{const v=synth.getVoices().filter(x=>/^en/i.test(x.lang));voice=v.find(x=>/samantha|siri|ava\b|allison|serena|karen|moira|google uk english female|aria|jenny|sonia|libby|zira|female/i.test(x.name))||v[0]||null;};pv();synth.addEventListener('voiceschanged',pv);}
  }
  try{ if(navigator.permissions&&navigator.permissions.query) navigator.permissions.query({name:'microphone'}).then(r=>{ window.__micOk=r.state==='granted'; r.onchange=()=>{ window.__micOk=r.state==='granted'; }; }).catch(()=>{}); }catch(e){}
  /* Ask for the microphone once and keep it for the whole Live session, so the browser does not ask again on every restart (needed when the page is opened as a file) */
  const micLive=()=>!!(window.__micStream&&window.__micStream.active);
  function holdMic(){
    if(micLive()) return Promise.resolve(true);
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia) return Promise.resolve(false);
    return window.rfHoldMic?window.rfHoldMic():Promise.resolve(false);
  }
  function releaseMic(){ try{ if(window.__micStream) window.__micStream.getTracks().forEach(t=>t.stop()); }catch(e){} window.__micStream=null; }
  function startLive(auto){
    build();live=true;blocked=false;muted=!!auto&&!window.__micOk;window.__rfAllow=!muted;$('#lv-mic').textContent=muted?'Unmute':'Mute'; /* tapped by you: unmuted. Reopened by itself: unmuted only if the browser already allows the mic, so no permission pop-up on every refresh */
    const p=$('#ai-panel');paused=!!(p&&p.classList.contains('on'));
    try{localStorage.setItem('rf_live','1');}catch(e){}
    document.body.classList.add('lv-on');$('#lv').classList.add('on');idle();
    if(!SR){setState('listening','Live voice needs Chrome or Edge.');return;}
    if(muted){greeted=true;setState('listening','Muted. Tap Unmute, or the wave button, when you want to talk.');return;}
    setState('listening');holdMic().then(()=>startRec());
    if(!greeted){greeted=true;play({keep:1,beats:[{s:window.rfGreet(false,true)}],actions:[]},0);}
  }
  function stopLive(keep){
    live=false;tok++;stopSpeak();if(rec){try{rec.abort();}catch(e){}}releaseMic();
    if(!keep){try{localStorage.setItem('rf_live','0');}catch(e){}}
    const el=$('#lv');if(el)el.classList.remove('on');document.body.classList.remove('lv-on');
  }
  function watch(){
    const p=$('#ai-panel');if(!p||p._w)return;p._w=1;
    new MutationObserver(()=>{
      const open=p.classList.contains('on');
      if(open&&live&&!paused){paused=true;tok++;stopSpeak();if(rec)rec.abort();setState('listening','Live listening is paused while the chat window is open. Close the chat to talk.');}
      else if(!open&&paused){paused=false;if(live){startRec();setState('listening');}}
    }).observe(p,{attributes:true,attributeFilter:['class']});
  }
  function hook(){['#ai-talk','#ai-conv'].forEach(q=>{const b=$(q);if(b)b.onclick=()=>{ if(live&&(muted||blocked)){ muted=false; window.__rfAllow=true; const mb=$('#lv-mic'); if(mb) mb.textContent='Mute'; blocked=false; setState('listening','Listening… go ahead and talk.'); holdMic().then(()=>startRec()); } else if(live) stopLive(); else startLive(); };});watch();}
  const wanted=()=>{try{return localStorage.getItem('rf_live')!=='0';}catch(e){return true;}};
  const _e=window.enterApp;window.enterApp=function(){const r=_e.apply(this,arguments);setTimeout(()=>{ hook(); if(!wanted()) return; const go=()=>{ if(!live) startLive(true); }; try{ navigator.permissions.query({name:'microphone'}).then(q=>{ window.__micOk=q.state==='granted'; go(); }).catch(go); }catch(e){ go(); } },80);return r;};
  const _o=window.signOut;window.signOut=function(){stopLive(true);greeted=false;ctx={};resume=null;last=null;return _o.apply(this,arguments);};
  setTimeout(()=>{if(session&&window.__ai){hook();if(wanted()&&!live)startLive(true);}},1000);
})();
