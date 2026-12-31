/* Smart actions for the chat assistant: say it the way you would say it to a person and it is done.
   "Otieno paid 5000"  "Achieng will pay 3000 on Friday"  "Mutiso cleared his rent by mpesa"  "spent 2500 on plumbing at Kamau Gardens"
   Works for agent, landlord and caretaker, each limited to their own landlords. The plain sentences work offline.
   Anything it cannot read itself goes to the AI (/api/ai-actions) which turns it into the same steps. */
(function(){
  if(window.__rfBotAct) return; window.__rfBotAct=1;
  var lastUndo=null;
  var $=function(s){ return document.querySelector(s); };
  var K=function(n){ return 'KSh '+Math.round(Number(n)||0).toLocaleString('en-KE'); };
  var nm=function(x){ return String(x||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim(); };
  var role=function(){ try{ return (session&&session.role)||''; }catch(e){ return ''; } };
  var MS=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'], DW=['sun','mon','tue','wed','thu','fri','sat'];
  var iso=function(d){ return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
  var fromIso=function(s){ var p=String(s||'').split('-'); return new Date(+p[0],(+p[1]||1)-1,+p[2]||1); };
  var nice=function(s){ var d=fromIso(s), t=new Date(); t.setHours(0,0,0,0); var n=Math.round((d-t)/864e5);
    if(n===0) return 'today'; if(n===1) return 'tomorrow'; return d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}); };

  function say(text,cls,acts){
    var box=$('#ai-msgs'); if(!box) return null; var m=document.createElement('div'); m.className='ai-m '+cls; m.textContent=text;
    if(acts&&acts.length){ acts.forEach(function(x){ if(x.label==='Undo'){ var f0=x.fn; x.fn=function(){ lastUndo=null; f0(); }; lastUndo=f0; } }); var a=document.createElement('div'); a.className='ai-acts'; acts.forEach(function(x){ var b=document.createElement('button'); b.className='ai-act'; b.textContent=x.label; b.onclick=function(){ a.remove(); x.fn(); }; a.appendChild(b); }); m.appendChild(a); }
    box.appendChild(m); box.scrollTop=box.scrollHeight; return m;
  }
  function save(){
    try{ if(window.rfSaveData) rfSaveData(); else localStorage.setItem('rf_data',JSON.stringify(DATA.landlords)); }catch(e){}
    try{ if(window.rfSyncNow) rfSyncNow(); }catch(e){}
    try{ var n=document.querySelector('#navItems .nav-item.active'); if(n) n.click(); }catch(e){}
  }

  /* ---- who the person may act on ---- */
  function scope(){
    var r=role(), L=(typeof DATA!=='undefined'&&DATA.landlords)||[];
    if(r==='agent'||r==='finance') return L;
    if(r==='landlord'||r==='caretaker') return L.filter(function(l){ return !session.landlordId||l.id===session.landlordId; });
    return [];
  }
  function allTenants(){ var o=[]; scope().forEach(function(l){ (l.tenants||[]).forEach(function(t){ o.push({t:t,l:l}); }); }); return o; }
  /* tenants named in the sentence: by first or last name, or "unit A2" */
  function findTenants(text){
    var Q=' '+nm(text)+' ', best=0, out=[];
    allTenants().forEach(function(x){
      var ws=nm(x.t.name).split(' ').filter(function(w){ return w.length>2; }), hit=ws.filter(function(w){ return Q.indexOf(' '+w+' ')>=0; }).length, s=hit*10+(hit&&hit===ws.length?5:0);
      var u=nm(x.t.unit); if(u&&new RegExp('\\b(?:unit|house|room|flat|door)\\s+'+u.replace(/[^a-z0-9 ]/g,'')+'\\b').test(Q.trim())) s=Math.max(s,12);
      if(s>best){ best=s; out=[x]; } else if(s&&s===best) out.push(x);
    });
    return out;
  }

  /* ---- reading the sentence ---- */
  function amountIn(text){
    var s=' '+text.toLowerCase()+' ';
    s=s.replace(/\b(?:unit|house|room|flat|door)\s+[a-z]?\d+[a-z]?\b/g,' ').replace(/\b\d{1,2}(?:st|nd|rd|th)\b/g,' ').replace(/\b\d{1,2}[\/.-]\d{1,2}(?:[\/.-]\d{2,4})?\b/g,' ')
         .replace(/\bin\s+\d+\s*(?:days?|weeks?|hours?|minutes?|mins?)\b/g,' ').replace(/\b\d{1,2}\s*(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/g,' ').replace(/\b0[17]\d{8}\b|\+?254\d{9}/g,' ');
    var m=s.match(/(?:ksh?s?|kes|sh|shillings?)?\s*\.?\s*(\d[\d,]*(?:\.\d+)?)\s*(k|m|thousand)?\b/);
    if(!m) return NaN; var n=parseFloat(m[1].replace(/,/g,'')); if(m[2]==='k'||m[2]==='thousand') n*=1000; if(m[2]==='m') n*=1e6; return n;
  }
  function whenIn(text){
    var s=' '+text.toLowerCase()+' ', t=new Date(); t.setHours(0,0,0,0); var d=new Date(t), m;
    if(/\b(day after tomorrow)\b/.test(s)){ d.setDate(d.getDate()+2); return iso(d); }
    if(/\btomorrow\b/.test(s)){ d.setDate(d.getDate()+1); return iso(d); }
    if(/\b(today|tonight|right now|this moment|at the moment|this very moment|shortly|later today|this (?:morning|afternoon|evening)|in a (?:few )?(?:minutes|hours?)|in an hour|now)\b/.test(s)) return iso(d);
    if((m=s.match(/\bin\s+(\d+)\s*(day|week)s?\b/))){ d.setDate(d.getDate()+(+m[1])*(m[2]==='week'?7:1)); return iso(d); }
    if((m=s.match(/\b(next\s+)?(sun|mon|tue|wed|thu|fri|sat)(?:day|sday|nesday|rsday|urday)?\b/))){ var dw=DW.indexOf(m[2]), delta=(dw-d.getDay()+7)%7; if(delta===0&&m[1]) delta=7; d.setDate(d.getDate()+delta); return iso(d); }
    if((m=s.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s*(?:of\s+)?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/))){ var x=new Date(t.getFullYear(),MS.indexOf(m[2]),+m[1]); if(x<t) x.setFullYear(x.getFullYear()+1); return iso(x); }
    if((m=s.match(/\b(\d{1,2})\/(\d{1,2})\b/))&&+m[2]<=12){ var y=new Date(t.getFullYear(),+m[2]-1,+m[1]); if(y<t) y.setFullYear(y.getFullYear()+1); return iso(y); }
    if((m=s.match(/\b(?:on|by|before|around|until)?\s*(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)\b/))){ var z=new Date(t.getFullYear(),t.getMonth(),+m[1]); if(z<t) z=new Date(t.getFullYear(),t.getMonth()+1,+m[1]); return iso(z); }
    if(/\bnext week\b/.test(s)){ d.setDate(d.getDate()+7); return iso(d); }
    if(/\bnext month\b/.test(s)) return iso(new Date(t.getFullYear(),t.getMonth()+1,1));
    if(/\b(end of (?:the |this )?month|month[- ]?end|this month|by month end)\b/.test(s)) return iso(new Date(t.getFullYear(),t.getMonth()+1,0));
    if(/\b(end of (?:the |this )?week|this week|weekend)\b/.test(s)){ d.setDate(d.getDate()+((5-d.getDay()+7)%7)); return iso(d); }
    return null;
  }
  var viaOf=function(s){ return /m-?pesa|mpesa|paybill|till/i.test(s)?'M-Pesa':/bank|cheque|transfer|equity|kcb|coop/i.test(s)?'Bank':'Cash'; };
  var QUESTION=/^\s*(who|what|which|when|where|why|how|is|are|does|do|did|can|could|should|show|list|tell me|give me|any)\b|\?\s*$/i;
  var DUEWORDS=/\b(?:due\s*(?:date|day)|next\s+(?:rent|payment|pay)\s*(?:date|day)?|payment\s*date|rent\s*date|pay\s*day|payday|(?:date|day)\s+(?:of|for)\s+(?:the\s+)?(?:next|rent)\s*(?:payment|rent)?)\b/i;
  var PROMISE=/\b(will|shall|is going to|are going to|am going to|promis(?:e|es|ed)|said (?:he|she|they)(?:'ll| will)|plans? to|agreed to|intends? to|expected to|to)\s+(?:be\s+)?(?:pay|paying|bring|send|clear|settle|deposit|come with|give)\b|\b(?:will|'ll)\s+(?:be\s+)?paid\b|\b(?:pay|pays|paying)\s+(?:on|by|tomorrow|today|tonight|next|this|in\s+\d)/i;
  var PAID=/\b(paid|has paid|have paid|just paid|had paid|cleared|settled|brought|deposited|gave me|handed|sent (?:me )?(?:the )?(?:rent|money|\d)|payed)\b|\breceived\b.*\bfrom\b|\bgot\b.*\bfrom\b|\bpayment\b.*\bfrom\b/i;
  var SPENT=/\b(spent|bought|paid for|purchased|expense)\b/i;

  /* ---- doing it ---- */
  var pending=null;
  function recordPayment(x,amt,via,note){
    var t=x.t, rent=Number(t.rent)||0, before=Number(t.paid)||0, now=Math.min(rent,before+amt);
    t.paid=now; if(before+amt>rent) t.credit=(Number(t.credit)||0)+(before+amt-rent);
    t.status=t.paid>=rent?'paid':(t.paid>0?'partial':'overdue');
    var dl=new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}), h=t.history&&t.history[0]; if(h){ h.paid=t.paid; h.status=t.status; h.date=dl; }
    t.payLog=t.payLog||[]; t.payLog.unshift({receipt:(via==='Cash'?'CASH-':via==='M-Pesa'?'MP-':'PAY-')+Date.now().toString(36).toUpperCase(),amount:amt,at:new Date().toISOString(),via:via,by:(session&&session.name)||'',note:note||''});
    try{ rfNotify({kind:'payment',text:((session&&session.name)||'Someone')+' recorded '+K(amt)+' '+via.toLowerCase()+' from '+t.name+' (unit '+t.unit+').',data:{acct:t.acct,amount:amt,via:via}}); }catch(e){}
    return t;
  }
  function can(kind){
    var r=role();
    if(r==='tenant'||!r) return 'Sign in as the agent, landlord or caretaker to do that.';
    if(kind==='rentchange'&&r!=='agent'&&r!=='landlord') return 'Only the agent or the landlord can change rent.';
    if(r==='caretaker'&&window.rfCtCan){
      if(kind==='rent'&&!rfCtCan('rent')) return 'Your landlord has not switched on rent collection for you.';
      if(kind==='expense') return 'Caretaker expenses go through the Expenses page with a photo so your landlord can approve them. Open Expenses and add it there.';
    }
    return '';
  }
  function runStep(st,done){
    var a=st.args||{}, before=JSON.stringify(DATA.landlords), undo=function(){ try{ DATA.landlords=JSON.parse(before); }catch(e){} save(); say('Undone.','bot'); };
    var act=st.action;
    if(act==='record_payment'||act==='mark_paid'||act==='promise_payment'||act==='remind'){
      var deny=can('rent'); if(deny){ say(deny,'bot'); return; }
      var hits=a._hit?[a._hit]:findTenants(a.tenant||a.name||a.text||'');
      if(!hits.length){ say('I could not find a tenant matching "'+(a.tenant||'')+'" in your list.','bot'); return; }
      if(hits.length>1){ say('Which '+(hits[0].t.name.split(' ')[0])+' do you mean?','bot',hits.slice(0,5).map(function(h){ return {label:h.t.name+' · unit '+h.t.unit+' · '+h.l.name,fn:function(){ var b=Object.assign({},a); b._hit=h; runStep({action:act,args:b},done); }}; })); return; }
      var x=hits[0], t=x.t, rent=Number(t.rent)||0, bal=Math.max(0,rent-(Number(t.paid)||0)), amt=Number(a.amount);
      if(act==='remind'){ if(window.rfRemind&&t.acct){ rfRemind(t.acct); say('Opening the reminder for '+t.name+'.','bot'); } else say('Reminders are not available here.','bot'); return; }
      if(act==='mark_paid'||(act==='record_payment'&&(a.full||isNaN(amt)||amt<=0)&&a.full!==false&&(a.full||/full|clear|settle/.test(String(a.note||'')))) ){ amt=bal; }
      if(act==='record_payment'){
        if(isNaN(amt)||amt<=0){ if(bal<=0&&(Number(t.paid)||0)>=rent&&rent>0&&!a.amount){ say(t.name+' is already fully paid for this month.','bot'); return; } pending={step:st,hit:x,slot:'amount'}; say('How much did '+t.name+' pay?','bot',[{label:'Cancel',fn:function(){ pending=null; say('Okay, cancelled.','bot'); }}]); return; }
        if(amt>Math.max(rent*3,50000)&&!st.confirmed){ say('That is '+K(amt)+' for rent of '+K(rent)+'. Record it anyway?','bot',[{label:'Yes, record it',fn:function(){ runStep({action:act,args:Object.assign({},a,{_hit:x}),confirmed:true},done); }},{label:'Cancel',fn:function(){ say('Okay, nothing changed.','bot'); }}]); return; }
        if(bal<=0&&rent>0&&!st.confirmed){ say(t.name+' has already paid the full '+K(rent)+' this month. Record '+K(amt)+' as an advance on next month anyway?','bot',[{label:'Yes, record it',fn:function(){ runStep({action:act,args:Object.assign({},a,{_hit:x}),confirmed:true},done); }},{label:'Cancel',fn:function(){ say('Okay, nothing changed.','bot'); }}]); return; }
        var via=a.via||'Cash'; recordPayment(x,amt,via,a.note);
        var p=t.promise; if(p&&!p.kept&&((Number(t.paid)||0)-(Number(p.paid0)||0)>=p.amount*.99||(Number(t.paid)||0)>=rent)) p.kept=true;
        save(); say('Recorded '+K(amt)+' '+via.toLowerCase()+' from '+t.name+' (unit '+t.unit+', '+x.l.name+'). '+(t.paid>=rent?'Rent is fully paid.':K(Math.max(0,rent-t.paid))+' is still owed.'),'bot',[{label:'Undo',fn:undo}]); if(done) done(); return;
      }
      if(act==='mark_paid'){ if(amt<=0){ say(t.name+' is already fully paid.','bot'); return; } recordPayment(x,amt,a.via||'Cash','Marked as paid in full'); save(); say(t.name+' is marked as paid in full ('+K(rent)+').','bot',[{label:'Undo',fn:undo}]); return; }
      if(act==='promise_payment'){
        var when=a.date||whenIn(a.when||'');
        if(!when){ pending={step:st,hit:x,slot:'date'}; say('When will '+t.name.split(' ')[0]+' pay?','bot',[{label:'Today',fn:function(){ pending=null; runStep({action:act,args:Object.assign({},a,{_hit:x,date:iso(new Date())})}); }},{label:'Tomorrow',fn:function(){ pending=null; var d=new Date(); d.setDate(d.getDate()+1); runStep({action:act,args:Object.assign({},a,{_hit:x,date:iso(d)})}); }},{label:'End of month',fn:function(){ pending=null; var d=new Date(); runStep({action:act,args:Object.assign({},a,{_hit:x,date:iso(new Date(d.getFullYear(),d.getMonth()+1,0))})}); }},{label:'Cancel',fn:function(){ pending=null; say('Okay, cancelled.','bot'); }}]); return; }
        if(isNaN(amt)||amt<=0) amt=bal||rent;
        t.promise={amount:Math.round(amt),date:when,note:a.note||'',at:new Date().toISOString(),by:(session&&session.name)||'',paid0:Number(t.paid)||0};
        t.promises=t.promises||[]; t.promises.unshift(Object.assign({},t.promise));
        try{ rfNotify({kind:'promise',text:((session&&session.name)||'Someone')+' logged: '+t.name+' (unit '+t.unit+') will pay '+K(amt)+' '+nice(when)+'.',data:{acct:t.acct,amount:amt,date:when}}); }catch(e){}
        save(); say('Noted. '+t.name+' will pay '+K(amt)+' '+nice(when)+'. I will list it under "who promised to pay" and it clears itself when the money is recorded.','bot',[{label:'Undo',fn:undo}]); return;
      }
    }
    if(act==='set_due'){
      var dd=can('rent'); if(dd){ say(dd,'bot'); return; }
      var hs=a._hit?[a._hit]:findTenants(a.tenant||a.name||a.text||'');
      if(!hs.length){ say('I could not find a tenant matching "'+(a.tenant||'')+'" in your list.','bot'); return; }
      if(hs.length>1){ say('Which '+(hs[0].t.name.split(' ')[0])+' do you mean?','bot',hs.slice(0,5).map(function(h){ return {label:h.t.name+' · unit '+h.t.unit+' · '+h.l.name,fn:function(){ runStep({action:act,args:Object.assign({},a,{_hit:h})},done); }}; })); return; }
      var tn=hs[0].t, dv=String(a.date||'').match(/^(\d{4})-(\d{2})-(\d{2})$/), day=a.day?+a.day:(dv?+dv[3]:NaN);
      if(!(day>=1&&day<=31)){ pending={step:st,hit:hs[0],slot:'date'}; say('Which date should '+tn.name.split(' ')[0]+' pay by? For example "the 10th".','bot',[{label:'Cancel',fn:function(){ pending=null; say('Okay, cancelled.','bot'); }}]); return; }
      var oldDue=tn.due||5; tn.due=day; tn.dueChanges=tn.dueChanges||[]; tn.dueChanges.unshift({from:oldDue,to:day,at:new Date().toISOString(),by:(session&&session.name)||''});
      var nd=new Date(); nd.setHours(0,0,0,0); var nx=new Date(nd.getFullYear(),nd.getMonth(),Math.min(day,new Date(nd.getFullYear(),nd.getMonth()+1,0).getDate())); if(nx<nd) nx=new Date(nd.getFullYear(),nd.getMonth()+1,Math.min(day,new Date(nd.getFullYear(),nd.getMonth()+2,0).getDate()));
      try{ rfNotify({kind:'due',text:((session&&session.name)||'Someone')+' set '+tn.name+' (unit '+tn.unit+') to pay by the '+day+' of each month.',data:{acct:tn.acct,day:day}}); }catch(e){}
      save(); say('Done. '+tn.name+' now pays by the '+day+(day%10===1&&day!==11?'st':day%10===2&&day!==12?'nd':day%10===3&&day!==13?'rd':'th')+' of every month (was the '+oldDue+'). Next payment date: '+nice(iso(nx))+'. For a one-off date, say "will pay on …" instead.','bot',[{label:'Undo',fn:undo}]); return;
    }
    if(act==='change_rent'){
      var dr=can('rentchange'); if(dr){ say(dr,'bot'); return; }
      var list=a._list||[]; if(!list.length){ say('I could not find who to change the rent for.','bot'); return; }
      var rows=list.map(function(x){ var cur=Number(x.t.rent)||0, nv=a.mode==='pct'?Math.round(cur*(1+a.value/100)/50)*50:(a.mode==='by'?cur+a.value:a.value); return {x:x,cur:cur,nv:Math.max(0,nv)}; });
      var owed=rows.filter(function(r){ return (Number(r.x.t.paid)||0)>=r.cur&&r.cur>0&&r.nv>r.cur; }).length;
      var go=function(){ rows.forEach(function(r){ r.x.t.rent=r.nv; var rt=r.x.t; rt.status=(Number(rt.paid)||0)>=rt.rent?'paid':((Number(rt.paid)||0)>0?'partial':'overdue'); rt.rentChanges=rt.rentChanges||[]; rt.rentChanges.unshift({from:r.cur,to:r.nv,at:new Date().toISOString(),by:(session&&session.name)||''}); }); save(); say('Rent updated for '+rows.length+' tenant'+(rows.length>1?'s':'')+'.','bot',[{label:'Undo',fn:undo}]); };
      say((rows.length===1?rows[0].x.t.name+': '+K(rows[0].cur)+' → '+K(rows[0].nv):rows.length+' tenants, e.g. '+rows[0].x.t.name+' '+K(rows[0].cur)+' → '+K(rows[0].nv))+'.'+(owed?' '+owed+' of them already paid this month and will show the difference as owed.':'')+' Apply it?','bot',[{label:'Yes, change rent',fn:go},{label:'Cancel',fn:function(){ say('Okay, nothing changed.','bot'); }}]); return;
    }
    if(act==='bulk_remind'){ if(window.rfBulk){ say('Opening reminders for everyone who has not paid. Check the list and send.','bot'); rfBulk(); } else say('Bulk reminders are not available here.','bot'); return; }
    if(act==='invoice'){
      if(a._hit||a.tenant){ var iv=a._hit||findTenants(a.tenant)[0]; if(iv&&window.rfInvoice){ say('Opening the invoice for '+iv.t.name.replace(/\.$/,'')+'.','bot'); rfInvoice(iv.t.acct); return; } }
      if(window.rfInvoiceBulk){ say('Opening invoices for everyone who owes rent.','bot'); rfInvoiceBulk(); return; }
      say('Invoices are not available here.','bot'); return;
    }
    if(act==='add_expense'){
      var d2=can('expense'); if(d2){ say(d2,'bot'); return; }
      var Ls=scope(), l=a._l||null, q=nm(a.landlord||a.plot||a.text||'');
      if(!l){ var m=Ls.filter(function(x){ return q&&(nm(x.name).indexOf(q)>=0||(x.plots||[]).some(function(p){ return q.indexOf(nm(p.name))>=0&&nm(p.name); })); }); if(!m.length&&q) m=Ls.filter(function(x){ return nm(x.name).split(' ').some(function(w){ return w.length>2&&(' '+q+' ').indexOf(' '+w+' ')>=0; })||(x.plots||[]).some(function(p){ return nm(p.name)&&(' '+q+' ').indexOf(' '+nm(p.name)+' ')>=0; }); });
        if(m.length===1) l=m[0]; else if(Ls.length===1) l=Ls[0]; else { say('Which landlord is the '+(a.label||'expense')+' for?','bot',(m.length?m:Ls).slice(0,6).map(function(x){ return {label:x.name,fn:function(){ runStep({action:act,args:Object.assign({},a,{_l:x})}); }}; })); return; } }
      var amt2=Number(a.amount), label=String(a.label||'').trim()||'Expense';
      if(isNaN(amt2)||amt2<=0){ say('How much was the '+label.toLowerCase()+'?','bot'); return; }
      l.expenses=l.expenses||[]; l.expenses.push({id:'e'+Date.now(),label:label.charAt(0).toUpperCase()+label.slice(1),amount:Math.round(amt2),date:new Date().toISOString()});
      save(); say('Added expense '+label+' ('+K(amt2)+') for '+l.name+'.','bot',[{label:'Undo',fn:undo}]); return;
    }
    say('I do not know how to do that yet.','bot');
  }

  /* ---- listing promises ---- */
  function promiseList(){
    var rows=[], today=iso(new Date());
    allTenants().forEach(function(x){ var p=x.t.promise; if(!p||p.kept) return; var rent=Number(x.t.rent)||0; if((Number(x.t.paid)||0)-(Number(p.paid0)||0)>=p.amount*.99||(Number(x.t.paid)||0)>=rent){ p.kept=true; return; } rows.push({x:x,p:p}); });
    rows.sort(function(a,b){ return a.p.date<b.p.date?-1:1; });
    if(!rows.length) return 'Nobody has an open promise to pay right now. Tell me things like "Otieno will pay 3000 on Friday" and I will keep track.';
    return 'Promised payments ('+rows.length+'):\n'+rows.slice(0,12).map(function(r){ return '• '+r.x.t.name+' (unit '+r.x.t.unit+') '+K(r.p.amount)+' '+nice(r.p.date)+(r.p.date<today?' — overdue, not paid yet':''); }).join('\n');
  }

  /* ---- numbers about money, straight from the data ---- */
  function bal(x){ return Math.max(0,(Number(x.t.rent)||0)-(Number(x.t.paid)||0)); }
  function insights(q){
    var T=allTenants(); if(!T.length) return null;
    var l=q.toLowerCase(), top=l.match(/\btop\s+(\d+)/);
    if(/\b(owe|owes|owing|arrears|behind|unpaid|debtors?)\b/.test(l)&&/\b(most|biggest|highest|largest|top|worst)\b/.test(l)){
      var n=top?Math.min(15,+top[1]):5, rows=T.filter(function(x){ return bal(x)>0; }).sort(function(a,b){ return bal(b)-bal(a); }).slice(0,n);
      if(!rows.length) return 'Nobody owes anything right now. Every tenant is paid up.';
      var tot=T.reduce(function(s,x){ return s+bal(x); },0);
      return 'Biggest balances ('+K(tot)+' owed in total):\n'+rows.map(function(x,i){ return (i+1)+'. '+x.t.name+' (unit '+x.t.unit+', '+x.l.name+') '+K(bal(x)); }).join('\n');
    }
    if(/\b(collection|collected|collecting)\b/.test(l)&&/\b(rate|percent|%|so far|this month|how much|total)\b/.test(l)||/\bhow much (rent )?(have we|has been|did we|have i|did i) (collect|receiv|got)/.test(l)){
      var exp=T.reduce(function(s,x){ return s+(Number(x.t.rent)||0); },0), got=T.reduce(function(s,x){ return s+Math.min(Number(x.t.rent)||0,Number(x.t.paid)||0); },0);
      var by=scope().map(function(L){ var e=0,g=0; (L.tenants||[]).forEach(function(t){ e+=Number(t.rent)||0; g+=Math.min(Number(t.rent)||0,Number(t.paid)||0); }); return {n:L.name,e:e,g:g}; }).filter(function(r){ return r.e>0; }).sort(function(a,b){ return a.g/a.e-b.g/b.e; });
      return 'Collected '+K(got)+' of '+K(exp)+' this month ('+(exp?Math.round(got/exp*100):0)+'%).'+(by.length>1?'\nLowest: '+by.slice(0,3).map(function(r){ return r.n+' '+Math.round(r.g/r.e*100)+'%'; }).join(', ')+'.':'');
    }
    if(/\b(expect|expected|forecast|coming in|incoming|due)\b/.test(l)&&/\b(week|7 days|seven days|soon|today|tomorrow)\b/.test(l)&&/\b(money|payments?|rent|income|collect|how much|cash)\b/.test(l)){
      var end=new Date(); end.setDate(end.getDate()+7); var e7=iso(end), sum=0, rows2=[];
      T.forEach(function(x){ var p=x.t.promise; if(p&&!p.kept&&p.date<=e7){ sum+=p.amount; rows2.push(x.t.name+' '+K(p.amount)+' '+nice(p.date)); } });
      var owing=T.reduce(function(s,x){ return s+bal(x); },0);
      return rows2.length?'Promised in the next 7 days: '+K(sum)+' from '+rows2.length+' tenant'+(rows2.length>1?'s':'')+' ('+rows2.slice(0,6).join('; ')+'). Total still owed: '+K(owing)+'.':'Nobody has promised money for the next 7 days. Total still owed: '+K(owing)+'.';
    }
    return null;
  }

  /* ---- what the sentence means ---- */
  function parse(text){
    var t=text.trim(); if(!t) return null;
    if(role()&&role()!=='tenant'){ var ins0=insights(t); if(ins0) return {say:ins0}; }
    if(role()&&role()!=='tenant'&&window.rfDateReqs){
      if(/\b(date|day|time)\s+requests?\b|\brequests?\b.*\b(pay date|payment date|pay later)|\bwho (?:asked|wants?|requested)\b.*\bpay\b.*\b(later|another|different|date|day)/i.test(t)&&!/\b(accept|approve|decline|reject|refuse)\b/i.test(t)) return {dr:'list'};
      var dm=t.match(/^(?:please\s+)?(accept|approve|ok|okay|allow|decline|reject|refuse|deny)\b/i);
      if(dm&&/\b(date|request|pay(?:ment)?|later|ask)/i.test(t)){ var dh=findTenants(t); return {dr:/^(accept|approve|ok|okay|allow)/i.test(dm[1])?'accept':'decline',hits:dh,all:/\b(all|everyone|everybody)\b/i.test(t)}; }
    }
    if(QUESTION.test(t)&&!/^(who|which)\b.*(promis|will pay|expected)/i.test(t)) return null;
    if(/^(undo|undo that|undo it|revert|revert that|take it back)\W*$/i.test(t)) return {undo:true};
    if(/\b(remind|chase|nudge|text|sms|message)\b/i.test(t)&&/\b(everyone|everybody|all|those|anyone|tenants|people)\b/i.test(t)&&/\b(owe|owing|unpaid|not paid|haven.?t paid|hasn.?t paid|late|overdue|arrears|behind|pending)\b/i.test(t)&&role()!=='tenant') return {action:'bulk_remind',args:{}};
    if(/\binvoice/i.test(t)&&/\b(send|create|make|generate|prepare|print|give|issue|bill|raise)\b/i.test(t)&&role()!=='tenant'){ var ih=findTenants(t); if(ih.length===1) return {action:'invoice',args:{_hit:ih[0]}}; if(!ih.length&&/\b(everyone|everybody|all|those|owing|unpaid|tenants)\b/i.test(t)) return {action:'invoice',args:{}}; }
    if(/\b(remind|nudge|chase)\b/i.test(t)&&role()!=='tenant'){ var rh=findTenants(t); if(rh.length===1) return {action:'remind',args:{tenant:t,_hits:rh}}; }
    var rc=t.match(/\b(raise|increase|hike|reduce|lower|decrease|cut|set|change|update|make|put)\b.*\brent\b|\brent\b.*\b(up|down|increase|raise|reduce|lower)\b/i);
    if(rc&&role()!=='tenant'){
      var pct=t.match(/(\d+(?:\.\d+)?)\s*(?:%|percent|per cent)/i), neg=/\b(reduce|lower|decrease|cut|down|drop|less)\b/i.test(t), mode,val;
      if(pct){ mode='pct'; val=parseFloat(pct[1])*(neg?-1:1); }
      else { var am=amountIn(t); if(isNaN(am)) return null; if(/\b(by|with|plus|minus)\s+(?:ksh?s?|kes)?\s*\d/i.test(t)){ mode='by'; val=am*(neg?-1:1); } else { mode='to'; val=am; } }
      var who=findTenants(t), list, q=nm(t), pl=[];
      scope().forEach(function(L){ (L.plots||[]).forEach(function(p){ if(nm(p.name)&&(' '+q+' ').indexOf(' '+nm(p.name)+' ')>=0) pl.push({L:L,p:p}); }); });
      if(pl.length){ list=[]; pl.forEach(function(x){ (x.L.tenants||[]).forEach(function(tn){ if(tn.plot===x.p.id) list.push({t:tn,l:x.L}); }); }); }
      else if(who.length===1) list=who;
      else if(!who.length&&mode!=='to'&&/\b(all|every|everyone|everybody|tenants|all rents)\b/i.test(t)) list=allTenants();
      if(list&&list.length&&!(mode==='to'&&list.length>1)) return {action:'change_rent',args:{mode:mode,value:val,_list:list}};
    }
    if(/^(who|which)\b.*\b(promis|will pay|expected|said (?:they|he|she))/i.test(t)||/^(?:show|list)\b.*\bpromis/i.test(t)) return {list:true};
    if(SPENT.test(t)&&!PAID.test(t)&&!PROMISE.test(t)&&!isNaN(amountIn(t))&&/\b(spent|bought|purchased|expense|paid for)\b/i.test(t)){
      var lb=(t.match(/\b(?:on|for)\s+(?:the\s+|a\s+|some\s+)?(.+?)(?:\s+(?:at|in|to|under)\s+.+)?$/i)||[])[1]||'';
      lb=lb.replace(/\b(?:ksh?s?|kes)?\s*\d[\d,]*k?\b/ig,'').replace(/\s+/g,' ').trim();
      return {action:'add_expense',args:{amount:amountIn(t),label:lb||'Expense',text:t}};
    }
    var hits=findTenants(t);
    if(hits.length&&DUEWORDS.test(t)&&whenIn(t)) return {action:'set_due',args:{tenant:t,date:whenIn(t),_hits:hits}};
    if(PROMISE.test(t)&&!/\bpaid\b/i.test(t.replace(/will be paid|to be paid/ig,''))&&hits.length)
      return {action:'promise_payment',args:{tenant:t,amount:amountIn(t),when:t,note:'',_hits:hits}};
    if(PAID.test(t)&&hits.length){
      var full=/\b(in full|fully|full rent|whole rent|all of (?:the )?rent|cleared|settled|the rent|his rent|her rent|their rent)\b/i.test(t), amt=amountIn(t);
      if(isNaN(amt)&&!full) return {action:'record_payment',args:{tenant:t,amount:NaN,via:viaOf(t),_hits:hits}};
      return {action:'record_payment',args:{tenant:t,amount:amt,via:viaOf(t),full:isNaN(amt)&&full,_hits:hits}};
    }
    return null;
  }

  function parseMulti(text){
    var parts=text.split(/\s*(?:;|\bthen\b|\band also\b|\bplus\b|\band\b(?=\s+[A-Za-z]+\s+(?:paid|will|promised|cleared|settled|brought|has|is|spent)))\s*/i).map(function(s){ return s.trim(); }).filter(Boolean);
    if(parts.length<2||parts.length>6) return null;
    var out=[]; for(var i=0;i<parts.length;i++){ var r=parse(parts[i]); if(!r||!r.action||r.action==='bulk_remind'||r.action==='invoice'||r.action==='change_rent'||r.action==='remind') return null; out.push(r); }
    return out;
  }
  /* ---- the AI route for sentences it could not read itself ---- */
  async function askAI(text){
    if(!window.rfApi) throw new Error('no ai');
    var T=allTenants().slice(0,300).map(function(x){ return x.t.name+'|'+x.t.unit+'|'+x.l.name+'|rent '+(x.t.rent||0)+'|paid '+(x.t.paid||0); });
    var now=new Date(), r=await window.rfApi('ai-actions',{body:{text:text,role:role(),today:iso(now),weekday:DW[now.getDay()],tenants:T,landlords:scope().map(function(l){ return l.name; })}});
    if(r.error||!r.data) throw new Error('ai');
    return r.data;
  }
  /* ---- tenants asking for a payment date ---- */
  async function drHandle(r){
    var why=can('rent'); if(why){ say(why,'bot'); return; }
    var rows=await rfDateReqs.list('pending'); var mine=allTenants().map(function(x){ return String(x.t.acct); });
    rows=rows.filter(function(x){ return mine.indexOf(String(x.acct))>=0; });
    if(r.dr==='list'){
      if(!rows.length){ say('No tenant is waiting for a reply about a payment date.','bot'); return; }
      say(rows.length+' payment date request'+(rows.length>1?'s':'')+': '+rows.slice(0,8).map(function(x){ return x.name+' (unit '+x.unit+') wants to pay '+rfDateReqs.nice(x.req_date)+(x.note?' ("'+x.note+'")':''); }).join('; ')+'. Say "accept Name" or "decline Name".','bot'); return;
    }
    var pick=r.all?rows:rows.filter(function(x){ return r.hits.some(function(h){ return String(h.t.acct)===String(x.acct); }); });
    if(!pick.length){ say(rows.length?'I could not tell which tenant. Say it with their name, for example "accept '+rows[0].name.split(' ')[0]+'".':'No tenant is waiting for a reply about a payment date.','bot'); return; }
    var ok=r.dr==='accept', done=[];
    for(var i=0;i<pick.length;i++){ var x=pick[i], res=await rfDateReqs.decide(x.id,ok,''); if(res.error){ say(res.error,'bot'); continue; } done.push(x.name+' '+rfDateReqs.nice(x.req_date)); }
    if(done.length) say((ok?'Accepted: ':'Declined: ')+done.join('; ')+'. The tenant sees the answer in their app'+(ok?' and I saved it as a promise to pay.':'.'),'bot');
  }
  var passing=false;
  function passThrough(inp,text){ passing=true; inp.value=text; ($('#ai-send')||{click(){}}).click(); passing=false; }
  async function handle(text,inp,echo){
    if(pending){
      if(/^(cancel|stop|never ?mind|no)$/i.test(text)){ pending=null; say('Okay, cancelled.','bot'); return; }
      var p=pending, st=p.step;
      if(p.slot==='amount'){ var n=amountIn(text); if(!isNaN(n)&&n>0){ pending=null; runStep({action:st.action,args:Object.assign({},st.args,{amount:n,full:false,_hit:p.hit})}); return; } }
      if(p.slot==='date'){ var dd=whenIn(text); if(dd){ pending=null; runStep({action:st.action,args:Object.assign({},st.args,{date:dd,_hit:p.hit})}); return; } }
      pending=null;
    }
    var multi=parseMulti(text);
    if(multi){ multi.forEach(function(m){ var a2=m.args; a2._hit=(a2._hits&&a2._hits.length===1)?a2._hits[0]:null; runStep({action:m.action,args:a2}); }); return; }
    var r=parse(text);
    if(r&&r.undo){ if(lastUndo){ var u=lastUndo; lastUndo=null; u(); } else say('There is nothing to undo.','bot'); return; }
    if(r&&r.say){ say(r.say,'bot'); return; }
    if(r&&r.list){ say(promiseList(),'bot'); return; }
    if(r&&r.dr){ drHandle(r); return; }
    if(r){
      var a=r.args; a._hit=(a._hits&&a._hits.length===1)?a._hits[0]:null; if(a._hits&&a._hits.length>1) a.tenant=text;
      if(r.action==='add_expense'&&a.label) a.label=a.label.replace(/^(?:the|a|an)\s+/i,'');
      runStep({action:r.action,args:a}); return;
    }
    /* not a plain sentence: let the AI read it, but only when it is about money or tenants in this person's list */
    var about=findTenants(text).length||/\b(expense|spent|rent|paid|pay|promis|arrears|owes?|due)\b/i.test(text);
    if(about&&!QUESTION.test(text)&&window.rfApi){
      var think=say('Working on it…','bot');
      try{
        var out=await askAI(text); if(think) think.remove();
        var steps=(out.steps||[]).filter(function(s){ return s&&/^(record_payment|mark_paid|promise_payment|set_due|add_expense|remind)$/.test(s.action); });
        if(steps.length){ steps.forEach(function(s){ runStep(s); }); return; }
        if(out.reply){ say(out.reply,'bot'); return; }
      }catch(e){ if(think) think.remove(); }
    }
    if(echo&&echo.remove) echo.remove();
    passThrough(inp,text);
  }
  function wants(text){
    if(!role()||role()==='tenant') return false;
    if(pending) return true;
    var r=null; try{ r=parse(text)||parseMulti(text); }catch(e){}
    return !!r;
  }
  function intercept(e){
    if(passing) return;
    var inp=$('#ai-in'); if(!inp) return;
    if(e.type==='keydown'){ if(e.target!==inp||e.key!=='Enter') return; }
    else{ var b=e.target&&e.target.closest&&e.target.closest('#ai-send'); if(!b) return; }
    var text=(inp.value||'').trim(); if(!text) return;
    var aiOk=false; try{ aiOk=role()&&role()!=='tenant'&&window.rfApi&&!/^(who|what|which|when|where|why|how|is|are|does|do|did|can|could|should|show|list|tell me|give me|any|go to|open|take me)\b|\?\s*$/i.test(text)&&(findTenants(text).length>0); }catch(e2){}
    if(!wants(text)&&!aiOk) return;
    e.stopImmediatePropagation(); e.preventDefault(); inp.value='';
    var echo=say(text,'me'); handle(text,inp,echo);
  }
  document.addEventListener('keydown',intercept,true);
  document.addEventListener('click',intercept,true);
  /* when the assistant opens, mention promises that are due today or overdue (once per day) */
  document.addEventListener('click',function(e){
    var b=e.target&&e.target.closest&&e.target.closest('#ai-fab'); if(!b||!role()||role()==='tenant') return;
    setTimeout(function(){
      try{
        var key='rf_botnudge_'+iso(new Date())+'_'+((session&&(session.landlordId||session.name))||''); if(localStorage.getItem(key)) return;
        var today=iso(new Date()), due=[]; allTenants().forEach(function(x){ var p=x.t.promise; if(!p||p.kept) return; if((Number(x.t.paid)||0)-(Number(p.paid0)||0)>=p.amount*.99||(Number(x.t.paid)||0)>=(Number(x.t.rent)||0)){ p.kept=true; return; } if(p.date<=today) due.push({x:x,p:p}); });
        if(!due.length||!$('#ai-msgs')) return; localStorage.setItem(key,'1');
        say(due.length+' promised payment'+(due.length>1?'s are':' is')+' due or overdue: '+due.slice(0,4).map(function(d){ return d.x.t.name+' '+K(d.p.amount)+(d.p.date<today?' (was '+nice(d.p.date)+')':' (today)'); }).join('; ')+'. Tell me when the money arrives, e.g. "'+due[0].x.t.name.split(' ')[0]+' paid '+Math.round(due[0].p.amount)+'", or I can remind them.','bot');
      }catch(e2){}
    },900);
  },true);
  window.rfBotAct={parse:parse,when:whenIn,amount:amountIn,promises:promiseList};
})();
