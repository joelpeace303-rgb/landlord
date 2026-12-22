(function(){
  const esc=t=>String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const me=()=>session&&accounts.find(a=>a.role==='landlord'&&a.email.toLowerCase()===String(session.email||'').toLowerCase());
  function shell(inner){
    let o=document.getElementById('rfKeep');
    if(!o){ o=document.createElement('div'); o.id='rfKeep'; o.style.cssText='position:fixed;inset:0;z-index:120;background:rgba(0,0,0,.6);backdrop-filter:blur(5px);display:flex;align-items:center;justify-content:center;padding:20px;animation:rfaIn .2s ease'; document.body.appendChild(o); }
    o.innerHTML='<div class="rfa-card" role="dialog" aria-modal="true" aria-label="Your sign-in details">'+inner+'</div>'; return o;
  }
  function ask(){
    const a=me(); if(!a||!a.autoCreds) return;
    const o=shell('<div class="rfa-head"><div><h3>Welcome, '+esc(a.name.split(' ')[0])+'</h3><p>Your agent made these sign-in details for you. Do you want to keep them, or choose your own?</p></div></div>'
      +'<div class="rfa-body"><div class="rk-box"><small>Email</small><b>'+esc(a.email)+'</b></div><div class="rk-box"><small>Password</small><b>'+esc('•'.repeat(Math.min(12,a.password.length)))+'</b></div>'
      +'<div class="rk-pick"><button class="rk-btn main" type="button" id="rkKeep">Keep these details</button><button class="rk-btn" type="button" id="rkChange">Change them</button></div></div>');
    o.querySelector('#rkKeep').onclick=()=>{ a.autoCreds=false; a.credsKept=true; saveAccounts(); o.remove(); if(typeof sToast==='function') sToast('Details kept'); };
    o.querySelector('#rkChange').onclick=()=>change(o,a);
  }
  function change(o,a){
    shell('<div class="rfa-head"><div><h3>Choose your details</h3><p>Pick the email and password you want to sign in with from now on.</p></div></div>'
      +'<div class="rfa-body"><div class="field"><label>Email</label><input type="text" id="rkEmail" value="'+esc(a.email)+'" autocomplete="off" autocapitalize="off"></div>'
      +'<div class="field"><label>New password</label><input type="password" id="rkP1" placeholder="At least 8 characters, with a letter and a number" autocomplete="new-password"></div>'
      +'<div class="field"><label>Repeat password</label><input type="password" id="rkP2" placeholder="Type it again" autocomplete="new-password"></div>'
      +'<label style="display:flex;gap:8px;align-items:center;font-size:14px;color:var(--ink-soft);margin:2px 0"><input type="checkbox" id="rkShow"> Show password</label><div class="rk-err" id="rkErr"></div></div>'
      +'<div class="rfa-foot" style="display:flex;gap:10px;justify-content:flex-end;padding:8px 24px 22px"><button class="rk-btn" type="button" id="rkBack" style="padding:0 18px;height:44px">Back</button><button class="rk-btn main" type="button" id="rkSave" style="padding:0 22px;height:44px">Save</button></div>');
    const g=id=>document.getElementById(id), err=t=>{ g('rkErr').textContent=t; };
    g('rkShow').onchange=()=>{ g('rkP1').type=g('rkP2').type=g('rkShow').checked?'text':'password'; };
    g('rkBack').onclick=()=>ask();
    g('rkSave').onclick=()=>{
      const email=g('rkEmail').value.trim(), p1=g('rkP1').value, p2=g('rkP2').value;
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return err('Enter a valid email, like name@example.com.');
      if(accounts.some(x=>x!==a&&x.email.toLowerCase()===email.toLowerCase())) return err('That email is already used by someone else.');
      if(p1.length<8||!/[A-Za-z]/.test(p1)||!/\d/.test(p1)) return err('Use at least 8 characters, with a letter and a number.');
      if(p1!==p2) return err('The two passwords do not match.');
      const old=a.email; a.email=email; a.password=p1; a.autoCreds=false; a.credsChanged=Date.now();
      accounts.forEach(x=>{ if(x.agentEmail&&x.agentEmail.toLowerCase()===old.toLowerCase()) x.agentEmail=x.agentEmail; });
      saveAccounts();
      if(session){ session.email=email; try{ localStorage.setItem('rf_session',JSON.stringify(session)); }catch(e){} }
      const k=document.getElementById('rfKeep'); if(k) k.remove(); if(typeof sToast==='function') sToast('Your details are updated');
    };
    setTimeout(()=>{ const f=g('rkEmail'); if(f) f.focus(); },60);
  }
  window.rfKeepAsk=ask;
  const oe=window.enterApp;
  if(typeof oe==='function') window.enterApp=function(){ const r=oe.apply(this,arguments); setTimeout(ask,700); return r; };
})();
