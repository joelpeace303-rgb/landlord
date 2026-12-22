(function(){
  const esc=t=>String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const find=e=>e&&accounts.find(a=>a.email.toLowerCase()===String(e).toLowerCase());
  const llName=id=>{ const l=DATA.landlords.find(x=>x.id===id); return l?l.name:'no landlord yet'; };
  const ROLE={landlord:'Landlord',caretaker:'Caretaker',finance:'Finance'};
  /* the sign-in page no longer asks anything about linking; people who register on their own just wait for the agent */
  window.rfLinkRender=function(){};
  window.rfLinkCollect=function(){ return pickedRole&&pickedRole!=='agent'?{pending:true}:{}; };
  window.rfLinkApply=function(){};
  const pending=()=>accounts.filter(a=>a.pending&&a.role!=='agent');
  window.rfLuCount=()=>pending().length;
  const llSel=a=>'<select class="rm-sel" data-lu="'+esc(a.email)+'">'+DATA.landlords.map(l=>'<option value="'+esc(l.id)+'"'+(a.landlordId===l.id?' selected':'')+'>'+esc(l.name)+'</option>').join('')+'</select>';
  const av=n=>esc(String(n||'?').trim().split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase());
  const row=(a,right,sub)=>'<div class="rm-row lu-row"><span class="tm-av">'+av(a.name)+'</span><div class="rm-i"><b>'+esc(a.name)+'</b><small>'+esc(ROLE[a.role]||a.role)+' · '+esc(a.email)+(sub?' · '+sub:'')+'</small></div>'+right+'</div>';
  window.rfLuHTML=function(){
    const P=pending(), done=accounts.filter(a=>!a.pending&&(a.role==='landlord'||a.role==='caretaker'));
    let h='<p class="pf-note" style="margin-top:0">People register on their own. Connect them here so everyone sees the right properties.</p>';
    h+='<div class="sg-t">Waiting for you'+(P.length?' ('+P.length+')':'')+'</div><div class="sg">'+(P.length?P.map(a=>
      row(a,(a.role==='finance'?'':llSel(a))+'<button class="rm-btn" type="button" data-e="'+esc(a.email)+'" onclick="rfLuLink(this.dataset.e)">'+(a.role==='finance'?'Approve':'Link')+'</button><button class="rm-btn danger" type="button" data-e="'+esc(a.email)+'" onclick="removeAccess(this.dataset.e);renderSettings(\'linkup\')">Decline</button>')).join('')
      :'<div class="empty-note">Nobody is waiting. When a landlord, caretaker or finance user registers, they appear here.</div>')+'</div>';
    h+='<div class="sg-t">Already linked</div><div class="sg">'+(done.length?done.map(a=>row(a,llSel(a),'works with '+esc(llName(a.landlordId)))).join(''):'<div class="empty-note">No linked landlords or caretakers yet.</div>')+'</div>';
    h+='<p class="pf-note">Changing the landlord on a row saves straight away.</p>';
    setTimeout(()=>document.querySelectorAll('#main select[data-lu]').forEach(sel=>{ if(sel.closest('.sg').previousElementSibling&&/Already/.test(sel.closest('.sg').previousElementSibling.textContent)) sel.onchange=()=>{ rfLuSave(sel.dataset.lu,sel.value); }; }),0);
    return h;
  };
  window.rfLuSave=function(email,id){ const a=find(email); if(!a) return; a.landlordId=id; saveAccounts(); if(typeof sToast==='function') sToast('Linked to '+llName(id)); };
  window.rfLuLink=function(email){
    const a=find(email); if(!a) return; const sel=document.querySelector('select[data-lu="'+email.replace(/"/g,'\\"')+'"]');
    if(sel&&sel.value) a.landlordId=sel.value;
    a.pending=false; a.agentEmail=session&&session.email||a.agentEmail;
    const me=find(session&&session.email);
    if(me){ me.landlordIds=Array.isArray(me.landlordIds)?me.landlordIds:[]; if(a.landlordId&&!me.landlordIds.includes(a.landlordId)&&a.role!=='finance') me.landlordIds.push(a.landlordId);
      if(a.role==='caretaker'){ me.caretakerEmails=Array.isArray(me.caretakerEmails)?me.caretakerEmails:[]; if(!me.caretakerEmails.includes(a.email)) me.caretakerEmails.push(a.email); } }
    if(a.role==='caretaker') accounts.filter(x=>x.role==='landlord'&&x.landlordId===a.landlordId&&!x.caretakerEmail).forEach(x=>{ x.caretakerEmail=a.email; });
    saveAccounts(); if(typeof sToast==='function') sToast(a.name+' is linked'); renderSettings('linkup');
  };
  /* Team & access: who is linked to whom */
  const nm=e=>{ const a=find(e); return a?a.name:e; };
  const ob=window.rfTeamBlock;
  if(typeof ob==='function') window.rfTeamBlock=function(){
    const out=ob.apply(this,arguments), rows=[];
    accounts.filter(a=>a.role==='landlord'||a.role==='caretaker').forEach(a=>rows.push([a,ROLE[a.role],[a.pending?'Waiting to be linked':'Works with '+llName(a.landlordId),a.agentEmail?'Agent: '+nm(a.agentEmail):'No agent linked']]));
    if(!rows.length) return out;
    return out+'<div class="sg-t">Who is linked to whom</div><div class="sg lk-conn">'+rows.map(([a,role,l])=>'<div class="rm-row"><div class="rm-i"><b>'+esc(a.name)+' <span style="font-weight:500;color:var(--ink-faint)">· '+role+'</span></b><small>'+l.map(esc).join(' · ')+'</small></div></div>').join('')+'</div>';
  };
})();
