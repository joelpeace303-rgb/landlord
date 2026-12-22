/* Mic check: tests the browser, permission, microphone and speech recognition step by step and says which one fails */
(function(){
  var NSR=window.SpeechRecognition||window.webkitSpeechRecognition;
  function el(t,css,txt){ var e=document.createElement(t); if(css) e.style.cssText=css; if(txt!=null) e.textContent=txt; return e; }
  function browser(){ var u=navigator.userAgent; if(navigator.brave) return 'Brave'; if(/Edg\//.test(u)) return 'Edge'; if(/OPR\//.test(u)) return 'Opera'; if(/Firefox\//.test(u)) return 'Firefox'; if(/Chrome\//.test(u)) return 'Chrome'; if(/Safari\//.test(u)) return 'Safari'; return 'this browser'; }
  window.rfMicCheck=async function(){
    var live=document.body.classList.contains('lv-on'), x=document.getElementById('lv-x'); if(live&&x) x.click();
    var w=el('div','position:fixed;inset:0;z-index:300;background:rgba(0,0,0,.55);display:grid;place-items:center;padding:16px');
    var c=el('div','background:var(--panel,#1c1c1e);color:var(--ink,#fff);border:1px solid var(--line,#333);border-radius:18px;padding:18px;max-width:440px;width:100%;max-height:85vh;overflow:auto;font-size:15px;line-height:1.45');
    c.appendChild(el('h3','margin:0 0 4px','Microphone check')); c.appendChild(el('div','color:var(--ink-faint,#999);margin-bottom:10px;font-size:13px','Speak when it asks you to. Takes about 10 seconds.'));
    var rows=el('div',''); c.appendChild(rows);
    var close=el('button','margin-top:12px;padding:10px 18px;border-radius:99px;border:1px solid var(--line,#444);background:var(--panel-2,#2a2a2d);color:inherit;cursor:pointer','Close'); close.onclick=function(){ done=true; w.remove(); if(live){ try{localStorage.setItem('rf_live','1');}catch(e){} } };
    c.appendChild(close); w.appendChild(c); document.body.appendChild(w); var done=false;
    function row(label){ var r=el('div','display:flex;gap:10px;padding:8px 0;border-top:1px solid var(--line,#333)'); var ic=el('span','width:20px;flex:none;text-align:center','…'); var tx=el('div','flex:1'); tx.appendChild(el('b','',label)); var d=el('div','color:var(--ink-faint,#aaa);font-size:13.5px','Checking…'); tx.appendChild(d); r.appendChild(ic); r.appendChild(tx); rows.appendChild(r);
      return function(ok,msg){ ic.textContent=ok===true?'✓':ok===false?'✗':'!'; ic.style.color=ok===true?'#5ED3A8':ok===false?'#FF7A6B':'#F0B45A'; d.textContent=msg; }; }
    var b=browser(), r1=row('Browser');
    if(!NSR){ r1(false,b+' cannot turn speech into text. Use Chrome or Edge on a computer or Android phone.'); return; }
    r1(b==='Brave'||b==='Firefox'?false:true, b==='Brave'?'Brave blocks voice input. Use Chrome or Edge.':b==='Firefox'?'Firefox does not support voice input. Use Chrome or Edge.':b+' supports voice input.');
    var r2=row('Page address'), pr=location.protocol; r2(pr==='file:'?null:true, pr==='file:'?'Opened as a file from your computer, so the browser may keep asking for the microphone. Use your Vercel address.':'Secure address, good.');
    var r3=row('Permission'), st='unknown'; try{ st=(await navigator.permissions.query({name:'microphone'})).state; }catch(e){}
    r3(st==='granted'?true:st==='denied'?false:null, st==='granted'?'Microphone is allowed for this site.':st==='denied'?'Microphone is BLOCKED for this site. Click the lock icon next to the address, set Microphone to Allow, then reload.':'Not decided yet. The browser will ask now; choose "Allow while visiting the site".');
    if(st==='denied') return;
    var r4=row('Microphone hears you'); var stream=null, peak=0, label='';
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:true}); label=(stream.getAudioTracks()[0]||{}).label||'';
      var AC=window.AudioContext||window.webkitAudioContext, ac=new AC(), an=ac.createAnalyser(); an.fftSize=512; ac.createMediaStreamSource(stream).connect(an); var bf=new Uint8Array(an.fftSize), t0=Date.now();
      r4(null,'Say "hello, testing" now…  ('+label+')');
      while(Date.now()-t0<4000&&!done){ an.getByteTimeDomainData(bf); var sm=0; for(var i=0;i<bf.length;i++){ var v=(bf[i]-128)/128; sm+=v*v; } peak=Math.max(peak,Math.sqrt(sm/bf.length)); await new Promise(function(r){setTimeout(r,60);}); }
      stream.getTracks().forEach(function(t){t.stop();}); try{ac.close();}catch(e){}
      r4(peak>.02?true:false, peak>.02?'Heard you through: '+label : 'No sound came through '+(label?'"'+label+'"':'the microphone')+'. It may be muted, or the wrong microphone is selected in the browser or Windows sound settings.');
      if(peak<=.02) return;
    }catch(e){ r4(false,(e&&e.name==='NotAllowedError')?'The browser blocked the microphone. Click the lock icon next to the address and allow it.':(e&&e.name==='NotFoundError')?'No microphone was found.':'Could not open the microphone: '+((e&&e.message)||e)); return; }
    var r5=row('Speech recognition'); r5(null,'Say a short sentence now…');
    await new Promise(function(res){
      var rec=new NSR(), got='', ev=[], fin=false; rec.lang='en-US'; rec.interimResults=true; rec.continuous=false;
      var end=function(){ if(fin) return; fin=true; try{rec.abort();}catch(e){} res(); };
      rec.onaudiostart=function(){ ev.push('audio'); }; rec.onspeechstart=function(){ ev.push('speech'); };
      rec.onresult=function(e){ var tx=''; for(var i=0;i<e.results.length;i++) tx+=e.results[i][0].transcript; got=tx; r5(null,'Hearing: “'+tx+'”'); if(e.results[e.results.length-1].isFinal){ r5(true,'It understood: “'+tx+'”. Everything works.'); end(); } };
      rec.onerror=function(e){ var m={'not-allowed':'Speech recognition was blocked. Allow the microphone for this site and reload.','service-not-allowed':'Your browser blocked speech recognition (a privacy or "online speech" setting). In Windows: Settings > Privacy & security > Speech > turn on Online speech recognition.','network':'Speech recognition needs the internet and could not reach the speech service. Check your connection, VPN or firewall.','no-speech':'The microphone works, but speech recognition heard no words. Speak closer and louder.','audio-capture':'No microphone is available to speech recognition.','language-not-supported':'English is not supported by this browser.','aborted':'Stopped.'}[e.error]||('Error: '+e.error); if(e.error!=='aborted') r5(false,m); end(); };
      rec.onend=function(){ if(!fin){ r5(got?true:false,got?'It understood: “'+got+'”.':'It started but never produced words ('+(ev.join(', ')||'no audio')+'). Try again, or use Chrome.'); end(); } };
      try{ rec.start(); }catch(e){ r5(false,'Could not start speech recognition: '+e.message); end(); }
      setTimeout(end,9000);
    });
    var r6=row('Voice reply'); window.__rfAllow=true; r6(null,'Listen for a short spoken sentence…');
    await new Promise(function(res){
      var sy=window.speechSynthesis; if(!sy){ r6(false,'This browser cannot speak out loud.'); return res(); }
      var u=new SpeechSynthesisUtterance('Voice check. I can talk to you.'), began=false, fin=false; var stop=function(){ if(!fin){ fin=true; res(); } };
      u.onstart=function(){ began=true; r6(null,'Speaking…'); }; u.onend=function(){ r6(true,'The voice played. If you heard it, everything works.'); stop(); };
      u.onerror=function(e){ r6(false,'The browser could not speak ('+(e&&e.error||'error')+'). Check the volume and that the tab is not muted.'); stop(); };
      try{ sy.cancel(); sy.resume(); sy.speak(u); }catch(e){ r6(false,'Could not start the voice: '+e.message); return stop(); }
      setTimeout(function(){ if(!began){ try{sy.cancel();}catch(e){} r6(false,'The browser never started speaking. Check the volume, that this tab is not muted, and that a voice is installed (Windows: Settings > Time & language > Speech).'); stop(); } },3500);
    });
    if(live) rows.appendChild(el('div','margin-top:10px;color:var(--ink-faint,#aaa);font-size:13px','Live voice was turned off for the test. Tap the wave button to turn it back on.'));
  };
  /* a small "Mic check" button in the Live bar and in the assistant header */
  function add(){
    var ph=document.querySelector('#ai-panel header'); if(ph&&!document.getElementById('ai-check')){ var pb=el('button','font-size:12px;font-weight:600;white-space:nowrap;padding:0 10px;width:auto'); pb.id='ai-check'; pb.type='button'; pb.className='ai-ib'; pb.title='Test the microphone'; pb.textContent='Mic check'; pb.onclick=function(){ window.rfMicCheck(); }; ph.insertBefore(pb,document.getElementById('ai-show')||null); }
    var h=document.querySelector('#lv header'); if(h&&!document.getElementById('lv-check')){ var b=el('button','margin-right:6px'); b.id='lv-check'; b.type='button'; b.textContent='Mic check'; b.className=(document.getElementById('lv-mic')||{}).className||''; b.onclick=function(){ window.rfMicCheck(); }; var m=document.getElementById('lv-mic'); h.insertBefore(b,m||null); }
  }
  var _addQ=false; new MutationObserver(function(){ if(_addQ) return; _addQ=true; requestAnimationFrame(function(){ _addQ=false; add(); }); }).observe(document.documentElement,{childList:true,subtree:true}); add();
})();
