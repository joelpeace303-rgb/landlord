(function(){
  if(window.__rfBotPlus) return; window.__rfBotPlus=1;
  var MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], ML=['January','February','March','April','May','June','July','August','September','October','November','December'];
  var money=function(n){ return 'KSh '+Math.round(Number(n)||0).toLocaleString('en-KE'); };
  var role=function(){ try{ return (session&&session.role)||''; }catch(e){ return ''; } };
  var ord=function(n){ n=+n||1; var s=['th','st','nd','rd'], v=n%100; return n+(s[(v-20)%10]||s[v]||s[0]); };
  var act=function(label,fn){ return {label:label,fn:fn}; };
  var ask=function(t){ return function(){ try{ window.__ai.send(t); }catch(e){} }; };

  /* ---- reach the tenant / caretaker screens inside the portal ---- */
  function rsFrame(w,d){ d=d||0; if(d>4) return null; try{ if(typeof w.switchTab==='function'&&w.document.getElementById('tab-bills')) return w; for(var i=0;i<w.frames.length;i++){ var r=rsFrame(w.frames[i],d+1); if(r) return r; } }catch(e){} return null; }
  function goTab(tab){ var f=rsFrame(window); if(!f) return false; try{ f.switchTab(tab); return true; }catch(e){ return false; } }

  /* ---- the signed-in tenant's own record, and nobody else's ---- */
  function me(){
    try{
      var a=session&&session.demoAcct; if(!a) return null;
      var Ls=DATA.landlords||[];
      for(var i=0;i<Ls.length;i++){ var t=(Ls[i].tenants||[]).filter(function(x){ return String(x.acct)===String(a); })[0]; if(t) return {L:Ls[i],t:t}; }
    }catch(e){} return null;
  }
  function ctName(L){ try{ var a=(accounts||[]).filter(function(x){ return x.role==='caretaker'&&x.landlordId===L.id; })[0]; return (a&&a.name)||L.caretakerName||''; }catch(e){ return L.caretakerName||''; } }
  function figures(t){
    var now=new Date(), label=MN[now.getMonth()]+' '+now.getFullYear(), h=t.history||[];
    var older=(h[0]&&h[0].month===label?h.slice(1):h).slice(0,12), prior=0, n=0;
    older.forEach(function(m){ var s=Math.max(0,(+m.due||0)-(+m.paid||0)); if(s>0){ prior+=s; n++; } });
    var rent=+t.rent||0, paid=+t.paid||0, bal=Math.max(0,rent-paid), due=+t.due||5;
    return {rent:rent,paid:paid,bal:bal,due:due,prior:prior,priorN:n,total:bal+prior,pct:rent?Math.min(100,Math.round(paid/rent*100)):0,month:ML[now.getMonth()],next:ML[(now.getMonth()+1)%12],day:now.getDate(),h:h,older:older};
  }
  function dueLine(f){
    if(f.bal<=0) return 'Your next rent is due on the '+ord(f.due)+' of '+f.next+'.';
    var late=f.day-f.due; return late>0?'It was due on the '+ord(f.due)+', so it is '+late+' day'+(late===1?'':'s')+' late.':late===0?'It is due today.':'It is due on the '+ord(f.due)+', in '+(-late)+' day'+(late===-1?'':'s')+'.';
  }
  function monthsViz(f){
    var rows=f.h.slice(0,6).reverse().map(function(m){ var d=+m.due||0, p=d?Math.min(100,Math.round((+m.paid||0)*100/d)):0; return {l:String(m.month).slice(0,3),p:p,c:m.status==='paid'?'#5ED3A8':m.status==='partial'?'#F0B45A':'#FF7A6B'}; });
    return rows.length?{type:'months',rows:rows}:undefined;
  }

  function tenantBot(raw){
    var q=' '+String(raw||'').toLowerCase().replace(/[^a-z0-9\s']/g,' ').replace(/\s+/g,' ').trim()+' ';
    var has=function(r){ return r.test(q); }, M=me();
    var first=String((M&&M.t.name)||(session&&session.name)||'').trim().split(/\s+/)[0];
    var T=function(text,extra){ return Object.assign({title:'',text:text},extra||{}); };
    var openBills=act('Open Bills',function(){ goTab('bills'); }), openPay=act('Pay via M-Pesa',function(){ goTab('bills'); });

    if(has(/ (thanks|thank you|asante|cheers) /)) return T('You are welcome'+(first?', '+first:'')+'. I am here whenever you need me.');
    if(!M){
      if(has(/ (hi|hello|hey|habari|mambo|niaje|good (morning|afternoon|evening)) /)) return T('Hello'+(first?' '+first:'')+'. Open Bills to see your rent, or ask me how to pay.',{actions:[openBills]});
      return T('I can only talk about your own rent and unit. Open Bills for your balance, Payment History for receipts, or Support to report an issue.',{actions:[openBills,act('Payment history',function(){ goTab('history'); }),act('Support',function(){ goTab('support'); })]});
    }
    var t=M.t, L=M.L, f=figures(t), ct=ctName(L);
    var cheer=has(/ (hi|hello|hey|habari|mambo|niaje|sup|morning|afternoon|evening) /)&&q.trim().split(' ').length<=4;

    /* never show anyone else's data */
    if(has(/ (other tenants?|neighbou?rs?|everyone|everybody|all tenants|who hasn t|who has not|landlords? (income|earnings)|commission|portfolio|all units|other units|estate expenses|total collected|collections?) /))
      return T('I can only share details about your own unit. For anything else, please contact your agency or caretaker.',{actions:[act('Contacts',ask('who is my caretaker'))]});

    var nav=q.match(/ (take me to|go to|open|show me|switch to|bring up) (?:the |my )?(home|bills?|payments?|history|payment history|receipts?|support|maintenance|settings|profile) /);
    if(nav){ var w=nav[2], tab=/bill/.test(w)?'bills':/pay|hist|receipt/.test(w)?'history':/support|maint/.test(w)?'support':/setting|profile/.test(w)?'settings':'home'; if(goTab(tab)) return T('Opening '+(tab==='history'?'Payment History':tab.charAt(0).toUpperCase()+tab.slice(1))+'.'); }

    if(cheer) return T('Hello '+first+'. '+(f.bal>0?'You have '+money(f.bal)+' left to pay for '+f.month+'. '+dueLine(f):'You are fully paid for '+f.month+'. '+dueLine(f))+' What would you like to know?',{actions:f.bal>0?[openPay,act('How do I pay?',ask('how do i pay'))]:[act('My payments',ask('my payments'))]});

    if(has(/ (how (do|can|to) i pay|how to pay|how do i send|pay(ing)? (my )?rent|paybill|pay bill|account (number|no)|till|lipa|mpesa|m pesa|pay now|make (a )?payment) /)&&!has(/ (did|have) i paid /)){
      var amt=f.bal>0?f.bal:f.rent, pb=L.paybill||'';
      return T(pb?'To pay by M-Pesa: open Lipa na M-Pesa, choose Paybill, enter business number '+pb+' and account number '+t.acct+', then amount '+money(amt)+'. You can also tap Pay on the Bills page to get a prompt on your phone.':'Your account number is '+t.acct+'. Your agent has not added a Paybill number yet. You can still use the Pay button on the Bills page for an M-Pesa prompt.',
        {viz:pb?{type:'bars',rows:[{l:'Paybill',v:pb,p:100,c:'#5ED3A8'},{l:'Account',v:t.acct,p:100,c:'#6f9bff'},{l:'Amount',v:money(amt),p:100,c:'#F0B45A'}]}:undefined,actions:[openPay]});
    }
    if(has(/ (maintenance|repair|fix|leak\w*|broken|burst|blocked|no water|no power|blackout|not working|faulty|noise|noisy|rats?|cockroach\w*|plumb\w*|electric\w*|issue|problem|complain\w*|report) /)&&!has(/ (rent|owe|balance|paid|pay) /))
      return T('Sorry about that'+(first?', '+first:'')+'. Describe it on the Support page and it goes to your caretaker'+(ct?' ('+ct+')':'')+' with a ticket you can track.',{actions:[act('Report an issue',function(){ goTab('support'); })].concat(L.caretakerPhone?[act('Call caretaker',function(){ location.href='tel:'+String(L.caretakerPhone).replace(/[^\d+]/g,''); })]:[])});
    if(has(/ (caretaker|care taker|landlord|agent|agency|manager|contact|call|phone number|who looks after|msimamizi|mwenye nyumba) /)){
      var rows=[]; if(ct) rows.push({l:'Caretaker',v:ct,p:100,c:'#5ED3A8'}); if(L.name) rows.push({l:'Landlord',v:L.name,p:100,c:'#6f9bff'});
      return T((ct?'Your caretaker is '+ct+'. ':'No caretaker has been assigned yet. ')+(L.name?'Your landlord is '+L.name+'.':''),{viz:rows.length?{type:'bars',rows:rows}:undefined,actions:(L.caretakerPhone&&ct?[act('Call '+ct.split(' ')[0],function(){ location.href='tel:'+String(L.caretakerPhone).replace(/[^\d+]/g,''); })]:[]).concat([act('Report an issue',function(){ goTab('support'); })])});
    }
    if(has(/ (deposit|refund) /)){
      var d=t.deposit||{}, amt2=+d.amount||0;
      return T(amt2>0?'Your deposit is '+money(amt2)+(d.paidOn?', paid on '+d.paidOn:'')+'. It is held until you move out and is refunded after any damage or unpaid rent is taken off.':'There is no deposit recorded for your unit yet. If you paid one, please tell your agency or caretaker so it can be added.');
    }
    if(has(/ (receipt|receipts|history|statement|payments?|paid|last payment|recent|transactions?) /)&&!has(/ (owe|left|remaining|balance|debt|arrears|unpaid|how much do i) /)){
      var pays=f.h.filter(function(m){ return +m.paid>0; }).slice(0,3);
      var cur=f.paid>0?'This month you have paid '+money(f.paid)+' of '+money(f.rent)+' ('+f.pct+'%). ':'You have not paid anything for '+f.month+' yet. ';
      return T(cur+(pays.length?'Your latest payments: '+pays.map(function(m){ return m.month+(m.date?' ('+m.date+')':'')+' '+money(m.paid); }).join(', ')+'.':'No earlier payments are on record.'),{viz:monthsViz(f),actions:[act('Payment history',function(){ goTab('history'); })]});
    }
    if(has(/ (due|deadline|when|date|late) /)&&!has(/ (owe|balance|debt|how much) /))
      return T(dueLine(f)+(f.bal>0?' You still need to pay '+money(f.bal)+'.':' You are paid up for '+f.month+'.'),{actions:f.bal>0?[openPay]:[]});
    if(has(/ (owe|debt|balance|remaining|left|arrears|outstanding|unpaid|pending|how much|total|clear|cleared|rent) /)){
      var txt=f.bal<=0?'You are fully paid for '+f.month+'. Rent is '+money(f.rent)+' and you have paid '+money(f.paid)+'. '+dueLine(f):'You still need to pay '+money(f.bal)+' for '+f.month+'. Rent is '+money(f.rent)+' and you have paid '+money(f.paid)+' so far. '+dueLine(f);
      if(f.prior>0) txt+=' Earlier months still show '+money(f.prior)+' unpaid ('+f.priorN+' month'+(f.priorN===1?'':'s')+'), so your total is '+money(f.total)+'.';
      return T(txt,{viz:{type:'bars',rows:[{l:'Paid',v:money(f.paid),p:Math.max(2,f.pct),c:'#5ED3A8'},{l:'Left this month',v:money(f.bal),p:Math.max(2,100-f.pct),c:'#F0B45A'}].concat(f.prior>0?[{l:'Earlier months',v:money(f.prior),p:Math.max(2,Math.min(100,Math.round(f.prior/(f.rent||1)*100))),c:'#FF7A6B'}]:[])},actions:f.bal>0||f.prior>0?[openPay,openBills]:[openBills]});
    }
    if(has(/ (unit|house|plot|lease|moved in|move in|since|where do i live|my home) /))
      return T('You live in unit '+t.unit+(L.plots&&L.plots.filter(function(p){ return p.id===t.plot; })[0]?' at '+L.plots.filter(function(p){ return p.id===t.plot; })[0].name:'')+(t.since?', moved in '+t.since:'')+'. Rent is '+money(f.rent)+' a month, due on the '+ord(f.due)+'. Your account number is '+t.acct+'.');
    if(has(/ (help|what can you|options|menu) /)) return T('I can tell you what you owe, when rent is due, how to pay by Paybill, your recent payments, who your caretaker is, and help you report a problem. I only see your own unit.');
    return T('I did not catch that'+(first?', '+first:'')+'. Try one of these.',{actions:[act('How much do I owe?',ask('how much do i owe')),act('How do I pay?',ask('how do i pay')),act('My payments',ask('my payments')),act('Report an issue',ask('report an issue'))]});
  }

  /* ---- landlord / agency / caretaker extras ---- */
  function myLandlords(){ try{ var r=role(); return (DATA.landlords||[]).filter(function(l){ return r==='agent'||r==='finance'||!session.landlordId||l.id===session.landlordId; }); }catch(e){ return []; } }
  function plotRows(){
    var out=[]; myLandlords().forEach(function(L){ (L.plots||[]).forEach(function(p){
      var ts=(L.tenants||[]).filter(function(t){ return t.plot===p.id; }), due=0, paid=0; ts.forEach(function(t){ due+=+t.rent||0; paid+=+t.paid||0; });
      out.push({name:p.name,landlord:L.name,houses:+p.houses||ts.length,let_:ts.length,due:due,paid:paid,pct:due?Math.round(paid/due*100):0});
    }); }); return out;
  }
  function extras(raw){
    var r=role(), q=' '+String(raw||'').toLowerCase().replace(/[^a-z0-9\s']/g,' ').replace(/\s+/g,' ').trim()+' ';
    var has=function(x){ return x.test(q); };
    if(has(/ (plots?|properties|rentals?|estates?|buildings?) /)&&has(/ (weak|weakest|worst|lowest|poor|poorest|strong|strongest|best|top|compare|comparison|ranking|rank|performing|performance) /)){
      var rows=plotRows(); if(!rows.length) return null;
      var worst=/ (weak|weakest|worst|lowest|poor|poorest) /.test(q), asc=rows.slice().sort(function(a,b){ return a.pct-b.pct; }), pick=worst?asc[0]:asc[asc.length-1];
      var col=function(p){ return p>=80?'#5ED3A8':p>=50?'#F0B45A':'#FF7A6B'; };
      var multi=myLandlords().length>1;
      return {title:'Plots by collection',text:(worst?'The weakest plot is ':'The strongest plot is ')+pick.name+(multi?' ('+pick.landlord+')':'')+' at '+pick.pct+' percent collected, '+money(pick.paid)+' of '+money(pick.due)+'. '+(rows.length>1?'There are '+rows.length+' plots in total.':''),
        viz:{type:'bars',rows:asc.map(function(p){ return {l:p.name+(multi?' · '+p.landlord.split(' ')[0]:''),v:p.pct+'% · '+p.let_+' let',p:Math.max(2,p.pct),c:col(p.pct)}; }).slice(0,14)}};
    }
    if(r==='landlord'&&has(/ (my caretaker|caretaker (name|number|phone)|who is (the|my) caretaker|who looks after) /)){
      var L=myLandlords()[0]; if(!L) return null; var n=ctName(L);
      return {title:'',text:n?'Your caretaker is '+n+(L.caretakerPhone?', on '+L.caretakerPhone:'')+'. Their share is '+((+L.caretakerRate||0)*100).toFixed(1).replace(/\.0$/,'')+' percent of collected rent.':'You have not appointed a caretaker yet.',actions:n?[]:[{label:'Appoint a caretaker',fn:ask('appoint a caretaker')}]};
    }
    if(r==='caretaker'&&has(/ (summary|overview|status|this month|how are we doing|how is it going|how s it going) /)&&!has(/ (expense|expenses) /)){
      if(window.rfCtLimited&&rfCtLimited()) return null;
      var Ls=myLandlords(), due=0, paid=0, owing=0, vac=0, tn=0; Ls.forEach(function(L){ (L.tenants||[]).forEach(function(t){ tn++; due+=+t.rent||0; paid+=+t.paid||0; if((+t.rent||0)>(+t.paid||0)) owing++; }); vac+=Math.max(0,(+L.houses||0)-(L.tenants||[]).length); });
      var pc=due?Math.round(paid/due*100):0;
      return {title:'This month',text:money(paid)+' of '+money(due)+' is collected, '+pc+' percent. '+(owing?owing+' tenant'+(owing===1?' still owes':'s still owe')+' '+money(due-paid)+'. ':'Everyone has paid. ')+(vac?vac+' unit'+(vac===1?' is':'s are')+' vacant.':'All units are let.'),
        viz:{type:'bars',rows:[{l:'Collected',v:pc+'%',p:Math.max(2,pc),c:pc>=80?'#5ED3A8':pc>=50?'#F0B45A':'#FF7A6B'},{l:'Still to collect',v:money(due-paid),p:Math.max(2,100-pc),c:'#F0B45A'}]},actions:[{label:'Who hasn\u2019t paid?',fn:ask('who hasn\u2019t paid')}]};
    }
    if(r==='caretaker'&&has(/ (maintenance|tickets?|repairs?|issues?|requests?) /)){
      var f=rsFrame(window); if(!f) return null; var tk=[]; try{ tk=f.eval('maintenanceTickets')||[]; }catch(e){ return null; }
      var open=tk.filter(function(x){ return x.status!=='Resolved'; });
      if(!open.length) return {title:'',text:'There are no open maintenance tickets. Everything has been resolved.'};
      var hi=open.filter(function(x){ return /high|urgent/i.test(x.priority||''); });
      return {title:'Open tickets',text:open.length+' open ticket'+(open.length===1?'':'s')+(hi.length?', '+hi.length+' urgent':'')+'. '+open.slice(0,3).map(function(x){ return x.unit+': '+x.category+' ('+x.status+')'; }).join('; ')+'.',
        viz:{type:'bars',rows:open.slice(0,6).map(function(x){ return {l:x.unit+' · '+x.category,v:x.status,p:/progress/i.test(x.status)?60:25,c:/high|urgent/i.test(x.priority||'')?'#FF7A6B':'#F0B45A'}; })},actions:[{label:'Open maintenance',fn:function(){ try{ f.switchCaretakerTab('maintenance'); }catch(e){} }}]};
    }
    return null;
  }

  function wrap(){
    var cur=window.rfMoveBot; if(cur&&cur.__bp) return;
    var prev=cur; var fn=function(raw){
      try{ if(role()==='tenant'){ return tenantBot(raw); } }catch(e){ console.warn('bot tenant',e); if(role()==='tenant') return {title:'',text:'Something went wrong. Please try again.'}; }
      try{ var x=extras(raw); if(x) return x; }catch(e){ console.warn('bot extras',e); }
      return prev?prev.apply(this,arguments):null;
    };
    fn.__bp=1; window.rfMoveBot=fn;
  }
  wrap(); setTimeout(wrap,1500); setTimeout(wrap,5000);

  /* ---- greeting and quick chips per role ---- */
  var g0=window.rfGreet;
  window.rfGreet=function(short,voice){
    try{ if(role()==='tenant'){ var M=me(); if(M){ var f=figures(M.t), n=String(M.t.name).split(' ')[0], h=new Date().getHours(), tod=h<12?'Good morning':h<17?'Good afternoon':'Good evening';
      return tod+', '+n+'. '+(f.bal>0?'You have '+money(f.bal)+' left to pay for '+f.month+'. '+dueLine(f):'You are fully paid for '+f.month+'. '+dueLine(f))+(short?'':' Ask me about your balance, how to pay, or your payments.'); } } }catch(e){}
    return g0?g0.apply(this,arguments):'Hello.';
  };
  var busy=false;
  function fixUI(){
    if(busy) return; var c=document.getElementById('ai-chips'), inp=document.getElementById('ai-in'); if(!c) return; busy=true;
    try{
      var r=role(), want=null, ph='Ask anything or type where to go';
      if(r==='tenant'){ want=['How much do I owe?','How do I pay?','When is rent due?','My payments','Report an issue','Who is my caretaker?']; ph='Ask about your rent, payments or home'; }
      else if(r==='landlord'){ ph='Ask about your tenants, rent or payout'; }
      else if(r==='caretaker'){ ph='Ask about rent, units or maintenance'; }
      if(want){ var have=[].map.call(c.children,function(b){ return b.textContent; }).join('|'); if(have!==want.join('|')){ c.innerHTML=''; want.forEach(function(t){ var b=document.createElement('button'); b.textContent=t; b.onclick=ask(t); c.appendChild(b); }); } }
      else{
        var extra=r==='landlord'?['Which plot is weakest?','Vacant units']:r==='caretaker'&&!(window.rfCtLimited&&rfCtLimited())?['Summary','Open tickets']:r==='agent'?['Which plot is weakest?']:[];
        var cur=[].map.call(c.children,function(b){ return b.textContent; });
        extra.forEach(function(t){ if(cur.indexOf(t)<0){ var b=document.createElement('button'); b.textContent=t; b.onclick=ask(t==='Open tickets'?'any maintenance requests':t); c.appendChild(b); } });
      }
      if(inp&&inp.placeholder!==ph) inp.placeholder=ph;
    }catch(e){}
    busy=false;
  }
  setInterval(fixUI,600);
})();
