(function(){
  /* 1) number count-ups: ~30 updates a second instead of 60, and never more than 700ms. Many at once was forcing layout every frame. */
  window.animateCountUp=function(el,target,duration){
    duration=Math.min(duration||700,700);
    var f=el.dataset.fmt, fmt=f==='int'?function(v){return String(v);}:f==='pct'?function(v){return v+'%';}:money, t0=performance.now(), last=0;
    function tick(now){
      var p=Math.min((now-t0)/duration,1);
      if(p<1&&now-last<32){ requestAnimationFrame(tick); return; }
      last=now; el.textContent=fmt(p<1?Math.round(target*(1-Math.pow(1-p,3))):target);
      if(p<1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  };
  /* 2) new pages ease in once the main area is replaced */
  var main=document.getElementById('main');
  if(main&&window.MutationObserver&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    new MutationObserver(function(m){
      for(var i=0;i<m.length;i++) if(m[i].addedNodes.length){ var el=main.firstElementChild; if(el&&!el.classList.contains('page-fade')){ el.classList.remove('rf-enter'); void el.offsetWidth; el.classList.add('rf-enter'); } break; }
    }).observe(main,{childList:true});
  }
  /* 3) photos load lazily and decode off the main thread */
  function imgs(root){ (root.querySelectorAll?root.querySelectorAll('img:not([loading])'):[]).forEach(function(i){ i.loading='lazy'; i.decoding='async'; }); }
  imgs(document); new MutationObserver(function(ms){ ms.forEach(function(m){ m.addedNodes.forEach(function(n){ if(n.nodeType===1){ if(n.tagName==='IMG'&&!n.hasAttribute('loading')){ n.loading='lazy'; n.decoding='async'; } else imgs(n); } }); }); }).observe(document.body,{childList:true,subtree:true});
  /* 4) stop decorative loops when the tab is hidden */
  document.addEventListener('visibilitychange',function(){ document.documentElement.classList.toggle('rf-hidden',document.hidden); });
})();
