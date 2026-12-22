(function(){var C=window.__RS_CFG||{};if(C.mode!=='caretaker')return;
var a=document.querySelector('#view-caretaker>aside');if(!a||!a.children[0])return;
var top=a.children[0],brand=top.children[0],badge=top.children[1];
//#if app
brand.className='rs-brand';brand.innerHTML='<i class="rs-lmk"></i><div><div class="rs-lt">Lease<b>Stream</b></div><small>Rental management</small></div>';
//#else
brand.className='rs-brand';brand.innerHTML='<i class="rs-lmk"></i><div><div class="rs-lt">RentFlow</div><small>Agency management</small></div>';
//#endif
if(C.logo)a.style.setProperty('--rs-logo',C.logo);
if(badge)badge.remove();
var f=document.createElement('div');f.className='rs-foot';
var av=document.createElement('span');av.className='rs-av';av.textContent=(C.name||'C').trim().charAt(0).toUpperCase();
var t=document.createElement('div'),b=document.createElement('b'),sm=document.createElement('small');b.textContent=C.name||'Caretaker';sm.textContent=C.role||'Caretaker';t.appendChild(b);t.appendChild(sm);
f.appendChild(av);f.appendChild(t);a.appendChild(f);})();
