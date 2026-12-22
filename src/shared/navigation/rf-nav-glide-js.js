(function(){
  var nav,g,raf=0;
  function ensure(){
    nav=document.getElementById('navItems'); if(!nav) return false;
    g=nav.querySelector('.nav-glide');
    if(!g){ g=document.createElement('div'); g.className='nav-glide snap'; nav.appendChild(g); }
    return true;
  }
  function place(){
    raf=0; if(!ensure()) return;
//#if portal
    if(window.innerWidth<=899){ var sb0=document.querySelector('.sidebar'); if(sb0&&!sb0.classList.contains('open')){ g.__stale=1; return; } }   /* drawer closed: nothing to measure, keep the first paint free */
//#endif
    var a=nav.querySelector('.nav-item.active');
//#if app
    if(!a||!a.offsetHeight){ g.classList.remove('on'); nav.classList.remove('has-glide'); return; }
//#else
    if(!a||!a.offsetHeight){ if(g.classList.contains('on')) g.classList.remove('on'); if(nav.classList.contains('has-glide')) nav.classList.remove('has-glide'); return; }
//#endif
    var first=!g.classList.contains('on');
//#if app
    if(first) g.classList.add('snap');
//#else
    if(first&&!g.classList.contains('snap')) g.classList.add('snap');
//#endif
    g.style.height=a.offsetHeight+'px';
    g.style.transform='translate3d(0,'+a.offsetTop+'px,0)';
//#if app
    nav.classList.add('has-glide'); g.classList.add('on');
//#else
    if(!nav.classList.contains('has-glide')) nav.classList.add('has-glide'); if(first) g.classList.add('on');
//#endif
    if(first){ void g.offsetWidth; requestAnimationFrame(function(){ g.classList.remove('snap'); }); }
  }
//#if app
  function sync(){ if(!raf) raf=requestAnimationFrame(place); }
//#else
  function sync(){ if(!raf) raf=requestAnimationFrame(function(){ raf=requestAnimationFrame(place); }); }
//#endif
  function boot(){
    if(!ensure()) return setTimeout(boot,300);
    new MutationObserver(function(m){
      if(m.every(function(r){ return r.target===g || (r.addedNodes.length+r.removedNodes.length>0 && [].every.call(r.addedNodes,function(n){return n===g;}) && !r.removedNodes.length); })) return;
      sync();
    }).observe(nav,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
    window.addEventListener('resize',sync);
    document.addEventListener('click',function(e){ if(e.target.closest&&e.target.closest('#navItems .nav-item')) sync(); },true);
    setInterval(function(){ if(!document.hidden) sync(); },1500);   /* catches badges/layout shifts */
//#if portal
    var ots=window.toggleSidebar; if(typeof ots==='function') window.toggleSidebar=function(){ var r=ots.apply(this,arguments); setTimeout(sync,30); setTimeout(sync,360); return r; };
//#endif
    sync();
  }
  boot();
})();
