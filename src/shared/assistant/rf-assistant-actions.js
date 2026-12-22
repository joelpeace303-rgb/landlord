/* Assistant actions: upload a tenant list, and add / remove / update tenants by typing */
(function(){
  const $=s=>document.querySelector(s), esc=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const money0=n=>'KSh '+Number(n||0).toLocaleString();
  const say=(text,cls,acts)=>{ const box=$('#ai-msgs'); if(!box) return; const m=document.createElement('div'); m.className='ai-m '+cls; m.textContent=text;
    if(acts&&acts.length){ const a=document.createElement('div'); a.className='ai-acts'; acts.forEach(x=>{ const b=document.createElement('button'); b.className='ai-act'; b.textContent=x.label; b.onclick=()=>{ a.remove(); x.fn(); }; a.appendChild(b); }); m.appendChild(a); }
    box.appendChild(m); box.scrollTop=box.scrollHeight; };
  const canEdit=()=>typeof session!=='undefined'&&!!session&&(session.role==='agent'||session.role==='landlord');
  const refresh=()=>{ rfSaveData(); const n=document.querySelector('#navItems .nav-item.active'); if(n) n.click(); };
  const stat=(paid,rent)=>paid>=rent?'paid':paid>0?'partial':'overdue';
  const nm=x=>String(x||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
  const findLl=txt=>{ const q=' '+nm(txt)+' ', sc=l=>nm(l.name).split(' ').filter(w=>w.length>2&&q.includes(' '+w+' ')).length; let best=null,bs=0; DATA.landlords.forEach(l=>{ const x=sc(l); if(x>bs){ bs=x; best=l; } }); return best; };
  const findTn=txt=>{ const q=' '+nm(txt)+' '; for(const l of DATA.landlords) for(const t of l.tenants) if(nm(t.name).split(' ').some(w=>w.length>2&&q.includes(' '+w+' '))) return {l,t}; return null; };
  function mkTenant(l,o){
    const unit=String(o.unit||'').trim().toUpperCase(); const plot=(l.plots.find(p=>o.plot&&nm(p.name)===nm(o.plot))||l.plots[0]||{}).id;
    const sur=nm(l.name).split(' ').pop().slice(0,3).toUpperCase();
    let acct=(window.rfUnitAcct&&rfUnitAcct(l,unit))||(unit||String(l.tenants.length+1))+'-'+sur, n=2; const base=acct; while(rfAcctUsed(acct,l,unit)) acct=base+'-'+(n++);
    return {name:o.name.trim(),unit,plot,acct,rent:Number(o.rent)||0,paid:Number(o.paid)||0,status:stat(Number(o.paid)||0,Number(o.rent)||0),due:5,phone:o.phone||'',history:[]};
  }
  function addTenants(l,rows){
    let added=0,upd=0;
    rows.forEach(r=>{ const ex=l.tenants.find(t=>nm(t.name)===nm(r.name)||(r.unit&&t.unit.toLowerCase()===String(r.unit).toLowerCase()&&nm(t.name).split(' ')[0]===nm(r.name).split(' ')[0]));
      if(ex){ if(r.rent) ex.rent=Number(r.rent); if(r.phone) ex.phone=r.phone; if(r.paid!=null&&r.paid!=='') ex.paid=Number(r.paid); ex.status=stat(ex.paid,ex.rent); upd++; }
      else{ l.tenants.push(mkTenant(l,r)); added++; } });
    refresh(); return {added,upd};
  }
  /* ---- typed commands ---- */
  function command(raw){
    const t=raw.trim(); let m;
    if(window.rfReceiptCmd&&window.rfReceiptCmd(t,say)) return true;
    if(!/^(add|register|create|remove|delete|set|change|update|record|log)\b/i.test(t)) return false;
    if(!canEdit()){ say('Only the agent account can change tenants and payments. Sign in as the agent to do that.','bot'); return true; }
    if((m=t.match(/^(?:add|register|create)\s+(?:a\s+)?(?:new\s+)?tenant\s+(.+)$/i))){
      const rest=m[1], l=findLl(rest)||(DATA.landlords.length===1?DATA.landlords[0]:null);
      const unit=(rest.match(/\bunit\s+([\w-]+)/i)||[])[1], rent=((rest.match(/\brent\s+(?:of\s+|is\s+)?(?:ksh|kes)?\s*([\d,]+)/i)||[])[1]||'').replace(/,/g,''), phone=(rest.match(/\b(0\d{9}|\+?254\d{9})\b/)||[])[1];
      const name=rest.split(/\s+(?:unit|rent|phone|to|for|under|in|at)\s+/i)[0].replace(/\d.*$/,'').trim();
      if(!name) { say('Tell me the tenant\'s name, for example: add tenant Jane Wanjiku unit B3 rent 9500 to Daniel Mwangi.','bot'); return true; }
      if(!l){ say('Which landlord is '+name+' for? Add "to" and the landlord\'s name, for example: add tenant '+name+' unit B3 rent 9500 to '+DATA.landlords[0].name+'.','bot'); return true; }
      if(!rent){ say('What is '+name+'\'s monthly rent? Add "rent 9500" to your message.','bot'); return true; }
      const r=addTenants(l,[{name,unit,rent,phone}]); say(r.upd?name+' already existed, so I updated the details.':'Done. '+name+' is added under '+l.name+(unit?' in unit '+unit.toUpperCase():'')+' with rent '+money0(rent)+'.','bot'); return true;
    }
    if((m=t.match(/^(?:remove|delete)\s+(?:the\s+)?tenant\s+(.+)$/i))){
      const f=findTn(m[1]); if(!f){ say('I could not find a tenant matching "'+m[1]+'".','bot'); return true; }
      say('Remove '+f.t.name+' ('+f.l.name+', unit '+f.t.unit+') and all their payment history? This cannot be undone.','bot',[
        {label:'Yes, remove',fn:()=>{ f.l.tenants.splice(f.l.tenants.indexOf(f.t),1); refresh(); say(f.t.name+' has been removed.','bot'); }},{label:'Cancel',fn:()=>say('Okay, nothing changed.','bot')}]); return true;
    }
    if((m=t.match(/^(?:set|change|update)\s+(?:the\s+)?rent\s+(?:for|of)\s+(.+?)\s+(?:to|at)\s+(?:ksh|kes)?\s*([\d,]+)$/i))){
      const f=findTn(m[1]); if(!f){ say('I could not find a tenant matching "'+m[1]+'".','bot'); return true; }
      f.t.rent=Number(m[2].replace(/,/g,'')); f.t.status=stat(f.t.paid,f.t.rent); refresh(); say(f.t.name+'\'s rent is now '+money0(f.t.rent)+'.','bot'); return true;
    }
    if((m=t.match(/^(?:record|log|add)\s+(?:a\s+)?payment\s+(?:of\s+)?(?:ksh|kes)?\s*([\d,]+)\s+(?:for|from|by)\s+(.+)$/i))){
      const f=findTn(m[2]); if(!f){ say('I could not find a tenant matching "'+m[2]+'".','bot'); return true; }
      f.t.paid=Math.min(f.t.rent,f.t.paid+Number(m[1].replace(/,/g,''))); f.t.status=stat(f.t.paid,f.t.rent); refresh();
      say('Recorded. '+f.t.name+' has now paid '+money0(f.t.paid)+' of '+money0(f.t.rent)+' ('+f.t.status+').','bot'); return true;
    }
    return false;
  }
  /* ---- file upload ---- */
  const HDR={name:/name|tenant/i,unit:/unit|house|apt|room|door/i,rent:/rent|amount|monthly/i,phone:/phone|mobile|tel|contact/i,plot:/plot|building|property|estate/i,landlord:/landlord|owner/i,paid:/paid/i};
  function csvRows(txt){ const d=(txt.split('\n')[0].match(/\t/)?'\t':(txt.split('\n')[0].split(';').length>txt.split('\n')[0].split(',').length?';':','));
    return txt.split(/\r?\n/).filter(x=>x.trim()).map(line=>{ const out=[]; let cur='',q=false; for(const ch of line){ if(ch==='"') q=!q; else if(ch===d&&!q){ out.push(cur); cur=''; } else cur+=ch; } out.push(cur); return out.map(x=>x.trim()); }); }
  function loadXlsx(){ return new Promise((res,rej)=>{ if(window.XLSX) return res(); const s=document.createElement('script'); s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload=res; s.onerror=()=>rej(); document.head.appendChild(s); }); }
  async function readFile(f){
    if(/\.(xlsx|xls)$/i.test(f.name)){ await loadXlsx(); const wb=XLSX.read(await f.arrayBuffer(),{type:'array'}); return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:''}).map(r=>r.map(x=>String(x).trim())).filter(r=>r.some(x=>x)); }
    return csvRows(await f.text());
  }
  async function onFile(f){
    if(!f) return; say('Uploaded: '+f.name,'me');
    if(!canEdit()){ say('Only the agent account can import tenants. You are signed in as: '+((typeof session!=='undefined'&&session&&session.role)||'nobody')+'.','bot'); return; }
    let table; try{ table=await readFile(f); }catch(e){ say('I could not read that file. Use an Excel (.xlsx), CSV or text file with a header row. Scanned PDFs and photos are not supported yet.','bot'); return; }
    if(table.length<2){ say('That file looks empty, or has no header row.','bot'); return; }
    const head=table[0], idx={}; Object.keys(HDR).forEach(k=>{ const i=head.findIndex(h=>HDR[k].test(h)); if(i>=0) idx[k]=i; });
    if(idx.name==null){ say('I could not find a name column. The first row should have headings like Name, Unit, Rent, Phone.','bot'); return; }
    const rows=table.slice(1).map(r=>{ const o={}; Object.keys(idx).forEach(k=>{ o[k]=r[idx[k]]; }); if(o.rent) o.rent=String(o.rent).replace(/[^\d.]/g,''); if(o.paid) o.paid=String(o.paid).replace(/[^\d.]/g,''); return o; }).filter(o=>o.name);
    if(!rows.length){ say('I did not find any tenant rows in that file.','bot'); return; }
    const missingRent=rows.filter(r=>!r.rent).length;
    const run=l=>()=>{ const mine=idx.landlord!=null?rows.filter(r=>findLl(r.landlord)===l):rows; const r=addTenants(l,mine); say('Done. '+r.added+' added, '+r.upd+' updated under '+l.name+'.','bot'); };
    if(idx.landlord!=null){
      const groups=DATA.landlords.map(l=>({l,n:rows.filter(r=>findLl(r.landlord)===l).length})).filter(g=>g.n);
      const lost=rows.length-groups.reduce((a,g)=>a+g.n,0);
      say('I found '+rows.length+' tenants. '+groups.map(g=>g.n+' for '+g.l.name).join(', ')+(lost?'. '+lost+' rows have a landlord I do not recognise and will be skipped':'')+(missingRent?'. '+missingRent+' have no rent, so they will show as KSh 0':'')+'. Import them?','bot',
        [{label:'Import all',fn:()=>groups.forEach(g=>run(g.l)())},{label:'Cancel',fn:()=>say('Okay, nothing imported.','bot')}]);
    } else {
      say('I found '+rows.length+' tenants (e.g. '+rows.slice(0,3).map(r=>r.name).join(', ')+')'+(missingRent?'. '+missingRent+' have no rent, so they will show as KSh 0':'')+'. Which landlord should I add them to? Tenants that already exist will be updated, not duplicated.','bot',
        DATA.landlords.map(l=>({label:l.name,fn:run(l)})).concat([{label:'Cancel',fn:()=>say('Okay, nothing imported.','bot')}]));
    }
  }
  /* ---- wire into the chat panel (it is built lazily) ---- */
  function wire(){
    const bar=$('#ai-bar'), inp=$('#ai-in'), send=$('#ai-send'); if(!bar||!inp||!send||bar.dataset.act) return; bar.dataset.act='1';
    const fi=document.createElement('input'); fi.type='file'; fi.accept='.xlsx,.xls,.csv,.tsv,.txt'; fi.style.display='none'; fi.onchange=()=>{ onFile(fi.files[0]); fi.value=''; };
    const b=document.createElement('button'); b.type='button'; b.className='ai-ib'; b.id='ai-attach'; b.title='Upload a tenant list (Excel or CSV)'; b.setAttribute('aria-label','Upload a tenant list');
    b.innerHTML='<svg viewBox="0 0 24 24"><path d="M21 12.5l-8.2 8.2a5 5 0 0 1-7-7l8.6-8.6a3.3 3.3 0 0 1 4.7 4.7l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4l7.9-7.9"/></svg>'; b.onclick=()=>fi.click();
    bar.insertBefore(b,inp); bar.appendChild(fi);
    const tryCmd=e=>{ const v=inp.value; if(!v.trim()) return; let handled=false; try{ handled=command(v); }catch(x){ handled=false; } if(handled){ e.stopImmediatePropagation(); e.preventDefault(); say(v,'me'); const box=$('#ai-msgs'); /* show the user line before the reply */ const msgs=[...box.children]; const reply=msgs[msgs.length-2]; if(reply&&reply.classList.contains('bot')&&msgs[msgs.length-1].classList.contains('me')) box.insertBefore(msgs[msgs.length-1],reply); inp.value=''; box.scrollTop=box.scrollHeight; } };
    inp.addEventListener('keydown',e=>{ if(e.key==='Enter') tryCmd(e); },true);
    send.addEventListener('click',tryCmd,true);
  }
  setInterval(()=>{ if(!document.hidden) wire(); },2500);
})();
