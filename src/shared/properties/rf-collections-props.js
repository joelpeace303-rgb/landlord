/* Collections (landlord): same look as the Properties page. Plot cards on top, textured tenants panel below. Clicking a plot filters the table and the summary. */
(function(){
  window.collPlot='all';
  function me(){ var sid=(typeof session!=='undefined'&&session)?session.landlordId:null; return (DATA.landlords||[]).filter(function(x){ return String(x.id)===String(sid); })[0]||(DATA.landlords||[])[0]; }
  /* drawCollections, now with a plot filter */
  window.drawCollections=function(){
    var rows=[];
    DATA.landlords.filter(function(l){ return session.role!=='landlord'||l.id===session.landlordId; }).forEach(function(l){ l.tenants.forEach(function(t){ rows.push(Object.assign({},t,{landlord:l.name,plotNm:plotName(l,t)})); }); });
    var q=collectionsQuery.trim().toLowerCase();
    var matchQ=function(t){ return !q||t.name.toLowerCase().includes(q)||t.landlord.toLowerCase().includes(q)||(t.plotNm||'').toLowerCase().includes(q)||t.unit.toLowerCase().includes(q); };
    var inPlot=function(t){ return collPlot==='all'||String(t.plot)===String(collPlot); };
    var scoped=rows.filter(inPlot);
    var filtered=scoped.filter(function(t){ return (collectionsFilter==='all'||t.status===collectionsFilter)&&matchQ(t); });
    drawCollHero(scoped.filter(matchQ),collectionsQuery.trim());
    if(collPlot!=='all'&&!q){ var lab=document.getElementById('chLabel'), pn=(scoped[0]&&scoped[0].plotNm)||''; if(lab&&pn) lab.textContent='Collected this month — '+pn; }
    document.getElementById('collBody').innerHTML=filtered.map(function(t){ return '<tr data-acct="'+t.acct+'" style="--pct:'+(t.rent?Math.max(0,Math.min(100,Math.round(t.paid/t.rent*100))):0)+'" onclick="showTenantHistory(\''+t.acct+'\')">'
      +'<td data-label="Tenant">'+t.name+'</td>'
      +(session.role==='landlord'?'':'<td data-label="Landlord">'+t.landlord+'</td>')
      +'<td data-label="Plot">'+(t.plotNm||'—')+'</td><td data-label="Unit">'+t.unit+'</td>'
      +'<td data-label="Account"><span class="acct-code">'+t.acct+'</span></td>'
      +'<td data-label="Due date">'+dueLabel(t.due)+'</td><td data-label="Rent">'+money(t.rent)+'</td><td data-label="Paid">'+money(t.paid)+'</td>'
      +'<td data-label="Status">'+badge(t.status)+'</td></tr>'; }).join('');
    document.getElementById('collEmpty').innerHTML=filtered.length===0?'<div class="empty-note">No tenants match that search.</div>':'';
  };
  window.collPlotPick=function(pid){
    collPlot=(String(collPlot)===String(pid))?'all':pid;
    document.querySelectorAll('#main .plot-card').forEach(function(c){ c.classList.toggle('on',collPlot!=='all'&&String(c.dataset.pid)===String(collPlot)); });
    drawCollections();
  };
  var o=window.renderAgentCollections;
  window.renderAgentCollections=function(){
    collPlot='all';
    var r=o.apply(this,arguments);
    try{
      if(session.role!=='landlord') return r;
      var l=me(), pf=document.querySelector('#main .page-fade'); if(!l||!pf||!(l.plots||[]).length||pf.querySelector('.plot-grid')) return r;
      var tb=pf.querySelector('.toolbar'); if(!tb) return r;
      tb.insertAdjacentHTML('beforebegin',plotSectionHTML(l,false));
      pf.querySelectorAll('.plot-card').forEach(function(c){ c.removeAttribute('onclick'); c.onclick=function(){ collPlotPick(c.dataset.pid); }; });
      var panel=tb.nextElementSibling; if(panel&&panel.classList.contains('panel')) panel.id='tenantsPanel';
    }catch(e){ console.warn(e); }
    return r;
  };
})();
