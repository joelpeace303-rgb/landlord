(function(){
  var orig=window.enterApp, busy=false;
  if(typeof orig!=='function') return;
  window.enterApp=function(){
    var a=document.getElementById('auth'), app=document.getElementById('app'), d=document.documentElement, self=this, args=arguments;
    var signingIn=a && app && !app.classList.contains('active') && a.style.display!=='none' && a.offsetParent!==null
      && document.readyState==='complete' && !d.classList.contains('rf-pre') && !d.classList.contains('rf-pre-go')
      && !(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
    if(!signingIn) return orig.apply(self,args);
    if(busy) return;
    busy=true;
    a.classList.add('rf-leaving');
    setTimeout(function(){
      try{ orig.apply(self,args); }
      finally{
        a.classList.remove('rf-leaving'); busy=false;
        try{ window.scrollTo(0,0); }catch(e){}
      }
    },260);
  };
})();
