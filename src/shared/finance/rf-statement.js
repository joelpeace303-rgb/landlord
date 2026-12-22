(function(){
  function E(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function K(n){ return 'KSh '+Math.round(n||0).toLocaleString(); }
  function curLab(){ var d=new Date(); return d.toLocaleString('en',{month:'short'})+' '+d.getFullYear(); }
  function months(l){
    var set={}, cur=curLab(); set[cur]=1;
    (l.tenants||[]).forEach(function(t){ (t.history||[]).forEach(function(h){ if(h.month) set[h.month]=1; }); });
    var arr=Object.keys(set);
    function v(m){ var p=m.split(' '); return new Date(p[0]+' 1, '+p[1]).getTime()||0; }
    return arr.sort(function(a,b){ return v(b)-v(a); });
  }
  function build(l,month){
    var cur=curLab(), isCur=(month===cur), rows=[];
    (l.tenants||[]).forEach(function(t){
      var due, paid, date='';
      if(isCur){ due=t.rent||0; paid=t.paid||0; }
      else{ var h=(t.history||[]).filter(function(x){ return x.month===month; })[0]; if(!h) return; due=h.due||0; paid=h.paid||0; date=h.date||''; }
      rows.push({unit:t.unit||'',name:t.name||'',due:due,paid:paid,bal:Math.max(0,due-paid),date:date});
    });
    var collected=rows.reduce(function(a,r){return a+r.paid;},0), due=rows.reduce(function(a,r){return a+r.due;},0);
    var ac=Math.round(collected*(l.commissionRate||0)), cc=Math.round(collected*(l.caretakerRate||0));
    var exps=isCur?(l.expenses||[]):[], et=exps.reduce(function(a,e){return a+(e.amount||0);},0);
    return {rows:rows,collected:collected,due:due,ac:ac,cc:cc,exps:exps,et:et,net:collected-ac-cc-et,isCur:isCur,month:month};
  }
  function paper(l,m){
    var S=build(l,m), A=(typeof SET!=='undefined'&&SET.agency)||{}, name=A.name||(typeof session!=='undefined'&&session&&session.agencyName)||'RentFlow';
    var h='<div class="st-head"><div><h2>Landlord statement</h2><div class="sub">'+E(l.name)+' · '+E(m)+'</div></div><div style="text-align:right">'
      +(A.logo?'<img src="'+E(A.logo)+'" alt=""><br>':'')+'<b>'+E(name)+'</b><div class="sub">'+E(A.phone||'')+(A.phone&&A.email?' · ':'')+E(A.email||'')+'</div></div></div>';
    h+='<div class="st-sum"><div><small>Rent due</small><b>'+K(S.due)+'</b></div><div><small>Collected</small><b>'+K(S.collected)+'</b></div><div><small>Outstanding</small><b>'+K(Math.max(0,S.due-S.collected))+'</b></div><div><small>Net payout</small><b>'+K(S.net)+'</b></div></div>';
    h+='<h3>Rent by tenant</h3><table><thead><tr><th>Unit</th><th>Tenant</th><th class="r">Due</th><th class="r">Paid</th><th class="r">Balance</th></tr></thead><tbody>'
      +(S.rows.length?S.rows.map(function(r){ return '<tr><td>'+E(r.unit)+'</td><td>'+E(r.name)+'</td><td class="r">'+K(r.due)+'</td><td class="r">'+K(r.paid)+'</td><td class="r">'+(r.bal?K(r.bal):'—')+'</td></tr>'; }).join(''):'<tr><td colspan="5">No rent records for this month.</td></tr>')
      +'<tr><td colspan="2"><b>Total</b></td><td class="r"><b>'+K(S.due)+'</b></td><td class="r"><b>'+K(S.collected)+'</b></td><td class="r"><b>'+K(Math.max(0,S.due-S.collected))+'</b></td></tr></tbody></table>';
    h+='<h3>Deductions</h3><table><tbody>'
      +'<tr><td>Agent commission ('+(+((l.commissionRate||0)*100).toFixed(2))+'%)</td><td class="r">− '+K(S.ac)+'</td></tr>'
      +'<tr><td>Caretaker commission ('+(+((l.caretakerRate||0)*100).toFixed(2))+'%)</td><td class="r">− '+K(S.cc)+'</td></tr>'
      +S.exps.map(function(e){ return '<tr><td>'+E(e.label||'Expense')+'</td><td class="r">− '+K(e.amount)+'</td></tr>'; }).join('')+'</tbody></table>';
    if(!S.isCur) h+='<div class="st-note">Expenses are not dated in the system, so they are only shown on the current month’s statement.</div>';
    h+='<div class="st-net"><span>Net payout to '+E(l.name)+'</span><span>'+K(S.net)+'</span></div>';
    h+='<div class="st-foot">'+E(A.footer||'Thank you.')+' · Generated '+E(new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}))+'</div>';
    return {html:h,S:S};
  }
  function text(l,m,S){
    return '*'+l.name+' — statement for '+m+'*\nRent due: '+K(S.due)+'\nCollected: '+K(S.collected)+'\nOutstanding: '+K(Math.max(0,S.due-S.collected))+'\nAgent commission: '+K(S.ac)+'\nCaretaker commission: '+K(S.cc)+'\nExpenses: '+K(S.et)+'\n*Net payout: '+K(S.net)+'*';
  }
  function loadJs(src){ return new Promise(function(res,rej){ var sc=document.createElement('script'); sc.src=src; sc.onload=res; sc.onerror=function(){ rej(new Error('load '+src)); }; document.head.appendChild(sc); }); }
  function pdfLibs(){
    if(window.jspdf&&window.jspdf.jsPDF&&(window.jspdf.jsPDF.API.autoTable||window.jspdf.autoTable)) return Promise.resolve();
    return loadJs('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js').then(function(){ return loadJs('https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js'); });
  }
  function makePdf(l,m,S){
    return pdfLibs().then(function(){
      var J=window.jspdf.jsPDF, d=new J({unit:'pt',format:'a4'}), W=d.internal.pageSize.getWidth(), M=40, y=46;
      var A=(typeof SET!=='undefined'&&SET.agency)||{}, name=A.name||(typeof session!=='undefined'&&session&&session.agencyName)||'RentFlow';
      var GREEN=[47,122,104];
      function T(n){ return 'KSh '+Math.round(n||0).toLocaleString('en-US'); }
      d.setFont('helvetica','bold'); d.setFontSize(20); d.setTextColor(27,31,36); d.text('Landlord statement',M,y);
      d.setFont('helvetica','normal'); d.setFontSize(11); d.setTextColor(100,110,120); d.text(l.name+'  ·  '+m,M,y+18);
      var rx=W-M;
      if(A.logo){ try{ var pr=d.getImageProperties(A.logo), h=36, w=Math.min(110,h*pr.width/pr.height); d.addImage(A.logo,pr.fileType||'PNG',rx-w,y-22,w,w*pr.height/pr.width>h?h:w*pr.height/pr.width); }catch(e){} }
      d.setFont('helvetica','bold'); d.setFontSize(12); d.setTextColor(27,31,36); d.text(name,rx,y+(A.logo?28:0),{align:'right'});
      d.setFont('helvetica','normal'); d.setFontSize(9); d.setTextColor(100,110,120);
      var ct=[A.phone,A.email].filter(Boolean).join('  ·  '); if(ct) d.text(ct,rx,y+(A.logo?40:14),{align:'right'});
      y+=(A.logo?50:34); d.setDrawColor.apply(d,GREEN); d.setLineWidth(1.6); d.line(M,y,W-M,y); y+=16;
      var bw=(W-2*M-30)/4, items=[['RENT DUE',T(S.due)],['COLLECTED',T(S.collected)],['OUTSTANDING',T(Math.max(0,S.due-S.collected))],['NET PAYOUT',T(S.net)]];
      items.forEach(function(it,i){ var x=M+i*(bw+10); d.setDrawColor(221,227,224); d.setLineWidth(.8); d.roundedRect(x,y,bw,44,6,6); d.setFontSize(7.5); d.setTextColor(100,110,120); d.text(it[0],x+9,y+15); d.setFont('helvetica','bold'); d.setFontSize(12); d.setTextColor(27,31,36); d.text(it[1],x+9,y+34); d.setFont('helvetica','normal'); });
      y+=62;
      d.setFont('helvetica','bold'); d.setFontSize(11); d.setTextColor(27,31,36); d.text('Rent by tenant',M,y); y+=6;
      var body=S.rows.map(function(r){ return [r.unit,r.name,T(r.due),T(r.paid),r.bal?T(r.bal):'-']; });
      if(!body.length) body=[['','No rent records for this month.','','','']];
      d.autoTable({startY:y,head:[['Unit','Tenant','Due','Paid','Balance']],body:body,foot:[['','Total',T(S.due),T(S.collected),T(Math.max(0,S.due-S.collected))]],theme:'plain',margin:{left:M,right:M},
        styles:{fontSize:9.5,cellPadding:6,textColor:[27,31,36],lineColor:[232,236,233],lineWidth:{bottom:.6}},headStyles:{fillColor:[241,245,243],textColor:[85,85,102],fontSize:8,fontStyle:'bold'},footStyles:{fillColor:[255,255,255],fontStyle:'bold'},
        columnStyles:{2:{halign:'right'},3:{halign:'right'},4:{halign:'right'}},didParseCell:function(c){ if(c.section!=='body'&&c.column.index>=2) c.cell.styles.halign='right'; }});
      y=d.lastAutoTable.finalY+20;
      d.setFont('helvetica','bold'); d.setFontSize(11); d.text('Deductions',M,y); y+=6;
      var ded=[['Agent commission ('+(+((l.commissionRate||0)*100).toFixed(2))+'%)','- '+T(S.ac)],['Caretaker commission ('+(+((l.caretakerRate||0)*100).toFixed(2))+'%)','- '+T(S.cc)]].concat(S.exps.map(function(e){ return [e.label||'Expense','- '+T(e.amount)]; }));
      d.autoTable({startY:y,body:ded,theme:'plain',margin:{left:M,right:M},styles:{fontSize:9.5,cellPadding:6,textColor:[27,31,36],lineColor:[232,236,233],lineWidth:{bottom:.6}},columnStyles:{1:{halign:'right'}}});
      y=d.lastAutoTable.finalY+8;
      if(!S.isCur){ d.setFont('helvetica','italic'); d.setFontSize(8.5); d.setTextColor(136,136,85); d.text('Expenses are not dated in the system, so they are only shown on the current month\'s statement.',M,y+8); y+=16; }
      if(y>760){ d.addPage(); y=50; }
      d.setFillColor.apply(d,GREEN); d.roundedRect(M,y+6,W-2*M,40,8,8,'F'); d.setFont('helvetica','bold'); d.setFontSize(13); d.setTextColor(255,255,255);
      d.text('Net payout to '+l.name,M+14,y+31); d.text(T(S.net),W-M-14,y+31,{align:'right'});
      y+=70; d.setDrawColor(221,227,224); d.setLineWidth(.8); d.line(M,y,W-M,y);
      d.setFont('helvetica','normal'); d.setFontSize(8.5); d.setTextColor(100,110,120);
      d.text((A.footer||'Thank you.')+'  ·  Generated '+new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}),M,y+14);
      d.save(('Statement - '+l.name+' - '+m).replace(/[^\w .-]+/g,'')+'.pdf');
    });
  }
  window.rfStatementPdf=function(id,month){
    var l=(typeof DATA!=='undefined'?DATA.landlords:[]).filter(function(x){return x.id===id;})[0]; if(!l) return Promise.reject(new Error('no landlord'));
    var ms=months(l), m=(month&&ms.indexOf(month)>-1)?month:(ms.indexOf(curLab())>-1?curLab():ms[0]);
    return makePdf(l,m,build(l,m));
  };
  window.rfStatementMonths=months;
  window.rfStatement=function(id,want){
    var l=(typeof DATA!=='undefined'?DATA.landlords:[]).filter(function(x){return x.id===id;})[0]; if(!l) return;
    var old=document.getElementById('rf-st'); if(old) old.remove();
    var ms=months(l), cur=ms[0]; var curM=curLab(); if(ms.indexOf(curM)>-1) cur=curM; if(want&&ms.indexOf(want)>-1) cur=want;
    var o=document.createElement('div'); o.id='rf-st';
    o.innerHTML='<div class="st-box"><div class="st-bar"><select id="rfStM">'+ms.map(function(m){return '<option'+(m===cur?' selected':'')+'>'+E(m)+'</option>';}).join('')+'</select><span class="sp"></span><button type="button" id="rfStW">Share on WhatsApp</button><button type="button" id="rfStPr">Print</button><button type="button" class="pri" id="rfStP">Download PDF</button><button type="button" id="rfStX">Close</button></div><div class="st-paper" id="rfStPaper"></div></div>';
    document.body.appendChild(o);
    var cs;
    function draw(){ var m=document.getElementById('rfStM').value; var r=paper(l,m); cs={m:m,S:r.S}; document.getElementById('rfStPaper').innerHTML=r.html; }
    draw();
    document.getElementById('rfStM').onchange=draw;
    document.getElementById('rfStPr').onclick=function(){ var t=document.title; document.title='Statement - '+l.name+' - '+cs.m; window.print(); setTimeout(function(){document.title=t;},800); };
    document.getElementById('rfStP').onclick=function(){ var b=this, tx=b.textContent; b.disabled=true; b.textContent='Preparing…'; makePdf(l,cs.m,cs.S).then(function(){ b.textContent='Downloaded ✓'; setTimeout(function(){ b.textContent=tx; b.disabled=false; },1500); }).catch(function(e){ console.warn(e); b.textContent=tx; b.disabled=false; alert('Could not create the PDF. Check your internet connection and try again, or use Print and choose Save as PDF.'); }); };
    document.getElementById('rfStW').onclick=function(){ var ph=String(l.phone||'').replace(/\D/g,''); if(ph.charAt(0)==='0') ph='254'+ph.slice(1); window.open('https://wa.me/'+ph+'?text='+encodeURIComponent(text(l,cs.m,cs.S)),'_blank'); };
    document.getElementById('rfStX').onclick=function(){ o.remove(); };
    o.addEventListener('click',function(e){ if(e.target===o) o.remove(); });
  };
  var ob=window.renderBreakdownBody;
  if(typeof ob==='function'){
    window.renderBreakdownBody=function(id){
      var r=ob.apply(this,arguments);
      try{ var tl=document.querySelector('#main .topline'); if(tl&&!tl.querySelector('.st-btn')){ var b=document.createElement('button'); b.type='button'; b.className='st-btn'; b.textContent='Statement (PDF)'; b.onclick=function(){ rfStatement(id); }; tl.appendChild(b); } }catch(e){}
      return r;
    };
  }
})();
