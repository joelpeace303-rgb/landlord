/* Profile avatar: tap it to open the account menu (theme + sign out) */
(function(){
  const pm=document.getElementById('pm');
  const btns=[...document.querySelectorAll('.av-btn')];
  const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ROLE={landlord:'Landlord',caretaker:'Caretaker',tenant:'Tenant'};
  const SUN='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/></svg>';
  const MOON='<svg viewBox="0 0 24 24"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z"/></svg>';
  const USR='<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>';
  const OUT='<svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>';
  function refreshAvatar(){ if(!session) return; const t=initials(session.name);
    const wa=document.getElementById('whoAv'), wn=document.getElementById('whoName');
    if(wn) wn.textContent=session.name;
    if(wa){ if(session.photo){ wa.textContent=''; wa.style.backgroundImage='url('+session.photo+')'; } else { wa.textContent=t; wa.style.backgroundImage=''; } }
    btns.forEach(b=>{ if(session.photo){ b.textContent=''; b.style.backgroundImage='url('+session.photo+')'; b.style.backgroundSize='cover'; b.style.backgroundPosition='center'; } else { b.textContent=t; b.style.backgroundImage=''; } }); }
  window.refreshAvatar=refreshAvatar;
  function build(){
    refreshAvatar();
    const dark=(document.documentElement.getAttribute('data-theme')||getSystemTheme())==='dark';
    const name=session?session.name:'', role=session?(ROLE[session.role]||''):'';
    pm.innerHTML='<div class="pm-head"><span class="pm-av"'+(session&&session.photo?' style="background-image:url('+session.photo+');background-size:cover;background-position:center"':'')+'>'+(session&&session.photo?'':esc(initials(name||'RF')))+'</span><div><b>'+esc(name)+'</b><small>'+esc(role)+'</small></div></div>'
      +'<button type="button" role="menuitem" data-m="profile">'+USR+'Profile and settings</button>'
      +'<button type="button" role="menuitem" data-m="theme">'+(dark?SUN+'Light mode':MOON+'Dark mode')+'</button>'
      +(getStoredTheme()?'<button type="button" role="menuitem" data-m="system">Match my device setting</button>':'')
      +'<hr><button type="button" role="menuitem" data-m="out">'+OUT+'Sign out</button>';
  }
  function close(){ pm.classList.remove('on'); btns.forEach(b=>b.setAttribute('aria-expanded','false')); }
  function open(btn){
    build();
    const r=btn.getBoundingClientRect();
    pm.style.top=(r.bottom+8)+'px';
    pm.style.right=Math.max(12,innerWidth-r.right)+'px';
    pm.classList.add('on');
    btns.forEach(b=>b.setAttribute('aria-expanded',String(b===btn)));
  }
  btns.forEach(b=>b.addEventListener('click',e=>{ e.stopPropagation(); pm.classList.contains('on')?close():open(b); }));
  document.addEventListener('click',e=>{ if(!e.target.closest('#pm')) close(); });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape' && pm.classList.contains('on')){ close(); const b=btns.find(x=>x.offsetParent); if(b) b.focus(); } });
  addEventListener('resize',close);
  pm.addEventListener('click',e=>{
    const b=e.target.closest('button[data-m]'); if(!b) return;
    const m=b.dataset.m; close();
    if(m==='profile'){ renderSettings(); }
    else if(m==='theme'){ applyTheme((document.documentElement.getAttribute('data-theme')||getSystemTheme())==='dark'?'light':'dark'); }
    else if(m==='system'){ try{localStorage.removeItem('rf-theme');}catch(x){} applyTheme(getSystemTheme(),false); }
    else if(m==='out'){ signOut(); }
  });
  const _enter=window.enterApp; window.enterApp=function(){ _enter.apply(this,arguments); refreshAvatar(); };
  const _out=window.signOut; window.signOut=function(){ close(); return _out.apply(this,arguments); };
  if(session) refreshAvatar();
})();
