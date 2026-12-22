/* Daily brief: "brief me" tells you what is NEW since your last brief (payments, overdue, expenses, move-outs), as often as you ask */
(function(){
  var MS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], MF=['January','February','March','April','May','June','July','August','September','October','November','December'];
  function now(){ return window.__rfNow?new Date(window.__rfNow):new Date(); }
  function role(){ return (typeof session!=='undefined'&&session&&session.role)||''; }
  function E(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  function K(n){ return 'KSh '+Math.round(Number(n)||0).toLocaleString('en-KE'); }
  function P2(n){ return (n<10?'0':'')+n; }
  function dayKey(d){ return d.getFullYear()+'-'+P2(d.getMonth()+1)+'-'+P2(d.getDate()); }
  function who(){ return (typeof session!=='undefined'&&session&&(session.landlordId||session.email))||'x'; }
  function sk(){ return 'rf_brief_v1_'+who(); }
  function load(){ try{ var j=JSON.parse(localStorage.getItem(sk())); if(j&&j.snaps) return j; }catch(e){} return {snaps:[],briefs:[]}; }
  function save(s){ try{ s.snaps=s.snaps.slice(-40); s.briefs=s.briefs.slice(-30); localStorage.setItem(sk(),JSON.stringify(s)); }catch(e){} }
  function scopeL(){ var r=role(); return (DATA.landlords||[]).filter(function(l){ return r==='agent'||!session.landlordId||l.id===session.landlordId; }); }
  function parseD(s){ var d=new Date(s); return isNaN(d)?null:d; }
  /* ---- what the property looks like right now ---- */
  function snap(){ var d=now(), t={}, ex=[], exT=0, vac=0, coll=0, due=0;
    scopeL().forEach(function(l){ var plots={}; (l.plots||[]).forEach(function(p){ plots[p.id]=p.name; });
      (l.tenants||[]).forEach(function(x){ var k=(x.acct||x.unit+'|'+x.name); t[k]={n:x.name,u:x.unit,p:plots[x.plot]||'',rent:+x.rent||0,paid:+x.paid||0,due:+x.due||5,mv:(x.moveOut&&x.moveOut.date)||'',dep:+(x.deposit&&x.deposit.amount)||0}; coll+=+x.paid||0; due+=+x.rent||0; });
      (l.expenses||[]).forEach(function(e,i){ ex.push({id:e.id||('i'+i+'|'+e.label+'|'+e.amount),l:e.label,a:+e.amount||0,by:e.by==='caretaker'?(e.who||'caretaker'):''}); exT+=+e.amount||0; });
      (l.plots||[]).forEach(function(p){ var n=(l.tenants||[]).filter(function(x){ return x.plot===p.id; }).length; vac+=Math.max(0,(+p.houses||0)-n); }); });
    return {ts:d.getTime(),day:dayKey(d),month:d.getFullYear()+'-'+P2(d.getMonth()+1),t:t,ex:ex,exT:exT,vac:vac,coll:coll,due:due}; }
  /* ---- the news: only things that changed, plus what needs you ---- */
  function build(cur,prev){
    var d=now(), dom=d.getDate(), dim=new Date(d.getFullYear(),d.getMonth()+1,0).getDate(), act=[], neu=[], fyi=[], same=prev&&prev.month===cur.month, newDay=!prev||prev.day!==cur.day;
    if(prev&&!same){ var pr=prev.due?Math.round(prev.coll/prev.due*100):0; neu.push({t:MF[+prev.month.slice(5)-1]+' closed at '+pr+'% collected',a:K(prev.coll)+' of '+K(prev.due),c:'g'}); }
    Object.keys(cur.t).forEach(function(k){ var c=cur.t[k], p=prev&&prev.t[k], bal=Math.max(0,c.rent-c.paid);
      if(!p){ if(prev) neu.push({t:'New tenant: '+c.n+' ('+c.u+(c.p?', '+c.p:'')+')',a:K(c.rent)+'/mo',c:'g'}); }
      else if(same&&c.paid>p.paid){ neu.push({t:c.n+' ('+c.u+') paid '+K(c.paid-p.paid),a:bal?K(bal)+' still owed':'fully paid',c:'g'}); }
      else if(!same&&c.paid>0){ neu.push({t:c.n+' ('+c.u+') has paid '+K(c.paid)+' this month',a:bal?K(bal)+' still owed':'fully paid',c:'g'}); }
      if(bal>0){ var late=dom-c.due, pdom=prev&&same?+prev.day.slice(8):0, wasLate=!!(p&&same&&pdom>c.due&&p.paid<p.rent);
        if(late>0) act.push({t:(wasLate?'Still overdue: ':'Overdue: ')+c.n+' ('+c.u+') is '+late+' day'+(late===1?'':'s')+' past the due day',a:K(bal),c:'r',w:wasLate?1:3,v:bal,nw:!wasLate||newDay});
        else if(c.due-dom<=3) act.push({t:'Due '+(c.due===dom?'today':'in '+(c.due-dom)+' day'+(c.due-dom===1?'':'s'))+': '+c.n+' ('+c.u+')',a:K(bal),c:'a',w:2,v:bal,nw:newDay}); }
      if(c.mv){ var md=parseD(c.mv); if(md){ var dl=Math.ceil((md-d)/864e5); if(dl>=0&&dl<=14&&(!p||!p.mv||dl<=7)) act.push({t:'Moving out '+(dl===0?'today':'in '+dl+' day'+(dl===1?'':'s'))+': '+c.n+' ('+c.u+')',a:'Deposit '+K(c.dep)+(bal?', owes '+K(bal):''),c:'a',w:2,v:0,nw:newDay||!p||!p.mv}); } } });
    if(prev) Object.keys(prev.t).forEach(function(k){ if(!cur.t[k]) neu.push({t:prev.t[k].n+' ('+prev.t[k].u+') is no longer a tenant',a:'',c:'a'}); });
    if(prev){ var seen={}; prev.ex.forEach(function(e){ seen[e.id]=1; }); var fresh=cur.ex.filter(function(e){ return !seen[e.id]; }); fresh.slice(0,4).forEach(function(e){ neu.push({t:e.l+' recorded'+(e.by?' by '+e.by:''),a:'− '+K(e.a),c:'g'}); }); if(fresh.length>4) neu.push({t:(fresh.length-4)+' more expenses recorded',a:'',c:'g'}); }
    var owe=Object.keys(cur.t).map(function(k){ return Math.max(0,cur.t[k].rent-cur.t[k].paid); }).filter(function(v){return v>0;}), pct=cur.due?Math.round(cur.coll/cur.due*100):0;
    fyi.push({t:'Day '+dom+' of '+dim+': '+pct+'% of rent collected',a:K(cur.coll)+' of '+K(cur.due),c:'n'});
    if(owe.length) fyi.push({t:owe.length+' tenant'+(owe.length===1?' still owes':'s still owe')+' this month',a:K(owe.reduce(function(a,b){return a+b;},0)),c:'n'});
    if(cur.vac>0) fyi.push({t:cur.vac+' vacant unit'+(cur.vac===1?'':'s'),a:'',c:'n'});
    act.sort(function(a,b){ return (b.w-a.w)||(b.v-a.v); });
    var shown=act.slice(0,6); return {act:shown,neu:neu.slice(0,8),fyi:fyi,count:neu.length+shown.filter(function(i){ return i.w===3; }).length}; }
  function sinceText(prev){ if(!prev) return ''; var d=now(), pd=new Date(prev.ts), t=P2(pd.getHours())+':'+P2(pd.getMinutes()); if(prev.day===dayKey(d)) return 'since your last brief at '+t; var y=new Date(d); y.setDate(y.getDate()-1); return prev.day===dayKey(y)?'since yesterday at '+t:'since '+pd.getDate()+' '+MS[pd.getMonth()]; }
  function greet(){ var h=now().getHours(); return (h<12?'Good morning':h<17?'Good afternoon':'Good evening')+((session&&session.name)?', '+String(session.name).split(' ')[0]:''); }
//#if app
  /* ---- money flow chart: rent due -> collected -> where it goes ---- */
  function flowHTML(){
    try{
      var L=scopeL(), d=now(), ym=d.getFullYear()+'-'+(d.getMonth()+1), due=0, paid=0, com=0, care=0, exp=0;
      L.forEach(function(l){ var p=0; (l.tenants||[]).forEach(function(t){ due+=+t.rent||0; p+=+t.paid||0; }); paid+=p;
        com+=Math.round(p*(+l.commissionRate||0)); care+=Math.round(p*(+l.caretakerRate||0));
        (l.expenses||[]).forEach(function(e){ var x=e.date?new Date(e.date):null; var k=x&&!isNaN(x)?x.getFullYear()+'-'+(x.getMonth()+1):ym; if(k===ym) exp+=+e.amount||0; }); });
      if(!due) return '';
      var owed=Math.max(0,due-paid), pay=Math.max(0,paid-com-care-exp), agent=role()==='agent';
      var H=150, top=40, sc=H/due, hB=paid*sc, hC=owed*sc;
      var outs=[{n:'Landlord payouts',v:pay,c:'f-pay'},{n:agent?'Your commission':'Agency commission',v:com,c:'f-com'},{n:'Caretakers',v:care,c:'f-care'},{n:'Expenses',v:exp,c:'f-exp'}].filter(function(o){ return o.v>0; });
      var tot=outs.reduce(function(a,o){ return a+o.v; },0)||1, svg='', yB=top, y2=top, gap=7, ribbon=function(x1,y1,h1,x2,y2_,h2,cls,dash){ var h=Math.max(2,Math.min(h1,h2)), a=y1+h1/2, b=y2_+h2/2, m=(x1+x2)/2; return '<path class="f-r '+cls+(dash?' f-dash':'')+'" d="M'+x1+' '+a+' C'+m+' '+a+' '+m+' '+b+' '+x2+' '+b+'" stroke-width="'+h.toFixed(1)+'"/>'; };
      svg+=ribbon(16,top,H,150,top,Math.max(hB,2),'f-col',0);
      if(owed>0){ var yC=top+Math.max(hB,2)+gap; svg+=ribbon(16,top,H,150,yC,Math.max(hC,3),'f-owe',1); }
      var yo=top, off=0;
      outs.forEach(function(o,i){ var h=Math.max(6,o.v/tot*hB); o.h=h; o.y=yo; svg+=ribbon(160,top+off,h*0+Math.max(o.v/tot*hB,2),250,yo,h,o.c,0); off+=Math.max(o.v/tot*hB,2); yo+=h+gap; });
      svg+='<rect class="f-n" x="6" y="'+top+'" width="10" height="'+H+'" rx="4"/><rect class="f-n f-nc" x="150" y="'+top+'" width="10" height="'+Math.max(hB,2)+'" rx="4"/>';
      var txt='<text class="f-k" x="6" y="14">RENT DUE</text><text class="f-v" x="6" y="30">'+K(due)+'</text><text class="f-k" x="150" y="14">COLLECTED</text><text class="f-v" x="150" y="30">'+K(paid)+'</text>';
      if(owed>0){ var yC2=top+Math.max(hB,2)+gap; svg+='<rect class="f-n f-no" x="150" y="'+yC2+'" width="10" height="'+Math.max(hC,3)+'" rx="3"/>'; txt+='<text class="f-k f-ko" x="166" y="'+(yC2+Math.max(hC,3)/2+1)+'">STILL OWED</text><text class="f-s" x="166" y="'+(yC2+Math.max(hC,3)/2+14)+'">'+K(owed)+'</text>'; }
      outs.forEach(function(o){ svg+='<rect class="f-n '+o.c+'-n" x="250" y="'+o.y+'" width="10" height="'+o.h+'" rx="3"/>'; txt+='<text class="f-k" x="266" y="'+(o.y+o.h/2-1)+'">'+E(o.n).toUpperCase()+'</text><text class="f-s" x="266" y="'+(o.y+o.h/2+12)+'">'+K(o.v)+'</text>'; });
      var pct=due?Math.round(paid/due*100):0, head=paid? (agent?'You collected '+pct+'% of the rent. ':'')+Math.round(pay/paid*100)+'% of what came in reaches landlords'+(com&&agent?', '+K(com)+' is yours.':'.') : 'No rent collected yet this month, so nothing to split.';
      return '<div class="db-flow"><svg viewBox="0 0 372 '+(Math.max(top+H,yo)+6)+'" role="img" aria-label="Money flow this month">'+svg+txt+'</svg><div class="db-fl-cap">'+E(head)+'</div></div>';
    }catch(e){ return ''; }
  }
//#endif
  function cardHTML(B,prev,title){
    var sec=function(h,items){ return items.length?'<div class="db-h">'+h+'</div>'+items.map(function(i){ return '<div class="db-i '+i.c+'"><span class="db-d"></span><span class="db-t">'+E(i.t)+'</span>'+(i.a?'<b>'+E(i.a)+'</b>':'')+'</div>'; }).join(''):''; };
    var auto=localStorage.getItem('rf_brief_auto')==='1';
//#if app
    return '<div class="db-card"><div class="db-top"><b>'+E(title||'Daily brief')+'</b><span>'+E(MF[now().getMonth()]+' '+now().getDate())+'</span></div>'+(prev?'<div class="db-since">'+E(sinceText(prev))+'</div>':'<div class="db-since">First brief: I will remember this moment and tell you what changed next time.</div>')+flowHTML()
//#else
    return '<div class="db-card"><div class="db-top"><b>'+E(title||'Daily brief')+'</b><span>'+E(MF[now().getMonth()]+' '+now().getDate())+'</span></div>'+(prev?'<div class="db-since">'+E(sinceText(prev))+'</div>':'<div class="db-since">First brief: I will remember this moment and tell you what changed next time.</div>')
//#endif
      +sec('Needs you',B.act)+sec('New',B.neu)+(B.count===0&&prev?'<div class="db-none">Nothing new '+E(sinceText(prev))+'.</div>':'')+sec('For your information',B.fyi)
      +'<div class="db-f"><button type="button" class="ai-act" data-a="auto">'+(auto?'Daily brief: on':'Brief me every morning')+'</button></div></div>'; }
  function speakText(B,prev){ var parts=[greet()+'.']; var n=B.count;
    if(!prev) parts.push('This is your first brief, so I will remember where things stand and tell you what changed next time.');
    else if(!n) parts.push('Nothing new '+sinceText(prev)+'.'); else parts.push(n+' thing'+(n===1?'':'s')+' '+sinceText(prev)+'.');
    B.act.slice(0,2).forEach(function(i){ parts.push(i.t+(i.a?', '+i.a:'')+'.'); }); B.neu.slice(0,2).forEach(function(i){ parts.push(i.t+'.'); }); parts.push(B.fyi[0].t+'.'); return parts.join(' '); }
  var MARK='Here is your brief';
  function attach(html,wire){ var tries=0; (function poll(){ tries++; var box=document.getElementById('ai-msgs'), bs=box?[].slice.call(box.querySelectorAll('.ai-m.bot')):[], b=null;
      for(var i=bs.length-1;i>=0;i--){ if(bs[i].textContent.indexOf(MARK)>=0||bs[i].textContent.indexOf('Good morning')===0||bs[i].textContent.indexOf('Good afternoon')===0||bs[i].textContent.indexOf('Good evening')===0){ if(!bs[i].querySelector('.db-card')){ b=bs[i]; break; } } }
      if(!b){ if(tries<30) setTimeout(poll,150); return; } b.insertAdjacentHTML('afterbegin',''); var holder=document.createElement('div'); holder.innerHTML=html; var acts=b.querySelector('.ai-acts'); b.insertBefore(holder.firstChild,acts); if(wire) wire(b); box.scrollTop=box.scrollHeight; })(); }
  function wireAuto(b){ var btn=b.querySelector('[data-a=auto]'); if(btn) btn.onclick=function(){ var on=localStorage.getItem('rf_brief_auto')!=='1'; try{ localStorage.setItem('rf_brief_auto',on?'1':'0'); }catch(e){} btn.textContent=on?'Daily brief: on':'Brief me every morning'; if(window.sToast) sToast(on?'Your brief will show on the Overview each morning':'Daily brief off'); }; }
  /* ---- entry point used by the assistant ---- */
  window.rfDailyBrief=function(raw){
//#if app
    var low=String(raw||'').toLowerCase(), r=role(); if(r!=='landlord'&&r!=='caretaker'&&r!=='agent'&&r!=='finance') return null;
//#else
    var low=String(raw||'').toLowerCase(), r=role(); if(r!=='landlord'&&r!=='caretaker'&&r!=='agent') return null;
//#endif
    if(/\b(stop|turn off|disable|no more)\b.*\b(daily|morning)?\s*brief/.test(low)){ try{ localStorage.setItem('rf_brief_auto','0'); }catch(e){} return {title:'Daily brief off',text:'Done. I will not show the brief on your Overview any more. You can still say "brief me" whenever you want.'}; }
    if(/\b(every (day|morning)|daily|each (day|morning)|morning)\b.*\bbrief|\bbrief\b.*\b(every (day|morning)|daily|each (day|morning))\b/.test(low)&&!/\bwhat\b/.test(low)){ try{ localStorage.setItem('rf_brief_auto','1'); }catch(e){} return {title:'Daily brief on',text:'Done. Each morning your Overview will show what is new since the day before. You can also say "brief me" any time and I will tell you what changed since your last brief.'}; }
    var s=load();
    if(/\b(past|previous|old|earlier|yesterday s|yesterday|history)\b.*\bbriefs?\b|\bbrief history\b/.test(low)){ var bl=s.briefs.slice(-5).reverse(); if(!bl.length) return {title:'No past briefs',text:'I have not given you a brief before. Say "brief me" and I will start remembering.'}; return {title:'Past briefs',text:'Your recent briefs: '+bl.map(function(b){ return b.when+': '+b.head; }).join(' ')}; }
    var cur=snap(), prev=s.snaps.length?s.snaps[s.snaps.length-1]:null, B=build(cur,prev), head=B.count?B.count+' new thing'+(B.count===1?'':'s'):(prev?'nothing new':'first brief'), d=now();
    s.snaps.push(cur); s.briefs.push({when:d.getDate()+' '+MS[d.getMonth()]+' '+P2(d.getHours())+':'+P2(d.getMinutes()),head:head+(B.act[0]?'; top item: '+B.act[0].t:'')}); save(s);
    attach(cardHTML(B,prev),wireAuto);
    return {title:'Daily brief',text:MARK+'. '+speakText(B,prev),actions:[{label:'Brief me again later',fn:function(){}},{label:'Who is risky?',fn:function(){ var i=document.getElementById('ai-in'); if(i){ i.value='who is risky'; var b=document.getElementById('ai-send'); if(b) b.click(); } }}]}; };
  /* ---- optional: show it on the Overview each morning ---- */
  var o=window.renderLandlordOverview;
  if(typeof o==='function') window.renderLandlordOverview=function(id){ var r=o.apply(this,arguments);
    try{ if(role()!=='landlord'||localStorage.getItem('rf_brief_auto')!=='1') return r; var pf=document.querySelector('#main .page-fade'); if(!pf||pf.querySelector('.db-ov')) return r;
      var s=load(), cur=snap(), prev=null; for(var i=s.snaps.length-1;i>=0;i--){ if(s.snaps[i].day<cur.day){ prev=s.snaps[i]; break; } }
      var today=s.snaps.filter(function(x){ return x.day===cur.day; })[0]; if(!today){ s.snaps.push(cur); save(s); }
      var B=build(cur,prev), h='<div class="panel db-ov">'+cardHTML(B,prev,'Today\u2019s brief').replace('<div class="db-f"><button type="button" class="ai-act" data-a="auto">Daily brief: on</button></div>','<div class="db-f"><button type="button" class="ai-act" onclick="localStorage.setItem(\'rf_brief_auto\',\'0\');this.closest(\'.db-ov\').remove()">Turn off</button><span class="db-hint">Say “brief me” to the assistant for updates any time.</span></div>')+'</div>';
      var tl=pf.querySelector('.topline'); if(tl) tl.insertAdjacentHTML('afterend',h); else pf.insertAdjacentHTML('afterbegin',h); }catch(e){}
    return r; };
})();

