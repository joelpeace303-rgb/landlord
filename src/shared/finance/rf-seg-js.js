(function(){
  var raf=0;
  function sync(){ raf=0;
    [].forEach.call(document.querySelectorAll('.fn-seg,.plot-filter,.cp-tabs'),function(seg){
      var on=seg.querySelector('button.on,.filter-chip.active'), ind=seg.querySelector('.fn-ind'), fresh=false;
      if(!ind){ ind=document.createElement('i'); ind.className='fn-ind'; ind.setAttribute('aria-hidden','true'); ind.style.transition='none'; seg.insertBefore(ind,seg.firstChild); fresh=true; }
      if(!on||!on.offsetWidth){ ind.style.opacity='0'; return; }
      ind.style.opacity='1';
      try{ ind.style.borderRadius=getComputedStyle(on).borderRadius; }catch(e){}
      var x=on.offsetLeft, w=on.offsetWidth, h=on.offsetHeight, y=on.offsetTop, k=x+'|'+w+'|'+h+'|'+y;
      if(ind.getAttribute('data-k')===k) return;
      var key=(seg.id||'')+'.'+seg.className.replace(/\s+/g,'.'), P=(window.__indPrev=window.__indPrev||{}), pv=P[key];
      var first=fresh||!ind.hasAttribute('data-k'), from=(first&&pv&&Date.now()-pv.t<1500&&pv.k!==k)?pv:null;
      if(first){
        ind.style.transition='none';
        var f=from||{x:x,y:y,w:w,h:h};
        ind.style.width=f.w+'px'; ind.style.height=f.h+'px'; ind.style.transform='translate('+f.x+'px,'+f.y+'px)'; void ind.offsetWidth;
        ind.style.transition='';
      }
      if(!first||from){ ind.style.width=w+'px'; ind.style.height=h+'px'; ind.style.transform='translate('+x+'px,'+y+'px)'; }
      ind.setAttribute('data-k',k); P[key]={x:x,y:y,w:w,h:h,k:k,t:Date.now()};
    });
  }
  function q(){ if(!raf) raf=requestAnimationFrame(sync); }
  new MutationObserver(q).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
  window.addEventListener('resize',q); if(document.fonts&&document.fonts.ready) document.fonts.ready.then(q); q();
})();
