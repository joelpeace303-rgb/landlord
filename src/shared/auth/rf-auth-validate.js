(function(){
  function $(i){ return document.getElementById(i); }
  var MAP={phoneInput:'emailErr',passInput:'passErr',confirmInput:'confirmErr'};
  function setErr(inputId,msg,shake){
    var inp=$(inputId), er=$(MAP[inputId]); if(!inp||!er) return;
    var f=inp.closest('.field');
    er.textContent=msg||''; er.classList.toggle('show',!!msg); if(f) f.classList.toggle('has-err',!!msg);
    if(msg&&shake&&f){ f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); setTimeout(function(){ f.classList.remove('shake'); },600); }
  }
  function clearAll(){ for(var k in MAP) setErr(k,''); }
  var EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function checkEmail(shake){
    var v=($('phoneInput').value||'').trim();
    if(!v){ setErr('phoneInput','Enter your email address.',shake); return false; }
    if(!EMAIL.test(v)){ setErr('phoneInput','That email address looks invalid. Check it and try again.',shake); return false; }
    setErr('phoneInput',''); return true;
  }
  function checkPass(shake){
    var v=$('passInput').value||'';
    if(!v){ setErr('passInput','Enter your password.',shake); return false; }
    if(authMode==='signup'&&v.length<8){ setErr('passInput','Use at least 8 characters.',shake); return false; }
    setErr('passInput',''); return true;
  }
  function checkConfirm(shake){
    if(authMode!=='signup') return true;
    var c=$('confirmInput').value||'';
    if(!c){ setErr('confirmInput','Repeat your password to confirm it.',shake); return false; }
    if(c!==($('passInput').value||'')){ setErr('confirmInput',"Passwords don't match.",shake); return false; }
    setErr('confirmInput',''); return true;
  }
  var od=window.doAuth;
  window.doAuth=function(){
    var a=checkEmail(true), b=checkPass(true), c=checkConfirm(true);
    if(!(a&&b&&c)){ var first=!a?'phoneInput':!b?'passInput':'confirmInput'; try{ $(first).focus(); }catch(e){} return; }
    return od.apply(this,arguments);
  };
  $('phoneInput').addEventListener('input',function(){ if($('emailErr').classList.contains('show')) checkEmail(false); });
  $('phoneInput').addEventListener('blur',function(){ if(($('phoneInput').value||'').trim()) checkEmail(true); });
  $('passInput').addEventListener('input',function(){ if($('passErr').classList.contains('show')) checkPass(false); if($('confirmInput').value) checkConfirm(false); });
  $('confirmInput').addEventListener('input',function(){ if($('confirmErr').classList.contains('show')||($('confirmInput').value||'').length>=($('passInput').value||'').length) checkConfirm(false); });
  ['phoneInput','passInput','confirmInput'].forEach(function(id){ $(id).addEventListener('keydown',function(e){ if(e.key==='Enter'){ e.preventDefault(); window.doAuth(); } }); });
  var sm=window.setAuthMode;
  window.setAuthMode=function(mode){
    var was=window.authMode, r=sm.apply(this,arguments);
    $('confirmField').classList.toggle('open',mode==='signup');
    if(was!==mode){ clearAll(); $('confirmInput').value=''; }
    return r;
  };
})();
