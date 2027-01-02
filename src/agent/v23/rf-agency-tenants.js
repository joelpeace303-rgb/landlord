/* "Tenants" for the agency: every tenant across all landlords, with a landlord filter and search. Same page and look as the landlord's Tenants page. */
(function(){
  var aq='', alord='all', aplot='all';
  var Ex=function(x){ return String(x==null?'':x).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var ITEM='<div class="nav-item" data-agten="1" onclick="renderAgentTenants()"><span class="dot"></span>Tenants</div>';
  function isAgency(){ return typeof session!=='undefined'&&session&&(session.role==='agent'||session.role==='finance'); }
  function inject(){
    try{
      if(!isAgency()) return;
      var n=document.getElementById('navItems'); if(!n||n.querySelector('[data-agten]')) return;
      var items=[].slice.call(n.querySelectorAll('.nav-item'));
      var coll=items.filter(function(i){ return /^\s*Collections/i.test(i.textContent); })[0];
      if(coll) coll.insertAdjacentHTML('afterend',ITEM);
    }catch(e){}
  }
  var ob=window.buildNav;
  if(typeof ob==='function') window.buildNav=function(){ var r=ob.apply(this,arguments); inject(); return r; };
  (function arm(){ var n=document.getElementById('navItems'); if(!n) return setTimeout(arm,300); new MutationObserver(inject).observe(n,{childList:true}); inject(); })();
  function lands(){ return (typeof DATA!=='undefined'&&DATA.landlords)||[]; }
  function all(){ var r=[]; lands().forEach(function(l){ (l.tenants||[]).forEach(function(t){ r.push({l:l,t:t}); }); }); return r; }
  function rows(){
    var q=aq.trim().toLowerCase();
    var list=all().filter(function(x){
      if(alord!=='all'&&String(x.l.id)!==String(alord)) return false;
      if(aplot!=='all'&&String(x.t.plot)!==String(aplot)) return false;
      if(!q) return true; var t=x.t;
      return (t.name||'').toLowerCase().indexOf(q)>-1||String(t.unit||'').toLowerCase().indexOf(q)>-1||String(t.phone||'').indexOf(q)>-1||(x.l.name||'').toLowerCase().indexOf(q)>-1;
    });
    if(!list.length) return {n:0,html:'<tr><td colspan="7"><div class="empty-note">No tenants to show.</div></td></tr>'};
    return {n:list.length,html:list.map(function(x){ var l=x.l,t=x.t,d=t.deposit||{},amt=Number(d.amount)||0;
      var ini=(t.name||'?').trim().split(/\s+/).map(function(w){ return w[0]; }).slice(0,2).join('').toUpperCase();
      return '<tr class="ten-row" tabindex="0" data-acct="'+Ex(t.acct)+'"><td data-label="Tenant"><span class="t-av" style="--c:'+plotColor(l,t.plot)+'">'+Ex(ini)+'</span><span class="t-nm">'+Ex(t.name)+'</span></td>'
        +'<td data-label="House"><span class="hs-chip">'+Ex(t.unit)+'</span></td>'
        +'<td data-label="Landlord">'+Ex(l.name)+'</td>'
        +'<td data-label="Plot">'+plotPillHTML(l,t)+'</td>'
        +'<td data-label="Phone">'+(t.phone?Ex(t.phone):'—')+'</td>'
        +'<td data-label="Moved in">'+Ex(t.since||'—')+'</td>'
        +'<td data-label="Deposit">'+(amt>0?money(amt):'None recorded')+'</td></tr>'; }).join('')};
  }
  function panel(){
    var L=lands(), r=rows(), total=all().length;
    var chips=L.length>1?'<div class="plot-filter" id="tenPlots"><div class="filter-chip'+(alord==='all'?' active':'')+'" onclick="agTenLord(\'all\')">All landlords<em>'+total+'</em></div>'
      +L.map(function(l){ return '<div class="filter-chip'+(String(alord)===String(l.id)?' active':'')+'" onclick="agTenLord(\''+Ex(l.id)+'\')">'+Ex(l.name)+'<em>'+(l.tenants||[]).length+'</em></div>'; }).join('')+'</div>':'';
    var PL=[]; L.forEach(function(l){ if(alord==='all'||String(l.id)===String(alord)) (l.plots||[]).forEach(function(p){ PL.push({l:l,p:p,n:(l.tenants||[]).filter(function(t){ return String(t.plot)===String(p.id); }).length}); }); });
    var pchips=PL.length>1?'<div class="plot-filter" id="tenPlotsB"><div class="filter-chip'+(aplot==='all'?' active':'')+'" onclick="agTenPlot(\'all\')">All plots<em>'+PL.reduce(function(a,x){ return a+x.n; },0)+'</em></div>'
      +(alord==='all'?[]:PL).map(function(x){ return '<div class="filter-chip'+(String(aplot)===String(x.p.id)?' active':'')+'" data-pid="'+Ex(x.p.id)+'" title="'+Ex(x.l.name)+'" onclick="agTenPlot(\''+Ex(x.p.id)+'\')">'+Ex(x.p.name)+'<em>'+x.n+'</em></div>'; }).join('')+'</div>':'';
    return '<div class="panel" id="tenantsPanel"><div class="panel-head ov-panel-head"><span>Tenants</span><span class="ov-count" id="tenCount">'+r.n+'</span></div>'+chips+pchips
      +'<div style="padding:12px 18px 0"><input id="tenQ" value="'+Ex(aq)+'" placeholder="Search name, house, phone or landlord" oninput="agTenSearch(this.value)" style="width:100%;max-width:340px;padding:10px 14px;border:1px solid var(--line);border-radius:12px;background:var(--panel);color:var(--ink);font:inherit"></div>'
      +'<div class="table-wrap ten-m"><table><thead><tr><th>Tenant</th><th>House</th><th>Landlord</th><th>Plot</th><th>Phone</th><th>Moved in</th><th>Deposit</th></tr></thead><tbody id="tenRows">'+r.html+'</tbody></table></div></div>';
  }
  function draw(){ var b=document.getElementById('tenBody'); if(b) b.innerHTML=panel(); }
  window.agTenLord=function(id){
    if(String(id)===String(alord)) return; alord=id; aplot='all';
    var tb=document.getElementById('tenRows'), lc=document.querySelectorAll('#tenPlots>.filter-chip');
    if(!tb||!lc.length||!window.rfSmoothRows){ draw(); return; }
    [].forEach.call(lc,function(c){ var m=/agTenLord\('([^']*)'\)/.exec(c.getAttribute('onclick')||''); c.classList.toggle('active',!!m&&m[1]===String(id)); });
    /* the plot chips belong to the chosen landlord: swap just that strip, fade the rows, keep the rest still */
    var tmp=document.createElement('div'); tmp.innerHTML=panel(); var np=tmp.querySelector('#tenPlotsB'), op=document.getElementById('tenPlotsB'), lp=document.getElementById('tenPlots');
    if(op&&np) op.replaceWith(np); else if(op) op.remove(); else if(np&&lp) lp.insertAdjacentElement('afterend',np);
    rfSmoothRows(tb,function(){ var r=rows(); tb.innerHTML=r.html; var n=document.getElementById('tenCount'); if(n) n.textContent=r.n; });
  };
  window.agTenPlot=function(id){
    if(String(id)===String(aplot)) return; aplot=id;
    var chips=document.querySelectorAll('#tenPlotsB>.filter-chip'), tb=document.getElementById('tenRows');
    if(!tb||!window.rfSmoothRows){ draw(); return; }
    [].forEach.call(chips,function(c){ c.classList.toggle('active',(c.getAttribute('data-pid')||'all')===String(id)); });
    rfSmoothRows(tb,function(){ var r=rows(); tb.innerHTML=r.html; var n=document.getElementById('tenCount'); if(n) n.textContent=r.n; });
  };
  window.agTenSearch=function(v){ aq=v; var r=rows(), tb=document.getElementById('tenRows'); if(tb) tb.innerHTML=r.html; var c=document.getElementById('tenCount'); if(c) c.textContent=r.n; };
  window.renderAgentTenants=function(){
    aq=''; alord='all'; aplot='all';
    var ev=window.event, cur=ev&&ev.currentTarget&&ev.currentTarget.classList&&ev.currentTarget.classList.contains('nav-item')?ev.currentTarget:document.querySelector('#navItems [data-agten]');
    try{ setActiveNav(cur); }catch(e){}
    var n=all().length, nl=lands().length;
    document.getElementById('main').innerHTML='<div class="page-fade"><div class="topline"><div><h1>Tenants</h1><div class="ov-sub">'+n+' tenant'+(n===1?'':'s')+' across '+nl+' landlord'+(nl===1?'':'s')+' · who they are, when they moved in and their deposit</div></div></div><div id="tenBody"></div></div>';
    draw();
  };
  try{ if(isAgency()) window.buildNav(); }catch(e){}
})();
