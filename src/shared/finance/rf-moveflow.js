/* Live move-out tracker: water flows through each step; the deposit tank fills with the real-time report */
(function(){
  function E(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function K(n){ return 'KSh '+Math.round(Number(n)||0).toLocaleString('en-KE'); }
  function P2(n){ return (n<10?'0':'')+n; }
  var MF=['January','February','March','April','May','June','July','August','September','October','November','December'];
  function showD(v){ if(!v) return ''; var d=/^\d{4}-\d{2}-\d{2}/.test(String(v))?new Date(String(v).slice(0,10)+'T12:00:00'):new Date(v); return isNaN(d)?String(v):d.getDate()+' '+MF[d.getMonth()]+' '+d.getFullYear(); }
  function find(a){ var r=null; (DATA.landlords||[]).forEach(function(l){ (l.tenants||[]).forEach(function(t){ if(t.acct===a) r={l:l,t:t}; }); });
    if(!r&&window.__mfProf&&window.__mfProf[a]){ var p=window.__mfProf[a]; r={l:{},t:{acct:a,name:p.name||'You',unit:p.unit||'',rent:p.rent,paid:p.paid,deposit:p.deposit||{amount:0,deductions:[]},moveOut:p.moveOut,history:p.history||[]}}; }
    return r; }
  function calc(x){ if(window.dpCalc){ var c=dpCalc(x.t.acct); if(c) return c; } var d=x.t.deposit||{}, amt=Number(d.amount)||0, ded=(d.deductions||[]).reduce(function(a,y){ return a+(Number(y.a)||0); },0), ur=Math.max(0,(+x.t.rent||0)-(+x.t.paid||0)); return {amt:amt,ded:ded,ur:ur,refund:Math.max(0,amt-ded-ur),short:Math.max(0,ded+ur-amt)}; }
  function state(x){ var t=x.t, m=t.moveOut||null, c=calc(x), ds=((t.deposit||{}).deductions||[]).map(function(d){ return {r:d.r||d.reason||'Damage',a:Number(d.a)||0}; }), ev=m&&(m.status==='evacuated'||m.status==='refunded');
    return {has:!!m,insp:!!(m&&m.inspected),left:!!(m&&(m.tenantOk||m.officeOk||ev)),conf:!!(m&&(m.caretakerOk||m.officeOk||ev)),paid:!!(m&&m.status==='refunded'),date:m?showD(m.date):'',dam:ds,amt:c.amt,ded:c.ded,ur:c.ur,refund:c.refund,short:c.short,name:t.name,unit:t.unit}; }
  var STEPS=['Notice given','Inspection','Tenant left','Caretaker confirmed'];
  function stepName(i){ return (i===3&&typeof session!=='undefined'&&session&&session.role==='landlord')?'Handover confirmed':STEPS[i]; }
  function subText(i,s,ten){ var d=[s.has,s.insp,s.left,s.conf], act=d.indexOf(false)===i;
    if(i===0) return s.has?'Leaving '+(s.date||'soon'):'No move-out started';
    if(i===1) return s.insp?(s.dam.length?s.dam.length+' damage item'+(s.dam.length===1?'':'s')+' found':'No damage found'):(act?'Inspection in progress…':'Waiting');
    if(i===2) return s.left?(ten?'You have handed back the keys':'Keys handed back'):(act?(ten?'Waiting for you to hand over':'Waiting for the tenant to leave'):'Waiting');
    return s.conf?'Handover confirmed':(act?'Waiting for the caretaker to confirm':'Waiting'); }
  var CK='<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  function html(mode,a,ten){
    var nodes=function(i){ return '<div class="mf-node" data-n="'+i+'"><div class="mf-fill"></div><span class="mf-num">'+(i+1)+'</span><span class="mf-ck">'+CK+'</span></div>'; };
    if(mode==='bar'){ var b=''; for(var i=0;i<4;i++){ b+='<div class="mf-bn">'+nodes(i)+'<small>'+stepName(i)+'</small></div>'+(i<3?'<div class="mf-pipe h" data-p="'+i+'"><div class="mf-w"></div></div>':''); }
      return '<div class="mf mf-bar"><div class="mf-brow">'+b+'</div><div class="mf-bf"><span class="mf-live"><i></i>LIVE</span><button type="button" class="dp-b" onclick="rfMoveFlow.open(\''+E(a)+'\','+(ten?'true':'false')+')">Open live view</button></div></div>'; }
    var r=''; for(var j=0;j<4;j++){ r+='<div class="mf-row">'+nodes(j)+'<div class="mf-txt"><b>'+stepName(j)+'</b><span class="mf-sub" data-s="'+j+'"></span></div></div><div class="mf-pipe" data-p="'+j+'"><div class="mf-w"></div></div>'; }
    return '<div class="mf mf-full'+(ten?' ten':'')+'"><div class="mf-head"><div><b class="mf-ti"></b><span class="mf-st"></span></div><span class="mf-live"><i></i>LIVE</span></div><div class="mf-flow">'+r+'</div>'
      +'<div class="mf-dep"><div class="mf-dh"><b>Deposit report</b><span class="mf-tag"></span></div><div class="mf-dbody"><div class="mf-tank"><div class="mf-lay r" data-l="r"><em></em></div><div class="mf-lay u" data-l="u"><em></em></div><div class="mf-lay d" data-l="d"><em></em></div><div class="mf-held"></div></div>'
      +'<div class="mf-rep"><div class="mf-rw"><span>Deposit held</span><b class="mf-amt"></b></div><div class="mf-dam"></div><div class="mf-rw neg mf-urw"><span>Unpaid rent</span><b class="mf-ur"></b></div><div class="mf-rw tot"><span class="mf-rl"></span><b class="mf-refund">KSh 0</b></div></div></div><div class="mf-ban"></div></div><div class="mf-feed"></div></div>'; }
  function countTo(el,to){ var from=+el._v||0; el._v=to; if(from===to){ el.textContent=K(to); return; } var t0=performance.now(), D=1100; (function f(t){ var p=Math.min(1,(t-t0)/D), e=1-Math.pow(1-p,3); el.textContent=K(from+(to-from)*e); if(p<1) requestAnimationFrame(f); })(t0); }
  function paint(root,s,ten){
    var d=[s.has,s.insp,s.left,s.conf], act=d.indexOf(false), q=function(sel){ return root.querySelectorAll(sel); };
    [].forEach.call(q('.mf-node'),function(n){ var i=+n.getAttribute('data-n'), was=n.classList.contains('done'), on=d[i]; n.classList.toggle('done',on); n.classList.toggle('act',!on&&act===i&&s.has); if(on&&!was&&n._seen) { n.classList.remove('pop'); void n.offsetWidth; n.classList.add('pop'); } n._seen=1; });
    [].forEach.call(q('.mf-pipe'),function(p){ var i=+p.getAttribute('data-p'), full=i<3?(d[i]&&d[i+1]):d[3], flow=!full&&d[i]; p.classList.toggle('full',!!full); p.classList.toggle('flow',!!flow); });
    [].forEach.call(q('.mf-sub'),function(e){ var i=+e.getAttribute('data-s'); e.textContent=subText(i,s,ten); });
    var ti=root.querySelector('.mf-ti'); if(!ti) return; ti.textContent='Move-out · Unit '+s.unit; root.querySelector('.mf-st').textContent=(ten?'':s.name+' · ')+(s.has?(s.paid?'Refund paid':'Leaving '+s.date):'No move-out');
    var base=Math.max(s.amt,s.ded+s.ur,1), refund=s.insp||s.paid?s.refund:s.amt, dm=s.insp?Math.min(s.ded,s.amt):0, ur=s.insp?Math.min(s.ur,Math.max(0,s.amt-dm)):0, rp=s.amt?refund/base*100:0, dp=s.amt?dm/base*100:0, up=s.amt?ur/base*100:0;
    var set=function(k,bot,h,txt){ var L=root.querySelector('[data-l='+k+']'); L.style.bottom=bot+'%'; L.style.height=h+'%'; L.classList.toggle('show',h>0.5); L.querySelector('em').textContent=h>=16?txt:''; };
    set('r',0,rp,K(refund)); set('u',rp,up,K(s.ur)); set('d',rp+up,dp,K(s.ded)); root.querySelector('.mf-held').textContent=(!s.insp&&s.amt)?'Held until inspection':''; root.querySelector('.mf-tank').classList.toggle('pending',!s.insp);
    root.querySelector('.mf-amt').textContent=K(s.amt);
    root.querySelector('.mf-dam').innerHTML=s.insp?(s.dam.length?s.dam.map(function(x){ return '<div class="mf-rw neg"><span>Damage: '+E(x.r)+'</span><b>− '+K(x.a)+'</b></div>'; }).join(''):'<div class="mf-rw ok"><span>Damage found</span><b>None</b></div>'):'<div class="mf-rw pend"><span>Damage</span><b>After inspection</b></div>';
    var uw=root.querySelector('.mf-urw'); uw.style.display=(s.insp&&s.ur)?'':'none'; root.querySelector('.mf-ur').textContent='− '+K(s.ur);
    root.querySelector('.mf-rl').textContent=ten?'You get back':'Refund to tenant'; countTo(root.querySelector('.mf-refund'),s.insp||s.paid?s.refund:0);
    var tag=root.querySelector('.mf-tag'); tag.textContent=s.paid?'Final · refund paid':s.insp?'Live':'Waiting for inspection'; tag.className='mf-tag'+(s.paid?' fin':s.insp?' live':'');
    var ban=root.querySelector('.mf-ban'), who=ten?'you':'the tenant', cls='', t='';
    if(!s.has){ t='No move-out is in progress.'; cls=''; }
    else if(!s.insp){ t='The unit has not been inspected yet. This is the deposit held. The report fills in as soon as the inspection is done.'; cls='wait'; }
    else if(!s.dam.length&&!s.ur){ t='No damage and nothing owed. The full deposit of '+K(s.amt)+' goes back to '+who+'.'; cls='ok'; }
    else if(s.refund>0){ t=K(s.refund)+' goes back to '+who+' after '+K(s.ded+s.ur)+' of deductions.'; cls='warn'; }
    else { t='The deposit is fully used.'+(s.short?' '+(ten?'You still owe ':'The tenant still owes ')+K(s.short)+'.':''); cls='bad'; }
    ban.textContent=t; ban.className='mf-ban '+cls; }
  function events(prev,s){ var o=[], ds=function(x){ return x.dam.map(function(d){ return d.r+d.a; }).join('|'); };
    if(!prev){ return o; } if(!prev.has&&s.has) o.push('Move-out started'+(s.date?' for '+s.date:'')); if(prev.has&&!s.has) o.push('Move-out cancelled');
    if(!prev.insp&&s.insp) o.push(s.dam.length?'Inspection finished: '+s.dam.length+' damage item'+(s.dam.length===1?'':'s')+' found':'Inspection finished: no damage found');
    else if(ds(prev)!==ds(s)&&s.dam.length>prev.dam.length) o.push('Damage recorded: '+s.dam[s.dam.length-1].r+' '+K(s.dam[s.dam.length-1].a));
    if(!prev.left&&s.left) o.push('Tenant has left'); if(!prev.conf&&s.conf) o.push('Handover confirmed'); if(!prev.paid&&s.paid) o.push('Refund of '+K(s.refund)+' paid'); return o; }
  function mount(el,a,mode,ten){
    if(el._mf) return; el._mf=1; el.innerHTML=html(mode,a,ten); var root=el.firstChild, feed=root.querySelector('.mf-feed'), last=null;
    function tick(first){ var x=find(a); if(!x){ return; } var s=state(x), sig=JSON.stringify(s); if(sig===el._sig) return; var evs=events(last,s); el._sig=sig; last=s; paint(root,s,ten);
      if(feed&&evs.length){ var n=new Date(); evs.forEach(function(t){ feed.insertAdjacentHTML('afterbegin','<div class="mf-ev"><span>'+P2(n.getHours())+':'+P2(n.getMinutes())+'</span>'+E(t)+'</div>'); }); while(feed.children.length>5) feed.lastChild.remove(); } }
    var zero={has:false,insp:false,left:false,conf:false,paid:false,date:'',dam:[],amt:0,ded:0,ur:0,refund:0,short:0,name:'',unit:''}; var x0=find(a); if(x0) zero.unit=x0.t.unit; paint(root,zero,ten);
    setTimeout(function(){ tick(true); if(feed) feed.innerHTML='<div class="mf-ev"><span>now</span>Watching this move-out live…</div>'; },120);
    var id=setInterval(function(){ if(!document.body.contains(el)){ clearInterval(id); return; } tick(false); },1000); }
  function scan(){ [].forEach.call(document.querySelectorAll('.mf-slot'),function(el){ if(!el._mf) mount(el,el.getAttribute('data-acct'),el.getAttribute('data-mode')||'full',el.getAttribute('data-tenant')==='1'); }); }
  var pending=false; new MutationObserver(function(){ if(pending) return; pending=true; requestAnimationFrame(function(){ pending=false; scan(); }); }).observe(document.body,{childList:true,subtree:true});
  function close(){ var o=document.getElementById('mf-ov'); if(!o) return; try{ stopCtl(); }catch(e){} o.classList.remove('on'); setTimeout(function(){ o.remove(); },300); document.removeEventListener('keydown',key,true); }
  function key(e){ if(e.key==='Escape'){ e.stopPropagation(); if(document.getElementById('mf-pop')){ dismiss(); return; } close(); } }
  /* ================= Sign-out pop-ups: one clear question per step, for the caretaker / landlord ================= */
  function role(){ return (typeof session!=='undefined'&&session&&session.role)||''; }
  function canAct(){ var r=role(); return r==='caretaker'||r==='landlord'||r==='agent'; }
  function via(fn){ document.body.classList.add('mf-auto'); try{ fn(); var y=document.getElementById('dpYes'); if(y) y.click(); }finally{ document.body.classList.remove('mf-auto'); var d=document.getElementById('dp-dlg'); if(d) d.remove(); } }
  function saveAll(){ try{ if(window.rfSaveData) rfSaveData(); }catch(e){} try{ localStorage.setItem('rf_data',JSON.stringify(DATA.landlords)); }catch(e){} try{ if(window.rfSyncNow) window.rfSyncNow(); }catch(e){} }
  var CTL=null;
  function stepOf(s){ if(!s.has) return -1; if(!s.insp) return 1; if(!s.left) return 2; if(!s.conf) return 3; if(!s.paid) return 4; return 5; }
  var CONT=['','Continue · Inspection','Continue · Tenant left','Continue · Sign out','Continue · Refund'];
  function closePop(){ var p=document.getElementById('mf-pop'); if(!p) return; if(CTL) CTL.open=false; p.classList.remove('on'); setTimeout(function(){ p.remove(); },300); }
  function showCont(st){ var b=document.getElementById('mf-cont'); if(!b){ b=document.createElement('button'); b.id='mf-cont'; b.type='button'; b.onclick=function(){ if(CTL){ CTL.dis[CTL.step]=false; } b.remove(); }; var ov=document.getElementById('mf-ov'); if(ov) ov.appendChild(b); } b.textContent=CONT[st]+' ›'; }
  function startCtl(a){ stopCtl(); CTL={a:a,dis:{},step:null,since:Date.now(),open:false}; CTL.t=setInterval(ctlTick,600); }
  function stopCtl(){ if(CTL){ clearInterval(CTL.t); } CTL=null; var p=document.getElementById('mf-pop'); if(p) p.remove(); var b=document.getElementById('mf-cont'); if(b) b.remove(); }
  function ctlTick(){ if(!CTL) return; if(!document.getElementById('mf-ov')){ stopCtl(); return; } var x=find(CTL.a); if(!x) return; var s=state(x), st=stepOf(s);
    if(st!==CTL.step){ CTL.step=st; CTL.since=Date.now(); closePop(); var c0=document.getElementById('mf-cont'); if(c0) c0.remove(); }
    if(!canAct()||st<1||st>4){ var c1=document.getElementById('mf-cont'); if(c1) c1.remove(); return; }
    if(!CTL.open&&!CTL.dis[st]&&Date.now()-CTL.since>1500) openPop(st,x,s); else if(!CTL.open&&CTL.dis[st]) showCont(st); }
  function shell(icon,title,sub,body,foot){ var p=document.getElementById('mf-pop'); if(!p){ p=document.createElement('div'); p.id='mf-pop'; p.addEventListener('click',function(e){ if(e.target===p){ if(CTL) CTL.dis[CTL.step]=true; closePop(); } }); document.body.appendChild(p); requestAnimationFrame(function(){ p.classList.add('on'); }); }
    p.innerHTML='<div class="mp-card"><div class="mp-grab"></div><div class="mp-ic '+icon[1]+'">'+icon[0]+'</div><h3>'+E(title)+'</h3>'+(sub?'<p>'+sub+'</p>':'')+'<div class="mp-body">'+body+'</div><div class="mp-foot">'+foot+'</div></div>'; if(CTL) CTL.open=true; return p; }
  function dismiss(){ if(CTL) CTL.dis[CTL.step]=true; closePop(); }
  function btn(id,label,cls){ return '<button type="button" class="mp-b '+(cls||'')+'" data-id="'+id+'">'+label+'</button>'; }
  function wire(p,map){ [].forEach.call(p.querySelectorAll('[data-id]'),function(b){ var f=map[b.getAttribute('data-id')]; if(f) b.addEventListener('click',function(e){ f(e,b); }); }); }
  function openPop(st,x,s){ var t=x.t, name=String(t.name).replace(/\.$/,''), first=name.split(' ')[0], a=t.acct;
    if(st===1) return popInspect(x,s,name,first,a); if(st===2) return popLeft(x,s,name,first,a); if(st===3) return popSign(x,s,name,first,a); if(st===4) return popRefund(x,s,name,first,a); }
  /* 1. Inspection: is there any damage? */
  var DMG=['Wall paint','Broken window','Door or lock','Tap or sink','Toilet','Floor or tiles','Electrical','Missing key','Deep cleaning'];
  function popInspect(x,s,name,first,a){
    var p=shell(['<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>','teal'],'Inspect unit '+x.t.unit,'Walk through the whole unit with '+E(first)+'. Is there any damage?','',
      btn('no','No damage','good big')+btn('yes','Yes, there is damage','warn big')+'<button type="button" class="mp-link" data-id="later">Not now</button>');
    wire(p,{ later:dismiss,
      no:function(){ shell(['✓','teal'],'Confirm no damage','You are saying the whole unit was checked and nothing is damaged. '+E(first)+' gets the <b>full deposit of '+K(s.amt)+'</b> back'+(s.ur?' less the unpaid rent of '+K(s.ur):'')+'.','','<button type="button" class="mp-link" data-id="back">Back</button>'+btn('ok','Yes, no damage','good')); var q=document.getElementById('mf-pop'); wire(q,{ back:function(){ popInspect(x,s,name,first,a); }, ok:function(){ closePop(); dpInspect(a); } }); },
      yes:function(){ damageForm(x,s,name,first,a,[{r:'',a:''}]); } }); }
  function damageForm(x,s,name,first,a,rows){
    var amt=s.amt, ur=s.ur;
    var body='<div class="mp-rows">'+rows.map(function(r,i){ return '<div class="mp-dr"><input class="mp-in" data-k="r" data-i="'+i+'" list="mfDmg" placeholder="What is damaged?" value="'+E(r.r)+'"><input class="mp-in amt" data-k="a" data-i="'+i+'" type="number" inputmode="numeric" min="0" placeholder="KSh" value="'+E(r.a)+'">'+(rows.length>1?'<button type="button" class="mp-x" data-id="rm'+i+'" aria-label="Remove">×</button>':'')+'</div>'; }).join('')+'</div><datalist id="mfDmg">'+DMG.map(function(d){ return '<option value="'+d+'">'; }).join('')+'</datalist><div class="mp-chips">'+DMG.slice(0,6).map(function(d,i){ return '<button type="button" class="mp-chip" data-id="c'+i+'">'+d+'</button>'; }).join('')+'</div><button type="button" class="mp-add" data-id="add">+ Add another damage</button><div class="mp-sum"><div><span>Deposit held</span><b>'+K(amt)+'</b></div><div class="neg"><span>Damage</span><b id="mfDs">- KSh 0</b></div>'+(ur?'<div class="neg"><span>Unpaid rent</span><b>- '+K(ur)+'</b></div>':'')+'<div class="tot"><span>'+E(first)+' gets back</span><b id="mfRf">'+K(Math.max(0,amt-ur))+'</b></div></div>';
    var p=shell(['!','amber'],'What was damaged?','Add each item and how much it costs to fix. It comes off the deposit.',body,'<button type="button" class="mp-link" data-id="back">Back</button>'+btn('save','Save inspection','good'));
    function read(){ var v=rows.map(function(r,i){ var re=p.querySelector('[data-k=r][data-i="'+i+'"]'), am=p.querySelector('[data-k=a][data-i="'+i+'"]'); return {r:re?re.value.trim():r.r,a:am?am.value:r.a}; }); return v; }
    function sum(){ var v=read(), tot=v.reduce(function(q,r){ return q+(parseFloat(r.a)||0); },0); p.querySelector('#mfDs').textContent='- '+K(tot); p.querySelector('#mfRf').textContent=K(Math.max(0,amt-tot-ur)); var ok=v.some(function(r){ return r.r&&parseFloat(r.a)>0; }); var sv=p.querySelector('[data-id=save]'); if(sv) sv.disabled=!ok; }
    [].forEach.call(p.querySelectorAll('.mp-in'),function(i){ i.addEventListener('input',sum); }); sum();
    var m={ back:function(){ popInspect(x,s,name,first,a); }, add:function(){ var v=read(); v.push({r:'',a:''}); damageForm(x,s,name,first,a,v); },
      save:function(){ var v=read().filter(function(r){ return r.r&&parseFloat(r.a)>0; }); if(!v.length) return; closePop(); v.forEach(function(r){ dpAddDamage(a,r.r,parseFloat(r.a)); }); try{ dpRefresh(); }catch(e){} if(window.sToast) sToast('Inspection saved with '+v.length+' damage item'+(v.length===1?'':'s')); } };
    rows.forEach(function(r,i){ m['rm'+i]=function(){ var v=read(); v.splice(i,1); damageForm(x,s,name,first,a,v); }; }); DMG.slice(0,6).forEach(function(d,i){ m['c'+i]=function(){ var v=read(), k=v.findIndex(function(r){ return !r.r; }); if(k<0){ v.push({r:d,a:''}); } else v[k].r=d; damageForm(x,s,name,first,a,v); }; }); wire(p,m); }
  /* 2. Tenant left? */
  function popLeft(x,s,name,first,a){
    var body='<label class="mp-ck"><input type="checkbox" data-c="1"><span>All belongings have been moved out</span></label><label class="mp-ck"><input type="checkbox" data-c="2"><span>All keys have been handed back</span></label>';
    var p=shell(['<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5"/><path d="M10 17l5-5-5-5M15 12H3"/></svg>','teal'],'Has '+E(first)+' left?','Check both before you confirm.',body,'<button type="button" class="mp-link" data-id="later">Not yet</button>'+btn('ok','Yes, '+E(first)+' has left','good'));
    var ok=p.querySelector('[data-id=ok]'); ok.disabled=true; [].forEach.call(p.querySelectorAll('[data-c]'),function(c){ c.addEventListener('change',function(){ ok.disabled=!([].every.call(p.querySelectorAll('[data-c]'),function(z){ return z.checked; })); }); });
    wire(p,{ later:dismiss, ok:function(){ closePop(); via(function(){ dpEvac(a,'tenant'); }); } }); }
  /* 3. Sign out the tenant */
  function popSign(x,s,name,first,a){ var r=role(), blocked=r==='caretaker'&&s.ur>0, me=(typeof session!=='undefined'&&session&&session.name)||'';
    var body='<div class="mp-sum"><div><span>Unit inspected</span><b class="'+(s.dam.length?'neg':'okc')+'">'+(s.dam.length?s.dam.length+' damage item'+(s.dam.length===1?'':'s'):'No damage')+'</b></div><div><span>Tenant has left</span><b class="okc">Yes</b></div>'+(s.ur?'<div class="neg"><span>Unpaid rent</span><b>'+K(s.ur)+'</b></div>':'')+'<div class="tot"><span>'+E(first)+' gets back</span><b>'+K(s.refund)+'</b></div></div>'
      +(blocked?'<div class="mp-warn">Rent of '+K(s.ur)+' is still owed. A caretaker cannot sign out until it is cleared. Ask the landlord to sign out.</div>':'<label class="mp-ck"><input type="checkbox" data-c="1"><span>I confirm the unit has been handed back</span></label><input class="mp-in full" data-n="1" placeholder="Type your full name to sign" value="'+E(me)+'">');
    var p=shell(['✎','teal'],'Sign out '+E(first),'This is the final check before the deposit is settled.',body,'<button type="button" class="mp-link" data-id="later">Not yet</button>'+(blocked?'':btn('ok','Sign out '+E(first),'good')));
    var ok=p.querySelector('[data-id=ok]'); if(ok){ ok.disabled=true; var chk=function(){ ok.disabled=!(p.querySelector('[data-c]').checked&&p.querySelector('[data-n]').value.trim().length>2); }; p.querySelector('[data-c]').addEventListener('change',chk); p.querySelector('[data-n]').addEventListener('input',chk); chk(); }
    wire(p,{ later:dismiss, ok:function(){ var nm=p.querySelector('[data-n]').value.trim(); closePop(); via(function(){ dpEvac(a,r==='caretaker'?'caretaker':'office'); }); var f=find(a); if(f&&f.t.moveOut){ f.t.moveOut.signedBy=nm; f.t.moveOut.signedAt=new Date().toISOString(); saveAll(); } } }); }
  /* 4. Pay the refund */
  function popRefund(x,s,name,first,a){ var method='M-Pesa', pay=s.refund>0;
    var body='<div class="mp-sum"><div><span>Deposit held</span><b>'+K(s.amt)+'</b></div>'+(s.ded?'<div class="neg"><span>Damage</span><b>- '+K(s.ded)+'</b></div>':'')+(s.ur?'<div class="neg"><span>Unpaid rent</span><b>- '+K(s.ur)+'</b></div>':'')+'<div class="tot"><span>'+(pay?E(first)+' gets back':'Refund')+'</span><b>'+K(s.refund)+'</b></div></div>'+(pay?'<div class="mp-lab">How was it paid?</div><div class="mp-chips">'+['M-Pesa','Cash','Bank'].map(function(m,i){ return '<button type="button" class="mp-chip'+(i===0?' on':'')+'" data-id="m'+i+'">'+m+'</button>'; }).join('')+'</div>':'');
    var p=shell(['KSh','teal'],pay?'Pay the refund':'Close out','Deposit report for '+E(name)+'.',body,'<button type="button" class="mp-link" data-id="pdf">Print statement</button><button type="button" class="mp-link" data-id="later">Later</button>'+btn('ok',pay?'Refund paid · '+K(s.refund):'Close out','good'));
    var m={ later:dismiss, pdf:function(){ try{ rfMoveOutPdf(x); }catch(e){} }, ok:function(){ closePop(); via(function(){ dpPaid(a); }); var f=find(a); if(f&&f.t.moveOut){ f.t.moveOut.refundMethod=method; saveAll(); } } };
    ['M-Pesa','Cash','Bank'].forEach(function(mm,i){ m['m'+i]=function(e,b){ method=mm; [].forEach.call(p.querySelectorAll('.mp-chip'),function(c){ c.classList.remove('on'); }); b.classList.add('on'); }; }); wire(p,m); }

  window.rfMoveFlow={ open:function(a,ten){ close(); var o=document.createElement('div'); o.id='mf-ov'; o.innerHTML='<div class="mf-ovc"><div class="mf-top"><button type="button" class="mf-back" onclick="rfMoveFlow.close()"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>Back to chat</button><span class="mf-live"><i></i>LIVE</span></div><div class="mf-slot" data-acct="'+E(a)+'" data-mode="full"'+(ten?' data-tenant="1"':'')+'></div></div>'; o.addEventListener('click',function(e){ if(e.target===o) close(); }); document.body.appendChild(o); requestAnimationFrame(function(){ o.classList.add('on'); }); document.addEventListener('keydown',key,true); if(!ten) startCtl(a); },
    close:close, scan:scan, _state:state, _find:find, _mount:mount };
  document.addEventListener('DOMContentLoaded',scan); setTimeout(scan,0);
})();

