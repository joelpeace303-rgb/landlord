(function(){
  function E(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function K(n){ return 'KSh '+Math.round(+n||0).toLocaleString('en-KE'); }
  function cx(){ return window.rfCtx?rfCtx():null; }
  var SANDBOX={shortcode:'174379',passkey:'bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919'};
  async function call(fn,body){
    try{
//#if portal
      if(window.rsDirectOn&&window.rsDirectOn()){
        if(fn==='mpesa-stk'){ var rr=await window.rsDirectPush(body.amount,body.phone,{acct:body.acct}); if(rr.data.error) return {err:rr.data.error}; return {data:{id:rr.data.cid,cid:rr.data.cid,direct:true}}; }
        if(fn==='mpesa-config'&&body.action==='test'){ var tt=await window.rsDirectTest(); return tt.error?{err:tt.error}:{data:{ok:true,env:tt.env}}; }
      }
//#endif
      var sb=await rfSupabase(); if(!sb||!cx()) return {err:'Sign in with your cloud account first. M-Pesa prompts only work when you are connected.'};
      var r=await sb.functions.invoke(fn,{body:body});
      if(r.error){ var m=r.error.message||'Request failed'; try{ var j=await r.error.context.json(); if(j&&j.error) m=j.error; }catch(e){} if(/Failed to send|fetch/i.test(m)) m='Could not reach the M-Pesa function. Check that '+fn+' is deployed in Supabase.'; return {err:m}; }
      if(r.data&&r.data.error) return {err:r.data.error};
      return {data:r.data};
    }catch(e){ return {err:String(e&&e.message||e)}; }
  }
  var MASK='••••••••••••••••';
  document.addEventListener('focusin',function(e){ var t=e.target; if(t&&t.dataset&&t.dataset.saved&&t.value===MASK){ t.value=''; delete t.dataset.saved; } });
  var ST=null;
  async function status(){ var r=await call('mpesa-config',{action:'status'}); if(r.data) ST=r.data; return r; }
  function lById(id){ return (typeof DATA!=='undefined'?DATA.landlords:[]).filter(function(l){ return l.id===id; })[0]; }
  function save(){ try{ rfSaveData(); }catch(e){} }

  /* ---------- settings blocks ---------- */
  function form(scope,lid,own){
    return '<div class="mp-form" data-form="1"><div class="mp-f"><span>Environment</span><select data-k="env"><option value="sandbox">Sandbox (testing)</option><option value="live">Live (real money)</option></select></div>'
      +'<div class="mp-f"><span>Paybill / shortcode</span><input data-k="shortcode" inputmode="numeric" maxlength="7" placeholder="e.g. 174379"></div>'
      +'<div class="mp-f"><span>Consumer key</span><input data-k="consumer_key" autocomplete="off" placeholder="from Daraja"></div>'
      +'<div class="mp-f"><span>Consumer secret</span><input data-k="consumer_secret" type="password" autocomplete="new-password" placeholder="from Daraja"></div>'
      +'<div class="mp-f"><span>Passkey</span><input data-k="passkey" type="password" autocomplete="new-password" placeholder="Lipa Na M-Pesa passkey"></div>'
      +'<div class="mp-acts"><button type="button" class="pri" onclick="rfMp.save(this)">Save</button><button type="button" onclick="rfMp.test(this)">Test connection</button><button type="button" onclick="rfMp.sandbox(this)">Fill sandbox test values</button><button type="button" class="red" onclick="rfMp.remove(this)">Remove</button></div><div class="mp-msg"></div></div>';
  }
  window.rfMpesaAgencyBox=function(){
    return '<div class="sg-t">Agency Paybill · M-Pesa STK push</div><div class="mp-box" data-scope="agency"><div class="mp-head"><b>Shared Paybill for the whole agency</b><span class="mp-st">Checking…</span></div><div class="mp-note">Landlords set to "Agency Paybill" are paid through this one. Tenants use their own account number (like A2-KAM) so each payment is matched to the right unit.</div>'+form('agency','',false)+'</div>';
  };
  window.rfMpIcon=function(sz){ return '<svg viewBox="0 0 24 24" width="'+(sz||22)+'" height="'+(sz||22)+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5.5" y="2.5" width="11" height="19" rx="3"/><path d="M9.5 5.5h3"/><path d="M8.5 10h5M8.5 13h3"/><circle cx="17.5" cy="17" r="4.6" fill="#fff" stroke="none"/><path d="M15.4 17.1l1.5 1.5 2.7-3" stroke="#17884A" stroke-width="1.9"/></svg>'; };
  window.rfMpesaLandlordBox=function(l){
    var solo=!!(session&&session.role==='landlord'); if(solo) l.payMode='own';
    var own=l.payMode==='own';
    return '<div class="mp-box" data-scope="landlord" data-lid="'+E(l.id)+'"><div class="mp-head"><span class="mp-hl"><span class="mp-logo sm">'+rfMpIcon(18)+'</span><b>'+(solo?'Your Paybill':'How '+E(l.name)+'’s tenants pay')+'</b></span><span class="mp-st">Checking…</span></div>'
      +(solo?'':'<div class="mp-seg"><button type="button" data-m="agency" class="'+(own?'':'on')+'" onclick="rfMp.mode(this)">Agency Paybill</button><button type="button" data-m="own" class="'+(own?'on':'')+'" onclick="rfMp.mode(this)">Own Paybill</button></div>')
      +'<div class="mp-note" data-note="1"></div>'+(own?form('landlord',l.id,true):'')+'</div>';
  };
  function boxOf(el){ return el.closest('.mp-box'); }
  function paint(box){
    var scope=box.dataset.scope, c=cx(), st=ST, info=null, stEl=box.querySelector('.mp-st');
    if(!c){ stEl.textContent='Not connected'; stEl.className='mp-st'; var n0=box.querySelector('[data-note]'); if(n0) n0.textContent='Sign in with your cloud account to set this up.'; return; }
    if(st){ info=scope==='agency'?st.agency:(st.landlords||{})[c.pre+box.dataset.lid]; }
    var own=scope==='agency'||(lById(box.dataset.lid)||{}).payMode==='own';
    if(own){ stEl.textContent=info?(info.env==='live'?'Live':'Sandbox')+' · Paybill '+info.shortcode:'Not set up'; stEl.className='mp-st'+(info?' ok':''); }
    var f=box.querySelector('[data-form]');
    if(f&&info){ f.querySelector('[data-k=env]').value=info.env; f.querySelector('[data-k=shortcode]').value=info.shortcode; ['consumer_key','consumer_secret','passkey'].forEach(function(k){ var el=f.querySelector('[data-k='+k+']'); if(document.activeElement===el) return; el.placeholder='Saved'; el.value=MASK; el.dataset.saved='1'; }); var mm=box.querySelector('.mp-msg'); if(mm&&!mm.textContent){ var dt=''; try{ dt=new Date(info.updated_at).toLocaleString('en-KE',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}); }catch(e){} mm.textContent='✓ Saved'+(dt?' on '+dt:'')+'. Keys are stored encrypted. Type new values only to change them.'; mm.className='mp-msg ok'; } }
    var note=box.querySelector('[data-note]');
    if(note&&scope==='landlord'){
      if(own) note.textContent='This landlord receives rent on their own Paybill. Add their Daraja details below.';
      else { var ag=st&&st.agency; note.textContent=ag?'Rent goes to the agency Paybill '+ag.shortcode+'. Account numbers tell the system which landlord and tenant it belongs to.':'Rent goes to the agency Paybill. Set that up first, under Agency Paybill.'; if(!own){ stEl.textContent=ag?'Agency Paybill '+ag.shortcode:'Agency Paybill not set up'; stEl.className='mp-st'+(ag?' ok':''); } }
    }
  }
  async function hydrate(){ var boxes=document.querySelectorAll('.mp-box'); if(!boxes.length) return; await status(); document.querySelectorAll('.mp-box').forEach(paint); }
  function msg(box,t,kind){ var m=box.querySelector('.mp-msg'); if(m){ m.textContent=t||''; m.className='mp-msg'+(kind?' '+kind:''); } }
  function body(box){
    var f=box.querySelector('[data-form]'), b={scope:box.dataset.scope,landlord_id:box.dataset.scope==='landlord'?cx().pre+box.dataset.lid:undefined};
    f.querySelectorAll('[data-k]').forEach(function(i){ var v=i.value.trim(); b[i.dataset.k]=(v===MASK?'':v); }); return b;
  }
  function syncPaybill(scope,lid,shortcode){
    if(scope==='agency'){ (DATA.landlords||[]).forEach(function(l){ if(l.payMode!=='own') l.paybill=shortcode; }); try{ SET.agency.paybill=shortcode; setSave(); }catch(e){} }
    else { var l=lById(lid); if(l) l.paybill=shortcode; }
    save();
  }
  window.rfMp={
    async save(btn){ var box=boxOf(btn); msg(box,'Saving…'); var b=body(box); b.action='save'; btn.disabled=true; var r=await call('mpesa-config',b); btn.disabled=false;
      if(r.err) return msg(box,r.err,'err'); syncPaybill(box.dataset.scope,box.dataset.lid,r.data.shortcode); await status(); document.querySelectorAll('.mp-box').forEach(paint); msg(box,'Saved. Use Test connection to check the keys.','ok'); },
    async test(btn){ var box=boxOf(btn); msg(box,'Testing with Safaricom…'); btn.disabled=true; var r=await call('mpesa-config',{action:'test',scope:box.dataset.scope,landlord_id:box.dataset.scope==='landlord'?cx().pre+box.dataset.lid:undefined}); btn.disabled=false;
      if(r.err) return msg(box,r.err,'err'); if(r.data&&r.data.ok===false) return msg(box,r.data.error,'err'); msg(box,'Connected to Safaricom ('+(r.data.env==='live'?'live':'sandbox')+').','ok'); },
    sandbox(btn){ var f=boxOf(btn).querySelector('[data-form]'); f.querySelector('[data-k=env]').value='sandbox'; f.querySelector('[data-k=shortcode]').value=SANDBOX.shortcode; f.querySelector('[data-k=passkey]').value=SANDBOX.passkey; msg(boxOf(btn),'Test values filled in. Paste your consumer key and secret from the Daraja portal, then Save.'); },
    remove(btn){ var box=boxOf(btn);
      var go=async function(){ var r=await call('mpesa-config',{action:'delete',scope:box.dataset.scope,landlord_id:box.dataset.scope==='landlord'?cx().pre+box.dataset.lid:undefined}); if(r.err) return msg(box,r.err,'err'); await status(); var f=box.querySelector('[data-form]'); f.querySelectorAll('input').forEach(function(i){ i.value=''; i.placeholder=''; }); document.querySelectorAll('.mp-box').forEach(paint); msg(box,'Removed.','ok'); };
      if(window.dpAsk) dpAsk({title:'Remove these M-Pesa details?',msg:'STK pushes will stop working for this Paybill until you add them again.',yes:'Remove',no:'Keep'},go); else if(confirm('Remove these M-Pesa details?')) go(); },
    async mode(btn){ var box=boxOf(btn), l=lById(box.dataset.lid); if(!l) return; var m=btn.dataset.m; l.payMode=m==='own'?'own':'agency';
      if(m==='agency'&&ST&&ST.agency) l.paybill=ST.agency.shortcode; save();
      var wasScroll=window.scrollY; var nb=document.createElement('div'); nb.innerHTML=rfMpesaLandlordBox(l); box.replaceWith(nb.firstChild); document.querySelectorAll('.mp-box').forEach(paint); window.scrollTo(0,wasScroll); }
  };

  /* landlord's own page (self-managed landlords who sign in as a landlord) */
  window.rfMpesaPage=function(){
    try{ setActiveNav(event&&event.currentTarget); }catch(e){}
    var l=lById(session&&session.landlordId); var main=document.getElementById('main'); if(!l) return;
    main.innerHTML='<div class="page-fade"><div class="mp-hero"><span class="mp-logo">'+rfMpIcon(30)+'</span><div class="mp-hero-t"><h1>M-Pesa payments</h1><p>Tenants pay rent straight to your Paybill, and rent is marked paid the moment Safaricom confirms.</p></div></div>'
      +'<div class="mp-layout"><div class="mp-col">'+rfMpesaLandlordBox(l)+'</div><aside class="mp-how"><div class="mp-how-h">How it works</div>'
      +'<div class="mp-step"><i>1</i><div><b>Tenant pays</b><span>From their phone to your Paybill, using their unit as the account number.</span></div></div>'
      +'<div class="mp-step"><i>2</i><div><b>Safaricom confirms</b><span>You get the confirmation within seconds.</span></div></div>'
      +'<div class="mp-step"><i>3</i><div><b>Rent updates</b><span>The tenant is marked paid and the receipt is ready to print.</span></div></div>'
      +'</aside></div></div>';
    hydrate();
  };
  var oSet=window.renderSettings;
  if(typeof oSet==='function') window.renderSettings=function(){ var r=oSet.apply(this,arguments); setTimeout(hydrate,40); setTimeout(hydrate,700); return r; };
  var oNav=window.buildNav;
  if(typeof oNav==='function') window.buildNav=function(){ var r=oNav.apply(this,arguments); try{ if(session&&session.role==='agent'){ var n=document.getElementById('navItems'); if(n&&!n.querySelector('[data-mp]')){ var d=document.createElement('div'); d.className='nav-item'; d.dataset.mp='1'; d.innerHTML='<span class="mp-ni">'+rfMpIcon(17)+'</span>M-Pesa'; d.onclick=function(){ rfMpesaPage(); }; n.appendChild(d); } } }catch(e){} return r; };

  /* ---------- request a payment (the STK push sheet) ---------- */
  var sheetOpen=false;
  window.rfMpesaRequest=function(acct,amount){
    var f=window.rfAcctFind?rfAcctFind(acct):null; if(!f||!f.hit){ if(window.sToast) sToast('Tenant not found'); return; }
    var t=f.hit.t, l=f.hit.l, bal=Math.max(0,(t.rent||0)-(t.paid||0)), amt=Math.round(amount||bal||t.rent||0);
    var old=document.getElementById('mp-sheet'); if(old) old.remove();
    var o=document.createElement('div'); o.id='mp-sheet';
    var pb=l.payMode==='own'?'their own Paybill':'the agency Paybill';
    o.innerHTML='<div class="mp-card"><h3>Request M-Pesa payment</h3><div class="sub">'+E(t.name)+' · unit '+E(t.unit)+' · account '+E(t.acct)+'<br>Goes to '+E(pb)+(l.paybill?' '+E(l.paybill):'')+'</div><div id="mpBody"><label>Amount (KSh)</label><input id="mpAmt" type="number" inputmode="numeric" min="1" value="'+amt+'"><label>Tenant’s Safaricom number</label><input id="mpPh" inputmode="tel" placeholder="0712 345 678" value="'+E(t.phone||'')+'"><div class="mp-msg err" id="mpErr" style="padding:8px 0 0"></div><div class="row"><button type="button" id="mpX">Cancel</button><button type="button" class="pri" id="mpGo">Send prompt</button></div></div></div>';
    document.body.appendChild(o);
    var close=function(){ o.remove(); }; o.addEventListener('click',function(e){ if(e.target===o&&!document.getElementById('mpGo')?.disabled) close(); });
    document.getElementById('mpX').onclick=close;
    document.getElementById('mpGo').onclick=async function(){
      var a=+document.getElementById('mpAmt').value, ph=document.getElementById('mpPh').value.trim(), err=document.getElementById('mpErr'); err.textContent='';
      if(!(a>=1)){ err.textContent='Enter an amount.'; return; } if(!ph){ err.textContent='Enter the tenant’s number.'; return; }
      this.disabled=true; this.textContent='Sending…';
      try{ if(l.payMode!=='own'||true) await new Promise(function(r){ setTimeout(r,1200); }); }catch(e){} /* let the Paybill choice finish syncing to the cloud first */
      var r=await call('mpesa-stk',{acct:t.acct,amount:a,phone:ph});
      if(r.err){ err.textContent=r.err; this.disabled=false; this.textContent='Send prompt'; return; }
      if(t.phone!==ph){ t.phone=ph; save(); }
      wait(o,t,a,r.data);
    };
  };
  async function wait(o,t,amt,info){
    var b=document.getElementById('mpBody'); b.innerHTML='<div class="mp-wait"><div class="mp-spin"></div><b>Prompt sent to '+E(t.name)+'</b><div class="sub" style="margin-top:6px">Ask them to check their phone and enter their M-Pesa PIN for '+K(amt)+'.</div><div class="row"><button type="button" id="mpC">Close, keep waiting in background</button></div></div>';
    document.getElementById('mpC').onclick=function(){ o.remove(); };
//#if app
    var sb=await rfSupabase(), t0=Date.now();
//#else
    var sb=(info&&info.direct)?null:await rfSupabase(), t0=Date.now();
//#endif
    while(document.body.contains(o)&&Date.now()-t0<130000){
      await new Promise(function(r){ setTimeout(r,3000); });
//#if app
      var r=await sb.from('mpesa_payments').select('*').eq('id',info.id).single(); var p=r.data; if(!p||p.status==='pending') continue;
//#else
      var p; if(info&&info.direct){ var ds=await window.rsDirectStatus(info.cid); p=ds.none?{status:'pending'}:{status:ds.status,amount:amt,receipt:ds.receipt,result_desc:ds.desc}; } else { var r=await sb.from('mpesa_payments').select('*').eq('id',info.id).single(); p=r.data; } if(!p||p.status==='pending') continue;
//#endif
      if(document.body.contains(o)){
        if(p.status==='paid'){ b.innerHTML='<div class="mp-wait"><div class="mp-big">✓</div><b style="display:block;margin-top:8px">'+K(p.amount)+' received</b><div class="sub" style="margin-top:6px">Receipt '+E(p.receipt||'')+' · '+E(t.name)+'</div><div class="row"><button type="button" class="pri" id="mpD">Done</button></div></div>'; document.getElementById('mpD').onclick=function(){ o.remove(); }; }
        else { b.innerHTML='<div class="mp-wait"><div class="mp-big">✕</div><b style="display:block;margin-top:8px">'+(p.status==='cancelled'?'The tenant cancelled':'The payment did not go through')+'</b><div class="sub" style="margin-top:6px">'+E(p.result_desc||'')+'</div><div class="row"><button type="button" class="pri" id="mpD">Close</button></div></div>'; document.getElementById('mpD').onclick=function(){ o.remove(); }; }
      }
      pull(); return;
    }
    if(document.body.contains(o)){ b.innerHTML='<div class="mp-wait"><b>Still waiting</b><div class="sub" style="margin-top:6px">No answer yet. If the tenant pays, it will appear on their balance automatically.</div><div class="row"><button type="button" class="pri" id="mpD">Close</button></div></div>'; document.getElementById('mpD').onclick=function(){ o.remove(); }; }
  }

  /* ---------- add finished payments to balances (once each) ---------- */
  var busy=false;
  async function pull(){
    if(busy||!cx()||typeof session==='undefined'||!session||!/^(agent|finance|landlord)$/.test(session.role)) return; busy=true;
    try{
      var sb=await rfSupabase(); var r=await sb.from('mpesa_payments').select('*').eq('status','paid').eq('applied',false); if(r.error||!r.data||!r.data.length) return;
      var changed=false;
      for(var i=0;i<r.data.length;i++){
        var p=r.data[i], f=rfAcctFind(p.tenant_acct); if(!f||!f.hit) continue; var t=f.hit.t;
        t.payLog=t.payLog||[];
        if(!t.payLog.some(function(x){ return x.receipt===p.receipt; })){
          var amt=Number(p.amount)||0, rent=Number(t.rent)||0, before=Number(t.paid)||0, now=Math.min(rent,before+amt);
          t.paid=now; if(before+amt>rent) t.credit=(Number(t.credit)||0)+(before+amt-rent);
          try{ t.status=stat(t.paid,rent); }catch(e){ t.status=t.paid>=rent?'paid':(t.paid>0?'partial':'overdue'); }
          t.payLog.unshift({receipt:p.receipt,amount:amt,at:p.paid_at,via:'M-Pesa STK',phone:p.phone}); changed=true;
          try{ rfNotify({kind:'payment',text:t.name+' paid '+K(amt)+' by M-Pesa (receipt '+(p.receipt||'-')+').',data:{acct:t.acct,receipt:p.receipt,amount:amt}}); }catch(e){}
        }
        try{ await sb.rpc('mark_mpesa_applied',{pid:p.id}); }catch(e){}
      }
      if(changed){ save(); var n=document.querySelector('#navItems .nav-item.active'); if(n&&!document.getElementById('mp-sheet')) n.click(); }
    }catch(e){ console.warn('mpesa pull',e); }
    finally{ busy=false; }
  }
  setInterval(function(){ if(!document.hidden) pull(); },20000);
  document.addEventListener('visibilitychange',function(){ if(!document.hidden) pull(); });
  setTimeout(pull,4000);

  /* ---------- the button on a tenant's page ---------- */
  var oSh=window.showTenantHistory;
  if(typeof oSh==='function') window.showTenantHistory=function(acct){
    var r=oSh.apply(this,arguments);
    try{ if(session&&/^(agent|finance|landlord|caretaker)$/.test(session.role)) setTimeout(function(){
      var a=document.querySelector('.pay-line')||document.querySelector('.tm-tags'); if(a&&!document.querySelector('.mp-req')){ a.insertAdjacentHTML('afterend','<button type="button" class="mp-req" data-a="'+E(acct)+'">Request M-Pesa payment</button>'); document.querySelector('.mp-req').onclick=function(){ rfMpesaRequest(this.dataset.a); }; } },60); }catch(e){}
    return r;
  };
  window.rfMpesaPull=pull;
})();
