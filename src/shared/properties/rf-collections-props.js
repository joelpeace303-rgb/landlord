/* Collections (landlord): same look as the Properties page. Plot cards on top, textured tenants panel below. Clicking a plot filters the table and the summary. */
(function(){
  window.collPlot='all';
  function me(){ var sid=(typeof session!=='undefined'&&session)?session.landlordId:null; return (DATA.landlords||[]).filter(function(x){ return String(x.id)===String(sid); })[0]||(DATA.landlords||[])[0]; }
  /* drawCollections, now with a plot filter */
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
