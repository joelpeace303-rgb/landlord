(function(){
  var d=document.documentElement;
  function reveal(){
    if(!d.classList.contains('rf-pre')) return;
    requestAnimationFrame(function(){requestAnimationFrame(function(){
      d.classList.add('rf-pre-go');d.classList.remove('rf-pre');
      setTimeout(function(){d.classList.remove('rf-pre-go')},600);
    })});
  }
  var fontsReady=(document.fonts&&document.fonts.ready)?document.fonts.ready:Promise.resolve();
  var cap=new Promise(function(r){setTimeout(r,900)});
  var parsed=new Promise(function(r){ if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',r); else r(); });   /* wait for every later script, so old designs never show */
  Promise.all([parsed,Promise.race([fontsReady,cap])]).then(function(){
    if(document.readyState==='complete') reveal(); else window.addEventListener('load',reveal,{once:true});
  });
  function stage(id){
    var el=document.getElementById(id); if(!el) return;
    el.classList.remove('rf-stage-in'); void el.offsetWidth; el.classList.add('rf-stage-in');
    setTimeout(function(){el.classList.remove('rf-stage-in')},650);
  }
  var oe=window.enterApp;
  if(typeof oe==='function') window.enterApp=function(){ var r=oe.apply(this,arguments); stage('app'); return r; };
  var so=window.signOut;
  if(typeof so==='function') window.signOut=function(){ var r=so.apply(this,arguments); stage('auth'); try{window.scrollTo(0,0)}catch(e){} return r; };
  var main=document.getElementById('main'), lastKey='', raf=0;
  if(main&&window.MutationObserver){
    new MutationObserver(function(){
      if(raf) return;
      raf=requestAnimationFrame(function(){
        raf=0;
        var h=main.querySelector('h1,h2,.page-title,.title');
        var key=(h?h.textContent.trim():'')+'|'+main.children.length;
        if(!main.children.length){lastKey='';return;}
        var t=(h?h.textContent.trim():key);
        if(t===lastKey) return;
        lastKey=t;
//#if app
        main.classList.remove('rf-main-in'); void main.offsetWidth; main.classList.add('rf-main-in');
        setTimeout(function(){main.classList.remove('rf-main-in')},400);
//#else
        /* page entrance now handled by CSS (rf-quick); no forced reflow here */
//#endif
      });
    }).observe(main,{childList:true});
  }
})();
