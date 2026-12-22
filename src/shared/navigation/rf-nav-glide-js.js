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
    var a=nav.querySelector('.nav-item.active');
    if(!a||!a.offsetHeight){ g.classList.remove('on'); nav.classList.remove('has-glide'); return; }
    var first=!g.classList.contains('on');
    if(first) g.classList.add('snap');
    g.style.height=a.offsetHeight+'px';
    g.style.transform='translate3d(0,'+a.offsetTop+'px,0)';
    nav.classList.add('has-glide'); g.classList.add('on');
    if(first){ void g.offsetWidth; requestAnimationFrame(function(){ g.classList.remove('snap'); }); }
  }
  function sync(){ if(!raf) raf=requestAnimationFrame(place); }
  function boot(){
    if(!ensure()) return setTimeout(boot,300);
    new MutationObserver(function(m){
      if(m.every(function(r){ return r.target===g || (r.addedNodes.length+r.removedNodes.length>0 && [].every.call(r.addedNodes,function(n){return n===g;}) && !r.removedNodes.length); })) return;
      sync();
    }).observe(nav,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
    window.addEventListener('resize',sync);
    document.addEventListener('click',function(e){ if(e.target.closest&&e.target.closest('#navItems .nav-item')) sync(); },true);
    setInterval(function(){ if(!document.hidden) sync(); },1500);   /* catches badges/layout shifts */
    sync();
  }
  boot();
})();
