/* Past tenant record: organised PDF (summary tiles, tenancy + settlement cards, trend, history table grouped by year) */
(function(){
  var K=function(n){ return 'KSh '+Math.round(+n||0).toLocaleString('en-US'); };
  var KS=function(n){ n=Math.round(+n||0); return n>=1000000?(Math.round(n/100000)/10)+'M':(n>=10000?Math.round(n/1000)+'k':(n>=1000?(Math.round(n/100)/10)+'k':String(n))); };
  function fd(iso){ var d=new Date(iso); return isNaN(d)?String(iso||''):d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}); }
  function lib(){ return new Promise(function(res,rej){ if(window.jspdf&&window.jspdf.jsPDF) return res(window.jspdf.jsPDF); var s=document.createElement('script'); s.src='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'; s.onload=function(){ res(window.jspdf.jsPDF); }; s.onerror=function(){ rej(new Error('pdf library')); }; document.head.appendChild(s); }); }
  var TEAL=[46,107,98], INK=[28,36,32], SOFT=[104,116,110], LINE=[222,228,225], TINT=[243,247,245];
  var COL={good:[46,139,106],fair:[201,138,43],risk:[196,71,62]};
  window.rfArchivePdf=async function(id){
    var rec=null,lan=null; (DATA.landlords||[]).forEach(function(l){ (l.archive||[]).forEach(function(r){ if(r.id===id){ rec=r; lan=l; } }); }); if(!rec) return;
    try{
      var J=await lib(), d=new J({unit:'pt',format:'a4'}), W=d.internal.pageSize.getWidth(), H=d.internal.pageSize.getHeight(), M=40, CW=W-2*M, y=0, A=window.rfPastAnalyse(rec);
      var agency=(window.SET&&SET.agency&&SET.agency.name)||(window.session&&session.agencyName)||'RentFlow';
      var fill=function(c){ d.setFillColor(c[0],c[1],c[2]); }, stroke=function(c){ d.setDrawColor(c[0],c[1],c[2]); }, ink=function(c){ d.setTextColor(c[0],c[1],c[2]); };
      var font=function(s,w){ d.setFont('helvetica',w||'normal'); d.setFontSize(s); };
      var card=function(x,yy,w,h){ fill([255,255,255]); stroke(LINE); d.setLineWidth(.8); d.roundedRect(x,yy,w,h,8,8,'FD'); };
      var label=function(t,x,yy){ font(8.5,'bold'); ink(TEAL); d.text(String(t).toUpperCase(),x,yy); };
      var kvList=function(x,yy,w,rows){ rows.forEach(function(r){ font(10,r.b?'bold':'normal'); ink(SOFT); d.text(r.k,x,yy); if(r.neg) d.setTextColor(176,56,50); else ink(INK); d.text(String(r.v),x+w,yy,{align:'right'}); yy+=17; stroke(LINE); d.setLineWidth(.4); d.line(x,yy-11,x+w,yy-11); }); return yy; };
      var footer=function(){ var n=d.internal.getNumberOfPages(); for(var i=1;i<=n;i++){ d.setPage(i); font(8.5); ink([150,160,155]); stroke(LINE); d.setLineWidth(.5); d.line(M,H-36,W-M,H-36); d.text(rec.name+'  \u00b7  Unit '+rec.unit+'  \u00b7  Previous tenant record',M,H-22); d.text('Page '+i+' of '+n,W-M,H-22,{align:'right'}); } };

      /* ---- page 1: header ---- */
      fill(TEAL); d.rect(0,0,W,92,'F'); fill([255,255,255]); d.setGState&&0;
      ink([210,232,226]); font(9,'bold'); d.text(String(agency).toUpperCase(),M,34);
      ink([255,255,255]); font(22,'bold'); d.text('Previous tenant record',M,62);
      ink([210,232,226]); font(9.5); d.text('Generated '+fd(new Date().toISOString()),W-M,34,{align:'right'}); d.text(lan.name+'  \u00b7  '+rec.plot,W-M,62,{align:'right'});

      /* tenant strip */
      y=112; card(M,y,CW,64);
      font(18,'bold'); ink(INK); d.text(rec.name,M+18,y+27);
      font(10.5); ink(SOFT); d.text('Unit '+rec.unit+'   \u00b7   Account '+(rec.acct||'-')+'   \u00b7   Rent '+K(rec.rent)+' / month',M+18,y+47);
      var rc=COL[A.rating]; fill(rc); var bw=d.getTextWidth(A.label)+(font(10,'bold'),d.getTextWidth(A.label))+0; font(10,'bold'); bw=d.getTextWidth(A.label)+28; d.roundedRect(W-M-bw-16,y+20,bw,24,12,12,'F'); ink([255,255,255]); d.text(A.label,W-M-16-bw/2,y+36,{align:'center'});

      /* tiles */
      y+=82; var tw=(CW-3*10)/4, tiles=[[A.rate+'%','Paid of rent due'],[A.full+' / '+A.H.length,'Months paid in full'],['KSh '+KS(A.avg),'Average per month'],['KSh '+KS(A.got),'Total paid']];
      tiles.forEach(function(t,i){ var x=M+i*(tw+10); fill(TINT); stroke(LINE); d.setLineWidth(.6); d.roundedRect(x,y,tw,58,8,8,'FD'); font(18,'bold'); ink(i===0?COL[A.rating]:INK); d.text(t[0],x+tw/2,y+27,{align:'center'}); font(8.5); ink(SOFT); d.text(t[1],x+tw/2,y+43,{align:'center'}); });

      /* tenancy + settlement side by side */
      y+=74; var cw=(CW-12)/2, rowsL=[{k:'Moved in',v:rec.since||'-'},{k:'Left the unit',v:fd(rec.left)},{k:'Lived here',v:(Math.floor(A.months/12)?Math.floor(A.months/12)+' yr'+(Math.floor(A.months/12)>1?'s':'')+' ':'')+(A.months%12?A.months%12+' mo':'')},{k:'Longest full-payment run',v:A.best+' month'+(A.best===1?'':'s')},{k:'Part-paid / unpaid months',v:A.part+' / '+A.none},{k:'Rent shortfall',v:K(A.arrears)},{k:'Signed off by',v:rec.signedBy||rec.by||'-'}];
      var rowsR=[{k:'Deposit held',v:K(rec.deposit),b:1}]; if(rec.depositPaid) rowsR.push({k:'Deposit received',v:rec.depositPaid}); (rec.deductions||[]).forEach(function(x){ rowsR.push({k:'Damage: '+x.r,v:'- '+K(x.a),neg:1}); }); if(+rec.owed>0) rowsR.push({k:'Unpaid rent taken',v:'- '+K(rec.owed),neg:1}); rowsR.push({k:'Refund to tenant',v:K(rec.refund),b:1}); if(rec.phone) rowsR.push({k:'Phone',v:rec.phone});
      var hh=34+Math.max(rowsL.length,rowsR.length)*17+4; card(M,y,cw,hh); card(M+cw+12,y,cw,hh);
      label('Tenancy',M+16,y+20); kvList(M+16,y+42,cw-32,rowsL); label('Move-out settlement',M+cw+28,y+20); kvList(M+cw+28,y+42,cw-32,rowsR);
      y+=hh+14;

      /* summary */
      var paras=A.paras.slice(); var lines=[]; paras.forEach(function(p){ font(10.5); d.splitTextToSize(p,CW-36).forEach(function(l){ lines.push(l); }); lines.push(''); });
      var sh=38+lines.length*14+40; card(M,y,CW,sh); label('Summary',M+16,y+20); font(10.5); ink(INK); var ly=y+40; lines.forEach(function(l){ if(l) d.text(l,M+16,ly); ly+=14; });
      fill([228,241,237]); d.roundedRect(M+14,ly-4,CW-28,28,6,6,'F'); font(10.5,'bold'); ink(TEAL); d.text(d.splitTextToSize(A.verdict,CW-48)[0],M+24,ly+14); y+=sh+14;

      /* trend (last 12 months) */
      var bars=A.H.slice(0,12).reverse();
      if(bars.length){ var th=118; if(y+th>H-50){ d.addPage(); y=48; } card(M,y,CW,th); label('Payment trend \u00b7 last '+bars.length+' months',M+16,y+20);
        var bx=M+22, bw2=(CW-44)/bars.length, base=y+th-30, mh=58;
        bars.forEach(function(h,i){ var v=h.d?Math.min(1,h.p/h.d):0, bh=Math.max(3,v*mh), c=h.k==='full'?COL.good:(h.k==='part'?COL.fair:COL.risk); fill(c); d.roundedRect(bx+i*bw2+3,base-bh,bw2-6,bh,3,3,'F'); font(7.5); ink(SOFT); d.text(String(h.m).slice(0,3),bx+i*bw2+bw2/2,base+11,{align:'center'}); });
        font(8); [['Paid',COL.good],['Partial',COL.fair],['Unpaid',COL.risk]].forEach(function(lg,i){ fill(lg[1]); d.circle(M+W/2-90+i*70,y+th-9,3,'F'); ink(SOFT); d.text(lg[0],M+W/2-83+i*70,y+th-6); });
        y+=th+14; }

      /* ---- payment history table, grouped by year ---- */
      d.addPage(); y=48; font(15,'bold'); ink(INK); d.text('Payment history',M,y); font(9.5); ink(SOFT); d.text('Latest first  \u00b7  '+A.H.length+' months on record  \u00b7  '+K(A.got)+' paid of '+K(A.due)+' due',M,y+16); y+=34;
      var cols=[{t:'Month',x:M+12,a:'left'},{t:'Due',x:M+190,a:'right'},{t:'Paid',x:M+270,a:'right'},{t:'Balance',x:M+350,a:'right'},{t:'Status',x:M+390,a:'left'},{t:'Received',x:W-M-12,a:'right'}];
      var tableHead=function(){ fill(TEAL); d.roundedRect(M,y,CW,22,5,5,'F'); font(8.5,'bold'); ink([255,255,255]); cols.forEach(function(c){ d.text(c.t.toUpperCase(),c.x,y+14,{align:c.a}); }); y+=22; };
      var groups=[], gk={}; A.H.forEach(function(h){ var yr=(String(h.m).match(/(\d{4})\s*$/)||[,'Other'])[1]; if(!gk[yr]){ gk[yr]={yr:yr,rows:[]}; groups.push(gk[yr]); } gk[yr].rows.push(h); });
      tableHead();
      groups.forEach(function(g){
        var due=0,got=0; g.rows.forEach(function(h){ due+=h.d; got+=h.p; }); var rate=due?Math.round(got/due*100):0;
        if(y+24+19>H-50){ d.addPage(); y=48; tableHead(); }
        fill(TINT); d.rect(M,y,CW,22,'F'); font(10,'bold'); ink(INK); d.text(g.yr,M+12,y+15); font(9); ink(SOFT); d.text(K(got)+' of '+K(due)+'  \u00b7  '+rate+'%',W-M-12,y+15,{align:'right'}); y+=22;
        g.rows.forEach(function(h,i){
          if(y+19>H-50){ d.addPage(); y=48; tableHead(); }
          if(i%2===1){ fill([250,252,251]); d.rect(M,y,CW,19,'F'); }
          var bal=Math.max(0,h.d-h.p), c=h.k==='full'?COL.good:(h.k==='part'?COL.fair:COL.risk), st=h.k==='full'?'Paid in full':(h.k==='part'?'Part paid':'Not paid');
          font(9.5); ink(INK); d.text(String(h.m),cols[0].x,y+13); d.text(K(h.d),cols[1].x,y+13,{align:'right'}); d.text(K(h.p),cols[2].x,y+13,{align:'right'});
          if(bal>0) d.setTextColor(176,56,50); else ink(SOFT); d.text(bal>0?K(bal):'-',cols[3].x,y+13,{align:'right'});
          fill(c); d.circle(cols[4].x+3,y+9.5,2.6,'F'); font(9,'bold'); d.setTextColor(c[0],c[1],c[2]); d.text(st,cols[4].x+11,y+13);
          font(9); ink(SOFT); d.text(h.dt?String(h.dt):'-',cols[5].x,y+13,{align:'right'});
          stroke(LINE); d.setLineWidth(.3); d.line(M,y+19,W-M,y+19); y+=19;
        });
      });
      footer();
      d.save('Tenant_'+String(rec.unit).replace(/[^A-Za-z0-9]/g,'')+'_'+String(rec.name).replace(/[^A-Za-z0-9]/g,'_')+'.pdf'); if(window.sToast) sToast('PDF downloaded');
    }catch(e){ console.warn(e); if(window.sToast) sToast('Could not make the PDF. Check your internet and try again.'); }
  };
})();
