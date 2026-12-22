(function(){
//#if app
  var order={home:0,pay:1,req:2}, cur='home';
//#else
  var order={home:0,pay:1,hist:1.5,req:2}, cur='home';
//#endif
  function wrap(){
    var T=window.rfTp; if(!T||T.__smooth||!T.go) return false; T.__smooth=1;
    var orig=T.go;
    T.go=function(t,el){
      var self=this, args=arguments;
      var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
      if(!document.startViewTransition||reduce||t===cur){ cur=t; return orig.apply(self,args); }
      document.documentElement.style.setProperty('--rf-dir',(order[t]||0)>=(order[cur]||0)?1:-1);
      cur=t;
      try{ document.startViewTransition(function(){ orig.apply(self,args); }); }
      catch(e){ orig.apply(self,args); }
    };
    return true;
  }
  var n=0,iv=setInterval(function(){ if(wrap()||++n>60) clearInterval(iv); },250);
})();
