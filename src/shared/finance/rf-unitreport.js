/* Assistant: "give me the data of unit D4 and its rent history" + organised Word document (.docx) */
(function(){
  var MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function K(n){ return 'KSh '+Math.round(Number(n)||0).toLocaleString('en-KE'); }
  function esc(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function role(){ return (typeof session!=='undefined'&&session&&session.role)||''; }
  function nowLabel(){ var d=new Date(); return MN[d.getMonth()]+' '+d.getFullYear(); }
  function today(){ var d=new Date(); return d.getDate()+' '+MN[d.getMonth()]+' '+d.getFullYear(); }
  function scope(){ var r=role(); return (DATA.landlords||[]).filter(function(l){ return r==='agent'||!session.landlordId||l.id===session.landlordId; }); }
  function plotOf(l,t){ return ((l.plots||[]).filter(function(p){ return p.id===t.plot; })[0])||{}; }
  /* ---- find the unit(s) a sentence is about ---- */
  function find(raw){
    var low=String(raw).toLowerCase(), tok=low.split(/[^a-z0-9\-]+/).filter(Boolean), kw=/\b(unit|house|room|flat|apartment|apt)\b/.test(low), out=[], seen={};
    scope().forEach(function(l){ (l.tenants||[]).forEach(function(t){
      var u=String(t.unit||'').toLowerCase(), a=String(t.acct||'').toLowerCase(), nm=String(t.name||'').toLowerCase().split(/\s+/).filter(Boolean), hit=false;
      if(u&&tok.indexOf(u)>=0&&(/[a-z]/.test(u)||kw)) hit=true;
      if(a&&tok.indexOf(a)>=0) hit=true;
      if(nm.length>1&&nm.every(function(w){ return tok.indexOf(w)>=0; })) hit=true;
      if(hit&&!seen[l.id+'|'+t.acct]){ seen[l.id+'|'+t.acct]=1; out.push({l:l,t:t}); } }); });
    return out; }
  /* ---- everything we know about one unit, in one place ---- */
  function model(x){
    var l=x.l, t=x.t, p=plotOf(l,t), rent=+t.rent||0, paid=+t.paid||0, rows=[{m:nowLabel()+' (this month)',due:rent,paid:paid,st:t.status||(paid>=rent?'paid':paid>0?'partial':'overdue'),date:''}];
    (t.history||[]).forEach(function(h){ if(String(h.month)===nowLabel()) return; rows.push({m:h.month,due:+h.due||0,paid:+h.paid||0,st:h.status||'',date:h.date||''}); });
    var tdue=0,tpaid=0,full=0; rows.forEach(function(r){ tdue+=r.due; tpaid+=r.paid; if(r.paid>=r.due&&r.due>0) full++; });
    var share=rows.length?full/rows.length:0, beh=share>=0.9?'Reliable: almost always pays in full':share>=0.6?'Mostly reliable: sometimes pays late or part':'At risk: often pays late or part';
    var d=t.deposit||{}, mo=t.moveOut||null;
    return {unit:t.unit,plot:p.name||'',county:p.county||'',landlord:l.name,tenant:t.name,phone:t.phone||'',since:t.since||'',dueDay:t.due||'',rent:rent,paid:paid,bal:Math.max(0,rent-paid),status:rows[0].st,
      deposit:Number(d.amount)||0,depositOn:d.paidOn||'',deductions:d.deductions||[],moveOut:mo,rows:rows,tdue:tdue,tpaid:tpaid,arrears:Math.max(0,tdue-tpaid),pct:tdue?Math.round(tpaid/tdue*100):0,beh:beh}; }
  function summary(m,all){
    var h=m.rows.slice(1,all?m.rows.length:7).map(function(r){ return r.m+': '+K(r.paid)+' of '+K(r.due)+(r.paid>=r.due?'':' (short '+K(r.due-r.paid)+')'); }).join('; ');
    return 'Unit '+m.unit+(m.plot?' · '+m.plot:'')+'. '+m.tenant+(m.since?', in the unit since '+m.since:'')+'. Rent '+K(m.rent)+(m.dueDay?' due on day '+m.dueDay:'')+'. This month: '+K(m.paid)+' paid, '+(m.bal?K(m.bal)+' still owed':'fully paid')+'. Deposit: '+(m.deposit?K(m.deposit):'none recorded')+'.'+(m.moveOut&&m.moveOut.date?' Moving out '+m.moveOut.date+'.':'')
      +(h?'\nRent history: '+h+'.':'')+'\nOver '+m.rows.length+' months they have paid '+K(m.tpaid)+' of '+K(m.tdue)+' ('+m.pct+'%). '+m.beh+'.'; }
  /* ---- the document, as simple blocks ---- */
  function blocks(m){
    var A=analyse(m), b=[{t:'title',x:'Unit '+m.unit+' report'},{t:'sub',x:[m.plot,m.county,'Prepared for '+m.landlord,today()].filter(Boolean).join('  ·  ')},
      {t:'h',x:'Unit and tenant'},{t:'kv',rows:[['Unit',m.unit],['Plot',m.plot+(m.county?' ('+m.county+')':'')],['Tenant',m.tenant],['In the unit since',m.since||'Not recorded'],['Monthly rent',K(m.rent)],['Rent due day',m.dueDay?'Day '+m.dueDay+' of the month':'Not set'],['Status this month',String(m.status).replace(/^./,function(c){return c.toUpperCase();})]]},
      {t:'h',x:'This month'},{t:'kv',rows:[['Rent due',K(m.rent)],['Paid',K(m.paid)],['Balance',K(m.bal)]]},
      {t:'h',x:'Deposit'},{t:'kv',rows:[['Deposit held',m.deposit?K(m.deposit):'None recorded'],['Received on',m.depositOn||'Not recorded']].concat((m.deductions||[]).map(function(d,i){ return ['Deduction '+(i+1),(d.label||d.reason||'Damage')+': '+K(d.amount)]; }))}];
    if(m.moveOut) b.push({t:'h',x:'Move-out'},{t:'kv',rows:[['Leaving on',m.moveOut.date||'Not set'],['Stage',String(m.moveOut.status||'leaving')]]});
    b.push({t:'h',x:'Rent history'},{t:'table',head:['Month','Rent due','Paid','Paid on','How it was settled','Still owed'],rows:m.rows.map(function(r,i){ var z=A.settleOf(i); return [r.m,K(r.due),K(r.paid),r.date||'-',z.st.replace(/, KSh.*still owed$/,''),z.owed?K(z.owed):'-']; }),w:[1800,1300,1300,1000,2326,1300]});

    b.push({t:'h',x:'Summary'},{t:'kv',rows:[['Months covered',String(m.rows.length)],['Total rent due',K(m.tdue)],['Total paid',K(m.tpaid)],['Outstanding',K(m.arrears)],['Collection rate',m.pct+'%'],['Payment behaviour',m.beh]]},{t:'note',x:'Generated by RentFlow on '+today()+'. Figures are taken from the records at that time.'});
    return b; }
  /* ---- .docx (WordprocessingML) ---- */
  function run(x,o){ o=o||{}; return '<w:r><w:rPr>'+(o.b?'<w:b/>':'')+(o.i?'<w:i/>':'')+'<w:color w:val="'+(o.c||'222222')+'"/><w:sz w:val="'+(o.sz||21)+'"/></w:rPr><w:t xml:space="preserve">'+esc(x)+'</w:t></w:r>'; }
  function para(x,o){ o=o||{}; return '<w:p><w:pPr><w:spacing w:before="'+(o.bf||0)+'" w:after="'+(o.af==null?100:o.af)+'"/>'+(o.line?'<w:pBdr><w:bottom w:val="single" w:sz="8" w:space="4" w:color="'+o.line+'"/></w:pBdr>':'')+(o.keep?'<w:keepNext/>':'')+'</w:pPr>'+run(x,o)+'</w:p>'; }
  function cell(x,w,o){ o=o||{}; return '<w:tc><w:tcPr><w:tcW w:w="'+w+'" w:type="dxa"/>'+(o.fill?'<w:shd w:val="clear" w:color="auto" w:fill="'+o.fill+'"/>':'')+'<w:tcMar><w:top w:w="70" w:type="dxa"/><w:bottom w:w="70" w:type="dxa"/><w:left w:w="110" w:type="dxa"/><w:right w:w="110" w:type="dxa"/></w:tcMar></w:tcPr>'+para(x,{b:o.b,c:o.c,sz:20,af:0})+'</w:tc>'; }
  function table(rows,w,head){ var bd='<w:tblBorders>'+['top','left','bottom','right','insideH','insideV'].map(function(s){ return '<w:'+s+' w:val="single" w:sz="4" w:space="0" w:color="D9DEE3"/>'; }).join('')+'</w:tblBorders>';
    var x='<w:tbl><w:tblPr><w:tblW w:w="'+w.reduce(function(a,b){return a+b;},0)+'" w:type="dxa"/>'+bd+'<w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>'+w.map(function(v){ return '<w:gridCol w:w="'+v+'"/>'; }).join('')+'</w:tblGrid>';
    if(head) x+='<w:tr><w:trPr><w:tblHeader/></w:trPr>'+head.map(function(h,i){ return cell(h,w[i],{b:1,c:'FFFFFF',fill:'2F6F66'}); }).join('')+'</w:tr>';
    rows.forEach(function(r,ri){ x+='<w:tr><w:trPr><w:cantSplit/></w:trPr>'+r.map(function(c,i){ return cell(c,w[i],{fill:ri%2?'F5F8F7':''}); }).join('')+'</w:tr>'; }); return x+'</w:tbl>'+para('',{af:60}); }
  function docXml(bl){
    var body=bl.map(function(k){
      if(k.t==='title') return para(k.x,{b:1,sz:44,c:'1F4E47',af:40});
      if(k.t==='sub') return para(k.x,{sz:20,c:'6B7780',af:240,line:'2F6F66'});
      if(k.t==='h') return para(k.x,{b:1,sz:27,c:'2F6F66',bf:240,af:100,keep:1});
      if(k.t==='note') return para(k.x,{i:1,sz:17,c:'8A949B',bf:240});
      if(k.t==='kv'){ var x='<w:tbl><w:tblPr><w:tblW w:w="9026" w:type="dxa"/><w:tblBorders>'+['top','bottom','insideH'].map(function(s){ return '<w:'+s+' w:val="single" w:sz="4" w:space="0" w:color="E3E7EA"/>'; }).join('')+'</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid><w:gridCol w:w="3000"/><w:gridCol w:w="6026"/></w:tblGrid>';
        k.rows.forEach(function(r){ x+='<w:tr>'+cell(r[0],3000,{c:'6B7780'})+cell(r[1],6026,{b:1})+'</w:tr>'; }); return x+'</w:tbl>'+para('',{af:60}); }
      if(k.t==='table') return table(k.rows,k.w,k.head); return ''; }).join('');
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+body+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1440" w:bottom="1134" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>'; }
  var CT='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>';
  var RELS='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>';
  var DRELS='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
  var STY='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="21"/><w:lang w:val="en-GB"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>';
  function loadZip(){ return new Promise(function(res,rej){ if(window.JSZip) return res(window.JSZip); var s=document.createElement('script'); s.src='https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'; s.onload=function(){ window.JSZip?res(window.JSZip):rej(new Error('zip')); }; s.onerror=function(){ rej(new Error('zip')); }; document.head.appendChild(s); }); }
  function save(blob,name){ var a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); },1500); }
  function htmlDoc(bl){ /* fallback if the zip library cannot load: Word opens this too */
    var h=bl.map(function(k){ if(k.t==='title') return '<h1 style="color:#1F4E47">'+esc(k.x)+'</h1>'; if(k.t==='sub') return '<p style="color:#6B7780;border-bottom:2px solid #2F6F66;padding-bottom:6px">'+esc(k.x)+'</p>'; if(k.t==='h') return '<h2 style="color:#2F6F66">'+esc(k.x)+'</h2>'; if(k.t==='note') return '<p style="color:#8A949B;font-size:9pt"><i>'+esc(k.x)+'</i></p>';
      if(k.t==='kv') return '<table border="1" cellpadding="6" style="border-collapse:collapse;border-color:#D9DEE3">'+k.rows.map(function(r){ return '<tr><td style="color:#6B7780" width="200">'+esc(r[0])+'</td><td><b>'+esc(r[1])+'</b></td></tr>'; }).join('')+'</table>';
      if(k.t==='table') return '<table border="1" cellpadding="6" style="border-collapse:collapse;border-color:#D9DEE3"><tr>'+k.head.map(function(c){ return '<th style="background:#2F6F66;color:#fff">'+esc(c)+'</th>'; }).join('')+'</tr>'+k.rows.map(function(r){ return '<tr>'+r.map(function(c){ return '<td>'+esc(c)+'</td>'; }).join('')+'</tr>'; }).join('')+'</table>'; return ''; }).join('');
    return '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><style>body{font-family:Calibri,Arial,sans-serif;font-size:11pt}</style></head><body>'+h+'</body></html>'; }
  async function download(x){
    var m=model(x), bl=blocks(m), name='Unit-'+String(m.unit).replace(/[^A-Za-z0-9\-]/g,'')+'-report';
    try{ var Z=await loadZip(), z=new Z(); z.file('[Content_Types].xml',CT); z.folder('_rels').file('.rels',RELS); var w=z.folder('word'); w.file('document.xml',docXml(bl)); w.file('styles.xml',STY); w.folder('_rels').file('document.xml.rels',DRELS);
      var blob=await z.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}); save(blob,name+'.docx'); if(window.sToast) sToast('Word document downloaded'); }
    catch(e){ save(new Blob(['\ufeff'+htmlDoc(bl)],{type:'application/msword'}),name+'.doc'); if(window.sToast) sToast('Downloaded as a Word file'); } }

  /* ---- analysis: what the numbers mean, not just the numbers ---- */
  function dayOf(d){ var m=/(\d{1,2})\s*$/.exec(String(d||'')); return m?+m[1]:null; }
  function nextMonthInfo(m){ var d=new Date(), n=new Date(d.getFullYear(),d.getMonth()+1,1), F=['January','February','March','April','May','June','July','August','September','October','November','December']; return {label:F[n.getMonth()]+' '+n.getFullYear(),due:(+m.dueDay||1)+' '+F[n.getMonth()]+' '+n.getFullYear(),short:MN[n.getMonth()]}; }
  function analyse(m){
    var ch=m.rows.slice().reverse(), n=ch.length, ratio=function(r){ return r.due?Math.min(1,r.paid/r.due):1; }, avg=function(a){ return a.length?a.reduce(function(x,y){return x+y;},0)/a.length:0; };
    /* each month's payment covers its own rent first; anything extra pays off older arrears (oldest first), then becomes credit */
    var q=[], credit=0, res=ch.map(function(){ return {st:'On time',owed:0,cleared:'',lag:0}; });
    ch.forEach(function(r,i){ var own=Math.min(r.paid,r.due), short=Math.max(0,r.due-own);
      if(short>0&&credit>0){ var c=Math.min(credit,short); short-=c; credit-=c; if(short===0) res[i].st='Covered by earlier extra payment'; }
      if(short>0) q.push({i:i,rem:short});
      var ex=Math.max(0,r.paid-r.due);
      while(ex>0&&q.length){ var it=q[0], t=Math.min(ex,it.rem); it.rem-=t; ex-=t; if(it.rem===0){ q.shift(); res[it.i].cleared=String(r.m).replace(' (this month)',''); res[it.i].lag=i-it.i; } else break; }
      credit+=ex; });
    q.forEach(function(it){ res[it.i].owed=it.rem; });
    res.forEach(function(x,i){ var r=ch[i]; if(x.cleared) x.st='Paid late, cleared in '+x.cleared; else if(x.owed>0) x.st=(r.paid>0?'Part paid':'Not paid')+', '+K(x.owed)+' still owed'; });
    var arrears=q.reduce(function(a,it){ return a+it.rem; },0), shortMonths=res.filter(function(x){ return x.cleared||x.owed>0; }), cleared=res.filter(function(x){ return x.cleared; }), lagAvg=cleared.length?Math.round(avg(cleared.map(function(x){return x.lag;}))*10)/10:0;
    var full=res.filter(function(x,i){ return ch[i].due>0&&!x.cleared&&x.owed===0; }).length, recent=ch.slice(-3), prior=ch.slice(-6,-3);
    var trend=prior.length?(avg(recent.map(ratio))-avg(prior.map(ratio))>0.1?'Improving':avg(recent.map(ratio))-avg(prior.map(ratio))<-0.1?'Worsening':'Steady'):'Not enough history yet';
    var days=ch.map(function(r){ return dayOf(r.date); }).filter(function(v){ return v!=null; }), avgDay=days.length?Math.round(avg(days)):null, dueDay=+m.dueDay||null;
    var shortAvg=shortMonths.length?Math.round(avg(shortMonths.map(function(x,i){ return 0; }))):0; shortAvg=ch.filter(function(r){ return r.paid<r.due; }).length?Math.round(avg(ch.filter(function(r){ return r.paid<r.due; }).map(function(r){ return r.due-r.paid; }))):0;
    var cover=m.rent?m.deposit/m.rent:0, score=Math.round(100*(0.6*(n?full/n:1)+0.4*avg(recent.map(ratio)))-(arrears>0?8:0)), level=score>=80?'Low':score>=55?'Medium':'High';
    var ins=[], rec=[];
    ins.push('Paid in full and on time in '+full+' of '+n+' months ('+Math.round(n?full/n*100:0)+'%). Overall '+m.pct+'% of rent due has been collected.');
    if(shortMonths.length) ins.push(shortMonths.length+' month'+(shortMonths.length===1?' was':'s were')+' short; '+cleared.length+' of them '+(cleared.length===1?'was':'were')+' made up later'+(cleared.length?' (about '+lagAvg+' month'+(lagAvg===1?'':'s')+' late)':'')+'. Still unpaid: '+K(arrears)+'.');
    ins.push('Trend: '+trend+(prior.length?' (last 3 months against the 3 before).':'.'));
    if(avgDay&&dueDay) ins.push('Usually pays around day '+avgDay+' of the month; rent is due on day '+dueDay+'.');
    ins.push('Deposit of '+K(m.deposit)+' covers '+(Math.round(cover*10)/10)+' month'+(Math.round(cover*10)/10===1?'':'s')+' of rent.');
    if(m.bal>0) rec.push('Follow up on the '+K(m.bal)+' still owed this month.');
    if(trend==='Worsening') rec.push('Payments are slipping. Speak to the tenant early and agree a plan.');
    if(avgDay&&dueDay&&avgDay>dueDay+2) rec.push('Pays about '+(avgDay-dueDay)+' days late on average. Send a reminder 2 days before the due date.');
    if(m.deposit&&m.rent&&m.deposit<m.rent) rec.push('The deposit is below one month of rent.');
    if(m.moveOut&&m.moveOut.date) rec.push('Leaving on '+m.moveOut.date+'. Plan the inspection. Estimated refund: '+K(Math.max(0,m.deposit-arrears))+' (deposit less arrears).');
    if(!rec.length) rec.push('No action needed. This tenant is paying as expected.');
    /* what if the tenant asks to pay next month instead? */
    var nx=nextMonthInfo(m), maxPaid=Math.max.apply(null,[0].concat(ch.map(function(r){return r.paid;}))), total=arrears+(+m.rent||0), half=Math.ceil(arrears/2/100)*100, plan=(+m.rent||0)+half, canPay=maxPaid>=total, clearRate=shortMonths.length?cleared.length/shortMonths.length:1, depCover=arrears?Math.min(100,Math.round(m.deposit/arrears*100)):100, txt, verdict;
    if(arrears<=0){ verdict='Nothing to defer'; txt='Nothing is outstanding, so there is nothing to defer. If they ask to pay next month, treat it as a new request and agree a date in writing.'; }
    else if(a_ok()){ verdict='Reasonable to allow'; txt='Their record supports it: they have paid '+K(maxPaid)+' in a month before, so '+K(total)+' on '+nx.due+' is realistic'+(shortMonths.length?', and '+cleared.length+' of '+shortMonths.length+' past short months were made up':'')+'. Agree the date in writing.'; }
    else if(!canPay){ verdict='Allow only as a plan'; txt='They have never paid more than '+K(maxPaid)+' in one month, so '+K(total)+' in one go is unlikely. Suggest splitting it: about '+K(plan)+' on '+nx.due+' and the rest the month after.'; }
    else { verdict='Allow with conditions'; txt='Past short months were '+(clearRate<0.34?'rarely':'only sometimes')+' made up later. Allow it only with a part-payment now and a firm date. The deposit covers '+depCover+'% of what is owed.'; }
    function a_ok(){ return level==='Low'&&canPay&&clearRate>=0.5; }
    var def={next:nx,arrears:arrears,rent:+m.rent||0,total:total,maxPaid:maxPaid,cleared:cleared.length,shortN:shortMonths.length,depCover:depCover,verdict:verdict,text:txt,plan:plan,canPay:canPay};
    return {score:score,level:level,trend:trend,full:full,n:n,avgDay:avgDay,ins:ins,rec:rec,ch:ch,res:res,arrears:arrears,def:def,settleOf:function(i){ return res[n-1-i]; }}; }
  function analysisText(m,a){ return 'Analysis of unit '+m.unit+' ('+m.tenant+'): '+a.level+' risk. '+a.ins.slice(0,3).join(' ')+'\nWhat to do: '+a.rec.join(' ')+'\nIf they ask to pay next month: '+a.def.verdict+'. '+a.def.text; }
  /* ---- PDF (same jsPDF + autotable the statements use) ---- */
  function loadJs(src){ return new Promise(function(res,rej){ var s=document.createElement('script'); s.src=src; s.onload=res; s.onerror=function(){ rej(new Error('pdf')); }; document.head.appendChild(s); }); }
  function ensurePdf(){ if(window.jspdf&&window.jspdf.jsPDF&&window.jspdf.jsPDF.API.autoTable) return Promise.resolve();
    return (window.jspdf&&window.jspdf.jsPDF?Promise.resolve():loadJs('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js')).then(function(){ return window.jspdf.jsPDF.API.autoTable?null:loadJs('https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js'); }); }
  function longDate(){ var d=new Date(), F=['January','February','March','April','May','June','July','August','September','October','November','December']; return d.getDate()+' '+F[d.getMonth()]+' '+d.getFullYear(); }
  function buildPdf(x){
    var m=model(x), a=analyse(m), J=window.jspdf.jsPDF, d=new J({unit:'pt',format:'a4'}), W=d.internal.pageSize.getWidth(), H=d.internal.pageSize.getHeight(), M=40, TW=W-2*M, y=54;
    var INK=[29,35,39], SOFT=[110,118,124], LINE=[200,205,207], HEAD=[236,239,240], ST={Low:{t:'Healthy',c:[30,122,77]},Medium:{t:'Needs attention',c:[183,121,31]},High:{t:'At risk',c:[192,57,43]}}[a.level];
    function room(n){ if(y+n>H-60){ d.addPage(); y=54; } }
    function para(t){ d.setFont('helvetica','normal'); d.setFontSize(10.5); d.setTextColor.apply(d,INK); var L=d.splitTextToSize(t,TW); room(L.length*14+8); d.text(L,M,y); y+=L.length*14+8; }
    function head(t){ room(60); y+=10; d.setFont('helvetica','bold'); d.setFontSize(13); d.setTextColor.apply(d,INK); d.text(t,M,y); y+=10; }
    var tbl=function(o){ d.autoTable(Object.assign({startY:y,margin:{left:M,right:M,top:54,bottom:60},theme:'grid',styles:{font:'helvetica',fontSize:9.5,cellPadding:6,textColor:INK,lineColor:LINE,lineWidth:.6},headStyles:{fillColor:HEAD,textColor:INK,fontStyle:'bold'}},o)); y=d.lastAutoTable.finalY+14; };
    d.setFont('helvetica','bold'); d.setFontSize(22); d.setTextColor.apply(d,INK); d.text('Unit '+m.unit+' analysis \u00b7 '+(m.plot||m.landlord),M,y); y+=24;
    d.setFont('helvetica','normal'); d.setFontSize(10); d.setTextColor.apply(d,SOFT); d.text('Prepared '+longDate(),M,y); y+=30;
    d.setFontSize(14); d.setFont('helvetica','bold'); d.setTextColor.apply(d,ST.c); d.text(ST.t,M,y); var sw=d.getTextWidth(ST.t);
    d.setFont('helvetica','normal'); d.setTextColor.apply(d,INK); d.text('  \u00b7  '+m.pct+'% of rent collected ('+a.n+' month'+(a.n===1?'':'s')+')',M+sw,y); y+=26;
    head('Summary'); y+=8;
    para(m.tenant+' rents unit '+m.unit+(m.plot?' at '+m.plot:'')+' for '+K(m.rent)+' a month'+(m.dueDay?', due on day '+m.dueDay:'')+(m.since?'. In the unit since '+m.since:'')+'.');
    para('This month '+K(m.paid)+' has been paid out of '+K(m.rent)+' ('+(m.rent?Math.round(m.paid/m.rent*100):0)+'%).'+(m.bal?' Outstanding: '+K(m.bal)+'.':' Nothing is outstanding.'));
    para('Over '+a.n+' month'+(a.n===1?'':'s')+', rent was paid in full '+a.full+' time'+(a.full===1?'':'s')+' and '+m.pct+'% of the rent due has been collected. Trend: '+a.trend.toLowerCase()+'.'+(a.avgDay&&m.dueDay?' Usually pays around day '+a.avgDay+'.':''));
    para('Deposit held: '+K(m.deposit)+(m.rent?' ('+(Math.round(m.deposit/m.rent*10)/10)+' month'+(Math.round(m.deposit/m.rent*10)/10===1?'':'s')+' of rent)':'')+'.');
    para('Recommendation: '+a.rec.join(' '));
    head('Key figures');
    tbl({body:[['Unit',m.unit],['Plot',m.plot+(m.county?' ('+m.county+')':'')],['Tenant',m.tenant],['Monthly rent',K(m.rent)],['Rent due day',m.dueDay?'Day '+m.dueDay+' of the month':'Not set'],['Status this month',String(m.status).replace(/^./,function(c){return c.toUpperCase();})],['Deposit held',K(m.deposit)],['Total paid',K(m.tpaid)+' of '+K(m.tdue)],['Outstanding (all months)',K(m.arrears)],['Payment trend',a.trend],['Risk level',ST.t]],columnStyles:{0:{fontStyle:'bold',cellWidth:170}}});
    head('Rent history');
    tbl({head:[['Month','Rent due','Paid','Paid on','How it was settled','Still owed']],body:m.rows.map(function(r,i){ var z=a.settleOf(i); return [r.m,K(r.due),K(r.paid),r.date||'-',z.st.replace(/, \d.*still owed$|, KSh.*still owed$/,''),z.owed?K(z.owed):'-']; }),columnStyles:{4:{cellWidth:150}},
      didParseCell:function(h){ if(h.section==='body'&&h.column.index===4){ var v=String(h.cell.raw); h.cell.styles.textColor=/^On time|^Covered/.test(v)?[30,122,77]:/^Paid late/.test(v)?[183,121,31]:[192,57,43]; } }});
    head('If the tenant asks to pay next month'); y+=8;
    para(a.def.verdict+'. '+a.def.text);
    tbl({body:[['Outstanding now',K(a.def.arrears)],['Next month\u2019s rent ('+a.def.next.label+')',K(a.def.rent)],['Total due on '+a.def.next.due,K(a.def.total)],['Most paid in any one month',K(a.def.maxPaid)],['Short months made up later',a.def.cleared+' of '+a.def.shortN],['Deposit cover of the balance',a.def.depCover+'%']].concat(a.def.arrears>0&&!a.def.canPay?[['Suggested split',K(a.def.plan)+' on '+a.def.next.due+', then the rest']]:[]),columnStyles:{0:{fontStyle:'bold',cellWidth:210}}});
    var pc=d.internal.getNumberOfPages(); for(var i=1;i<=pc;i++){ d.setPage(i); d.setFont('helvetica','normal'); d.setFontSize(8.5); d.setTextColor.apply(d,SOFT); d.text('Generated by RentFlow  \u00b7  page '+i+' of '+pc,M,H-30); }
    return d; }
  async function downloadPdf(x){ var m=model(x), name='Unit-'+String(m.unit).replace(/[^A-Za-z0-9\-]/g,'')+'-analysis';
    try{ await ensurePdf(); var d=buildPdf(x); save(d.output('blob'),name+'.pdf'); if(window.sToast) sToast('PDF analysis downloaded'); }
    catch(e){ if(window.sToast) sToast('Could not create the PDF. Check your internet connection and try again.'); } }
  var MFULL={jan:'January',feb:'February',mar:'March',apr:'April',may:'May',jun:'June',jul:'July',aug:'August',sep:'September',oct:'October',nov:'November',dec:'December'};
  function monthAnswer(m,low){
    var mt=/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b(?:\s+(20\d\d))?/.exec(low); if(!mt) return ''; if(mt[1]==='may'&&!/\b(of|in|for|during)\s+may\b/.test(low)&&!mt[2]) return '';
    var rows=m.rows.filter(function(r){ return String(r.m).toLowerCase().indexOf(mt[1])===0&&(!mt[2]||String(r.m).indexOf(mt[2])>=0); });
    if(rows.length) return rows.map(function(r){ return MFULL[mt[1]]+' '+String(r.m).replace(/\D*(20\d\d).*/,'$1')+': '+K(r.paid)+' paid of '+K(r.due)+(r.date?' on '+r.date:'')+(r.paid>=r.due?'':' (short '+K(r.due-r.paid)+')')+'.'; }).join(' ');
    var old=m.rows[m.rows.length-1]; return 'I have no record of '+MFULL[mt[1]]+(mt[2]?' '+mt[2]:'')+' for this unit. Its history starts at '+old.m+'.'; }
  window.rfUnitDoc={analyse:analyse,buildPdf:buildPdf,downloadPdf:downloadPdf,monthAnswer:monthAnswer,find:find,model:model,blocks:blocks,docXml:docXml,summary:summary,download:download,parts:{CT:CT,RELS:RELS,DRELS:DRELS,STY:STY}};
  /* ---- hook into the assistant (outermost, so it sees the sentence first) ---- */
  var prev=window.rfSmart;
  window.rfSmart=function(raw,q,name){
    try{ var r=role(), low=String(raw).toLowerCase();
      if((r==='landlord'||r==='caretaker'||r==='agent')&&/\b(data|details?|info|information|history|report|profile|summary|overview|everything|document|docx|word|pdf|analysis|analyse|analyze|analytics|insights?|assess\w*|performance|about)\b/.test(low)&&!/\b(qr|link|invite|expenses?|remind\w*|statement)\b/.test(low)){
        var hits=find(raw);
        if(hits.length===1){ var x=hits[0], m=model(x), a=analyse(m), wantWord=/\b(word|docx?)\b/.test(low), wantPdf=!wantWord&&/\b(pdf|analysis|analyse|analyze|analytics|insights?|assess\w*|performance)\b/.test(low), wantDoc=wantWord||/\b(document|file|download|export|package|organi[sz]ed)\b/.test(low)&&!wantPdf;
          if(wantPdf) setTimeout(function(){ downloadPdf(x); },350); else if(wantDoc) setTimeout(function(){ download(x); },350);
          if(wantPdf) return {title:'Unit '+m.unit+' · analysis',text:'Preparing your PDF analysis for unit '+m.unit+'. '+analysisText(m,a),actions:[{label:'Download PDF analysis',fn:function(){ downloadPdf(x); }},{label:'Download Word document',fn:function(){ download(x); }}]};
          return {title:'Unit '+m.unit+' · '+m.tenant,text:(wantDoc?'Preparing your Word document for unit '+m.unit+'. ':'')+(monthAnswer(m,low)?monthAnswer(m,low)+'\n':'')+summary(m,/\b(all|full|complete|entire|whole)\b/.test(low)),actions:[{label:'Download PDF analysis',fn:function(){ downloadPdf(x); }},{label:'Download Word document',fn:function(){ download(x); }}]}; }
        if(hits.length>1) return {title:'Which one?',text:'I found '+hits.length+' matches. Pick one and I will bring up the data and rent history.',actions:hits.slice(0,6).map(function(x){ var p=plotOf(x.l,x.t); return {label:'Unit '+x.t.unit+(p.name?' · '+p.name:'')+' · '+x.t.name,fn:function(){ download(x); }}; })};
        if(/\b(unit|house|room|flat|apartment|apt)\b/.test(low)){ var ex=[]; scope().forEach(function(l){ (l.tenants||[]).forEach(function(t){ if(ex.length<5) ex.push(t.unit); }); });
          return {title:'Unit not found',text:'I could not find that unit with a tenant in it. Try the unit label exactly as it appears, for example: give me the data and rent history of unit '+(ex[0]||'A1')+'.'}; }
      } }catch(e){}
    return prev?prev.apply(this,arguments):null; };
})();

