/* "Properties" in the landlord sidebar: every plot as a card, plus the tenants with a plot filter. */
(function(){
  function me(){ var sid=(typeof session!=='undefined'&&session)?session.landlordId:null; return (DATA.landlords||[]).filter(function(x){ return String(x.id)===String(sid); })[0]||(DATA.landlords||[])[0]; }
  var PROPS_ITEM='<div class="nav-item" data-props="1" onclick="renderLandlordProperties()"><span class="dot"></span>Properties</div>';
  var TEN_ITEM='<div class="nav-item" data-tenants="1" onclick="renderLandlordTenants()"><span class="dot"></span>Tenants</div>';
  /* landlord menu only (it is the one with "Payout breakdown"): Collections, Properties, Tenants */
  function inject(){
    try{
      var n=document.getElementById('navItems'); if(!n) return;
      var items=[].slice.call(n.querySelectorAll('.nav-item'));
//#if app
      if(!items.length||!items.some(function(i){ return /^\s*Payout breakdown/i.test(i.textContent); })) return;
//#else
      if(!items.length||!items.some(function(i){ return !(typeof session!=='undefined'&&session&&session.role==='caretaker')&&/^\s*Payout breakdown/i.test(i.textContent); })) return;
//#endif
      var coll=items.filter(function(i){ return /^\s*Collections/i.test(i.textContent); })[0]||items[0];
      var props=n.querySelector('[data-props]');
      if(!props){ coll.insertAdjacentHTML('afterend',PROPS_ITEM); props=n.querySelector('[data-props]'); }
      if(props&&!n.querySelector('[data-tenants]')) props.insertAdjacentHTML('afterend',TEN_ITEM);
    }catch(e){}
  }
  var o=window.buildNav;
  window.buildNav=function(){ var r=o.apply(this,arguments); try{ if(session&&session.role==='landlord') inject(); }catch(e){} return r; };
  window.__rfPropsOn=false;
  document.addEventListener('click',function(e){ if(e.target.closest&&e.target.closest('#navItems .nav-item')) window.__rfPropsOn=false; },true);
  var oOv=window.renderLandlordOverview;
  window.renderLandlordOverview=function(){ if(window.__rfPropsOn&&typeof window.renderLandlordProperties==='function') return window.renderLandlordProperties(); return oOv.apply(this,arguments); };
  /* Properties = the properties themselves (no money, no tenants list). Tenants = its own page, details only. */
  var tplot='all', tq='';
  var Ex=function(x){ return String(x==null?'':x).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  function propCards(l){
    return '<div class="plot-grid">'+l.plots.map(function(pl){
      var col=plotColor(l,pl.id), n=l.tenants.filter(function(t){ return String(t.plot)===String(pl.id); }).length, hs=+pl.houses||0, vac=Math.max(0,hs-n);
      var pct=hs?Math.min(100,Math.round(n/hs*100)):0, full=hs>0&&vac===0;
      return '<div class="plot-card pc2 pp" data-pid="'+Ex(pl.id)+'" style="--pc:'+col+'">'
        +'<div class="pp-top"><div class="plot-ic">'+PLOT_ICON+'</div>'
        +'<div class="pc-id"><div class="plot-name">'+Ex(pl.name)+'</div>'+plotCountyHTML(l,pl)+'</div>'
        +'<span class="pp-occ'+(full?' full':'')+'">'+(full?'Fully let':pct+'% let')+'</span></div>'
        +'<div class="pp-bar"><i style="width:'+pct+'%"></i></div>'
        +'<div class="pp-stats"><div><b>'+hs+'</b><span>Houses</span></div><div><b>'+n+'</b><span>Tenants</span></div><div class="'+(vac?'vac':'')+'"><b>'+vac+'</b><span>Vacant</span></div></div>'
        +'<div class="pp-acts"><a class="pp-btn props-go" href="#" onclick="renderLandlordTenants(\''+Ex(pl.id)+'\');return false">View tenants</a>'
        +'<a class="pp-btn pri props-go add" href="#" onclick="rfOpenAddTenant(\''+Ex(pl.id)+'\');return false">+ Add tenant</a></div></div>'; }).join('')+'</div>';
  }
  function tenantRows(l){
    var multi=l.plots.length>1, q=tq.trim().toLowerCase();
    var rows=l.tenants.filter(function(t){ return (tplot==='all'||String(t.plot)===String(tplot))&&(!q||(t.name||'').toLowerCase().indexOf(q)>-1||String(t.unit||'').toLowerCase().indexOf(q)>-1||String(t.phone||'').indexOf(q)>-1); });
    if(!rows.length) return {n:0,html:'<tr><td colspan="7"><div class="empty-note">No tenants to show.</div></td></tr>'};
    return {n:rows.length,html:rows.map(function(t){ var d=t.deposit||{}, amt=Number(d.amount)||0;
      return '<tr class="ten-row" tabindex="0" data-acct="'+Ex(t.acct)+'"><td data-label="Tenant"><span class="t-av" style="--c:'+plotColor(l,t.plot)+'">'+Ex((t.name||'?').trim().split(/\s+/).map(function(w){ return w[0]; }).slice(0,2).join('').toUpperCase())+'</span><span class="t-nm">'+Ex(t.name)+'</span></td>'
        +'<td data-label="House"><span class="hs-chip">'+Ex(t.unit)+'</span></td>'
        +(multi?'<td data-label="Plot">'+plotPillHTML(l,t)+'</td>':'')
        +'<td data-label="Phone">'+(t.phone?Ex(t.phone):'—')+'</td>'
        +'<td data-label="Moved in">'+Ex(t.since||'—')+'</td>'
        +'<td data-label="Deposit">'+(amt>0?money(amt):'None recorded')+'</td>'
        +'<td data-label="Deposit paid on">'+Ex(d.paidOn||'—')+'</td></tr>'; }).join('')};
  }
  function tenantsPanel(l){
    var multi=l.plots.length>1, r=tenantRows(l);
    var chips=multi?'<div class="plot-filter" id="tenPlots"><div class="filter-chip'+(tplot==='all'?' active':'')+'" onclick="tenPlot(\'all\')">All plots<em>'+l.tenants.length+'</em></div>'
      +l.plots.map(function(pl){ return '<div class="filter-chip'+(String(tplot)===String(pl.id)?' active':'')+'" onclick="tenPlot(\''+Ex(pl.id)+'\')">'+Ex(pl.name)+'<em>'+l.tenants.filter(function(t){ return String(t.plot)===String(pl.id); }).length+'</em></div>'; }).join('')+'</div>':'';
    return '<div class="panel" id="tenantsPanel"><div class="panel-head ov-panel-head"><span>Tenants</span><span class="ov-count" id="tenCount">'+r.n+'</span></div>'+chips
      +'<div style="padding:12px 18px 0"><input id="tenQ" value="'+Ex(tq)+'" placeholder="Search name, house or phone" oninput="tenSearch(this.value)" style="width:100%;max-width:300px;padding:10px 14px;border:1px solid var(--line);border-radius:12px;background:var(--panel);color:var(--ink);font:inherit"></div>'
      +'<div class="table-wrap ten-m"><table><thead><tr><th>Tenant</th><th>House</th>'+(multi?'<th>Plot</th>':'')+'<th>Phone</th><th>Moved in</th><th>Deposit</th><th>Deposit paid on</th></tr></thead><tbody id="tenRows">'+r.html+'</tbody></table></div></div>';
  }
  function drawTenants(l){ var b=document.getElementById('tenBody'); if(b) b.innerHTML=tenantsPanel(l); }
//#if app
  window.tenPlot=function(pid){ tplot=pid; var l=me(); if(l) drawTenants(l); };
//#else
  window.tenPlot=function(pid){
    if(String(pid)===String(tplot)) return; tplot=pid; var l=me(); if(!l) return;
    var chips=document.querySelectorAll('#tenPlots>.filter-chip'), tb=document.getElementById('tenRows');
    if(!tb||chips.length!==l.plots.length+1){ drawTenants(l); return; }
    var ids=['all'].concat(l.plots.map(function(pl){ return String(pl.id); }));
    [].forEach.call(chips,function(c,k){ c.classList.toggle('active',ids[k]===String(pid)); });
    rfSmoothRows(tb,function(){ var r=tenantRows(l); tb.innerHTML=r.html; var n=document.getElementById('tenCount'); if(n) n.textContent=r.n; });
  };
//#endif
  window.tenSearch=function(v){ tq=v; var l=me(); if(!l) return; var r=tenantRows(l), tb=document.getElementById('tenRows'); if(tb) tb.innerHTML=r.html; var c=document.getElementById('tenCount'); if(c) c.textContent=r.n; };
  window.renderLandlordProperties=function(){
    var l=me(); if(!l) return;
    var ev=window.event, cur=ev&&ev.currentTarget&&ev.currentTarget.classList&&ev.currentTarget.classList.contains('nav-item')?ev.currentTarget:document.querySelector('#navItems [data-props]');
    setActiveNav(cur);
    var plots=l.plots||[], houses=plots.reduce(function(a,p){ return a+(+p.houses||0); },0);
    document.getElementById('main').innerHTML='<div class="page-fade">'
      +'<div class="topline"><div><h1>Properties</h1><div class="ov-sub">'+plots.length+' propert'+(plots.length===1?'y':'ies')+' · '+houses+' houses</div></div></div>'
      +(plots.length?propCards(l):'<div class="panel empty-note">No properties added yet.</div>')+'</div>';
    window.__rfPropsOn=true;
  };
  window.renderLandlordTenants=function(pid){
    var l=me(); if(!l) return;
    tplot=(typeof pid==='string'&&pid)?pid:'all'; tq='';   /* from a property card: already filtered to it */
    var ev=window.event, cur=ev&&ev.currentTarget&&ev.currentTarget.classList&&ev.currentTarget.classList.contains('nav-item')?ev.currentTarget:document.querySelector('#navItems [data-tenants]');
    setActiveNav(cur);
    window.__rfPropsOn=false;
    document.getElementById('main').innerHTML='<div class="page-fade">'
      +'<div class="topline"><div><h1>Tenants</h1><div class="ov-sub">'+l.tenants.length+' tenant'+(l.tenants.length===1?'':'s')+' · who they are, when they moved in and their deposit</div></div></div>'
      +'<div id="tenBody"></div></div>';
    drawTenants(l);
  };
  /* safety net: whenever the landlord menu (the one with "Payout breakdown") is drawn by any code path, make sure Properties is in it */
  var ensure=inject;
  (function arm(){ var n=document.getElementById('navItems'); if(!n) return setTimeout(arm,300); new MutationObserver(ensure).observe(n,{childList:true}); ensure(); })();
  setInterval(ensure,1200);
  /* the menu may already be built */
  try{ if(window.session&&session.role==='landlord') window.buildNav(); }catch(e){}
})();
