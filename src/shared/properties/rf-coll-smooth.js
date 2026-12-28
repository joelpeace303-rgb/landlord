/* Smooth plot / status switching on the Rent collection page: the hero card, plot card and tenant rows fade out together,
   the new content is drawn while they are hidden, then fades in, and the panel height is held so nothing jumps. */
(function(){
  if(window.__rfCollSmooth) return; window.__rfCollSmooth=true;
  /* the old per-card entrance animation would replay on top of this fade and look like a blink */
  var st=document.createElement('style'); st.textContent='#collPlotCard .plot-card,#collLLPlots .plot-card,#collBody tr,#collBody td{animation:none!important}'; (document.head||document.documentElement).appendChild(st);
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches, busy=false, queued=null;
  function parts(sel){ var m=document.getElementById('main'); if(!m) return []; return [].slice.call(m.querySelectorAll(sel||'#collHero,#collBody,#collPlotCard,.page-fade>.plot-card.sel,#collEmpty')).filter(Boolean); }
  function run(change, sel){
    if(reduce||!document.getElementById('collBody')||!Element.prototype.animate){ change(); return; }
    if(busy){ queued=change; return; }
    busy=true;
    var panel=document.getElementById('tenantsPanel'), h=panel?panel.offsetHeight:0;
    if(panel&&h) panel.style.minHeight=h+'px';
    var out=parts(sel);
    var done=out.length?Promise.all(out.map(function(el){ return el.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(4px)'}],{duration:110,easing:'ease-out',fill:'forwards'}).finished.catch(function(){}); })):Promise.resolve();
    done.then(function(){
      change();
      parts(sel).forEach(function(el){ el.getAnimations().forEach(function(a){ a.cancel(); }); el.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:260,easing:'cubic-bezier(.16,1,.3,1)'}); });
      setTimeout(function(){ if(panel) panel.style.minHeight=''; busy=false; if(queued){ var q=queued; queued=null; run(q,sel); } },280);
    });
  }
  function wrap(name,same){
    var o=window[name]; if(typeof o!=='function') return;
    window[name]=function(v){
      if(same&&same(v)) return;
      var self=this, args=arguments;
      if(name==='setCollPlot') document.querySelectorAll('#collPlots .cp-tab').forEach(function(c){ var on=c.dataset.plot===String(v); c.classList.toggle('on',on); c.setAttribute('aria-selected',on); });
      run(function(){ o.apply(self,args); });
    };
  }
  window.rfSwap=run;
  wrap('setCollPlot',function(v){ return String(window.collPlot)===String(v); });
  wrap('setCollFilter',function(v){ return window.collectionsFilter===v; });
})();
