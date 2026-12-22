/* Move-out assistant: understands "John wants to leave...", asks for what is missing, shows the refund first, then runs the real move-out steps */
(function(){
  var MS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], MF=['January','February','March','April','May','June','July','August','September','October','November','December'], DN=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
  function now(){ return window.__rfNow?new Date(window.__rfNow):new Date(); }
  function role(){ return (typeof session!=='undefined'&&session&&session.role)||''; }
  function E(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  function K(n){ return 'KSh '+Math.round(Number(n)||0).toLocaleString('en-KE'); }
  function P2(n){ return (n<10?'0':'')+n; }
  function iso(d){ return d.getFullYear()+'-'+P2(d.getMonth()+1)+'-'+P2(d.getDate()); }
  function nice(d){ return d.getDate()+' '+MF[d.getMonth()]+' '+d.getFullYear(); }
  function sod(d){ return new Date(d.getFullYear(),d.getMonth(),d.getDate()); }
  function scopeL(){ var r=role(); return (DATA.landlords||[]).filter(function(l){ return r==='agent'||!session.landlordId||l.id===session.landlordId; }); }
  function allT(){ var o=[]; scopeL().forEach(function(l){ (l.tenants||[]).forEach(function(t){ o.push({l:l,t:t}); }); }); return o; }
  function plotName(x){ var p=((x.l.plots||[]).filter(function(p){ return p.id===x.t.plot; })[0])||{}; return p.name||''; }
  /* ---- dates people actually type ---- */
  function parseWhen(s){ var low=' '+String(s).toLowerCase().replace(/[,]/g,' ')+' ', n=sod(now()), m, d;
    if(/\btoday\b/.test(low)) return n; if(/\bday after tomorrow\b/.test(low)){ d=new Date(n); d.setDate(d.getDate()+2); return d; } if(/\btomorrow\b/.test(low)){ d=new Date(n); d.setDate(d.getDate()+1); return d; }
    if(/\bend of (next|the next) month\b/.test(low)) return new Date(n.getFullYear(),n.getMonth()+2,0);
    if(/\bend of (this |the )?month\b|\bmonth end\b|\bby the end of the month\b/.test(low)) return new Date(n.getFullYear(),n.getMonth()+1,0);
    if(m=/\bin (\d+|a|an|one|two|three|four) (day|days|week|weeks|month|months)\b/.exec(low)){ var q={a:1,an:1,one:1,two:2,three:3,four:4}[m[1]]||+m[1]; d=new Date(n); if(/day/.test(m[2])) d.setDate(d.getDate()+q); else if(/week/.test(m[2])) d.setDate(d.getDate()+7*q); else d.setMonth(d.getMonth()+q); return d; }
    if(m=/\b(next|this|on|coming)?\s*(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/.exec(low)){ var w=DN.indexOf(m[2]); d=new Date(n); var diff=(w-d.getDay()+7)%7; if(diff===0||m[1]==='next') diff+=(m[1]==='next'&&diff!==0&&w>d.getDay()?0:(diff===0?7:0)); d.setDate(d.getDate()+diff); return d; }
    var mon='(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*';
    if(m=new RegExp('\\b(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:of\\s*)?'+mon+'\\s*(20\\d\\d)?\\b').exec(low)) return fix(+m[1],m[2],m[3]);
    if(m=new RegExp('\\b'+mon+'\\s*(\\d{1,2})(?:st|nd|rd|th)?\\s*(20\\d\\d)?\\b').exec(low)) return fix(+m[2],m[1],m[3]);
    if(m=/\b(20\d\d)-(\d{1,2})-(\d{1,2})\b/.exec(low)) return new Date(+m[1],+m[2]-1,+m[3]);
    if(m=/\b(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](20\d\d|\d\d))?\b/.exec(low)){ var y=m[3]?(+m[3]<100?2000+ +m[3]:+m[3]):n.getFullYear(), dd=new Date(y,+m[2]-1,+m[1]); if(!m[3]&&dd<n) dd.setFullYear(y+1); return dd; }
    return null; }
  function fix(day,mn,yr){ var n=sod(now()), mi=MS.indexOf(mn.slice(0,1).toUpperCase()+mn.slice(1,3)); if(mi<0||day<1||day>31) return null; var d=new Date(yr?+yr:n.getFullYear(),mi,day); if(!yr&&d<n) d.setFullYear(d.getFullYear()+1); return d; }
  /* ---- who is the sentence about ---- */
  function findT(raw){ var low=String(raw).toLowerCase(), tok=low.split(/[^a-z0-9\-]+/).filter(Boolean), kw=/\b(unit|house|room|flat|apt|apartment)\b/.test(low), out=[], seen={};
    allT().forEach(function(x){ var t=x.t, u=String(t.unit||'').toLowerCase(), a=String(t.acct||'').toLowerCase(), nm=String(t.name||'').toLowerCase().replace(/\./g,'').split(/\s+/).filter(Boolean), hit=false;
      if(u&&tok.indexOf(u)>=0&&(/[a-z]/.test(u)||kw)) hit=true; if(a&&tok.indexOf(a)>=0) hit=true;
      if(nm.length>1&&nm.every(function(w){ return tok.indexOf(w)>=0; })) hit=true; else if(nm.length&&nm[0].length>2&&tok.indexOf(nm[0])>=0&&!hit) hit=2;
      if(hit){ var k=t.acct||t.unit; if(!seen[k]){ seen[k]=1; out.push({x:x,s:hit===true?2:1}); } } });
    var strong=out.filter(function(o){ return o.s===2; }); return (strong.length?strong:out).map(function(o){ return o.x; }); }
  function showD(v){ if(!v) return 'no date'; var d=/^\d{4}-\d{2}-\d{2}/.test(String(v))?new Date(String(v).slice(0,10)+'T12:00:00'):new Date(v); return isNaN(d)?String(v):nice(d); }
  function calc(x){ var c=window.dpCalc?dpCalc(x.t.acct):null; if(c) return c; var d=x.t.deposit||{}, amt=Number(d.amount)||0, ded=(d.deductions||[]).reduce(function(a,y){ return a+(Number(y.a)||0); },0), ur=Math.max(0,(+x.t.rent||0)-(+x.t.paid||0)); return {amt:amt,ded:ded,ur:ur,refund:Math.max(0,amt-ded-ur),short:Math.max(0,ded+ur-amt)}; }
  function stage(t){ var m=t.moveOut; if(!m) return 'Not leaving'; return m.status==='refunded'?'Refund paid':m.status==='evacuated'?'Left, refund to pay':m.inspected?'Inspected, waiting for the tenant to leave':'Leaving, unit not inspected yet'; }
  function nextStep(t){ var m=t.moveOut; if(!m) return ''; if(m.status==='refunded') return 'Everything is closed out.'; if(m.status==='evacuated') return 'Pay the refund, then say "refund paid for '+t.unit+'".'; if(!m.inspected) return 'After the tenant leaves, inspect the unit: tell me any damage, or say "no damage in '+t.unit+'".'; return 'Once they have handed back the keys, say "'+t.name.split(' ')[0]+' has left".'; }
  /* ---- the card shown under the bot's reply ---- */
  function attach(replyText,html){ var tries=0; (function poll(){ tries++; var box=document.getElementById('ai-msgs'), bs=box?[].slice.call(box.querySelectorAll('.ai-m.bot')):[], b=null, key=String(replyText).slice(0,28);
      for(var i=bs.length-1;i>=0;i--){ if(bs[i].textContent.indexOf(key)===0&&!bs[i].querySelector('.mb-card')){ b=bs[i]; break; } }
      if(!b){ if(tries<30) setTimeout(poll,150); return; } var h=document.createElement('div'); h.innerHTML=html; b.insertBefore(h.firstChild,b.querySelector('.ai-acts')); box.scrollTop=box.scrollHeight; })(); }
  function attachFlow(replyText,acct){ var tries=0; (function poll(){ tries++; var box=document.getElementById('ai-msgs'), bs=box?[].slice.call(box.querySelectorAll('.ai-m.bot')):[], b=null, key=String(replyText).slice(0,28);
      for(var i=bs.length-1;i>=0;i--){ if(bs[i].textContent.indexOf(key)===0&&!bs[i].querySelector('.mf-slot')){ b=bs[i]; break; } }
      if(!b){ if(tries<30) setTimeout(poll,150); return; } var h=document.createElement('div'); h.className='mf-slot'; h.setAttribute('data-acct',acct); h.setAttribute('data-mode','bar'); b.insertBefore(h,b.querySelector('.ai-acts')); box.scrollTop=box.scrollHeight; })(); }
  function cardOf(x,date,extra){ var t=x.t, c=calc(x), rows=[['Tenant',E(t.name)+' ('+E(t.unit)+(plotName(x)?', '+E(plotName(x)):'')+')']]; if(date) rows.push(['Leaving on',E(nice(date))]);
    rows.push(['Deposit held',K(c.amt)]); (((t.deposit||{}).deductions)||[]).forEach(function(d){ rows.push(['Damage: '+E(d.r),'− '+K(d.a)]); }); if(c.ur) rows.push(['Unpaid rent','− '+K(c.ur)]);
    rows.push(['Refund due','<b class="'+(c.refund?'g':'r')+'">'+K(c.refund)+'</b>']); if(c.short) rows.push(['Tenant still owes',K(c.short)]); (extra||[]).forEach(function(r){ rows.push(r); });
    return '<div class="mb-card">'+rows.map(function(r){ return '<div class="mb-r"><span>'+r[0]+'</span><span>'+r[1]+'</span></div>'; }).join('')+'</div>'; }
  /* ---- conversation memory (one question at a time) ---- */
  var pend=null;
  function A(label,fn){ return {label:label,fn:fn}; }
  function begin(x,date){ try{ dpBegin(x.t.acct,iso(date)); }catch(e){ return {title:'Could not start',text:'I could not start that move-out. Open Settings, then Move-outs, and start it there.'}; }
    var r={title:'Move-out started',text:'Done. The move-out for '+x.t.name+' ('+x.t.unit+') is started for '+nice(date)+'. I am opening the live view full screen. Tap Back to return here. '+nextStep(x.t)+' I can also prepare the move-out statement for you to print.',actions:[A('No damage found',function(){ dpInspect(x.t.acct); }),A('Record damage',function(){ ask('damage '+x.t.unit); }),A('Move-out statement (PDF)',function(){ pdf(x); })]};
    attachFlow(r.text,x.t.acct); r.actions.push(A('Open full screen',function(){ rfMoveFlow.open(x.t.acct); })); setTimeout(function(){ try{ rfMoveFlow.open(x.t.acct); }catch(e){} },1100); return r; }
  function ask(txt){ var i=document.getElementById('ai-in'), b=document.getElementById('ai-send'); if(i&&b){ i.value=txt; b.click(); } }
  function confirmStart(x,date){ pend={type:'confirm',a:x.t.acct,date:date.getTime(),ts:now().getTime()}; var c=calc(x), days=Math.ceil((sod(date)-sod(now()))/864e5), warn='';
    if(days<0) return {title:'That date has passed',text:'That date is in the past. When is '+x.t.name+' actually leaving?'};
    if(days<30){ var extra=30-days, pr=Math.round((+x.t.rent||0)/30*extra); warn=' That is '+days+' day'+(days===1?'':'s')+' from now. If your agreement needs 30 days\u2019 notice, about '+extra+' day'+(extra===1?'':'s')+' of rent (around '+K(pr)+') may still be due. It is your call whether to claim it.'; }
    var r={title:'Start move-out?',text:'Here is the move-out for '+x.t.name+' ('+x.t.unit+') leaving on '+nice(date)+'. The deposit is '+K(c.amt)+' and the estimated refund is '+K(c.refund)+(c.ur?' after '+K(c.ur)+' of unpaid rent':'')+'.'+warn+' Shall I start it?',actions:[A('Yes, start move-out',function(){ var p=pend; pend=null; var r2=begin(x,date); if(r2&&r2.text) toast(r2.text); }),A('Change date',function(){ pend={type:'date',a:x.t.acct,ts:now().getTime()}; toast('When is '+x.t.name+' leaving?'); }),A('Cancel',function(){ pend=null; toast('Okay, nothing was changed.'); })]};
    attach(r.text,cardOf(x,date,[['Notice',days+' day'+(days===1?'':'s')]])); return r; }
  function toast(t){ var box=document.getElementById('ai-msgs'); if(!box) return; var m=document.createElement('div'); m.className='ai-m bot'; m.textContent=t; box.appendChild(m); box.scrollTop=box.scrollHeight; }
  function askDate(x){ pend={type:'date',a:x.t.acct,ts:now().getTime()}; var n=sod(now()), eom=new Date(n.getFullYear(),n.getMonth()+1,0), d30=new Date(n); d30.setDate(d30.getDate()+30), eonm=new Date(n.getFullYear(),n.getMonth()+2,0);
    var pick=function(d){ return function(){ var p=pend; pend=null; var rr=confirmStart(x,d); toast(rr.text); }; };
    return {title:'When are they leaving?',text:'When is '+x.t.name+' ('+x.t.unit+') leaving? You can type a date like "30 November" or "end of the month".',actions:[A('End of this month ('+nice(eom).replace(/ 20\d\d$/,'')+')',pick(eom)),A('In 30 days ('+nice(d30).replace(/ 20\d\d$/,'')+')',pick(d30)),A('End of next month',pick(eonm))]}; }
  function chooseWho(list,after){ return {title:'Which tenant?',text:'Which tenant do you mean?',actions:list.slice(0,6).map(function(x){ return A(x.t.name+' ('+x.t.unit+')',function(){ var rr=after(x); if(rr&&rr.text) toast(rr.text); }); })}; }
  function startFor(x,date){ if(x.t.moveOut&&x.t.moveOut.status){ var r={title:'Already leaving',text:x.t.name+' already has a move-out'+(x.t.moveOut.date?' on '+showD(x.t.moveOut.date):'')+'. Stage: '+stage(x.t)+'. '+nextStep(x.t)}; attachFlow(r.text,x.t.acct); r.actions=[A('Open full screen',function(){ rfMoveFlow.open(x.t.acct); })]; return r; }
    return date?confirmStart(x,date):askDate(x); }
  /* ---- the PDF statement (same look as the other reports) ---- */
  function loadJs(src){ return new Promise(function(res,rej){ var s=document.createElement('script'); s.src=src; s.onload=res; s.onerror=function(){ rej(new Error('pdf')); }; document.head.appendChild(s); }); }
  function ensure(){ if(window.jspdf&&window.jspdf.jsPDF&&window.jspdf.jsPDF.API.autoTable) return Promise.resolve(); return (window.jspdf&&window.jspdf.jsPDF?Promise.resolve():loadJs('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js')).then(function(){ return window.jspdf.jsPDF.API.autoTable?null:loadJs('https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js'); }); }
  function build(x){ var t=x.t, c=calc(x), m=t.moveOut||{}, J=window.jspdf.jsPDF, d=new J({unit:'pt',format:'a4'}), W=d.internal.pageSize.getWidth(), H=d.internal.pageSize.getHeight(), M=40, y=54, INK=[29,35,39], SOFT=[110,118,124], LINE=[200,205,207], HEAD=[236,239,240];
    var tb=function(o){ d.autoTable(Object.assign({startY:y,margin:{left:M,right:M,top:54,bottom:60},theme:'grid',styles:{font:'helvetica',fontSize:9.5,cellPadding:6,textColor:INK,lineColor:LINE,lineWidth:.6},headStyles:{fillColor:HEAD,textColor:INK,fontStyle:'bold'}},o)); y=d.lastAutoTable.finalY+14; };
    var hd=function(s){ if(y>H-120){ d.addPage(); y=54; } y+=10; d.setFont('helvetica','bold'); d.setFontSize(13); d.setTextColor.apply(d,INK); d.text(s,M,y); y+=10; };
    d.setFont('helvetica','bold'); d.setFontSize(22); d.setTextColor.apply(d,INK); d.text('Move-out statement \u00b7 Unit '+t.unit,M,y); y+=24; d.setFont('helvetica','normal'); d.setFontSize(10); d.setTextColor.apply(d,SOFT); d.text('Prepared '+nice(now()),M,y); y+=30;
    var good=c.refund>0, col=good?[30,122,77]:[183,121,31]; d.setFont('helvetica','bold'); d.setFontSize(14); d.setTextColor.apply(d,col); var lab=good?'Refund due':'No refund due'; d.text(lab,M,y); var w=d.getTextWidth(lab); d.setFont('helvetica','normal'); d.setTextColor.apply(d,INK); d.text('  \u00b7  '+K(c.refund),M+w,y); y+=26;
    hd('Summary'); y+=8; d.setFont('helvetica','normal'); d.setFontSize(10.5); d.setTextColor.apply(d,INK);
    var para=function(s){ var L=d.splitTextToSize(s,W-2*M); d.text(L,M,y); y+=L.length*14+8; };
    para(t.name+' is leaving unit '+t.unit+(plotName(x)?' at '+plotName(x):'')+(m.date?' on '+showD(m.date):'')+'. The deposit held is '+K(c.amt)+'.');
    para((c.ded?'Damage deductions total '+K(c.ded)+'. ':'No damage has been recorded. ')+(c.ur?'Unpaid rent of '+K(c.ur)+' is taken off the deposit. ':'There is no unpaid rent. ')+(good?'The refund due to the tenant is '+K(c.refund)+'.':'Nothing is left to refund'+(c.short?', and the tenant still owes '+K(c.short)+'.':'.')));
    hd('Deposit calculation'); tb({body:[['Deposit held',K(c.amt)]].concat((((t.deposit||{}).deductions)||[]).map(function(z){ return ['Less damage: '+z.r,'- '+K(z.a)]; })).concat(c.ur?[['Less unpaid rent','- '+K(c.ur)]]:[]).concat([['Refund due to tenant',K(c.refund)]]).concat(c.short?[['Tenant still owes',K(c.short)]]:[]),columnStyles:{0:{fontStyle:'bold',cellWidth:260}}});
    hd('Move-out progress'); tb({head:[['Step','Status']],body:[['Move-out notified',m.date?'Leaving '+showD(m.date):'Not started'],['Unit inspected',m.inspected?'Yes':'Not yet'],['Tenant has left',m.status==='evacuated'||m.status==='refunded'?'Yes':'Not yet'],['Refund paid',m.status==='refunded'?'Yes, '+K(m.refund||0):'Not yet']]});
    if(y>H-150){ d.addPage(); y=54; } y+=26; d.setDrawColor.apply(d,LINE); d.setLineWidth(.8); d.line(M,y,M+200,y); d.line(W-M-200,y,W-M,y); d.setFontSize(9.5); d.setTextColor.apply(d,SOFT); d.text('Tenant signature and date',M,y+14); d.text('Landlord signature and date',W-M-200,y+14);
    var pc=d.internal.getNumberOfPages(); for(var i=1;i<=pc;i++){ d.setPage(i); d.setFont('helvetica','normal'); d.setFontSize(8.5); d.setTextColor.apply(d,SOFT); d.text('Generated by RentFlow  \u00b7  page '+i+' of '+pc,M,H-30); } return d; }
  function pdf(x){ ensure().then(function(){ var d=build(x), b=d.output('blob'), a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download='Move-out-statement-'+String(x.t.unit).replace(/[^A-Za-z0-9\-]/g,'')+'.pdf'; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); },1500); if(window.sToast) sToast('Move-out statement downloaded'); }).catch(function(){ if(window.sToast) sToast('Could not create the PDF. Check your connection.'); }); }
  window.rfMoveOutPdf=pdf; window.rfParseWhen=parseWhen; window.rfMoveOutBuild=build;
  /* ---- the brain ---- */
  var LEAVE=/\b(wants? to (leave|move out|vacate|go)|want(s)? out|(is|are|will be|'?s) (leaving|moving out|vacating|moving)|gave (me |us )?(a )?notice|give notice|giving notice|moving out|vacating|will (leave|vacate)|intends? to (leave|vacate)|start (a )?(move.?out|vacating)|begin (a )?move.?out|end (the |their |his |her )?tenancy|terminate (the )?(tenancy|lease)|wants? to quit|quitting)\b/;
  function parseAmount(s){ var m=/(?:kes|ksh|k\.?sh)?\s*(\d[\d,]*(?:\.\d+)?)\s*(k)?\b/i.exec(String(s).replace(/(20\d\d)/g,'')); if(!m) return 0; var n=parseFloat(m[1].replace(/,/g,'')); return m[2]?n*1000:n; }
  window.rfMoveBot=function(raw){
    var r=role(); if(r!=='landlord'&&r!=='caretaker'&&r!=='agent') return null; var low=String(raw).toLowerCase().replace(/[’]/g,"'"), nowT=now().getTime();
    if(pend&&nowT-pend.ts>15*6e4) pend=null;
    var cmd=/\b(statement|letter|process|steps|who is leaving|who's leaving|damage|deduct|inspect|no damage|has left|have left|refund|false alarm|cancel|brief|unit report|analysis)\b/.test(low);
    /* an answer to the question I just asked */
    var short=low.trim().split(/\s+/).length<=5;
    if(pend&&pend.type==='date'&&!cmd&&!parseWhen(low)&&(!short||findT(raw).length)) pend=null;
    if(pend&&pend.type==='who'&&!cmd&&!findT(raw).length&&!short) pend=null;
    if(pend&&!cmd||pend&&pend.type==='date'&&parseWhen(low)){
      if(pend.type==='date'){ var dt=parseWhen(low), x0=findByAcct(pend.a); if(dt&&x0){ return confirmStart(x0,dt); } return {title:'Which date?',text:'I did not catch the date. Try "30 November", "end of the month" or "in 2 weeks".'}; }
      if(pend.type==='confirm'&&/^\s*(yes|yeah|yep|ok|okay|sure|go ahead|do it|start|confirm|proceed)\b/.test(low)){ var x1=findByAcct(pend.a), d1=new Date(pend.date); pend=null; return x1?begin(x1,d1):null; }
      if(pend.type==='confirm'&&/^\s*(no|nope|cancel|stop|don't|dont|not now|wait)\b/.test(low)){ pend=null; return {title:'Cancelled',text:'Okay, I have not started anything.'}; }
      if(pend.type==='who'){ var f=findT(raw); if(f.length===1){ var d2=parseWhen(low)||(pend.date?new Date(pend.date):null); pend=null; return startFor(f[0],d2); } }
      if(pend.type==='dmg'&&/^\s*(yes|yeah|yep|ok|okay|sure|do it|confirm|save)\b/.test(low)){ var x2=findByAcct(pend.a), p=pend; pend=null; if(x2){ dpAddDamage(x2.t.acct,p.reason,p.amount); try{ dpRefresh&&dpRefresh(); }catch(e){} var rr={title:'Damage recorded',text:'Recorded "'+p.reason+'" for '+K(p.amount)+' against '+x2.t.name+'. The refund is now '+K(calc(x2).refund)+'.'}; attachFlow(rr.text,x2.t.acct); return rr; } }
      if(pend.type==='dmg'&&/^\s*(no|nope|cancel|stop)\b/.test(low)){ pend=null; return {title:'Cancelled',text:'Okay, I did not record it.'}; } }
    var found=findT(raw), one=found.length===1?found[0]:null;
    /* explain the process */
    if(/\b(what('s| is| are) the (process|steps)|how (do|does) (a )?(move.?out|moving out|tenant leaving)|what happens when (a )?tenant (leaves|moves out)|process (for|when) (a )?tenant leav)/.test(low))
      return {title:'How a move-out works',text:'1. Tell me who is leaving and when. I show the refund first, then start it. 2. After they leave, inspect the unit: tell me any damage, or "no damage". 3. When they hand back the keys, say "they have left". 4. I work out the refund: deposit, less damage, less unpaid rent. 5. Pay it, then say "refund paid". I can print a move-out statement for signing at any point.',actions:[A('Who is leaving?',function(){ ask('who is leaving'); })]};
    /* watch it live */
    if(/\b(track|watch|follow|live|chart|diagram|flow|progress|visual|visuali[sz]e|real.?time|draw)\b/.test(low)&&/\b(move.?outs?|moving out|leaving|inspection|handover|vacat\w*)\b/.test(low)){
      var tgt=one||(function(){ var l=allT().filter(function(x){ return x.t.moveOut&&x.t.moveOut.status&&x.t.moveOut.status!=='refunded'; }); return l.length===1?l[0]:null; })();
      if(tgt&&tgt.t.moveOut){ var rl={title:'Live move-out',text:'Opening the live move-out for '+tgt.t.name+' ('+tgt.t.unit+') full screen. Water flows through each step as it happens, and the deposit report fills in as damage is recorded. Tap Back to return to the chat.',actions:[A('Open full screen',function(){ rfMoveFlow.open(tgt.t.acct); }),A('Move-out statement (PDF)',function(){ pdf(tgt); })]}; attachFlow(rl.text,tgt.t.acct); setTimeout(function(){ try{ rfMoveFlow.open(tgt.t.acct); }catch(e){} },900); return rl; }
      var act=allT().filter(function(x){ return x.t.moveOut&&x.t.moveOut.status&&x.t.moveOut.status!=='refunded'; });
      if(act.length>1) return chooseWho(act,function(x){ var r3={text:'Here is the live move-out for '+x.t.name+' ('+x.t.unit+').'}; attachFlow(r3.text,x.t.acct); return r3; });
      if(one) return {title:'Not leaving',text:one.t.name+' is not leaving at the moment. Tell me the date they plan to leave and I will start it, then you can watch it live.'}; return {title:'No move-outs',text:'Nobody is leaving right now. When a tenant wants to leave, tell me and I will start it, and you can watch the inspection and deposit report live.'}; }
    /* who is leaving / status */
    if(/\b(who('s| is| are)? (leaving|moving out|vacating)|move.?outs?( status| list)?|leaving soon|upcoming move.?outs?|anyone (leaving|moving out))\b/.test(low)&&!one){ var lv=allT().filter(function(x){ return x.t.moveOut&&x.t.moveOut.status; });
      if(!lv.length) return {title:'No move-outs',text:'Nobody is leaving right now. If a tenant tells you they want to leave, say "John wants to leave on 30 November" and I will set it up.'};
      var rr0={title:'Move-outs',text:lv.length+' tenant'+(lv.length===1?' is':'s are')+' leaving: '+lv.map(function(x){ return x.t.name+' ('+x.t.unit+', '+showD(x.t.moveOut.date)+', '+stage(x.t).toLowerCase()+')'; }).join('; ')+'.',actions:lv.slice(0,4).map(function(x){ return A(x.t.name.split(' ')[0]+' · '+x.t.unit,function(){ ask('move-out status of '+x.t.unit); }); })}; return rr0; }
    if(!one&&!found.length&&!LEAVE.test(low)) return null;
    /* paperwork */
    if(one&&/\b(statement|letter|paperwork|form|pdf|print|document)\b/.test(low)&&/\b(move.?out|moving out|leaving|deposit|refund|vacat)\b/.test(low)){ if(!one.t.moveOut) return {title:'No move-out yet',text:one.t.name+' does not have a move-out yet. Tell me when they are leaving and I will start it, then I can print the statement.'}; setTimeout(function(){ pdf(one); },350); return {title:'Move-out statement',text:'Preparing the move-out statement for '+one.t.name+' ('+one.t.unit+'). It shows the deposit, damage, unpaid rent, the refund and signature lines.',actions:[A('Download again',function(){ pdf(one); })]}; }
    /* inspection */
    if(/\b(inspected|inspection (is )?(done|complete)|no damage( found)?|checked the (unit|house|room|flat))\b/.test(low)){ var tg=one||(function(){ var l=allT().filter(function(x){ return x.t.moveOut&&x.t.moveOut.status==='leaving'&&!x.t.moveOut.inspected; }); return l.length===1?l[0]:null; })(); if(!tg) return one===null&&found.length>1?chooseWho(found,function(x){ dpInspect(x.t.acct); return {text:'Inspection saved for '+x.t.name+'.'}; }):{title:'Which unit?',text:'Which unit did you inspect? For example: "no damage in D4".'};
      if(!tg.t.moveOut) return {title:'No move-out yet',text:tg.t.name+' is not leaving, so there is nothing to inspect.'}; dpInspect(tg.t.acct); var ri={title:'Inspection saved',text:'Saved: '+tg.t.unit+' inspected'+((tg.t.deposit&&(tg.t.deposit.deductions||[]).length)?' with damage recorded':', no damage found')+'. '+nextStep(tg.t)}; attachFlow(ri.text,tg.t.acct); return ri; }
    /* damage */
    if(one&&/\b(damage|damaged|broken|deduct|deduction|repair(s|ed)?|cracked|stain(ed)?)\b/.test(low)){ var amt=parseAmount(low.replace(new RegExp('\\b'+String(one.t.unit).toLowerCase()+'\\b','g'),'').replace(new RegExp('\\b'+String(one.t.acct||'zz').toLowerCase()+'\\b','g'),'')); var why=(/\b(broken|cracked|damaged|stained|leaking|burnt|missing)\s+([a-z]+)/.exec(low)||[]).slice(1,3).join(' ')||(/\b(?:for|:)\s*([a-z][a-z \-]{2,40}?)(?:\s+(?:of|at|ksh|kes|\d)|$)/.exec(low)||[])[1]||(/\b(window|door|wall|paint|tap|sink|toilet|floor|lock|key|ceiling|light|bulb|cooker|tile|curtain|gate)s?\b/.exec(low)||[])[0]||'Damage'; why=why.replace(/^(a|the)\s+/,'').trim(); why=why.charAt(0).toUpperCase()+why.slice(1);
      if(amt>0){ if(!one.t.moveOut) return {title:'No move-out yet',text:one.t.name+' is not leaving yet. Damage is recorded during a move-out. Tell me when they are leaving first.'}; pend={type:'dmg',a:one.t.acct,reason:why,amount:amt,ts:nowT}; var rd={title:'Record damage?',text:'Record "'+why+'" for '+K(amt)+' against '+one.t.name+' ('+one.t.unit+')? It comes off the deposit. The refund would drop from '+K(calc(one).refund)+' to '+K(Math.max(0,calc(one).amt-calc(one).ded-amt-calc(one).ur))+'.',actions:[A('Yes, record it',function(){ var p=pend; pend=null; dpAddDamage(one.t.acct,p.reason,p.amount); try{ dpRefresh&&dpRefresh(); }catch(e){} toast('Recorded "'+p.reason+'" ('+K(p.amount)+'). The refund is now '+K(calc(one).refund)+'.'); }),A('No',function(){ pend=null; toast('Okay, I did not record it.'); })]}; return rd; }
      return {title:'How much?',text:'How much should I deduct for the damage in '+one.t.unit+'? For example: "deduct 3000 for the broken window in '+one.t.unit+'".'}; }
    /* has left */
    if(one&&/\b(has left|have left|moved out|handed (over|back)|returned (the )?keys?|vacated|is gone|has gone)\b/.test(low)){ if(!one.t.moveOut) return {title:'No move-out yet',text:one.t.name+' does not have a move-out started. Do you want me to start one? Tell me the date.',actions:[A('Start move-out',function(){ var rr=askDate(one); toast(rr.text); })]}; var cc=calc(one);
      if(!one.t.moveOut.inspected&&cc.ur>0) return {title:'Check first',text:one.t.name+' still owes '+K(cc.ur)+' and the unit has not been inspected. Record any damage or say "no damage in '+one.t.unit+'" first, then confirm they have left.'};
      if(!one.t.moveOut.inspected) return {title:'Inspect first',text:'Before I confirm that '+one.t.name+' has left, was the unit inspected? Say "no damage in '+one.t.unit+'" or tell me the damage.',actions:[A('No damage found',function(){ dpInspect(one.t.acct); toast('Inspection saved. Now confirm they have left.'); }),A('Confirm they left anyway',function(){ dpEvac(one.t.acct,'office'); })]};
      dpEvac(one.t.acct,'office'); return {title:'Confirm on screen',text:'I opened the confirmation for '+one.t.name+'. Tap "Yes, confirm" only if the unit is handed back. The refund is '+K(cc.refund)+'.'}; }
    /* refund paid */
    if(one&&/\b(refund(ed)? (is |was |has been )?(paid|done|sent)|paid (the |his |her )?(refund|deposit)|deposit (was |has been )?(refunded|returned|paid back)|returned (the |his |her )?deposit|sent (the )?refund)\b/.test(low)){ if(!one.t.moveOut||one.t.moveOut.status!=='evacuated') return {title:'Not yet',text:one.t.name+(one.t.moveOut?' has not been marked as left yet. Confirm they have left first.':' is not in a move-out.')}; dpPaid(one.t.acct); return {title:'Confirm on screen',text:'I opened the refund confirmation for '+one.t.name+' ('+K(calc(one).refund)+'). Tap "Yes, it is paid" to close it out.'}; }
    /* false alarm */
    if(one&&one.t.moveOut&&/\b(false alarm|cancel|not leaving|changed (his|her|their) mind|staying|is staying|won'?t leave|will not leave)\b/.test(low)){ dpCancelLeave(one.t.acct); return {title:'Confirm on screen',text:'I opened the cancel confirmation for '+one.t.name+'. Tap "Yes, cancel it" to mark it as a false alarm.'}; }
    /* how much refund / status of one tenant */
    if(one&&(/\b(refund|get back|receive back|deposit back|how much .*deposit|owe|owes)\b/.test(low)||/\b(status|move.?out)\b/.test(low))&&!LEAVE.test(low)){ var cs=calc(one), rs={title:'Move-out summary',text:one.t.name+' ('+one.t.unit+'): deposit '+K(cs.amt)+(cs.ded?', damage '+K(cs.ded):'')+(cs.ur?', unpaid rent '+K(cs.ur):'')+'. If they left today, the refund would be '+K(cs.refund)+(cs.short?' and they would still owe '+K(cs.short):'')+'.'+(one.t.moveOut?' Stage: '+stage(one.t)+'. '+nextStep(one.t):' They are not leaving at the moment.'),actions:one.t.moveOut?[A('Move-out statement (PDF)',function(){ pdf(one); })]:[A('Start move-out',function(){ var rr=askDate(one); toast(rr.text); })]}; if(one.t.moveOut){ attachFlow(rs.text,one.t.acct); rs.actions.push(A('Open full screen',function(){ rfMoveFlow.open(one.t.acct); })); } else attach(rs.text,cardOf(one,null)); return rs; }
    /* a tenant wants to leave */
    if(LEAVE.test(low)){ var when=parseWhen(low.replace(new RegExp('\\b'+(one?String(one.t.unit).toLowerCase():'zzzz')+'\\b','g'),' '));
      if(one) return startFor(one,when);
      if(found.length>1) return chooseWho(found,function(x){ var rr=startFor(x,when); return rr; });
      pend={type:'who',date:when?when.getTime():null,ts:nowT}; var occ=allT().filter(function(x){ return !(x.t.moveOut&&x.t.moveOut.status); }).slice(0,6);
      return {title:'Who is leaving?',text:'Which tenant wants to leave? Type their name or unit'+(when?' (I have the date: '+nice(when)+')':'')+'.',actions:occ.map(function(x){ return A(x.t.name.split(' ')[0]+' · '+x.t.unit,function(){ pend=null; var rr=startFor(x,when); toast(rr.text); }); })}; }
    return null; };
  function findByAcct(a){ return allT().filter(function(x){ return x.t.acct===a; })[0]; }
})();

