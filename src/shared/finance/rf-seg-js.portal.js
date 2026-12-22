(function(){
  var raf=0;
  function sync(){ raf=0;
    /* batched: create indicators, then read every position in one go, then write. (Reading and writing one strip at a time forced a re-layout per strip.) */
    var segs=[].slice.call(document.querySelectorAll('.fn-seg,.plot-filter,.cp-tabs')), jobs=[];
    segs.forEach(function(seg){
      var on=seg.querySelector(':scope>button.on,:scope>.filter-chip.active'), ind=seg.querySelector(':scope>.fn-ind'), fresh=false;
      if(!ind){ ind=document.createElement('i'); ind.className='fn-ind'; ind.setAttribute('aria-hidden','true'); ind.style.transition='none'; seg.insertBefore(ind,seg.firstChild); fresh=true; }
      jobs.push({seg:seg,on:on,ind:ind,fresh:fresh});
    });
    jobs.forEach(function(j){   /* reads only */
      var on=j.on; if(!on||!on.offsetWidth){ j.hide=true; return; }
      j.x=on.offsetLeft; j.w=on.offsetWidth; j.h=on.offsetHeight; j.y=on.offsetTop; j.k=j.x+'|'+j.w+'|'+j.h+'|'+j.y;
      if(j.ind.getAttribute('data-k')===j.k){ j.same=true; return; }
      try{ j.br=getComputedStyle(on).borderRadius; }catch(e){ j.br=''; }
    });
    var firsts=[];
    jobs.forEach(function(j){   /* writes only */
      var ind=j.ind; if(j.hide){ ind.style.opacity='0'; return; }
      ind.style.opacity='1'; if(j.same) return;
      var key=(j.seg.id||'')+'.'+j.seg.className.replace(/\s+/g,'.'), P=(window.__indPrev=window.__indPrev||{}), pv=P[key];
      var first=j.fresh||!ind.hasAttribute('data-k'), from=(first&&pv&&Date.now()-pv.t<1500&&pv.k!==j.k)?pv:null;
      j.first=first; j.from=from;
      if(first){
        ind.style.transition='none'; if(j.br) ind.style.borderRadius=j.br;
        var f=from||{x:j.x,y:j.y,w:j.w,h:j.h};
        ind.style.width=f.w+'px'; ind.style.height=f.h+'px'; ind.style.transform='translate('+f.x+'px,'+f.y+'px)';
        firsts.push(j);
      }
      P[key]={x:j.x,y:j.y,w:j.w,h:j.h,k:j.k,t:Date.now()};
    });
    if(firsts.length) void firsts[0].ind.offsetWidth;   /* one reflow for all new indicators */
    jobs.forEach(function(j){
      if(j.hide||j.same) return; var ind=j.ind;
      if(j.first) ind.style.transition='';
      if(!j.first||j.from){ ind.style.width=j.w+'px'; ind.style.height=j.h+'px'; ind.style.transform='translate('+j.x+'px,'+j.y+'px)'; }
      ind.setAttribute('data-k',j.k);
    });
  }
  var SEL='.fn-seg,.plot-filter,.cp-tabs';
  function rel(n){ if(!n||n.nodeType!==1) return false; if(n.matches&&n.matches(SEL)) return true; if(n.closest&&n.closest(SEL)) return true; return !!(n.querySelector&&n.querySelector(SEL)); }
  function q(){ if(!raf) raf=requestAnimationFrame(function(){ raf=requestAnimationFrame(sync); }); }
  new MutationObserver(function(ms){ for(var i=0;i<ms.length;i++){ var r=ms[i]; if(r.type==='attributes'){ if(rel(r.target)){ q(); return; } } else { for(var j=0;j<r.addedNodes.length;j++){ if(rel(r.addedNodes[j])){ q(); return; } } if(rel(r.target)){ q(); return; } } } }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
  window.addEventListener('resize',q); if(document.fonts&&document.fonts.ready) document.fonts.ready.then(q); q();
})();
