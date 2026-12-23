//#if app
/* Agency build: agent and finance open their own portals. Data saved by the landlord-only build has every commission rate at 0, so give those landlords the 10% default once. */
//#else
/* This is a landlord-only system. An account that was created earlier as "agent" or "finance" (on this device or in the online database) must open the landlord portal, not the agent portal. */
//#endif
(function(){
//#if app
  /* Sample data only: the built-in history stops a few months back, so fill the months up to last month to keep Earnings charts complete. */
  function rfBackfillDemo(){
    var L=DATA.landlords||[]; if(!L.length||!L.every(function(l){ return /^l\d+$/.test(l.id); })) return;
    var M=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], now=new Date(), want=now.getFullYear()*12+now.getMonth()-1, changed=false;
    L.forEach(function(l,li){ (l.tenants||[]).forEach(function(t,ti){
      var h=t.history; if(!h||!h.length) return; var m=/^([A-Za-z]{3})\w*\s+(\d{4})/.exec(h[0].month); if(!m) return;
      var have=+m[2]*12+M.indexOf(m[1]); if(have>=want||have<0) return; var add=[];
      for(var k=have+1;k<=want;k++){ var y=Math.floor(k/12), mo=k%12, x=(li*7+ti*13+k*5)%10, due=+t.rent||0, st=x<7?'paid':x<9?'partial':'overdue', paid=st==='paid'?due:st==='partial'?Math.round(due*0.6/500)*500:0, rec={month:M[mo]+' '+y,due:due,paid:paid,status:st};
        if(st!=='overdue') rec.date=M[mo]+' '+(3+(x%4)); add.unshift(rec); }
      t.history=add.concat(h); changed=true; }); });
    if(changed){ try{ rfSaveData(); }catch(e){} }
  }
//#endif
  var oe=window.enterApp; if(typeof oe!=='function') return;
  window.enterApp=function(){
//#if app
    try{ rfBackfillDemo(); }catch(e){}
//#endif
    try{
//#if app
      if(session&&(session.role==='agent'||session.role==='finance')){
        /* a landlord with no commission set gets the agency default (10% unless changed in Settings); a rate typed in by hand, even 0, is kept */
        var L=DATA.landlords||[], def=((typeof SET!=='undefined'&&SET.commission&&+SET.commission.agent>0)?+SET.commission.agent:10)/100, fixed=0;
        L.forEach(function(l){ if(!(+l.commissionRate>0)&&!l.commissionManual){ l.commissionRate=def; fixed++; } });
        if(fixed){ try{ rfSaveData(); }catch(e){} }
//#else
      if(typeof session!=='undefined'&&session&&(session.role==='agent'||session.role==='finance')){
        session.role='landlord';
        if(!session.landlordId){ var l=(typeof DATA!=='undefined'&&DATA.landlords||[])[0]; if(l) session.landlordId=l.id; }
//#endif
      }
    }catch(e){}
    return oe.apply(this,arguments);
  };
})();
//#if portal

//#endif
