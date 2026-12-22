/* TESTING ONLY: landlord sample data (two plots, 11 tenants, expenses). Everything is tagged demo:true; Remove clears it all. */
(function(){
  var AL='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  function myL(){ return DATA.landlords.find(function(l){ return l.id===session.landlordId; })||DATA.landlords[0]; }
  function save(){ try{ localStorage.setItem('rf_data',JSON.stringify(DATA.landlords)); }catch(e){} try{ if(window.rfSyncNow) window.rfSyncNow(); }catch(e){} }
  function quiet(fn){ var r=window.renderUnits; window.renderUnits=function(){}; try{ fn(); } finally{ window.renderUnits=r; } }
  function again(l){ try{ if(session&&session.role==='landlord') renderLandlordOverview(l.id); }catch(e){} }
  window.ldDemoHas=function(){ var l=myL(); return !!(l&&((l.tenants||[]).some(function(t){return t.demo;})||(l.plots||[]).some(function(p){return p.demo;}))); };
  window.ldDemoLoad=function(){
    var l=myL(); if(!l||ldDemoHas()) return;
    quiet(function(){ if(window.ctuDemoLoad) ctuDemoLoad(); });
    var used={}; DATA.landlords.forEach(function(L){ (L.tenants||[]).forEach(function(t){ if(t.code) used[t.code]=1; }); });
    function code(){ var c; do{ c=''; for(var i=0;i<8;i++) c+=AL[Math.floor(Math.random()*AL.length)]; }while(used[c]); used[c]=1; return c; }
    var MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    function hist(rent,bad){ var o=[],d=new Date(); for(var i=0;i<6;i++){ d.setMonth(d.getMonth()-1); var ok=i>=bad; o.push({month:MN[d.getMonth()]+' '+d.getFullYear(),due:rent,paid:ok?rent:Math.round(rent*0.5),status:ok?'paid':'partial',date:MN[d.getMonth()]+' '+(3+i)}); } return o; }
    var pid='demoh'+Date.now().toString(36);
    (l.plots=l.plots||[]).push({id:pid,name:'Sample Heights',houses:6,county:'Kiambu',demo:true});
    [['Esther Chebet','H1',18000,'paid',0],['David Mwangi','H2',16500,'paid',0],['Lilian Auma','H3',14000,'partial',1],['Kevin Omondi','H4',20000,'overdue',2],['Ann Wambui','H5',15500,'paid',0]].forEach(function(r){
      (l.tenants=l.tenants||[]).push({name:r[0],unit:r[1],plot:pid,acct:r[1]+'-DEMO',rent:r[2],paid:r[3]==='paid'?r[2]:(r[3]==='partial'?Math.round(r[2]/2):0),status:r[3],due:5,history:hist(r[2],r[4]),since:'Jan 2026',phone:'07'+(10000000+Math.floor(Math.random()*89999999)),code:code(),demo:true,deposit:{amount:r[2],paidOn:'3 Jan 2026',deductions:[],arrears:true}});
    });
    (l.expenses=l.expenses||[]).push(
      {id:'demohe1'+Date.now(),label:'Security',amount:6000,target:'plot',plot:'Sample Heights',date:(function(){var d=new Date(),x=new Date(Date.now()-3*864e5);return (x.getMonth()===d.getMonth()?x:d).toISOString();})(),by:'caretaker',who:'Sample',demo:true},
      {id:'demohe2'+Date.now(),label:'Lift repair',amount:9500,target:'plot',plot:'Sample Heights',date:new Date(Date.now()-864e5).toISOString(),by:'caretaker',who:'Sample',demo:true});
    l.houses=(l.plots||[]).reduce(function(a,p){return a+(+p.houses||0);},0);
    save(); if(window.sToast) sToast('Sample data added'); again(l);
  };
  window.ldDemoClear=function(){
    var l=myL(); if(!l) return;
    quiet(function(){ if(window.ctuDemoClear) ctuDemoClear(); });
    l.plots=(l.plots||[]).filter(function(p){return !p.demo;}); l.tenants=(l.tenants||[]).filter(function(t){return !t.demo;}); l.expenses=(l.expenses||[]).filter(function(e){return !e.demo;});
    l.houses=(l.plots||[]).reduce(function(a,p){return a+(+p.houses||0);},0);
    save(); again(l);
  };
  var o=window.renderLandlordOverview;
  window.renderLandlordOverview=function(id){
//#if app
    try{ DATA.landlords.forEach(function(l){ if(typeof l.commissionRate!=='number'||isNaN(l.commissionRate)) l.commissionRate=0.1; }); }catch(e){}
//#else
    try{ DATA.landlords.forEach(function(l){ l.commissionRate=(JSON.parse(localStorage.getItem('rf_host_rates')||'{}')[l.id])||0; }); }catch(e){}
//#endif
    o.apply(this,arguments);
  };
})();
