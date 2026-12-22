/* SMOOTH CORE: runs first. (1) page-wide DOM watchers are throttled so they stop re-running on every tiny change,
   (2) background timers sleep while the tab is hidden, (3) a light "scrolling" flag lets CSS skip hover work mid-scroll. */
(function(){
  var MO=window.MutationObserver;
  if(MO&&!MO.__rfSmooth){
    var GAP=220;
    var W=function(cb){
      var self=this, q=[], timer=0, heavy=false, lastRun=0;
      function flush(){ timer=0; lastRun=performance.now(); var r=q; q=[]; if(!r.length) return; try{ cb.call(self,r,self); }catch(e){ try{console.error(e);}catch(_){} } }
      function arm(){
        if(timer) return;
        var wait=Math.max(0,GAP-(performance.now()-lastRun));
        if(document.hidden) wait=Math.max(wait,1000);
        timer=wait>16?setTimeout(function(){ requestAnimationFrame(flush); },wait):requestAnimationFrame(flush)&&-1;
        if(timer===-1) timer=1;
      }
      this._o=new MO(function(recs){
        if(!heavy) return cb.call(self,recs,self);
        for(var i=0;i<recs.length;i++) q.push(recs[i]);
        arm();
      });
      this._set=function(h){ heavy=h; };
      this._clear=function(){ q=[]; };
    };
    W.prototype.observe=function(t,o){
      if(o&&o.subtree&&(t===document.body||t===document.documentElement||t===document)) this._set(true);
      return this._o.observe(t,o);
    };
    W.prototype.disconnect=function(){ this._clear(); return this._o.disconnect(); };
    W.prototype.takeRecords=function(){ return this._o.takeRecords(); };
    W.__rfSmooth=true;
    window.MutationObserver=W;
  }
  var SI=window.setInterval;
  window.setInterval=function(f,t){
    if(typeof f!=='function'||!(t<=5000)) return SI.apply(window,arguments);
    var rest=[].slice.call(arguments,2);
    return SI.apply(window,[function(){ if(document.hidden) return; return f.apply(this,arguments); },t].concat(rest));
  };
  var root=document.documentElement, st=0;
  window.addEventListener('scroll',function(){
    if(!st) root.classList.add('rf-scrolling');
    clearTimeout(st);
    st=setTimeout(function(){ st=0; root.classList.remove('rf-scrolling'); },140);
  },{passive:true,capture:true});
})();
