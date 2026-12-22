/* Sidebar extras: a live count on Collections, and Settings set apart at the bottom */
(function(){
  function unpaid(){ try{ return DATA.landlords.reduce((a,l)=>a+l.tenants.filter(t=>t.status==='overdue').length,0); }catch(e){ return 0; } }
  function tick(){
    const n=document.getElementById('navItems'); if(!n) return;
    n.querySelectorAll('.nav-item').forEach(el=>{
      const label=el.textContent.replace(/\d+$/,'').trim().toLowerCase();
      if(label==='settings') el.classList.add('nav-sep');
      if(label==='collections'){
        let b=el.querySelector('.nav-badge'), c=(typeof session!=='undefined'&&session&&session.role!=='landlord')?unpaid():0;
        if(!c){ if(b) b.remove(); return; }
        if(!b){ b=document.createElement('span'); b.className='nav-badge'; b.title='Tenants who have not paid'; el.appendChild(b); }
        if(b.textContent!==String(c)) b.textContent=c;
      }
    });
  }
  setInterval(()=>{ if(!document.hidden) tick(); },4000); document.addEventListener('click',()=>setTimeout(tick,60),true);
})();
