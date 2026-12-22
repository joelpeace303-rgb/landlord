function pwToggle(b){ const i=document.getElementById('passInput'); const show=i.type==='password'; i.type=show?'text':'password'; b.classList.toggle('on',show); b.setAttribute('aria-label',show?'Hide password':'Show password'); }
(function(){
  const pwScore=v=>{ let n=0; if(v.length>=8)n++; if(/[a-z]/.test(v)&&/[A-Z]/.test(v))n++; if(/\d/.test(v))n++; if(/[^A-Za-z0-9]/.test(v)||v.length>=12)n++; return n; };
  const pi=document.getElementById('passInput'); if(!pi) return;
  pi.addEventListener('input',()=>{ const v=pi.value, m=document.getElementById('pwMeter'), h=document.getElementById('pwHint'), up=document.getElementById('modeTabs').classList.contains('right'), sc=pwScore(v);
    m.className='pw-meter'+(up&&v?' on s'+sc:''); h.textContent=up&&v?['Too weak','Weak','Fair','Good','Strong'][sc]:''; });
  const pe=document.getElementById('phoneInput'); if(pe) pe.addEventListener('keydown',e=>{ if(e.key==='Enter') pi.focus(); });
  pi.addEventListener('keyup',e=>{ const h=document.getElementById('authCaps'); if(h) h.hidden=!(e.getModifierState&&e.getModifierState('CapsLock')); });
})();
