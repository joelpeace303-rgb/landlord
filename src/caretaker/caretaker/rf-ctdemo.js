/* TESTING ONLY: sample units, tenants, deposits and expenses for the caretaker. Everything added is tagged demo:true so one button removes it.
   Remove this whole block later (or set RF_CT_DEMO=false to hide the buttons). */
(function(){
  window.RF_CT_DEMO=!!window.RF_DEMO;
  var AL='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  function code(used){ var c; do{ c=''; for(var i=0;i<8;i++) c+=AL[Math.floor(Math.random()*AL.length)]; }while(used[c]); used[c]=1; return c; }
  function myL(){ return DATA.landlords.find(function(l){ return l.id===session.landlordId; })||DATA.landlords[0]; }
  function save(){ try{ localStorage.setItem('rf_data',JSON.stringify(DATA.landlords)); }catch(e){} try{ if(window.rfSyncNow) window.rfSyncNow(); }catch(e){} }
  function hist(rent,paidN){ var M=['Oct 2026','Sep 2026','Aug 2026','Jul 2026','Jun 2026','May 2026'], o=[]; for(var i=0;i<M.length;i++){ var ok=i>=paidN; o.push({month:M[i],due:rent,paid:ok?rent:Math.round(rent*0.5),status:ok?'paid':'partial',date:(ok?'':'')+M[i].slice(0,3)+' '+(3+i)}); } return o; }
  window.ctuDemoHas=function(){ var l=myL(); return !!(l&&((l.tenants||[]).some(function(t){ return t.demo; })||(l.plots||[]).some(function(p){ return p.demo; }))); };
  window.ctuDemoLoad=function(){
    var l=myL(); if(!l){ return; } if(ctuDemoHas()){ if(window.sToast) sToast('Sample data is already loaded'); return; }
    var used={}; DATA.landlords.forEach(function(L){ (L.tenants||[]).forEach(function(t){ if(t.code) used[t.code]=1; }); });
    var pid='demo'+Date.now().toString(36); (l.plots=l.plots||[]).push({id:pid,name:'Sample Court',houses:8,county:'Nairobi',demo:true});
    var P=[['Grace Wanjiru','D1',9000,9000,1,'paid',true],['Peter Otieno','D2',12000,12000,1,'paid',true],['Mary Achieng','D3',8500,8500,0,'overdue',true],['John Kamau','D4',15000,15000,3,'partial',true],['Faith Njeri','D5',10000,0,1,'paid',false],['Samuel Mutiso','D6',11000,11000,0,'paid',true]];
    (l.tenants=l.tenants||[]).length; P.forEach(function(r,i){
      var t={name:r[0],unit:r[1],plot:pid,acct:r[1]+'-DEMO',rent:r[2],paid:r[5]==='paid'?r[2]:(r[5]==='partial'?Math.round(r[2]/2):0),status:r[5],due:5,history:hist(r[2],r[4]),since:'Mar 2026',phone:'07'+(10000000+Math.floor(Math.random()*89999999)),code:code(used),demo:true,
        deposit:r[6]?{amount:r[3],paidOn:'2 Mar 2026',deductions:[],arrears:true}:{amount:0,deductions:[],arrears:true}};
      if(i===3){ t.moveOut={date:new Date(Date.now()+6*864e5).toISOString().slice(0,10),status:'leaving',by:'Tenant',byRole:'tenant',at:new Date().toISOString(),tenantOk:null,caretakerOk:null,officeOk:null,inspected:false}; }
      l.tenants.push(t); });
    (l.expenses=l.expenses||[]).push(
      {id:'demoe1'+Date.now(),label:'Garbage',amount:1500,target:'plot',plot:'Sample Court',date:new Date(Date.now()-2*864e5).toISOString(),by:'caretaker',who:'Sample',demo:true},
      {id:'demoe2'+Date.now(),label:'Plumbing',amount:2800,target:'unit',unit:'D2',acct:'D2-DEMO',date:(function(){var d=new Date(),x=new Date(Date.now()-864e5);return (x.getMonth()===d.getMonth()?x:d).toISOString();})(),by:'caretaker',who:'Sample',demo:true},
      {id:'demoe3'+Date.now(),label:'Water',amount:1800,target:'plot',plot:'Sample Court',date:new Date().toISOString(),by:'caretaker',who:'Sample',demo:true});
    save(); if(window.sToast) sToast('Sample data added: 6 units, 2 vacant'); if(window.renderUnits) renderUnits(true);
  };
  window.ctuDemoClear=function(){
    var l=myL(); if(!l) return; var ids={}; (l.plots||[]).forEach(function(p){ if(p.demo) ids[p.id]=1; });
    l.plots=(l.plots||[]).filter(function(p){ return !p.demo; }); l.tenants=(l.tenants||[]).filter(function(t){ return !t.demo&&!ids[t.plot]; });
    l.expenses=(l.expenses||[]).filter(function(e){ return !e.demo; }); l.archive=(l.archive||[]).filter(function(a){ return !/-DEMO$/.test(a.acct||''); });
    save(); if(window.sToast) sToast('Sample data removed'); if(window.renderUnits) renderUnits(true);
  };
  var o=window.rfSmart;
  window.rfSmart=function(raw,q,n){ try{ var low=String(q).toLowerCase(), r=(typeof session!=='undefined'&&session&&session.role)||'';
      if(window.RF_CT_DEMO&&(r==='caretaker'||r==='landlord')&&/\b(sample|demo|dummy|test|fake)\b.*\b(data|units|tenants)\b|\b(load|add|fill)\b.*\b(sample|demo|dummy)\b/.test(low)){
        if(/\b(remove|clear|delete|reset|wipe)\b/.test(low)) return {title:'Remove sample data',text:'This removes only the sample units, tenants and expenses. Your real data stays.',actions:[{label:'Remove sample data',fn:function(){ ctuDemoClear(); }}]};
        return {title:'Sample data',text:'I will add 6 sample tenants (one is leaving, one has no deposit), 2 vacant units and 3 expenses so you can test everything.',actions:[{label:'Add sample data',fn:function(){ ctuDemoLoad(); }}]}; }
    }catch(e){} return o?o.apply(this,arguments):null; };
})();
