/* Payout breakdown: never show "Where your rent goes" twice, or the old banner next to it, whatever redraws the page. */
(function(){
  var busy=0;
  function fix(){
    busy=0;
    try{
      var main=document.getElementById('main'); if(!main) return;
      var rgs=main.querySelectorAll('.panel.rg'); if(!rgs.length) return;
      for(var i=1;i<rgs.length;i++) rgs[i].remove();
      if(!main.querySelector('#xpPickBtn')) [].forEach.call(main.querySelectorAll('.net-hero'),function(h){ h.remove(); });
      /* the month statement list ("November 2026, john" with Total collected ... Net payable) is removed */
      if(!main.querySelector('#xpPickBtn')) [].forEach.call(main.querySelectorAll('.panel'),function(p){ if(p.querySelector(':scope > .breakdown')) p.remove(); });
    }catch(e){}
  }
  function arm(){ var m=document.getElementById('main'); if(!m) return setTimeout(arm,300);
    new MutationObserver(function(){ if(!busy){ busy=1; requestAnimationFrame(fix); } }).observe(m,{childList:true,subtree:true}); }
  arm();
})();
