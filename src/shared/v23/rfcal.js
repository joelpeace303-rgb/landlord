/* One calendar for the whole app: same look as the Finance date picker. Replaces every native date field. */
(function(){
  if(window.rfCal) return;
  var MN=['January','February','March','April','May','June','July','August','September','October','November','December'], MS=MN.map(function(x){return x.slice(0,3);}), WD=['Mo','Tu','We','Th','Fr','Sa','Su'], DN=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  var P2=function(n){ return (n<10?'0':'')+n; };
  function iso(d){ return d.getFullYear()+'-'+P2(d.getMonth()+1)+'-'+P2(d.getDate()); }
  function pd(s){ return new Date(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10)); }
  function fmt(s){ var d=pd(s); return d.getDate()+' '+MS[d.getMonth()]+' '+d.getFullYear(); }
  function longFmt(s){ var d=pd(s); return DN[d.getDay()]+' '+d.getDate()+' '+MN[d.getMonth()]+' '+d.getFullYear(); }
  function addD(d,n){ var x=new Date(d); x.setDate(x.getDate()+n); return x; }
  var cur=null;
  function close(now){
    if(!cur) return; var c=cur; cur=null;
    document.removeEventListener('mousedown',c.out,true); document.removeEventListener('keydown',c.esc); window.removeEventListener('resize',c.place);
    if(now){ c.pop.remove(); } else { c.pop.classList.add('out'); setTimeout(function(){ c.pop.remove(); },160); }
  }
  function open(o){
    close(true);
    var now=new Date(), today=iso(now), val=(o.value&&/^\d{4}-\d{2}-\d{2}/.test(o.value))?o.value.slice(0,10):null;
    var min=o.min||null, max=o.max||null, anchor=o.anchor;
    var view=pd(val||(max&&max<today?max:today)); view=new Date(view.getFullYear(),view.getMonth(),1);
    var pop=document.createElement('div'); pop.id='rfCal'; pop.setAttribute('role','dialog'); pop.setAttribute('aria-label',o.title||'Select date'); document.body.appendChild(pop);
    function place(){ if(!anchor) return; var r=anchor.getBoundingClientRect(), w=Math.min(340,window.innerWidth-24); pop.style.width=w+'px'; pop.style.left=Math.max(12,Math.min(r.left,window.innerWidth-w-12))+'px';
      var h=pop.offsetHeight||440, top=r.bottom+8; if(top+h>window.innerHeight-8) top=Math.max(8,r.top-h-8); pop.style.top=top+'px'; }
    var presets=(o.presets||[['Today',today],['Yesterday',iso(addD(now,-1))],['A week ago',iso(addD(now,-7))],['Start of month',iso(new Date(now.getFullYear(),now.getMonth(),1))]]).filter(function(p){ return (!min||p[1]>=min)&&(!max||p[1]<=max); });
    pop.innerHTML='<div class="cal-top"><div><b>'+(o.title||'Select date')+'</b>'+(o.sub?'<small>'+o.sub+'</small>':'')+'</div><button type="button" class="cal-close" aria-label="Close calendar">&times;</button></div>'
      +'<div class="cal-chips" role="group" aria-label="Quick picks"></div>'
      +'<div class="cal-h"><button type="button" class="cal-nav" data-n="-1" aria-label="Previous month">&lsaquo;</button><b class="cal-title" aria-live="polite"></b><button type="button" class="cal-nav" data-n="1" aria-label="Next month">&rsaquo;</button></div>'
      +'<div class="cal-wd" aria-hidden="true">'+WD.map(function(x){ return '<i>'+x+'</i>'; }).join('')+'</div><div class="cal-gw"></div><div class="cal-sum" aria-live="polite"></div>';
    var chips=pop.querySelector('.cal-chips'), gw=pop.querySelector('.cal-gw'), sm=pop.querySelector('.cal-sum'), ti=pop.querySelector('.cal-title');
    chips.innerHTML=presets.map(function(p,i){ return '<button type="button" class="cal-chip'+(p[1]===val?' on':'')+'" data-p="'+i+'">'+p[0]+'</button>'; }).join('')+(o.clearable&&val?'<button type="button" class="cal-chip" data-clear="1">Clear</button>':'');
    if(!chips.innerHTML) chips.style.display='none';
    function summary(){ sm.innerHTML=val?'<b>'+longFmt(val)+'</b>'+(o.hint?'<span>'+o.hint+'</span>':''):'<span>Tap a date</span>'; }
    function pick(v){ val=v; close(); try{ o.onPick&&o.onPick(v); }catch(e){ console.warn(e); } }
    function grid(dir){
      ti.textContent=MN[view.getMonth()]+' '+view.getFullYear();
      var y=view.getFullYear(), m=view.getMonth(), lead=(new Date(y,m,1).getDay()+6)%7, n=new Date(y,m+1,0).getDate(), h='';
      for(var i=0;i<lead;i++) h+='<span class="cal-x"></span>';
      for(var d=1;d<=n;d++){ var s=y+'-'+P2(m+1)+'-'+P2(d), wk=(lead+d-1)%7, dis=(max&&s>max)||(min&&s<min);
        h+='<button type="button" class="cal-d wk'+wk+(s===today?' today':'')+(s===val?' s e':'')+'" data-d="'+s+'"'+(dis?' disabled':'')+' aria-label="'+d+' '+MN[m]+' '+y+'"><span>'+d+'</span></button>'; }
      var prev=pop.querySelector('[data-n="-1"]'), nx=pop.querySelector('[data-n="1"]');
      var firstOfNext=iso(new Date(y,m+1,1)), lastOfPrev=iso(new Date(y,m,0));
      nx.disabled=!!max&&firstOfNext>max; prev.disabled=!!min&&lastOfPrev<min;
      gw.className='cal-gw'+(dir?(dir>0?' go-n':' go-p'):''); gw.innerHTML=h; void gw.offsetWidth;
      var ds=[].slice.call(gw.querySelectorAll('.cal-d'));
      ds.forEach(function(x,i){ x.onclick=function(){ pick(x.getAttribute('data-d')); };
        x.onkeydown=function(e){ var k={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key]; if(k){ e.preventDefault(); var t=ds[i+k]; if(t&&!t.disabled) t.focus(); } }; });
      summary();
    }
    [].forEach.call(pop.querySelectorAll('[data-n]'),function(x){ x.onclick=function(){ var dir=+x.getAttribute('data-n'); view=new Date(view.getFullYear(),view.getMonth()+dir,1); grid(dir); }; });
    [].forEach.call(chips.querySelectorAll('.cal-chip'),function(c){ c.onclick=function(){ if(c.getAttribute('data-clear')){ val=null; close(); try{ o.onPick&&o.onPick(''); }catch(e){} return; } pick(presets[+c.getAttribute('data-p')][1]); }; });
    pop.querySelector('.cal-close').onclick=function(){ close(); if(anchor&&anchor.focus) anchor.focus(); };
    function out(e){ if(!pop.contains(e.target)&&!(anchor&&anchor.contains&&anchor.contains(e.target))) close(); }
    function esc(e){ if(e.key==='Escape'){ close(); if(anchor&&anchor.focus) anchor.focus(); } }
    cur={pop:pop,out:out,esc:esc,place:place};
    document.addEventListener('mousedown',out,true); document.addEventListener('keydown',esc); window.addEventListener('resize',place);
    grid(0); place(); var f=gw.querySelector('.cal-d.s')||gw.querySelector('.cal-d.today:not(:disabled)')||gw.querySelector('.cal-d:not(:disabled)'); if(f) try{ f.focus({preventScroll:true}); }catch(e){}
  }
  window.rfCal={open:open,close:close,fmt:fmt,iso:iso};

  /* turn every <input type="date"> into a field that opens this calendar */
  var ICON='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="16" rx="3"/><path d="M3 9.5h18M8 3v3M16 3v3"/></svg>';
  var fields=[];
  function label(inp,b){ var v=inp.value; b.querySelector('span').textContent=v&&/^\d{4}-\d{2}-\d{2}/.test(v)?fmt(v.slice(0,10)):(inp.getAttribute('placeholder')||'Select date'); b.classList.toggle('empty',!v); }
  function enhance(inp){
    if(inp.__rfc||inp.type!=='date'||inp.closest('#rfCal,[data-rfcal-skip]')) return; inp.__rfc=1;
    var req=inp.required; if(req) inp.required=false;
    var b=document.createElement('button'); b.type='button'; b.className=(inp.className?inp.className+' ':'')+'rfc-field'; b.id=inp.id?inp.id+'-rfc':''; if(!b.id) b.removeAttribute('id');
    b.setAttribute('aria-label',inp.getAttribute('aria-label')||'Choose date'); b.innerHTML=ICON+'<span></span>';
    if(inp.getAttribute('style')) b.setAttribute('style',inp.getAttribute('style'));
    inp.style.display='none'; inp.tabIndex=-1; inp.insertAdjacentElement('afterend',b);
    b.addEventListener('click',function(e){ e.preventDefault(); e.stopPropagation();
      open({anchor:b,value:inp.value,min:inp.min||null,max:inp.max||null,clearable:!req&&inp.dataset.noclear!=='1',title:'Select date',
        onPick:function(v){ inp.value=v; label(inp,b); inp.dispatchEvent(new Event('input',{bubbles:true})); inp.dispatchEvent(new Event('change',{bubbles:true})); }}); });
    label(inp,b); fields.push([inp,b]);
  }
  function scan(root){ try{ [].forEach.call((root||document).querySelectorAll('input[type="date"]'),enhance); }catch(e){} }
  function boot(){ scan(); try{ new MutationObserver(function(ms){ for(var i=0;i<ms.length;i++){ if(ms[i].addedNodes.length){ scan(); break; } } }).observe(document.body,{childList:true,subtree:true}); }catch(e){}
    setInterval(function(){ fields=fields.filter(function(f){ return f[0].isConnected; }); fields.forEach(function(f){ label(f[0],f[1]); }); },500); }
  if(document.body) boot(); else document.addEventListener('DOMContentLoaded',boot);
})();
