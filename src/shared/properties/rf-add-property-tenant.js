/* Landlord: "+ Add property" on the Properties page and "+ Add tenant" on the Tenants page (and on each property card). */
(function(){
  function me(){ var sid=(typeof session!=='undefined'&&session)?session.landlordId:null; return (DATA.landlords||[]).filter(function(x){ return String(x.id)===String(sid); })[0]||(DATA.landlords||[])[0]; }
  function isLandlord(){ return typeof session!=='undefined'&&session&&(session.role==='landlord'||session.role==='agent'); }
  function Ex(x){ return rfEsc(x==null?'':x); }
  function U(u){ return String(u==null?'':u).toUpperCase().replace(/\s+/g,''); }
  function done(){ try{ rfSaveData(); }catch(e){} try{ if(typeof rfSyncSoon==='function') rfSyncSoon(); }catch(e){} }
  function toast(t){ try{ if(typeof sToast==='function') sToast(t); }catch(e){} }
  var page='props';

  /* ---------- Add property ---------- */
  window.rfOpenAddProperty=function(){
    var l=me(); if(!l||!isLandlord()) return;
    try{ rfCountyList(); }catch(e){}
    rfModal('Add property','A plot or building you own. Its houses appear as vacant units you can put tenants in.',
      '<div class="field"><label>Property name</label><input type="text" id="apName" placeholder="e.g. Sunrise Court" autocomplete="off"></div>'
      +'<div class="rfa-two"><div class="field"><label>Number of houses</label><input type="number" id="apHouses" min="1" max="500" inputmode="numeric" placeholder="e.g. 12"></div>'
      +'<div class="field"><label>County <span class="rfa-opt">optional</span></label><input type="text" id="apCounty" list="rfCounties" placeholder="e.g. Nyeri" autocomplete="off"></div></div>',
    'Add property',function(o){
      var g=function(id){ return o.querySelector('#'+id).value.trim(); };
      var name=g('apName'), houses=parseInt(g('apHouses'),10);
      if(!name) return 'Give the property a name.';
      if((l.plots||[]).some(function(p){ return String(p.name).toLowerCase()===name.toLowerCase(); })) return 'You already have a property called "'+name+'".';
      if(!(houses>=1&&houses<=500)) return 'Enter how many houses it has (1 to 500).';
      var county=rfCountyNorm(g('apCounty'));
      l.plots=l.plots||[];
      var n=l.plots.length+1, id=l.id+'p'+n; while(l.plots.some(function(p){ return p.id===id; })) id=l.id+'p'+(++n);
      var plot={id:id,name:name,houses:houses}; if(county) plot.county=county;
      l.plots.push(plot);
      l.houses=l.plots.reduce(function(a,p){ return a+(+p.houses||0); },0);
      try{ if(typeof rfGenUnits==='function') rfGenUnits(l); }catch(e){}
      done(); toast(name+' added');
      page='props'; try{ window.renderLandlordProperties(); }catch(e){}
      return '';
    });
  };

  /* ---------- Add tenant ---------- */
  function vacantUnits(l,pid){
    try{ return rfUnitRows(l).filter(function(r){ return r.plot===pid&&!r.tenant; }).map(function(r){ return r; }).sort(function(a,b){ return String(a.unit).localeCompare(String(b.unit),undefined,{numeric:true}); }); }catch(e){ return []; }
  }
  function acctFor(l,unit){
    var a=((window.rfUnitAcct&&rfUnitAcct(l,unit))||(unit+'-'+(window.rfSur?rfSur(l):'LL'))).toUpperCase().replace(/\s+/g,''), base=a, n=2;
    try{ while(window.rfAcctUsed&&rfAcctUsed(a,l,unit)) a=base+'-'+(n++); }catch(e){}
    return a;
  }
  window.rfOpenAddTenant=function(pid){
    var l=me(); if(!l||!isLandlord()) return;
    if(!(l.plots||[]).length){ toast('Add a property first'); rfOpenAddProperty(); return; }
    var first=(typeof pid==='string'&&l.plots.some(function(p){ return p.id===pid; }))?pid:l.plots[0].id;
    var today=new Date().toISOString().slice(0,10);
    var plotSel=l.plots.length>1
      ?'<div class="field"><label>Property</label><select id="atPlot">'+l.plots.map(function(p){ return '<option value="'+Ex(p.id)+'"'+(p.id===first?' selected':'')+'>'+Ex(p.name)+'</option>'; }).join('')+'</select></div>'
      :'<input type="hidden" id="atPlot" value="'+Ex(first)+'">';
    var dueOpts=''; for(var d=1;d<=28;d++) dueOpts+='<option value="'+d+'"'+(d===5?' selected':'')+'>'+d+'</option>';
    var o=rfModal('Add tenant','Put a tenant in a house. They get an account number for paying rent.',
      '<div class="rfa-two"><div class="field"><label>Full name</label><input type="text" id="atName" placeholder="e.g. Jane Wanjiku" autocomplete="off"></div>'
      +'<div class="field"><label>Phone <span class="rfa-opt">optional</span></label><input type="tel" id="atPhone" placeholder="e.g. 0712 345 678" autocomplete="off"></div></div>'
      +plotSel
      +'<div class="field"><label>House / unit</label><input type="text" id="atUnit" list="atUnits" placeholder="Pick a vacant house or type one" autocomplete="off"><datalist id="atUnits"></datalist></div>'
      +'<div class="at-houses" id="atHouses"></div>'
      +'<div class="rfa-acct" id="atAcct"></div>'
      +'<div class="rfa-two"><div class="field"><label>Monthly rent (KSh)</label><input type="number" id="atRent" min="1" inputmode="numeric" placeholder="e.g. 9500"></div>'
      +'<div class="field"><label>Deposit paid (KSh) <span class="rfa-opt">optional</span></label><input type="number" id="atDep" min="0" inputmode="numeric" placeholder="0"></div></div>'
      +'<div class="rfa-two"><div class="field"><label>Moved in</label><input type="date" id="atSince" value="'+today+'"></div>'
      +'<div class="field"><label>Rent due on day</label><select id="atDue">'+dueOpts+'</select></div></div>',
    'Add tenant',function(o){
      var g=function(id){ return o.querySelector('#'+id).value.trim(); };
      var name=g('atName'), unitRaw=g('atUnit'), rent=Number(g('atRent')), dep=Number(g('atDep'))||0, p=g('atPlot');
      if(!name) return 'Enter the tenant\'s name.';
      if(!unitRaw) return 'Choose or type the house the tenant is taking.';
      if(!(rent>0)) return 'Enter the monthly rent.';
      if(rent>5000000) return 'That rent looks too high. Enter it in KSh per month.';
      if(dep<0) return 'The deposit cannot be negative.';
      var unit=unitRaw.toUpperCase().replace(/\s+/g,' ').trim();
      var clash=(l.tenants||[]).filter(function(t){ return U(t.unit)===U(unit); })[0];
      if(clash) return 'House '+clash.unit+' already has a tenant ('+clash.name+').';
      var plot=l.plots.filter(function(x){ return x.id===p; })[0]||l.plots[0];
      /* a house that is not one of the plot's known units: grow the plot's house count if it is full */
      var known=vacantUnits(l,plot.id).some(function(r){ return U(r.unit)===U(unit); });
      var grew=false;
      if(!known){
        var used=0; try{ used=rfUnitRows(l).filter(function(r){ return r.plot===plot.id; }).length; }catch(e){}
        if(used>=(+plot.houses||0)){ plot.houses=(+plot.houses||0)+1; grew=true; l.houses=l.plots.reduce(function(a,x){ return a+(+x.houses||0); },0); }
      }
      var since=g('atSince'), sd=since?new Date(since+'T00:00:00'):new Date();
      var acct=acctFor(l,unit);
      var t={name:name,unit:unit,plot:plot.id,acct:acct,rent:rent,paid:0,status:'overdue',due:parseInt(g('atDue'),10)||5,phone:g('atPhone'),history:[],
        since:sd.toLocaleDateString('en-GB',{month:'short',year:'numeric'}),
        deposit:{amount:dep,deductions:[],arrears:false,paidOn:since||today},
        addedBy:{role:(session&&session.role)||'landlord',name:(session&&session.name)||'Landlord',at:Date.now()}};
      l.tenants.push(t);
      done(); toast(name+' added to '+unit+(grew?' ('+plot.name+' now has '+plot.houses+' houses)':''));
      page='tenants'; try{ window.renderLandlordTenants(); }catch(e){}
      return '';
    });
    /* vacant-unit suggestions + account number preview follow the chosen property and house */
    function refresh(){
      var sel=o.querySelector('#atPlot'), pl=sel&&sel.value, dl=o.querySelector('#atUnits'), v=vacantUnits(l,pl);
      dl.innerHTML=v.map(function(r){ return '<option value="'+Ex(r.unit)+'">'; }).join('');
      var inp=o.querySelector('#atUnit'); inp.placeholder=v.length?('Pick a vacant house, e.g. '+v[0].unit):'Type the house, e.g. A1';
      var hb=o.querySelector('#atHouses'), cur=inp.value.trim().toUpperCase();
      hb.innerHTML=v.length?('<div class="at-h-l">Vacant houses · tap to choose</div><div class="at-h-row">'+v.map(function(r){ return '<button type="button" class="at-h'+(String(r.unit).toUpperCase()===cur?' on':'')+'" data-u="'+Ex(r.unit)+'">'+Ex(r.unit)+'</button>'; }).join('')+'</div>'):'<div class="at-h-l">No vacant houses listed. Type the house number above.</div>';
      var u=inp.value.trim(), box=o.querySelector('#atAcct');
      box.innerHTML=u?'Account number: <b>'+Ex(acctFor(l,u.toUpperCase().replace(/\s+/g,' ')))+'</b>':(v.length?v.length+' vacant house'+(v.length===1?'':'s')+' in this property':'');
    }
    o.querySelector('#atPlot').addEventListener('change',function(){ o.querySelector('#atUnit').value=''; refresh(); });
    o.querySelector('#atUnit').addEventListener('input',refresh);
    o.querySelector('#atHouses').addEventListener('click',function(e){ var bt=e.target.closest&&e.target.closest('.at-h'); if(!bt) return; o.querySelector('#atUnit').value=bt.getAttribute('data-u'); refresh(); });
    refresh();
  };

  /* ---------- buttons on the pages ---------- */
  function addBtn(label,fn){
    var tl=document.querySelector('#main .page-fade .topline'); if(!tl||tl.querySelector('.rf-addbtn')) return;
    var b=document.createElement('button'); b.type='button'; b.className='rfa-add rf-addbtn'; b.textContent='+ '+label; b.onclick=fn; tl.appendChild(b);
  }
  var oP=window.renderLandlordProperties;
  window.renderLandlordProperties=function(){
    var r=oP.apply(this,arguments); page='props';
    try{ if(!isLandlord()) return r;
      addBtn('Add property',function(){ rfOpenAddProperty(); });
      document.querySelectorAll('#main .plot-card.pc2').forEach(function(c){
        var go=c.querySelector('.props-go'), pid=c.getAttribute('data-pid'); if(!go||c.querySelector('.props-go.add')) return;
        var a=document.createElement('a'); a.href='#'; a.className='props-go add'; a.textContent='+ Add tenant';
        a.onclick=function(e){ e.preventDefault(); rfOpenAddTenant(pid); }; go.insertAdjacentElement('afterend',a);
      });
    }catch(e){ console.warn(e); }
    return r;
  };
  var oT=window.renderLandlordTenants;
  window.renderLandlordTenants=function(){
    var r=oT.apply(this,arguments); page='tenants';
    try{ if(isLandlord()) addBtn('Add tenant',function(){ rfOpenAddTenant(); }); }catch(e){ console.warn(e); }
    return r;
  };
})();
