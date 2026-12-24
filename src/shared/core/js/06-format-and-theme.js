function money(n){ return 'KSh ' + n.toLocaleString(); }
function fmtK(n){ if(!n) return '0'; return n%1000===0 ? (n/1000)+'k' : (n/1000).toFixed(1)+'k'; }
function getSystemTheme(){
  try{ return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; }
  catch(e){ return 'light'; }
}
function getStoredTheme(){ try{ return localStorage.getItem('rf-theme'); }catch(e){ return null; } }
function rfSyncFrames(theme){ (function walk(doc){ try{ doc.querySelectorAll('iframe').forEach(function(f){ try{ var d=f.contentDocument; if(!d||!d.documentElement) return; if(d.documentElement.getAttribute('data-theme')!==theme) d.documentElement.setAttribute('data-theme',theme); walk(d); }catch(e){} }); }catch(e){} })(document); }
function rfSyncFrames(theme){ (function walk(doc){ try{ doc.querySelectorAll('iframe').forEach(function(f){ try{ var d=f.contentDocument; if(!d||!d.documentElement) return; if(d.documentElement.getAttribute('data-theme')!==theme) d.documentElement.setAttribute('data-theme',theme); walk(d); }catch(e){} }); }catch(e){} })(document); }
function applyTheme(theme, persist=true){
  const root = document.documentElement;
  const first = !root.dataset.rfInit; root.dataset.rfInit = '1';
  document.querySelectorAll('.theme-switch').forEach(sw=>{
    sw.classList.toggle('dark', theme==='dark');
    sw.setAttribute('aria-checked', theme==='dark' ? 'true' : 'false');
  });
  const swap = ()=>{
    root.setAttribute('data-theme', theme);
    const tc = document.querySelector('meta[name="theme-color"]');
    if(tc) tc.setAttribute('content', theme==='dark' ? '#000000' : '#F5F5F7');
    if(!root.classList.contains('theme-anim')) requestAnimationFrame(()=>root.classList.remove('theme-switching'));
  };
  if(persist){ try{ localStorage.setItem('rf-theme', theme); }catch(e){} }
  if(first){ swap(); rfSyncFrames(theme); return; }
  root.classList.add('theme-switching'); swap(); rfSyncFrames(theme); return;
  // phones and touch screens: swap the colours at once (the slow page-wide colour glide made the toggle lag there)
//#if app
  if(window.matchMedia && window.matchMedia('(max-width:900px), (pointer:coarse)').matches){ requestAnimationFrame(swap); return; }
//#else
  if(document.body.classList.contains('rs-on') || (window.matchMedia && window.matchMedia('(max-width:900px), (pointer:coarse)').matches)){ root.classList.remove('theme-anim'); requestAnimationFrame(swap); return; }
//#endif
  const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canGlide = typeof CSS!=='undefined' && typeof CSS.registerProperty==='function';
  if(canGlide && !calm){
    // glide: the theme colours themselves animate on the root, so every surface eases together
    root.classList.add('theme-anim');
    void root.offsetWidth;                      // make sure the transition rules are active before the colours change
    swap();
    clearTimeout(window.__rfThemeT);
    window.__rfThemeT = setTimeout(()=>root.classList.remove('theme-anim','theme-switching'), 1100);
    return;
  }
  if(document.startViewTransition && !calm){
    // smooth, GPU-composited cross-fade of the whole page while the sun and moon orbit
    root.classList.add('theme-vt');
    const set = ()=>{ root.setAttribute('data-theme', theme); const tc=document.querySelector('meta[name="theme-color"]'); if(tc) tc.setAttribute('content', theme==='dark' ? '#000000' : '#F5F5F7'); };
    const done = ()=>{ root.classList.remove('theme-vt','theme-switching'); };
    try{ const vt = document.startViewTransition(set); vt.finished.then(done,done); }catch(e){ set(); done(); }
    return;
  }
  // fallback: swap half-way through the orbit instead of instantly
  setTimeout(swap, 380);
}
function toggleTheme(){
  if(window.event) window.event.stopPropagation();
  const current = document.documentElement.getAttribute('data-theme') || 'dark';
  applyTheme(current==='dark' ? 'light' : 'dark');
}
// Follow the OS setting until the user picks a theme themselves
applyTheme(getStoredTheme() || 'dark', false);   // dark is the default until the user picks a theme
try{
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e=>{
    /* dark stays the default; the device setting is only used if the user chooses "Match my device setting" */
  });
}catch(e){}
