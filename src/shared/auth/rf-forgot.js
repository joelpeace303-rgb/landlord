/* Forgot password: email a reset link, then let the person choose a new password */
(function(){
  function $(i){ return document.getElementById(i); }
  var cool=0, back=null;
  function sbP(){ return window.rfSupabase?window.rfSupabase():Promise.resolve(null); }
  function close(){ if(!back) return; var b=back; back=null; b.classList.remove('on'); setTimeout(function(){ b.remove(); },280); }
  function open(html){
    close(); back=document.createElement('div'); back.id='rf-fp-back';
    back.innerHTML='<div id="rf-fp" role="dialog" aria-modal="true">'+html+'</div>'; document.body.appendChild(back);
    requestAnimationFrame(function(){ back.classList.add('on'); }); return $('rf-fp');
  }
  function msg(t,ok){ var m=$('fp-msg'); if(!m) return; m.textContent=t||''; m.className='fp-msg'+(ok?' ok':''); }
  function bad(el){ el.classList.remove('bad'); void el.offsetWidth; el.classList.add('bad'); el.focus(); }

  /* ---- step 1: ask for the email ---- */
  window.rfForgot=function(){
    var pre=($('phoneInput')&&$('phoneInput').value||'').trim();
    open('<h3>Reset your password</h3><p>Enter the email you registered with and we will send you a link to choose a new password.</p>'
      +'<input class="fp-in" id="fp-email" type="email" placeholder="you@example.com" autocomplete="email" value="'+pre.replace(/"/g,'&quot;')+'">'
      +'<div class="fp-msg" id="fp-msg" role="alert"></div>'
      +'<div class="fp-row"><button type="button" class="fp-btn ghost" id="fp-cancel">Cancel</button><button type="button" class="fp-btn" id="fp-send">Send reset link</button></div>');
    $('fp-cancel').onclick=close; back.addEventListener('mousedown',function(e){ if(e.target===back) close(); });
    var em=$('fp-email'); setTimeout(function(){ em.focus(); },120); em.onkeydown=function(e){ if(e.key==='Enter') send(); };
    $('fp-send').onclick=send;
  };
  async function send(){
    var em=$('fp-email'), v=em.value.trim(), b=$('fp-send');
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)){ msg('Enter a valid email address.'); bad(em); return; }
    if(Date.now()<cool){ msg('Please wait '+Math.ceil((cool-Date.now())/1000)+' seconds before trying again.'); return; }
    b.disabled=true; b.textContent='Sending…'; msg('');
    try{
//#if portal
      if(window.RF_LOCAL_AUTH){ msg('Sign-in is saved on this device, so there is no email link. Tap Register, use the same email and choose a new password to replace the old one.'); b.disabled=false; b.textContent='Send reset link'; return; }
//#endif
      if(location.protocol==='file:'||location.origin==='null'){ msg('Open RentFlow from your Vercel link (not a file on your computer) to reset a password.'); b.disabled=false; b.textContent='Send reset link'; return; }
      var sb=await sbP(); if(!sb) throw new Error('offline');
      var r=await sb.auth.resetPasswordForEmail(v,{redirectTo:location.origin+location.pathname});
      if(r.error){ if(/rate|seconds|too many/i.test(r.error.message)){ msg('Too many requests. Wait a few minutes and try again.'); b.disabled=false; b.textContent='Send reset link'; return; } throw r.error; }
      cool=Date.now()+60000;
      /* same message whether or not the email exists, so nobody can probe for accounts */
      msg('If that email has an account, a reset link is on its way. Check your inbox and spam.',true);
      b.textContent='Sent'; setTimeout(function(){ if(b&&b.isConnected){ b.disabled=false; b.textContent='Send again'; } },60000);
    }catch(e){ var em2=(e&&e.message)||''; msg(navigator.onLine?('Could not send the email'+(em2&&em2!=='offline'?' ('+em2+')':'')+'. Try again shortly.'):'You are offline. Connect and try again.'); b.disabled=false; b.textContent='Send reset link'; }
  }

  /* ---- step 2: arrived from the email link, choose a new password ---- */
  window.rfShowRecovery=function(){
    open('<h3>Choose a new password</h3><p>Pick something you have not used before. At least 6 characters.</p>'
      +'<input class="fp-in" id="fp-p1" type="password" placeholder="New password" autocomplete="new-password">'
      +'<input class="fp-in" id="fp-p2" type="password" placeholder="Repeat new password" autocomplete="new-password">'
      +'<div class="fp-msg" id="fp-msg" role="alert"></div>'
      +'<div class="fp-row"><button type="button" class="fp-btn" id="fp-save">Save new password</button></div>');
    var p1=$('fp-p1'),p2=$('fp-p2'); setTimeout(function(){ p1.focus(); },150);
    p2.onkeydown=p1.onkeydown=function(e){ if(e.key==='Enter') save(); }; $('fp-save').onclick=save;
    async function save(){
      if(p1.value.length<6){ msg('Use at least 6 characters.'); bad(p1); return; }
      if(p1.value!==p2.value){ msg('The two passwords do not match.'); bad(p2); return; }
      var b=$('fp-save'); b.disabled=true; b.textContent='Saving…'; msg('');
      try{
        var sb=await sbP(); var r=await sb.auth.updateUser({password:p1.value});
        if(r.error) throw r.error;
        try{ await sb.auth.signOut(); }catch(e){}
        try{ history.replaceState(null,'',location.pathname); }catch(e){}
        msg('Password updated. Please sign in with your new password.',true); b.textContent='Done';
        setTimeout(function(){ close(); try{ if(window.signOut&&window.session) signOut(); }catch(e){} var ai=$('authError'); if(window.showAuthError) showAuthError('Password updated. Sign in with your new password.'); },1400);
      }catch(e){
        var t=(e&&e.message)||''; msg(/same|different/i.test(t)?'Choose a password different from your old one.':/expired|session|jwt|missing/i.test(t)?'This link has expired. Request a new one from the sign-in page.':'Could not save the password. Try again.'); b.disabled=false; b.textContent='Save new password';
      }
    }
  };

  /* ---- wiring ---- */
  var link=$('forgotLink'); if(link) link.onclick=function(e){ e.preventDefault(); rfForgot(); };
  var _sm=window.setAuthMode;
  function showLink(){ var row=$('forgotRow'); if(row) row.style.display=(typeof authMode!=='undefined'&&authMode==='signup')?'none':''; }
  if(typeof _sm==='function') window.setAuthMode=function(){ var r=_sm.apply(this,arguments); try{ showLink(); }catch(e){} return r; };
  showLink();
  if(/type=recovery/.test(location.hash)||window.__rfRecovery){ sbP().then(function(){ setTimeout(window.rfShowRecovery,350); }); }
  sbP().then(function(sb){ if(sb&&sb.auth&&sb.auth.onAuthStateChange) sb.auth.onAuthStateChange(function(ev){ if(ev==='PASSWORD_RECOVERY'&&!$('fp-p1')) setTimeout(window.rfShowRecovery,200); }); });
})();
