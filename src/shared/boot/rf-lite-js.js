(function(){
  var root=document.documentElement, KEY='rf_lite';
  function get(){ try{ return localStorage.getItem(KEY); }catch(e){ return null; } }
  function set(v){ try{ localStorage.setItem(KEY,v); }catch(e){} }
  window.rfLite=function(on){ root.classList.toggle('rf-lite',!!on); set(on?'1':'0'); return !!on; };
  var saved=get();
  if(saved==='1'){ root.classList.add('rf-lite'); return; }
  if(saved==='0') return;
  var weak=(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4)||(navigator.deviceMemory&&navigator.deviceMemory<=4);
  if(weak) root.classList.add('rf-lite');
  /* measure real smoothness a few seconds after the page settles; turn effects down if it stutters */
  function probe(){
    var ts=[],last=performance.now(),st=last;
    (function f(t){ ts.push(t-last); last=t;
      if(t-st<2500) return requestAnimationFrame(f);
      ts.shift(); var avg=ts.reduce(function(a,b){return a+b;},0)/Math.max(1,ts.length);
      if(avg>26&&!document.hidden&&!root.classList.contains('rf-lite')){ root.classList.add('rf-lite'); }
    })(last);
  }
  setTimeout(function(){ if(!document.hidden) requestAnimationFrame(probe); },5000);
})();
