(function(){
  /* header shadow while scrolled, using one passive listener and one frame per scroll burst */
  var ticking=false, root=document.documentElement;
  function upd(){ ticking=false; root.classList.toggle('rf-scrolled',(window.scrollY||document.documentElement.scrollTop)>8); }
  addEventListener('scroll',function(){ if(!ticking){ ticking=true; requestAnimationFrame(upd); } },{passive:true}); upd();
  /* a new screen starts at the top, eased, instead of jumping from wherever the last one was scrolled */
  document.addEventListener('click',function(e){ var n=e.target.closest&&e.target.closest('.nav-item'); if(n&&(window.scrollY||0)>40){ try{ window.scrollTo({top:0,behavior:'smooth'}); }catch(x){ window.scrollTo(0,0); } } },true);
  /* keep the page visible while the browser is busy: hint the compositor only during a screen change */
  var main=document.getElementById('main'), t=null;
  document.addEventListener('click',function(e){ if(e.target.closest&&e.target.closest('.nav-item')&&main){ main.style.willChange='opacity,transform'; clearTimeout(t); t=setTimeout(function(){ main.style.willChange=''; },900); } },true);
})();
