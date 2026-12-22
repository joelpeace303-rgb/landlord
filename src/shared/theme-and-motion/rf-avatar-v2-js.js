(function(){
  const HTML='<span class="f-head"><i class="f-rim"></i><i class="f-hl"></i><i class="f-ch l"></i><i class="f-ch r"></i><i class="f-b l"></i><i class="f-b r"></i><i class="f-e l"></i><i class="f-e r"></i><i class="f-m"></i></span><span class="f-tk"><b></b><b></b><b></b></span>';
  function dress(){ document.querySelectorAll('.ai-orb,.lv-o').forEach(o=>{ if(o.dataset.face!=='2'){ o.dataset.face='2'; o.innerHTML=HTML; } }); }
  dress();
  let q=false; new MutationObserver(()=>{ if(!q){ q=true; requestAnimationFrame(()=>{ q=false; dress(); }); } }).observe(document.body,{childList:true,subtree:true});
  /* head turns and eyes follow the pointer; now and then it glances around on its own */
  let px=null,py=null,tick=false,idle=0;
  function aim(){ tick=false;
    document.querySelectorAll('[data-face="2"]').forEach(o=>{ const r=o.getBoundingClientRect(); if(!r.width) return;
      let dx=px-(r.left+r.width/2), dy=py-(r.top+r.height/2); const d=Math.hypot(dx,dy)||1, k=Math.min(1,d/220);
      const ux=dx/d*k, uy=dy/d*k;
      o.style.setProperty('--tx',ux.toFixed(3)); o.style.setProperty('--ty',uy.toFixed(3));
      o.style.setProperty('--ex',(ux*.05).toFixed(3)+'em'); o.style.setProperty('--ey',(uy*.045).toFixed(3)+'em'); }); }
  addEventListener('pointermove',e=>{ px=e.clientX; py=e.clientY; idle=Date.now(); if(!tick){ tick=true; requestAnimationFrame(aim); } },{passive:true});
  setInterval(()=>{ if(document.hidden||Date.now()-idle<4000) return;
    const a=Math.random()*Math.PI*2, o=document.querySelector('[data-face="2"]'); if(!o) return; const r=o.getBoundingClientRect();
    px=r.left+r.width/2+Math.cos(a)*180; py=r.top+r.height/2+Math.sin(a)*120; if(!tick){ tick=true; requestAnimationFrame(aim); } },3200);
})();
