/* Agent and finance: Payout breakdown, one landlord at a time, in the same layout the landlord sees (with the agency commission as its own slice). */
(function(){
  var E=function(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); };
  window.rfRatesCard=function(l,edit){
    var pc=function(r){ return +((+r||0)*100).toFixed(2); };
    var row=function(label,f,v){ return '<div class="rt-row"><span>'+label+'</span>'+(edit?'<span class="rate-field"><input type="number" min="0" max="100" step="0.5" value="'+pc(v)+'" class="rate-input" onchange="updateRate(\''+E(l.id)+'\',\''+f+'\',this.value);rfRgSync(DATA.landlords.filter(function(x){return x.id===\''+E(l.id)+'\';})[0])"><span class="pct">%</span></span>':'<b>'+pc(v)+'%</b>')+'</div>'; };
    return '<div class="panel rt-card"><div class="panel-head">Rates agreed with '+E(l.name)+'</div>'+row('Agency commission','commissionRate',l.commissionRate)+row('Caretaker commission','caretakerRate',l.caretakerRate)+'</div>';
  };

  window.rfAgEarn=function(sel){
    try{
      var k=rfBdKey(), L=DATA.landlords||[], K=function(n){ return money(n); };
      var rows=L.map(function(l){ var c=0,n=0; (l.tenants||[]).forEach(function(t){ c+=rfBdPaidFor(t,k); n++; }); return {l:l,n:n,coll:c,com:Math.round(c*(+l.commissionRate||0))}; }).sort(function(a,b){ return b.com-a.com; });
      var tot=rows.reduce(function(a,r){ return a+r.com; },0), mx=Math.max.apply(null,rows.map(function(r){ return r.com; }).concat([1]));
      var h='<div class="panel ag-earn"><div class="panel-head">Commission by landlord</div>'+rows.map(function(r){ return '<div class="ae-row'+(r.l.id===sel.id?' me':'')+'" onclick="renderAgentBreakdownFor(\''+E(r.l.id)+'\')"><div><b>'+E(r.l.name)+'</b><small>'+r.n+' tenant'+(r.n===1?'':'s')+' \u00b7 '+K(r.coll)+' collected</small></div><span class="ae-rate">'+(+((+r.l.commissionRate||0)*100).toFixed(1))+'%</span><div class="ae-bar"><i style="width:'+Math.round(r.com/mx*100)+'%"></i></div><b class="ae-am">'+K(r.com)+'</b></div>'; }).join('')+'<div class="ae-tot"><span>Total commission</span><span>'+K(tot)+'</span></div></div>';
      var ms=[5,4,3,2,1,0].map(function(i){ var key=rfBdPrev(i), v=0; L.forEach(function(l){ var c=0; (l.tenants||[]).forEach(function(t){ c+=rfBdPaidFor(t,key); }); v+=Math.round(c*(+l.commissionRate||0)); }); return {key:key,v:v,cur:i===0}; });
      var m2=Math.max.apply(null,ms.map(function(m){ return m.v; }).concat([1]));
      h+='<div class="panel ag-earn"><div class="panel-head">Commission, last 6 months</div><div class="ae-chart">'+ms.map(function(m){ return '<div class="ae-col'+(m.cur?' on':'')+'"><em>'+(m.v>=1000?Math.round(m.v/1000)+'k':m.v)+'</em><i style="height:'+Math.max(4,Math.round(m.v/m2*100))+'px"></i><span>'+rfBdMonthName(m.key)+'</span></div>'; }).join('')+'</div></div>';
      return h;
    }catch(e){ return ''; }
  };
  function pick(){ var L=DATA.landlords||[]; if(window.__rfPayLL!=='all'&&!L.some(function(l){ return l.id===window.__rfPayLL; })) window.__rfPayLL=(L[0]||{}).id; return window.__rfPayLL; }
  function title(){ try{ if(session.role==='agent'){ var h=document.querySelector('#main .topline h1'); if(h) h.textContent='Earnings'; } }catch(e){} }
  window.renderAgentBreakdown=function(){ var id=pick(); try{ setActiveNav(event?event.currentTarget:null); }catch(e){} var r=window.renderBreakdownBody(id); title(); return r; };
  window.renderAgentBreakdownFor=function(id){ window.__rfPayLL=id; var m=document.getElementById('main'); if(m) m.innerHTML=''; var r=window.renderBreakdownBody(id); title(); return r; };
  function trimNav(){ try{ [].forEach.call(document.querySelectorAll('#navItems .nav-item'),function(i){ if(i.hasAttribute('data-mp')||/^\s*(Move-outs|M-Pesa)\s*$/.test(i.textContent)) i.remove(); }); }catch(e){} }
  (function arm(){ var n=document.getElementById('navItems'); if(!n) return setTimeout(arm,300); new MutationObserver(trimNav).observe(n,{childList:true}); trimNav(); })();
  var ob=window.buildNav;
  window.buildNav=function(){ var r=ob.apply(this,arguments);
    try{ if(session&&(session.role==='agent'||session.role==='finance')){ var n=document.getElementById('navItems'); if(n&&session.role==='agent'){ [].forEach.call(n.querySelectorAll('.nav-item'),function(i){ if(/^\s*Earnings\s*$/.test(i.textContent)) i.setAttribute('onclick','renderAgentBreakdown()'); }); }
    if(n&&session.role==='finance'&&!n.querySelector('[data-pb]')){
      var items=[].slice.call(n.querySelectorAll('.nav-item')), at=items.filter(function(i){ return /^\s*(Finance|Expenses)\s*$/.test(i.textContent); }).pop()||items[items.length-1];
      if(at) at.insertAdjacentHTML('afterend','<div class="nav-item" data-pb="1" onclick="renderAgentBreakdown()"><span class="dot"></span>Payout breakdown</div>'); } } }catch(e){}
    return r; };
})();
