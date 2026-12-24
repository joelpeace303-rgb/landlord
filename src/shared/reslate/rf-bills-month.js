/* Bills: pick the month (arrows or calendar). Past months show what was paid that month. */
(function(){
  var MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
  var SH=MON.map(function(m){return m.slice(0,3);});
  var sel=null, unitKey=null, open=false, pyear=null, orig=null;
  function now(){ var d=new Date(); return {y:d.getFullYear(),m:d.getMonth()}; }
  function key(o){ return o.y*12+o.m; }
  function money(n){ return 'Ksh '+Number(n||0).toLocaleString(); }
  function idxOf(name){ name=String(name||'').slice(0,3).toLowerCase(); for(var i=0;i<12;i++) if(SH[i].toLowerCase()===name) return i; return -1; }
  function parse(h){
    var s=(h&&(h.title||''))+' '+(h&&(h.date||''))+' '+(h&&(h.month||''));
    var a=s.match(/(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})/i);
    if(a) return {y:+a[2],m:idxOf(a[1])};
    var b=s.match(/(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4})/); if(b&&idxOf(b[2])>-1) return {y:+b[3],m:idxOf(b[2])};
    var c=s.match(/([A-Za-z]{3})[a-z]*\s+(\d{4})/); if(c&&idxOf(c[1])>-1) return {y:+c[2],m:idxOf(c[1])};
    return null;
  }
  function hist(){ try{ return (paymentHistory||[]); }catch(e){ return []; } }
  function paidFor(o){ var t=0,n=0; hist().forEach(function(h){ var p=parse(h); if(p&&p.y===o.y&&p.m===o.m){ t+=Number(h.amount)||0; n++; } }); return {total:t,count:n}; }
  function earliest(){ var c=now(), e=key(c)-24; hist().forEach(function(h){ var p=parse(h); if(p&&key(p)<e) e=key(p); }); return Math.max(e,key(c)-120); }
  function hasData(o){ return paidFor(o).count>0; }
  function card(){ var el=document.getElementById('bill-rent-line'); return el&&el.closest('.bg-white'); }
  function row(id){ var el=document.getElementById(id); return el&&el.parentElement; }
  function unitId(){ try{ return (currentUnit&&(currentUnit.id||currentUnit.name))+'|'+(currentPlot&&currentPlot.id); }catch(e){ return ''; } }
  function css(){
    if(document.getElementById('bm-css')) return;
    var s=document.createElement('style'); s.id='bm-css';
    s.textContent='.bm-bar{display:flex;align-items:center;gap:10px;margin:-4px 0 20px;position:relative}'
    +'.bm-arrow{flex:none;width:42px;height:42px;border-radius:14px;border:1px solid var(--line,#e5e5ea);background:var(--panel-2,#f4f4f6);color:var(--ink,#111);display:grid;place-items:center;cursor:pointer;transition:transform .15s,background .2s,opacity .2s}'
    +'.bm-arrow:hover{background:var(--panel,#fff)}.bm-arrow:active{transform:scale(.94)}.bm-arrow[disabled]{opacity:.35;cursor:default;pointer-events:none}'
    +'.bm-arrow svg{width:18px;height:18px}'
    +'.bm-cur{flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:10px;height:42px;border-radius:14px;border:1px solid var(--line,#e5e5ea);background:var(--panel-2,#f4f4f6);color:var(--ink,#111);font:inherit;font-size:15px;font-weight:650;letter-spacing:-.01em;cursor:pointer;transition:background .2s}'
    +'.bm-cur:hover{background:var(--panel,#fff)}.bm-cur svg{width:18px;height:18px;opacity:.7}'
    +'.bm-pop{position:absolute;z-index:30;top:52px;left:0;right:0;max-width:340px;margin:0 auto;background:var(--panel,#fff);border:1px solid var(--line,#e5e5ea);border-radius:22px;box-shadow:0 24px 50px -20px rgba(0,0,0,.5);padding:14px;opacity:0;transform:translateY(-6px) scale(.98);pointer-events:none;transition:opacity .18s,transform .18s}'
    +'.bm-pop.on{opacity:1;transform:none;pointer-events:auto}'
    +'.bm-yr{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;font-weight:700;color:var(--ink,#111)}'
    +'.bm-yr button{width:34px;height:34px;border-radius:10px;border:0;background:var(--panel-2,#f4f4f6);color:var(--ink,#111);cursor:pointer;font-size:16px}.bm-yr button[disabled]{opacity:.3;pointer-events:none}'
    +'.bm-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}'
    +'.bm-m{position:relative;height:44px;border-radius:12px;border:1px solid transparent;background:var(--panel-2,#f4f4f6);color:var(--ink,#111);font:inherit;font-size:14px;font-weight:600;cursor:pointer;transition:background .15s,transform .12s}'
    +'.bm-m:hover{background:var(--line,#e5e5ea)}.bm-m:active{transform:scale(.95)}'
    +'.bm-m.on{background:#2E6B62;color:#fff}.bm-m[disabled]{opacity:.28;cursor:default;pointer-events:none}'
    +'.bm-m.dot::after{content:"";position:absolute;left:50%;bottom:6px;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:currentColor;opacity:.55}'
    +'.bm-today{width:100%;margin-top:10px;height:38px;border-radius:12px;border:0;background:transparent;color:#2E6B62;font:inherit;font-weight:700;cursor:pointer}'
    +'.bm-note{margin-top:14px;padding:12px 14px;border-radius:14px;font-size:13px;font-weight:600;display:flex;align-items:center;gap:8px}'
    +'.bm-note.paid{background:rgba(48,209,88,.14);color:#1E9E48}.bm-note.part{background:rgba(255,159,10,.16);color:#C77700}.bm-note.none{background:rgba(142,142,147,.16);color:var(--ink-muted,#6e6e73)}'
    +'html[data-theme="dark"] .bm-note.paid{color:#5EE07F}html[data-theme="dark"] .bm-note.part{color:#FFB340}';
    document.head.appendChild(s);
  }
  var ARW='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">';
  function build(){
    var c=card(); if(!c) return null;
    var bar=document.getElementById('bm-bar');
    if(bar&&c.contains(bar)) return bar;
    css();
    bar=document.createElement('div'); bar.id='bm-bar'; bar.className='bm-bar';
    bar.innerHTML='<button type="button" class="bm-arrow" id="bm-prev" aria-label="Previous month">'+ARW+'<path d="M15 18l-6-6 6-6"/></svg></button>'
      +'<button type="button" class="bm-cur" id="bm-cur" aria-haspopup="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="16" rx="3"/><path d="M3 9.5h18M8 3v3M16 3v3"/></svg><span id="bm-lab"></span></button>'
      +'<button type="button" class="bm-arrow" id="bm-next" aria-label="Next month">'+ARW+'<path d="M9 18l6-6-6-6"/></svg></button>'
      +'<div class="bm-pop" id="bm-pop" role="dialog" aria-label="Choose month"></div>';
    var h2=c.querySelector('h2'); if(h2) h2.insertAdjacentElement('afterend',bar); else c.prepend(bar);
    var note=document.createElement('div'); note.id='bm-note'; note.className='bm-note'; note.style.display='none'; var btn=c.querySelector('button[onclick*="openPaymentModal"]'); if(btn) btn.insertAdjacentElement('beforebegin',note);
    document.getElementById('bm-prev').onclick=function(){ go(-1); };
    document.getElementById('bm-next').onclick=function(){ go(1); };
    document.getElementById('bm-cur').onclick=function(e){ e.stopPropagation(); toggle(); };
    document.addEventListener('click',function(e){ var p=document.getElementById('bm-pop'); if(open&&p&&!p.contains(e.target)) toggle(false); });
    document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&open) toggle(false); });
    return bar;
  }
  function go(d){ var k=key(sel)+d, c=now(); if(k>key(c)||k<earliest()) return; sel={y:Math.floor(k/12),m:k%12}; apply(); }
  function toggle(f){
    if(typeof f==='boolean'&&!f){ try{ rfCal.close(); }catch(e){} return; }
    var c=now(), P=function(n){ return (n<10?'0':'')+n; }, tod=c.y+'-'+P(c.m+1)+'-'+P(new Date().getDate());
    var ym=function(k){ return Math.floor(k/12)+'-'+P(k%12+1)+'-01'; }, kc=key(c);
    var eo=earliest();
    rfCal.open({anchor:document.getElementById('bm-cur'),value:key(sel)===kc?tod:ym(key(sel)),max:tod,min:ym(eo),title:'Select month',sub:'Bills are shown by month',hint:'Bills for this month',
      presets:[['This month',tod],['Last month',ym(kc-1)],['3 months ago',ym(kc-3)],['6 months ago',ym(kc-6)],['Start of year',c.y+'-01-01']],
      onPick:function(v){ sel={y:+v.slice(0,4),m:+v.slice(5,7)-1}; apply(); }});
  }
  function drawPop(){
    var p=document.getElementById('bm-pop'), c=now(), e=earliest(), minY=Math.floor(e/12);
    var h='<div class="bm-yr"><button type="button" id="bm-yp"'+(pyear<=minY?' disabled':'')+' aria-label="Previous year">‹</button><span>'+pyear+'</span><button type="button" id="bm-yn"'+(pyear>=c.y?' disabled':'')+' aria-label="Next year">›</button></div><div class="bm-grid">';
    for(var m=0;m<12;m++){ var o={y:pyear,m:m}, k=key(o), dis=(k>key(c)||k<e);
      h+='<button type="button" class="bm-m'+(sel.y===pyear&&sel.m===m?' on':'')+(hasData(o)?' dot':'')+'" data-m="'+m+'"'+(dis?' disabled':'')+'>'+SH[m]+'</button>'; }
    h+='</div><button type="button" class="bm-today" id="bm-today">This month</button>';
    p.innerHTML=h;
    document.getElementById('bm-yp').onclick=function(ev){ ev.stopPropagation(); pyear--; drawPop(); };
    document.getElementById('bm-yn').onclick=function(ev){ ev.stopPropagation(); pyear++; drawPop(); };
    [].forEach.call(p.querySelectorAll('.bm-m'),function(b){ b.onclick=function(){ sel={y:pyear,m:+b.dataset.m}; toggle(false); apply(); }; });
    document.getElementById('bm-today').onclick=function(){ sel=now(); toggle(false); apply(); };
  }
  function apply(){
    var bar=build(); if(!bar) return;
    var c=now(), isCur=key(sel)===key(c);
    document.getElementById('bm-lab').textContent=MON[sel.m]+' '+sel.y;
    document.getElementById('bm-prev').disabled=key(sel)<=earliest();
    document.getElementById('bm-next').disabled=key(sel)>=key(c);
    var card_=card(), h2=card_.querySelector('h2'), pay=card_.querySelector('button[onclick*="openPaymentModal"]'), note=document.getElementById('bm-note');
    var rentEl=document.getElementById('bill-rent-line'), wEl=document.getElementById('bill-water-line'), sEl=document.getElementById('bill-service-line'), tEl=document.getElementById('bill-util-subtotal');
    var wRow=row('bill-water-line'), sRow=row('bill-service-line'), tRow=row('bill-util-subtotal');
    if(!orig){ orig={h2:h2&&h2.textContent,wl:wRow.querySelector('span').textContent,tl:tRow.querySelector('span').textContent}; }
    if(isCur){
      var r=Number(currentUnit.rent||0), w=Number(currentUnit.water||0), s=Number(currentUnit.serviceFee||0);
      rentEl.textContent=money(r); wEl.textContent=money(w); sEl.textContent=money(s); tEl.textContent=money(w+s);
      if(h2) h2.textContent=orig.h2; wRow.querySelector('span').textContent=orig.wl; tRow.querySelector('span').textContent=orig.tl;
      sRow.style.display=''; if(pay) pay.style.display=''; note.style.display='none';
    } else {
      var rent=Number(currentUnit.rent||0), pd=paidFor(sel), paid=pd.total, extra=Math.max(0,paid-rent);
      if(h2) h2.textContent='Bill Breakdown';
      rentEl.textContent=money(rent);
      wRow.querySelector('span').textContent='Utilities & services paid'; wEl.textContent=pd.count?money(extra):'—';
      sRow.style.display='none';
      tRow.querySelector('span').textContent='Total paid'; tEl.textContent=pd.count?money(paid):'—';
      if(pay) pay.style.display='none';
      var cls,msg; if(!pd.count){ cls='none'; msg='No payment recorded for '+MON[sel.m]+' '+sel.y; } else if(paid>=rent){ cls='paid'; msg='Paid in full · '+pd.count+' receipt'+(pd.count>1?'s':''); } else { cls='part'; msg='Part-paid · '+money(rent-paid)+' short of rent'; }
      note.className='bm-note '+cls; note.textContent=msg; note.style.display='';
    }
  }
  function ensure(){
    var c=card(); if(!c||!c.offsetParent) return;
    var u=unitId(); if(!sel||u!==unitKey){ unitKey=u; sel=now(); orig=null; var b=document.getElementById('bm-bar'); if(b) b.remove(); var n=document.getElementById('bm-note'); if(n) n.remove(); }
    if(!document.getElementById('bm-bar')) apply();
  }
  setInterval(ensure,400);
  if(typeof switchTab==='function'){ var o=switchTab; switchTab=function(t){ var r=o.apply(this,arguments); if(t==='bills'){ try{ sel=sel&&unitKey===unitId()?sel:now(); setTimeout(function(){ ensure(); if(sel&&document.getElementById('bm-bar')) apply(); },30); }catch(e){} } return r; }; }
})();
