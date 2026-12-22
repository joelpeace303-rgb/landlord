(function(){
  var prev=null, f=window.setAuthMode;
  if(typeof f!=='function') return;
  function clear(mode){
    ['phoneInput','passInput','confirmInput','nameInput'].forEach(function(id){ var e=document.getElementById(id); if(e){ e.value=''; try{ e.dispatchEvent(new Event('input',{bubbles:true})); }catch(x){} } });
    var p=document.getElementById('passInput'); if(p){ p.type='password'; p.setAttribute('autocomplete',mode==='signup'?'new-password':'current-password'); }
    var m=document.getElementById('phoneInput'); if(m) m.setAttribute('autocomplete',mode==='signup'?'off':'email');
    ['emailErr','passErr','confirmErr'].forEach(function(id){ var e=document.getElementById(id); if(e){ e.textContent=''; e.classList.remove('show'); } });
    document.querySelectorAll('#auth .field.has-err').forEach(function(x){ x.classList.remove('has-err'); });
  }
  window.setAuthMode=function(mode){
    var changed=(prev!==null&&prev!==mode); prev=mode;
    var r=f.apply(this,arguments);
    if(changed){ clear(mode); setTimeout(function(){ if(prev===mode) clear(mode); },60); }
    return r;
  };
  prev=(typeof authMode!=='undefined')?authMode:'signin';
})();
