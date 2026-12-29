/* Tenant sign-ups: approve or decline requests, and share each plot's own tenant link.
   Works for the agency, the landlord and the caretaker (what each one sees is limited by the database). */
(function(){
  var E=function(t){ return String(t==null?'':t).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var KES=function(n){ return 'KSh '+Math.round(Number(n)||0).toLocaleString('en-US'); };
  /* the signed-in Supabase client lives in the top window (portals are frames inside it) */
  function chain(){ var a=[window], w=window; try{ while(w.parent&&w.parent!==w){ w=w.parent; a.push(w); } }catch(e){} return a; }
  async function sbc(){
    var ws=chain().reverse();
    for(var i=0;i<ws.length;i++){ try{ if(typeof ws[i].rfSupabase==='function'){ var c=await ws[i].rfSupabase(); if(c) return c; } }catch(e){} }
    return null;
  }
  function gv(w,name){ try{ return w.eval('typeof '+name+'!=="undefined"?'+name+':undefined'); }catch(e){ return undefined; } }
  function role(){ for(var ws=chain(),i=0;i<ws.length;i++){ var s=gv(ws[i],'session'); if(s&&s.role) return s.role; } return ''; }
  function dataHost(){ for(var ws=chain(),i=0;i<ws.length;i++){ var D=gv(ws[i],'DATA'); if(D&&D.landlords) return {DATA:D,rfSaveData:ws[i].rfSaveData,rfSyncNow:ws[i].rfSyncNow}; } return null; }
  function toast(t){ try{ for(var ws=chain(),i=0;i<ws.length;i++){ if(typeof ws[i].sToast==='function'){ ws[i].sToast(t); return; } } }catch(e){} var d=document.createElement('div'); d.textContent=t; d.style.cssText='position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#16302b;color:#fff;padding:11px 18px;border-radius:14px;font:600 13px system-ui;z-index:100010'; document.body.appendChild(d); setTimeout(function(){ d.remove(); },2400); }
  function link(tk){ return location.origin+'/?join='+tk; }
  function dark(){ try{ return document.documentElement.getAttribute('data-theme')==='dark'; }catch(e){ return false; } }

  function css(){
    if(document.getElementById('tl-css')) return;
    var s=document.createElement('style'); s.id='tl-css';
    s.textContent='#tl-back{position:fixed;inset:0;z-index:100005;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:14px;font-family:inherit}'
    +'#tl-card{width:100%;max-width:560px;max-height:92vh;display:flex;flex-direction:column;background:#fff;color:#17302b;border-radius:24px;box-shadow:0 24px 70px rgba(0,0,0,.35);overflow:hidden}'
    +'#tl-card.dk{background:#16191a;color:#f1f3f2}'
    +'#tl-card .tl-h{display:flex;align-items:center;justify-content:space-between;padding:20px 22px 6px}#tl-card .tl-h h3{margin:0;font-size:20px}'
    +'#tl-card .tl-x{width:38px;height:38px;border-radius:50%;border:0;background:rgba(120,130,128,.16);color:inherit;font-size:18px;cursor:pointer}'
    +'#tl-card .tl-tabs{display:flex;gap:8px;padding:10px 22px}'
    +'#tl-card .tl-tabs button{flex:1;height:42px;border-radius:14px;border:1.5px solid rgba(120,130,128,.3);background:transparent;color:inherit;font:inherit;font-weight:700;font-size:14px;cursor:pointer}'
    +'#tl-card .tl-tabs button.on{background:#2e6d64;border-color:#2e6d64;color:#fff}'
    +'#tl-card .tl-b{padding:4px 22px 22px;overflow:auto}'
    +'#tl-card .tl-it{border:1px solid rgba(120,130,128,.25);border-radius:18px;padding:14px;margin:10px 0}'
    +'#tl-card .tl-it b{font-size:15px}#tl-card .tl-m{font-size:12.5px;opacity:.7;margin-top:3px;line-height:1.5}'
    +'#tl-card .tl-row{display:flex;gap:8px;margin-top:12px;align-items:center;flex-wrap:wrap}'
    +'#tl-card input,#tl-card select{height:42px;border-radius:12px;border:1.5px solid rgba(120,130,128,.35);background:transparent;color:inherit;font:inherit;font-size:14px;padding:0 12px;min-width:0}'
    +'#tl-card input.tl-rent{flex:1 1 100%}#tl-card select{flex:1 1 150px}#tl-card select option{color:#111}'
    +'#tl-card .tl-btn{height:42px;padding:0 16px;border-radius:12px;border:0;font:inherit;font-weight:700;font-size:14px;cursor:pointer;background:rgba(120,130,128,.18);color:inherit}'
    +'#tl-card .tl-ok{background:#2e6d64;color:#fff}#tl-card .tl-no{color:#d4483e}#tl-card .tl-btn[disabled]{opacity:.55}'
    +'#tl-card .tl-link{font-size:12px;word-break:break-all;opacity:.75;margin-top:8px;padding:9px 11px;border-radius:12px;background:rgba(120,130,128,.12)}'
    +'#tl-card .tl-empty{text-align:center;opacity:.65;padding:30px 10px;font-size:14px;line-height:1.5}'
    +'#tl-card .tl-pill{display:inline-block;font-size:11px;font-weight:700;padding:3px 9px;border-radius:99px;margin-left:6px}'
    +'#tl-card .tl-pill.ok{background:rgba(46,109,100,.18);color:#2e6d64}#tl-card .tl-pill.no{background:rgba(212,72,62,.15);color:#d4483e}'
    +'.tl-badge{display:inline-block;min-width:18px;padding:0 6px;margin-left:8px;border-radius:99px;background:#e0473e;color:#fff;font-size:11px;font-weight:700;line-height:18px;text-align:center}.tl-badge:empty{display:none}';
    document.head.appendChild(s);
  }

  var cache={apps:[],plots:[],ct:[],ll:{}}, tab='req';
  async function load(){
    var sb=await sbc(); if(!sb) throw new Error('offline');
    var r=await Promise.all([
      sb.from('tenant_applications').select('*').order('created_at',{ascending:false}).limit(60),
      sb.from('plots').select('id,name,landlord_id,extra').order('name'),
      sb.from('profiles').select('id,name,role,landlord_id').eq('role','caretaker'),
      sb.from('landlords').select('id,name')]);
    cache.apps=(r[0].data||[]); cache.plots=(r[1].data||[]); cache.ct=(r[2].data||[]);
    cache.ll={}; (r[3].data||[]).forEach(function(l){ cache.ll[l.id]=l.name; });
    return cache;
  }
  function pendingN(){ return cache.apps.filter(function(a){ return a.status==='pending'; }).length; }
  function badges(){ var n=pendingN(); document.querySelectorAll('[data-tl-badge]').forEach(function(b){ b.textContent=n?String(n):''; }); try{ chain().forEach(function(w){ if(w!==window&&w.document) w.document.querySelectorAll('[data-tl-badge]').forEach(function(b){ b.textContent=n?String(n):''; }); }); }catch(e){} }

  function plotRent(plotId){ /* a sensible starting rent: what the others on this plot pay */
    var h=dataHost(); if(!h) return ''; var v=[];
    try{ h.DATA.landlords.forEach(function(L){ (L.tenants||[]).forEach(function(t){ var pid=(cache.plots.filter(function(p){ return p.id.slice(9)===t.plot; })[0]||{}).id; if(pid===plotId&&t.rent) v.push(+t.rent); }); }); }catch(e){}
    if(!v.length) return ''; v.sort(function(a,b){ return a-b; }); return v[Math.floor(v.length/2)];
  }
  function reqHTML(){
    var pend=cache.apps.filter(function(a){ return a.status==='pending'; }), done=cache.apps.filter(function(a){ return a.status!=='pending'; }).slice(0,6);
    var h=pend.length?pend.map(function(a){
      return '<div class="tl-it"><b>'+E(a.name||'New tenant')+'</b>'+(a.claim?'<span class="tl-pill ok" style="margin-left:8px">Existing tenant \u2022 link Google sign-in</span>':'')+'<div class="tl-m">Unit '+E(a.unit)+' \u2022 '+E(a.plot_name||'')+' \u2022 '+E(a.landlord_name||'')+'<br>'+E(a.phone||'')+(a.email?' \u2022 '+E(a.email):'')+'</div>'
        +'<div class="tl-row">'+(a.claim?'':'<input class="tl-rent" type="number" inputmode="numeric" min="0" placeholder="Monthly rent (KSh)" value="'+E(plotRent(a.plot_id))+'" data-r="'+a.id+'">')
        +'<button class="tl-btn tl-ok" data-a="'+a.id+'" data-d="1">Approve</button><button class="tl-btn tl-no" data-a="'+a.id+'" data-d="0">Decline</button></div></div>'; }).join('')
      :'<div class="tl-empty">No requests waiting.<br>When someone signs up on one of your plot links, it shows here.</div>';
    if(done.length) h+='<div class="tl-m" style="margin:16px 0 0;font-weight:700">Recently answered</div>'+done.map(function(a){ return '<div class="tl-it"><b>'+E(a.name||'')+'</b><span class="tl-pill '+(a.status==='approved'?'ok':'no')+'">'+(a.status==='approved'?'Approved':'Declined')+'</span><div class="tl-m">Unit '+E(a.unit)+' \u2022 '+E(a.plot_name||'')+(a.decided_by_name?' \u2022 by '+E(a.decided_by_name):'')+'</div></div>'; }).join('');
    return h;
  }
  function plotsHTML(){
    var h=dataHost(), canAssign=!!h&&role()!=='caretaker';
    if(!cache.plots.length) return '<div class="tl-empty">No plots yet.</div>';
    return cache.plots.map(function(p){
      var ex=p.extra||{}, tk=ex.token, cts=cache.ct.filter(function(c){ return c.landlord_id===p.landlord_id; });
      return '<div class="tl-it"><b>'+E(p.name)+'</b><div class="tl-m">'+E(cache.ll[p.landlord_id]||'')+(ex.vacant&&ex.vacant.length?' \u2022 '+ex.vacant.length+' vacant':'')+'</div>'
        +(canAssign?'<div class="tl-row"><select data-ct="'+E(p.id)+'"><option value="">No caretaker yet</option>'+cts.map(function(c){ return '<option value="'+c.id+'"'+(ex.caretaker===c.id?' selected':'')+'>'+E(c.name)+'</option>'; }).join('')+'</select></div>':'')
        +(tk?'<div class="tl-link">'+E(link(tk))+'</div><div class="tl-row"><button class="tl-btn tl-ok" data-cp="'+tk+'">Copy link</button><button class="tl-btn" data-wa="'+tk+'" data-pn="'+E(p.name)+'">WhatsApp</button></div>'
          :'<div class="tl-m" style="margin-top:8px">The link is being prepared. Open the app as the agent or landlord once and it appears here.</div>')+'</div>';
    }).join('');
  }
  function paint(){
    var c=document.getElementById('tl-card'); if(!c) return; var b=c.querySelector('.tl-b'); var n=pendingN();
    c.querySelectorAll('.tl-tabs button').forEach(function(x){ x.classList.toggle('on',x.getAttribute('data-t')===tab); });
    c.querySelector('[data-t="req"]').textContent='Requests'+(n?' ('+n+')':'');
    b.innerHTML=tab==='req'?reqHTML():plotsHTML();
    b.querySelectorAll('[data-d]').forEach(function(x){ x.onclick=function(){ decide(x); }; });
    b.querySelectorAll('[data-cp]').forEach(function(x){ x.onclick=function(){ try{ navigator.clipboard.writeText(link(x.getAttribute('data-cp'))); x.textContent='Copied'; setTimeout(function(){ x.textContent='Copy link'; },1500); }catch(e){ toast('Copy failed'); } }; });
    b.querySelectorAll('[data-wa]').forEach(function(x){ x.onclick=function(){ var t='Hello! To move into '+x.getAttribute('data-pn')+', open this link, pick your unit and sign up with Google. You can use your portal as soon as it is approved:\n'+link(x.getAttribute('data-wa')); window.open('https://wa.me/?text='+encodeURIComponent(t),'_blank'); }; });
    b.querySelectorAll('[data-ct]').forEach(function(x){ x.onchange=function(){ assign(x.getAttribute('data-ct'),x.value); }; });
  }
  async function decide(btn){
    var id=btn.getAttribute('data-a'), ok=btn.getAttribute('data-d')==='1', box=btn.closest('.tl-it'), rentEl=box.querySelector('.tl-rent'), rent=rentEl?rentEl.value:'0';
    if(ok&&rentEl&&!(Number(rent)>0)){ toast('Type the monthly rent first'); box.querySelector('.tl-rent').focus(); return; }
    box.querySelectorAll('button').forEach(function(x){ x.disabled=true; });
    var sb=await sbc(), r=await sb.rpc('decide_application',{p_id:id,p_approve:ok,p_rent:ok&&rentEl?Number(rent):null}), d=r.data||{};
    if(r.error||d.error){ toast((r.error&&r.error.message)||d.error); box.querySelectorAll('button').forEach(function(x){ x.disabled=false; }); return; }
    toast(ok?'Approved. The tenant can open the portal now.':'Declined.');
    try{ await load(); paint(); badges(); }catch(e){}
    try{ chain().forEach(function(w){ if(typeof w.rfPullNow==='function') w.rfPullNow(); }); }catch(e){}
  }
  async function assign(plotRowId,uid){
    var h=dataHost(); if(!h) return; var raw=plotRowId.slice(9), done=false;
    h.DATA.landlords.forEach(function(L){ (L.plots||[]).forEach(function(p){ if(p.id===raw){ if(uid) p.caretaker=uid; else delete p.caretaker; done=true; } }); });
    if(!done){ toast('Could not find that plot'); return; }
    try{ h.rfSaveData&&h.rfSaveData(); }catch(e){}
    toast('Saving\u2026'); try{ if(h.rfSyncNow) await h.rfSyncNow(); }catch(e){}
    toast(uid?'Caretaker assigned. They now see only this plot.':'Caretaker removed from this plot.');
    try{ await load(); paint(); }catch(e){}
  }
  async function open(which){
    css(); close(); tab=which||'req';
    var d=document.createElement('div'); d.id='tl-back';
    d.innerHTML='<div id="tl-card" class="'+(dark()?'dk':'')+'"><div class="tl-h"><h3>Tenant sign-ups</h3><button class="tl-x" aria-label="Close">\u2715</button></div><div class="tl-tabs"><button data-t="req">Requests</button><button data-t="plots">Plot links</button></div><div class="tl-b"><div class="tl-empty">Loading\u2026</div></div></div>';
    document.body.appendChild(d);
    d.onclick=function(e){ if(e.target===d) close(); }; d.querySelector('.tl-x').onclick=close;
    d.querySelectorAll('.tl-tabs button').forEach(function(x){ x.onclick=function(){ tab=x.getAttribute('data-t'); paint(); }; });
    try{ await load(); paint(); badges(); }catch(e){ d.querySelector('.tl-b').innerHTML='<div class="tl-empty">Could not load. Check your connection and sign-in.</div>'; }
  }
  function close(){ var d=document.getElementById('tl-back'); if(d) d.remove(); }

  async function poll(){
    try{ if(document.hidden||document.getElementById('tl-back')) return; var r=role(); if(!(r==='agent'||r==='landlord'||r==='caretaker')) return; var sb=await sbc(); if(!sb) return;
      var q=await sb.from('tenant_applications').select('id,status').eq('status','pending'); if(q.error) return;
      cache.apps=(q.data||[]); badges(); try{ chain().forEach(function(w){ if(typeof w.rfNotifRepaint==='function') w.rfNotifRepaint(); }); }catch(e){} }catch(e){}
  }
  window.rfTL={open:open,close:close,refresh:poll,pending:pendingN};
  setInterval(poll,40000); setTimeout(poll,4000);
})();
