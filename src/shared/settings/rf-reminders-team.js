/* Settings: working Reminders and Team & access pages */
(function(){
  const E=SE, K=n=>'KSh '+Math.round(Number(n)||0).toLocaleString();
  const NOW=()=>new Date();
  const MON=()=>NOW().toLocaleString('en',{month:'long',year:'numeric'});
  const TPL_DUE='Hello {name}, a friendly reminder that your rent of {rent} for {month} is due on the {due}. Balance: {balance}. {pay}. Thank you. - {agency}';
  const TPL_OVER='Hello {name}, your rent for {month} was due on the {due} and {balance} is still unpaid{fee}. {pay}. Please pay as soon as you can, or call us if there is a problem. - {agency}';
  const TOKENS=[['name','Name'],['rent','Rent'],['balance','Balance'],['month','Month'],['due','Due day'],['fee','Late fee'],['pay','Pay details'],['agency','Agency']];

  const rem=()=>{
    SET.remind=Object.assign({on:true,auto:true,before:3,repeat:3,channel:'whatsapp',tplDue:'',tplOver:'',log:{}},SET.remind||{});
    if(!SET.remind.log||typeof SET.remind.log!=='object') SET.remind.log={};
    return SET.remind;
  };
  const bal=t=>Math.max(0,(Number(t.rent)||0)-(Number(t.paid)||0));
  const dueDay=t=>Number(t.due)||5;
  const sfx=n=>typeof ordinalSuffix==='function'?ordinalSuffix(n):'';
  const phone=t=>{ const d=String(t.phone||'').replace(/\D/g,''); return d?(d.startsWith('0')?'254'+d.slice(1):d):''; };
  const find=a=>{ for(const l of DATA.landlords){ const t=l.tenants.find(x=>x.acct===a); if(t) return {l,t}; } return null; };
  const redraw=sub=>{ const y=window.scrollY, m=document.getElementById('main'), my=m?m.scrollTop:0; renderSettings(sub); window.scrollTo(0,y); if(m) m.scrollTop=my; };

  function lateFee(t){
    const c=Object.assign({type:'off',value:0,grace:0},SET.agency.late||{}), b=bal(t), d=NOW().getDate();
    if(c.type==='off'||!b||d<=dueDay(t)+Number(c.grace||0)) return 0;
    return Math.round(c.type==='pct'?b*Number(c.value)/100:Number(c.value));
  }
  function state(t){
    if(!bal(t)) return null;
    const d=NOW().getDate(), due=dueDay(t);
    if(d>due) return {kind:'over',days:d-due};
    const left=due-d;
    return left<=Number(rem().before)?{kind:'soon',days:left}:null;
  }
  function fill(tpl,l,t){
    const fee=lateFee(t), st=state(t);
    const map={
      name:String(t.name||'').split(' ')[0], rent:K(t.rent), balance:K(bal(t)), month:MON(),
      due:dueDay(t)+sfx(dueDay(t)), fee:fee?' plus a late fee of '+K(fee):'',
      pay:l.paybill?'Pay to Paybill '+l.paybill+', account '+t.acct:'Your account number is '+t.acct,
      agency:SET.agency.name||'RentFlow', days:st&&st.kind==='over'?st.days:0
    };
    return String(tpl).replace(/\{(\w+)\}/g,(m,k)=>k in map?map[k]:m);
  }
  window.rfRemMsg=(l,t)=>{
    const r=rem(), st=state(t), over=st?st.kind==='over':NOW().getDate()>dueDay(t);
    return fill(over?(r.tplOver||TPL_OVER):(r.tplDue||TPL_DUE),l,t);
  };

  function queue(){
    const out=[], r=rem();
    DATA.landlords.forEach(l=>l.tenants.forEach(t=>{
      const st=state(t); if(!st) return;
      const last=r.log[t.acct]; let ds=null, recent=false;
      if(last){
        const ld=new Date(last); ds=Math.floor((NOW()-ld)/864e5);
        recent=st.kind==='over'?ds<Math.max(1,Number(r.repeat)):(ld.getMonth()===NOW().getMonth()&&ld.getFullYear()===NOW().getFullYear());
      }
      out.push({l,t,st,ds,recent});
    }));
    out.sort((a,b)=>(a.recent-b.recent)||((a.st.kind==='over'?0:1)-(b.st.kind==='over'?0:1))||(a.st.kind==='over'?b.st.days-a.st.days:a.st.days-b.st.days));
    return out;
  }
  window.rfRemQueue=()=>{ const all=queue(); return {all,ready:all.filter(x=>!x.recent)}; };
  window.rfRemLog=a=>{ rem().log[a]=NOW().toISOString(); setSave(); };

  function launch(l,t){
    const m=window.rfRemMsg(l,t), p=phone(t), enc=encodeURIComponent(m);
    /* no saved number: the app still opens with the message ready, and you pick the contact */
    if(rem().channel==='sms'){ const a=document.createElement('a'); a.href=(p?'sms:+'+p:'sms:')+'?body='+enc; document.body.appendChild(a); a.click(); a.remove(); }
    else window.open('https://wa.me/'+(p||'')+'?text='+enc,'_blank');
    if(!p){ try{ navigator.clipboard&&navigator.clipboard.writeText(m); }catch(e){} }
    return true;
  }
  window.rfRemSend=a=>{ const f=find(a); if(!f) return; if(launch(f.l,f.t)){ window.rfRemLog(a); sToast(phone(f.t)?'Reminder ready. Tap send in '+(rem().channel==='sms'?'Messages':'WhatsApp'):'No number saved. Pick the contact, message is ready.'); redraw('reminders'); } };
  window.rfRemNext=()=>{ const q=window.rfRemQueue().ready; if(!q.length){ sToast('Nobody left to remind'); return; } window.rfRemSend(q[0].t.acct); };
  window.rfRemEdit=a=>{ if(window.rfRemind) window.rfRemind(a); };
  window.rfRemSet=(k,el)=>{
    const r=rem();
    r[k]=el.type==='checkbox'?el.checked:Math.max(k==='repeat'?1:0,Math.min(60,parseInt(el.value,10)||0));
    setSave(); sToast('Saved'); redraw('reminders');
  };
  window.rfRemChan=v=>{ rem().channel=v; setSave(); sToast('Saved'); redraw('reminders'); };
  window.rfRemTpl=(k,el)=>{
    rem()[k]=el.value; setSave();
    const sample=sampleTenant(), pv=document.getElementById('rmPrev_'+k);
    if(pv&&sample) pv.textContent=fill(el.value||(k==='tplDue'?TPL_DUE:TPL_OVER),sample.l,sample.t);
  };
  window.rfRemIns=(k,tok)=>{
    const ta=document.getElementById('rmTa_'+k); if(!ta) return;
    const a=ta.selectionStart==null?ta.value.length:ta.selectionStart, b=ta.selectionEnd==null?a:ta.selectionEnd;
    ta.value=ta.value.slice(0,a)+'{'+tok+'}'+ta.value.slice(b);
    ta.focus(); ta.selectionStart=ta.selectionEnd=a+tok.length+2; window.rfRemTpl(k,ta);
  };
  window.rfRemReset=k=>{ rem()[k]=''; setSave(); sToast('Message reset'); redraw('reminders'); };
  function sampleTenant(){
    const q=queue(); if(q.length) return {l:q[0].l,t:q[0].t};
    for(const l of DATA.landlords) if(l.tenants.length) return {l,t:l.tenants[0]};
    return null;
  }

  window.rfRemindBlock=()=>{
    const r=rem(), q=queue(), ready=q.filter(x=>!x.recent), later=q.filter(x=>x.recent);
    const over=q.filter(x=>x.st.kind==='over').length, soon=q.filter(x=>x.st.kind==='soon').length;
    const sw=(on,fn)=>`<label class="sw"><input type="checkbox" ${on?'checked':''} onchange="${fn}"><i></i></label>`;
    let h=`<div class="sg"><div class="sg-field"><span>Rent reminders<br><small class="sg-sub">See who is due or overdue and send the message</small></span>${sw(r.on,"rfRemSet('on',this)")}</div>${r.on?`<div class="sg-field"><span>Send SMS automatically<br><small class="sg-sub">The system texts tenants by itself: ${Number(r.before)>0?r.before+' days before the due date, and ':''}the day after it passes, then every ${Math.max(1,Number(r.repeat)||3)} days until they pay. No need to press Send.</small></span>${sw(r.auto!==false,"rfRemSet('auto',this)")}</div>`:''}</div>`;
    if(!r.on) return h+`<p class="pf-note">Turn this on to see which tenants need a reminder.</p>`;

    const row=(x,isLater)=>{
      const t=x.t, chip=x.st.kind==='over'?`<span class="rm-chip over">Overdue ${x.st.days}d</span>`:`<span class="rm-chip soon">${x.st.days?'Due in '+x.st.days+'d':'Due today'}</span>`;
      const sent=x.ds==null?'':(x.ds<1?'Reminded today':'Reminded '+x.ds+'d ago');
      return `<div class="rm-row"><div class="rm-i"><b>${E(t.name)}</b><small>Unit ${E(t.unit)} · ${E(x.l.name)} · ${K(bal(t))}${sent?' · '+sent:''}</small></div>${chip}<button class="rm-btn ghost" type="button" data-a="${E(t.acct)}" onclick="rfRemEdit(this.dataset.a)">Edit</button><button class="rm-btn${isLater?' ghost':''}" type="button" data-a="${E(t.acct)}" onclick="rfRemSend(this.dataset.a)">${isLater?'Resend':'Send'}</button></div>`;
    };
    h+=`<div class="rm-stats"><div class="rm-tile"><b>${ready.length}</b><small>To remind</small></div><div class="rm-tile red"><b>${over}</b><small>Overdue</small></div><div class="rm-tile amber"><b>${soon}</b><small>Due soon</small></div></div>`;
    h+=`<div class="sg-t">Ready to send</div><div class="sg">${ready.length?ready.map(x=>row(x,false)).join(''):`<div class="empty-note">Nobody needs a reminder right now. Tenants show up here ${r.before} day${r.before==1?'':'s'} before their due date, and again when rent is overdue.</div>`}</div>`;
    if(ready.length) h+=`<button class="pf-sec" type="button" onclick="rfRemNext()">Send next reminder (${ready.length} left)</button>`;
    if(later.length) h+=`<div class="sg-t">Recently reminded</div><div class="sg">${later.map(x=>row(x,true)).join('')}</div>`;
    h+=`<p class="pf-note">RentFlow opens ${r.channel==='sms'?'your Messages app':'WhatsApp'} with the message already written. Tap send there. Fully automatic sending needs a server, which this app does not have yet.</p>`;

    h+=`<div class="sg-t">When to remind</div><div class="sg">
      <label class="sg-field"><span>Before the due date</span><span class="sg-in"><input type="number" min="0" max="30" inputmode="numeric" value="${r.before}" onchange="rfRemSet('before',this)">days</span></label>
      <label class="sg-field"><span>Repeat when overdue, every</span><span class="sg-in"><input type="number" min="1" max="30" inputmode="numeric" value="${r.repeat}" onchange="rfRemSet('repeat',this)">days</span></label>
      <div class="sg-field"><span>Send through</span><div class="seg"><button type="button" class="${r.channel==='sms'?'':'on'}" onclick="rfRemChan('whatsapp')">WhatsApp</button><button type="button" class="${r.channel==='sms'?'on':''}" onclick="rfRemChan('sms')">SMS</button></div></div></div>`;

    const sample=sampleTenant();
    const tpl=(k,title,def)=>{
      const v=r[k]||def;
      return `<div class="sg-t">${title}</div><div class="sg"><textarea class="rm-ta" id="rmTa_${k}" rows="4" oninput="rfRemTpl('${k}',this)">${E(v)}</textarea>
      <div class="rm-tok">${TOKENS.map(([tk,lb])=>`<button type="button" onclick="rfRemIns('${k}','${tk}')">${lb}</button>`).join('')}</div>
      ${sample?`<div class="rm-prev"><i>Preview for ${E(sample.t.name)}</i><span id="rmPrev_${k}">${E(fill(v,sample.l,sample.t))}</span></div>`:''}
      ${r[k]?`<button class="sg-row" type="button" onclick="rfRemReset('${k}')"><span class="sg-tx"><b>Use the standard message</b></span></button>`:''}</div>`;
    };
    h+=tpl('tplDue','Message before the due date',TPL_DUE)+tpl('tplOver','Message when overdue',TPL_OVER);
    h+=`<p class="pf-note">Tap a chip to insert details such as the tenant's name or balance. Late fees appear in the overdue message only when you have switched them on.</p>`;
    return h;
  };

  /* ---------------- Team & access ---------------- */
  const AV=n=>E(initials(String(n||'?')));
  window.rfGen=id=>{
    const c='abcdefghjkmnpqrstuvwxyz23456789'; let p=''; for(let i=0;i<8;i++) p+=c[Math.floor(Math.random()*c.length)];
    const el=document.getElementById(id); if(el){ el.value=p; el.dispatchEvent(new Event('input',{bubbles:true})); }
  };
  window.rfTeamCreate=lid=>{
    const l=DATA.landlords.find(x=>x.id===lid); if(!l) return;
    rfModal('Create login','Let '+l.name+' sign in and see their own statement.',`
      <div class="field"><label>Email (their login)</label><input type="text" id="rfaLE" placeholder="landlord@example.com" autocomplete="off"></div>
      <div class="field"><label>Password</label><input type="text" id="rfaLP" placeholder="At least 4 characters" autocomplete="off"><button type="button" class="rfa-link" onclick="rfGen('rfaLP')">Generate a password</button></div>
      <p class="rfa-hint">Share these details with them. They only see their own properties.</p>`,
    'Create login',o=>{
      const email=o.querySelector('#rfaLE').value.trim(), pass=o.querySelector('#rfaLP').value.trim();
      if(!email||/\s/.test(email)) return 'Enter a valid login email (no spaces).';
      if(pass.length<4) return 'The password needs at least 4 characters.';
      if(rfEmailTaken(email)) return 'That email already has an account.';
      accounts.push({role:'landlord',name:l.name,email,password:pass,landlordId:lid,autoCreds:true}); saveAccounts();
      redraw('team'); sToast('Login created for '+l.name); return '';
    });
  };
  window.rfTeamReset=email=>{
    const a=accounts.find(x=>x.email.toLowerCase()===String(email).toLowerCase()); if(!a) return;
    rfModal('Reset password','Choose a new password for '+a.name+'.',`
      <div class="field"><label>New password</label><input type="text" id="rfaRP" placeholder="At least 4 characters" autocomplete="off"><button type="button" class="rfa-link" onclick="rfGen('rfaRP')">Generate a password</button></div>`,
    'Save password',o=>{
      const p=o.querySelector('#rfaRP').value.trim();
      if(p.length<4) return 'The password needs at least 4 characters.';
      a.password=p; saveAccounts(); sToast('Password updated for '+a.name); return '';
    });
  };
  window.rfTeamAssign=(email,id)=>{ const a=accounts.find(x=>x.email.toLowerCase()===String(email).toLowerCase()); if(a){ a.landlordId=id; saveAccounts(); sToast('Linked to '+(DATA.landlords.find(l=>l.id===id)||{}).name); } };

  window.rfTeamBlock=()=>{
    const fin=accounts.filter(a=>a.role==='finance'), care=accounts.filter(a=>a.role==='caretaker'), lls=accounts.filter(a=>a.role==='landlord');
    const person=(a,extra)=>`<div class="rm-row"><span class="tm-av">${AV(a.name)}</span><div class="rm-i"><b>${E(a.name)}</b><small>${E(a.email)}</small></div>${extra||''}<button class="rm-btn ghost" type="button" data-e="${E(a.email)}" onclick="rfTeamReset(this.dataset.e)">Reset password</button><button class="rm-btn danger" type="button" data-e="${E(a.email)}" onclick="removeAccess(this.dataset.e)">Remove</button></div>`;
    const sel=a=>`<select class="rm-sel" data-e="${E(a.email)}" onchange="rfTeamAssign(this.dataset.e,this.value)">${DATA.landlords.map(l=>`<option value="${E(l.id)}"${a.landlordId===l.id?' selected':''}>${E(l.name)}</option>`).join('')}</select>`;
    let h=`<div id="tmPage"></div><div class="rm-stats"><div class="rm-tile"><b>${fin.length}</b><small>Finance staff</small></div><div class="rm-tile"><b>${lls.length}</b><small>Landlord logins</small></div><div class="rm-tile"><b>${care.length}</b><small>Caretakers</small></div></div>`;

    h+=`<div class="sg-t">Finance staff</div><div class="sg">${fin.length?fin.map(a=>person(a)).join(''):`<div class="empty-note">No finance users yet. They can see collections, expenses and risk for every landlord.</div>`}</div>
    <button class="pf-sec" type="button" onclick="openAddFinance()">Add finance user</button>`;

    const lids=new Set(DATA.landlords.map(l=>l.id));
    h+=`<div class="sg-t">Landlord logins</div><div class="sg">${DATA.landlords.length?DATA.landlords.map(l=>{
      const mine=lls.filter(a=>a.landlordId===l.id);
      if(!mine.length) return `<div class="rm-row"><span class="tm-av off">${AV(l.name)}</span><div class="rm-i"><b>${E(l.name)}</b><small>No login yet</small></div><button class="rm-btn" type="button" onclick="rfTeamCreate('${E(l.id)}')">Create login</button></div>`;
      return mine.map(a=>person(a)).join('');
    }).join(''):`<div class="empty-note">Add a landlord first, then give them a login here.</div>`}
    ${lls.filter(a=>!lids.has(a.landlordId)).map(a=>person(a,sel(a))).join('')}</div>`;

    h+=`<div class="sg-t">Caretakers</div><div class="sg">${care.length?care.map(a=>person(a,sel(a))).join(''):`<div class="empty-note">No caretaker accounts yet. A caretaker registers on the sign-in page and picks the Caretaker role. Then choose their landlord here.</div>`}</div>`;

    h+=`<div class="sg-t">What each role can do</div><div class="sg">
      <div class="rm-row"><div class="rm-i"><b>Finance</b><small>Collections, expenses, risk and finance statements for every landlord</small></div></div>
      <div class="rm-row"><div class="rm-i"><b>Landlord</b><small>Only their own properties, tenants and statement</small></div></div>
      <div class="rm-row"><div class="rm-i"><b>Caretaker</b><small>Records expenses for the landlord you assign, with photo evidence if required</small></div></div></div>
    <p class="pf-note">Removing someone stops them signing in straight away. Passwords are kept on this device, so share new ones privately.</p>`;
    return h;
  };
})();
