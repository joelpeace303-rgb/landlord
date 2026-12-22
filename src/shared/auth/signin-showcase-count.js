/* Sign-in showcase: count the sample card up from 0 on first open */
(function(){
  const box=document.querySelector('.as-preview');
  if(!box || !window.matchMedia || !matchMedia('(min-width:901px)').matches) return; /* no offsetParent: it forced a full layout mid-parse */
  const pct=box.querySelector('.as-ring b'), amt=box.querySelector('.as-pv-text strong');
  const TARGET_PCT=72, TARGET_AMT=87500, DUR=1300;
  function render(k){
    const p=Math.round(TARGET_PCT*k);
    box.style.setProperty('--p',(TARGET_PCT*k)+'%');
    pct.textContent=p+'%';
    amt.textContent='KSh '+String(Math.round(TARGET_AMT*k)).replace(/\B(?=(\d{3})+(?!\d))/g,',');
  }
  if(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches){ render(1); return; }
  render(0);
  let t0=null;
  function step(t){
    if(t0===null) t0=t+700;            // wait for the entrance animation to finish first
    const k=Math.min(Math.max((t-t0)/DUR,0),1);
    render(1-Math.pow(1-k,3));         // ease-out
    if(k<1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
})();
