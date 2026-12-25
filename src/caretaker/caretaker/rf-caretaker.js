/* Caretaker portal: record expenses with optional photo evidence */
(function(){
  const E=x=>String(x==null?'':x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const CATS=['Water','Repairs','Electricity','Garbage collection','Security','Cleaning','Other'];
  const policy=()=>SET.agency.evidence||'optional';
  const myLl=()=>DATA.landlords.find(x=>x.id===session.landlordId)||DATA.landlords[0];
  const when=iso=>{ if(!iso) return ''; const d=new Date(iso); return isNaN(d)?'':d.toLocaleDateString('en-GB',{day:'numeric',month:'short'})+' · '+d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}); };
  const persist=()=>{ try{ localStorage.setItem('rf_data',JSON.stringify(DATA.landlords)); return true; }catch(e){ return false; } };
  let photo=null, cat='';
  function resize(file,cb){ const rd=new FileReader(); rd.onload=()=>{ const im=new Image(); im.onload=()=>{ const r=Math.min(1,900/Math.max(im.width,im.height)), c=document.createElement('canvas'); c.width=Math.round(im.width*r); c.height=Math.round(im.height*r); c.getContext('2d').drawImage(im,0,0,c.width,c.height); cb(c.toDataURL('image/jpeg',.72)); }; im.onerror=()=>cb(null); im.src=rd.result; }; rd.readAsDataURL(file); }

  window.renderCaretaker=function(){
    try{ setActiveNav(typeof event!=='undefined'&&event?event.currentTarget:null); }catch(e){}
    const l=myLl(), pol=policy(); photo=null; cat='';
    if(!l){ document.getElementById('main').innerHTML='<div class="page-fade"><div class="panel empty-note">No property is linked to your account yet. Ask your agent to link you to a landlord, then reload.</div></div>'; return; }
    if(!l.plots) l.plots=[]; if(!l.expenses) l.expenses=[];
    const total=(l.expenses||[]).reduce((a,e)=>a+e.amount,0), main=document.getElementById('main');
    const mine=(l.expenses||[]).filter(e=>e.by==='caretaker').slice().reverse();
    main.innerHTML=`<div class="page-fade">
      <div class="topline"><div><h1>Expenses</h1><div class="ov-sub">${E(l.name)} · ${l.plots.map(p=>E(p.name)).join(', ')}</div></div></div>
      <div class="panel exp-hero"><div class="net-hero-label">Recorded this month</div><div class="net-hero-value count-up" data-target="${total}">${money(0)}</div><div class="net-hero-sub">${(l.expenses||[]).length} item${(l.expenses||[]).length===1?'':'s'} for ${E(l.name)}</div></div>
      <div class="panel ct-form"><div class="panel-head">Add an expense</div><div class="ct-body">
        <div class="ct-lab">What was it for?</div>
        <div class="ct-chips">${CATS.map(c=>`<button type="button" class="ct-chip" data-c="${c}" onclick="ctCat(this)">${c}</button>`).join('')}</div>
        <input id="ctOther" class="ct-in" placeholder="Describe the expense" style="display:none">
        <div class="ct-lab">Amount (KSh)</div><input id="ctAmt" class="ct-in" type="number" inputmode="numeric" min="0" placeholder="e.g. 1500">
        <div class="ct-lab">Note <span>(optional)</span></div><input id="ctNote" class="ct-in" maxlength="140" placeholder="e.g. Fixed leaking tap in unit B3">
        ${pol==='off'?'':`<div class="ct-lab">Photo evidence <span>${pol==='required'?'(required)':'(optional)'}</span></div>
        <input id="ctFile" type="file" accept="image/*" capture="environment" hidden onchange="ctPhoto(this)">
        <div id="ctPrev" class="ct-prev"><button type="button" class="ct-add" onclick="document.getElementById('ctFile').click()"><svg viewBox="0 0 24 24"><path d="M4 8h3l1.500-2h7L17 8h3v11H4z"/><circle cx="12" cy="13.500" r="3.500"/></svg><span>Take or choose a photo</span></button></div>`}
        <div id="ctErr" class="ct-err"></div>
        <button type="button" class="primary-btn" onclick="ctSave()">Save expense</button>
      </div></div>
      <div class="panel"><div class="panel-head">Your recent entries</div>
        ${mine.length?mine.slice(0,30).map(e=>`<div class="ct-row"><div class="ct-th${e.photo?' has':''}" ${e.photo?`onclick="ctView('${l.id}','${e.id}')"`:''}>${e.photo?`<img src="${e.photo}" alt="Evidence">`:'<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/></svg>'}</div>
          <div class="ct-tx"><b>${E(e.label)}</b><small>${when(e.date)}${e.note?' · '+E(e.note):''}</small></div>
          <div class="ct-am"><b>${money(e.amount)}</b>${Date.now()-new Date(e.date||0).getTime()<864e5?`<button type="button" onclick="ctDel('${e.id}')">Remove</button>`:''}</div></div>`).join(''):`<div class="empty-note">Nothing recorded yet. Your entries will show here.</div>`}
      </div></div>`;
    runCountUps(main);
  };
  window.ctCat=b=>{ cat=b.dataset.c; document.querySelectorAll('.ct-chip').forEach(x=>x.classList.toggle('on',x===b)); const o=document.getElementById('ctOther'); o.style.display=cat==='Other'?'':'none'; if(cat==='Other') o.focus(); };
  window.ctPhoto=inp=>{ const f=inp.files&&inp.files[0]; if(!f) return; resize(f,d=>{ if(!d){ document.getElementById('ctErr').textContent='I could not read that photo. Try another one.'; return; } photo=d; document.getElementById('ctErr').textContent='';
    document.getElementById('ctPrev').innerHTML='<div class="ct-shot"><img src="'+d+'" alt="Evidence preview"><button type="button" onclick="ctNoPhoto()">Remove photo</button></div>'; }); inp.value=''; };
  window.ctNoPhoto=()=>{ photo=null; const p=document.getElementById('ctPrev'); if(p) p.innerHTML='<button type="button" class="ct-add" onclick="document.getElementById(\'ctFile\').click()"><svg viewBox="0 0 24 24"><path d="M4 8h3l1.500-2h7L17 8h3v11H4z"/><circle cx="12" cy="13.500" r="3.500"/></svg><span>Take or choose a photo</span></button>'; };
  window.ctSave=()=>{
    const err=document.getElementById('ctErr'), l=myLl(), amt=Math.round(Number(document.getElementById('ctAmt').value)||0), pol=policy();
    const label=cat==='Other'?(document.getElementById('ctOther').value.trim()||''):cat;
    if(!label){ err.textContent=cat==='Other'?'Describe what the expense was for.':'Choose what the expense was for.'; return; }
    if(amt<=0){ err.textContent='Enter the amount spent.'; return; }
    if(pol==='required'&&!photo){ err.textContent='A photo is required for every expense.'; return; }
    const entry={id:'ex'+Date.now(),label,amount:amt,date:new Date().toISOString(),note:document.getElementById('ctNote').value.trim(),by:'caretaker',who:session.name};
    if(photo&&pol!=='off') entry.photo=photo;
    l.expenses.push(entry);
    if(!persist()){ l.expenses.pop(); err.textContent='Storage on this device is full, so the expense was not saved. Ask the agent to back up and clear old photos.'; return; }
    sToast('Expense saved'); renderCaretaker();
  };
  window.ctDel=id=>{ const l=myLl(), i=l.expenses.findIndex(e=>e.id===id); if(i<0) return; if(!confirm('Remove this expense?')) return; l.expenses.splice(i,1); persist(); renderCaretaker(); };
  window.ctPolicy=v=>{ SET.agency.evidence=v; setSave(); sToast('Saved'); };
  window.ctAccessSet=(id,v)=>{ const l=(DATA.landlords||[]).find(x=>x.id===id); if(!l) return; l.ctAccess=(v==='full'?'full':'expenses'); try{ localStorage.setItem('rf_data',JSON.stringify(DATA.landlords)); }catch(e){} try{ if(window.rfSyncNow) rfSyncNow(); }catch(e){} sToast(l.name+': caretaker '+(l.ctAccess==='full'?'has full access':'can only record expenses')); try{ renderSettings('caretaker'); }catch(e){} };
  window.ctAssign=(email,id)=>{ const a=accounts.find(x=>x.email===email); if(a){ a.landlordId=id; saveAccounts(); sToast('Caretaker linked'); } };
//#if app
  window.ctView=(lid,eid)=>{ const l=DATA.landlords.find(x=>x.id===lid), e=l&&l.expenses.find(x=>x.id===eid); if(!e||!e.photo) return;
//#else
  window.ctView=(lid,eid)=>{ const l=DATA.landlords.find(x=>x.id===lid), e=l&&(l.expenses.concat(l.pendingExp||[])).find(x=>x.id===eid); if(!e||!e.photo) return;
//#endif
    let o=document.getElementById('ct-view'); if(o) o.remove(); o=document.createElement('div'); o.id='ct-view'; o.onclick=ev=>{ if(ev.target===o||ev.target.closest('.ctv-x')) o.remove(); };
    o.innerHTML='<div class="ctv"><button class="ctv-x" type="button">Close ✕</button><img src="'+e.photo+'" alt="Evidence"><div class="ctv-d"><b>'+E(e.label)+' · '+money(e.amount)+'</b><small>'+E(l.name)+' · '+E(e.who||'Caretaker')+' · '+when(e.date)+(e.note?'<br>'+E(e.note):'')+'</small></div></div>'; document.body.appendChild(o); };
  /* caretaker entries shown to the agent, finance and landlords */
  function panel(ls){
    const rows=[]; ls.forEach(l=>(l.expenses||[]).forEach(e=>{ if(e.by==='caretaker') rows.push({l,e}); }));
    if(!rows.length) return ''; rows.sort((a,b)=>new Date(b.e.date||0)-new Date(a.e.date||0));
    return `<div class="panel ct-ev"><div class="panel-head">Recorded by caretaker <span class="ct-n">${rows.length}</span></div>`+rows.slice(0,15).map(({l,e})=>`<div class="ct-row"><div class="ct-th${e.photo?' has':''}" ${e.photo?`onclick="ctView('${l.id}','${e.id}')" title="View photo"`:''}>${e.photo?`<img src="${e.photo}" alt="Evidence">`:'<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/></svg>'}</div><div class="ct-tx"><b>${E(e.label)}</b><small>${ls.length>1?E(l.name)+' · ':''}${when(e.date)}${e.note?' · '+E(e.note):''}${e.photo?'':' · no photo'}</small></div><div class="ct-am"><b>${money(e.amount)}</b></div></div>`).join('')+`</div>`;
  }
  const wrap=(name,get)=>{ const o=window[name]; if(typeof o!=='function') return; window[name]=function(){ const r=o.apply(this,arguments); try{ const h=panel(get.apply(null,arguments)); const pf=document.querySelector('#main .page-fade'); if(h&&pf) pf.insertAdjacentHTML('beforeend',h); }catch(e){} return r; }; };
  /* entries now live inside the category cards */
})();
