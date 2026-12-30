(function(){var C=window.__RS_CFG||{};if(C.mode!=='caretaker')return;
var a=document.querySelector('#view-caretaker>aside');if(!a||!a.children[0])return;
var top=a.children[0],brand=top.children[0],badge=top.children[1];
brand.className='rs-brand';brand.innerHTML='<i class="rs-lmk"></i><div><div class="rs-lt">RentFlow</div><small>Agency management</small></div>';
if(C.logo)a.style.setProperty('--rs-logo',C.logo);
if(badge)badge.remove();
var f=document.createElement('div');f.className='rs-foot';
var av=document.createElement('span');av.className='rs-av';av.textContent=(C.name||'C').trim().charAt(0).toUpperCase();
var t=document.createElement('div'),b=document.createElement('b'),sm=document.createElement('small');b.textContent=C.name||'Caretaker';sm.textContent=C.role||'Caretaker';t.appendChild(b);t.appendChild(sm);
f.appendChild(av);f.appendChild(t);a.appendChild(f);})();

(function(){var C=window.__RS_CFG||{};if(C.mode!=='caretaker')return;
var LBL={overview:'Overview',plots:'Plots & Units',tenants:'Tenants',past:'Past Tenants',rent:'Rent',expenses:'Expenses',maintenance:'Maintenance',notices:'Notices',helpers:'Helper Contacts'};
var GRP=[['Main',['overview']],['Management',['plots','tenants','past']],['Finance & Ops',['rent','expenses','maintenance','notices','helpers']]];
function aside(){return document.querySelector('#view-caretaker>aside');}
function tl(){try{return typeof evTenantList==='function'?evTenantList():[];}catch(e){return [];}}
window.rsSideBadges=function(){var a=aside();if(!a||!a.dataset.rsb)return;
 var np=0;try{np=(plotsData||[]).length;}catch(e){}var t=tl(),due=t.filter(function(x){return x.st!=='paid';}).length;
 var set=function(k,h){var b=a.querySelector('[data-ctab="'+k+'"] .rs-bd');if(b){b.innerHTML=h;b.style.display=h?'':'none';}};
 set('plots',np?'<span class="rs-n">'+np+'</span>':'');set('tenants',t.length?'<span class="rs-n">'+t.length+'</span>':'');set('rent',due?'<span class="rs-due"><i></i>'+due+' due</span>':'');
 [].forEach.call(a.querySelectorAll('.rs-sec'),function(sec){var n=sec.nextElementSibling,vis=false;while(n&&!n.classList.contains('rs-sec')){if(n.style.display!=='none')vis=true;n=n.nextElementSibling;}sec.style.display=vis?'':'none';});
 var sub=a.querySelector('.rs-foot small');if(sub)sub.textContent=(C.role||'Caretaker')+(np?' \u00b7 '+np+' plot'+(np===1?'':'s'):'');};
window.rsSideBuild=function(){var a=aside();if(!a||a.dataset.rsb||!a.querySelector('nav'))return;a.dataset.rsb='1';
 var nav=a.querySelector('nav'),btn={};[].forEach.call(nav.querySelectorAll('[data-ctab]'),function(b){btn[b.dataset.ctab]=b;});
 nav.innerHTML='';var used={};
 GRP.forEach(function(g){var list=g[1].filter(function(k){return btn[k];});if(!list.length)return;
  var h=document.createElement('div');h.className='rs-sec';h.textContent=g[0];nav.appendChild(h);
  list.forEach(function(k){var b=btn[k],svg=b.querySelector('svg');b.innerHTML='';if(svg)b.appendChild(svg);
   var l=document.createElement('span');l.className='rs-bl';l.textContent=LBL[k]||k;b.appendChild(l);
   var d=document.createElement('span');d.className='rs-bd';b.appendChild(d);b.title=LBL[k]||k;nav.appendChild(b);used[k]=1;});});
 var brand=a.querySelector('.rs-brand');
 if(brand){brand.innerHTML='<span class="rs-tile">RF</span><div class="rs-bt"><div class="rs-lt">RentFlow</div><small>Agency management</small></div><button type="button" class="rs-col" aria-label="Collapse sidebar" title="Collapse sidebar"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>';
  brand.querySelector('.rs-col').onclick=function(){var c=a.classList.toggle('rs-collapsed');try{localStorage.setItem('rs_ct_col',c?'1':'0');}catch(e){}this.title=c?'Expand sidebar':'Collapse sidebar';};}
 try{if(localStorage.getItem('rs_ct_col')==='1')a.classList.add('rs-collapsed');}catch(e){}
 var f=a.children[1];if(f){var bs=[].slice.call(f.querySelectorAll('button')),out=null;
  bs.forEach(function(b){var t=b.textContent.trim();
   if(/share tenant link/i.test(t)){b.className='rs-share';b.innerHTML='<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg><span>Share Tenant Link</span>';}
   else if(/switch to tenant view/i.test(t)){b.className='rs-switch';var sv=b.querySelector('svg');b.innerHTML='';if(sv)b.appendChild(sv);var sp=document.createElement('span');sp.textContent='Switch to Tenant View';b.appendChild(sp);}
   else if(/^(sign out|back to landlord)$/i.test(t)){out=b;b.style.display='none';}});
  var ft=a.querySelector('.rs-foot');
  if(ft){var av=ft.querySelector('.rs-av');if(av){av.textContent=String(C.name||'C').trim().split(/\s+/).slice(0,2).map(function(w){return w.charAt(0).toUpperCase();}).join('');var dot=document.createElement('i');dot.className='rs-on';av.appendChild(dot);}
   var lo=document.createElement('button');lo.type='button';lo.className='rs-out';lo.title=out&&/back/i.test(out.textContent)?'Back to landlord':'Sign out';lo.setAttribute('aria-label',lo.title);
   lo.innerHTML='<svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>';
   lo.onclick=function(){var b=out||document.querySelector('#rs-va button');if(b)b.click();};
   if(out||document.querySelector('#rs-va'))ft.appendChild(lo);}}
 window.rsSideBadges();};
try{if(typeof evBuildNav==='function')evBuildNav();rsSideBuild();if(typeof evApplyPermQuiet==='function')evApplyPermQuiet();rsSideBadges();}catch(e){console.warn('side',e);}
})();
