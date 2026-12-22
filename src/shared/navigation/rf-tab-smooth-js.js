(function(){
  var timer=null;
  document.addEventListener('click',function(e){
    if(!e.isTrusted) return;                       /* only real taps; programmatic refreshes pass straight through */
    var el=e.target&&e.target.closest?e.target.closest('#navItems .nav-item'):null; if(!el) return;
    var main=document.getElementById('main');
    if(!main||el.classList.contains('active')||(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    document.querySelectorAll('#navItems .nav-item').forEach(function(n){ n.classList.toggle('active',n===el); });
    try{ if(typeof closeSidebar==='function') closeSidebar(); }catch(_){}
    main.classList.add('rf-leave'); clearTimeout(timer);
    timer=setTimeout(function(){
      main.classList.remove('rf-leave');
      try{ window.scrollTo(0,0); main.scrollTop=0; }catch(_){}
      el.click();                                   /* untrusted click: runs the tab's own handler */
    },150);
  },true);
})();
