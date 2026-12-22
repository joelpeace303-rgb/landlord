/* Caretaker sidebar: light / dark mode button above the profile card */
(function(){
  var SUN='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/></svg>';
  var MOON='<svg viewBox="0 0 24 24"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z"/></svg>';
  function isDark(){ return (document.documentElement.getAttribute('data-theme')||(window.getSystemTheme?getSystemTheme():'dark'))==='dark'; }
  function paint(el){ var d=isDark(); el.querySelector('.nav-ic').innerHTML=d?MOON:SUN; el.querySelector('.ct-l').textContent=d?'Dark mode':'Light mode'; el.setAttribute('aria-checked',d?'true':'false'); }
  function mount(){
    var sb=document.querySelector('.sidebar'), ft=sb&&sb.querySelector('.sidebar-foot'); if(!sb||!ft) return setTimeout(mount,300);
    if(sb.querySelector('.ct-theme')) return;
    var el=document.createElement('div'); el.className='nav-item ct-theme'; el.setAttribute('role','switch'); el.tabIndex=0; el.title='Switch between light and dark mode';
    el.innerHTML='<span class="nav-ic"></span><span class="ct-l"></span><span class="ct-sw"></span>';
    var go=function(){ try{ toggleTheme(); }catch(e){} };
    el.addEventListener('click',go); el.addEventListener('keydown',function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); go(); } });
    sb.insertBefore(el,ft); paint(el);
    new MutationObserver(function(){ paint(el); }).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  }
  mount();
})();
