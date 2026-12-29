(function(){
  var AL='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  function gen(){ var a=new Uint32Array(8); crypto.getRandomValues(a); var s=''; for(var i=0;i<8;i++) s+=AL[a[i]%AL.length]; return s; }
  function show(c){ return c?c.slice(0,4)+'-'+c.slice(4):''; }
  function norm(c){ return String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,''); }
  function staff(){ return typeof session!=='undefined'&&session&&(session.role==='agent'||session.role==='finance'||session.role==='landlord'||session.role==='caretaker'); }
  /* every tenant gets their own code (one code = one unit) */
  function ensure(){
    try{ if(!staff()||typeof DATA==='undefined'||!DATA.landlords||!DATA.landlords.length) return;
      var used={}, miss=[]; DATA.landlords.forEach(function(L){ (L.tenants||[]).forEach(function(t){ if(t.code&&!used[t.code]) used[t.code]=1; else miss.push(t); }); });
      if(!miss.length) return;
      miss.forEach(function(t){ var c; do{ c=gen(); }while(used[c]); used[c]=1; t.code=c; });
      try{ rfSaveData(); }catch(e){}
    }catch(e){}
  }
  setInterval(function(){ if(!document.hidden) ensure(); },3000);

  /* agent / landlord: show the code in the Tenant portal sheet */
  var oTP=window.rfTenantPortal;
  if(typeof oTP==='function') window.rfTenantPortal=function(){
    var r=oTP.apply(this,arguments);
    setTimeout(function(){
      var sel=document.getElementById('tpT'), selL=document.getElementById('tpL'); if(!sel||!selL||document.getElementById('tcRow')) return;
      ensure();
      sel.insertAdjacentHTML('afterend','<div class="tp-lab">Tenant code (for the portal, no email needed)</div><div id="tcRow"></div>');
      function cur(){ var L=DATA.landlords.find(function(l){ return l.id===selL.value; }); return {L:L,t:L&&(L.tenants||[])[+sel.value]}; }
      function paint(){ var c=cur(), row=document.getElementById('tcRow'); if(!row) return; if(!c.t){ row.innerHTML=''; return; } ensure();
        row.innerHTML='<div class="tc-line"><b>'+show(c.t.code)+'</b><button type="button" id="tcCp">Copy</button><button type="button" id="tcWa">WhatsApp</button><button type="button" id="tcQr">QR</button><button type="button" id="tcNew">New code</button></div>';
        var txt=(window.rfUnitMsg?rfUnitMsg(c.t):'Hello '+String(c.t.name||'').split(' ')[0]+', your rent portal code is '+show(c.t.code)+'.\nOpen '+location.origin+location.pathname+', choose Tenant and type the code. It works only for your unit ('+(c.t.unit||'')+'). Do not share it.');
        document.getElementById('tcQr').onclick=function(){ if(window.rfInv) rfInv.unit(c.t.acct); };
        document.getElementById('tcCp').onclick=function(){ try{ navigator.clipboard.writeText(txt); this.textContent='Copied'; }catch(e){} };
        document.getElementById('tcWa').onclick=function(){ window.open('https://wa.me/?text='+encodeURIComponent(txt),'_blank'); };
        document.getElementById('tcNew').onclick=function(){ var used={}; DATA.landlords.forEach(function(L){ (L.tenants||[]).forEach(function(t){ used[t.code]=1; }); }); var n; do{ n=gen(); }while(used[n]); c.t.code=n; try{ rfSaveData(); }catch(e){} paint(); };
      }
      sel.addEventListener('change',paint); selL.addEventListener('change',function(){ setTimeout(paint,0); }); paint();
    },0);
    return r;
  };

  /* tenant: enter the code */
  var busy=false;
  async function open(code){
//#if app
    var sb=await rfSupabase(); var r=await sb.functions.invoke('tenant-access',{body:{code:code}});
    if(r.error){ var m='Could not reach the server. Try again.'; try{ var j=await r.error.context.json(); if(j&&j.error) m=j.error; }catch(e){} throw new Error(m); }
//#else
    var sb=await rfSupabase(); var r=await sb.rpc('tenant_access',{p_code:code});
    if(r.error){ throw new Error('Could not reach the server. Try again.'); }
//#endif
    if(r.data&&r.data.error) throw new Error(r.data.error);
    return r.data;
  }
  function enter(code,data){
    session={role:'tenant',name:(data.tenant||{}).name||'',email:'',phone:'',agencyName:(data.agency||{}).name||'',landlordId:null,cloud:false,tcode:code};
    try{ window.rfPortalSet(data); }catch(e){}
    try{ localStorage.setItem('rf_session',JSON.stringify(session)); }catch(e){}
    try{ showAuthError(''); }catch(e){} enterApp();
  }
  window.rfTenantByCode=async function(c){ c=norm(c); if(c.length!==8) throw new Error('This link is not complete. Ask for a new one.'); var d=await open(c); enter(c,d); };
//#if app
  window.RF_TEST_OPEN=!!window.RF_DEMO;   /* demo mode only: Tenant opens without the code */
//#else
  window.RF_TEST_OPEN=false;   /* testing: Tenant opens at once (set false to ask for the tenant code) */
//#endif
  window.rfTenantCode=function(){
    if(window.RF_TEST_OPEN!==false&&window.rfTenantDemo){ window.rfTenantDemo(''); return; }
    if(document.getElementById('tc-sheet')) return;
    var d=document.createElement('div'); d.id='tc-sheet';
    d.innerHTML='<div class="tc-card"><h3>Enter your tenant code</h3><p>Your agent or landlord gave you a code. It opens only your own unit.</p><input id="tc-in" maxlength="9" placeholder="XXXX-XXXX" autocomplete="off" autocapitalize="characters"><div id="tc-msg"></div><div class="tc-row"><button type="button" id="tc-x">Cancel</button><button type="button" class="pri" id="tc-go">Open my portal</button></div><button type="button" id="tc-demo">Just looking? Open the demo</button></div>';
    document.body.appendChild(d); var inp=document.getElementById('tc-in'), msg=document.getElementById('tc-msg'); setTimeout(function(){ inp.focus(); },80);
    inp.oninput=function(){ var v=norm(inp.value).slice(0,8); inp.value=v.length>4?v.slice(0,4)+'-'+v.slice(4):v; msg.textContent=''; };
    var close=function(){ d.remove(); };
    document.getElementById('tc-x').onclick=close; if(!window.RF_DEMO) document.getElementById('tc-demo').style.display='none';
    document.getElementById('tc-demo').onclick=function(){ close(); try{ rfTenantDemo(''); }catch(e){} };
    async function go(){ var c=norm(inp.value); if(c.length!==8){ msg.textContent='The code has 8 characters.'; return; } var b=document.getElementById('tc-go'); b.disabled=true; b.textContent='Checking…';
      try{ var data=await open(c); close(); enter(c,data); }catch(e){ msg.textContent=e.message; b.disabled=false; b.textContent='Open my portal'; } }
    document.getElementById('tc-go').onclick=go; inp.onkeydown=function(e){ if(e.key==='Enter') go(); };
  };
  /* keep the tenant's numbers fresh while their portal is open */
  setInterval(async function(){ try{ if(document.hidden||typeof session==='undefined'||!session||!session.tcode||busy) return; busy=true; var data=await open(session.tcode); window.rfPortalSet(data); }catch(e){} busy=false; },25000);
})();
