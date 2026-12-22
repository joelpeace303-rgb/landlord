(function(){
  const esc=t=>String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const KEY='rf_nologin';
  const skipped=()=>{ try{ return JSON.parse(localStorage.getItem(KEY))||[]; }catch(e){ return []; } };
  const skip=id=>{ const a=skipped(); if(!a.includes(id)){ a.push(id); try{ localStorage.setItem(KEY,JSON.stringify(a)); }catch(e){} } };
  /* every landlord gets a login the moment the agent has them: no "Create login" press needed */
  let busy=false;
  window.rfEnsureLogins=function(){
    if(busy||!session||session.role!=='agent'||typeof rfGenPass!=='function') return 0;
    busy=true; let n=0;
    try{
      const no=skipped();
      DATA.landlords.forEach(l=>{
        if(no.includes(l.id)) return;
        if(accounts.some(a=>a.role==='landlord'&&a.landlordId===l.id)) return;
        accounts.push({role:'landlord',name:l.name,email:rfGenEmail(l.name),password:rfGenPass(),landlordId:l.id,agentEmail:session.email||'',autoCreds:true,auto:true});
        n++;
      });
      if(n) saveAccounts();
    }catch(e){}
    busy=false; return n;
  };
  const oe=window.enterApp;
  if(typeof oe==='function') window.enterApp=function(){ const r=oe.apply(this,arguments); try{ rfEnsureLogins(); }catch(e){} return r; };
  const os=window.rfSaveData;
  if(typeof os==='function') window.rfSaveData=function(){ const r=os.apply(this,arguments); try{ rfEnsureLogins(); }catch(e){} return r; };
  /* if the agent removes a landlord's login on purpose, do not make it again */
  const ra=window.removeAccess;
  if(typeof ra==='function') window.removeAccess=function(email){
    const a=accounts.find(x=>x.email.toLowerCase()===String(email).toLowerCase()), lid=a&&a.role==='landlord'?a.landlordId:null, had=accounts.length;
    const r=ra.apply(this,arguments);
    if(lid&&accounts.length<had) skip(lid);
    return r;
  };
  /* Team & access: one place to hand out every landlord's login */
  const ob=window.rfTeamBlock;
  if(typeof ob==='function') window.rfTeamBlock=function(){
    const out=ob.apply(this,arguments);
    const L=accounts.filter(a=>a.role==='landlord'); if(!L.length) return out;
    return out+'<div class="sg-t">Give landlords their logins</div><div class="sg">'+L.map(a=>'<div class="rm-row"><div class="rm-i"><b>'+esc(a.name)+'</b><small>'+esc(a.email)+(a.autoCreds?' · not opened yet':' · set by landlord')+'</small></div><button class="rm-btn" type="button" data-e="'+esc(a.email)+'" onclick="rfShareLogin(this.dataset.e)">Share</button></div>').join('')+'</div>';
  };
  window.rfShareLogin=function(email){
    const a=accounts.find(x=>x.email.toLowerCase()===String(email).toLowerCase()); if(!a) return;
    const l=DATA.landlords.find(x=>x.id===a.landlordId)||{};
    rfCredDialog(a.name,a.email,a.password,l.phone);
  };
  /* landlord pages: show Share login (it always exists now) */
  if(session&&session.role==='agent') try{ rfEnsureLogins(); }catch(e){}
})();
