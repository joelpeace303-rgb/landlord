/* Sample data stays useful: if the sample (demo) data is loaded but nothing is logged this month, add a few sample expenses dated this month. Tagged demo, so "Remove sample data" clears them too. */
(function(){
  function ym(d){ var x=new Date(d); return isNaN(x)?null:x.getFullYear()+'-'+x.getMonth(); }
  function ensure(){
    if(!window.RF_DEMO) return;
    try{
      if(typeof DATA==='undefined'||!DATA.landlords||typeof session==='undefined'||!session) return;
      var changed=false, cur=ym(new Date());
      DATA.landlords.forEach(function(l){
        var demo=(l.tenants||[]).some(function(t){return t.demo;})||(l.plots||[]).some(function(p){return p.demo;});
        if(!demo) return;
        var ex=l.expenses=l.expenses||[];
        if(ex.some(function(e){ return !e.date||ym(e.date)===cur; })) return;
        var now=new Date(), plot=((l.plots||[])[0]||{}).name||'';
        [['Water',1800],['Garbage collection',1200],['Maintenance',2400],['Security',6000]].forEach(function(r,i){
          var d=new Date(now.getFullYear(),now.getMonth(),Math.max(1,now.getDate()-i),12,0,0);
          ex.push({id:'demotm'+i+Date.now().toString(36),label:r[0],amount:r[1],target:'plot',plot:plot,date:d.toISOString(),by:'landlord',who:'Sample',demo:true}); });
        changed=true;
      });
      if(changed){ try{ localStorage.setItem('rf_data',JSON.stringify(DATA.landlords)); }catch(e){} try{ if(window.rfSyncNow) window.rfSyncNow(); }catch(e){} }
    }catch(e){ if(window.console) console.warn('demo this month',e); }
  }
  ['renderLandlordOverview','renderLandlordExpenses','renderAgentOverview'].forEach(function(n){
    var o=window[n]; if(typeof o!=='function'||o.__dtm) return;
    var w=function(){ ensure(); return o.apply(this,arguments); }; w.__dtm=1; window[n]=w; });
  setTimeout(ensure,1500);
})();
