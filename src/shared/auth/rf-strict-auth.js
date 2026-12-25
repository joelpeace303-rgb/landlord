/* Strict sign-in rules: strong passwords stored only as salted hashes, lockout after failed attempts, agent-approved sign-ups,
   one agent only, no overwriting accounts, forced first-login password change, 20-minute idle and 12-hour absolute sign-out. */
(function(){
  var IDLE=(window.RF_LOCAL_AUTH?7*864e5:20*60e3), MAXAGE=(window.RF_LOCAL_AUTH?30*864e5:12*3600e3), ITER=210000, enc=new TextEncoder();
  var COMMON='password,passw0rd,123456,1234567,12345678,123456789,1234567890,qwerty,qwerty123,qwertyuiop,abc123,iloveyou,admin,admin123,welcome,welcome1,letmein,monkey,dragon,football,rentflow,rentflow1,rentflow123,landlord,kenya2024,kenya2025,kenya2026,nairobi,mpesa123,changeme,111111,000000,password1,password123'.split(',');
  var cloud=function(){ return !!(window.RF_SUPABASE&&window.RF_SUPABASE.url); };
  function ls(k,v){ try{ if(v===undefined) return localStorage.getItem(k); if(v===null) localStorage.removeItem(k); else localStorage.setItem(k,v); }catch(e){} return null; }
  function b64(buf){ var s='',a=new Uint8Array(buf); for(var i=0;i<a.length;i++) s+=String.fromCharCode(a[i]); return btoa(s); }
  function unb64(s){ var b=atob(s),a=new Uint8Array(b.length); for(var i=0;i<b.length;i++) a[i]=b.charCodeAt(i); return a; }
  function same(a,b){ if(a.length!==b.length) return false; var r=0; for(var i=0;i<a.length;i++) r|=a.charCodeAt(i)^b.charCodeAt(i); return r===0; }

  /* pure-JS PBKDF2-SHA256, used only on addresses where the browser withholds crypto.subtle (plain http) */
  function sha256(m){
    var K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    var H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19], l=m.length, n=((l+9+63)>>6)<<6, b=new Uint8Array(n); b.set(m); b[l]=0x80;
    var dv=new DataView(b.buffer); dv.setUint32(n-4,(l*8)>>>0); dv.setUint32(n-8,Math.floor(l/0x20000000));
    var w=new Int32Array(64);
    for(var o=0;o<n;o+=64){
      for(var i=0;i<16;i++) w[i]=dv.getInt32(o+i*4);
      for(i=16;i<64;i++){ var a=w[i-15],c=w[i-2]; w[i]=(((c>>>17|c<<15)^(c>>>19|c<<13)^(c>>>10))+w[i-7]+((a>>>7|a<<25)^(a>>>18|a<<14)^(a>>>3))+w[i-16])|0; }
      var A0=H[0],B=H[1],C=H[2],D=H[3],E=H[4],F=H[5],G=H[6],Hh=H[7];
      for(i=0;i<64;i++){ var t1=(Hh+((E>>>6|E<<26)^(E>>>11|E<<21)^(E>>>25|E<<7))+((E&F)^(~E&G))+K[i]+w[i])|0, t2=(((A0>>>2|A0<<30)^(A0>>>13|A0<<19)^(A0>>>22|A0<<10))+((A0&B)^(A0&C)^(B&C)))|0; Hh=G;G=F;F=E;E=(D+t1)|0;D=C;C=B;B=A0;A0=(t1+t2)|0; }
      H[0]=(H[0]+A0)|0;H[1]=(H[1]+B)|0;H[2]=(H[2]+C)|0;H[3]=(H[3]+D)|0;H[4]=(H[4]+E)|0;H[5]=(H[5]+F)|0;H[6]=(H[6]+G)|0;H[7]=(H[7]+Hh)|0;
    }
    var out=new Uint8Array(32),ov=new DataView(out.buffer); for(i=0;i<8;i++) ov.setInt32(i*4,H[i]); return out;
  }
  function hmac(key,msg){ if(key.length>64) key=sha256(key); var k=new Uint8Array(64); k.set(key); var ip=new Uint8Array(64+msg.length),op=new Uint8Array(96); for(var i=0;i<64;i++){ ip[i]=k[i]^0x36; op[i]=k[i]^0x5c; } ip.set(msg,64); op.set(sha256(ip),64); return sha256(op); }
  function pbkdf2js(pw,salt,iter){ var s=new Uint8Array(salt.length+4); s.set(salt); s[salt.length+3]=1; var key=enc.encode(pw), u=hmac(key,s), t=u.slice(); for(var i=1;i<iter;i++){ u=hmac(key,u); for(var j=0;j<32;j++) t[j]^=u[j]; } return t; }
  async function derive(pw,salt,iter){
    if(window.crypto&&crypto.subtle){ var k=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']); return b64(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:salt,iterations:iter},k,256)); }
    return b64(pbkdf2js(pw,salt,Math.min(iter,25000)));  /* plain-http fallback: same maths, fewer rounds */
  }
  var A=window.rfAuth={};
  A.policy=function(pw,email){
    pw=String(pw||''); var local=String(email||'').split('@')[0].toLowerCase();
    if(pw.length<10) return 'Use a password with at least 10 characters.';
    if(!/[A-Za-z]/.test(pw)||!/\d/.test(pw)) return 'Mix letters and numbers in your password.';
    if(/^(.)\1+$/.test(pw)) return 'That password is too easy to guess.';
    if(COMMON.indexOf(pw.toLowerCase())>=0||COMMON.indexOf(pw.toLowerCase().replace(/\d+$/,''))>=0) return 'That password is too common. Choose something harder to guess.';
    if(local.length>=4&&pw.toLowerCase().indexOf(local)>=0) return 'Do not use your email name inside your password.';
    return '';
  };
  A.email=function(e){ e=String(e||'').trim().toLowerCase(); return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)&&e.length<=120?e:''; };
  A.makeHash=async function(pw){ var salt=new Uint8Array(16); (window.crypto||window.msCrypto).getRandomValues(salt); var it=(window.crypto&&crypto.subtle)?ITER:25000; return {salt:b64(salt),hash:await derive(pw,salt,it),iter:it}; };
  A.verify=async function(acc,pw){
    pw=String(pw||'');
    if(!acc){ await derive(pw,new Uint8Array(16),ITER); return false; }          /* same time whether or not the email exists */
    if(acc.hash&&acc.salt) return same(await derive(pw,unb64(acc.salt),acc.iter||ITER),acc.hash);
    if(typeof acc.password==='string') return same(acc.password,pw);
    return false;
  };
  /* ---- strict rules are switched off: keep the original sign-in, and let accounts made while strict was on still sign in ---- */
  if(!window.RF_STRICT_AUTH){
    var Aoff=A; delete window.rfAuth; delete window.rfLock; delete window.rfSessionOk;
    window.rfFieldErr=function(){}; window.rfClearFieldErr=function(){};
    var origAuth=window.doAuth;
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
  window.doAuth=async function(){
      try{
        if(authMode!=='signup'){
          var em=String(document.getElementById('phoneInput').value||'').trim().toLowerCase(), pw=document.getElementById('passInput').value;
          var ac=accounts.find(function(a){ return String(a.email).toLowerCase()===em; });
          if(ac&&ac.hash&&ac.salt&&typeof ac.password!=='string'&&await Aoff.verify(ac,pw)){ ac.password=pw; delete ac.hash; delete ac.salt; delete ac.iter; delete ac.status; saveAccounts(); }
        }
      }catch(e){}
      return origAuth.apply(this,arguments);
    };
    return;
  }
  /* ---- lockout ---- */
  function lockAll(){ try{ return JSON.parse(ls('rf_lock')||'{}'); }catch(e){ return {}; } }
  window.rfLock={
    check:function(key){ var L=lockAll(), now=Date.now(), w=0; ['k:'+String(key||'').toLowerCase(),'device'].forEach(function(k){ if(L[k]&&L[k].until>now) w=Math.max(w,Math.ceil((L[k].until-now)/1000)); }); return w; },
    fail:function(key){ var L=lockAll(), now=Date.now(); [['k:'+String(key||'').toLowerCase(),5],['device',12]].forEach(function(p){ var r=L[p[0]]||{n:0,until:0}; if(now-(r.last||0)>3600e3) r.n=0; r.n++; r.last=now; if(r.n>=p[1]) r.until=now+Math.min(900,30*Math.pow(2,r.n-p[1]))*1000; L[p[0]]=r; }); ls('rf_lock',JSON.stringify(L)); },
    ok:function(key){ var L=lockAll(); delete L['k:'+String(key||'').toLowerCase()]; ls('rf_lock',JSON.stringify(L)); },
    text:function(s){ return s>=60?Math.ceil(s/60)+' minute'+(Math.ceil(s/60)>1?'s':''):s+' seconds'; }
  };
  /* ---- sessions ---- */
  window.rfSessionOk=function(s){
    if(!s||!s.t0||!s.last) return false; var now=Date.now();
    if(now-s.t0>MAXAGE||now-s.last>IDLE) return false;
    if(cloud()) return true;                                                     /* Supabase checks its own token */
    try{ var a=(window.accounts||accounts||[]).find(function(x){ return String(x.email).toLowerCase()===String(s.email||'').toLowerCase(); }); if(!a||a.status==='pending') return false; }catch(e){ return false; }
    return true;
  };
  var lastTouch=0;
  function touch(){ var now=Date.now(); if(now-lastTouch<10000) return; lastTouch=now; try{ if(session){ session.last=now; ls('rf_session',JSON.stringify(session)); } }catch(e){} }
  function expire(msg){ try{ if(session){ var m=msg||'You were signed out to keep your account safe. Please sign in again.'; signOut(); setTimeout(function(){ showAuthError(m); },50); } }catch(e){} }
  ['pointerdown','keydown','touchstart','wheel'].forEach(function(ev){ addEventListener(ev,touch,{passive:true,capture:true}); });
  setInterval(function(){ try{ if(!session) return; if(!session.t0){ session.t0=Date.now(); session.last=Date.now(); } var now=Date.now(); if(now-session.last>IDLE) expire('You were signed out after 20 minutes without activity.'); else if(now-session.t0>MAXAGE) expire('For your safety you are signed out after 12 hours. Please sign in again.'); }catch(e){} },20000);
  document.addEventListener('visibilitychange',function(){ if(!document.hidden){ try{ if(session&&Date.now()-session.last>IDLE) expire('You were signed out after 20 minutes without activity.'); }catch(e){} } });
  addEventListener('storage',function(e){ if(e.key==='rf_session'&&!e.newValue){ try{ if(session){ session=null; location.reload(); } }catch(x){} } });
  var _enter=window.enterApp;
  if(typeof _enter==='function') window.enterApp=function(){ try{ if(session){ if(!session.t0) session.t0=Date.now(); session.last=Date.now(); ls('rf_session',JSON.stringify(session)); } }catch(e){} var r=_enter.apply(this,arguments); setTimeout(pill,700); return r; };

  /* ---- first-login password change for passwords the agent generated ---- */
  function forceChange(acc){
    return new Promise(function(res){
      var w=document.createElement('div'); w.style.cssText='position:fixed;inset:0;z-index:500;background:rgba(0,0,0,.6);display:grid;place-items:center;padding:16px';
      var c=document.createElement('div'); c.style.cssText='background:var(--panel,#1c1c1e);color:var(--ink,#fff);border:1px solid var(--line,#333);border-radius:18px;padding:20px;max-width:400px;width:100%';
      c.innerHTML='<h3 style="margin:0 0 6px">Create your own password</h3><p style="margin:0 0 12px;color:var(--ink-faint,#aaa);font-size:14px">The password you were given is temporary. Choose one that only you know: at least 10 characters with letters and numbers.</p>'
        +'<input id="fc1" type="password" autocomplete="new-password" placeholder="New password" style="width:100%;padding:12px;border-radius:12px;border:1px solid var(--line,#444);background:var(--panel-2,#222);color:inherit;margin-bottom:8px">'
        +'<input id="fc2" type="password" autocomplete="new-password" placeholder="Repeat new password" style="width:100%;padding:12px;border-radius:12px;border:1px solid var(--line,#444);background:var(--panel-2,#222);color:inherit">'
        +'<div id="fce" style="color:#FF7A6B;font-size:13px;min-height:20px;margin:8px 0"></div><button id="fcb" style="padding:11px 18px;border-radius:99px;border:0;background:#2E6B62;color:#fff;font-weight:700;cursor:pointer;width:100%">Save and continue</button>';
      w.appendChild(c); document.body.appendChild(w);
      c.querySelector('#fcb').onclick=async function(){
        var a=c.querySelector('#fc1').value,b=c.querySelector('#fc2').value,er=c.querySelector('#fce');
        var pe=A.policy(a,acc.email); if(pe){ er.textContent=pe; return; } if(a!==b){ er.textContent='The two passwords do not match.'; return; } if(await A.verify(acc,a)){ er.textContent='Choose a different password from the temporary one.'; return; }
        var h=await A.makeHash(a); acc.hash=h.hash; acc.salt=h.salt; acc.iter=h.iter; delete acc.password; acc.autoCreds=false; acc.credsChanged=Date.now(); saveAccounts(); w.remove(); res(true);
      };
    });
  }

  /* messages that belong to one field are shown right under that field */
  window.rfFieldErr=function(which,msg){
    var id=which==='email'?'emailErr':'passErr', el=document.getElementById(id), inp=document.getElementById(which==='email'?'phoneInput':'passInput'); if(!el) return;
    el.textContent=msg||''; el.classList.toggle('show',!!msg); var f=inp&&inp.closest('.field'); if(f) f.classList.toggle('has-err',!!msg);
    if(msg&&inp){ try{ inp.focus({preventScroll:false}); }catch(e){} }
  };
  window.rfClearFieldErr=function(){ rfFieldErr('email',''); rfFieldErr('pass',''); };
  ['phoneInput','passInput'].forEach(function(id){ var el=document.getElementById(id); if(el) el.addEventListener('input',function(){ rfFieldErr(id==='phoneInput'?'email':'pass',''); }); });
  /* ---- sign in and register (this browser's accounts) ---- */
  function say(t){ showAuthError(t); }
  function stamp(acc){ return { role:acc.role,name:acc.name,email:acc.email,phone:'',agencyName:'',landlordId:acc.landlordId||null,t0:Date.now(),last:Date.now() }; }
  var busy=false;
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
  window.doAuth=async function(){
    if(busy) return; busy=true; var btn=document.getElementById('authBtn'); if(btn) btn.disabled=true;
    try{
      var email=A.email(document.getElementById('phoneInput').value), pw=document.getElementById('passInput').value; say(''); rfClearFieldErr();
      if(!email){ rfFieldErr('email','Enter a valid email address.'); return; }
      if(!pw){ rfFieldErr('pass',authMode==='signup'?'Choose a password.':'Enter your password.'); return; }
      var wait=rfLock.check(email); if(wait){ say('Too many attempts. Try again in '+rfLock.text(wait)+'.'); return; }
      if(authMode==='signup'){
        if(!pickedRole){ var sel=document.getElementById('roleSelect'); sel.classList.remove('role-error'); void sel.offsetWidth; sel.classList.add('role-error'); toggleRoleMenu(true); say('Choose a role to continue.'); return; }
        var pe=A.policy(pw,email); if(pe){ rfFieldErr('pass',pe); return; }
        if(accounts.some(function(a){ return String(a.email).toLowerCase()===email; })){ say('We could not create that account. If you already have one, sign in instead.'); return; }
//#if app
        var hasAgent=accounts.some(function(a){ return a.role==='agent'&&a.status!=='pending'; });
        if(pickedRole==='agent'&&hasAgent){ say('This agency already has an agent. Ask the agent to create your login.'); return; }
        var name=document.getElementById('nameInput').value.trim().slice(0,60), h=await A.makeHash(pw), first=(pickedRole==='agent'&&!hasAgent);
        var acc={role:pickedRole,name:name||(pickedRole==='caretaker'?'Caretaker':pickedRole==='agent'?'Agent':pickedRole==='finance'?'Finance officer':'Landlord'),email:email,hash:h.hash,salt:h.salt,iter:h.iter,landlordId:rfOwnerRecord(pickedRole,name||''),created:Date.now()};
//#else
        var hasAgent=accounts.some(function(a){ return a.role==='landlord'&&a.status!=='pending'; });
        if(pickedRole==='landlord'&&hasAgent){ say('This system already has a landlord. Ask the landlord to create your login.'); return; }
        var name=document.getElementById('nameInput').value.trim().slice(0,60), h=await A.makeHash(pw), first=(pickedRole==='landlord'&&!hasAgent);
        var acc={role:pickedRole,name:name||(pickedRole==='caretaker'?'Caretaker':'Landlord'),email:email,hash:h.hash,salt:h.salt,iter:h.iter,landlordId:rfOwnerRecord(pickedRole,name||''),created:Date.now()};
//#endif
        if(!first) acc.status='pending';
        if(window.rfLinkCollect) Object.assign(acc,rfLinkCollect());
        accounts.push(acc); saveAccounts(); document.getElementById('passInput').value='';
        if(first){ session=stamp(acc); ls('rf_session',JSON.stringify(session)); enterApp(); }
//#if app
        else { setAuthMode('signin'); say('Account created. The agent must approve it before you can sign in.'); }
//#else
        else { setAuthMode('signin'); say('Account created. The landlord must approve it before you can sign in.'); }
//#endif
      } else {
        var acc2=accounts.find(function(a){ return String(a.email).toLowerCase()===email&&!a.google; });
        var ok=await A.verify(acc2,pw);
        if(!ok){ rfLock.fail(email); say('Wrong email or password.'); document.getElementById('passInput').value=''; return; }
//#if app
        if(acc2.status==='pending'){ say('Your account is waiting for the agent to approve it.'); return; }
//#else
        if(acc2.status==='pending'){ say('Your account is waiting for the landlord to approve it.'); return; }
//#endif
        rfLock.ok(email);
        if(acc2.autoCreds&&typeof acc2.password==='string'){ await forceChange(acc2); }
        else if(!acc2.hash&&typeof acc2.password==='string'){ var h2=await A.makeHash(pw); acc2.hash=h2.hash; acc2.salt=h2.salt; acc2.iter=h2.iter; delete acc2.password; saveAccounts(); }
        document.getElementById('passInput').value='';
        session=stamp(acc2); ls('rf_session',JSON.stringify(session)); enterApp();
      }
    }catch(e){ console.error(e); say('Something went wrong. Please try again.'); }
    finally{ busy=false; if(btn) btn.disabled=false; }
  };
  var _gf=window.googleFinish;
  window.googleFinish=function(u){
    var low=String(u.email||'').toLowerCase(), acc=accounts.find(function(a){ return String(a.email).toLowerCase()===low; });
//#if app
    if(acc&&acc.status==='pending'){ say('Your account is waiting for the agent to approve it.'); return; }
//#else
    if(acc&&acc.status==='pending'){ say('Your account is waiting for the landlord to approve it.'); return; }
//#endif
    if(!acc){
      if(authMode!=='signup'){ say('No RentFlow account for that email. Choose "Create an account" first.'); return; }
//#if app
      var hasAgent=accounts.some(function(a){ return a.role==='agent'&&a.status!=='pending'; });
      if(pickedRole==='agent'&&hasAgent){ say('This agency already has an agent. Ask the agent to create your login.'); return; }
      var first=pickedRole==='agent'&&!hasAgent;
//#else
      var hasAgent=accounts.some(function(a){ return a.role==='landlord'&&a.status!=='pending'; });
      if(pickedRole==='landlord'&&hasAgent){ say('This system already has a landlord. Ask the landlord to create your login.'); return; }
      var first=pickedRole==='landlord'&&!hasAgent;
//#endif
      acc={role:pickedRole,name:u.name||'New user',email:u.email,google:true,landlordId:rfOwnerRecord(pickedRole,u.name||''),created:Date.now()}; if(!first) acc.status='pending';
      accounts.push(acc); saveAccounts();
//#if app
      if(!first){ say('Account created. The agent must approve it before you can sign in.'); return; }
//#else
      if(!first){ say('Account created. The landlord must approve it before you can sign in.'); return; }
//#endif
    }
    session=stamp(acc); ls('rf_session',JSON.stringify(session)); enterApp();
  };
  /* ---- change password (Settings) ---- */
  window.pfPassword=async function(){
    var m=document.getElementById('pwMsg'),o=document.getElementById('pwOld').value,n=document.getElementById('pwNew').value;
    var s=function(t,ok){ m.textContent=t; m.classList.toggle('ok',!!ok); };
    var i=accounts.findIndex(function(a){ return String(a.email).toLowerCase()===String(session.email||'').toLowerCase(); }); if(i<0) return s('No saved account found for this email.');
    if(!o||!n) return s('Enter your old and new password.');
    if(!(await A.verify(accounts[i],o))) return s('Old password is incorrect.');
    var pe=A.policy(n,session.email); if(pe) return s(pe); if(n===o) return s('New password must be different.');
    var h=await A.makeHash(n); var a=accounts[i]; a.hash=h.hash; a.salt=h.salt; a.iter=h.iter; delete a.password; a.autoCreds=false; a.credsChanged=Date.now(); saveAccounts();
    document.getElementById('pwOld').value=''; document.getElementById('pwNew').value=''; s('Password updated.',true);
  };
  /* ---- the agent approves sign-ups ---- */
  function pend(){ return (typeof accounts!=='undefined'?accounts:[]).filter(function(a){ return a.status==='pending'; }); }
  function pill(){
    var old=document.getElementById('rf-pend-local'); if(old) old.remove();
    if(cloud()||!session||!(session.role==='agent'||session.role==='landlord')||!pend().length) return;
    var b=document.createElement('button'); b.id='rf-pend-local'; b.className='rf-btn'; b.textContent='Approve sign-ups ('+pend().length+')';
    b.style.cssText='position:fixed;left:16px;bottom:16px;z-index:80;box-shadow:0 10px 28px -12px rgba(0,0,0,.4)';
    b.onclick=function(){
      var w=document.createElement('div'); w.style.cssText='position:fixed;inset:0;z-index:200;background:rgba(0,0,0,.5);display:grid;place-items:center;padding:16px'; w.onclick=function(e){ if(e.target===w){ w.remove(); pill(); } };
      var c=document.createElement('div'); c.style.cssText='background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:18px;padding:18px;max-width:480px;width:100%;max-height:80vh;overflow:auto'; c.innerHTML='<h3 style="margin:0 0 12px">New sign-ups</h3>'; w.appendChild(c);
      var esc=function(t){ return String(t).replace(/[&<>"]/g,function(x){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[x]; }); };
      pend().forEach(function(a){
        var r=document.createElement('div'); r.style.cssText='display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 0;border-top:1px solid var(--line)';
        var need=a.role==='landlord'||a.role==='caretaker';
        r.innerHTML='<div style="flex:1;min-width:150px"><b>'+esc(a.name)+'</b><br><small>'+esc(a.email)+' · '+esc(a.role)+'</small></div>'+(need?'<select style="max-width:170px">'+DATA.landlords.map(function(l){ return '<option value="'+esc(l.id)+'">'+esc(l.name)+'</option>'; }).join('')+'</select>':'')+'<button class="rf-btn">Approve</button><button class="rf-btn">Reject</button>';
        var bs=r.querySelectorAll('button');
        bs[0].onclick=function(){ if(need){ var s=r.querySelector('select'); if(!s||!s.value){ sToast('Add a landlord first'); return; } a.landlordId=s.value; } delete a.status; saveAccounts(); r.remove(); try{ if(window.rfLinkApply) rfLinkApply(a); }catch(e){} pill(); if(!pend().length) w.remove(); };
        bs[1].onclick=function(){ accounts.splice(accounts.indexOf(a),1); saveAccounts(); r.remove(); pill(); if(!pend().length) w.remove(); };
        c.appendChild(r); });
      document.body.appendChild(w); };
    document.body.appendChild(b);
  }
  setInterval(pill,4000);
  /* ---- tidy up: hash old stored passwords, set the right autocomplete hints ---- */
  async function migrate(){
    try{ var ch=false; for(var i=0;i<accounts.length;i++){ var a=accounts[i]; if(typeof a.password==='string'&&!a.hash&&!a.autoCreds&&!a.google){ var h=await A.makeHash(a.password); a.hash=h.hash; a.salt=h.salt; a.iter=h.iter; delete a.password; ch=true; } else if(a.google&&a.password){ delete a.password; ch=true; } }
      if(ch) saveAccounts(); }catch(e){}
  }
  function hints(){
    var p=document.getElementById('passInput'),e=document.getElementById('phoneInput'); if(!p||!e) return;
    p.setAttribute('autocomplete',authMode==='signup'?'new-password':'current-password'); e.setAttribute('autocomplete','username'); e.setAttribute('autocapitalize','off'); e.setAttribute('spellcheck','false'); p.setAttribute('autocapitalize','off');
    var h=document.getElementById('rf-pwhint'); if(!h){ h=document.createElement('div'); h.id='rf-pwhint'; h.style.cssText='font-size:12.5px;color:var(--ink-faint,#999);margin:6px 2px 0'; p.closest('label,div,.field')?.appendChild(h); }
    h.textContent=authMode==='signup'?'At least 10 characters, with letters and numbers.':''; h.style.display=authMode==='signup'?'':'none';
  }
  var _sm=window.setAuthMode; if(typeof _sm==='function') window.setAuthMode=function(){ var r=_sm.apply(this,arguments); try{ hints(); rfClearFieldErr(); }catch(e){} return r; };
  if(!cloud()) setTimeout(migrate,300); hints();
  /* a saved session that is expired, or no longer valid, must not reopen the app */
  try{ if(session&&!window.rfSessionOk(session)){ session=null; ls('rf_session',null); document.getElementById('app').classList.remove('active'); document.getElementById('auth').style.display=''; } }catch(e){}
})();
