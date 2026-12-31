/* Supabase backend: sign-in, sign-up, session, and cloud save/load of all data */
(function(){
  var URL='https://sfzazesdhenglyrgciij.supabase.co', KEY='sb_publishable_nbbAR2e6Y4H3evU3BsGoew_IzdGliKx';
  window.RF_SUPABASE={url:URL,key:KEY};
  /* AI endpoints live on the same site (worker/index.js); same shape as supabase functions.invoke */
  window.rfApi=async function(name,body){
    if(body&&body.body&&typeof body.body==='object') body=body.body;
    var ws=[window]; try{ var w0=window; while(w0.parent&&w0.parent!==w0&&ws.length<6){ w0=w0.parent; ws.push(w0); } }catch(e){}
    async function token(refresh){ for(var wi=0;wi<ws.length;wi++){ try{ var c=ws[wi].rfSupabase&&await ws[wi].rfSupabase(); if(!c) continue; var d=refresh?(await c.auth.refreshSession()).data:(await c.auth.getSession()).data; if(d&&d.session&&d.session.access_token) return d.session.access_token; }catch(e){} } return ''; }
    async function send(tok){ var r=await fetch('/api/'+name,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify(body||{})}); var d=null; try{ d=await r.json(); }catch(e){} return {r:r,d:d}; }
    try{
      var tok=await token(false);
      if(!tok) return {data:null,error:new Error('This page cannot find your cloud sign-in. Sign out, sign in again, then retry.')};
      var x=await send(tok);
      if(x.r.status===401){ var t2=await token(true); if(t2&&t2!==tok) x=await send(t2); }
      return x.r.ok?{data:x.d,error:null}:{data:null,error:new Error((x.d&&x.d.error)||('HTTP '+x.r.status))};
    }catch(e){ return {data:null,error:e}; } };
  var LOCAL=!!window.RF_LOCAL_AUTH;
  var recoveryBack=/type=recovery/.test(location.hash), oauthBack=!recoveryBack&&/[?&]code=|access_token=|error_description=/.test(location.search+location.hash), sb=null, ctx=null, ready=false, busy=false, last={}, lastAll='', lastSet='', failUntil=0, libP=null;
  function omit(o,keys){ var r={}; for(var k in o) if(keys.indexOf(k)<0) r[k]=o[k]; return r; }
  function $(id){ return document.getElementById(id); }
  function lsSet(k,v){ try{ if(v===null) localStorage.removeItem(k); else localStorage.setItem(k,v); }catch(e){} }

  libP=LOCAL?Promise.reject(new Error('local sign-in')):new Promise(function(res,rej){
    if(window.supabase&&window.supabase.createClient) return res();
    var s=document.createElement('script'); s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js';
    s.onload=res; s.onerror=function(){ rej(new Error('lib')); }; document.head.appendChild(s);
  }).then(function(){
    sb=window.supabase.createClient(URL,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  });
//#if portal
  libP.catch(function(){});
//#endif

  /* ---------- app data <-> database rows ---------- */
  function toRows(L,li){
    var pre=ctx.pre, K=function(x){ return pre+x; }, ag=ctx.agency, lid=K(L.id), used={};
    var landlord={id:lid,agency_id:ag,name:L.name,commission_rate:L.commissionRate,caretaker_rate:L.caretakerRate,
      extra:Object.assign(omit(L,['id','name','plots','commissionRate','caretakerRate','expenses','tenants']),{_i:li})};
    var vac={}; try{ if(window.rfUnitRows&&ctx.role!=='caretaker') rfUnitRows(L).forEach(function(r){ if(!r.tenant&&r.plot){ (vac[r.plot]=vac[r.plot]||[]).push({unit:r.unit,acct:r.acct}); } }); }catch(e){}
    var plots=(L.plots||[]).map(function(p,i){ var ex=Object.assign(omit(p,['id','name','houses']),{_i:i}); if(ctx.role!=='caretaker') ex.vacant=vac[p.id]||[]; return {id:K(p.id),agency_id:ag,landlord_id:lid,name:p.name,houses:p.houses||0,extra:ex}; });
    var tenants=(L.tenants||[]).map(function(t,i){
      var id=K(L.id+':'+(t.id||t.acct||t.unit||('t'+i))); if(used[id]) id+='#'+i; used[id]=1;
      return {id:id,agency_id:ag,landlord_id:lid,plot_id:t.plot?K(t.plot):null,name:t.name,unit:t.unit,acct:t.acct==null?null:String(t.acct),rent:Number(t.rent)||0,
        extra:Object.assign(omit(t,['name','unit','acct','rent','plot']),{_i:i})};
    });
//#if app
    var expenses=(L.expenses||[]).map(function(e,i){ return {id:K(e.id||(L.id+':e'+i)),agency_id:ag,landlord_id:lid,label:e.label,amount:Number(e.amount)||0,extra:Object.assign(omit(e,['id','label','amount','photo']),{_i:i})}; });
//#else
    var expenses=(L.expenses||[]).concat(L.pendingExp||[]).map(function(e,i){ return {id:K(e.id||(L.id+':e'+i)),agency_id:ag,landlord_id:lid,label:e.label,amount:Number(e.amount)||0,extra:Object.assign(omit(e,['id','label','amount','photo']),{_i:i})}; });
//#endif
    return {landlord:landlord,plots:plots,tenants:tenants,expenses:expenses};
  }
  function fromRows(lr,pr,tr,er){
    var pre=ctx.pre, s=function(x){ return x==null?x:String(x).slice(pre.length); };
    var byI=function(a,b){ return ((a.extra||{})._i||0)-((b.extra||{})._i||0); };
    var out=lr.slice().sort(byI).map(function(r){
//#if app
      var L={id:s(r.id),name:r.name,plots:[],commissionRate:(Number(r.commission_rate)>0?Number(r.commission_rate):0.1),caretakerRate:Number(r.caretaker_rate),expenses:[],tenants:[]};
      Object.assign(L,omit(r.extra||{},['_i'])); L.plots=[]; L.expenses=[]; L.tenants=[]; return L;
//#else
      var L={id:s(r.id),name:r.name,plots:[],commissionRate:0,caretakerRate:Number(r.caretaker_rate),expenses:[],tenants:[]};
      Object.assign(L,omit(r.extra||{},['_i'])); L.plots=[]; L.expenses=[]; L.pendingExp=[]; L.tenants=[]; return L;
//#endif
    });
    var map={}; out.forEach(function(L){ map[L.id]=L; });
    pr.slice().sort(byI).forEach(function(r){ var L=map[s(r.landlord_id)]; if(L) L.plots.push(Object.assign({id:s(r.id),name:r.name,houses:r.houses||0},omit(r.extra||{},['_i']))); });
    tr.slice().sort(byI).forEach(function(r){ var L=map[s(r.landlord_id)]; if(!L) return;
      var t={name:r.name,unit:r.unit,rent:Number(r.rent)}; if(r.acct!=null) t.acct=r.acct; if(r.plot_id!=null) t.plot=s(r.plot_id);
      L.tenants.push(Object.assign(t,omit(r.extra||{},['_i']))); });
//#if app
    er.slice().sort(byI).forEach(function(r){ var L=map[s(r.landlord_id)]; if(L) L.expenses.push(Object.assign({id:s(r.id),label:r.label,amount:Number(r.amount)},omit(r.extra||{},['_i']))); });
//#else
    er.slice().sort(byI).forEach(function(r){ var L=map[s(r.landlord_id)]; if(!L) return; var ex=Object.assign({id:s(r.id),label:r.label,amount:Number(r.amount)},omit(r.extra||{},['_i'])); (ex.status==='pending'||ex.status==='rejected'?L.pendingExp:L.expenses).push(ex); });
//#endif
    return out;
  }
  async function fetchAll(t){
    var all=[], from=0;
    for(;;){
      var r=await sb.from(t).select('*').order('id').range(from,from+999);
      if(r.error) throw r.error; all=all.concat(r.data||[]); if(!r.data||r.data.length<1000) break; from+=1000;
    }
    return all;
  }
  function idsOf(rows){ return {plots:rows.plots.map(function(x){return x.id;}),tenants:rows.tenants.map(function(x){return x.id;}),expenses:rows.expenses.map(function(x){return x.id;})}; }
  function snapshotLast(){
    last={}; DATA.landlords.forEach(function(L,i){ var rows=toRows(L,i); last[L.id]={sig:JSON.stringify(rows),ids:idsOf(rows)}; });
    lastAll=JSON.stringify(DATA.landlords); lastSet=JSON.stringify(SET);
  }

  /* ---------- load everything for the signed-in user ---------- */
  async function loadCloud(uid){
//#if portal
    /* start everything at once (RLS already limits each query to this user's workspace): one round trip instead of three */
    var soft=function(pr){ return pr.catch(function(){ return null; }); };
    var pAg=soft(sb.from('agencies').select('*').limit(1).then(function(r){ return r; }));
    var pAll=[soft(fetchAll('landlords')),soft(fetchAll('plots')),soft(fetchAll('tenants')),soft(fetchAll('expenses'))];
//#endif
    var p=await sb.from('profiles').select('*').eq('id',uid).single(); if(p.error) throw p.error;
    var prof=p.data;
    if(prof.role==='tenant'){
      var tp=await sb.rpc('tenant_portal'); if(tp.error) throw tp.error;
      ctx={uid:uid,agency:null,role:'tenant',pre:'',name:prof.name};
      if(tp.data){ ctx.agencyName=(tp.data.agency||{}).name||''; return {tenant:true,prof:prof,portal:tp.data}; }
      var ap=await sb.rpc('my_application');
      if(ap.data&&ap.data.status==='pending') return {pending:ap.data,prof:prof};
      if(ap.data&&ap.data.status==='rejected') return {err:'Your request for unit '+ap.data.unit+' was not accepted. Please contact the caretaker.'};
      return {err:'Your tenant account is not linked to a unit yet. Open the link your caretaker sent you.'};
    }
//#if app
    if(!prof.agency_id) return {err:'Your account is waiting for access. Ask your agent to add you.'};
//#else
    if(!prof.agency_id) return {err:'Your account is not linked to a workspace yet. Ask your landlord for the caretaker code.'};
//#endif
//#if app
    var a=await sb.from('agencies').select('*').eq('id',prof.agency_id).single(); if(a.error) throw a.error;
//#else
    var a0=await pAg, a={data:a0&&a0.data&&a0.data[0],error:a0&&a0.error};
    if(!a.data||a.data.id!==prof.agency_id){ a=await sb.from('agencies').select('*').eq('id',prof.agency_id).single(); }
    if(a.error||!a.data) throw (a.error||new Error('workspace not found'));
//#endif
    ctx={uid:uid,agency:prof.agency_id,role:prof.role,pre:String(prof.agency_id).slice(0,8)+':',name:prof.name,agencyName:a.data.name,landlord:prof.landlord_id};
//#if app
    var res=await Promise.all([fetchAll('landlords'),fetchAll('plots'),fetchAll('tenants'),fetchAll('expenses')]);
//#else
    var res=await Promise.all(pAll);
    if(res.some(function(x){return x===null;})) res=await Promise.all([fetchAll('landlords'),fetchAll('plots'),fetchAll('tenants'),fetchAll('expenses')]);
//#endif
    return {prof:prof,agency:a.data,data:fromRows(res[0],res[1],res[2],res[3])};
  }
  /* every plot gets its own tenant link (a random token); caretakers never make them */
  function ensureTokens(){
    try{ if(!ctx||ctx.role==='caretaker') return false; var ch=false;
      DATA.landlords.forEach(function(L){ (L.plots||[]).forEach(function(p){ if(!p.token){ var a=new Uint8Array(9); crypto.getRandomValues(a); p.token=Array.prototype.map.call(a,function(b){ return (b%36).toString(36); }).join('')+Date.now().toString(36).slice(-3); ch=true; } }); });
      return ch; }catch(e){ return false; }
  }
  function applyData(r){
    var seed=false;
    /* demo mode: the sample set is shown from memory only. It is never saved to the cloud and never mixed with real records. */
    window.__RF_NOSYNC=false;
    if(window.RF_DEMO&&ctx.role==='agent'){ DATA.landlords=JSON.parse(window.__RF_DEMO||'[]'); window.__RF_NOSYNC=true; try{ ensureTokens(); }catch(e){} return true; }
    if(r.data.length){ DATA.landlords=r.data; }
    else if(ctx.role==='agent'){ DATA.landlords=JSON.parse(window.__RF_DEMO||'[]'); seed=true; }
    else if(ctx.role==='landlord'&&!ctx.landlord){
      /* a landlord who registered on their own starts with an empty book of their own */
      var nid='l'+Date.now().toString(36);
      DATA.landlords=[{id:nid,name:ctx.name||'My properties',commissionRate:0,caretakerRate:0,paybill:'',phone:'',plots:[],tenants:[],expenses:[],pendingExp:[]}];
      ctx.landlord=ctx.pre+nid; seed=true;
    }
    else return false;
    var st=(r.agency&&r.agency.settings)||{};
    try{ for(var k in SET_DEF){ if(st[k]) Object.assign(SET[k],st[k]); } setSave(); }catch(e){}
    if(seed){ last={}; lastAll=''; lastSet=''; } else snapshotLast();
    lastSet=seed?'':JSON.stringify(SET);
    ensureTokens();
    try{ rfSaveData(); }catch(e){}
    return true;
  }
  function rerender(){ var a=document.querySelector('#navItems .nav-item.active'); if(a) a.click(); else if(session) enterApp(); }
  function buildSession(){
    var L=ctx.landlord?String(ctx.landlord).slice(ctx.pre.length):null;
    return {role:ctx.role,name:ctx.name,email:ctx.email||'',phone:'',agencyName:ctx.agencyName||'',landlordId:L,cloud:true};
  }

  if(!LOCAL) window.rfSupabase=function(){ return libP.then(function(){ return sb; }); };
  window.rfCtx=function(){ return ctx; };
  window.rfFinishLogin=function(u,e){ return finishLogin(u,e,false); };

  /* ---------- sign in / register ---------- */
  function setBusy(on){
    var b=$('authBtn'); if(!b) return; b.disabled=!!on; b.style.opacity=on?'.7':''; 
    setT(b,on?'Please wait…':(authMode==='signup'?'Register':'Log in'));
  }
  function friendly(e){
    var m=String((e&&e.message)||e||'');
    if(/invalid login/i.test(m)) return 'Wrong email or password.';
    if(/already registered|already exists/i.test(m)) return 'An account with that email already exists. Log in instead.';
    if(/password/i.test(m)&&/(least|short|weak)/i.test(m)) return 'Use a stronger password (at least 8 characters).';
    if(/rate limit|too many/i.test(m)) return 'Too many attempts. Wait a minute and try again.';
    if(/fetch|network|lib|failed/i.test(m)) return 'Could not reach the server. Check your connection and try again.';
    return m||'Something went wrong. Try again.';
  }
  async function finishLogin(user,email,fromBoot){
    var jn=null; try{ jn=JSON.parse(localStorage.getItem('rf_join')||'null'); }catch(e){}
    if(jn&&jn.token){
      try{ localStorage.removeItem('rf_join'); }catch(e){}
      var ar=await sb.rpc('tenant_apply',{p_token:jn.token,p_unit:jn.unit,p_name:jn.name||'',p_phone:jn.phone||''});
      var av=ar.data||{}; if(ar.error||av.error){ try{ await sb.auth.signOut(); }catch(e){} ctx=null; showAuthError((ar.error&&ar.error.message)||av.error); return false; }
    }
    var r=await loadCloud(user.id);
    if(r.pending){ ctx.email=email; if(window.rfTenantPending) window.rfTenantPending(r.pending,user,email); return true; }
    if(r.err){ try{ await sb.auth.signOut(); }catch(e){} ctx=null; showAuthError(r.err); return false; }
    ctx.email=email;
    if(r.tenant){
      if(window.rfPortalSet) window.rfPortalSet(r.portal);
      session={role:'tenant',name:ctx.name,email:email,phone:'',agencyName:ctx.agencyName||'',landlordId:null,cloud:true};
      lsSet('rf_session',JSON.stringify(session)); ready=false;
      try{ enterApp(); }catch(e){ console.warn(e); }
      return true;
    }
    var before=fromBoot?JSON.stringify(DATA.landlords):'';
//#if app
    if(!applyData(r)){ try{ await sb.auth.signOut(); }catch(e){} ctx=null; showAuthError('Your agent has not added any landlords yet. Try again later.'); return false; }
//#else
    if(!applyData(r)){ try{ await sb.auth.signOut(); }catch(e){} ctx=null; showAuthError('Your workspace is empty. Please try again in a moment.'); return false; }
//#endif
    session=buildSession(); lsSet('rf_session',JSON.stringify(session));
    ready=true;
    if(fromBoot){
      if(JSON.stringify(DATA.landlords)!==before||document.getElementById('whoName').textContent!==session.name){ try{ enterApp(); }catch(e){} rerender(); }
    } else enterApp();
    return true;
  }
  /* landlord-only: the first landlord claims one landlord record (their own plots and tenants); caretaker joins the same landlord */
  window.rfOwnerRecord=function(role,name){
//#if app
    if(role==='agent'||role==='finance') return null;
//#endif
    try{ var used=accounts.filter(function(a){return a.role==='landlord'&&a.landlordId;}).map(function(a){return a.landlordId;});
      if(role==='landlord'){ var l=DATA.landlords.find(function(x){return used.indexOf(x.id)<0;})||DATA.landlords[0]; if(name) l.name=name; return l.id; }
      if(role==='caretaker'){ var o=accounts.find(function(a){return a.role==='landlord'&&a.landlordId;}); return o?o.landlordId:DATA.landlords[0].id; }
    }catch(e){} return null;
  };
  var cloudDoAuth=async function(){
    var email=($('phoneInput').value||'').trim().toLowerCase(), pw=$('passInput').value||'', signup=(authMode==='signup');
    showAuthError('');
    if(!email||!pw){ showAuthError(signup?'Enter an email and password to register.':'Enter your email and password.'); return; }
    if(signup&&pw.length<8){ showAuthError('Use a password with at least 8 characters.'); return; }
    setBusy(true);
    try{
      await libP;
      var name=($('nameInput').value||'').trim(), r;
      if(signup){
//#if app
        r=await sb.auth.signUp({email:email,password:pw,options:{data:{name:name||email.split('@')[0],agency:name?name+"'s agency":'My agency',account_type:(window.__rfAcctType==='landlord'||window.__rfAcctType==='caretaker'?window.__rfAcctType:'agent')}}});
//#else
        if(window.__rfAcctType==='caretaker'&&!String((document.getElementById('ctCodeInput')||{}).value||'').trim()){ showAuthError('Type the caretaker code your landlord gave you.'); setBusy(false); return; }
        r=await sb.auth.signUp({email:email,password:pw,options:{data:{name:name||email.split('@')[0],agency:name?name+"'s agency":'My agency',account_type:(window.__rfAcctType==='caretaker'?'caretaker':'landlord'),join_code:((document.getElementById('ctCodeInput')||{}).value||'')}}});
//#endif
        if(r.error) throw r.error;
        if(!r.data.session){ showAuthError('Check your email to confirm your account, then log in.'); return; }
      } else {
        r=await sb.auth.signInWithPassword({email:email,password:pw});
        if(r.error) throw r.error;
      }
      await finishLogin(r.data.user,email,false);
    }catch(e){
      if(!signup&&/invalid login/i.test(String((e&&e.message)||e))){
        try{ var ex=await sb.rpc('rf_email_exists',{p_email:email}); if(ex&&ex.data===false){ noAccount(email); showAuthError(''); return; } }catch(x){}
      }
      showAuthError(friendly(e));
    }
    finally{ setBusy(false); }
  };
  if(!LOCAL) window.doAuth=cloudDoAuth;

  /* ---------- "no account" pop-up on Log in ---------- */
  function noAccount(email){
    var old=document.getElementById('na-back'); if(old) old.remove();
    if(!document.getElementById('na-css')){
      var st=document.createElement('style'); st.id='na-css';
      st.textContent='#na-back{position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:20px;animation:naf .18s ease}@keyframes naf{from{opacity:0}to{opacity:1}}'
        +'#na-card{width:100%;max-width:380px;background:#fff;color:#1a2b27;border-radius:20px;padding:26px 22px 20px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.35);font-family:inherit}'
        +'html[data-theme="dark"] #na-card,body.dark #na-card{background:#1c1d1f;color:#f1f1f1}'
        +'#na-card .na-ic{width:52px;height:52px;border-radius:50%;margin:0 auto 12px;background:rgba(46,109,100,.14);color:#2e6d64;display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:800}'
        +'#na-card h3{margin:0 0 6px;font-size:19px}#na-card p{margin:0 0 18px;font-size:14px;line-height:1.5;opacity:.75;word-break:break-word}'
        +'#na-card button{width:100%;height:48px;border:0;border-radius:14px;font:inherit;font-weight:700;font-size:15px;cursor:pointer}'
        +'#na-reg{background:#2e6d64;color:#fff}#na-x{background:transparent;color:inherit;opacity:.7;margin-top:6px}';
      document.head.appendChild(st);
    }
    var d=document.createElement('div'); d.id='na-back';
    d.innerHTML='<div id="na-card" role="dialog" aria-modal="true"><div class="na-ic">!</div><h3>You don\u2019t have an account here</h3><p>We could not find an account for <b></b>. Please register to get started.</p><button type="button" id="na-reg">Register</button><button type="button" id="na-x">Try another email</button></div>';
    d.querySelector('b').textContent=email;
    document.body.appendChild(d);
    function close(){ d.remove(); }
    d.onclick=function(ev){ if(ev.target===d) close(); };
    document.getElementById('na-x').onclick=function(){ close(); var i=$('phoneInput'); if(i){ i.focus(); i.select&&i.select(); } };
    document.getElementById('na-reg').onclick=function(){
      close();
      try{ setAuthMode('signup'); }catch(x){}
      setTimeout(function(){ var i=$('phoneInput'); if(i&&!i.value) i.value=email; },850);
    };
  }

  window.googleSignIn=async function(){
    showAuthError('');
    try{
      await libP;
      var r=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname,queryParams:{prompt:'select_account'}}});
      if(r&&r.error) throw r.error;
    }catch(e){ showAuthError(/provider is not enabled|unsupported provider/i.test(String(e&&e.message))?'Google sign-in is not switched on in Supabase yet.':friendly(e)); }
  };

  /* ---------- sign out: wipe local copy so the next login starts clean ---------- */
  var so=window.signOut;
  window.signOut=function(){
    if(LOCAL) return so.apply(this,arguments);
    var r=so.apply(this,arguments);
    try{ if(sb) sb.auth.signOut(); }catch(e){}
    ctx=null; ready=false; last={}; lastAll=''; lastSet='';
    try{ DATA.landlords=JSON.parse(window.__RF_DEMO||'[]'); for(var k in SET_DEF) SET[k]=JSON.parse(JSON.stringify(SET_DEF[k])); }catch(e){}
    try{ expensesLandlordId=null; financeLandlordId=null; }catch(e){}
    lsSet('rf_data',null); lsSet('rf_settings',null); lsSet('rf_portal',null);
    return r;
  };

  /* ---------- save changes to the cloud ---------- */
  async function up(t,rows){
    for(var i=0;i<rows.length;i+=400){ var r=await sb.from(t).upsert(rows.slice(i,i+400),{onConflict:'id'}); if(r.error) throw r.error; }
  }
  async function pushLandlord(L,rows){
    var r=await sb.from('landlords').upsert(rows.landlord,{onConflict:'id'}); if(r.error) throw r.error;
    await up('plots',rows.plots); await up('tenants',rows.tenants); await up('expenses',rows.expenses);
    var prev=(last[L.id]&&last[L.id].ids)||{plots:[],tenants:[],expenses:[]}, now=idsOf(rows);
    for(var t in now){
      var gone=prev[t].filter(function(x){ return now[t].indexOf(x)<0; });
      for(var i=0;i<gone.length;i+=200){ var d=await sb.from(t).delete().in('id',gone.slice(i,i+200)); if(d.error) throw d.error; }
    }
  }
  async function tick(){
    if(!ready||busy||!ctx||Date.now()<failUntil||window.__RF_NOSYNC) return;
    var cur=JSON.stringify(DATA.landlords), setNow=JSON.stringify(SET);
    if(cur===lastAll&&setNow===lastSet) return;
    busy=true;
    try{
      if(cur!==lastAll){
        var seen={};
        for(var i=0;i<DATA.landlords.length;i++){
          var L=DATA.landlords[i], rows=toRows(L,i), sig=JSON.stringify(rows); seen[L.id]=1;
          if(last[L.id]&&last[L.id].sig===sig) continue;
          await pushLandlord(L,rows); last[L.id]={sig:sig,ids:idsOf(rows)};
        }
        for(var id in last){ if(!seen[id]){
          if(ctx.role==='agent'){ var d=await sb.from('landlords').delete().eq('id',ctx.pre+id); if(d.error) throw d.error; }
          delete last[id]; } }
        lastAll=cur; try{ rfSaveData(); }catch(e){}
      }
      if(setNow!==lastSet){
        if(ctx.role==='agent'){ var u=await sb.from('agencies').update({settings:JSON.parse(setNow)}).eq('id',ctx.agency); if(u.error) throw u.error; }
        lastSet=setNow;
      }
    }catch(e){ console.warn('RentFlow sync failed, will retry',e); failUntil=Date.now()+6000; }
    busy=false;
  }
  setInterval(tick,3500);
  /* used by the agency data transfer: save right now, and read another space's rows with that space's id prefix */
  window.rfSyncNow=async function(){ for(var n=0;n<60&&busy;n++) await new Promise(function(r){ setTimeout(r,150); }); failUntil=0; await tick(); return JSON.stringify(DATA.landlords)===lastAll; };
  window.rfFromRows=function(pre,lr,pr,tr,er){ var keep=ctx&&ctx.pre; if(ctx) ctx.pre=pre; try{ return fromRows(lr,pr,tr,er); } finally{ if(ctx) ctx.pre=keep; } };
  addEventListener('pagehide',function(){ try{ tick(); }catch(e){} });
  addEventListener('online',function(){ failUntil=0; });

  /* ---------- on page load: check the saved session, refresh data quietly ---------- */
  async function init(){
    /* an agency previewing a portal: do not let the agency's own sign-in replace the portal being viewed */
    if(window!==window.parent){ try{ var hs=JSON.parse(localStorage.getItem('rf_host_open')); if(hs&&hs.viewAs) return; }catch(e){} }
    if(LOCAL){ setTimeout(function(){ try{ if(session&&session.cloud){ signOut(); showAuthError('Sign-in now works on this device. Please sign in again.'); } }catch(e){} },500); return; }
    try{ await libP; }catch(e){ return; }                       /* offline: keep working from the saved copy */
    if(recoveryBack){ window.__rfRecovery=true; return; }          /* reset-password link: the forgot-password block handles it */
    try{
      var r=await sb.auth.getSession(), s=r.data&&r.data.session;
      if(!s){ if(oauthBack){ var em=(/error_description=([^&]+)/.exec(location.search+location.hash)||[])[1]; try{ history.replaceState(null,'',location.pathname); }catch(e){} showAuthError(em?decodeURIComponent(em.replace(/\+/g,' ')):'Google sign-in did not finish. Try again.'); return; }
        if(session){ session=null; signOut(); showAuthError('Please log in again.'); } return; }
      if(!session){                                             /* not signed in locally: only continue when returning from Google (or waiting for a unit approval) */
        var waiting=false; try{ waiting=localStorage.getItem('rf_pending')==='1'; }catch(e){}
        if(waiting&&!oauthBack){ setBusy(true); try{ await finishLogin(s.user,s.user.email,false); }finally{ setBusy(false); } return; }
        if(oauthBack){ try{ history.replaceState(null,'',location.pathname); }catch(e){} setBusy(true); try{ await finishLogin(s.user,s.user.email,false); }finally{ setBusy(false); } }
        return;
      }
      await finishLogin(s.user,s.user.email,true);
    }catch(e){ console.warn('RentFlow: could not refresh from the cloud',e); }
  }
  init().then(function(){ if(window.rfBootDone) rfBootDone(); },function(){ if(window.rfBootDone) rfBootDone(); });
  async function pullNow(){
    if(!ready||busy||!ctx||window.__RF_NOSYNC) return;
    if(JSON.stringify(DATA.landlords)!==lastAll||JSON.stringify(SET)!==lastSet) return;   /* unsaved changes: do not overwrite */
    try{
      var r=await loadCloud(ctx.uid), before=JSON.stringify(DATA.landlords);
      if(!r.data.length||JSON.stringify(r.data)===before) return;
      var ae=document.activeElement; if(ae&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName)) return;
      DATA.landlords=r.data; snapshotLast(); try{ rfSaveData(); }catch(e){} rerender();
    }catch(e){}
  }
  window.rfPullNow=pullNow;
  document.addEventListener('visibilitychange',function(){ if(!document.hidden) pullNow(); });
  setInterval(function(){ if(!document.hidden&&ctx&&ctx.role!=='caretaker') pullNow(); },45000);
})();
