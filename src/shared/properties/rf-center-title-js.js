(function(){
  function sync(){
    var m=document.getElementById('main'), t=m&&m.querySelector('.tl-center[data-title]'), on=!!t, txt=on?t.getAttribute('data-title'):'';
    document.body.classList.toggle('has-pg-title',on);
    ['tbTitle','dkTitle'].forEach(function(id){ var e=document.getElementById(id); if(e&&e.textContent!==txt) e.textContent=txt; });
  }
  function boot(){ var m=document.getElementById('main'); if(!m){ setTimeout(boot,300); return; } new MutationObserver(sync).observe(m,{childList:true}); sync(); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
})();
