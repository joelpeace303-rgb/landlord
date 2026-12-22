(function(){
  const esc=t=>String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const rnd=n=>{ const a=new Uint32Array(1); (window.crypto||window.msCrypto).getRandomValues(a); return a[0]%n; };
  /* a strong password: 14 characters with upper, lower, digit and symbol, and no look-alike letters */
  window.rfGenPass=function(){
    const U='ABCDEFGHJKLMNPQRSTUVWXYZ',L='abcdefghijkmnpqrstuvwxyz',D='23456789',S='@#$%&*?!',all=U+L+D+S;
    const pick=x=>x[rnd(x.length)]; const out=[pick(U),pick(U),pick(L),pick(L),pick(D),pick(D),pick(S)];
    while(out.length<14) out.push(pick(all));
    for(let i=out.length-1;i>0;i--){ const j=rnd(i+1); [out[i],out[j]]=[out[j],out[i]]; }
    return out.join('');
  };
  window.rfGenEmail=function(name){
    const w=String(name||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z\s]/g,' ').trim().split(/\s+/).filter(Boolean);
    const base=(w.length?w.slice(0,2).join('.'):'landlord');
    for(let i=0;i<30;i++){ const e=base+'.'+(1000+rnd(9000))+'@gmail.com'; if(!accounts.some(a=>a.email.toLowerCase()===e)) return e; }
    return base+'.'+Date.now()+'@gmail.com';
  };
  /* the email fills itself in from the name, until the agent types their own */
  document.addEventListener('input',e=>{
    const t=e.target; if(!t||!t.id) return;
    if(t.id==='rfaEmail') t.dataset.manual='1';
    if(t.id==='rfaName'){ const em=document.getElementById('rfaEmail'); if(em&&em.dataset.manual!=='1') em.value=t.value.trim()?rfGenEmail(t.value):''; }
  });
//#if app
  const link=()=>location.origin&&location.origin!=='null'?location.origin+location.pathname:location.href.split('#')[0];
//#else
  const link=()=>parent.location.href.split('#')[0].split('?')[0];
//#endif
  const text=(name,email,pass)=>'Hello '+name.split(' ')[0]+', your RentFlow login is ready.\nEmail: '+email+'\nPassword: '+pass+'\nSign in at: '+link()+'\nYou will only see your own properties.';
  window.rfCredCopy=function(email,pass,btn){
    const t='Email: '+email+'\nPassword: '+pass;
    const done=()=>{ if(btn){ const o=btn.textContent; btn.textContent='Copied'; setTimeout(()=>btn.textContent=o,1400); } };
    if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done,done); else done();
  };
  window.rfCredDialog=function(name,email,pass,phone){
    const d=String(phone||'').replace(/\D/g,''), ph=d?(d.startsWith('0')?'254'+d.slice(1):d):'';
    const wa='https://wa.me/'+ph+'?text='+encodeURIComponent(text(name,email,pass));
    rfModal('Login ready for '+name,'Give the landlord these details. They sign in with them and only see their own properties.',
      '<div class="rf-cred"><div class="rf-cred-box"><div><small>Email</small><b>'+esc(email)+'</b></div></div><div class="rf-cred-box"><div><small>Password</small><b>'+esc(pass)+'</b></div></div>'
      +'<div class="rf-cred-acts"><button class="rm-btn" type="button" onclick="rfCredCopy(\''+esc(email)+'\',\''+esc(pass).replace(/\\/g,'\\\\')+'\',this)">Copy login</button><a class="rm-btn ghost" style="display:inline-flex;align-items:center;text-decoration:none" target="_blank" rel="noopener" href="'+esc(wa)+'">Send on WhatsApp</a></div></div>'
      +'<p class="rfa-hint">This email is only a sign-in name made for the app. It is not a real mailbox, and nothing is sent to it.</p>','Done',()=>'');
    const c=document.querySelector('#rfAdd .rfa-cancel'); if(c) c.style.display='none';
  };
  /* agent: a Share login button on each landlord page */
  const orig=window.renderLandlordDrilldown;
  if(typeof orig==='function') window.renderLandlordDrilldown=function(id){
    const r=orig.apply(this,arguments);
    try{
      if(session&&session.role==='agent'){
        const tl=document.querySelector('#main .topline'); if(tl&&!tl.querySelector('.rf-share-login')){
          const acc=accounts.find(a=>a.role==='landlord'&&a.landlordId===id), l=DATA.landlords.find(x=>x.id===id);
          const b=document.createElement('button'); b.type='button'; b.className='rm-btn ghost rf-share-login'; b.textContent=acc?'Share login':'Create login';
          b.onclick=()=>acc?rfCredDialog(l.name,acc.email,acc.password,l.phone):rfTeamCreate(id);
          tl.appendChild(b);
        }
      }
    }catch(e){}
    return r;
  };
})();
