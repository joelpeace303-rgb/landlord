(function(){
  var E=function(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); };
  var K=function(n){ return 'KSh '+Math.round(+n||0).toLocaleString('en-US'); };
  var MS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var COLORS=['#2E6B62','#B5834A','#5B7FD6','#A05BC4','#D9822B','#C0516F','#3F8F6B','#4F7CAC'];
  var ini=function(n){ try{ return initials(n); }catch(e){ return String(n||'?').slice(0,2).toUpperCase(); } };
  function fd(iso){ var d=new Date(iso); return isNaN(d)?String(iso||''):d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}); }
  function ten(m){ m=Math.max(0,Math.round(m)); var y=Math.floor(m/12), r=m%12; return (y?y+' yr'+(y>1?'s':''):'')+(y&&r?' ':'')+(r?r+' mo':'')||'under a month'; }
  function all(){ var rows=[]; (DATA.landlords||[]).forEach(function(l,i){ (l.archive||[]).forEach(function(r){ if(/-DEMO$/.test(r.acct||'')) return; rows.push({r:r,l:l,ci:i}); }); }); rows.sort(function(a,b){ return String(b.r.left).localeCompare(String(a.r.left)); }); return rows; }
  function find(id){ var f=null; all().forEach(function(x){ if(x.r.id===id) f=x; }); return f; }

  /* ---- the analysis, worked out from the saved record ---- */
  function analyse(r){
    var H=(r.history||[]).map(function(h){ var d=+h.due||+r.rent||0, p=+h.paid||0; return {m:h.month||'',d:d,p:p,dt:h.date||'',k:(d>0&&p>=d)?'full':(p>0?'part':'none')}; });
    var due=0,got=0,full=0,part=0,none=0,run=0,best=0;
    H.slice().reverse().forEach(function(h){ due+=h.d; got+=h.p; if(h.k==='full'){ full++; run++; if(run>best) best=run; } else { run=0; if(h.k==='part') part++; else none++; } });
    var rate=due?Math.round(got/due*100):0, avg=H.length?Math.round(got/H.length):0, arrears=Math.max(0,due-got);
    var months=H.length; try{ if(r.since){ var sd=new Date('1 '+r.since); var ed=new Date(r.left); if(!isNaN(sd)&&!isNaN(ed)) months=Math.max(H.length,(ed.getFullYear()-sd.getFullYear())*12+ed.getMonth()-sd.getMonth()); } }catch(e){}
    var rating=rate>=90?'good':(rate>=60?'fair':'risk'), label={good:'Reliable tenant',fair:'Fair payer',risk:'Payment risk'}[rating];
    var ded=(r.deductions||[]).reduce(function(a,x){ return a+(+x.a||0); },0);
    var p1=r.name+' lived in unit '+r.unit+' ('+r.plot+') for '+ten(months)+(r.since?', since '+r.since:'')+' and left on '+fd(r.left)+'.';
    var p2=H.length?('Over the '+H.length+' month'+(H.length===1?'':'s')+' on record they paid '+K(got)+' of '+K(due)+' due ('+rate+'%): '+full+' in full, '+part+' part-paid and '+none+' unpaid. The longest run of full payments was '+best+' month'+(best===1?'':'s')+'.'):'No monthly payments were recorded for this tenant.';
    var p3='Deposit held '+K(r.deposit)+(ded?', less '+K(ded)+' for damage':'')+((+r.owed>0)?', less '+K(r.owed)+' unpaid rent':'')+'. Refund to the tenant: '+K(r.refund)+'.';
    var verdict=rating==='good'?'Verdict: a reliable tenant. Good to let to again.':(rating==='fair'?'Verdict: paid most months but needed reminders. Let to again with a clear due-date reminder.':'Verdict: frequent arrears. Ask for a larger deposit or a guarantor if they apply again.');
    return {H:H,due:due,got:got,full:full,part:part,none:none,best:best,rate:rate,avg:avg,arrears:arrears,months:months,rating:rating,label:label,ded:ded,paras:[p1,p2,p3],verdict:verdict};
  }
  window.rfPastAnalyse=analyse;

  /* ---- sheets ---- */
  function mount(id,cls,html){
    var old=document.getElementById(id); if(old) old.remove();
    var b=document.createElement('div'); b.id=id; b.className='pt-back'+(cls?' '+cls:''); b.innerHTML='<div class="pt-sheet">'+html+'</div>';
    b.addEventListener('click',function(e){ if(e.target===b) closeEl(b); });
    document.body.appendChild(b); requestAnimationFrame(function(){ b.classList.add('on'); }); return b;
  }
  function closeEl(b){ if(!b) return; b.classList.remove('on'); setTimeout(function(){ b.remove(); },300); }
  window.rfPastClose=function(id){ closeEl(document.getElementById(id||'rfPast')); };

  window.rfPastOpen=function(id){
    var f=find(id); if(!f) return; var r=f.r, A=analyse(r), col=COLORS[f.ci%COLORS.length];
    var bars=A.H.slice(0,12).reverse(), pb=bars.map(function(h){ var v=h.d?Math.min(100,Math.round(h.p/h.d*100)):0; return '<i class="'+(h.k==='full'?'':h.k)+'" style="height:'+Math.max(6,v)+'%" title="'+E(h.m)+': '+K(h.p)+' of '+K(h.d)+'"></i>'; }).join('');
    var bl=bars.map(function(h){ return '<span>'+E(String(h.m).slice(0,3))+'</span>'; }).join('');
    var kv=function(k,v,c){ return '<div class="pt-kv'+(c?' '+c:'')+'"><span>'+k+'</span><b>'+v+'</b></div>'; };
    var hist=A.H.map(function(h){ return '<div class="pt-hr"><i class="'+(h.k==='full'?'':h.k)+'"></i><span>'+E(h.m)+'<small>'+(h.dt?'Received '+E(h.dt):(h.p?'Paid':'No payment'))+'</small></span><b>'+K(h.p)+' <small style="display:inline;color:var(--ink-soft)">of '+K(h.d)+'</small></b></div>'; }).join('');
    var html='<div class="pt-grab"></div><div class="pt-head"><div class="pt-av" style="--c:'+col+'">'+E(ini(r.name))+'</div><div><b>'+E(r.name)+'</b><small>Unit '+E(r.unit)+' \u00b7 '+E(r.plot)+' \u00b7 '+E(f.l.name)+'</small></div><button type="button" class="pt-x" aria-label="Close" onclick="rfPastClose(\'rfPast\')">\u2715</button></div>'
      +'<div class="pt-tags"><span class="pt-rate '+A.rating+'">'+A.label+'</span><span>Left '+E(fd(r.left))+'</span><span>Lived '+E(ten(A.months))+'</span><span>Rent '+K(r.rent)+'</span></div>'
      +'<div class="pt-tiles"><div><b>'+A.rate+'%</b><small>Paid of rent due</small></div><div><b>'+A.full+'<span style="font-size:13px;color:var(--ink-soft)">/'+A.H.length+'</span></b><small>Months in full</small></div><div><b>'+(A.avg>=1000?(Math.round(A.avg/100)/10)+'k':A.avg)+'</b><small>Avg per month</small></div><div><b>'+(A.got>=1000?Math.round(A.got/1000)+'k':A.got)+'</b><small>Total paid</small></div></div>'
      +'<div class="pt-card"><h4>Summary</h4>'+A.paras.map(function(p){ return '<p>'+E(p)+'</p>'; }).join('')+'<p class="pt-verdict">'+E(A.verdict)+'</p></div>'
      +(bars.length?'<div class="pt-card"><h4>Payment trend \u00b7 last '+bars.length+' months</h4><div class="pt-bars">'+pb+'</div><div class="pt-bl">'+bl+'</div><div class="pt-leg"><span><em style="background:var(--teal)"></em>Paid</span><span><em style="background:#D9A046"></em>Partial</span><span><em style="background:#D4574D"></em>Unpaid</span></div></div>':'')
      +'<div class="pt-card"><h4>Move-out settlement</h4>'+kv('Deposit held',K(r.deposit))+(r.depositPaid?kv('Deposit received',E(r.depositPaid)):'')
        +(r.deductions||[]).map(function(x){ return kv('Damage: '+E(x.r),'\u2212 '+K(x.a),'neg'); }).join('')+((+r.owed>0)?kv('Unpaid rent taken','\u2212 '+K(r.owed),'neg'):'')+kv('Refund to tenant',K(r.refund),'tot')+kv('Signed off by',E(r.signedBy||r.by||'\u2014'))+(r.phone?kv('Phone',E(r.phone)):'')+kv('Account number',E(r.acct||'\u2014'))+'</div>'
      +'<div class="pt-card"><h4>Payment history</h4>'+(hist||'<div class="pt-empty">No payments recorded.</div>')+'</div>'
      +'<div class="pt-acts"><button type="button" class="pri" onclick="rfArchivePdf(\''+E(r.id)+'\')">Download PDF</button><button type="button" onclick="rfPastClose(\'rfPast\')">Close</button></div>';
    mount('rfPast','',html);
  };
  function rowHTML(x){
    var r=x.r, A=analyse(r), col=COLORS[x.ci%COLORS.length];
    return '<button type="button" class="pt-row" data-s="'+E((r.name+' '+r.unit+' '+r.plot+' '+x.l.name).toLowerCase())+'" onclick="rfPastOpen(\''+E(r.id)+'\')"><div class="pt-av" style="--c:'+col+'">'+E(ini(r.name))+'</div><div class="m"><b>'+E(r.name)+'</b><small>Unit '+E(r.unit)+' \u00b7 '+E(r.plot)+' \u00b7 left '+E(fd(r.left))+'</small></div><div class="r"><b>'+K(A.got)+'</b><span class="pt-chip '+A.rating+'">'+A.label+'</span></div></button>';
  }
  window.rfPastAll=function(landlordId){
    var rows=all().filter(function(x){ return !landlordId||x.l.id===landlordId; });
    var title=landlordId?'Past tenants':'Past tenants \u00b7 all landlords';
    var html='<div class="pt-grab"></div><div class="pt-head"><div class="pt-av" style="--c:#4F7CAC">PT</div><div><b>'+title+'</b><small>'+rows.length+' saved \u00b7 a summary is kept when a tenant moves out</small></div><button type="button" class="pt-x" aria-label="Close" onclick="rfPastClose(\'rfPastList\')">\u2715</button></div>'
      +(rows.length?'<input class="pt-search" type="search" placeholder="Search name, unit or plot" oninput="rfPastFilter(this.value)"><div id="rfPastRows">'+rows.map(rowHTML).join('')+'</div>':'<div class="pt-empty">No past tenants yet. When a tenant moves out and is signed off, their payment analysis and settlement are saved here for future reference.</div>');
    mount('rfPastList','list',html);
  };
  window.rfPastFilter=function(v){ v=String(v||'').trim().toLowerCase(); [].forEach.call(document.querySelectorAll('#rfPastRows .pt-row'),function(b){ b.style.display=(!v||(b.getAttribute('data-s')||'').indexOf(v)>=0)?'':'none'; }); };

  /* ---- panel on the landlord page ---- */
  function panel(l){
    var rows=all().filter(function(x){ return x.l.id===l.id; });
    return '<div class="panel pt-panel" id="ptPanel"><div class="panel-head ov-panel-head"><span>Past tenants</span><span class="ov-count">'+rows.length+'</span></div>'
      +(rows.length?rows.slice(0,6).map(rowHTML).join('')+(rows.length>6?'<button type="button" class="pt-row" onclick="rfPastAll(\''+E(l.id)+'\')"><div class="m"><b>See all '+rows.length+' past tenants</b></div></button>':''):'<div class="pt-empty">No past tenants yet. When a tenant moves out and is signed off, their payment analysis, deposit settlement and history are saved here for future reference.</div>')+'</div>';
  }
  var oLD=window.renderLandlordDrilldown;
  if(typeof oLD==='function') window.renderLandlordDrilldown=function(id){
    var r=oLD.apply(this,arguments);
    try{ if(session&&(session.role==='agent'||session.role==='landlord')){ var l=(DATA.landlords||[]).filter(function(x){ return x.id===id; })[0], pf=document.querySelector('#main .page-fade'); if(l&&pf&&!pf.querySelector('#ptPanel')) pf.insertAdjacentHTML('beforeend',panel(l)); } }catch(e){ console.warn(e); }
    return r;
  };
  var oAL=window.renderAgentLandlords;
  if(typeof oAL==='function') window.renderAgentLandlords=function(){
    var r=oAL.apply(this,arguments);
    /* the Landlords toolbar only keeps + Add landlord */
    return r;
  };

  /* ---- save the whole story when a tenant is signed off ---- */
  var oArch=window.rfArchive;
  window.rfArchive=function(l,t,c,who){
    var before=(l.archive||[])[0]||null;
    try{ if(typeof oArch==='function') oArch.apply(this,arguments); }catch(e){ console.warn(e); }
    try{
      var r=(l.archive||[])[0]; if(!r||r===before) return;
      var cur=MS[new Date().getMonth()]+' '+new Date().getFullYear(), H=(t.history||[]).map(function(h){ return {month:h.month,due:h.due,paid:h.paid,status:h.status,date:h.date||''}; });
      if(!H.some(function(h){ return h.month===cur; })&&(+t.rent||0)>0) H.unshift({month:cur,due:+t.rent||0,paid:+t.paid||0,status:'',date:''});
      r.history=H.slice(0,120); r.since=t.since||''; r.landlordId=l.id; r.landlordName=l.name; r.summaryAt=new Date().toISOString();
      var p=(l.archive||[])[1]; if(p&&p.acct===r.acct&&Math.abs(new Date(p.left)-new Date(r.left))<120000) l.archive.splice(1,1);
      try{ rfSaveData(); }catch(e){}
    }catch(e){ console.warn(e); }
  };
})();
