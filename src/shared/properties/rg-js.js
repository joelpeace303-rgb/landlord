/* Where your rent goes: hover or tap a slice or card to focus it */
function rgSel(el,i){
  const root=el.closest('.rg'); if(!root) return;
  const x=root.querySelectorAll('.rg-card')[i], c=root.querySelector('.rg-in');
  root.classList.add('hov');
  root.querySelectorAll('.rg-seg,.rg-card').forEach(n=>n.classList.toggle('on',+n.dataset.i===i));
  c.querySelector('small').textContent=x.querySelector('.rg-tx b').textContent;
  c.querySelector('b').textContent=x.querySelector('.rg-am b').textContent;
  c.querySelector('span').textContent=x.querySelector('.rg-am small').textContent;
  c.style.setProperty('--c',getComputedStyle(x).getPropertyValue('--c'));
}
function rgOff(el){
  const root=el.closest('.rg'); if(!root) return; root.classList.remove('hov');
  root.querySelectorAll('.on').forEach(n=>n.classList.remove('on'));
//#if app
  const c=root.querySelector('.rg-in'); c.querySelector('small').textContent=root.dataset.n||'Your payout'; c.querySelector('b').textContent=root.dataset.v; c.querySelector('span').textContent=root.dataset.p; c.style.removeProperty('--c');
//#else
  const c=root.querySelector('.rg-in'); c.querySelector('small').textContent='Your payout'; c.querySelector('b').textContent=root.dataset.v; c.querySelector('span').textContent=root.dataset.p; c.style.removeProperty('--c');
//#endif
}
document.addEventListener('touchstart',e=>{ if(!e.target.closest('.rg-seg,.rg-card')) document.querySelectorAll('.rg.hov').forEach(r=>rgOff(r.querySelector('.rg-body'))); },{passive:true});
