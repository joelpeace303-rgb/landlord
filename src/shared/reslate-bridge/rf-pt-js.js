(function(){
  var MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function K(n){ return 'KSh '+Number(n||0).toLocaleString(); }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function ord(n){ n=+n; if(!n) return ''; var s=['th','st','nd','rd'], v=n%100; return n+(s[(v-20)%10]||s[v]||s[0]); }
  function pm(label){ var m=/([A-Za-z]{3})[a-z]*\.?\s+(\d{4})/.exec(String(label||'')); if(!m) return null; var i=MON.indexOf(m[1].charAt(0).toUpperCase()+m[1].slice(1).toLowerCase()); return i<0?null:{y:+m[2],m:i}; }
  function key(x){ return x.y*12+x.m; }
  function dueDay(){ return (typeof currentUnit!=='undefined'&&currentUnit&&+currentUnit.dueDay)||0; }
  function classify(e){
    var d=dueDay(), paid=+e.paid||0, due=+e.due||0, st=String(e.st||'').toLowerCase();
    if(st==='partial'||(paid>0&&due>0&&paid<due)) return {k:'part',label:'Partial'};
    if(paid>0){
      var late=false, dm=/([A-Za-z]{3})[a-z]*\s+(\d{1,2})/.exec(String(e.date||'')), em=pm(e.m);
      if(dm&&em){ var mi=MON.indexOf(dm[1].charAt(0).toUpperCase()+dm[1].slice(1).toLowerCase()); if(mi>=0&&mi!==em.m) late=true; else if(d&&+dm[2]>d) late=true; }
      return late?{k:'lp',label:'Paid late'}:{k:'paid',label:'Paid'};
    }
    if(st==='overdue') return {k:'late',label:'Late'};
    return {k:'due',label:'Due'};
  }
  function entries(){
    var u=(typeof currentUnit!=='undefined'&&currentUnit)||{}, out=[];
    if(Array.isArray(u.hist)&&u.hist.length){ u.hist.forEach(function(h){ var p=pm(h.m); if(p) out.push({m:h.m,p:p,due:h.due,paid:h.paid,st:h.st,date:h.date}); }); }
    else{ (typeof paymentHistory!=='undefined'?paymentHistory:[]).forEach(function(r){ var p=pm(r.title); if(p) out.push({m:r.title,p:p,due:+r.amount,paid:+r.amount,st:'paid',date:r.date}); }); }
    return out;
  }
  function renderCal(){
    var box=document.getElementById('pc-cal'); if(!box) return;
    var es=entries(), by={}; es.forEach(function(e){ by[key(e.p)]=e; });
    var now=new Date(), cur={y:now.getFullYear(),m:now.getMonth()}, ck=key(cur);
    var first=es.length?Math.min.apply(null,es.map(function(e){ return key(e.p); })):ck;
    var start=Math.max(first,ck-11), cells=[], cnt={paid:0,lp:0,part:0,late:0};
    for(var k=start;k<=ck;k++){
      var y=Math.floor(k/12), m=k%12, e=by[k], c, amt, sub, label=MON[m];
      if(e){ c=classify(e); }
      else if(k===ck){
        var td=0; try{ td=getUnitTotalDue(currentUnit); }catch(x){}
        if(td===0) c={k:'paid',label:'Paid'}; else if(dueDay()&&now.getDate()>dueDay()) c={k:'late',label:'Late'}; else c={k:'due',label:'Due'};
        e={due:(currentUnit&&+currentUnit.rent)||td,paid:td===0?((currentUnit&&+currentUnit.rent)||0):0,date:''};
      }
      else{ cells.push('<div class="pc-m pc-s-none"><div class="pc-m-top"><b>'+label+'</b><i>'+y+'</i></div><span class="pc-pill" style="--c:var(--ink-faint)">No record</span><div class="pc-amt">&mdash;</div><div class="pc-sub">Nothing recorded</div></div>'); continue; }
      cnt[c.k]=(cnt[c.k]||0)+1;
      var paid=+e.paid||0, due=+e.due||0;
      if(c.k==='late'||c.k==='due'){ amt=K(due||0); sub=(c.k==='late'?'Unpaid':'Not paid yet')+(dueDay()?' \u00b7 due '+ord(dueDay()):''); }
      else if(c.k==='part'){ amt=K(paid); sub='of '+K(due)+(e.date?' \u00b7 '+esc(e.date):''); }
      else{ amt=K(paid); sub=(e.date?'Paid '+esc(e.date):'Paid')+(c.k==='lp'&&dueDay()?' \u00b7 due '+ord(dueDay()):''); }
      cells.push('<div class="pc-m pc-s-'+c.k+'"><div class="pc-m-top"><b>'+label+'</b><i>'+y+'</i></div><span class="pc-pill">'+c.label+'</span><div class="pc-amt">'+amt+'</div><div class="pc-sub">'+sub+'</div></div>');
    }
    var chip=function(col,n,l){ return '<span class="pc-chip" style="--c:'+col+'"><i></i><b>'+n+'</b> '+l+'</span>'; };
    box.innerHTML='<div class="pc-head"><div><h2>Payment calendar</h2><small>'+esc((currentUnit&&currentUnit.name)||'Your unit')+' \u00b7 last '+cells.length+' month'+(cells.length===1?'':'s')+'</small></div></div>'
      +'<div class="pc-chips">'+chip('#2FBF7A',cnt.paid||0,'On time')+chip('#F08A24',cnt.lp||0,'Paid late')+chip('#E5A93B',cnt.part||0,'Partial')+chip('#E5534B',(cnt.late||0),'Late')+'</div>'
      +'<div class="pc-grid">'+cells.join('')+'</div>';
  }
  function renderList(){
    var box=document.getElementById('payment-history-list'); if(!box) return;
    var dIn=document.getElementById('payment-history-date-filter'), cb=document.getElementById('payment-history-clear-date'), sel=dIn?dIn.value:'';
    if(cb) cb.classList.toggle('hidden',!sel);
    var rc=document.getElementById('home-receipt-count'); if(rc) rc.textContent=paymentHistory.length+' receipts';
    var FULL=['January','February','March','April','May','June','July','August','September','October','November','December'];
    var u=(typeof currentUnit!=='undefined'&&currentUnit)||{}, plot=(typeof currentPlot!=='undefined'&&currentPlot&&currentPlot.name)||'';
    var unitName=u.name||'', unitNo=String(unitName).replace(/^Unit\s+/i,'');
    var acct=u.acct||('U'+unitNo+'-'+plot.replace(/[^A-Za-z]/g,'').slice(0,3).toUpperCase());
    var dd=dueDay()||5, pad=function(n){ return (n<10?'0':'')+n; };
    var eye=document.getElementById('payment-history-eyebrow'); if(eye) eye.textContent=plot+(plot?' \u2022 ':'')+unitName;
    var es=entries(), by={}; es.forEach(function(e){ by[key(e.p)]=e; });
    var rows=[], seen={};
    function paidDate(txt,p){ var m=/([A-Za-z]{3})[a-z]*\s+(\d{1,2})(?:,?\s+(\d{4}))?/.exec(String(txt||'')), m2=/(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4})/.exec(String(txt||'')); 
      if(m2){ var i2=MON.indexOf(m2[2].charAt(0).toUpperCase()+m2[2].slice(1).toLowerCase()); if(i2>=0) return new Date(+m2[3],i2,+m2[1]); }
      if(m&&!/^\d/.test(String(txt).trim())){ var i=MON.indexOf(m[1].charAt(0).toUpperCase()+m[1].slice(1).toLowerCase()); if(i>=0) return new Date(m[3]?+m[3]:(i<p.m?p.y+1:p.y),i,+m[2]); }
      var ts=parsePaymentDate(txt); return ts?new Date(ts):null; }
    function ymd(d){ return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()); }
    paymentHistory.forEach(function(r){
      var p=pm(r.title); if(!p) return; var e=by[key(p)], c=e?classify(e):{k:'paid',label:'Paid'};
      seen[key(p)]=1; rows.push({p:p,due:e?+e.due||+r.amount:+r.amount,paid:+r.amount||0,c:c,pd:paidDate(r.date,p)});
    });
    es.forEach(function(e){ var kk=key(e.p); if(seen[kk]) return; var c=classify(e); seen[kk]=1; rows.push({p:e.p,due:+e.due||0,paid:+e.paid||0,c:c,pd:(+e.paid>0)?paidDate(e.date,e.p):null}); });
    if(sel) rows=rows.filter(function(r){ return r.pd&&ymd(r.pd)===sel; });
    rows.sort(function(a,b){ return key(b.p)-key(a.p); });
    var cn=document.getElementById('payment-history-count'); if(cn) cn.textContent=rows.length;
    if(!rows.length){ box.innerHTML='<tr><td colspan="8" class="phx-empty">'+(sel?'No payments found on '+esc(sel)+' for '+esc(unitName)+'. <button type="button" onclick="clearPaymentHistoryDateFilter()" class="phx-clr">Show all</button>':'No payments recorded yet for '+esc(unitName||'this unit')+'.')+'</td></tr>'; return; }
    box.innerHTML=rows.map(function(r){
      var pct=r.due?Math.min(100,Math.round(r.paid*100/r.due)):(r.paid>0?100:0);
      var paidTxt=r.pd?'Paid: '+pad(r.pd.getDate())+' '+MON[r.pd.getMonth()]+' '+r.pd.getFullYear():(r.c.k==='late'?'Not paid':'');
      return '<tr><td class="phx-per">'+FULL[r.p.m]+' '+r.p.y+' Rent</td><td class="phx-soft">'+esc(plot||'\u2014')+'</td><td>'+esc(unitName)+'</td>'
        +'<td><span class="phx-acct">'+esc(acct)+'</span></td>'
        +'<td><div class="phx-d">'+pad(dd)+' '+MON[r.p.m]+' '+r.p.y+'</div>'+(paidTxt?'<small>'+esc(paidTxt)+'</small>':'')+'</td>'
        +'<td class="phx-soft">'+K(r.due)+'</td>'
        +'<td><b class="phx-pd">'+K(r.paid)+'</b><div class="phx-bar"><i class="'+r.c.k+'" style="width:'+pct+'%"></i></div></td>'
        +'<td class="phx-st"><span class="phx-chip '+r.c.k+'"><i></i>'+r.c.label+'</span></td></tr>';
    }).join('');
  }
  window.renderPaymentHistory=function(){ try{ renderList(); renderCal(); }catch(e){ try{ console.warn('pay history',e); }catch(x){} } };
  function setup(){
    var hero=document.querySelector('#tab-home>div'); if(hero) hero.classList.add('pc-hero');
  }
  setup();
  var u=window.updateRentUI; if(typeof u==='function') window.updateRentUI=function(){ var r=u.apply(this,arguments); try{ renderCal(); }catch(e){} return r; };
  try{ renderPaymentHistory(); }catch(e){}
})();
