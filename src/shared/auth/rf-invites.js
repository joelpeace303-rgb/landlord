/* Links and QR codes: tenant unit links, invite links for caretaker / finance / landlord, the welcome + "set up your portal" popup, and the short guide. */
(function(){
  var E=function(x){ return String(x==null?'':x).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var base=function(){ return location.origin+location.pathname; };
  var role=function(){ return (typeof session!=='undefined'&&session&&session.role)||''; };
  var lsGet=function(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } };
  var lsSet=function(k,v){ try{ if(v==null) localStorage.removeItem(k); else localStorage.setItem(k,v); }catch(e){} };
  async function rpc(n,a){ var sb=await rfSupabase(); var r=await sb.rpc(n,a||{}); if(r.error) throw r.error; return r.data; }
  function errText(e){ var m=(e&&e.message)||String(e); return /does not exist|schema cache|could not find the function/i.test(m)?'Run rentflow_step18_invite_links.sql in Supabase first.':m; }
  function toast(t){ try{ if(typeof sToast==='function') sToast(t); }catch(e){} }

  /* ---------- QR ---------- */
  function loadQR(){ return new Promise(function(res,rej){ if(window.qrcode) return res(window.qrcode); var s=document.createElement('script'); s.src='https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'; s.onload=function(){ res(window.qrcode); }; s.onerror=function(){ rej(new Error('qr')); }; document.head.appendChild(s); }); }
  async function qrSvg(text){ var q=await loadQR(), c=q(0,'M'); c.addData(text); c.make(); return c.createSvgTag({cellSize:6,margin:2,scalable:true}); }

  /* ---------- the share sheet ---------- */
  function sheet(inner){ var o=document.getElementById('rf-sh'); if(o) o.remove(); var d=document.createElement('div'); d.id='rf-sh'; d.innerHTML='<div class="sh-card">'+inner+'<button type="button" class="sh-b" id="sh-x" style="width:100%;margin-top:10px">Close</button></div>'; document.body.appendChild(d);
    d.addEventListener('click',function(e){ if(e.target===d||e.target.id==='sh-x') d.remove(); }); return d; }
  async function share(o){
    var d=sheet('<h3>'+E(o.title)+'</h3>'+(o.sub?'<p>'+E(o.sub)+'</p>':'')+'<div class="sh-qr" id="sh-qr">Making QR code…</div><div class="sh-url">'+E(o.url)+'</div>'
      +'<div class="sh-row"><button type="button" class="sh-b pri" id="sh-cp">Copy link</button><button type="button" class="sh-b" id="sh-wa">WhatsApp</button>'+(navigator.share?'<button type="button" class="sh-b" id="sh-sh">Share…</button>':'')+'</div><div class="sh-n"></div>'+(o.foot?'<div class="sh-foot">'+o.foot.html+'</div>':''));
    if(o.foot&&o.foot.mount) o.foot.mount(d);
    var msg=o.msg||o.url, note=d.querySelector('.sh-n');
    d.querySelector('#sh-cp').onclick=function(){ try{ navigator.clipboard.writeText(msg); note.textContent='Message copied. Paste it anywhere.'; }catch(e){ prompt('Copy this',msg); } };
    d.querySelector('#sh-wa').onclick=function(){ window.open('https://wa.me/?text='+encodeURIComponent(msg),'_blank'); };
    var sh=d.querySelector('#sh-sh'); if(sh) sh.onclick=function(){ navigator.share({title:o.title,text:msg,url:o.url}).catch(function(){}); };
    try{ var svg=await qrSvg(o.url); var q=d.querySelector('#sh-qr'); if(q) q.innerHTML=svg; }catch(e){ var q2=d.querySelector('#sh-qr'); if(q2){ q2.textContent='QR code needs internet. The link below still works.'; q2.className='sh-qr off'; } }
  }

  /* ---------- tenant unit link ---------- */
  function findTenant(acct){ var r=null; (DATA.landlords||[]).forEach(function(L){ (L.tenants||[]).forEach(function(t){ if(t.acct===acct) r={t:t,l:L}; }); }); return r; }
  var unitUrl=function(code){ return base()+'?t='+encodeURIComponent(code); };
  window.rfUnitMsg=function(t){ var f=String(t.name||'').split(' ')[0]; return 'Hello '+f+', this is your own rent portal for unit '+(t.unit||'')+'. Open it here: '+unitUrl(t.code)+'\nYou do not need a password. Do not share this link.'; };
  function unitShare(acct){ var x=findTenant(acct); if(!x) return; if(!x.t.code){ toast('The code for this unit is not ready yet. Try again in a minute.'); return; }
    share({title:'Unit '+x.t.unit+' · '+String(x.t.name).replace(/\.$/,''),sub:'The tenant scans this QR code or opens the link. It opens only their own portal, where they see their balance and pay by M-Pesa.',url:unitUrl(x.t.code),msg:window.rfUnitMsg(x.t)}); }

  /* ---------- invite links ---------- */
  var ROLE_TXT={caretaker:'caretaker',finance:'finance officer',landlord:'landlord'};
  async function makeInvite(r,landlordId,landlordName){
    try{ var cx=window.rfCtx?rfCtx():null, res=await rpc('create_invite',{p_role:r,p_landlord:landlordId&&cx?cx.pre+landlordId:null});
      if(!/^ok:/.test(res)){ toast(res); return res; }
      var url=base()+'?invite='+res.slice(3)+((r==='caretaker'&&window.rfCtAccessLink)?rfCtAccessLink():''), who=(typeof session!=='undefined'&&session&&session.name)||'Your manager';
      share({title:'Invite a '+ROLE_TXT[r],sub:'Send this link or show the QR code. They open it, choose their own email and password, and the '+ROLE_TXT[r]+' portal is theirs. The link works once and expires in 7 days.',url:url,
        msg:'Hello, '+who+' invited you to join RentFlow as '+(r==='finance'?'the finance officer':'the caretaker')+(landlordName?' for '+landlordName:'')+'. Open this link to set up your portal: '+url});
      return 'ok';
    }catch(e){ toast(errText(e)); return errText(e); } }
  async function inviteData(r,landlordId,landlordName){
    try{ var cx=window.rfCtx?rfCtx():null, res=await rpc('create_invite',{p_role:r,p_landlord:landlordId&&cx?cx.pre+landlordId:null});
      if(!/^ok:/.test(res)) return {error:String(res)};
      var url=base()+'?invite='+res.slice(3)+((r==='caretaker'&&window.rfCtAccessLink)?rfCtAccessLink():''), who=(typeof session!=='undefined'&&session&&session.name)||'Your manager';
      return {url:url,msg:'Hello, '+who+' invited you to join RentFlow as '+(r==='finance'?'the finance officer':'the caretaker')+(landlordName?' for '+landlordName:'')+'. Open this link to set up your portal: '+url};
    }catch(e){ return {error:errText(e)}; } }
  async function agencyLink(){ try{ var code=await rpc('my_join_code'); if(!code){ toast('No agency code yet'); return; }
      share({title:'Invite a landlord',sub:'The landlord opens the link, creates his own login, and asks to join your agency. You approve and his data is transferred.',url:base()+'?agency='+encodeURIComponent(code),msg:'Hello, I invite you to manage your properties with my agency on RentFlow. Open this link, create your login, and I will approve you: '+base()+'?agency='+encodeURIComponent(code)}); }catch(e){ toast(errText(e)); } }

  /* the Settings card (agent + landlord) and the caretaker's finance card */
  window.rfInv={
    unit:unitShare, sheet:sheet, share:share, unitUrl:function(c){ return unitUrl(c); },
    invite:function(r,lid,ln){ return makeInvite(r,lid||null,ln||''); },
    data:function(r,lid,ln){ return inviteData(r,lid||null,ln||''); }, qr:qrSvg,
    agencyLink:agencyLink,
    pickLandlord:function(r){ var Ls=(DATA.landlords||[]); if(role()!=='agent') return makeInvite(r,null,''); var h='<h3>Which landlord is this '+ROLE_TXT[r]+' for?</h3>'; if(r==='finance'){ makeInvite('finance',null,''); return; }
      Ls.forEach(function(l){ h+='<button type="button" class="sh-b" style="width:100%;text-align:left;margin-top:8px" data-l="'+E(l.id)+'" data-n="'+E(l.name)+'">'+E(l.name)+'</button>'; });
      var d=sheet(h); d.querySelectorAll('[data-l]').forEach(function(b){ b.onclick=function(){ d.remove(); makeInvite(r,b.dataset.l,b.dataset.n); }; }); },
    cardHTML:function(r){
      if(r==='landlord') return '<div class="sg-t">Connect your caretaker</div><div class="sg"><div class="jn-card"><p>Send a link or show a QR code. Your caretaker opens it, chooses their own email and password, and their portal opens already connected to you. Each link works once and expires in 7 days.</p><div class="jn-row"><button type="button" class="jn-b pri" onclick="rfInv.pickLandlord(\'caretaker\')">Get link / QR code</button></div><p style="margin-top:10px"><small>Tenants connect the same way: the caretaker opens a unit to share its own link or QR code.</small></p></div></div>';
      var h='<div class="sg-t">Send access</div><div class="sg"><div class="jn-card"><p>Send a link or a QR code. The person opens it, chooses their own email and password, and the portal is theirs.</p><div class="jn-row" style="flex-wrap:wrap">';
      if(r==='landlord'||r==='agent') h+='<button type="button" class="jn-b pri" onclick="rfInv.pickLandlord(\'caretaker\')">Caretaker link / QR</button>';
      if(r==='landlord'||r==='agent') h+='<button type="button" class="jn-b" onclick="rfInv.invite(\'finance\')">Finance link / QR</button>';
      if(r==='agent') h+='<button type="button" class="jn-b" onclick="rfInv.agencyLink()">Landlord link / QR</button>';
      h+='</div><p style="margin-top:10px"><small>Tenants: open a unit to share its own link or QR code.</small></p></div></div>'; return h; }
  };

  /* ---------- guide ---------- */
  var TOUR={
    caretaker:[['Welcome to your caretaker portal','You can see every unit of this property, who lives in it, and whether it is occupied or vacant.'],
      ['Record expenses fast','Open the assistant (the round face) and type, for example: record expense 1500 plumber unit A1. Or tap one of its shortcuts.'],
      ['When a tenant leaves','Tap their unit and choose Tenant is leaving. Check the rent balance and any damage, then Sign off. Damage comes off the deposit and the rest goes back to the tenant.'],
      ['Connect tenants','Tap a unit to get its own link or QR code. The tenant scans it or opens the link, and their portal opens. They pay by M-Pesa from there.']],
    finance:[['Welcome to your finance portal','You can see payments, balances and statements for the property.'],
      ['Ask the assistant','Open the round face and type: who hasn’t paid, or: brief me. It answers from the live numbers.'],
      ['Always up to date','Payments from tenants and expenses from the caretaker show up here as they happen.']],
    tenant:[['Welcome to your rent portal','This is your own page. It shows what you owe and your payment history.'],
      ['Pay your rent','Press Pay, type your M-Pesa number and approve on your phone with your PIN. You will see a success screen.'],
      ['Need something?','Message your caretaker from the portal. If you are moving out, tell the caretaker first.']]
  };
  function tour(r,done){
    var S=TOUR[r]; if(!S){ if(done) done(); return; } var i=0, d=document.createElement('div'); d.id='rf-tour';
    function paint(){ var s=S[i]; d.innerHTML='<div class="sh-card"><div class="tr-dots">'+S.map(function(_,k){ return '<i'+(k===i?' class="on"':'')+'></i>'; }).join('')+'</div><h3>'+E(s[0])+'</h3><p>'+E(s[1])+'</p><div class="sh-row">'+(i?'<button type="button" class="sh-b" id="tr-b">Back</button>':'')+'<button type="button" class="sh-b pri" id="tr-n">'+(i===S.length-1?'Start':'Next')+'</button></div></div>';
      d.querySelector('#tr-n').onclick=function(){ if(i<S.length-1){ i++; paint(); } else { d.remove(); if(done) done(); } }; var b=d.querySelector('#tr-b'); if(b) b.onclick=function(){ i--; paint(); }; }
    document.body.appendChild(d); paint(); }
  var oEnter=window.enterApp;
  if(typeof oEnter==='function') window.enterApp=function(){ var r=oEnter.apply(this,arguments);
    try{ var want=lsGet('rf_tour'); if(want&&want===role()){ lsSet('rf_tour',null); setTimeout(function(){ tour(want); },700); }
      else if(role()==='tenant'&&session&&session.tcode&&lsGet('rf_tour_t')===session.tcode){ lsSet('rf_tour_t',null); setTimeout(function(){ tour('tenant'); },700); } }catch(e){} return r; };

  /* ---------- opening a link ---------- */
  function landing(html){ var o=document.getElementById('rf-land'); if(o) o.remove(); var d=document.createElement('div'); d.id='rf-land'; d.innerHTML='<div class="sh-card lg">'+html+'</div>'; document.body.appendChild(d); return d; }
  function clean(){ try{ history.replaceState(null,'',base()); }catch(e){} }
  var BULLETS={caretaker:['See every unit and who lives in it','Record expenses by typing to the assistant','Sign tenants off when they leave','Send each tenant their own portal link'],finance:['See payments, balances and statements','Ask the assistant for briefs and who owes','Everything updates live'],landlord:['Work on your own, or with an agency','Appoint your own caretaker','Everything for your properties in one place']};
  async function inviteLanding(token){
    var info=null; try{ var sb=await rfSupabase(); var r=await sb.rpc('invite_info',{p_token:token}); info=r.data; }catch(e){}
    if(!info){ landing('<h3>This link is not valid</h3><p>It may have expired or already been used. Ask the person who sent it for a new link.</p><button type="button" class="sh-b pri" onclick="document.getElementById(\'rf-land\').remove()">OK</button>'); clean(); return; }
    var rl=info.role, d=landing('<div class="ld-step" id="ld1"><div class="ld-badge">'+E(ROLE_TXT[rl]||rl)+'</div><h3>Welcome to RentFlow</h3><p><b>'+E(info.inviter||'Your manager')+'</b> invited you to join <b>'+E(info.landlord||info.agency)+'</b> as the <b>'+E(ROLE_TXT[rl]||rl)+'</b>. This portal will be yours.</p><ul>'+(BULLETS[rl]||[]).map(function(b){ return '<li>'+E(b)+'</li>'; }).join('')+'</ul><button type="button" class="sh-b pri" id="ld-go" style="width:100%">Set up my portal</button></div>'
      +'<div class="ld-step" id="ld2" hidden><h3>Let’s sign in your new portal</h3><p>Choose the details you will use to sign in. Pick something you will remember.</p>'
      +'<input id="ld-name" placeholder="Your name" autocomplete="name"><input id="ld-email" type="email" placeholder="Email" autocomplete="email"><input id="ld-pw" type="password" placeholder="Password (6 or more characters)" autocomplete="new-password"><div class="ld-m" id="ld-m"></div>'
      +'<button type="button" class="sh-b pri" id="ld-mk" style="width:100%">Create my portal</button><button type="button" class="sh-b" id="ld-ex" style="width:100%;margin-top:8px">I already have an account here</button></div>');
    d.querySelector('#ld-go').onclick=function(){ d.querySelector('#ld1').hidden=true; d.querySelector('#ld2').hidden=false; d.querySelector('#ld-name').focus(); };
    var m=d.querySelector('#ld-m'), existing=false;
    d.querySelector('#ld-ex').onclick=function(){ existing=!existing; d.querySelector('#ld-name').style.display=existing?'none':''; this.textContent=existing?'I am new, create an account':'I already have an account here'; d.querySelector('#ld-mk').textContent=existing?'Sign in and open my portal':'Create my portal'; };
    d.querySelector('#ld-mk').onclick=async function(){
      var nm=d.querySelector('#ld-name').value.trim(), em=d.querySelector('#ld-email').value.trim(), pw=d.querySelector('#ld-pw').value;
      if(!existing&&!nm){ m.textContent='Type your name.'; return; } if(!/^\S+@\S+\.\S+$/.test(em)){ m.textContent='Type a valid email.'; return; } if(pw.length<6){ m.textContent='The password needs 6 or more characters.'; return; }
      var b=this; b.disabled=true; m.textContent='Setting up your portal…'; m.className='ld-m';
      try{ var sb=await rfSupabase(), sess=null;
        if(existing){ var r1=await sb.auth.signInWithPassword({email:em,password:pw}); if(r1.error) throw r1.error; sess=r1.data&&r1.data.session; }
        else { var r2=await sb.auth.signUp({email:em,password:pw,options:{data:{name:nm,invited_by:'link'}}}); if(r2.error) throw r2.error; sess=r2.data&&r2.data.session;
          if(!sess){ lsSet('rf_pending_invite',token); m.textContent='Check your email and confirm it, then sign in. Your portal opens automatically.'; m.className='ld-m ok'; b.disabled=false; return; } }
        var a=await rpc('accept_invite',{p_token:token}); if(!/^ok:/.test(a)) throw new Error(a.replace(/^err:/,''));
        lsSet('rf_pending_invite',null); lsSet('rf_tour',a.slice(3)); clean(); location.reload();
      }catch(e){ m.textContent=errText(e); m.className='ld-m err'; b.disabled=false; } };
  }
  async function agencyLanding(code){
    var d=landing('<div class="ld-step" id="ld1"><div class="ld-badge">landlord</div><h3>Welcome to RentFlow</h3><p>An agency invited you to manage your properties with them. Create your own login. They approve you, and your data moves to them.</p><button type="button" class="sh-b pri" id="ld-go" style="width:100%">Set up my portal</button></div>'
      +'<div class="ld-step" id="ld2" hidden><h3>Let’s sign in your new portal</h3><p>Choose the details you will use to sign in.</p><input id="ld-name" placeholder="Your name"><input id="ld-email" type="email" placeholder="Email"><input id="ld-pw" type="password" placeholder="Password (6 or more characters)"><div class="ld-m" id="ld-m"></div><button type="button" class="sh-b pri" id="ld-mk" style="width:100%">Create my portal</button></div>');
    d.querySelector('#ld-go').onclick=function(){ d.querySelector('#ld1').hidden=true; d.querySelector('#ld2').hidden=false; };
    d.querySelector('#ld-mk').onclick=async function(){ var m=d.querySelector('#ld-m'), nm=d.querySelector('#ld-name').value.trim(), em=d.querySelector('#ld-email').value.trim(), pw=d.querySelector('#ld-pw').value;
      if(!nm||!/^\S+@\S+\.\S+$/.test(em)||pw.length<6){ m.textContent='Fill in your name, a valid email and a password of 6 or more characters.'; return; }
      var b=this; b.disabled=true; m.textContent='Setting up…'; m.className='ld-m';
      try{ var sb=await rfSupabase(), r=await sb.auth.signUp({email:em,password:pw,options:{data:{name:nm,account_type:'landlord'}}}); if(r.error) throw r.error;
        if(!(r.data&&r.data.session)){ lsSet('rf_pending_agency',code); m.textContent='Check your email and confirm it, then sign in.'; m.className='ld-m ok'; b.disabled=false; return; }
        var a=await rpc('request_agency',{p_agency:null,p_code:code}); lsSet('rf_agency_msg',/^ok:/.test(a)?'Request sent to '+a.slice(3)+'. Keep working while they approve.':a); clean(); location.reload();
      }catch(e){ m.textContent=errText(e); m.className='ld-m err'; b.disabled=false; } };
  }
  async function tenantLink(code){
    clean();
    try{ if(!window.rfTenantByCode) throw new Error('not ready'); lsSet('rf_tour_t',String(code).toUpperCase().replace(/[^A-Z0-9]/g,'')); await window.rfTenantByCode(code); }
    catch(e){ landing('<h3>This link is not working</h3><p>'+E((e&&e.message)||'Please ask your caretaker for a new link.')+'</p><button type="button" class="sh-b pri" onclick="document.getElementById(\'rf-land\').remove()">OK</button>'); }
  }
  async function pending(){ var t=lsGet('rf_pending_invite'); if(!t) return; try{ var a=await rpc('accept_invite',{p_token:t}); if(/^ok:/.test(a)){ lsSet('rf_pending_invite',null); lsSet('rf_tour',a.slice(3)); location.reload(); } }catch(e){} }
  async function pendingAgency(){ var c=lsGet('rf_pending_agency'); if(!c) return; try{ var a=await rpc('request_agency',{p_agency:null,p_code:c}); lsSet('rf_pending_agency',null); lsSet('rf_agency_msg',/^ok:/.test(a)?'Request sent to '+a.slice(3)+'.':a); }catch(e){} }
  function init(){
    var q=new URLSearchParams(location.search), inv=q.get('invite'), ag=q.get('agency'), t=q.get('t');
    if(inv) inviteLanding(inv); else if(ag) agencyLanding(ag); else if(t) setTimeout(function(){ tenantLink(t); },300);
    var msg=lsGet('rf_agency_msg'); if(msg){ lsSet('rf_agency_msg',null); setTimeout(function(){ toast(msg); },1500); }
    if(lsGet('rf_pending_invite')||lsGet('rf_pending_agency')){ rfSupabase().then(function(sb){ sb.auth.onAuthStateChange(function(ev){ if(ev==='SIGNED_IN'){ setTimeout(function(){ pending(); pendingAgency(); },300); } }); }).catch(function(){}); }
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',function(){ setTimeout(init,500); }); else setTimeout(init,500);

  /* ---------- chat ---------- */
  var oSmart=window.rfSmart;
  window.rfSmart=function(raw,q,name){
    try{ var r=role(), low=String(q).toLowerCase();
      var wantLink=/\b(link|qr|invite|invitation|send|share|give)\b/.test(low);
      if(wantLink&&/\bfinance\b/.test(low)&&/\b(link|qr|invite|invitation)\b/.test(low)&&(r==='agent'||r==='landlord'||r==='caretaker'))
        return {title:'Invite finance',text:'I will make a link and QR code for the finance officer. They open it, choose their own email and password, and the finance portal is theirs.',actions:[{label:'Make the link',fn:function(){ rfInv.invite('finance'); }}]};
      if(wantLink&&/\bcaretaker\b/.test(low)&&/\b(link|qr|invite|invitation)\b/.test(low)&&(r==='agent'||r==='landlord'))
        return {title:'Invite a caretaker',text:'I will make a link and QR code for your caretaker. He opens it, chooses his own email and password, and the caretaker portal is his.',actions:[{label:'Make the link',fn:function(){ rfInv.pickLandlord('caretaker'); }}]};
      if(wantLink&&/\blandlord\b/.test(low)&&/\b(link|qr|invite)\b/.test(low)&&r==='agent')
        return {title:'Invite a landlord',text:'I will make a link and QR code for a landlord to join your agency.',actions:[{label:'Make the link',fn:function(){ rfInv.agencyLink(); }}]};
      if(/\bqr\b/.test(low)&&(r==='caretaker'||r==='landlord')){ var m=String(raw).toLowerCase().split(/[^a-z0-9\-]+/); var hit=null; (DATA.landlords||[]).forEach(function(L){ if(session.landlordId&&L.id!==session.landlordId) return; (L.tenants||[]).forEach(function(t){ if(m.indexOf(String(t.unit).toLowerCase())>=0||m.indexOf(String(t.acct).toLowerCase())>=0) hit=t; }); });
        if(hit) return {title:'QR for '+hit.unit,text:'Here is the QR code and link for unit '+hit.unit+'.',actions:[{label:'Show QR',fn:function(){ unitShare(hit.acct); }}]}; }
      if(wantLink&&(r==='caretaker'||r==='landlord')&&window.ctuFindVacant){ var tk=String(raw).toLowerCase().split(/[^a-z0-9\-]+/).filter(Boolean), vh=window.ctuFindVacant(tk,/\b(new|next|empty|vacant|free)\b/.test(low)); 
        if(vh) return {title:'Link for unit '+vh.u,text:'Unit '+vh.u+' is vacant. Here is the QR code and link for the new tenant. You can also register them yourself from the same screen.',actions:[{label:'Show QR / link',fn:function(){ ctuVacant(vh.u,vh.pid); }}]}; }
    }catch(e){}
    return oSmart?oSmart.apply(this,arguments):null; };
})();
