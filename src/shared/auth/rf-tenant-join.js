/* Tenant sign-up from a plot link: ?join=TOKEN -> pick a vacant unit -> Continue with Google -> wait for approval */
(function(){
  var token=null; try{ token=new URLSearchParams(location.search).get('join'); }catch(e){}
  var E=function(t){ return String(t==null?'':t).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var G='<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>';
  function css(){
    if(document.getElementById('tj-css')) return;
    var s=document.createElement('style'); s.id='tj-css';
    s.textContent='#tj-back{position:fixed;inset:0;z-index:100001;display:flex;align-items:center;justify-content:center;padding:18px;overflow:auto;background:#eef2f1;color:#17302b;font-family:inherit}'
    +'html[data-theme="dark"] #tj-back{background:#0b0d0e;color:#f1f3f2}'
    +'#tj-card{width:100%;max-width:430px;background:#fff;border-radius:24px;padding:26px 22px 20px;box-shadow:0 24px 60px rgba(0,0,0,.16)}'
    +'html[data-theme="dark"] #tj-card{background:#16191a;box-shadow:0 24px 60px rgba(0,0,0,.5)}'
    +'#tj-card .tj-pill{display:inline-block;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;padding:5px 10px;border-radius:99px;background:rgba(46,109,100,.14);color:#2e6d64}'
    +'#tj-card h2{margin:12px 0 4px;font-size:23px;line-height:1.2}#tj-card .tj-sub{margin:0 0 16px;font-size:14px;opacity:.7;line-height:1.5}'
    +'#tj-card label{display:block;font-size:12px;font-weight:700;margin:14px 0 6px;opacity:.75}'
    +'#tj-units{display:flex;flex-wrap:wrap;gap:8px}'
    +'#tj-units button{border:1.5px solid rgba(120,130,128,.35);background:transparent;color:inherit;font:inherit;font-weight:700;font-size:14px;padding:10px 16px;border-radius:14px;cursor:pointer}'
    +'#tj-units button.on{background:#2e6d64;border-color:#2e6d64;color:#fff}'
    +'#tj-card input{width:100%;box-sizing:border-box;height:48px;border-radius:14px;border:1.5px solid rgba(120,130,128,.35);background:transparent;color:inherit;font:inherit;font-size:15px;padding:0 14px}'
    +'#tj-card .tj-go{width:100%;height:52px;margin-top:18px;border:1.5px solid rgba(120,130,128,.4);border-radius:16px;background:#fff;color:#1d2b28;font:inherit;font-weight:700;font-size:15px;display:flex;align-items:center;justify-content:center;gap:10px;cursor:pointer}'
    +'html[data-theme="dark"] #tj-card .tj-go{background:#f4f6f5}'
    +'#tj-card .tj-pri{border:0;background:#2e6d64;color:#fff}#tj-card .tj-go[disabled]{opacity:.6}'
    +'#tj-card .tj-note{font-size:12px;opacity:.6;line-height:1.5;margin:12px 0 0;text-align:center}'
    +'#tj-card .tj-err{color:#d4483e;font-size:13px;margin-top:10px;min-height:16px;text-align:center}'
    +'#tj-card .tj-link{display:block;margin:14px auto 0;background:none;border:0;color:inherit;opacity:.65;font:inherit;font-size:13px;text-decoration:underline;cursor:pointer}'
    +'#tj-card .tj-ok{width:56px;height:56px;border-radius:50%;margin:0 auto 4px;display:flex;align-items:center;justify-content:center;background:rgba(46,109,100,.15);color:#2e6d64;font-size:28px}';
    document.head.appendChild(s);
  }
  function shell(){ css(); var d=document.getElementById('tj-back'); if(!d){ d=document.createElement('div'); d.id='tj-back'; document.body.appendChild(d); } d.innerHTML='<div id="tj-card"></div>'; return d.firstChild; }
  function close(){ var d=document.getElementById('tj-back'); if(d) d.remove(); }
  function digits(v){ return String(v||'').replace(/\D/g,''); }

  /* ---------- the link page ---------- */
  async function openJoin(tk){
    var c=shell(); c.innerHTML='<span class="tj-pill">Tenant sign-up</span><h2>Opening…</h2>';
    var sb; try{ sb=await rfSupabase(); }catch(e){ c.innerHTML='<h2>No connection</h2><p class="tj-sub">Check your internet and open the link again.</p>'; return; }
    var r=await sb.rpc('plot_public',{p_token:tk}), d=r.data;
    if(!d){ c.innerHTML='<span class="tj-pill">Tenant sign-up</span><h2>This link is not valid</h2><p class="tj-sub">It may have changed. Ask your caretaker to send you the link again.</p><button class="tj-link" id="tj-x">Go to log in</button>'; document.getElementById('tj-x').onclick=function(){ close(); try{ history.replaceState(null,'',location.pathname); }catch(e){} }; return; }
    var units=(d.vacant||[]).map(function(x){ return x.unit; }), pick=null;
    c.innerHTML='<span class="tj-pill">Tenant sign-up</span><h2>Move into '+E(d.plot)+'</h2><p class="tj-sub">Landlord: '+E(d.landlord||'')+(d.caretaker?' \u2022 Caretaker: '+E(d.caretaker):'')+'</p>'
      +(units.length?'<label>Pick your unit</label><div id="tj-units">'+units.map(function(u){ return '<button type="button" data-u="'+E(u)+'">'+E(u)+'</button>'; }).join('')+'</div>'
        +'<label>Your full name</label><input id="tj-name" autocomplete="name" placeholder="e.g. Jane Wanjiku">'
        +'<label>Phone number</label><input id="tj-phone" type="tel" autocomplete="tel" placeholder="e.g. 0712 345 678">'
        +'<button type="button" class="tj-go" id="tj-g">'+G+'Continue with Google</button><div class="tj-err" id="tj-e"></div>'
        +'<p class="tj-note">Your caretaker, landlord or agency approves your request first. You can open your portal as soon as they do.</p>'
        :'<p class="tj-sub">There are no vacant units on this plot right now. Please ask your caretaker.</p>')
      +'<button class="tj-link" id="tj-x">Already a tenant? Log in</button>';
    document.getElementById('tj-x').onclick=function(){ close(); try{ history.replaceState(null,'',location.pathname); }catch(e){} };
    if(!units.length) return;
    c.querySelectorAll('#tj-units button').forEach(function(b){ b.onclick=function(){ pick=b.getAttribute('data-u'); c.querySelectorAll('#tj-units button').forEach(function(x){ x.classList.toggle('on',x===b); }); document.getElementById('tj-e').textContent=''; }; });
    document.getElementById('tj-g').onclick=async function(){
      var e=document.getElementById('tj-e'), nm=document.getElementById('tj-name').value.trim(), ph=document.getElementById('tj-phone').value.trim();
      if(!pick){ e.textContent='Pick your unit first.'; return; }
      if(nm.length<3){ e.textContent='Type your full name.'; return; }
      if(digits(ph).length<9){ e.textContent='Type a phone number we can call.'; return; }
      this.disabled=true;
      try{ localStorage.setItem('rf_join',JSON.stringify({token:tk,unit:pick,name:nm,phone:ph})); }catch(x){}
      var o=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname,queryParams:{prompt:'select_account'}}});
      if(o&&o.error){ e.textContent=/not enabled|unsupported/i.test(o.error.message)?'Google sign-in is not switched on yet.':o.error.message; this.disabled=false; }
    };
  }

  /* used by the unit check on the tenant screen: "Continue with Google" for a unit that already has a tenant */
  window.rfTenantGoogle=async function(o){
    try{
      if(!o||!o.token) throw new Error('This unit has no sign-up link yet. Ask your caretaker for the plot link.');
      var sb=await window.rfSupabase(); if(!sb) throw new Error('Google sign-in is not available right now.');
      try{ localStorage.setItem('rf_join',JSON.stringify({token:o.token,unit:o.unit,name:o.name||'',phone:o.phone||''})); }catch(x){}
      var r=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname,queryParams:{prompt:'select_account'}}});
      if(r&&r.error) throw r.error;
    }catch(e){ try{ localStorage.removeItem('rf_join'); }catch(x){} return String((e&&e.message)||e); }
    return '';
  };

  /* ---------- waiting for approval ---------- */
  var timer=null;
  window.rfTenantPending=function(app,user,email){
    try{ localStorage.setItem('rf_pending','1'); }catch(e){}
    var c=shell(); clearInterval(timer);
    function paint(a){
      c.innerHTML='<div class="tj-ok">\u23F3</div><h2 style="text-align:center">Request sent</h2><p class="tj-sub" style="text-align:center">You asked for unit <b>'+E(a.unit)+'</b> at <b>'+E(a.plot_name||'')+'</b>. Your caretaker, landlord or agency will approve it soon. This page opens your portal by itself once they do.</p>'
        +'<button class="tj-go tj-pri" id="tj-chk">Check now</button><button class="tj-link" id="tj-out">Log out</button>';
      document.getElementById('tj-chk').onclick=check; document.getElementById('tj-out').onclick=out;
    }
    async function check(){
      try{ var sb=await rfSupabase(), r=await sb.rpc('my_application'), a=r.data;
        if(a&&a.status==='approved'){ clearInterval(timer); try{ localStorage.removeItem('rf_pending'); }catch(e){} close(); await rfFinishLogin(user,email); }
        else if(a&&a.status==='rejected'){ clearInterval(timer); try{ localStorage.removeItem('rf_pending'); }catch(e){} c.innerHTML='<h2>Not accepted</h2><p class="tj-sub">Your request for unit '+E(a.unit)+' was not accepted. Please speak to the caretaker.</p><button class="tj-go tj-pri" id="tj-out">Log out</button>'; document.getElementById('tj-out').onclick=out; }
      }catch(e){}
    }
    async function out(){ clearInterval(timer); try{ localStorage.removeItem('rf_pending'); }catch(e){} try{ var sb=await rfSupabase(); await sb.auth.signOut(); }catch(e){} close(); }
    paint(app); timer=setInterval(function(){ if(!document.hidden) check(); },8000);
  };

  if(token){ var go=function(){ openJoin(token); }; if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',go); else go(); }
})();
