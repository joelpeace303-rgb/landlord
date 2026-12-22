/* Bot: the landlord sets the day of the month a tenant should pay */
(function(){
  var W=null; /* what the bot is still waiting for */
  var sfx=function(d){ return d%10===1&&d!==11?'st':d%10===2&&d!==12?'nd':d%10===3&&d!==13?'rd':'th'; };
  var nth=function(d){ return d+sfx(d); };
  var act=function(label,fn){ return {label:label,fn:fn}; };
  var role=function(){ return (typeof session!=='undefined'&&session&&session.role)||''; };
  function all(){
    var out=[]; (DATA.landlords||[]).filter(function(l){ return role()!=='landlord'||String(l.id)===String(session.landlordId); })
      .forEach(function(l){ (l.tenants||[]).forEach(function(t){ out.push({t:t,l:l}); }); });
    return out;
  }
  function read(low){
    var T=all(), words=low.split(/[^a-z0-9\-']+/).filter(Boolean), hits=[], rest=low;
    T.forEach(function(x){
      var u=String(x.t.unit||'').toLowerCase(); if(!u) return;
      var named=new RegExp('\\b(unit|house|room|flat|apt|door)\\s*(no\\.?\\s*|number\\s*)?'+u.replace(/[^a-z0-9]/g,'\\$&')+'\\b');
      if(named.test(low)||(/[a-z]/.test(u)&&words.indexOf(u)>-1)){ hits.push(x); rest=rest.replace(named,' ').replace(new RegExp('\\b'+u.replace(/[^a-z0-9]/g,'\\$&')+'\\b'),' '); }
    });
    if(!hits.length){
      var best=0;
      T.forEach(function(x){ var n=String(x.t.name||'').toLowerCase().split(/\s+/).filter(function(w){ return w.length>2&&words.indexOf(w)>-1; }).length;
        if(n>best){ best=n; hits=[x]; } else if(n&&n===best) hits.push(x); });
    }
    var every=/\b(everyone|everybody|all (my |the |our )?tenants|every tenant|all of them)\b/.test(low);
    var m=rest.match(/\b(\d{1,2})(st|nd|rd|th)?\b/);
    return {day:m?+m[1]:null, targets:every?T:hits, every:every};
  }
  function apply(list,day){
    list.forEach(function(x){ x.t.due=day; });
    try{ rfSaveData(); }catch(e){} try{ rfSyncSoon(); }catch(e){}
    try{ var n=document.querySelector('#navItems .nav-item.active'); if(n) n.click(); }catch(e){}
    try{ sToast('Due day set to the '+nth(day)); }catch(e){}
  }
  function next(){
    if(!W.targets.length) return {title:'Who should pay?',text:'Which tenant? Type the name or the unit (for example "unit H1"), or say "everyone".'};
    if(!W.every&&W.targets.length>1) {
      var list=W.targets.map(function(x){ return x.t.name+' (unit '+x.t.unit+')'; }).join(', '); W.targets=[];
      return {title:'Which one?',text:'I found more than one: '+list+'. Type the unit, for example "unit H1".'};
    }
    if(W.day===null) return {title:'Which date?',text:'On which day of the month should '+(W.every?'all tenants':W.targets[0].t.name)+' pay? Type a number from 1 to 31.'};
    if(W.day<1||W.day>31){ W.day=null; return {title:'Which date?',text:'The day must be between 1 and 31. Which day should it be?'}; }
    var list2=W.targets, day=W.day, every=W.every; W=null;
    if(!every){ apply(list2,day); return {title:'Due date set',text:list2[0].t.name+' (unit '+list2[0].t.unit+') should now pay by the '+nth(day)+' of every month. Reminders and late fees follow this date.'}; }
    return {title:'Set for everyone?',text:'Set the '+nth(day)+' of every month as the pay date for all '+list2.length+' tenants?',actions:[act('Yes, set the '+nth(day),function(){ apply(list2,day); }),act('Cancel',function(){})]};
  }
  function handle(raw){
    var low=String(raw||'').toLowerCase().trim();
    var question=/^(who|whose|when|what|which|how|has|have|did|does|is|are|show|list)\b/.test(low);
    var other=/\b(late fee|penalty|reminder|remind|expense|rent is|rent of|ksh|kes|deposit)\b/.test(low);
    var asks=!question&&!other&&(
      /\b(set|change|move|update|put|make)\b.*\b(due|deadline|pay(ing|ment)?\s*(date|day)|date .*\bpay)\b/.test(low)||
      /\b(should|must|to|will|can)\s+(be\s+)?pay(ing)?\b.*\b\d{1,2}(st|nd|rd|th)?\b/.test(low)||
      /\b(due|pays?\s+(on|by|before))\b.*\b\d{1,2}(st|nd|rd|th)?\b/.test(low)||
      /^(set )?(the )?(due|pay(ment)?) (date|day)\b/.test(low));
    if(!asks&&!W) return null;
    if(!asks){
      if(/^(cancel|stop|no|never ?mind)$/.test(low)){ W=null; return {text:'Okay, nothing was changed.'}; }
      var more=read(low), isDay=/^(the )?\d{1,2}(st|nd|rd|th)?( of (the |every )?month)?$/.test(low);
      if(isDay) W.day=more.day; else if(more.targets.length){ W.targets=more.targets; W.every=more.every; } else { W=null; return null; }
      return next();
    }
    if(role()!=='landlord'&&role()!=='agent'&&role()!=='agency'&&role()!=='admin') return {title:'Pay date',text:'Only the landlord or agency can set when a tenant should pay.'};
    var r=read(low); W={day:r.day,targets:r.targets,every:r.every};
    return next();
  }
  var old=window.rfMoveBot;
  window.rfMoveBot=function(raw){ var a=handle(raw); return a||(old?old.apply(this,arguments):null); };
})();
