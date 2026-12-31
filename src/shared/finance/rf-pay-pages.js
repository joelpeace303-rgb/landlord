/* Payments pages.
   Agent: Settings > Payments = "Universal Agency Settings & Landlord View".
   Landlord: M-Pesa page = "Landlord: <name>" with plots and paybill matching.
   The M-Pesa keys are held only by the developer (Cloudflare secrets). They are shown masked here and can not be edited. */
(function(){
  function E(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function K(n){ return 'KSh '+Math.round(+n||0).toLocaleString('en-KE'); }
  function chain(){ var a=[window], w=window; try{ while(w.parent&&w.parent!==w){ w=w.parent; a.push(w); } }catch(e){} return a; }
  async function sbc(){ var ws=chain().reverse(); for(var i=0;i<ws.length;i++){ try{ if(typeof ws[i].rfSupabase==='function'){ var c=await ws[i].rfSupabase(); if(c) return c; } }catch(e){} } return null; }
  function api(fn,body){ try{ return window.rfApi(fn,{body:body}); }catch(e){ return Promise.resolve({error:{message:'offline'}}); } }
  var ST=null, sel='all', logs=null;
  var MASK='\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022';

  function css(){
    if(document.getElementById('pp-css')) return;
    var s=document.createElement('style'); s.id='pp-css';
    s.textContent='.pp{display:flex;flex-direction:column;gap:18px}.pp *{box-sizing:border-box}'
    +'.pp-card{background:var(--panel);border:1px solid var(--line);border-radius:18px;overflow:hidden}'
    +'.pp-hero{padding:20px 22px;background:linear-gradient(135deg,color-mix(in srgb,var(--teal) 22%,var(--panel)),var(--panel));border-color:color-mix(in srgb,var(--teal) 40%,var(--line))}'
    +'.pp-hr{display:flex;gap:14px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap}.pp-hl{display:flex;gap:14px;align-items:flex-start;min-width:0}'
    +'.pp-ic{width:46px;height:46px;border-radius:14px;background:color-mix(in srgb,var(--teal) 25%,transparent);color:var(--teal-ink);display:grid;place-items:center;flex:none}'
    +'.pp-hero h2{margin:0;font-size:20px;display:flex;gap:10px;align-items:center;flex-wrap:wrap}.pp-hero p{margin:6px 0 0;color:var(--ink-soft);font-size:13.5px;max-width:640px}'
    +'.pp-bdg{font-size:11px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;padding:4px 10px;border-radius:99px;background:color-mix(in srgb,var(--teal) 22%,transparent);color:var(--teal-ink)}.pp-bdg.off{background:var(--amber-dim,#3a2d12);color:var(--amber-ink,#DDA862)}'
    +'.pp-btn{height:40px;padding:0 16px;border-radius:11px;border:1px solid var(--line);background:var(--panel-2,#fff);color:var(--ink,#0f172a)!important;font:inherit;font-weight:700;font-size:13.5px;cursor:pointer;display:inline-flex;align-items:center;gap:8px;white-space:nowrap}.pp-btn.go{background:var(--teal,#0f766e)!important;border-color:var(--teal,#0f766e);color:#fff!important}.pp-btn:disabled{opacity:.55;cursor:default}'
    +'.pp-fields{display:flex;gap:26px;flex-wrap:wrap;align-items:flex-end;margin-top:18px;padding-top:16px;border-top:1px solid var(--line)}.pp-f small{display:block;color:var(--ink-soft);font-size:12.5px;margin-bottom:4px}.pp-f b{font-size:17px;letter-spacing:.02em}.pp-f b.m{letter-spacing:.12em;font-size:14px}'
    +'.pp-chips{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.pp-chips>b{font-size:17px;margin-right:6px}'
    +'.pp-chip{height:36px;padding:0 14px;border-radius:99px;border:1px solid var(--line);background:var(--panel);color:var(--ink);font:inherit;font-weight:600;font-size:13.5px;cursor:pointer;display:inline-flex;align-items:center;gap:8px}.pp-chip.on{background:var(--teal);border-color:var(--teal);color:#fff}.pp-chip i{font-style:normal;background:rgba(127,127,127,.22);border-radius:99px;padding:1px 8px;font-size:12px}'
    +'.pp-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:18px;align-items:start}@media(max-width:980px){.pp-cols{grid-template-columns:1fr}}'
    +'.pp-h{padding:16px 20px;border-bottom:1px solid var(--line);font-weight:800;font-size:16px;display:flex;justify-content:space-between;align-items:center;gap:10px}.pp-b{padding:18px 20px;display:flex;flex-direction:column;gap:14px}'
    +'.pp-ok{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:13px 16px;border-radius:13px;background:color-mix(in srgb,var(--teal) 16%,transparent);border:1px solid color-mix(in srgb,var(--teal) 40%,var(--line));font-weight:700}.pp-ok small{display:block;font-weight:500;color:var(--ink-soft);font-size:12.5px}'
    +'.pp-tag{font-size:11.5px;font-weight:800;padding:3px 10px;border-radius:99px;background:color-mix(in srgb,var(--teal) 22%,transparent);color:var(--teal-ink)}'
    +'.pp-sw{width:46px;height:26px;border-radius:99px;background:var(--teal);position:relative;flex:none}.pp-sw:after{content:"";position:absolute;right:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff}'
    +'.pp-radio{display:flex;gap:10px}.pp-radio>div{flex:1;padding:11px 14px;border-radius:12px;border:1px solid var(--line);font-size:13.5px;font-weight:600;display:flex;align-items:center;gap:9px;color:var(--ink-soft)}.pp-radio>div.on{border-color:var(--teal);background:color-mix(in srgb,var(--teal) 12%,transparent);color:var(--ink)}.pp-radio i{width:14px;height:14px;border-radius:50%;border:2px solid var(--ink-faint);flex:none}.pp-radio .on i{border-color:var(--teal);background:radial-gradient(var(--teal) 45%,transparent 50%)}'
    +'.pp-info{padding:13px 16px;border-radius:13px;background:var(--panel-2);border:1px solid var(--line);font-size:13px;line-height:1.9;color:var(--ink-soft)}.pp-info b{color:var(--teal-ink)}'
    +'.pp-row2{display:flex;gap:10px;flex-wrap:wrap}.pp-note{font-size:12.5px;color:var(--ink-soft);margin:0}'
    +'.pp-tbl{width:100%;border-collapse:collapse;font-size:13px}.pp-tbl th{text-align:left;padding:10px 6px;font-size:11.5px;letter-spacing:.05em;text-transform:uppercase;color:var(--ink-faint);background:var(--panel-2)}.pp-tbl td{padding:10px 6px;border-top:1px solid var(--line);white-space:nowrap}.pp-tbl td:last-child{white-space:normal;min-width:110px}'
    +'.pp-tbl input{width:86px;border:1px solid transparent;background:transparent;color:inherit;font:inherit;font-weight:600;border-radius:8px;padding:5px 7px}.pp-tbl input:hover,.pp-tbl input:focus{border-color:var(--line);background:var(--panel-2);outline:none}'
    +'.pp-act{color:var(--teal-ink);font-weight:700}.pp-wait{color:var(--amber-ink,#DDA862);font-weight:700}.pp-mini{border:0;background:transparent;color:var(--teal-ink);font:inherit;font-weight:700;cursor:pointer;padding:0}'
    +'.pp-foot{padding:14px 20px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;border-top:1px solid var(--line);background:color-mix(in srgb,var(--teal) 9%,var(--panel))}.pp-foot span b{font-weight:800}'
    +'.pp-in{display:flex;align-items:center;gap:8px;height:44px;padding:0 14px;border-radius:11px;background:var(--panel-2);border:1px solid var(--line);color:var(--ink);font-size:14px;overflow:hidden}.pp-in span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pp-in button{border:0;background:transparent;color:var(--ink-soft);cursor:pointer;font:inherit;font-weight:700;font-size:12.5px}'
    +'.pp-lab{font-size:13px;font-weight:700;margin-bottom:6px}.pp-2{display:grid;grid-template-columns:1fr 1fr;gap:12px}'
    +'html body:has(.pp-ov) #ai-fab,html body:has(.pp-ov) #ai-fab.on,html body:has(.pp-ov) #tqa-fab{display:none!important;visibility:hidden!important;pointer-events:none!important}.pp-ov{position:fixed;inset:0;z-index:100010;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:14px}.pp-md{background:var(--panel);color:var(--ink);border-radius:20px;width:100%;max-width:640px;max-height:86vh;overflow:auto;padding:20px;border:1px solid var(--line)}.pp-md h3{margin:0 0 12px}';
    document.head.appendChild(s);
  }
  var IC='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M7 15h3"/></svg>';
  function code(){ var c=''; try{ c=(ST&&ST.agency&&ST.agency.shortcode)||SET.agency.paybill||''; }catch(e){} return c||'not set'; }
  function ready(){ return !!(ST&&ST.ready); }
  function cb(){ return location.origin+'/api/pay-cb'; }
  async function loadStatus(){ var r=await api('mpesa-config',{action:'status'}); if(r&&r.data) ST=r.data; return ST; }

  function modal(h){ var o=document.createElement('div'); o.className='pp-ov'; o.innerHTML='<div class="pp-md">'+h+'<div style="text-align:right;margin-top:14px"><button class="pp-btn pp-close" type="button">Close</button></div></div>'; o.onclick=function(e){ if(e.target===o||(e.target.classList&&e.target.classList.contains('pp-close'))) o.remove(); }; document.body.appendChild(o); return o; }
  function toast(t){ try{ sToast(t); }catch(e){} }

  function unitRows(L){
    var out=[]; (L.plots||[]).forEach(function(p){
      (L.tenants||[]).filter(function(t){ return t.plot===p.id; }).forEach(function(t){ out.push({l:L,p:p,t:t}); });
    });
    (L.tenants||[]).forEach(function(t){ if(!(L.plots||[]).some(function(p){ return p.id===t.plot; })) out.push({l:L,p:{name:'Plot'},t:t}); });
    return out;
  }
  function tbl(rows,mode,showLl){
    if(!rows.length) return '<p class="pp-note">No tenants yet. Units appear here as soon as a tenant is added.</p>';
    var pb=code();
    return '<div style="overflow:auto"><table class="pp-tbl"><thead><tr><th>Plot / Unit</th><th>Tenant</th><th>Account number</th><th>'+(mode==='ll'?'Payment status':'Routing & status')+'</th></tr></thead><tbody>'
      +rows.map(function(r){ var t=r.t, paid=(+t.paid||0)>=(+t.rent||0)&&(+t.rent||0)>0;
        var st=mode==='ll'?(paid?'Paid via '+E(pb):'<span class="pp-wait">Awaiting payment</span> <button class="pp-mini" type="button" onclick="rfMpesaRequest(\''+E(t.acct)+'\')">Request</button>'):'Mapped to '+E(pb)+' <span class="pp-act">\u2022 Active</span>';
        return '<tr><td>'+E(r.p.name)+' - Unit '+E(t.unit)+(showLl?'<br><small style="color:var(--ink-soft)">'+E(r.l.name)+'</small>':'')+'</td><td>'+E(t.name||'')+'</td><td><input value="'+E(t.acct)+'" onchange="sAcct(\''+E(r.l.id)+'\',\''+E(t.acct).replace(/\\/g,'')+'\',this)" '+(typeof sAcct==='function'?'':'readonly')+'></td><td>'+st+'</td></tr>'; }).join('')+'</tbody></table></div>';
  }
  function gate(){
    return '<div class="pp-foot"><span><b>Universal Gateway Status:</b> '+(ready()?'Connected to Safaricom Daraja API \u2022 STK Push <b class="pp-act">active</b>':'<span class="pp-wait">Not connected yet. The developer adds the Daraja keys.</span>')+'</span><div class="pp-row2">'
      +'<button class="pp-btn go" type="button" onclick="rfPay.check(this)">Check connection</button><button class="pp-btn" type="button" onclick="rfPay.manage()">Edit universal settings</button><button class="pp-btn" type="button" onclick="rfPay.logs()">Payment logs</button></div></div>';
  }

  /* ---------------- agent page ---------------- */
  function agentHTML(){
    var Ls=DATA.landlords||[], n=Ls.length, pb=code(), cur=Ls.filter(function(l){ return l.id===sel; })[0]||null;
    var rows=cur?unitRows(cur):[].concat.apply([],Ls.map(unitRows));
    var chips='<div class="pp-chips"><b>Landlord view:</b><button class="pp-chip'+(cur?'':' on')+'" type="button" onclick="rfPay.pick(\'all\')">All landlords <i>'+n+'</i></button>'
      +Ls.map(function(l){ return '<button class="pp-chip'+(cur&&cur.id===l.id?' on':'')+'" type="button" onclick="rfPay.pick(\''+E(l.id)+'\')">'+E(l.name)+(cur&&cur.id===l.id?' (Connected)':'')+'</button>'; }).join('')+'</div>';
    var title=cur?cur.name:'All landlords';
    return '<div class="pp">'
      +'<div class="pp-card pp-hero"><div class="pp-hr"><div class="pp-hl"><div class="pp-ic">'+IC+'</div><div><h2>Universal Agency M-Pesa Credentials (Used System-Wide)<span class="pp-bdg'+(ready()?'':' off')+'">'+(ready()?'Global agency settings \u2022 Active':'Not set up')+'</span></h2><p>These credentials apply system-wide across all '+n+' landlords. All tenant payments match automatically by account number, so every landlord shares one Paybill and only the account number changes.</p></div></div>'
      +'<button class="pp-btn go" type="button" onclick="rfPay.manage()">Developer access</button></div>'
      +'<div class="pp-fields"><div class="pp-f"><small>Agency Shortcode / Paybill:</small><b>'+E(pb||'\u2014')+'</b></div><div class="pp-f"><small>Consumer Key:</small><b class="m">'+MASK+'</b></div><div class="pp-f"><small>Consumer Secret:</small><b class="m">'+MASK+'</b></div><div class="pp-f"><small>Passkey (STK Push):</small><b class="m">'+MASK+'</b></div><div class="pp-f"><small>Callback URL:</small><b style="font-size:14px">'+E(cb())+'</b></div>'
      +'<button class="pp-btn" type="button" style="margin-left:auto" onclick="rfPay.stk()">\u25B7 Test STK push (global)</button></div></div>'
      +chips
      +'<div class="pp-cols"><div class="pp-card"><div class="pp-h">'+E(title)+' \u2022 Paybill settings</div><div class="pp-b">'
      +'<div class="pp-ok"><div><small>Paybill routing:</small>Using Universal Agency Paybill ('+E(pb)+')</div><div style="display:flex;gap:10px;align-items:center;font-size:12.5px;font-weight:600;color:var(--ink-soft)">Inheriting agency credentials <span class="pp-sw"></span></div></div>'
      +'<div><b style="font-size:15px">Individual overrides</b><p class="pp-note" style="margin-top:4px">Every landlord uses the universal agency credentials. The system keeps each account number unique, so a separate Paybill is not needed.</p></div>'
      +'<div class="pp-radio"><div class="on"><i></i>Use Universal Agency Paybill ('+E(pb)+')</div><div style="opacity:.55"><i></i>Use dedicated landlord Paybill (not available)</div></div>'
      +'<div class="pp-info">Agency Shortcode: '+E(pb)+'<br>STK Push: '+(ready()?'Enabled via agency passkey':'Waiting for the developer keys')+'<br>API Gateway Status: '+(ready()?'<b>Operational</b>':'<span class="pp-wait">Not connected</span>')+'</div>'
      +'<div class="pp-row2"><button class="pp-btn go" type="button" onclick="rfPay.stk()">\u25B7 Test STK push'+(cur?' for '+E(cur.name):'')+'</button>'+(cur?'<button class="pp-btn" type="button" onclick="rfPay.open(\''+E(cur.id)+'\')">Open full payments page</button>':'')+'<button class="pp-btn" type="button" onclick="renderSettings(\'commission\')">View landlord settlement settings</button></div></div></div>'
      +'<div class="pp-card"><div class="pp-h">'+(cur?E(cur.name)+'\u2019s plots & units':'All plots & units')+' (agency Paybill matching)</div><div class="pp-b">'
      +'<div class="pp-ok"><div>Universal Agency Paybill: '+E(pb)+'</div><span class="pp-tag">'+(ready()?'Connected':'Not connected')+'</span></div>'+tbl(rows,'ag',!cur)
      +'<p class="pp-note">All '+rows.length+' unit'+(rows.length===1?'':'s')+' are routed automatically by account number on Universal Paybill '+E(pb)+'.</p></div></div></div>'
      +'<div class="pp-card">'+gate()+'</div></div>';
  }
  function pageChips(cur){
    var Ls=DATA.landlords||[];
    return '<div class="pp-chips" style="margin:0 0 16px"><button class="pp-chip" type="button" onclick="renderSettings(\'payments\')">All landlords <i>'+Ls.length+'</i></button>'
      +Ls.map(function(l){ return '<button class="pp-chip'+(l.id===cur.id?' on':'')+'" type="button" onclick="rfPay.open(\''+E(l.id)+'\')">'+E(l.name)+(l.id===cur.id?' (Connected)':'')+'</button>'; }).join('')+'</div>';
  }
  /* ---------------- landlord page ---------------- */
  function landlordHTML(l){
    var pb=code(), rows=unitRows(l), mask=function(v){ return '<div class="pp-in"><span>'+MASK+MASK.slice(0,8)+'</span><button type="button" title="Held securely by RentFlow" disabled>\uD83D\uDD12</button></div>'; };
    return '<div class="pp-hero pp-card"><div class="pp-hr"><div class="pp-hl"><div class="pp-ic">'+IC+'</div><div><h2>Landlord: '+E(l.name)+'<span class="pp-bdg'+(ready()?'':' off')+'">'+(ready()?'Connected \u2022 Agency Paybill':'Not connected yet')+'</span></h2><p>Managing payments, unit account matching and M-Pesa integration for '+E(l.name)+'\u2019s estate.</p></div></div></div></div>'
      +'<div class="pp-cols" style="margin-top:18px"><div><h3 style="margin:0 0 12px">M-Pesa STK push integration & credentials</h3><div class="pp-card"><div class="pp-h">M-Pesa API & STK push credentials <span style="color:#4cc35a;font-weight:900">m-pesa</span></div><div class="pp-b">'
      +'<div class="pp-ok"><div>'+(ready()?'Connected to Safaricom Daraja API':'Waiting for Safaricom connection')+'</div><span class="pp-tag">'+(ready()?'Connected + Active':'Not connected')+'</span></div>'
      +'<div class="pp-2"><div><div class="pp-lab">Shortcode / Paybill</div><div class="pp-in"><span>'+E(pb)+'</span></div></div><div><div class="pp-lab">Type</div><div class="pp-in"><span>Agency shared</span></div></div></div>'
      +'<div><div class="pp-lab">Consumer key</div>'+mask()+'</div><div><div class="pp-lab">Consumer secret</div>'+mask()+'</div><div><div class="pp-lab">Passkey (STK push)</div>'+mask()+'</div>'
      +'<div><div class="pp-lab">Callback URL</div><div class="pp-in"><span>'+E(cb())+'</span><button type="button" onclick="rfPay.copy()">Copy</button></div></div>'
      +'<div class="pp-row2"><button class="pp-btn go" type="button" onclick="rfPay.check(this)">Check connection</button><button class="pp-btn" type="button" onclick="rfPay.logs()">View API logs</button></div>'
      +'<div class="pp-info" style="background:color-mix(in srgb,#3b82f6 12%,var(--panel));">STK push sends a direct prompt to the tenant\u2019s phone. The keys are kept securely by RentFlow, so you never need to type them.</div></div></div></div>'
      +'<div><h3 style="margin:0 0 12px">'+E(l.name)+'\u2019s plots & units (Paybill matching)</h3><div class="pp-card"><div class="pp-h">Plots & Paybill matching</div><div class="pp-b"><div class="pp-ok"><div>Agency shared Paybill: '+E(pb)+'</div><span class="pp-tag">'+(ready()?'Connected':'Not connected')+'</span></div>'
      +tbl(rows,'ll',false)+'<p class="pp-note">Every unit is matched to you by its own account number on Paybill '+E(pb)+'.</p></div></div>'
      +'<div class="pp-card" style="margin-top:18px"><div class="pp-h">Connection verification</div><div class="pp-b"><div class="pp-note" style="font-size:13.5px">STK push: <b class="'+(ready()?'pp-act':'pp-wait')+'">'+(ready()?'Active':'Not active')+'</b> \u2022 Account number parsing: <b class="pp-act">Active</b></div><div class="pp-row2"><button class="pp-btn go" type="button" onclick="rfPay.check(this)">Check connection</button><button class="pp-btn" type="button" onclick="rfPay.logs()">View payment history</button></div></div></div></div></div>';
  }

  window.rfPay={
    open:function(id){
      var l=(DATA.landlords||[]).filter(function(x){ return x.id===id; })[0]; if(!l) return; css(); var main=document.getElementById('main'); if(!main) return;
      var BK='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
      var draw=function(){ var r=document.getElementById('ppLRoot'); if(r) r.innerHTML=pageChips(l)+landlordHTML(l); };
      main.innerHTML='<div class="page-fade"><div class="pf-top"><button class="pf-back" type="button" onclick="renderSettings(\'payments\')" aria-label="Back">'+BK+'</button><h1>'+E(l.name)+'</h1><span></span></div><div id="ppLRoot"></div></div>';
      draw(); loadStatus().then(draw);
    },
    pick:function(id){ sel=id; var r=document.getElementById('ppRoot'); if(r) r.innerHTML=agentHTML(); },
    async check(btn){ if(btn){ btn.disabled=true; } var r=await api('mpesa-config',{action:'test'}); if(btn) btn.disabled=false; var d=(r&&r.data)||{};
      toast(d.ok?'Connected to Safaricom ('+(d.env||'sandbox')+')':(d.error||(r&&r.error&&r.error.message)||'Could not connect')); await loadStatus(); var a=document.getElementById('ppRoot'); if(a&&typeof session!=='undefined'&&session.role==='agent') a.innerHTML=agentHTML(); },
    manage:function(){
      var o=modal('<h3>Developer access</h3><div id="ppDev"><p style="font-size:13.5px;color:var(--ink-soft);margin:0 0 10px">Only the developer can open this. Enter the developer password.</p><input id="ppDevPw" type="password" autocomplete="off" placeholder="Password" style="width:100%;height:44px;border-radius:10px;padding:0 12px"><div style="margin-top:12px"><button class="pp-btn go" id="ppDevGo" type="button">Unlock</button></div><div id="ppDevMsg" class="pp-note" style="margin-top:10px"></div></div>');
      var pw='', box=o.querySelector('#ppDev');
      function msg(t,bad){ var m=o.querySelector('#ppDevMsg'); if(m){ m.textContent=t||''; m.style.color=bad?'#b45309':''; } }
      var F=[['MPESA_CALLBACK_BASE','Callback website (optional, https://yourdomain.com)','text'],['MPESA_SHORTCODE','Paybill / shortcode','text'],['MPESA_ENV','Environment (sandbox or live)','env'],['MPESA_CONSUMER_KEY','M-Pesa consumer key','password'],['MPESA_CONSUMER_SECRET','M-Pesa consumer secret','password'],['MPESA_PASSKEY','M-Pesa passkey (STK push)','password'],['SUPABASE_SERVICE_KEY','Supabase service key (saves payments)','password'],['AT_USERNAME','Africa\u2019s Talking username','text'],['AT_API_KEY','Africa\u2019s Talking API key','password'],['AT_SENDER_ID','SMS sender ID (optional)','text'],['GROQ_API_KEY','Groq API key (AI)','password']];
      var MODE='live';
      function modeBlock(m){ var d=m==='demo'; return '<div style="padding:12px;border-radius:12px;margin-bottom:12px;border:1px solid '+(d?'rgba(245,158,11,.5)':'rgba(34,197,94,.45)')+';background:'+(d?'rgba(245,158,11,.1)':'rgba(34,197,94,.08)')+'"><div style="font-weight:800;font-size:14px">App mode: '+(d?'DEMO (testing)':'LIVE (real use)')+'</div><div style="font-size:12.5px;color:var(--ink-soft);margin:4px 0 8px">'+(d?'Sample data, the Skip button and the Demo PIN are on for everyone.':'No sample data, no Skip, no Demo PIN. Real accounts only.')+' This is separate from the M-Pesa environment below.</div><button class="pp-btn go" id="ppModeBtn" type="button" data-to="'+(d?'live':'demo')+'">Switch to '+(d?'LIVE':'DEMO')+' mode</button></div>'; }
      function form(keys){
        box.innerHTML=modeBlock(MODE)+'<p style="font-size:13px;color:var(--ink-soft);margin:0 0 10px">Fill only what you want to add or change. Saved keys show as dots, and blank fields keep what is saved. Get M-Pesa keys at developer.safaricom.co.ke \u2192 My Apps (Lipa na M-Pesa Sandbox).</p><div style="max-height:46vh;overflow:auto;padding-right:4px">'
         +F.map(function(f){ var k=keys[f[0]]||{}; var lab='<label style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:700;margin:8px 0 4px"><span>'+f[1]+'</span><span style="font-weight:600;color:'+(k.set?'#15803d':'#b45309')+'">'+(k.set?'\u2713 saved'+(k.from==='cloudflare'?' (Cloudflare)':''):'not set')+'</span></label>';
           var inp=f[2]==='env'?'<select data-k="'+f[0]+'" style="width:100%;height:40px;border-radius:10px"><option value="">'+(k.set?'Keep: '+E(k.show):'Choose')+'</option><option value="sandbox">sandbox (testing)</option><option value="live">live (real money)</option></select>'
             :'<input data-k="'+f[0]+'" type="'+(f[2]==='password'?'password':'text')+'" autocomplete="off" placeholder="'+(k.set?E(k.show):'')+'" style="width:100%;height:40px;border-radius:10px;padding:0 12px">'; return lab+inp; }).join('')+'</div>'
         +'<div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><button class="pp-btn go" id="ppDevSave" type="button">Save</button><button class="pp-btn" id="ppDevTest" type="button">Check connection</button><button class="pp-btn" id="ppDevReg" type="button">Register Paybill with Safaricom</button></div><div id="ppDevMsg" class="pp-note" style="margin-top:10px"></div>'
         +'<div style="margin-top:14px;padding-top:12px;border-top:1px solid rgba(128,128,128,.25)"><div style="font-weight:800;font-size:14px;margin-bottom:6px">STK push experiment</div><div style="font-size:12.5px;color:var(--ink-soft);margin-bottom:8px">Type a number and send one prompt. Nothing is recorded. It uses the keys saved above.</div><div style="display:flex;gap:8px"><input id="ppXP" placeholder="0712 345 678" style="flex:1;height:40px;border-radius:10px;padding:0 12px"><input id="ppXA" type="number" min="1" value="1" style="width:90px;height:40px;border-radius:10px;padding:0 10px"><button class="pp-btn go" id="ppXG" type="button">Send prompt</button></div><pre id="ppXR" style="white-space:pre-wrap;font-size:12px;margin:10px 0 0;padding:10px;border-radius:10px;background:rgba(128,128,128,.12);display:none"></pre></div>'
         +'<div style="margin-top:14px;padding-top:12px;border-top:1px solid rgba(128,128,128,.25)"><div style="font-weight:800;font-size:14px;margin-bottom:6px">SMS test</div><div style="font-size:12.5px;color:var(--ink-soft);margin-bottom:8px">Sends one real SMS through Africa\'s Talking and shows exactly what it answered.</div><div style="display:flex;gap:8px"><input id="ppSP" placeholder="0712 345 678" style="flex:1;height:40px;border-radius:10px;padding:0 12px"><button class="pp-btn go" id="ppSG" type="button">Send test SMS</button></div><pre id="ppSR" style="white-space:pre-wrap;font-size:12px;margin:10px 0 0;padding:10px;border-radius:10px;background:rgba(128,128,128,.12);display:none"></pre></div>';
        var mb=box.querySelector('#ppModeBtn'); if(mb) mb.onclick=async function(){ var to=this.dataset.to; if(to==='live'&&!confirm('Switch the whole app to LIVE mode? Sample data and the Skip / Demo PIN shortcuts will disappear for everyone.')) return; this.disabled=true; msg('Switching\u2026'); var r=await api('dev-creds',{password:pw,action:'mode',mode:to}); if(r.error){ this.disabled=false; msg(r.error.message,1); return; } try{ localStorage.setItem('rf_mode',to); }catch(e){} msg('Done. The app is now in '+to.toUpperCase()+' mode. Reloading\u2026'); setTimeout(function(){ location.reload(); },900); };
        box.querySelector('#ppDevSave').onclick=async function(){ var vals={}; box.querySelectorAll('[data-k]').forEach(function(i){ if(i.value&&i.value.trim()) vals[i.getAttribute('data-k')]=i.value.trim(); }); msg('Saving\u2026'); var r=await api('dev-creds',{password:pw,action:'save',values:vals}); if(r.error){ msg(r.error.message,1); return; } await loadStatus(); form(r.data.keys); msg('Saved. Press Check connection.'); var a=document.getElementById('ppRoot'); if(a&&typeof session!=='undefined'&&session.role==='agent') a.innerHTML=agentHTML(); };
        box.querySelector('#ppDevTest').onclick=async function(){ msg('Checking\u2026'); var r=await api('dev-creds',{password:pw,action:'test'}); var d=r.data||{}; if(r.error){ msg(r.error.message,1); return; } msg(d.ok?'Connected to Safaricom ('+d.env+').':(d.error||'Could not connect'),!d.ok); };
        box.querySelector('#ppXG').onclick=async function(){ var g=this, out=box.querySelector('#ppXR'); g.disabled=true; out.style.display='block'; out.textContent='Sending\u2026'; var r=await api('dev-creds',{password:pw,action:'stk',phone:box.querySelector('#ppXP').value,amount:+box.querySelector('#ppXA').value||1}); g.disabled=false; if(r.error){ out.textContent=r.error.message; return; } var d=r.data||{}; if(d.error){ out.textContent=d.error; return; } var sf=d.safaricom||{}; out.textContent=(d.ok?'ACCEPTED':'NOT ACCEPTED')+' ('+(d.env||'')+', Paybill '+(d.shortcode||'')+')\nTo: '+(d.phone||'')+'  Amount: '+(d.amount||'')+'\nHTTP '+(d.http||'?')+'\n\n'+Object.keys(sf).filter(function(k){return sf[k]}).map(function(k){ return k+': '+sf[k]; }).join('\n')+(d.raw?'\nSafaricom sent: '+d.raw:(Object.keys(sf).some(function(k){return sf[k]})?'':'\nSafaricom sent an empty reply.'))+'\n\n'+(d.note||''); };
        box.querySelector('#ppSG').onclick=async function(){ var g=this, out=box.querySelector('#ppSR'); g.disabled=true; out.style.display='block'; out.textContent='Sending\u2026'; var r=await api('dev-creds',{password:pw,action:'sms',phone:box.querySelector('#ppSP').value}); g.disabled=false; if(r.error){ out.textContent=r.error.message; return; } var d=r.data||{}; if(d.error){ out.textContent=d.error; return; } var pv=d.provider||{}; out.textContent=(d.ok?'ACCEPTED':'NOT SENT')+' ('+(d.mode||'')+(d.username?', user '+d.username:'')+(d.sender?', sender '+d.sender:'')+')\nTo: '+(d.to||'')+'\nHTTP '+(d.http||'?')+'\n\n'+Object.keys(pv).filter(function(k){return pv[k]}).map(function(k){ return k+': '+pv[k]; }).join('\n')+(d.raw?'\nProvider sent: '+d.raw:'')+(d.error?'\n'+d.error:'')+'\n\n'+(d.note||''); };
        box.querySelector('#ppDevReg').onclick=async function(){ msg('Registering\u2026'); var r=await api('dev-creds',{password:pw,action:'register'}); var d=r.data||{}; if(r.error){ msg(r.error.message,1); return; } msg('Safaricom said: '+((d.safaricom&&(d.safaricom.ResponseDescription||d.safaricom.errorMessage))||('status '+d.status))); }; }
      async function go(){ pw=o.querySelector('#ppDevPw').value; if(!pw) return; msg('Checking\u2026'); var r=await api('dev-creds',{password:pw,action:'status'}); if(r.error){ msg(r.error.message,1); return; } MODE=r.data.app_mode||'live'; form(r.data.keys); }
      o.querySelector('#ppDevGo').onclick=go; o.querySelector('#ppDevPw').onkeydown=function(e){ if(e.key==='Enter') go(); }; setTimeout(function(){ try{ o.querySelector('#ppDevPw').focus(); }catch(e){} },50); },
    async stk(){
      await loadStatus();
      if(!ST||!ST.ready||(ST.missing&&ST.missing.length)){ rfPay.manage(); return; }
      var ts=[]; try{ (DATA.landlords||[]).forEach(function(l){ (l.tenants||[]).forEach(function(t){ if(t.acct) ts.push({a:t.acct,n:t.name+' \u2022 '+t.unit}); }); }); }catch(e){}
      var o=modal('<h3>Send a test STK push</h3><p style="font-size:13.5px;color:var(--ink-soft);margin:0 0 10px">Sends a payment prompt to the phone for the amount below. In sandbox no real money moves.</p>'
        +'<label style="font-size:12.5px;font-weight:700">Tenant account</label><select id="ppStA" style="width:100%;height:42px;margin:4px 0 10px;border-radius:10px">'+ts.slice(0,200).map(function(x){ return '<option value="'+E(x.a)+'">'+E(x.a)+' \u2014 '+E(x.n)+'</option>'; }).join('')+'</select>'
        +'<label style="font-size:12.5px;font-weight:700">Phone (Safaricom)</label><input id="ppStP" placeholder="0712 345 678" style="width:100%;height:42px;margin:4px 0 10px;border-radius:10px;padding:0 12px">'
        +'<label style="font-size:12.5px;font-weight:700">Amount (KES)</label><input id="ppStM" type="number" value="1" min="1" style="width:100%;height:42px;margin:4px 0 12px;border-radius:10px;padding:0 12px">'
        +'<button class="pp-btn go" id="ppStG" type="button">Send STK push</button><div id="ppStR" class="pp-note" style="margin-top:10px"></div>');
      o.querySelector('#ppStG').onclick=async function(){ var g=this, r=o.querySelector('#ppStR'); g.disabled=true; r.textContent='Sending\u2026';
        var x=await api('mpesa-stk',{acct:o.querySelector('#ppStA').value,phone:o.querySelector('#ppStP').value,amount:+o.querySelector('#ppStM').value}); g.disabled=false;
        var d=x&&x.data; r.textContent=(x&&x.error)?(x.error.message||'Failed'):((d&&d.message)||'Sent. Check the phone, or the Daraja simulator in sandbox.'); };
    },
    copy:function(){ try{ navigator.clipboard.writeText(cb()); toast('Copied'); }catch(e){} },
    async logs(){
      var o=modal('<h3>Payment logs</h3><div id="ppLog" class="pp-note">Loading\u2026</div>');
      try{ var sb=await sbc(); var r=sb?await sb.from('mpesa_payments').select('tenant_acct,amount,status,receipt,created_at,result_desc').order('created_at',{ascending:false}).limit(40):{error:{message:'Sign in with your cloud account to see logs.'}};
        var el=o.querySelector('#ppLog'); if(r.error){ el.textContent=r.error.message; return; } var d=r.data||[];
        el.innerHTML=d.length?'<table class="pp-tbl"><thead><tr><th>When</th><th>Account</th><th>Amount</th><th>Status</th><th>Receipt</th></tr></thead><tbody>'+d.map(function(x){ return '<tr><td>'+E(new Date(x.created_at).toLocaleString('en-KE',{dateStyle:'medium',timeStyle:'short'}))+'</td><td>'+E(x.tenant_acct||'')+'</td><td>'+K(x.amount)+'</td><td>'+E(x.status)+'</td><td>'+E(x.receipt||'')+'</td></tr>'; }).join('')+'</tbody></table>':'No payments yet.';
      }catch(e){ var m=o.querySelector('#ppLog'); if(m) m.textContent='Could not load the logs.'; }
    }
  };
  window.rfPayAgencyPage=function(){
    css(); var main=document.getElementById('main'); if(!main) return;
    var BK='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
    main.innerHTML='<div class="page-fade"><div class="pf-top" style="max-width:none"><button class="pf-back" type="button" onclick="renderSettings()" aria-label="Back">'+BK+'</button><h1>Payments / Universal agency settings & landlord view</h1><span></span></div><div id="ppRoot">'+agentHTML()+'</div></div>';
    loadStatus().then(function(){ var r=document.getElementById('ppRoot'); if(r) r.innerHTML=agentHTML(); });
  };
  window.rfPayAgencyHTML=function(){ css(); setTimeout(function(){ loadStatus().then(function(){ var r=document.getElementById('ppRoot'); if(r) r.innerHTML=agentHTML(); }); },30); return '<div id="ppRoot">'+agentHTML()+'</div>'; };
  window.rfPayLandlordPage=function(l){
    css(); var main=document.getElementById('main'); if(!main||!l) return;
    main.innerHTML='<div class="page-fade"><div id="ppLRoot">'+landlordHTML(l)+'</div></div>';
    loadStatus().then(function(){ var r=document.getElementById('ppLRoot'); if(r) r.innerHTML=landlordHTML(l); });
  };
})();
