(function(){
  function SC(el,c,on){ if(el.classList.contains(c)!==!!on) el.classList.toggle(c,!!on); }
  var bar=null, PRI=['overview','home','collections','payments','tenants','expenses','finance','properties','units'];
  var MORE='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/></svg>';
  function mobile(){ return window.matchMedia&&matchMedia('(max-width:899px)').matches; }
  function label(el){ return (el.textContent||'').trim().replace(/\s+\d+$/,''); }
  function sync(){
    var nav=document.getElementById('navItems'), items=nav?[].slice.call(nav.querySelectorAll('.nav-item')):[];
    var app=document.querySelector('.sidebar');
    if(!items.length||!mobile()||!app||getComputedStyle(document.querySelector('.mobile-topbar')||document.body).display==='none'){ if(bar){ bar.style.display='none'; } SC(document.body,'has-bnav',false); return; }
    var chosen=[]; PRI.forEach(function(k){ if(chosen.length<5){ var m=items.filter(function(i){ return label(i).toLowerCase()===k; })[0]; if(m&&chosen.indexOf(m)<0) chosen.push(m); } });
    items.forEach(function(i){ if(chosen.length<5&&chosen.indexOf(i)<0) chosen.push(i); });
    chosen.sort(function(a,b){ return items.indexOf(a)-items.indexOf(b); });
    var key=chosen.map(label).join('|');
    if(!bar){ bar=document.createElement('nav'); bar.id='rfBN'; bar.setAttribute('aria-label','Main'); document.body.appendChild(bar); }
    bar.style.display='';
    if(bar.getAttribute('data-k')!==key){
      bar.innerHTML=''; bar.setAttribute('data-k',key);
      chosen.forEach(function(it){ var b=document.createElement('button'); b.type='button'; var ic=it.querySelector('svg'); b.innerHTML=(ic?'<svg viewBox="'+(ic.getAttribute('viewBox')||'0 0 24 24')+'" aria-hidden="true">'+ic.innerHTML+'</svg>':'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/></svg>')+'<span>'+label(it)+'</span>'; b.onclick=function(){ it.click(); if(typeof closeSidebar==='function') closeSidebar(); window.scrollTo({top:0,behavior:'smooth'}); }; b._it=it; bar.appendChild(b); });
      var m=document.createElement('button'); m.type='button'; m.className='more'; m.setAttribute('aria-label','More menu'); m.innerHTML=MORE+'<span>More</span>'; m.onclick=function(){ if(typeof toggleSidebar==='function') toggleSidebar(); }; bar.appendChild(m);
    }
    var anyOn=false; [].forEach.call(bar.children,function(b){ if(b._it){ var on=b._it.classList.contains('active'); SC(b,'on',on); if(on) anyOn=true; if(on) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current'); } });
    var more=bar.querySelector('.more'); if(more) SC(more,'on',!anyOn);
    var open=document.querySelector('.sidebar.open'); SC(bar,'hide',!!open||document.body.classList.contains('kb-open'));
    SC(document.body,'has-bnav',true);
  }
  var raf=0; function q(){ if(!raf) raf=requestAnimationFrame(function(){ raf=0; try{ sync(); }catch(e){} }); }
  function rel(n){ return !!(n&&n.nodeType===1&&(n===document.body||n.id==='navItems'||n.id==='rfBN'||n.id==='app'||(n.closest&&n.closest('#navItems,.sidebar,.overlay,#rfBN,.mobile-topbar')))); }
  new MutationObserver(function(ms){ for(var i=0;i<ms.length;i++){ if(rel(ms[i].target)){ q(); return; } } }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
  window.addEventListener('resize',q);
  document.addEventListener('focusin',function(e){ if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)){ document.body.classList.add('kb-open'); q(); } });
  document.addEventListener('focusout',function(){ setTimeout(function(){ var a=document.activeElement; if(!a||!/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)){ document.body.classList.remove('kb-open'); q(); } },80); });
  q();
})();
