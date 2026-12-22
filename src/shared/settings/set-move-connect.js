/* Settings: give "Connect your caretaker" its own spot in the grid instead of hanging off Workspace */
(function(){
  var busy=0;
  function fix(){ busy=0;
    var m=document.getElementById('jn-card-mount'), cols=document.querySelector('.set-cols'); if(!m||!cols||m.parentNode===cols) return;
    var pref=null; [].forEach.call(cols.children,function(c){ var t=c.querySelector&&c.querySelector('.sg-t'); if(t&&/^\s*Preferences\s*$/i.test(t.textContent)) pref=c; });
    cols.insertBefore(m,pref||null);
  }
  function go(){ var main=document.getElementById('main'); if(!main){ setTimeout(go,400); return; }
    new MutationObserver(function(){ if(!busy){ busy=1; requestAnimationFrame(fix); } }).observe(main,{childList:true,subtree:true}); fix(); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',go); else go();
})();
