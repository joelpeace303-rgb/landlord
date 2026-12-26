(function(){
  function K(a){ return String(a==null?'':a).toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/O/g,'0').replace(/I/g,'1'); }
  function U(u){ return String(u==null?'':u).toUpperCase().replace(/\s+/g,''); }
  /* the 3 letters used in every account number: the last word of the landlord's name */
  window.rfSur=function(l){ var w=String(l&&l.name||'').trim().split(/\s+/); return (String(w[w.length-1]||'').replace(/[^A-Za-z]/g,'').slice(0,3).toUpperCase())||'LL'; };
  /* is this account number taken by a tenant, or reserved for a different unit? */
  window.rfAcctUsed=function(acct,l,unit){
    var k=K(acct), uk=unit?U(unit):null;
    return (DATA.landlords||[]).some(function(L){
      if((L.tenants||[]).some(function(t){ return K(t.acct)===k; })) return true;
      return (L.units||[]).some(function(x){ return K(x.acct)===k&&!(L===l&&uk&&U(x.unit)===uk); });
    });
  };
  /* one Paybill for the whole agency; and the system itself makes every account number unique */
  window.rfFixAccts=function(){
    var fixed=0, seen={}, L=(typeof DATA!=='undefined'&&DATA.landlords)||[];
    try{ var ap=(typeof SET!=='undefined')&&SET.agency&&SET.agency.paybill; if(ap) L.forEach(function(l){ if(l.payMode!=='own'&&l.paybill!==ap){ l.paybill=ap; fixed++; } }); }catch(e){}
    L.forEach(function(l){ (l.units||[]).forEach(function(u){ if(u.acct) seen[K(u.acct)]=1; }); });
    L.forEach(function(l){ (l.tenants||[]).forEach(function(t){
      if(!t.acct) return; var k=K(t.acct);
      if(seen[k]&&!(l.units||[]).some(function(u){ return K(u.acct)===k&&U(u.unit)===U(t.unit); })){
        var base=String(t.acct).toUpperCase().replace(/\s+/g,''), n=2, a=base+'-'+n;
        while(seen[K(a)]||rfAcctUsed(a,l,t.unit)) a=base+'-'+(++n);
        t.acct=a; k=K(a); fixed++;
      }
      seen[k]=1;
    }); });
    return fixed;
  };
  setInterval(function(){ try{ if(typeof DATA!=='undefined'&&rfFixAccts()&&window.rfSaveData) rfSaveData(); }catch(e){} },5000);
  window.rfUnitAcct=function(l,unit){ if(!l||!unit) return null; var uk=U(unit), x=(l.units||[]).filter(function(u){ return U(u.unit)===uk; })[0]; return x?x.acct:null; };
  /* which plot a tenant belongs to (tenants without one count towards the first plot) */
  function plotOf(l,t){ var ps=l.plots||[]; return (t.plot&&ps.some(function(p){ return p.id===t.plot; }))?t.plot:(ps[0]&&ps[0].id); }
  /* make an account number for every EMPTY unit that does not have one: units a plot is supposed to have, minus the ones already lived in or reserved */
  window.rfGenUnits=function(l){
    l.units=l.units||[]; var added=[], sur=rfSur(l), have={};
    l.units.forEach(function(u){ have[U(u.unit)]=1; }); (l.tenants||[]).forEach(function(t){ if(t.unit) have[U(t.unit)]=1; });
    (l.plots||[]).forEach(function(p,pi){
      var letter=String.fromCharCode(65+(pi%26)), cap=Math.max(0,Math.min(500,Number(p.houses)||0));
      /* follow the labels already used on this plot (tenants in D1, D2... get D3, D4 next) */
      var pre={}, best=0; (l.tenants||[]).concat(l.units.filter(function(u){ return u.plot===p.id; })).forEach(function(x){ if(x.plot&&x.plot!==p.id&&x.tenant!==undefined) return; var m=String(x.unit||'').toUpperCase().match(/^([A-Z]+)\s*\d+$/); if(m&&((x.plot===p.id)||(!x.plot&&pi===0))){ pre[m[1]]=(pre[m[1]]||0)+1; if(pre[m[1]]>best){ best=pre[m[1]]; letter=m[1]; } } });
      var existing=(l.tenants||[]).filter(function(t){ return plotOf(l,t)===p.id; }).length+l.units.filter(function(u){ return u.plot===p.id; }).length;
      var need=cap-existing, n=1;
      while(need>0&&n<2000){
        var unit=letter+n; n++; if(have[U(unit)]) continue;
        var acct=unit+'-'+sur, base=acct, i=2; while(rfAcctUsed(acct,l,unit)) acct=base+'-'+(i++);
        var row={unit:unit,acct:acct,plot:p.id}; l.units.push(row); added.push(row); have[U(unit)]=1; need--;
      }
    });
    if(added.length){ try{ rfSaveData(); }catch(e){} }
    return {added:added};
  };
  /* every unit of a landlord, with its account number, plot, and who lives there (empty = vacant). Fills in missing numbers first. */
  window.rfUnitRows=function(l){
    try{ rfGenUnits(l); }catch(e){}
    var out=[]; (l.units||[]).forEach(function(u){ out.push({unit:u.unit,acct:u.acct,plot:u.plot,tenant:'',t:null}); });
    (l.tenants||[]).forEach(function(t){ var k=U(t.unit), r=k?out.filter(function(x){ return U(x.unit)===k; })[0]:null;
      if(r){ r.tenant=t.name; r.t=t; r.acct=t.acct||r.acct; r.plot=plotOf(l,t)||r.plot; } else out.push({unit:t.unit||'?',acct:t.acct,plot:plotOf(l,t),tenant:t.name,t:t}); });
    return out;
  };
  /* per plot: location, units, let, vacant, and the vacant units with their numbers */
  window.rfPlotSummary=function(l){
    var rows=rfUnitRows(l);
    return (l.plots||[]).map(function(p){
      var r=rows.filter(function(x){ return x.plot===p.id; }), let_=r.filter(function(x){ return x.tenant; }), vac=r.filter(function(x){ return !x.tenant; });
      return {plot:p,county:p.county||'',units:r,total:r.length,let:let_.length,vacant:vac};
    });
  };
  window.rfAcctList=function(a){ a=a||[]; return a.length<=12?a.join(', '):a.slice(0,8).join(', ')+' … '+a.slice(-2).join(', ')+' ('+a.length+' in all)'; };

  /* ---- a "Units and account numbers" panel on each landlord's page ---- */
  function E(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function Kf(n){ return 'KSh '+Math.round(+n||0).toLocaleString('en-KE'); }
  function panel(l){
    var ps=rfPlotSummary(l), tot=ps.reduce(function(a,x){ return a+x.total; },0), let_=ps.reduce(function(a,x){ return a+x.let; },0);
    return '<div class="panel un-panel"><div class="panel-head"><span>Units and account numbers</span><small>'+let_+' let · '+(tot-let_)+' vacant · '+tot+' in all</small></div>'
      +ps.map(function(x){ return '<div class="un-plot"><div class="un-ph"><b>'+E(x.plot.name)+'</b><span>'+(x.county?E(x.county)+' County · ':'')+x.let+' of '+x.total+' let'+(x.vacant.length?' · '+x.vacant.length+' vacant':'')+'</span></div>'
        +x.units.slice().sort(function(a,b){ return String(a.unit).localeCompare(String(b.unit),undefined,{numeric:true}); }).map(function(u){ return '<div class="un-row'+(u.tenant?'':' vac')+'"><span class="un-u">'+E(u.unit)+'</span><span class="acct-code">'+E(u.acct)+'</span><span class="un-t">'+(u.tenant?E(u.tenant):'<i>Vacant</i>')+'</span><span class="un-r">'+(u.t?Kf(u.t.rent):'')+'</span></div>'; }).join('')+'</div>'; }).join('')+'</div>';
  }
  var o=window.renderLandlordDrilldown;
  if(typeof o==='function') window.renderLandlordDrilldown=function(id){
    var r=o.apply(this,arguments);
//#if app
    try{ var l=DATA.landlords.find(function(x){ return x.id===id; }), pf=document.querySelector('#main .page-fade'); /* panel no longer added to the landlord page */ }catch(e){ console.warn(e); }
//#else
    try{ var l=DATA.landlords.find(function(x){ return x.id===id; }), pf=document.querySelector('#main .page-fade'); if(l&&pf&&!pf.querySelector('.un-panel')) pf.insertAdjacentHTML('beforeend',panel(l)); }catch(e){ console.warn(e); }
//#endif
    return r;
  };
  window.rfUnitsPanel=panel;
})();
