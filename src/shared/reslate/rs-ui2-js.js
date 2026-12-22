/* Caretaker + tenant portals: the landlord's sun/moon switch, and the tenant sidebar in the same dark style */
(function(){
  var C=window.__RS_CFG||{}; if(C.mode!=='caretaker'&&C.mode!=='tenant') return;
  /* tenant sidebar: same brand, footer card and dark look as the caretaker's. Runs first and on its own, so nothing below can stop it. */
  if(C.mode==='tenant'){ (function(){ try{
    var side=document.querySelector('#view-portal>aside'); if(!side||!side.children[0]||side.querySelector('.rs-foot')) return;
    var head=side.children[0], brand=head.children[0]; if(!brand) return;
    var logo=C.logo||''; if(!logo){ try{ var lm=parent.document.querySelector('.lmk'); if(lm) logo=getComputedStyle(lm).backgroundImage; }catch(x){} }
//#if app
    brand.className='rs-brand'; brand.innerHTML='<i class="rs-lmk"></i><div><div class="rs-lt">Lease<b>Stream</b></div><small>Tenant portal</small></div>';
//#else
    brand.className='rs-brand'; brand.innerHTML='<i class="rs-lmk"></i><div><div class="rs-lt">RentFlow</div><small>Tenant portal</small></div>';
//#endif
    if(logo&&logo!=='none') side.style.setProperty('--rs-logo',logo);
    var foot=document.createElement('div'); foot.className='rs-foot';
    foot.innerHTML='<span class="rs-av">T</span><div><b>Tenant</b><small>Tenant</small></div>'; side.appendChild(foot);
    var paint=function(){ try{ var n=(currentUnit&&currentUnit.tenant)||'Tenant'; foot.querySelector('.rs-av').textContent=String(n).trim().charAt(0).toUpperCase()||'T'; foot.querySelector('b').textContent=n; }catch(e){} };
    var eu=window.enterUnitPortal; if(typeof eu==='function') window.enterUnitPortal=function(){ var r=eu.apply(this,arguments); paint(); return r; };
    paint();
  }catch(e){ try{ console.warn('tenant sidebar',e); }catch(x){} } })(); }
  var P; try{ P=parent.document; }catch(e){ return; }
  /* 1. copy the landlord switch's own styles so it looks and animates exactly the same */
  var css='';
  try{ [].forEach.call(P.styleSheets,function(ss){ var rs; try{ rs=ss.cssRules; }catch(e){ return; }
    [].forEach.call(rs,function(r){ var t=r.cssText||''; if(/theme-switch|\.ts-|tsTw/.test(t)&&!/desktop-theme-switch|topbar-theme|mobile-topbar|#auth|#app|\.auth/.test(t)) css+=t+'\n'; }); }); }catch(e){}
  var st=document.createElement('style'); st.id='rs-tsw-css'; st.textContent=css; document.head.appendChild(st);
  var src=P.querySelector('.theme-switch.desktop-theme-switch')||P.querySelector('.theme-switch');
  if(src){
    var tmp=document.createElement('div'); tmp.innerHTML=src.outerHTML; var sw=tmp.firstElementChild;
    sw.className='theme-switch rs-tsw'; ['onclick','onkeydown','style','id'].forEach(function(a){ sw.removeAttribute(a); });
    sw.setAttribute('role','switch'); sw.setAttribute('aria-label','Dark mode'); sw.setAttribute('title','Toggle theme'); sw.tabIndex=0;
    var go=function(){ try{ parent.toggleTheme(); }catch(e){ try{ parent.postMessage({rs:'theme'},'*'); }catch(x){} } };
    sw.addEventListener('click',function(e){ e.stopPropagation(); go(); });
    sw.addEventListener('keydown',function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); go(); } });
    var sync=function(){ var dk=document.documentElement.getAttribute('data-theme')==='dark'; sw.classList.toggle('dark',dk); sw.setAttribute('aria-checked',dk?'true':'false'); };
    sync(); new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
    var viewId=C.mode==='tenant'?'view-portal':'view-caretaker';
    var place=function(){
      var narrow=innerWidth<1024, hdr=null;
      if(narrow){ [].forEach.call(document.querySelectorAll('#'+viewId+' header'),function(h){ if(h.offsetParent!==null) hdr=h; }); }
      if(hdr){ if(sw.parentNode!==hdr) hdr.insertBefore(sw,hdr.lastElementChild); sw.classList.add('in-hdr'); sw.classList.remove('low'); }
      else{ if(sw.parentNode!==document.body) document.body.appendChild(sw); sw.classList.remove('in-hdr'); sw.classList.toggle('low',narrow); }
      sw.style.setProperty('--w',narrow?'92px':'108px'); sw.style.setProperty('--h',narrow?'32px':'36px'); sw.style.setProperty('--p',narrow?'3px':'4px');
    };
    place(); addEventListener('resize',place); setInterval(place,700);
  }
})();
