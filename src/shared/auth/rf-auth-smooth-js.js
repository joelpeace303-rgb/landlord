(function(){
  const reduce=()=>window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  function replay(){
    const a=document.getElementById('auth'); if(!a) return;
    a.querySelectorAll('.auth-card>*').forEach((el,i)=>el.style.setProperty('--i',i));
    a.querySelectorAll('.as-brand,.as-main>*').forEach((el,i)=>el.style.setProperty('--i',i));
    a.classList.remove('rf-enter'); a.classList.add('rf-enter');
    clearTimeout(replay.t); replay.t=setTimeout(()=>a.classList.remove('rf-enter'),1400);
  }
  /* Sign in <-> Register: the card glides to its new height instead of jumping */
  const orig=window.setAuthMode;
  window.setAuthMode=function(mode){
    const card=document.getElementById('authCard');
    if(!card||mode===authMode||reduce()||!card.animate) return orig.apply(this,arguments);
    const h0=card.offsetHeight;
    const r=orig.apply(this,arguments);
    const h1=card.offsetHeight;
    if(Math.abs(h1-h0)>1){
      card.classList.add('rf-morph');
      const an=card.animate([{height:h0+'px'},{height:h1+'px'}],{duration:360,easing:'cubic-bezier(.22,1,.36,1)'});
      const done=()=>card.classList.remove('rf-morph');
      an.onfinish=done; an.oncancel=done;
    }
    return r;
  };
  /* replay the entrance after signing out, like a fresh refresh */
  /* money(): reuse one number formatter (toLocaleString per call was slow inside count-up ticks) */
  try{ const nf=new Intl.NumberFormat(); const om=window.money; if(typeof om==='function') window.money=function(n){ return typeof n==='number'?'KSh '+nf.format(n):om(n); }; }catch(e){}
  const so=window.signOut;
  if(so) window.signOut=function(){ const r=so.apply(this,arguments); requestAnimationFrame(replay); return r; };
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',replay); else replay();
})();
