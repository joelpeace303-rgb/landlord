/* ---------- Settings (agent) ---------- */
const SET_DEF={agency:{name:'',phone:'',email:'',footer:'Thank you for your payment.',logo:''},commission:{agent:10,caretaker:3},late:{on:false,grace:5,type:'percent',amount:5,off:{}},remind:{on:true,before:3,repeat:3,channel:'whatsapp',tplDue:'',tplOver:'',log:{}}};
let SET=JSON.parse(JSON.stringify(SET_DEF));
try{ const t=JSON.parse(localStorage.getItem('rf_settings')); if(t){ for(const k in SET_DEF) Object.assign(SET[k],t[k]||{}); } }catch(e){}
window.__RF_DEMO=JSON.stringify(DATA.landlords);
//#if app
try{ const d=JSON.parse(localStorage.getItem('rf_data')); if(Array.isArray(d)&&d.length){ DATA.landlords=d; let _ar2=false; try{ _ar2=localStorage.getItem('rf_ar2')==='1'; }catch(e){} DATA.landlords.forEach(l=>{ if(typeof l.commissionRate!=='number'||isNaN(l.commissionRate)||(!_ar2&&!(l.commissionRate>0))) l.commissionRate=(typeof SET!=='undefined'&&SET.commission&&SET.commission.agent!=null?SET.commission.agent:10)/100; }); try{ localStorage.setItem('rf_ar2','1'); }catch(e){} } }catch(e){}
//#else
try{ const d=JSON.parse(localStorage.getItem('rf_data')); if(Array.isArray(d)&&d.length){ DATA.landlords=d; DATA.landlords.forEach(l=>{ l.commissionRate=(JSON.parse(localStorage.getItem('rf_host_rates')||'{}')[l.id])||0; }); } }catch(e){}
//#endif
addEventListener('pagehide',()=>{ try{ if(localStorage.getItem('rf_data')) localStorage.setItem('rf_data',JSON.stringify(DATA.landlords)); }catch(e){} });
function setSave(){ try{ localStorage.setItem('rf_settings',JSON.stringify(SET)); }catch(e){} }
function sToast(t){ let e=document.getElementById('sToast'); if(!e){ e=document.createElement('div'); e.id='sToast'; document.body.appendChild(e); } e.textContent=t; e.classList.add('on'); clearTimeout(e._t); e._t=setTimeout(()=>e.classList.remove('on'),1400); }
function SE(t){ return String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function sSet(path,el){ const p=path.split('.'); let o=SET; for(let i=0;i<p.length-1;i++) o=o[p[i]];
  o[p[p.length-1]]= el.type==='checkbox'?el.checked : el.type==='number'?Math.max(0,parseFloat(el.value)||0) : el.value; setSave(); sToast('Saved'); }
function sPaybill(id,el){
  const l=DATA.landlords.find(x=>x.id===id); if(!l) return; const v=el.value.replace(/\D/g,'');
  if(v&&(v.length<5||v.length>7)){ alert('A Paybill number has 5 to 7 digits.'); el.value=l.paybill||''; return; }
  if(l.payMode!=='own'){
    /* agency Paybill: one number for everyone, the account number tells landlords and tenants apart */
    try{ SET.agency.paybill=v; setSave(); }catch(e){}
    DATA.landlords.forEach(x=>{ if(x.payMode!=='own') x.paybill=v; });
    rfSaveData(); sToast(v?'Agency Paybill saved for all landlords':'Paybill cleared'); try{ renderSettings('system'); }catch(e){}
    return;
  }
  const dup=v&&DATA.landlords.find(x=>x.id!==id&&x.paybill===v);
  if(dup&&!confirm(dup.name+' already uses this Paybill. Use it for '+l.name+' too?')){ el.value=l.paybill||''; return; }
  l.paybill=v; el.value=v; rfSaveData(); sToast(v?'Paybill saved':'Paybill cleared');
}
function sAcct(lid,old,el){
  const l=DATA.landlords.find(x=>x.id===lid); if(!l) return; const t=l.tenants.find(x=>x.acct===old); if(!t) return;
  const v=el.value.trim().toUpperCase().replace(/\s+/g,''); if(!v){ el.value=old; return; }
  const _k=a=>String(a).toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/O/g,'0').replace(/I/g,'1'); let _clash=null; DATA.landlords.forEach(x=>x.tenants.forEach(y=>{ if(y!==t&&_k(y.acct)===_k(v)) _clash=y; }));
  if(_clash){ alert('Account number '+v+' is too close to '+_clash.acct+' (unit '+_clash.unit+', '+_clash.name+'). Tenants type these by hand, so numbers that differ only by a dash, a space or O versus 0 would get mixed up. Pick one that is clearly different.'); el.value=old; return; }
  t.acct=v; el.value=v; el.setAttribute('onchange',"sAcct('"+lid+"','"+v+"',this)"); rfSaveData(); sToast('Account number saved');
}
function sRate(id,f,el){ const l=DATA.landlords.find(x=>x.id===id); if(!l) return; el.value=Math.min(100,Math.max(0,parseFloat(el.value)||0)); l[f]=el.value/100; if(f==='commissionRate') l.commissionManual=true; sToast('Saved'); }
//#if app
function sApplyAll(){ DATA.landlords.forEach(l=>{ l.commissionRate=SET.commission.agent/100; l.caretakerRate=SET.commission.caretaker/100; }); sToast('Applied to all landlords'); renderSettings('commission'); }
//#else
function sApplyAll(){ DATA.landlords.forEach(l=>{ l.commissionRate=(JSON.parse(localStorage.getItem('rf_host_rates')||'{}')[l.id])||0; l.caretakerRate=SET.commission.caretaker/100; }); sToast('Applied to all landlords'); renderSettings('commission'); }
//#endif
function sLateL(id,el){ SET.late.off[id]=!el.checked; setSave(); sToast('Saved'); }
function sLateType(t){ SET.late.type=t; setSave(); renderSettings('late'); }
function sTheme(t){ if(t==='auto'){ try{localStorage.removeItem('rf-theme');}catch(e){} applyTheme(getSystemTheme(),false); } else applyTheme(t);
  document.querySelectorAll('#segTheme button').forEach(b=>b.classList.toggle('on',b.dataset.t===t)); }
