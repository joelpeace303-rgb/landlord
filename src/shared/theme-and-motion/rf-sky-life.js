/* Light-mode toggle: drifting clouds and flying birds */
(function(){
  const NS='http://www.w3.org/2000/svg';
  const mk=(n,a)=>{ const e=document.createElementNS(NS,n); for(const k in a) e.setAttribute(k,a[k]); return e; };
  function populate(){
    document.querySelectorAll('.ts-day').forEach(day=>{
      if(day.dataset.life) return; day.dataset.life='1';
      const drift=mk('g',{class:'ts-drift'}); while(day.firstChild) drift.appendChild(day.firstChild); day.appendChild(drift);
      const far=mk('g',{class:'ts-drift2'});
      [[-30,10,7,3],[-22,12,5,3.2],[-60,34,9,3.6],[-50,31,6.5,4]].forEach(c=>far.appendChild(mk('ellipse',{class:'cl sm',cx:c[0],cy:c[1],rx:c[2],ry:c[3]})));
      day.insertBefore(far,drift);
      [[8,'b1'],[20,'b2'],[28,'b3']].forEach(b=>{ const g=mk('g',{class:'ts-bird '+b[1],transform:'translate(0 '+b[0]+')'}); const w=mk('g',{class:'ts-fly'}); w.appendChild(mk('path',{class:'wing',d:'M0 0q1.6-2.4 3.2 0q1.6-2.4 3.2 0'})); g.appendChild(w); day.appendChild(g); });
    });
  }
  populate(); document.addEventListener('DOMContentLoaded',populate); setTimeout(populate,400);
})();
