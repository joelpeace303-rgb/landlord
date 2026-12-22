(function(){
  var CK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';
  function parse(ch){ var t=(ch.textContent||'').replace(/\s+/g,' ').trim(), m=t.match(/^(.*?)\s*(\d+)$/); return m?{l:m[1].trim(),n:m[2]}:{l:t,n:''}; }
  function isOn(ch){ return ch.classList.contains('active')||ch.classList.contains('on'); }
  function build(c){
    var chips=[].slice.call(c.querySelectorAll(':scope>.filter-chip,:scope>.cp-tab'));
    var dd=c.querySelector(':scope>.rf-dd');
    if(chips.length<2){ if(dd) dd.remove(); if(c.classList.contains('rf-dd-on')) c.classList.remove('rf-dd-on'); return; }
    if(!c.classList.contains('rf-dd-on')) c.classList.add('rf-dd-on');
    var cur=chips.filter(isOn)[0]||chips[0], pc=parse(cur);
    var key=chips.map(function(x){ var q=parse(x); return q.l+q.n+(isOn(x)?'*':''); }).join('|');
    if(!dd){ dd=document.createElement('div'); dd.className='rf-dd'; c.insertBefore(dd,c.firstChild);
      dd.innerHTML='<button type="button" class="fn-pb" aria-haspopup="listbox" aria-expanded="false"><span></span><svg class="fn-chev" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><div class="rfdd-menu" role="listbox" hidden></div>';
      var btn=dd.querySelector('.fn-pb'), menu=dd.querySelector('.rfdd-menu');
      var close=function(){ menu.hidden=true; if(menu.parentNode!==dd) dd.appendChild(menu); btn.setAttribute('aria-expanded','false'); dd.classList.remove('open'); document.removeEventListener('click',out); window.removeEventListener('scroll',close,true); };
      var out=function(e){ if(!dd.contains(e.target)&&!menu.contains(e.target)) close(); };
      dd._close=close;
      btn.onclick=function(e){ e.stopPropagation(); if(!menu.hidden){ close(); return; } var r=btn.getBoundingClientRect(); menu.style.left=r.left+'px'; menu.style.width=r.width+'px'; menu.style.top=(r.bottom+8)+'px'; document.body.appendChild(menu); menu.hidden=false; btn.setAttribute('aria-expanded','true'); dd.classList.add('open'); setTimeout(function(){ document.addEventListener('click',out); window.addEventListener('scroll',close,true); },0); };
    }
    if(dd.getAttribute('data-k')!==key){
      dd.setAttribute('data-k',key);
      dd.querySelector('.fn-pb>span').innerHTML='<b></b><em></em>';
      dd.querySelector('.fn-pb>span b').textContent=pc.l; var em=dd.querySelector('.fn-pb>span em'); em.textContent=pc.n; if(!pc.n) em.style.display='none'; else em.style.display='';
      var menu2=dd.querySelector('.rfdd-menu'); menu2.innerHTML='';
      chips.forEach(function(ch){ var q=parse(ch), b=document.createElement('button'); b.type='button'; b.setAttribute('role','option'); b.setAttribute('aria-selected',isOn(ch)); if(isOn(ch)) b.className='on';
        b.innerHTML=CK+'<span></span>'+(q.n?'<em></em>':''); b.querySelector('span').textContent=q.l; if(q.n) b.querySelector('em').textContent=q.n;
        b.onclick=function(){ dd._close&&dd._close(); ch.click(); }; menu2.appendChild(b); });
    }
  }
  var raf=0; function run(){ raf=0; [].forEach.call(document.querySelectorAll('.plot-filter,.cp-tabs'),function(c){ try{ build(c); }catch(e){} }); }
  var SEL='.plot-filter,.cp-tabs';
  function rel(n){ if(!n||n.nodeType!==1) return false; if(n.matches(SEL)||n.closest(SEL)) return true; return !!n.querySelector(SEL); }
  function q(){ if(!raf) raf=requestAnimationFrame(run); }
  new MutationObserver(function(ms){ for(var i=0;i<ms.length;i++){ var r=ms[i]; if(rel(r.target)){ q(); return; } for(var j=0;j<r.addedNodes.length;j++){ if(rel(r.addedNodes[j])){ q(); return; } } } }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
  q();
})();
