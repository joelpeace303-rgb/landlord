/* Hard mute: nothing is spoken aloud unless you switched voice on yourself, or it is answering a "go to <tab>" command */
(function(){
  const syn=window.speechSynthesis; if(!syn) return;
  window.__rfAllow=false; window.__rfTabUntil=0;
  const orig=syn.speak.bind(syn);
  syn.speak=function(u){
    if(window.__rfAllow||Date.now()<window.__rfTabUntil) return orig(u);
    setTimeout(()=>{ try{u.onstart&&u.onstart({});}catch(e){} try{u.onend&&u.onend({});}catch(e){} },Math.max(500,(u.text||'').length*45)); /* stay silent, but let callers carry on */
  };
  document.addEventListener('click',e=>{
    if(e.target.closest&&e.target.closest('#rfs-x')){ /* Close on the full-page view: stop talking completely */ window.__rfAllow=false; window.__rfTabUntil=0; syn.cancel(); try{window.__ai&&__ai.quiet();}catch(x){} try{window.__lvQuiet&&__lvQuiet();}catch(x){} return; }
    const t=e.target.closest&&e.target.closest('#ai-mute,#ai-voice,#lv-mic,#ai-talk,#ai-conv'); if(!t) return;
    if(t.id==='ai-mute') setTimeout(()=>{ const m=document.getElementById('ai-mute'); window.__rfAllow=!!m&&m.style.opacity!=='0.5'; if(!window.__rfAllow) syn.cancel(); },0);
    else if(t.id==='lv-mic') setTimeout(()=>{ const m=document.getElementById('lv-mic'); window.__rfAllow=!!m&&m.textContent==='Mute'; if(!window.__rfAllow) syn.cancel(); },0);
    else window.__rfAllow=true;
  },true);
})();
