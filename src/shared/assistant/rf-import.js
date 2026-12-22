/* AI import: paste a messy list (units, tenants, rent, deposits, past payments) -> Groq extracts JSON -> preview -> install */
(function(){
  var MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], AL='ABCDEFGHJKMNPQRSTUVWXYZ23456789', MODEL='llama-3.3-70b-versatile';
  function E(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function K(n){ return 'KSh '+Math.round(Number(n)||0).toLocaleString('en-KE'); }
  function role(){ return (typeof session!=='undefined'&&session&&session.role)||''; }
  function myL(){ return (DATA.landlords||[]).filter(function(l){ return l.id===session.landlordId; })[0]||DATA.landlords[0]; }
  function lsGet(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function lsSet(k,v){ try{ if(v==null) localStorage.removeItem(k); else localStorage.setItem(k,v); }catch(e){} }
  function num(v){ if(v==null||v==='') return null; var n=Number(String(v).replace(/[^0-9.\-]/g,'')); return isFinite(n)?n:null; }
  function toMonth(s){ if(s==null) return ''; s=String(s).trim(); var m=/^(20\d\d)[-\/](\d{1,2})/.exec(s); if(m) return MN[(+m[2]-1)%12]+' '+m[1]; m=/^(\d{1,2})[-\/](20\d\d)/.exec(s); if(m) return MN[(+m[1]-1)%12]+' '+m[2];
    m=/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*,?\s*(20\d\d)?/i.exec(s); if(!m) return ''; var y=m[2]||String(new Date().getFullYear()); return m[1][0].toUpperCase()+m[1].slice(1,3).toLowerCase()+' '+y; }
  function toDay(s){ if(!s) return ''; var d=new Date(s); if(isNaN(d)) return ''; return MN[d.getMonth()]+' '+d.getDate(); }
  function nowLabel(){ var d=new Date(); return MN[d.getMonth()]+' '+d.getFullYear(); }
  /* ---- 1. ask Groq (through your server function if you have one, otherwise with a key kept on this device) ---- */
  function sysPrompt(){ return 'You extract rental property data for a Kenyan landlord\'s rent system. Reply with ONE JSON object and nothing else. Schema: {"plots":[{"name":string,"county":string|null}],"units":[{"unit":string,"plot":string|null,"vacant":boolean,"tenant":string|null,"phone":string|null,"rent":number|null,"due_day":number|null,"since":"Mon YYYY"|null,"deposit":number|null,"deposit_date":string|null,"leaving":string|null,"history":[{"month":"Mon YYYY","due":number|null,"paid":number,"date":string|null}]}],"warnings":[string]}. Rules: amounts are KES numbers without commas or currency; months look like "Jan 2026"; today is '+new Date().toISOString().slice(0,10)+' so infer missing years sensibly; NEVER invent data, use null when unknown; vacant units have tenant null; past payments such as "Jan paid 12000, Feb 8000" go in history, one row per month, with due equal to the unit rent unless stated; keep unit labels exactly as written; if a unit appears twice, merge it; put anything unclear or conflicting in warnings.'; }
  async function callGroq(text){
    var key=lsGet('rf_groq_key'), body={model:MODEL,temperature:0,response_format:{type:'json_object'},messages:[{role:'system',content:sysPrompt()},{role:'user',content:text}]}, j;
    if(key){ var r=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+key},body:JSON.stringify(body)}); if(!r.ok){ var t=''; try{ t=(await r.json()).error.message; }catch(e){} throw new Error(r.status===401?'Groq rejected the key. Check it and try again.':(t||'Groq error '+r.status)); } j=await r.json(); }
    else if(window.rfSupabase){ var sb=await rfSupabase(), rr=await sb.functions.invoke('groq-extract',{body:{system:sysPrompt(),text:text,model:MODEL}}); if(rr.error) throw new Error('No Groq key is set and the groq-extract function is not available. Add your key below.'); j=rr.data; if(j&&j.json) return j.json; }
    else throw new Error('Add your Groq key below first.');
    var c=((j.choices||[])[0]||{}).message; c=(c&&c.content)||''; c=c.replace(/^```(?:json)?/i,'').replace(/```$/,'').trim(); return JSON.parse(c); }
  async function extract(text,progress){
    var lines=text.split(/\r?\n/), chunks=[], cur='';
    lines.forEach(function(l){ if((cur+l).length>7000&&cur){ chunks.push(cur); cur=''; } cur+=l+'\n'; }); if(cur.trim()) chunks.push(cur);
    var all={plots:[],units:[],warnings:[]};
    for(var i=0;i<chunks.length;i++){ if(progress) progress(i+1,chunks.length); var r=await callGroq(chunks[i]); (r.plots||[]).forEach(function(p){ all.plots.push(p); }); (r.units||[]).forEach(function(u){ all.units.push(u); }); (r.warnings||[]).forEach(function(w){ all.warnings.push(w); }); }
    return all; }
  /* ---- 2. turn the answer into a safe plan, merging with what the system already has ---- */
  function plan(ex){
    var l=myL(), warns=(ex.warnings||[]).slice(), rows=[], byKey={};
    (ex.units||[]).forEach(function(u){
      var unit=String(u.unit==null?'':u.unit).trim(); if(!unit){ warns.push('A line without a unit label was skipped.'); return; }
      var plotName=String(u.plot||(ex.plots&&ex.plots[0]&&ex.plots[0].name)||((l.plots||[])[0]||{}).name||'My property').trim(), key=(plotName+'|'+unit).toLowerCase();
      var r=byKey[key]; if(!r){ r=byKey[key]={unit:unit,plot:plotName,vacant:false,name:'',phone:'',rent:null,due:'',since:'',deposit:null,depositOn:'',leaving:'',hist:[]}; rows.push(r); }
      if(u.vacant||!u.tenant){ if(!r.name) r.vacant=true; return; } r.vacant=false;
      r.name=String(u.tenant).trim(); r.phone=u.phone?String(u.phone).trim():r.phone; r.rent=num(u.rent)!=null?num(u.rent):r.rent; r.due=num(u.due_day)||r.due; r.since=toMonth(u.since)||r.since; r.deposit=num(u.deposit)!=null?num(u.deposit):r.deposit; r.depositOn=u.deposit_date?(toDay(u.deposit_date)||String(u.deposit_date)):r.depositOn; r.leaving=u.leaving||r.leaving;
      (u.history||[]).forEach(function(h){ var m=toMonth(h.month); if(!m) return; var due=num(h.due)!=null?num(h.due):r.rent; if(due==null){ warns.push(unit+': '+m+' has no rent amount, skipped.'); return; } if(!r.hist.some(function(x){return x.month===m;})) r.hist.push({month:m,due:due,paid:Math.max(0,num(h.paid)||0),date:toDay(h.date)}); }); });
    rows.forEach(function(r){
      if(!r.vacant&&r.rent==null){ var hh=r.hist[0]; if(hh) r.rent=hh.due; }
      if(!r.vacant&&r.rent==null) r.warn='No rent amount found.';
      var pn=null; (l.plots||[]).forEach(function(p){ if(String(p.name).toLowerCase()===r.plot.toLowerCase()) pn=p; });
      r.newPlot=!pn; r.exists=!!pn&&(l.tenants||[]).some(function(t){ return t.plot===pn.id&&String(t.unit).toLowerCase()===r.unit.toLowerCase(); });
    });
    return {rows:rows,warnings:warns}; }
  /* ---- 3. put it into the system ---- */
  function install(pl){
    var l=myL(), used={}, added=0, updated=0, vac=0, plotsNew=0; (DATA.landlords||[]).forEach(function(L){ (L.tenants||[]).forEach(function(t){ if(t.code) used[t.code]=1; if(t.acct) used[t.acct]=1; }); });
    function code(){ var c; do{ c=''; for(var i=0;i<8;i++) c+=AL[Math.floor(Math.random()*AL.length)]; }while(used[c]); used[c]=1; return c; }
    function acct(u){ var a; do{ a=String(u).replace(/\s+/g,'')+'-'+(1000+Math.floor(Math.random()*8999)); }while(used[a]); used[a]=1; return a; }
    l.plots=l.plots||[]; l.tenants=l.tenants||[]; var cur=nowLabel(), counts={};
    pl.rows.forEach(function(r){ counts[r.plot]=(counts[r.plot]||0)+1; });
    pl.rows.forEach(function(r,i){
      var p=l.plots.filter(function(x){ return String(x.name).toLowerCase()===r.plot.toLowerCase(); })[0];
      if(!p){ p={id:'imp'+Date.now().toString(36)+i,name:r.plot,houses:0,county:''}; l.plots.push(p); plotsNew++; }
      p.houses=Math.max(+p.houses||0,counts[r.plot]);
      if(r.vacant){ vac++; return; }
      var t=l.tenants.filter(function(x){ return x.plot===p.id&&String(x.unit).toLowerCase()===r.unit.toLowerCase(); })[0], isNew=!t;
      if(!t){ t={name:r.name,unit:r.unit,plot:p.id,acct:acct(r.unit),code:code(),history:[],deposit:{amount:0,paidOn:'',deductions:[]}}; l.tenants.push(t); }
      t.name=r.name||t.name; if(r.phone) t.phone=r.phone; if(r.rent!=null) t.rent=r.rent; if(r.due) t.due=r.due; if(r.since) t.since=r.since;
      if(r.deposit!=null){ t.deposit=t.deposit||{deductions:[]}; t.deposit.amount=r.deposit; if(r.depositOn) t.deposit.paidOn=r.depositOn; }
      t.history=t.history||[]; var curRow=null;
      r.hist.forEach(function(h){ if(h.month===cur){ curRow=h; return; } if(!t.history.some(function(x){ return x.month===h.month; })) t.history.push({month:h.month,due:h.due,paid:h.paid,status:h.paid>=h.due?'paid':h.paid>0?'partial':'overdue',date:h.date||''}); });
      var ord=function(m){ var a=m.split(' '); return (+a[1])*12+MN.indexOf(a[0]); }; t.history.sort(function(a,b){ return ord(b.month)-ord(a.month); });
      if(curRow) t.paid=curRow.paid; else if(isNew) t.paid=0; t.paid=+t.paid||0; t.rent=+t.rent||0;
      t.status=t.paid>=t.rent&&t.rent>0?'paid':t.paid>0?'partial':'overdue';
      if(r.leaving){ var d=new Date(r.leaving); t.moveOut={status:'leaving',date:isNaN(d)?String(r.leaving):d.getDate()+' '+MN[d.getMonth()]+' '+d.getFullYear()}; }
      t.imported=true; isNew?added++:updated++; });
    l.houses=l.plots.reduce(function(a,p){ return a+(+p.houses||0); },0);
    try{ localStorage.setItem('rf_data',JSON.stringify(DATA.landlords)); }catch(e){} try{ if(window.rfSyncNow) window.rfSyncNow(); }catch(e){}
    return {added:added,updated:updated,vac:vac,plots:plotsNew}; }
  /* ---- 4. the screen ---- */
  var ST={text:'',pl:null,busy:false};
  function close(){ var o=document.getElementById('rf-imp'); if(o) o.remove(); }
  function paint(msg,kind){
    var o=document.getElementById('rf-imp'); if(!o){ o=document.createElement('div'); o.id='rf-imp'; document.body.appendChild(o); }
    var hasKey=!!lsGet('rf_groq_key'), pl=ST.pl, h='<div class="imp-card"><div class="imp-top"><div><b>Import units with AI</b><span>Paste your list in any format. AI reads it, you check it, then it is added.</span></div><button type="button" class="imp-x" onclick="rfImport.close()" aria-label="Close">×</button></div>';
    if(!pl){
      h+='<textarea id="imp-text" placeholder="Example:&#10;Sunrise Apartments, Nairobi&#10;A1 - Jane Wanjiku 0712345678 rent 15000 deposit 15000, moved in Mar 2025&#10;A2 - vacant&#10;A3 - Peter Otieno 0722111222 rent 12000. Paid: Jan 12000, Feb 8000, Mar 12000">'+E(ST.text)+'</textarea>';
      h+='<div class="imp-key">'+(hasKey?'<span>Groq key saved on this device</span><button type="button" onclick="rfImport.forget()">Remove key</button>':'<label>Groq API key<input id="imp-key" type="password" placeholder="gsk_..." autocomplete="off"></label><small>Free key at console.groq.com. It stays on this device only. For many users, put it in a server function instead.</small>')+'</div>';
      h+='<div class="imp-note">Your list is sent to Groq to be read. Do not include ID numbers or anything private you do not need.</div>';
      h+='<div class="imp-msg '+(kind||'')+'">'+E(msg||'')+'</div><div class="imp-acts"><button type="button" class="imp-b pri" '+(ST.busy?'disabled':'')+' onclick="rfImport.run()">'+(ST.busy?'Reading…':'Read with AI')+'</button></div>';
    } else {
      var n=pl.rows.length, ten=pl.rows.filter(function(r){return !r.vacant;}).length, hist=pl.rows.reduce(function(a,r){return a+r.hist.length;},0);
      h+='<div class="imp-sum"><div><b>'+n+'</b><span>units</span></div><div><b>'+ten+'</b><span>tenants</span></div><div><b>'+(n-ten)+'</b><span>vacant</span></div><div><b>'+hist+'</b><span>past months</span></div></div>';
      h+='<div class="imp-tw"><table><thead><tr><th>Unit</th><th>Plot</th><th>Tenant</th><th>Rent</th><th>Deposit</th><th>History</th><th></th></tr></thead><tbody>'+pl.rows.map(function(r){ return '<tr><td><b>'+E(r.unit)+'</b></td><td>'+E(r.plot)+'</td><td>'+(r.vacant?'<i>Vacant</i>':E(r.name)+(r.phone?'<small>'+E(r.phone)+'</small>':''))+'</td><td>'+(r.vacant?'':(r.rent!=null?K(r.rent):'?'))+'</td><td>'+(r.deposit!=null?K(r.deposit):'')+'</td><td>'+(r.hist.length?r.hist.length+' mo':'')+'</td><td><span class="imp-tag '+(r.warn?'bad':r.exists?'upd':'new')+'">'+(r.warn?'check':r.exists?'update':'new')+'</span></td></tr>'; }).join('')+'</tbody></table></div>';
      if(pl.warnings.length) h+='<div class="imp-warn"><b>Please check</b>'+pl.warnings.slice(0,8).map(function(w){ return '<div>'+E(w)+'</div>'; }).join('')+'</div>';
      h+='<div class="imp-msg '+(kind||'')+'">'+E(msg||'')+'</div><div class="imp-acts"><button type="button" class="imp-b" onclick="rfImport.back()">Back</button><button type="button" class="imp-b pri" onclick="rfImport.confirm()">Add to my units</button></div>'; }
    o.innerHTML=h+'</div>'; var ta=document.getElementById('imp-text'); if(ta) ta.oninput=function(){ ST.text=ta.value; }; }
  window.rfImport={
    open:function(prefill,auto){ ST.pl=null; ST.busy=false; if(prefill!=null) ST.text=prefill; paint(); if(auto&&ST.text&&lsGet('rf_groq_key')) setTimeout(function(){ rfImport.run(); },200); },
    close:close, back:function(){ ST.pl=null; paint(); }, forget:function(){ lsSet('rf_groq_key',null); paint(); },
    run:async function(){ var ta=document.getElementById('imp-text'); if(ta) ST.text=ta.value; var kf=document.getElementById('imp-key'); if(kf&&kf.value.trim()) lsSet('rf_groq_key',kf.value.trim());
      if(ST.text.trim().length<8){ paint('Paste your list first.','err'); return; } ST.busy=true; paint('Reading your list…'); 
      try{ var ex=await extract(ST.text,function(i,n){ paint(n>1?'Reading part '+i+' of '+n+'…':'Reading your list…'); }); ST.pl=plan(ex); ST.busy=false; if(!ST.pl.rows.length){ ST.pl=null; paint('I could not find any units in that text. Add unit labels, for example "A1 - Jane 12000".','err'); return; } paint(); }
      catch(e){ ST.busy=false; ST.pl=null; paint(String(e.message||e),'err'); } },
    confirm:function(){ try{ var r=install(ST.pl); var l=myL(); close(); ST.pl=null; ST.text=''; if(window.sToast) sToast('Added '+r.added+' tenants'+(r.updated?', updated '+r.updated:'')+(r.vac?', '+r.vac+' vacant':'')); try{ if(role()==='landlord') renderLandlordOverview(l.id); }catch(e){} }catch(e){ paint('Could not add the data: '+(e.message||e),'err'); } },
    _plan:plan,_install:install,_toMonth:toMonth };
  /* ---- 5. the assistant: "import my units" or paste a list straight into the chat ---- */
  var prev=window.rfSmart;
  window.rfSmart=function(raw,q,name){
    try{ if(role()==='landlord'){ var low=String(raw).toLowerCase(), lines=String(raw).split(/\n/).filter(function(x){ return x.trim(); }).length;
      var asks=/\b(import|upload|install|load|set ?up|bulk)\b/.test(low)&&/\b(units?|tenants?|houses?|list|data|property|properties|records?)\b/.test(low)&&lines<4;
      var pasted=lines>=4&&/\d{3,}/.test(raw)&&/\b(rent|ksh|kes|deposit|paid|unit|tenant|house|room)\b/.test(low);
      if(asks) return {title:'Import your units',text:'Paste your list of units, tenants, rent, deposits and past payments in any format. AI reads it, you check it, and then it is added to your system, including old months.',actions:[{label:'Open the importer',fn:function(){ rfImport.open(); }}]};
      if(pasted){ setTimeout(function(){ rfImport.open(raw,true); },300); return {title:'Reading your list',text:'That looks like a list of units. I am opening the importer so you can check what I found before anything is added.',actions:[{label:'Open the importer',fn:function(){ rfImport.open(raw,true); }}]}; } } }catch(e){}
    return prev?prev.apply(this,arguments):null; };
})();

