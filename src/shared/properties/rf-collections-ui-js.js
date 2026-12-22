(function(){
  var E=function(x){ return String(x==null?'':x).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  window.collPlot='all';
  function mine(){ return DATA.landlords.filter(function(l){ return session.role!=='landlord'||String(l.id)===String(session.landlordId); }); }
  function plotsOf(){ var L=mine(); return session.role==='landlord'&&L[0]&&(L[0].plots||[]).length>0?L[0]:null; }

  window.setCollFilter=function(f){
    collectionsFilter=f;
    document.querySelectorAll('.toolbar .filter-chip').forEach(function(c){ c.classList.toggle('active',c.dataset.f===f); });
    drawCollections();
  };
  window.setCollPlot=function(pid){ collPlot=pid; drawCollections(); };

  window.drawCollections=function(){
//#if app
    var rows=[]; mine().filter(function(l){ return session.role==='landlord'||!window.collLandlord||window.collLandlord==='all'||String(l.id)===String(window.collLandlord); }).forEach(function(l){ l.tenants.forEach(function(t){ rows.push(Object.assign({},t,{landlord:l.name,plotNm:plotName(l,t)})); }); });
//#else
    var rows=[]; mine().forEach(function(l){ l.tenants.forEach(function(t){ rows.push(Object.assign({},t,{landlord:l.name,plotNm:plotName(l,t)})); }); });
//#endif
    var q=collectionsQuery.trim().toLowerCase();
    var matchQ=function(t){ return !q||t.name.toLowerCase().includes(q)||t.landlord.toLowerCase().includes(q)||(t.plotNm||'').toLowerCase().includes(q)||t.unit.toLowerCase().includes(q); };
    var inPlot=function(t){ return collPlot==='all'||String(t.plot)===String(collPlot); };
    var scope=rows.filter(function(t){ return matchQ(t)&&inPlot(t); });
    var filtered=scope.filter(function(t){ return collectionsFilter==='all'||t.status===collectionsFilter; });
    drawCollHero(scope,collectionsQuery.trim());
    var land=session.role==='landlord';
    document.getElementById('collBody').innerHTML=filtered.map(function(t){ return '<tr data-acct="'+t.acct+'" style="--pct:'+(t.rent?Math.max(0,Math.min(100,Math.round(t.paid/t.rent*100))):0)+'" onclick="showTenantHistory(\''+t.acct+'\')">'
      +'<td data-label="Tenant">'+t.name+'</td>'+(land?'':'<td data-label="Landlord">'+t.landlord+'</td>')
      +'<td data-label="Plot">'+(t.plotNm||'—')+'</td><td data-label="Unit">'+t.unit+'</td>'
      +'<td data-label="Account"><span class="acct-code">'+t.acct+'</span></td><td data-label="Due date">'+dueLabel(t.due)+'</td>'
      +'<td data-label="Rent">'+money(t.rent)+'</td><td data-label="Paid">'+money(t.paid)+'</td><td data-label="Status">'+badge(t.status)+'</td></tr>'; }).join('');
    document.getElementById('collEmpty').innerHTML=filtered.length===0?'<div class="empty-note">No tenants match that search.</div>':'';
    var cnt=document.getElementById('collCount'); if(cnt) cnt.textContent=filtered.length;
    document.querySelectorAll('#collPlots .cp-tab').forEach(function(c){ var on=c.dataset.plot===collPlot; c.classList.toggle('on',on); c.setAttribute('aria-selected',on); });
    var pf=document.querySelector('#main .page-fade');
    if(pf){ pf.dataset.cp=collPlot;   /* All = summary card only; a plot = just that plot's card */
      pf.querySelectorAll('.plot-card').forEach(function(c){ c.classList.toggle('sel',String(c.dataset.pid)===String(collPlot)); if(c.hasAttribute('onclick')) c.removeAttribute('onclick'); }); }
  };

  var o=window.renderAgentCollections;
  window.renderAgentCollections=function(){
//#if app
    collPlot='all'; window.collLandlord='all';
//#else
    collPlot='all';
//#endif
    var r=o.apply(this,arguments);
    try{
//#if app
      if(session.role!=='landlord'&&window.rfLLBtn&&window.rfAllLandlord){
        var tl0=document.querySelector('#main .page-fade .topline');
        if(tl0&&!document.getElementById('collLL')) tl0.insertAdjacentHTML('afterend','<div class="xp-bar" id="collLL"><div class="xp-row">'+window.rfLLBtn('rfCollPickLL',window.rfAllLandlord())+'</div></div>');
      }
//#endif
      var hero=document.getElementById('collHero'); if(hero){ hero.onclick=null; hero.classList.add('coll-static'); }
      var body=document.getElementById('collBody'), panel=body&&body.closest('.panel');
      if(panel) panel.id='tenantsPanel';   /* agents/admins get the same textured, coloured tenant cards */
      if(panel&&!panel.querySelector('#collCount')){
        panel.insertAdjacentHTML('afterbegin','<div class="panel-head ov-panel-head"><span>Tenants</span><span class="ov-count" id="collCount">0</span></div>');
      }
      var L=plotsOf(), pf0=document.querySelector('#main .page-fade');
      if(L&&pf0&&!pf0.querySelector('#collPlots')){
        var tabs='<div class="cp-tabs" id="collPlots" role="tablist" aria-label="Plots"><button type="button" class="cp-tab on" data-plot="all" onclick="setCollPlot(\'all\')"><i></i>All<em>'+L.tenants.length+'</em></button>'
          +L.plots.map(function(pl){ return '<button type="button" class="cp-tab" data-plot="'+E(pl.id)+'" style="--pc:'+(typeof plotColor==='function'?plotColor(L,pl.id):'#2E6B62')+'" onclick="setCollPlot(\''+E(pl.id)+'\')"><i></i>'+E(pl.name)+'<em>'+L.tenants.filter(function(t){ return String(t.plot)===String(pl.id); }).length+'</em></button>'; }).join('')+'</div>';
        var tl=pf0.querySelector('.topline'); if(tl) tl.insertAdjacentHTML('afterend',tabs); else pf0.insertAdjacentHTML('afterbegin',tabs);
      }
      drawCollections();
    }catch(e){ console.warn(e); }
    return r;
  };
})();