function sDownload(name,type,text){ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([text],{type})); a.download=name; document.body.appendChild(a); a.click(); a.remove(); }
function sExport(){ sDownload('rentflow-backup-'+new Date().toISOString().slice(0,10)+'.json','application/json',JSON.stringify({v:1,data:DATA.landlords,accounts,settings:SET},null,1)); sToast('Backup downloaded'); }
function sCsv(){ const q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"'; const rows=[['Landlord','Unit','Tenant','Account','Rent','Paid','Status']];
  DATA.landlords.forEach(l=>l.tenants.forEach(t=>rows.push([l.name,t.unit,t.name,t.acct,t.rent,t.paid,t.status])));
  sDownload('rentflow-tenants-'+new Date().toISOString().slice(0,10)+'.csv','text/csv',rows.map(r=>r.map(q).join(',')).join('\n')); sToast('CSV downloaded'); }
function sImport(inp){ const f=inp.files&&inp.files[0]; if(!f) return; const rd=new FileReader();
  rd.onload=()=>{ try{ const j=JSON.parse(rd.result); if(!Array.isArray(j.data)) throw 0;
    if(!confirm('Replace current data with this backup?')) return;
//#if app
    DATA.landlords=j.data; DATA.landlords.forEach(l=>{ if(typeof l.commissionRate!=='number'||isNaN(l.commissionRate)) l.commissionRate=(typeof SET!=='undefined'&&SET.commission&&SET.commission.agent!=null?SET.commission.agent:10)/100; }); localStorage.setItem('rf_data',JSON.stringify(j.data));
//#else
    DATA.landlords=j.data; DATA.landlords.forEach(l=>{ l.commissionRate=(JSON.parse(localStorage.getItem('rf_host_rates')||'{}')[l.id])||0; }); localStorage.setItem('rf_data',JSON.stringify(j.data));
//#endif
    if(Array.isArray(j.accounts)){ accounts=j.accounts; saveAccounts(); }
    if(j.settings){ for(const k in SET_DEF) Object.assign(SET[k],j.settings[k]||{}); setSave(); }
    sToast('Backup restored'); renderSettings('data'); }catch(e){ alert('That file is not a RentFlow backup.'); } };
  rd.readAsText(f); inp.value=''; }
function sReset(){ if(!confirm('Reset all settings and demo data on this device?')) return; try{ localStorage.removeItem('rf_settings'); localStorage.removeItem('rf_data'); }catch(e){} location.reload(); }

