(function(){
  var CHV='<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>';
  function polish(){
    var pf=document.querySelector('#main .pf'); if(!pf||pf.classList.contains('set-main')||!pf.querySelector('.s-title')) return;
    pf.classList.add('set-main');
    /* edit profile: one clear button in the profile card (the wide teal one repeated it) */
    var ch=pf.querySelector('.settings-hero .sg-chev');
    if(ch){ ch.className='set-edit'; ch.removeAttribute('style'); ch.innerHTML='Edit profile'+CHV; ch.setAttribute('aria-label','Edit profile'); }
    /* a landlord sees their own properties, tenants and collection, not an agency-wide count */
    try{
      if(session&&session.role==='landlord'){
        var l=(DATA.landlords||[]).filter(function(x){ return String(x.id)===String(session.landlordId); })[0];
        var stats=pf.querySelectorAll('.settings-stat');
        if(l&&stats.length===3){
          var due=l.tenants.reduce(function(a,t){ return a+(+t.rent||0); },0), got=l.tenants.reduce(function(a,t){ return a+(+t.paid||0); },0), np=(l.plots||[]).length;
          function set(i,v,lab){ stats[i].querySelector('.settings-stat-value').textContent=v; stats[i].querySelector('.settings-stat-label').textContent=lab; }
          set(0,np,np===1?'Property':'Properties'); set(1,l.tenants.length,l.tenants.length===1?'Tenant':'Tenants'); set(2,(due?Math.round(got/due*100):0)+'%','Collected');
        }
      }
    }catch(e){}
    /* group each heading with its card, then put the groups in a two-column flow */
    var cols=document.createElement('div'); cols.className='set-cols';
    var kids=Array.prototype.slice.call(pf.children);
    for(var i=0;i<kids.length;i++){
      var k=kids[i];
      if(k.classList.contains('sg-t')&&kids[i+1]&&kids[i+1].classList.contains('sg')){
        var sec=document.createElement('div'); sec.className='set-sec'; sec.appendChild(k); sec.appendChild(kids[i+1]); cols.appendChild(sec); i++;
      }
    }
    /* preferences: appearance and sign out */
    var dark=document.documentElement.getAttribute('data-theme')==='dark';
    var pref=document.createElement('div'); pref.className='set-sec';
    pref.innerHTML='<div class="sg-t">Preferences</div><div class="sg">'
      +'<div class="sg-field"><span>Appearance</span><div class="seg" id="setTheme"><button type="button" data-t="light" class="'+(dark?'':'on')+'">Light</button><button type="button" data-t="dark" class="'+(dark?'on':'')+'">Dark</button></div></div>'
      +'<button class="sg-row sg-danger" type="button" id="setOut"><span class="sg-tx"><b>Sign out</b><small>You can sign back in any time</small></span></button></div>';
    cols.appendChild(pref);
    pf.appendChild(cols);
    pref.querySelector('#setTheme').addEventListener('click',function(e){
      var b=e.target.closest('button'); if(!b) return;
      try{ applyTheme(b.getAttribute('data-t')); }catch(x){}
      pref.querySelectorAll('#setTheme button').forEach(function(x){ x.classList.toggle('on',x===b); });
    });
    pref.querySelector('#setOut').onclick=function(){ try{ signOut(); }catch(e){} };
  }
  var o=window.renderSettings;
  window.renderSettings=function(){
    var r=o.apply(this,arguments);
    if(arguments.length===0||arguments[0]==null){ try{ polish(); }catch(e){ console.warn(e); } setTimeout(function(){ try{ polish(); }catch(e){} },120); }
    return r;
  };
})();
