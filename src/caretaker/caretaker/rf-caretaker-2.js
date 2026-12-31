/* Caretaker assistant (registers tenants + deposits) and the agent's notification bell */
(function(){
  var $=function(s,r){ return (r||document).querySelector(s); };
  var esc=function(x){ return String(x==null?'':x).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); };
  var money=function(n){ return 'KSh '+Math.round(Number(n)||0).toLocaleString('en-KE'); };
  var sess=function(){ return (typeof session!=='undefined'&&session)||null; };
  var role=function(){ var s=sess(); return s&&s.role; };
  var nm=function(x){ return String(x||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim(); };
  var title=function(x){ return String(x).toLowerCase().replace(/(^|\s|-)([a-z])/g,function(_,a,b){ return a+b.toUpperCase(); }); };
  var num=function(x){ return parseFloat(String(x).replace(/,/g,'')); };

  function toast(t){ var e=$('#rfx-toast'); if(!e){ e=document.createElement('div'); e.id='rfx-toast'; document.body.appendChild(e); } e.textContent=t; e.classList.add('on'); clearTimeout(e._t); e._t=setTimeout(function(){ e.classList.remove('on'); },5200); }
  function lsGet(){ try{ return JSON.parse(localStorage.getItem('rf_notifs')||'[]'); }catch(e){ return []; } }
  function lsSet(a){ try{ localStorage.setItem('rf_notifs',JSON.stringify(a.slice(0,100))); }catch(e){} }
  function ago(iso){ var s=Math.max(0,(Date.now()-new Date(iso).getTime())/1000); if(s<60) return 'just now'; if(s<3600) return Math.floor(s/60)+' min ago'; if(s<86400) return Math.floor(s/3600)+' hr ago'; return Math.floor(s/86400)+' day'+(s>=172800?'s':'')+' ago'; }

  /* ================= sending a notification (caretaker -> agent) ================= */
  window.rfNotify=async function(n){
    var s=sess(), item={id:'l'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),kind:n.kind,text:n.text,data:n.data||{},by_name:s&&s.name,by_role:s&&s.role,created_at:new Date().toISOString(),read_at:null,local:true}, cloud=false;
    try{ if(s&&s.cloud&&window.rfSupabase){ var sb=await rfSupabase(); var r=await sb.from('notifications').insert({kind:n.kind,text:n.text,data:n.data||{},by_name:s.name,by_role:s.role}); cloud=!r.error; if(r.error) console.warn('notify failed',r.error.message); } }catch(e){}
    if(!cloud){ var a=lsGet(); a.unshift(item); lsSet(a); }
    return cloud;
  };

  /* ================= the bell (agent + finance) ================= */
  var items=[], seen={}, first=true, timer=null, openPop=false; window.rfNotifItems=function(){ return items; };
  function viewer(){ var r=role(); return r==='agent'||r==='finance'||r==='landlord'; }
  async function fetchCloud(){
    var s=sess(); if(!(s&&s.cloud)||!window.rfSupabase) return [];
    try{ var sb=await rfSupabase(), r=await sb.from('notifications').select('*').order('created_at',{ascending:false}).limit(40); return r.error?[]:(r.data||[]); }catch(e){ return []; }
  }
  async function pull(){
    if(!viewer()) return;
    var c=await fetchCloud(), l=lsGet(), map={}; c.concat(l).forEach(function(n){ map[n.id]=n; });
//#if app
    items=Object.keys(map).map(function(k){ return map[k]; }).filter(function(n){ if(role()!=='landlord') return true; var ss=sess(); return /^(move_out|deposit|tenant_added|expense|pay_date)$/.test(n.kind||'')&&n.data&&n.data.landlordId&&ss&&n.data.landlordId===ss.landlordId; }).sort(function(a,b){ return new Date(b.created_at)-new Date(a.created_at); }).slice(0,40);
//#else
    items=Object.keys(map).map(function(k){ return map[k]; }).filter(function(n){ if(role()!=='landlord') return true; var ss=sess(); return /^(move_out|deposit|tenant_added|expense|payment|pay_date)$/.test(n.kind||'')&&n.data&&n.data.landlordId&&ss&&n.data.landlordId===ss.landlordId; }).sort(function(a,b){ return new Date(b.created_at)-new Date(a.created_at); }).slice(0,40);
//#endif
    var unread=items.filter(function(n){ return !n.read_at; }), fresh=unread.filter(function(n){ return !seen[n.id]; });
    items.forEach(function(n){ seen[n.id]=1; });
    if(first){ first=false; if(unread.length) toast(unread.length===1?unread[0].text:unread.length+' updates are waiting in your bell.'); }
    else if(fresh.length){ toast(fresh[0].text); bells().forEach(function(b){ b.classList.remove('ring'); void b.offsetWidth; b.classList.add('ring'); }); }
    paint();
  }
  function bellHTML(){ return '<svg viewBox="0 0 24 24"><path d="M6 17V11a6 6 0 1 1 12 0v6l1.6 2H4.4L6 17z"/><path d="M10 21h4"/></svg><span class="bd"></span>'; }
  function bells(){ return document.querySelectorAll('.rf-bell'); }
  function ensureBell(){
    if(!viewer()) return false; if(bells().length) return true;
    var host=$('.mobile-topbar'), av=host&&host.querySelector('.av-btn'), dav=$('.desktop-av'); if(!av) return false;
    var mk=function(extra){ var b=document.createElement('button'); b.type='button'; b.className='rf-bell'+(extra?' '+extra:''); b.setAttribute('aria-label','Updates'); b.innerHTML=bellHTML(); b.onclick=function(e){ e.stopPropagation(); togglePop(); }; return b; };
    host.insertBefore(mk(''),av);
    if(dav&&dav.parentNode) dav.parentNode.insertBefore(mk('desktop-bell'),dav);
    var p=document.createElement('div'); p.id='rfNot'; document.body.appendChild(p);
    document.addEventListener('click',function(e){ if(openPop&&!e.target.closest('#rfNot')&&!e.target.closest('.rf-bell')) togglePop(false); });
    return true;
  }
  function signN(){ try{ var w=window; return (w.rfTL&&w.rfTL.pending&&w.rfTL.pending())||0; }catch(e){ return 0; } }
  window.rfNotifRepaint=function(){ try{ paint(); }catch(e){} };
  function paint(){
    if(!ensureBell()) return; var sn=signN(); var un=items.filter(function(n){ return !n.read_at; }).length+(sn?1:0);
    bells().forEach(function(b){ b.classList.toggle('has',un>0); b.querySelector('.bd').textContent=un>9?'9+':un; });
    var p=$('#rfNot'); if(!p) return;
    p.innerHTML='<div class="nh"><b>Updates</b>'+(un?'<button type="button" id="rfNotAll">Mark all read</button>':'')+'</div>'
      +(sn?'<div class="ni un" data-signups="1"><span class="dot"></span><div class="nt">'+sn+(sn===1?' tenant is':' tenants are')+' waiting for your approval<small>Tenant sign-ups</small><button type="button" data-signups="1">Review</button></div></div>':'')+(items.length||sn?items.map(function(n){ var has=n.data&&n.data.acct; return '<div class="ni'+(n.read_at?'':' un')+'" data-id="'+esc(n.id)+'"><span class="dot"></span><div class="nt">'+esc(n.text)+'<small>'+esc(n.by_name||'')+(n.by_role?' ('+esc(n.by_role)+')':'')+' · '+ago(n.created_at)+'</small>'+(n.kind==='pay_date'&&n.data&&n.data.reqId&&!n.data.done?'<div class="ai-acts"><button type="button" data-pd="1" data-req="'+esc(n.data.reqId)+'">Accept</button> <button type="button" data-pd="0" data-req="'+esc(n.data.reqId)+'">Decline</button></div>':'')+(has?'<button type="button" data-v="'+esc(n.data.acct)+'">View tenant</button>':'')+'</div></div>'; }).join(''):'<div class="empty">Nothing yet. When a caretaker registers a tenant, you will see it here.</div>');
    var all=$('#rfNotAll'); if(all) all.onclick=function(){ markRead(items.filter(function(n){ return !n.read_at; }).map(function(n){ return n.id; })); };
    p.querySelectorAll('button[data-signups]').forEach(function(x){ x.onclick=function(){ togglePop(false); try{ rfTL.open(); }catch(e){} }; });
    p.querySelectorAll('button[data-pd]').forEach(function(x){ x.onclick=async function(){ var id=x.closest('.ni').dataset.id, ok=x.dataset.pd==='1'; x.disabled=true; var r=window.rfDateReqs?await rfDateReqs.decide(x.dataset.req,ok,''):{error:'Not ready'}; if(r.error){ toast(r.error); if(/Already/.test(r.error)){ markRead([id]); items.forEach(function(n){ if(n.id===id) n.data.done=1; }); } x.disabled=false; return; } items.forEach(function(n){ if(n.id===id) n.data.done=1; }); markRead([id]); toast(ok?'Accepted. The tenant is told and it is saved as a promise to pay.':'Declined. The tenant is told.'); paint(); }; });
    p.querySelectorAll('button[data-v]').forEach(function(x){ x.onclick=function(){ var id=x.closest('.ni').dataset.id; markRead([id]); togglePop(false); try{ showTenantHistory(x.dataset.v); }catch(e){} }; });
  }
  function togglePop(force){ openPop=force===undefined?!openPop:force; var p=$('#rfNot'); if(p) p.classList.toggle('on',openPop); if(openPop) paint(); }
  async function markRead(ids){
    if(!ids.length) return; var now=new Date().toISOString(), cloudIds=[], l=lsGet(), ch=false;
    items.forEach(function(n){ if(ids.indexOf(n.id)>=0) n.read_at=now; });
    l.forEach(function(n){ if(ids.indexOf(n.id)>=0){ n.read_at=now; ch=true; } }); if(ch) lsSet(l);
    ids.forEach(function(i){ if(!/^l[0-9a-z]+$/.test(i)||i.length>14) cloudIds.push(i); });
    paint();
    var cl=ids.filter(function(i){ return !l.some(function(n){ return n.id===i; }); });
    if(cl.length&&window.rfSupabase){ try{ var sb=await rfSupabase(); await sb.from('notifications').update({read_at:now}).in('id',cl); }catch(e){} }
  }
  function start(){ if(!viewer()){ stop(); return; } first=true; seen={}; items=[]; pull(); clearInterval(timer); timer=setInterval(function(){ if(!document.hidden) pull(); },15000); }
  function stop(){ clearInterval(timer); timer=null; bells().forEach(function(b){ b.remove(); }); var p=$('#rfNot'); if(p) p.remove(); items=[]; openPop=false; }
  var _enter=window.enterApp; if(typeof _enter==='function') window.enterApp=function(){ var r=_enter.apply(this,arguments); setTimeout(start,400); return r; };
  var _out=window.signOut; if(typeof _out==='function') window.signOut=function(){ stop(); return _out.apply(this,arguments); };
  document.addEventListener('visibilitychange',function(){ if(!document.hidden&&viewer()) pull(); });
  if(sess()) setTimeout(start,1200);

  /* ================= caretaker assistant: register a tenant + deposit ================= */
  var pend=null, last=null;
  function say(text,cls,acts){
    var box=$('#ai-msgs'); if(!box) return; var m=document.createElement('div'); m.className='ai-m '+(cls||'bot'); m.textContent=text;
    if(acts&&acts.length){ var a=document.createElement('div'); a.className='ai-acts'; acts.forEach(function(x){ var b=document.createElement('button'); b.className='ai-act'; b.textContent=x.label; b.onclick=function(){ a.remove(); x.fn(); }; a.appendChild(b); }); m.appendChild(a); }
    box.appendChild(m); box.scrollTop=box.scrollHeight; return m;
  }
  function myLandlord(){ var s=sess(); if(!s) return null; return DATA.landlords.find(function(l){ return l.id===s.landlordId; })||(DATA.landlords.length===1?DATA.landlords[0]:null); }
  var ENTRY=/^(?:please\s+|can you\s+|i want to\s+|i need to\s+|let'?s\s+)?(?:add|register|enrol|enroll|onboard|enter|create|sign up|new)\b(?:.*\btenant\b|\s+[A-Za-z])|^new tenant\b/i;
  function wants(t){ if(pend) return true; if(/^(?:register|add|new)\s+(?:a\s+)?(?:new\s+)?(?:landlord|plot|expense|payment)\b/i.test(t)) return false; return ENTRY.test(t); }
  function parse(text,ask,L){
    var o={}, t=' '+text.replace(/\s+/g,' ').trim()+' ', m;
    if(ask==='name'&&!/\d/.test(text)&&text.length<60){ o.name=title(text.replace(/[^A-Za-z .'-]/g,'').trim()); return o; }
    if(ask==='unit'&&(m=text.trim().match(/^(?:unit|house|room)?\s*([A-Za-z]?-?\d+[A-Za-z]?|[A-Za-z]-?\d+)$/i))){ o.unit=m[1].toUpperCase(); return o; }
    if((ask==='rent'||ask==='deposit')&&(m=text.trim().match(/^(?:ksh\.?|kes)?\s*([\d][\d,]*)\s*(?:ksh|kes|\/=|bob)?$/i))){ o[ask]=num(m[1]); return o; }
    if(ask==='deposit'&&/^\s*(none|no|nil|zero|nothing|0|no deposit)\s*$/i.test(text)){ o.deposit=0; return o; }
    if((m=t.match(/\b(0[17]\d{8}|\+?254[17]\d{8})\b/))){ o.phone=m[1]; t=t.replace(m[0],' '); }
    if(/\bno deposit\b|\bwithout (?:a )?deposit\b|\bdeposit\s*(?:is\s+|of\s+)?(?:zero|nil|none|0)\b/i.test(t)){ o.deposit=0; t=t.replace(/\bno deposit\b|\bwithout (?:a )?deposit\b|\bdeposit\s*(?:is\s+|of\s+)?(?:zero|nil|none|0)\b/i,' '); }
    else if((m=t.match(/\bdeposit\s*(?:of|is|paid|was|:|=|-)?\s*(?:ksh\.?|kes|shillings)?\s*(\d[\d,]*)/i))||(m=t.match(/(\d[\d,]*)\s*(?:ksh|kes)?\s*(?:as\s+|for\s+)?(?:the\s+)?deposit\b/i))){ o.deposit=num(m[1]); t=t.replace(m[0],' '); }
    if((m=t.match(/\brent\s*(?:of|is|:|=|-)?\s*(?:ksh\.?|kes|shillings)?\s*(\d[\d,]*)/i))||(m=t.match(/(\d[\d,]*)\s*(?:ksh|kes)?\s*(?:per month|a month|monthly|pm|\/month|\/mo)\b/i))){ o.rent=num(m[1]); t=t.replace(m[0],' '); }
    if((m=t.match(/\b(?:unit|house|room|door|apt|apartment|flat)\s*(?:number|no\.?|#|:)?\s*([A-Za-z]?-?\d+[A-Za-z]?|[A-Za-z]-?\d+)\b/i))){ o.unit=m[1].toUpperCase(); t=t.replace(m[0],' '); }
    (L.plots||[]).forEach(function(p){ var pn=nm(p.name); if(pn.length>2&&(' '+nm(t)+' ').indexOf(' '+pn+' ')>=0) o.plot=p; });
    /* comma form: "Jane Wanjiku, B3, 12000, 12000" */
    var parts=text.split(/\s*,\s*/);
    if(parts.length>=3&&o.rent==null&&o.unit==null&&!/\b(rent|unit|deposit)\b/i.test(text)){
      var nums=parts.slice(1).filter(function(x){ return /^[\d.]+$/.test(x.replace(/[,\s]|ksh|kes/gi,'')); }), un=parts.slice(1).find(function(x){ return /^[A-Za-z]?-?\d+[A-Za-z]?$/.test(x.trim())&&/[A-Za-z]/.test(x)||/^[A-Za-z]-?\d+$/.test(x.trim()); });
      var nm0=parts[0].replace(/^(?:please\s+)?(?:add|register|enrol|enroll|onboard|enter|create|new)\s+(?:a\s+)?(?:new\s+)?(?:tenant\s+)?/i,'').trim();
      if(un){ o.unit=un.trim().toUpperCase(); }
      if(nums.length){ o.rent=num(nums[0].replace(/[^\d.,]/g,'')); if(nums[1]!=null) o.deposit=num(nums[1].replace(/[^\d.,]/g,'')); }
      if(nm0) o.name=title(nm0.replace(/[^A-Za-z .'-]/g,'').trim());
      return o;
    }
    var src=t.replace(/^\s*(?:please\s+|can you\s+|i want to\s+|i need to\s+|let'?s\s+)?(?:add|register|enrol|enroll|onboard|enter|create|sign up|new)\s+(?:a\s+)?(?:new\s+)?(?:tenant\s+)?(?:called\s+|named\s+)?/i,'');
    var cut=src.search(/\b(?:unit|house|room|rent|deposit|phone|plot|tel|mobile|with|paid|pays|for|at|in|under)\b|[,\d]/i), nmv=(cut>=0?src.slice(0,cut):src).replace(/[^A-Za-z .'-]/g,' ').replace(/\s+/g,' ').trim();
    if(nmv&&!/^(a|the|tenant|new)$/i.test(nmv)) o.name=title(nmv);
    return o;
  }
  function ask(slot,q,acts){ pend.ask=slot; say(q,'bot',acts); }
  function nextStep(){
    var L=myLandlord(), f=pend.f, first=f.name?f.name.split(' ')[0]:'';
    if(!f.name) return ask('name',"Sure. What is the tenant's full name?");
    if(!f.unit) return ask('unit','Which unit or house is '+first+' taking? For example B3.');
    var dup=L.tenants.find(function(t){ return String(t.unit).toUpperCase()===f.unit; });
    if(dup){ delete f.unit; return ask('unit','Unit '+dup.unit+' is already taken by '+dup.name+'. Which other unit is '+first+' taking?'); }
    if(!(f.rent>0)){ delete f.rent; return ask('rent','What is '+first+"'s monthly rent?"); }
    if(f.rent>5000000){ delete f.rent; return ask('rent','That rent looks too high. What is '+first+"'s monthly rent in KSh?"); }
    if(f.deposit==null) return ask('deposit','How much deposit did '+first+' pay? Say 0 if none.');
    if(L.plots.length>1&&!f.plot) return ask('plot','Which plot is '+first+' on?',L.plots.map(function(p){ return {label:p.name,fn:function(){ say(p.name,'me'); pend.f.plot=p; nextStep(); }}; }));
    finish();
  }
  function finish(){
    var L=myLandlord(), f=pend.f, s=sess(); pend=null;
    var sur=nm(L.name).split(' ').pop().slice(0,3).toUpperCase(), acct=(window.rfUnitAcct&&rfUnitAcct(L,f.unit))||(f.unit||String(L.tenants.length+1))+'-'+sur, n=2, base=acct;
    var _k=function(a){ return String(a).toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/O/g,'0').replace(/I/g,'1'); }; acct=String(acct).trim().toUpperCase().replace(/\s+/g,''); base=acct; while(rfAcctUsed(acct,L,f.unit)) acct=base+'-'+(n++);
    var plot=f.plot||(L.plots&&L.plots[0])||{};
    var t={name:f.name,unit:f.unit,plot:plot.id,acct:acct,rent:f.rent,paid:0,status:'overdue',due:5,phone:f.phone||'',history:[],
      deposit:{amount:f.deposit,deductions:[],arrears:false,paidOn:new Date().toISOString().slice(0,10)},
      addedBy:{role:'caretaker',name:(s&&s.name)||'Caretaker',at:Date.now()}};
    L.tenants.push(t); last={L:L,t:t};
    try{ rfSaveData(); }catch(e){}
    var nv=document.querySelector('#navItems .nav-item.active'); if(nv) nv.click();
    var depTxt=f.deposit>0?'deposit '+money(f.deposit):'no deposit';
    rfNotify({kind:'tenant_added',text:((s&&s.name)||'The caretaker')+' registered a new tenant: '+t.name+', unit '+t.unit+' ('+L.name+'), rent '+money(t.rent)+', '+depTxt+'.',data:{acct:t.acct,landlordId:L.id,name:t.name,unit:t.unit,rent:t.rent,deposit:f.deposit}}).then(function(cloud){
      say(cloud||!(s&&s.cloud)?'The agent has been notified.':'Saved here. I could not reach the agent just now, but the tenant is on your list and will sync when you are online.','bot');
    });
    say('Registered '+t.name+' in unit '+t.unit+' under '+L.name+'. Rent '+money(t.rent)+', '+depTxt+' recorded. Account number '+t.acct+'.','bot',[
      {label:'Undo',fn:undo},{label:'Register another',fn:function(){ say('Register another tenant','me'); pend={f:{},ask:null}; nextStep(); }}]);
  }
  function undo(){
    if(!last) return; var s=sess(), i=last.L.tenants.indexOf(last.t); if(i<0){ say('That tenant is already gone.','bot'); return; }
    last.L.tenants.splice(i,1); try{ rfSaveData(); }catch(e){} var nv=document.querySelector('#navItems .nav-item.active'); if(nv) nv.click();
    rfNotify({kind:'tenant_removed',text:((s&&s.name)||'The caretaker')+' undid the registration of '+last.t.name+' (unit '+last.t.unit+').',data:{}});
    say('Undone. '+last.t.name+' was removed and the agent was told.','bot'); last=null;
  }
  function handle(text){
    var L=myLandlord(); if(!L){ say('I cannot find the property you look after. Ask the agent to link your account to a landlord.','bot'); pend=null; return; }
    if(pend&&/^(cancel|stop|never ?mind|forget it|no)$/i.test(text.trim())){ pend=null; say('Okay, I cancelled that registration.','bot'); return; }
    var fresh=!pend; if(!pend) pend={f:{},ask:null};
    var o=parse(text,fresh?null:pend.ask,L); Object.keys(o).forEach(function(k){ if(o[k]!=null&&o[k]!=='') pend.f[k]=o[k]; });
    if(!fresh&&pend.ask&&o[pend.ask]==null&&!Object.keys(o).length){ say('I did not catch that. '+({name:"Please type the tenant's name.",unit:'Type the unit, for example B3.',rent:'Type the monthly rent as a number, for example 9500.',deposit:'Type the deposit as a number, or 0 if none.',plot:'Pick a plot from the buttons.'}[pend.ask]||''),'bot'); return; }
    nextStep();
  }
  function go(e,inp){
    if(role()!=='caretaker'||!inp) return; var t=(inp.value||'').trim(); if(!t||!wants(t)) return;
    e.stopImmediatePropagation(); e.preventDefault(); inp.value=''; say(t,'me'); try{ handle(t); }catch(x){ console.warn(x); say('Sorry, something went wrong. Try again.','bot'); pend=null; }
  }
  window.addEventListener('keydown',function(e){ if(e.key!=='Enter') return; var inp=$('#ai-in'); if(inp&&e.target===inp) go(e,inp); },true);
  window.addEventListener('click',function(e){ var b=e.target&&e.target.closest&&e.target.closest('#ai-send'); if(b) go(e,$('#ai-in')); },true);
  /* suggestion chips that make sense for a caretaker */
  new MutationObserver(function(){ var c=$('#ai-chips'); if(!c||role()!=='caretaker'||c.dataset.ct) return; c.dataset.ct='1'; c.innerHTML='';
    [['Register a new tenant',function(){ say('Register a new tenant','me'); pend={f:{},ask:null}; nextStep(); }],['Who hasn’t paid?',null],['How much is collected?',null]].forEach(function(x){ var b=document.createElement('button'); b.textContent=x[0]; b.onclick=x[1]||function(){ var i=$('#ai-in'); i.value=x[0]; $('#ai-send').click(); }; c.appendChild(b); });
  }).observe(document.body,{childList:true,subtree:true});

  /* ================= agent: create a caretaker login ================= */
  function genPass(){ var a='abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789', s=''; var r=crypto.getRandomValues(new Uint8Array(10)); for(var i=0;i<10;i++) s+=a[r[i]%a.length]; return s; }
  function modal(html){ var b=document.createElement('div'); b.className='rfx-back'; b.innerHTML='<div class="rfx" role="dialog" aria-modal="true">'+html+'</div>'; document.body.appendChild(b); requestAnimationFrame(function(){ b.classList.add('on'); }); b.close=function(){ b.classList.remove('on'); setTimeout(function(){ b.remove(); },260); }; b.addEventListener('mousedown',function(e){ if(e.target===b) b.close(); }); return b; }
  window.rfAddCaretaker=function(preLandlord){
    if(!DATA.landlords.length){ toast('Add a landlord first.'); return; }
    var pw=genPass();
    var m=modal('<h3>Add a caretaker</h3><p>Creates a login for the caretaker. They sign in on their own phone and only see this landlord\'s property.</p>'
      +'<label>Landlord</label><select id="ct-ll">'+DATA.landlords.map(function(l){ return '<option value="'+esc(l.id)+'"'+(l.id===preLandlord?' selected':'')+'>'+esc(l.name)+'</option>'; }).join('')+'</select>'
      +'<label>Caretaker\'s name</label><input id="ct-name" placeholder="e.g. Peter Otieno" autocomplete="off">'
      +'<label>Email (their login)</label><input id="ct-email" type="email" placeholder="peter@example.com" autocomplete="off">'
      +'<label>Password</label><input id="ct-pw" value="'+pw+'" autocomplete="off">'
      +'<div class="em" id="ct-msg" role="alert"></div><div class="row"><button class="bt g" id="ct-x" type="button">Cancel</button><button class="bt" id="ct-go" type="button">Create login</button></div>');
    var msg=function(t){ $('#ct-msg',m).textContent=t||''; };
    $('#ct-x',m).onclick=m.close; setTimeout(function(){ $('#ct-name',m).focus(); },150);
    $('#ct-go',m).onclick=async function(){
      var lid=$('#ct-ll',m).value, name=$('#ct-name',m).value.trim(), email=$('#ct-email',m).value.trim().toLowerCase(), pass=$('#ct-pw',m).value;
      if(!name){ msg('Enter the caretaker\'s name.'); return; }
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)){ msg('Enter a valid email address.'); return; }
      if(pass.length<8){ msg('The password needs at least 8 characters.'); return; }
//#if app
      var s=sess(); if(!(s&&s.cloud)||!window.rfSupabase||!window.rfCtx||!rfCtx()){ msg('Caretaker logins need your online (Supabase) account. Sign in with your agent email first.'); return; }
//#else
      var s=sess(); if(!(s&&s.cloud)||!window.rfSupabase||!window.rfCtx||!rfCtx()){ msg('Caretaker logins need your online account. Sign in with your landlord email first.'); return; }
//#endif
      var b=$('#ct-go',m); b.disabled=true; b.textContent='Creating…'; msg('');
      try{
        var sb=await rfSupabase(), r=await sb.functions.invoke('invite-user',{body:{email:email,password:pass,name:name,role:'caretaker',landlord_id:rfCtx().pre+lid}});
        if(r.error){ var em=''; try{ var j=await r.error.context.json(); em=j.error; }catch(x){} throw new Error(em||'Could not reach the server. Check that the invite-user function is deployed.'); }
        var L=DATA.landlords.find(function(l){ return l.id===lid; }), link=location.origin+location.pathname;
        var txt='Hello '+name.split(' ')[0]+', your RentFlow caretaker login for '+L.name+':\nEmail: '+email+'\nPassword: '+pass+'\nOpen: '+link+'\nPlease change nothing, just sign in. You can register new tenants by chatting with the assistant.';
        m.querySelector('.rfx').innerHTML='<h3>Caretaker login created</h3><p>Share these details with '+esc(name)+'. The password is shown only now.</p><div class="cred"><b>Email</b> '+esc(email)+'<br><b>Password</b> '+esc(pass)+'<br><b>Landlord</b> '+esc(L.name)+'</div><div class="row"><button class="bt g" id="ct-cp" type="button">Copy</button><button class="bt" id="ct-wa" type="button">Send on WhatsApp</button></div><div class="row"><button class="bt g" id="ct-d" type="button" style="flex:1">Done</button></div>';
        $('#ct-cp',m).onclick=function(){ try{ navigator.clipboard.writeText(txt); toast('Copied'); }catch(x){ toast('Copy failed'); } };
        $('#ct-wa',m).onclick=function(){ window.open('https://wa.me/?text='+encodeURIComponent(txt),'_blank'); };
        $('#ct-d',m).onclick=m.close;
      }catch(e){ msg(String(e.message||e)); b.disabled=false; b.textContent='Create login'; }
    };
  };
  var oldLl=window.renderAgentLandlords;
  if(typeof oldLl==='function') window.renderAgentLandlords=function(){
    var r=oldLl.apply(this,arguments); if(role()!=='agent') return r;
    var host=document.querySelector('#main .ll-actions')||document.querySelector('#main .topline');
    if(host&&!host.querySelector('.rf-add-ct')) host.insertAdjacentHTML('beforeend','<button class="rf-btn rf-add-ct" onclick="rfAddCaretaker()">Add caretaker</button>');
    return r;
  };
})();
