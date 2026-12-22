/* Chat assistant that can do what the agent can do by hand: landlords, plots, tenants, payments, expenses, settings, reminders, invoices.
   Plain typed commands work offline. Anything else goes to Groq (through the Supabase function) to turn the sentence into the same actions. */
(function(){
  var $=function(s){ return document.querySelector(s); };
  var K=function(n){ return 'KSh '+Math.round(Number(n)||0).toLocaleString(); };
  var nm=function(x){ return String(x||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim(); };
  var num=function(x){ var s=String(x==null?'':x).replace(/[^\d.]/g,''); return s?Number(s):NaN; };
  var agent=function(){ return typeof session!=='undefined'&&!!session&&(session.role==='agent'||session.role==='landlord'); };
  var stat=function(p,r){ return p>=r?'paid':p>0?'partial':'overdue'; };
  var plural=function(n,w){ return n+' '+w+(n===1?'':'s'); };

  function say(text,cls,acts){
    var box=$('#ai-msgs'); if(!box) return null; var m=document.createElement('div'); m.className='ai-m '+cls; m.textContent=text;
    if(acts&&acts.length){ var a=document.createElement('div'); a.className='ai-acts'; acts.forEach(function(x){ var b=document.createElement('button'); b.className='ai-act'; b.textContent=x.label; b.onclick=function(){ a.remove(); x.fn(); }; a.appendChild(b); }); m.appendChild(a); }
    box.appendChild(m); box.scrollTop=box.scrollHeight; return m;
  }
  function refresh(){ try{ rfSaveData(); }catch(e){} var n=document.querySelector('#navItems .nav-item.active'); if(n) n.click(); }

  /* ---- finding people ---- */
  function score(q,name){
    var Q=nm(q), n=nm(name); if(!n||!Q) return 0; if(n===Q) return 100;
    var qq=' '+Q+' ', ws=n.split(' ').filter(function(w){ return w.length>2; }), hit=ws.filter(function(w){ return qq.indexOf(' '+w+' ')>=0; }).length;
    return hit?hit*10+(hit===ws.length?5:0):0;
  }
  function matchLl(q){
    q=String(q||''); var ex=DATA.landlords.filter(function(l){ return l.id===q; }); if(ex.length) return ex;
    var best=0,out=[]; DATA.landlords.forEach(function(l){ var s=score(q,l.name); if(s>best){ best=s; out=[l]; } else if(s&&s===best) out.push(l); }); return out;
  }
  function matchTn(q){
    q=String(q||''); var out=[],best=0;
    DATA.landlords.forEach(function(l){ l.tenants.forEach(function(t){ var s=String(t.acct).toLowerCase()===q.toLowerCase()?1000:score(q,t.name); if(s>best){ best=s; out=[{l:l,t:t}]; } else if(s&&s===best) out.push({l:l,t:t}); }); });
    return out;
  }
  function needLl(a,key){
    var q=a[key];
    if(!q){ if(DATA.landlords.length===1) return {one:DATA.landlords[0]}; return {ask:'Which landlord?',choices:DATA.landlords.slice(0,10).map(function(l){ var o={}; o[key]=l.id; return {label:l.name,patch:o}; })}; }
    var m=matchLl(q); if(!m.length) return {err:'I could not find a landlord matching "'+q+'".'};
    if(m.length>1) return {ask:'Which landlord do you mean?',choices:m.slice(0,8).map(function(l){ var o={}; o[key]=l.id; return {label:l.name,patch:o}; })};
    return {one:m[0]};
  }
  function needTn(a,key){
    var q=a[key]; if(!q) return {err:'Which tenant? Tell me the name.'};
    var m=matchTn(q); if(!m.length) return {err:'I could not find a tenant matching "'+q+'".'};
    if(m.length>1) return {ask:'Which tenant do you mean?',choices:m.slice(0,8).map(function(x){ var o={}; o[key]=x.t.acct; return {label:x.t.name+' · '+x.t.unit+' · '+x.l.name,patch:o}; })};
    return {one:m[0].t,l:m[0].l};
  }
  function strictLl(q){ var ts=nm(q).split(' ').filter(function(w){ return w.length>2; }); if(!ts.length) return []; return DATA.landlords.filter(function(l){ var ws=nm(l.name).split(' '); return ts.every(function(w){ return ws.indexOf(w)>=0; }); }); }
  function parsePlots(text){
    var out=[]; String(text||'').split(/,|;|\band\b|\n/i).forEach(function(p){ var m=p.trim().match(/^(.*?)[\s:-]*(\d{1,3})\s*(?:houses?|units?|rooms?|flats?)?$/i); if(m&&m[1].trim().length>1) out.push({name:m[1].trim().replace(/^(plots?|properties|with|has|the)\s+/i,'').trim(),houses:Number(m[2])}); });
    return out.filter(function(p){ return p.name&&p.houses>=1; });
  }
  function validPaybill(v){ return /^\d{5,7}$/.test(String(v)); }
  function sumHouses(l){ l.houses=(l.plots||[]).reduce(function(a,p){ return a+(Number(p.houses)||0); },0); }
  function mkTenant(l,o){
    var plot=(l.plots.find(function(p){ return o.plot&&nm(p.name)===nm(o.plot); })||l.plots[0]||{}).id;
    var sur=nm(l.name).split(' ').pop().slice(0,3).toUpperCase(), acct=(window.rfUnitAcct&&rfUnitAcct(l,o.unit))||(o.unit||String(l.tenants.length+1))+'-'+sur, n=2, base=acct;
    var _k=function(a){ return String(a).toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/O/g,'0').replace(/I/g,'1'); }; acct=String(acct).trim().toUpperCase().replace(/\s+/g,''); base=acct; while(rfAcctUsed(acct,l,o.unit)) acct=base+'-'+(n++);
    return {name:o.name,unit:o.unit,plot:plot,acct:acct,rent:o.rent,paid:0,status:'overdue',due:5,phone:o.phone||'',history:[]};
  }

  /* ---- the actions. Each returns {msg} on success (and has changed something), or {ask}, {need}, {err}, {open}, {confirm} ---- */
  var A={};
  A.add_landlord=function(a){
    var name=String(a.name||'').trim(); if(!name) return {err:'What is the landlord\'s name?'};
    if(DATA.landlords.some(function(l){ return nm(l.name)===nm(name); })) return {err:'A landlord called '+name+' already exists.'};
    var plots=(Array.isArray(a.plots)?a.plots:[]).map(function(p){ return {name:String(p.name||'').trim(),houses:Number(p.houses)||0}; }).filter(function(p){ return p.name&&p.houses>=1; });
    if(!plots.length&&Number(a.units)>=1) plots=[{name:'Main plot',houses:Math.min(500,Math.round(Number(a.units)))}];
    if(!plots.length) return {need:'plots',q:'How many units does '+name+' have? You can say a number like 12, or name the plots: Sunrise Court 12, Hilltop 8'};
    var dc=(SET.commission&&SET.commission.agent!=null)?SET.commission.agent:10, dk=(SET.commission&&SET.commission.caretaker!=null)?SET.commission.caretaker:3;
    var comm=a.commission==null||a.commission===''?dc:num(a.commission), care=a.caretaker==null||a.caretaker===''?dk:num(a.caretaker);
    if(isNaN(comm)||comm<0||comm>50) return {err:'Commission should be between 0 and 50%.'};
    if(isNaN(care)||care<0||care>20) return {err:'Caretaker share should be between 0 and 20%.'};
    if(a.paybill&&!validPaybill(a.paybill)) return {err:'A Paybill number has 5 to 7 digits.'};
    var id='l'+Date.now().toString(36); plots=plots.map(function(p,i){ return {id:id+'p'+(i+1),name:p.name,houses:p.houses}; });
//#if app
    var l={id:id,name:name,phone:String(a.phone||'').trim(),plots:plots,commissionRate:comm/100,caretakerRate:care/100,expenses:[],tenants:[]}; if(a.paybill) l.paybill=String(a.paybill); if(a.email&&/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(a.email)) l.email=String(a.email).trim(); sumHouses(l);
//#else
    var l={id:id,name:name,phone:String(a.phone||'').trim(),plots:plots,commissionRate:0,caretakerRate:care/100,expenses:[],tenants:[]}; if(a.paybill) l.paybill=String(a.paybill); if(a.email&&/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(a.email)) l.email=String(a.email).trim(); sumHouses(l);
//#endif
    DATA.landlords.push(l); var g=window.rfGenUnits?rfGenUnits(l):null;
    return {msg:'Added landlord '+name+' with '+plural(l.houses,'unit')+', commission '+comm+'% and caretaker '+care+'%.'+(g&&g.added.length?' Account numbers (from the surname '+rfSur(l)+'): '+rfAcctList(g.added.map(function(u){ return u.acct; }))+'. They are in Settings > Payments.':' You can add their tenants now.')};
  };
  A.set_units=function(a){
    var r; if(typeof session!=='undefined'&&session&&session.role==='landlord'){ var own=DATA.landlords.find(function(x){ return x.id===session.landlordId; }); if(!own) return {err:'I could not find your account.'}; if(a.landlord&&a.landlord!==own.id&&nm(a.landlord)!==nm(own.name)) return {err:'You can only manage your own account numbers.'}; r={one:own}; } else r=needLl(a,'landlord');
    if(!r.one) return r; var l=r.one, cur=(l.plots||[]).reduce(function(t,p){ return t+(Number(p.houses)||0); },0);
    var n=a.add!=null&&a.add!==''?cur+Math.round(num(a.add)):(a.count!=null&&a.count!==''?Math.round(num(a.count)):cur);
    if(!(n>=1&&n<=500)) return {err:'How many units does '+l.name+' have? Say a number from 1 to 500.'};
    if(n<cur) return {err:l.name+' already has '+cur+' units on record. I will not remove units from here. Edit the plot if you really need fewer.'};
    if(!l.plots||!l.plots.length) l.plots=[{id:l.id+'p1',name:'Main plot',houses:n}]; else if(n>cur){ var lp=l.plots[l.plots.length-1]; lp.houses=(Number(lp.houses)||0)+(n-cur); }
    sumHouses(l); var g=rfGenUnits(l), tot=rfUnitRows(l).length;
    if(!g.added.length) return {msg:l.name+' has '+plural(n,'unit')+' and every unit already has an account number ('+tot+' on file). See them in Settings > Payments.'};
    return {msg:l.name+' now has '+plural(n,'unit')+'. I generated '+plural(g.added.length,'account number')+' from the surname ('+rfSur(l)+'): '+rfAcctList(g.added.map(function(u){ return u.acct; }))+'. Tenants type these when they pay. The full list is in Settings > Payments.'};
  };
  A.list_accounts=function(a){
    var r; if(typeof session!=='undefined'&&session&&session.role==='landlord'){ var own=DATA.landlords.find(function(x){ return x.id===session.landlordId; }); if(!own) return {err:'I could not find your account.'}; if(a.landlord&&a.landlord!==own.id&&nm(a.landlord)!==nm(own.name)) return {err:'You can only manage your own account numbers.'}; r={one:own}; } else r=needLl(a,'landlord');
    if(!r.one) return r; var l=r.one, rows=rfUnitRows(l);
    if(!rows.length) return {msg:l.name+' has no units yet. Tell me how many, for example "'+l.name+' has 10 units".'};
    var pb=l.paybill?' Paybill '+l.paybill+'.':'';
    return {msg:l.name+' ('+rows.length+' units):'+pb+' '+rows.slice(0,30).map(function(u){ return u.acct+(u.tenant?' ('+u.tenant+')':' (vacant)'); }).join(', ')+(rows.length>30?' … and '+(rows.length-30)+' more in Settings > Payments.':'')};
  };
  A.remove_landlord=function(a,c){
    var r=needLl(a,'landlord'); if(!r.one) return r; var l=r.one;
    if(!c) return {confirm:'Remove '+l.name+' and all '+plural(l.tenants.length,'tenant')+' with their payment history? This cannot be undone.'};
    DATA.landlords.splice(DATA.landlords.indexOf(l),1); return {msg:l.name+' has been removed.'};
  };
  A.update_landlord=function(a){
    var r=needLl(a,'landlord'); if(!r.one) return r; var l=r.one, did=[];
    if(a.name){ l.name=String(a.name).trim(); did.push('name'); }
    if(a.phone!=null&&a.phone!==''){ l.phone=String(a.phone).trim(); did.push('phone'); }
    if(a.commission!=null&&a.commission!==''){ var c=num(a.commission); if(isNaN(c)||c<0||c>50) return {err:'Commission should be between 0 and 50%.'}; l.commissionRate=c/100; did.push('commission '+c+'%'); }
    if(a.caretaker!=null&&a.caretaker!==''){ var k=num(a.caretaker); if(isNaN(k)||k<0||k>20) return {err:'Caretaker share should be between 0 and 20%.'}; l.caretakerRate=k/100; did.push('caretaker '+k+'%'); }
    if(a.paybill!=null&&a.paybill!==''){ if(!validPaybill(a.paybill)) return {err:'A Paybill number has 5 to 7 digits.'}; l.paybill=String(a.paybill); did.push('Paybill '+a.paybill); }
    if(a.email){ if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(a.email)) return {err:'That email address looks invalid.'}; l.email=String(a.email).trim(); did.push('email'); }
    if(!did.length) return {err:'What should I change for '+l.name+'? For example the commission, caretaker share, Paybill or phone.'};
    return {msg:'Updated '+l.name+': '+did.join(', ')+'.'};
  };
  A.add_plot=function(a){
    var r=needLl(a,'landlord'); if(!r.one) return r; var l=r.one, name=String(a.name||'').trim(), h=Number(a.houses)||0;
    if(!name) return {err:'What is the plot called?'}; if(h<1) return {err:'How many houses does "'+name+'" have?'};
    if(l.plots.some(function(p){ return nm(p.name)===nm(name); })) return {err:l.name+' already has a plot called '+name+'.'};
    var np={id:l.id+'p'+(l.plots.length+1)+Date.now().toString(36).slice(-3),name:name,houses:h}; var cty=rfCountyNorm(a.county); if(cty) np.county=cty; l.plots.push(np); sumHouses(l);
    return {msg:'Added plot '+name+' ('+plural(h,'house')+(cty?', '+cty+' County':'')+') to '+l.name+'.'};
  };
  A.add_tenant=function(a){
    var name=String(a.name||'').trim(); if(!name) return {err:'What is the tenant\'s name?'};
    var r=needLl(a,'landlord'); if(!r.one) return r; var l=r.one, rent=num(a.rent);
    if(isNaN(rent)||rent<=0) return {err:'What is '+name+'\'s monthly rent?'};
    var unit=String(a.unit||'').trim().toUpperCase();
    var ex=l.tenants.find(function(t){ return nm(t.name)===nm(name); });
    if(ex){ ex.rent=rent; if(a.phone) ex.phone=String(a.phone); if(unit) ex.unit=unit; ex.status=stat(Number(ex.paid)||0,rent); return {msg:name+' already existed under '+l.name+', so I updated the details.'}; }
    var t=mkTenant(l,{name:name,unit:unit,rent:rent,phone:a.phone,plot:a.plot}); l.tenants.push(t);
    return {msg:'Added '+name+' to '+l.name+(unit?', unit '+unit:'')+', rent '+K(rent)+'. Account number '+t.acct+'.'};
  };
  A.remove_tenant=function(a,c){
    var r=needTn(a,'tenant'); if(!r.one) return r;
    if(!c) return {confirm:'Remove '+r.one.name+' ('+r.l.name+', unit '+r.one.unit+') and all their payment history? This cannot be undone.'};
    r.l.tenants.splice(r.l.tenants.indexOf(r.one),1); return {msg:r.one.name+' has been removed.'};
  };
  A.update_tenant=function(a){
    var r=needTn(a,'tenant'); if(!r.one) return r; var t=r.one, did=[];
    if(a.name){ t.name=String(a.name).trim(); did.push('name'); }
    if(a.unit){ t.unit=String(a.unit).trim().toUpperCase(); did.push('unit '+t.unit); }
    if(a.rent!=null&&a.rent!==''){ var n=num(a.rent); if(isNaN(n)||n<=0) return {err:'Enter a rent amount above zero.'}; t.rent=n; t.status=stat(Number(t.paid)||0,n); did.push('rent '+K(n)); }
    if(a.phone!=null&&a.phone!==''){ t.phone=String(a.phone).trim(); did.push('phone'); }
    if(a.due!=null&&a.due!==''){ var d=num(a.due); if(isNaN(d)||d<1||d>31) return {err:'The due day should be between 1 and 31.'}; t.due=d; did.push('due day '+d); }
    if(!did.length) return {err:'What should I change for '+t.name+'? For example rent, phone, unit or due day.'};
    return {msg:'Updated '+t.name+': '+did.join(', ')+'.'};
  };
  A.record_payment=function(a){
    var r=needTn(a,'tenant'); if(!r.one) return r; var t=r.one, amt=num(a.amount);
    if(isNaN(amt)||amt<=0) return {err:'How much did '+t.name+' pay?'};
    t.paid=Math.min(Number(t.rent)||0,(Number(t.paid)||0)+amt); t.status=stat(t.paid,Number(t.rent)||0);
    return {msg:'Recorded '+K(amt)+' for '+t.name+'. Paid so far '+K(t.paid)+' of '+K(t.rent)+' ('+t.status+').'};
  };
  A.mark_paid=function(a){
    var r=needTn(a,'tenant'); if(!r.one) return r; var t=r.one; t.paid=Number(t.rent)||0; t.status='paid';
    return {msg:t.name+' is marked as paid in full ('+K(t.rent)+').'};
  };
  A.add_expense=function(a){
    var r=needLl(a,'landlord'); if(!r.one) return r; var label=String(a.label||'').trim(), amt=num(a.amount);
    if(!label) return {err:'What is the expense for? For example Water or Garbage collection.'}; if(isNaN(amt)||amt<=0) return {err:'How much was the expense?'};
    r.one.expenses.push({id:'e'+Date.now(),label:label,amount:amt,date:new Date().toISOString()}); return {msg:'Added expense '+label+' ('+K(amt)+') for '+r.one.name+'.'};
  };
  A.remove_expense=function(a){
    var r=needLl(a,'landlord'); if(!r.one) return r; var l=r.one, q=nm(a.label);
    var i=l.expenses.findIndex(function(e){ return nm(e.label)===q; }); if(i<0) i=l.expenses.findIndex(function(e){ return q&&nm(e.label).indexOf(q)>=0; });
    if(i<0) return {err:l.name+' has no expense called "'+(a.label||'')+'".'};
    var e=l.expenses.splice(i,1)[0]; return {msg:'Removed expense '+e.label+' ('+K(e.amount)+') from '+l.name+'.'};
  };
  A.set_setting=function(a){
    var k=String(a.key||'').toLowerCase(), v=a.value; SET.agency=SET.agency||{}; SET.commission=SET.commission||{agent:10,caretaker:3};
    var late=function(){ SET.agency.late=Object.assign({type:'off',value:0,grace:0},SET.agency.late||{}); return SET.agency.late; };
    var rem=function(){ SET.remind=Object.assign({on:true,before:3,repeat:3,channel:'whatsapp',tplDue:'',tplOver:'',log:{}},SET.remind||{}); return SET.remind; };
    var bool=function(x){ return x===true||/^(true|yes|on|enable|enabled|1)$/i.test(String(x)); };
    var m;
    if(k==='agency_name'){ SET.agency.name=String(v); m='Agency name is now '+v+'.'; }
    else if(k==='agency_phone'){ SET.agency.phone=String(v); m='Agency phone is now '+v+'.'; }
    else if(k==='agency_email'){ SET.agency.email=String(v); m='Agency email is now '+v+'.'; }
    else if(k==='receipt_footer'){ SET.agency.footer=String(v); m='Receipt and invoice footer updated.'; }
    else if(k==='commission_agent'){ var c=num(v); if(isNaN(c)||c<0||c>50) return {err:'Commission should be between 0 and 50%.'}; SET.commission.agent=c; m='Default agent commission is now '+c+'% (for new landlords).'; }
    else if(k==='commission_caretaker'){ var c2=num(v); if(isNaN(c2)||c2<0||c2>20) return {err:'Caretaker share should be between 0 and 20%.'}; SET.commission.caretaker=c2; m='Default caretaker share is now '+c2+'% (for new landlords).'; }
    else if(k==='late_fee_type'){ var ty=/^(off|none|no)$/i.test(v)?'off':/pct|percent|%/i.test(v)?'pct':'flat'; late().type=ty; m='Late fee: '+(ty==='off'?'switched off':ty==='pct'?'percentage of balance':'flat amount')+'.'; }
    else if(k==='late_fee_amount'){ var n=num(v); if(isNaN(n)||n<0) return {err:'Enter the late fee amount.'}; var L=late(); L.value=n; if(L.type==='off') L.type='flat'; m='Late fee amount is now '+n+(L.type==='pct'?'%':' KSh')+'.'; }
    else if(k==='late_fee_grace_days'){ var g=num(v); if(isNaN(g)||g<0) return {err:'Enter the number of grace days.'}; late().grace=g; m='Late fee grace period is now '+g+' days.'; }
    else if(k==='reminders_on'){ rem().on=bool(v); m='Reminders are '+(rem().on?'on':'off')+'.'; }
    else if(k==='reminder_channel'){ rem().channel=/sms/i.test(v)?'sms':'whatsapp'; m='Reminders will open in '+(rem().channel==='sms'?'SMS':'WhatsApp')+'.'; }
    else if(k==='reminder_days_before'){ var d=num(v); if(isNaN(d)||d<0||d>60) return {err:'Enter a number of days between 0 and 60.'}; rem().before=d; m='Reminders go out '+d+' days before the due date.'; }
    else return {err:'I do not know that setting yet. I can change: agency name, phone, email, receipt footer, default commissions, late fees, and reminders.'};
    try{ setSave(); }catch(e){} return {msg:m};
  };
  /* actions that open something instead of changing data */
  A.remind=function(a){ var r=needTn(a,'tenant'); if(!r.one) return r; if(window.rfRemind) rfRemind(r.one.acct); return {open:'Opening a reminder for '+r.one.name+'. Tap SMS or WhatsApp to send it.'}; };
  A.remind_unpaid=function(){ if(window.rfBulk) rfBulk(); return {open:'Here are the tenants who have not paid. Tap SMS or WhatsApp on each.'}; };
  A.invoice=function(a){ var r=needTn(a,'tenant'); if(!r.one) return r; if(window.rfInvoice) rfInvoice(r.one.acct); return {open:'Opening the invoice for '+r.one.name+'.'}; };
  A.invoices=function(){ if(window.rfInvoiceBulk) rfInvoiceBulk(); return {open:'Here is everyone who owes. Tap SMS or WhatsApp next to each.'}; };
  A.receipt=function(a){ var r=needTn(a,'tenant'); if(!r.one) return r; if(window.rfReceipt) rfReceipt(r.one.acct); return {open:'Opening the receipt for '+r.one.name+'.'}; };
  A.report=function(a){ var r=needLl(a,'landlord'); if(!r.one) return r; if(window.rfReport) rfReport(r.one.id); return {open:'Opening the monthly report for '+r.one.name+'. Tap Email report to send it.'}; };
  A.reports=function(){ if(window.rfReportsBulk) rfReportsBulk(); return {open:'Here are the monthly reports for every landlord.'}; };
  A.statement=function(a){ var r=needLl(a,'landlord'); if(!r.one) return r; if(window.rfStatement) rfStatement(r.one.id); return {open:'Opening the statement for '+r.one.name+'.'}; };
  A.open_landlord=function(a){ var r=needLl(a,'landlord'); if(!r.one) return r; if(typeof renderLandlordDrilldown==='function') renderLandlordDrilldown(r.one.id); return {open:'Opened '+r.one.name+'.'}; };
  A.navigate=function(a){
    var q=nm(a.page), items=[].slice.call(document.querySelectorAll('#navItems .nav-item')), it=items.find(function(n){ return nm(n.textContent)===q; })||items.find(function(n){ return q&&nm(n.textContent).indexOf(q)>=0||q.indexOf(nm(n.textContent))>=0&&nm(n.textContent); });
    if(!it) return {err:'I could not find a page called "'+(a.page||'')+'".'}; it.click(); return {open:'Opened '+it.textContent.trim()+'.'};
  };
  var MUTATES={set_units:1,add_landlord:1,remove_landlord:1,update_landlord:1,add_plot:1,add_tenant:1,remove_tenant:1,update_tenant:1,record_payment:1,mark_paid:1,add_expense:1,remove_expense:1,set_setting:1};

  /* ---- running a list of steps, with undo, questions and confirmations ---- */
  var pending=null;
  function exec(steps,i){
    i=i||0; if(i>=steps.length) return;
    var st=steps[i], fn=A[st.action];
    if(!fn){ say('I do not know how to do "'+st.action+'" yet.','bot'); return; }
    var before=JSON.stringify(DATA.landlords), beforeSet=JSON.stringify(SET), res;
    try{ res=fn(st.args||{},st.confirmed); }catch(e){ console.warn(e); say('Something went wrong doing that. Nothing was changed.','bot'); DATA.landlords=JSON.parse(before); return; }
    if(res.err){ say(res.err,'bot'); return; }
    if(res.need){ pending={step:st,slot:res.need,rest:steps.slice(i+1)}; say(res.q,'bot',[{label:'Cancel',fn:function(){ pending=null; say('Okay, cancelled.','bot'); }}]); return; }
    if(res.confirm){ say(res.confirm,'bot',[{label:'Yes, do it',fn:function(){ exec([{action:st.action,args:st.args,confirmed:true}].concat(steps.slice(i+1))); }},{label:'Cancel',fn:function(){ say('Okay, nothing changed.','bot'); }}]); return; }
    if(res.ask){ say(res.ask,'bot',res.choices.map(function(c){ return {label:c.label,fn:function(){ exec([{action:st.action,args:Object.assign({},st.args,c.patch)}].concat(steps.slice(i+1))); }}; }).concat([{label:'Cancel',fn:function(){ say('Okay, cancelled.','bot'); }}])); return; }
    if(res.open){ say(res.open,'bot'); exec(steps,i+1); return; }
    refresh();
    var undo=function(){ try{ DATA.landlords=JSON.parse(before); var s=JSON.parse(beforeSet); for(var k in s) SET[k]=s[k]; setSave(); }catch(e){} refresh(); say('Undone.','bot'); };
    say(res.msg,'bot',MUTATES[st.action]?[{label:'Undo',fn:undo}]:null);
    exec(steps,i+1);
  }

  /* ---- typed commands that need no AI ---- */
  function between(s,re){ var m=s.match(re); return m?m[1]:null; }
  function parseLandlordText(rest){
    var phone=between(rest,/\b(0[17]\d{8}|\+?254[17]\d{8})\b/), email=between(rest,/([^\s,;]+@[^\s,;]+\.[A-Za-z]{2,})/), comm=between(rest,/commission\s*(?:of|is|at|=)?\s*(\d+(?:\.\d+)?)\s*%?/i), care=between(rest,/caretaker(?:\s*(?:share|fee|commission))?\s*(?:of|is|at|=)?\s*(\d+(?:\.\d+)?)\s*%?/i), pay=between(rest,/paybill\s*(?:no\.?|number)?\s*(?:is|=|:)?\s*(\d{5,7})/i);
    var pl=rest.match(/\b(?:plots?|properties|with)\b\s*:?\s*(.+)$/i), plots=pl?parsePlots(pl[1]):[];
    var kw=rest.search(/\b(phone|tel|mobile|email|commission|caretaker|paybill|plots?|properties|with|has)\b|,|\d|\S+@/i), name=(kw>0?rest.slice(0,kw):rest).replace(/[,.:-]+$/,'').trim();
    var un=between(rest,/\b(\d{1,3})\s*(?:units?|houses?|rooms?|flats?|apartments?)\b/i); name=name.replace(/\s+(?:and|who|that|which)$/i,'').trim();
    return {name:name,phone:phone,email:email,commission:comm,caretaker:care,paybill:pay,plots:plots,units:un?+un:undefined};
  }
  function parseTyped(t){
    var m;
    if((m=t.match(/^(?:this is|here is|here's|meet|i have|i manage|i work with)\s+(?:my\s+|a\s+|the\s+)*(?:new\s+)?landlord\s*[:,-]?\s*(.+)$/i))) return [{action:'add_landlord',args:parseLandlordText(m[1])}];
    if((m=t.match(/^(?:i|we)\s+(?:now\s+)?(?:have|own|manage|got)\s+(\d{1,3})\s+(?:units?|houses?|rooms?|flats?|apartments?)\b.*$/i))) return [{action:'set_units',args:{count:m[1]}}];
    if((m=t.match(/^(?:add|create|make)\s+(\d{1,3})\s+(?:more\s+)?(?:units?|houses?|rooms?|flats?)\s+(?:to|for|on)\s+(.+)$/i))&&strictLl(m[2]).length) return [{action:'set_units',args:{landlord:strictLl(m[2])[0].id,add:m[1]}}];
    if((m=t.match(/^(?:landlord\s+)?(.+?)\s+(?:now\s+)?(?:has|have|owns|with)\s+(\d{1,3})\s+(?:units?|houses?|rooms?|flats?|apartments?)$/i))&&!/^(?:add|create|register|new)\b/i.test(m[1])&&strictLl(m[1]).length===1) return [{action:'set_units',args:{landlord:strictLl(m[1])[0].id,count:m[2]}}];
    if((m=t.match(/^(?:generate|create|make|assign|set up)\s+(?:the\s+)?(?:account numbers?|accounts?)(?:\s+(?:for|of)\s+(.+))?$/i))) return [{action:'set_units',args:m[1]?{landlord:m[1]}:{}}];
    if((m=t.match(/^(?:show|list|give me|what are|what is)\s+(?:me\s+)?(?:the\s+|my\s+|all\s+)?(?:account numbers?|accounts?)(?:\s+(?:for|of)\s+(.+))?$/i))) return [{action:'list_accounts',args:m[1]?{landlord:m[1]}:{}}];
    if((m=t.match(/^(?:add|create|register|new)\s+(?:a\s+)?(?:new\s+)?landlord\s+(.+)$/i))) return [{action:'add_landlord',args:parseLandlordText(m[1])}];
    if(/^(?:send|show|open|make|create|generate)?\s*(?:the\s+|all\s+)?(?:monthly\s+)?reports?(?:\s+(?:for\s+)?(?:all|everyone|every landlord|landlords))?$/i.test(t)&&/report/i.test(t)) return [{action:'reports',args:{}}];
    if((m=t.match(/^(?:send|show|open|make|create|generate|email)?\s*(?:me\s+)?(?:a\s+|the\s+)?(?:monthly\s+)?report\s+(?:for|to)\s+(.+)$/i))) return [{action:'report',args:{landlord:m[1]}}];
    if((m=t.match(/^(?:remove|delete)\s+(?:the\s+)?landlord\s+(.+)$/i))) return [{action:'remove_landlord',args:{landlord:m[1]}}];
    if((m=t.match(/^(?:set|change|update)\s+(.+?)(?:'s)?\s+(commission|caretaker(?:\s*share)?|paybill|phone)\s+(?:to|as|=)?\s*(.+)$/i))&&matchLl(m[1]).length){
      var f=/caretaker/i.test(m[2])?'caretaker':m[2].toLowerCase(), o={landlord:m[1]}; o[f]=m[3].replace(/%/g,'').trim(); return [{action:'update_landlord',args:o}];
    }
    if((m=t.match(/^add\s+(?:a\s+)?plot\s+(.+?)\s+(?:to|for|under)\s+(.+)$/i))){ var p=parsePlots(m[1]); if(p.length) return [{action:'add_plot',args:{landlord:m[2],name:p[0].name,houses:p[0].houses}}]; }
    if((m=t.match(/^(?:add|record|log)\s+(?:an?\s+)?expense\s+(?:of\s+)?(?:ksh\s*)?([\d,]+)\s+(?:for|on)\s+(.+?)\s+(?:to|for|at|under)\s+(.+)$/i))) return [{action:'add_expense',args:{amount:m[1],label:m[2],landlord:m[3]}}];
    if((m=t.match(/^(?:add|record|log)\s+(?:an?\s+)?expense\s+(.+?)\s+(?:of\s+)?(?:ksh\s*)?([\d,]+)\s+(?:to|for|at|under)\s+(.+)$/i))) return [{action:'add_expense',args:{label:m[1],amount:m[2],landlord:m[3]}}];
    if((m=t.match(/^(?:remove|delete)\s+(?:the\s+)?expense\s+(.+?)\s+(?:from|of|for|at)\s+(.+)$/i))) return [{action:'remove_expense',args:{label:m[1],landlord:m[2]}}];
    if((m=t.match(/^mark\s+(.+?)\s+(?:as\s+)?(?:fully\s+)?paid$/i))) return [{action:'mark_paid',args:{tenant:m[1]}}];
    if((m=t.match(/^(?:send\s+)?(?:a\s+)?remind(?:er)?\s+(?:to|for)\s+(.+)$/i))) return [{action:'remind',args:{tenant:m[1]}}];
    if(/^(?:send\s+)?(?:a\s+)?remind(?:er)?s?\s+(?:to\s+)?(?:all|everyone|unpaid|those who (?:owe|have not paid))$/i.test(t)) return [{action:'remind_unpaid',args:{}}];
    if((m=t.match(/^(?:set|change|update)\s+(?:the\s+)?(?:my\s+)?agency\s+(name|phone|email)\s+(?:to|as|=)\s+(.+)$/i))) return [{action:'set_setting',args:{key:'agency_'+m[1].toLowerCase(),value:m[2].trim()}}];
    if((m=t.match(/^(?:go to|open|show me|take me to)\s+(?:the\s+)?(overview|landlords|collections|earnings|expenses|finance|risk analysis|risk|settings)(?:\s+page)?$/i))) return [{action:'navigate',args:{page:/^risk$/i.test(m[1])?'Risk analysis':m[1]}}];
    return null;
  }
  function fillSlot(p,text){
    if(p.slot==='plots'){ var un=String(text).trim().match(/^(\d{1,3})\s*(?:units?|houses?|rooms?|flats?|apartments?)?$/i); if(un){ p.step.args.units=+un[1]; return true; } var pl=parsePlots(text); if(!pl.length) return false; p.step.args.plots=pl; return true; }
    return false;
  }

  /* ---- Groq: any other sentence becomes actions ---- */
  var VERBS=/^(please\s+|can you\s+|could you\s+|i want to\s+|i need to\s+)?(add|create|register|new|remove|delete|set|change|update|rename|record|mark|log|send|remind|invoice|increase|reduce|raise|lower|turn|switch|enable|disable|move|assign|clear)\b/i;
  /* the older built-in commands already handle these, so leave them alone */
  var OLD=/^(add|register|create)\s+(a\s+)?(new\s+)?tenant\b|^(remove|delete)\s+(the\s+)?tenant\b|^(set|change|update)\s+(the\s+)?rent\s+(for|of)\b|^(record|log|add)\s+(a\s+)?payment\b|receipts?\b/i;
  async function askGroq(text){
    var sb=window.rfSupabase?await window.rfSupabase():null; if(!sb) throw new Error('offline');
    var ctx={today:new Date().toISOString().slice(0,10),landlords:DATA.landlords.map(function(l){ return {name:l.name,plots:(l.plots||[]).map(function(p){ return p.name; })}; }),
      tenants:[]};
    DATA.landlords.forEach(function(l){ l.tenants.forEach(function(t){ if(ctx.tenants.length<300) ctx.tenants.push(t.name+'|'+t.unit+'|'+l.name); }); });
    var r=await sb.functions.invoke('extract-tenants',{body:{mode:'actions',text:text,context:ctx}});
    if(r.error) throw new Error(r.error.message||'fail');
    return r.data||{steps:[]};
  }
  var passing=false;
  async function handle(text,inp,sendBtn,echo){
    if(pending){
      if(/^(cancel|stop|never ?mind|no)$/i.test(text)){ pending=null; say('Okay, cancelled.','bot'); return true; }
      var p=pending; if(fillSlot(p,text)){ pending=null; exec([p.step].concat(p.rest)); return true; }
      pending=null;                                        /* not an answer: treat it as a new message */
    }
    var steps=parseTyped(text);
    if(steps){ var llOk=session&&session.role==='landlord'&&steps.every(function(x){ return x.action==='set_units'||x.action==='list_accounts'; }); if(!agent()&&!llOk){ say('Only the agent account can change things. You are signed in as '+(session&&session.role)+'.','bot'); return true; } exec(steps); return true; }
    if(!agent()||!VERBS.test(text)||OLD.test(text)) return false;
    var think=say('Working on it…','bot');
    try{
      var out=await askGroq(text); if(think) think.remove();
      var s=(out.steps||[]).filter(function(x){ return x&&x.action; });
      if(s.length){ exec(s); return true; }
      if(out.reply){ say(out.reply,'bot'); return true; }
    }catch(e){ if(think) think.remove(); }
    /* nothing to do: let the normal assistant answer */
    if(echo&&echo.remove) echo.remove();
    passing=true; inp.value=text; (sendBtn||$('#ai-send')).click(); passing=false; return true;
  }
  function intercept(e){
    if(passing) return;
    var inp=$('#ai-in'); if(!inp) return;
    if(e.type==='keydown'){ if(e.target!==inp||e.key!=='Enter') return; }
    else{ var b=e.target&&e.target.closest&&e.target.closest('#ai-send'); if(!b) return; }
    var text=(inp.value||'').trim(); if(!text) return;
    var willHandle=!!pending||!!parseTyped(text)||(agent()&&VERBS.test(text)&&!OLD.test(text)); if(!willHandle) return;
    e.stopImmediatePropagation(); e.preventDefault(); inp.value='';
    var echo=say(text,'me');
    handle(text,inp,$('#ai-send'),echo);
  }
  document.addEventListener('keydown',intercept,true);
  document.addEventListener('click',intercept,true);
  window.rfActions=A;
})();
