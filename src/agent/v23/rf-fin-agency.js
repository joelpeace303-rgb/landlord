(function(){
  var COL={land:'#3FA88A',exp:'#3B4A63',agent:'#E0524C',care:'#E9B03F'};
  function E(t){ return String(t==null?'':t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  var I={
    warn:'<svg viewBox="0 0 24 24"><path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17.5v.01"/></svg>',
    ok:'<svg viewBox="0 0 24 24"><path d="M4 12l5 5L20 6"/></svg>',
    clock:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    db:'<svg viewBox="0 0 24 24" style="stroke:#2E6B62"><ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/><path d="M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/></svg>',
    scale:'<svg viewBox="0 0 24 24" style="stroke:#E0524C"><path d="M12 4v16M7 20h10M5 7h14"/><path d="M5 7l-3 7a3.5 3.5 0 006 0zM19 7l-3 7a3.5 3.5 0 006 0z"/></svg>'
  };
  /* month calendar: null = this month; past months are read from each tenant's payment history */
  var MS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], month=null, open=false, year=null;
  function nowKey(){ var d=new Date(); return d.getFullYear()*12+d.getMonth(); }
  function name(k){ return MS[k%12]+' '+Math.floor(k/12); }
  function keyOf(label){ var m=/^([A-Za-z]{3})[a-z]*\s+(\d{4})/.exec(label||''); return m?+m[2]*12+MS.indexOf(m[1]):null; }
  function inMonth(l,k){
    var cur=nowKey();
    var ex=(l.expenses||[]).filter(function(e){ var d=new Date(e.date||Date.now()); return (isNaN(d)?cur:d.getFullYear()*12+d.getMonth())===k; });
    var ts=k===cur?l.tenants:l.tenants.map(function(t){ var h=(t.history||[]).filter(function(x){ return keyOf(x.month)===k; })[0]; return h?{paid:+h.paid||0,rent:+h.due||0}:null; }).filter(Boolean);
    return {tenants:ts,expenses:ex,commissionRate:l.commissionRate,caretakerRate:l.caretakerRate};
  }
  function calendar(){
    var cur=nowKey(), sel=month===null?cur:month, y=year===null?Math.floor(sel/12):year;
    var b='<div class="fa-cal"><button type="button" class="fa-card fa-cal-btn" data-cal="toggle"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>'+name(sel)+'</button>';
    if(open){
      b+='<div class="fa-card fa-cal-pop"><div class="fa-cal-hd"><button type="button" data-cal="prev" aria-label="Previous year">&lsaquo;</button><b>'+y+'</b><button type="button" data-cal="next" aria-label="Next year"'+(y>=Math.floor(cur/12)?' disabled':'')+'>&rsaquo;</button></div><div class="fa-cal-grid">';
      for(var i=0;i<12;i++){ var k=y*12+i; b+='<button type="button" data-cal="'+k+'"'+(k===sel?' class="on"':'')+(k>cur?' disabled':'')+'>'+MS[i]+'</button>'; }
      b+='</div></div>';
    }
    return b+'</div>';
  }
  document.addEventListener('click',function(ev){
    var t=ev.target.closest&&ev.target.closest('[data-cal]'), inside=ev.target.closest&&ev.target.closest('.fa-cal');
    if(!t){ if(open&&!inside&&document.querySelector('.fa-cal')){ open=false; drawFinance(); } return; }
    var v=t.getAttribute('data-cal'), cur=nowKey(), sel=month===null?cur:month;
    if(v==='toggle'){ open=!open; year=Math.floor(sel/12); }
    else if(v==='prev') year--; else if(v==='next') year++;
    else { month=+v===cur?null:+v; open=false; }
    drawFinance();
  },true);
  window.drawFinance=function(){
    var scope=financeLandlordId?DATA.landlords.filter(function(l){return l.id===financeLandlordId;}):DATA.landlords;
    var scopeLabel=financeLandlordId?DATA.landlords.find(function(l){return l.id===financeLandlordId;}).name:'All Landlords';
    var k=month===null?nowKey():month, when=month===null?'this month':'in '+name(k);
    scope=scope.map(function(l){ return inMonth(l,k); });
    var sum=function(a,f){return a.reduce(function(s,x){return s+f(x);},0);};
    var collected=sum(scope,function(l){return sum(l.tenants,function(t){return t.paid;});});
    var due=sum(scope,function(l){return sum(l.tenants,function(t){return t.rent;});});
    var receivable=Math.max(0,due-collected);
    var agent=sum(scope,function(l){return Math.round(sum(l.tenants,function(t){return t.paid;})*l.commissionRate);});
    var care=sum(scope,function(l){return Math.round(sum(l.tenants,function(t){return t.paid;})*l.caretakerRate);});
    var exp=sum(scope,function(l){return sum(l.expenses,function(e){return e.amount;});});
    var payL=collected-agent-care-exp;
    var assets=collected+receivable, liab=payL+care+exp, equity=assets-liab;
    var tenants=sum(scope,function(l){return l.tenants.length;});
    var owing=sum(scope,function(l){return l.tenants.filter(function(t){return t.paid<t.rent;}).length;});
    var rate=due?Math.round(collected/due*100):0;
    finSnap={scopeLabel:scopeLabel,total:liab+equity,segs:[
      {k:'Payable to landlords',v:payL,c:'var(--red)'},{k:'Payable to caretakers',v:care,c:'var(--amber)'},
      {k:'Payable for expenses',v:exp,c:'var(--ink-faint)'},{k:'Net position (equity)',v:equity,c:'var(--teal)'}]};
    var cnt=function(n){return '<span class="count-up" data-target="'+n+'">'+money(0)+'</span>';};
    var pct=function(v,t){return t>0?Math.max(0,v)/t*100:0;};
    var bars=[['Payable to Landlords',payL,COL.land],['Expenses',exp,COL.exp],['Agent Commission',agent,COL.agent],['Caretaker Commission',care,COL.care]];
    var R=80,C=2*Math.PI*R,acc=0,arcs='';
    bars.forEach(function(b,i){ var len=pct(b[1],collected)/100*C; if(len<=0)return; var dash=Math.max(0,len-2);
      arcs+='<circle cx="100" cy="100" r="'+R+'" stroke="'+b[2]+'" data-d="'+dash+'" data-c="'+C+'" stroke-dasharray="0 '+C+'" stroke-dashoffset="'+(-acc)+'"/>'; acc+=len; });
    var barRows=bars.map(function(b){ var p=pct(b[1],collected);
      return '<div class="fa-br"><div class="h"><i style="background:'+b[2]+'"></i>'+b[0]+'<span class="a">'+money(Math.max(0,b[1]))+'</span><span class="p">'+p.toFixed(1)+'%</span></div><div class="t"><b data-w="'+p.toFixed(1)+'" style="background:'+b[2]+'"></b></div></div>'; }).join('');
    var row=function(dot,label,v,total,col,val){ return '<div class="fa-row"><i class="d" style="background:'+dot+'"></i>'+label+(total!=null?'<span class="m"><b data-w="'+pct(v,total).toFixed(1)+'" style="background:'+dot+'"></b></span>':'')+'<span class="a'+(total==null?'':'')+'" style="'+(col?'color:'+col:'')+'">'+(val||cnt(v))+'</span></div>'; };
    var area=document.getElementById('financeArea');
    area.innerHTML=calendar()+
    '<div class="fa-grid3">'+
      '<div class="fa-card fa-stat"><span class="l">Total Collections</span><span class="v">'+cnt(collected)+'</span><span class="s">'+scope.length+' landlord'+(scope.length===1?'':'s')+' contributing \u2022 '+rate+'% collected</span><div class="f up">'+I.ok+(tenants-owing)+' of '+tenants+' tenants paid in full</div></div>'+
      '<div class="fa-card fa-stat"><span class="l">Accounts Receivable</span><span class="v">'+cnt(receivable)+'</span><span class="s">Outstanding rent from tenants</span><div class="f warn">'+I.warn+owing+' tenant'+(owing===1?'':'s')+' with a balance</div></div>'+
      '<div class="fa-card fa-stat"><span class="l">Total Portfolio Assets</span><span class="v">'+cnt(assets)+'</span><span class="s">Combined cash &amp; receivables</span><div class="f">'+I.clock+'Live from your records</div></div>'+
    '</div>'+
    '<div class="fa-card fa-cash"><h3>Where the Collected Cash Goes \u2014 '+E(scopeLabel)+'</h3>'+
      (collected?'<div class="fa-cash-in"><div class="fa-donut"><svg viewBox="0 0 200 200"><circle class="tr" cx="100" cy="100" r="'+R+'"/>'+arcs+'</svg><div class="fa-dc"><b>'+cnt(collected)+'</b><span>Total Collected</span></div></div><div class="fa-bars">'+barRows+'</div></div>'
      :'<div class="empty-note" style="padding:26px 0">Nothing collected '+when+'.</div>')+
      '<div class="fa-foot">Collected across '+scope.length+' landlord'+(scope.length===1?'':'s')+' '+when+' \u2022 Distribution verified</div></div>'+
    '<div class="fa-grid2">'+
      '<div class="fa-card fa-bk"><div class="hd"><span class="ic">'+I.db+'</span><div><h3>Assets Breakdown</h3><small>Total Assets: '+money(assets)+'</small></div></div>'+
        row(COL.land,'Cash collected',collected,assets,null)+row(COL.care,'Accounts receivable',receivable,assets,null)+
        '<div class="fa-row tot"><span>Total Assets</span><span class="a">'+cnt(assets)+'</span></div></div>'+
      '<div class="fa-card fa-bk fa-click" onclick="openLiabEquityChart()" title="See the chart"><div class="hd"><span class="ic">'+I.scale+'</span><div><h3>Liabilities &amp; Equity Breakdown</h3><small>Total Liabilities &amp; Equity: '+money(liab+equity)+'</small></div><span class="ok">\u2713 Books Balance</span></div>'+
        row(COL.agent,'Payable to landlords',payL,null)+row(COL.care,'Payable to caretakers',care,null)+row(COL.exp,'Payable for expenses',exp,null)+
        row(COL.land,'Net position (equity)',equity,null,'var(--teal-ink)')+
        '<div class="fa-row tot"><span>Total Liabilities &amp; Equity</span><span class="a">'+cnt(liab+equity)+'</span></div></div>'+
    '</div>';
    var h=document.querySelector('#main .topline h1'); if(h&&!document.getElementById('faSub')){ var s=document.createElement('div'); s.id='faSub'; s.className='fa-sub'; s.textContent='Overview & financial health'; h.parentNode.parentNode.insertBefore(s,h.parentNode.nextSibling); }
    runCountUps(area);
    requestAnimationFrame(function(){requestAnimationFrame(function(){
      area.querySelectorAll('.fa-donut circle[data-d]').forEach(function(c){ c.setAttribute('stroke-dasharray',c.dataset.d+' '+c.dataset.c); });
      area.querySelectorAll('[data-w]').forEach(function(b){ b.style.width=b.dataset.w+'%'; });
    });});
  };
})();
