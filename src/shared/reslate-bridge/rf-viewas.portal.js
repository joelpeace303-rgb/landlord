(function(){
  /* landlord can open the caretaker portal exactly as the caretaker sees it, and come back with one tap */
  var bar=document.createElement('div'); bar.id='rfVA'; bar.innerHTML='<span>Viewing as caretaker</span><button type="button">Back to landlord</button>'; document.body.appendChild(bar);
  function persist(){ try{ localStorage.setItem('rf_session',JSON.stringify(session)); }catch(e){} }
  window.rfViewAs=function(role){
    if(!session) return;
    if(role==='caretaker'&&session.role==='landlord'){ session.__real='landlord'; session.role='caretaker'; }
    else if(role==='landlord'&&session.__real==='landlord'){ session.role='landlord'; delete session.__real; }
    else return;
    persist(); try{ closeSidebar(); }catch(e){} enterApp(); sync();
  };
  bar.querySelector('button').onclick=function(){ rfViewAs('landlord'); };
  function sync(){ bar.classList.toggle('on',!!(session&&session.__real==='landlord'&&session.role==='caretaker')); var r=document.getElementById('whoRole'); if(r&&session&&session.__real) r.textContent='Caretaker view'; }
  var ob=window.buildNav;
  window.buildNav=function(){
    ob.apply(this,arguments);
    var nav=document.getElementById('navItems'); if(!nav||!session) return;
    var sbEl=document.querySelector('.sidebar'), ft=sbEl&&sbEl.querySelector('.sidebar-foot'), btn=document.getElementById('rfVAbtn');
    if(sbEl&&ft&&!btn){ btn=document.createElement('button'); btn.type='button'; btn.id='rfVAbtn'; sbEl.insertBefore(btn,ft); }
    if(btn){
      var landlord=session.role==='landlord', back=session.__real==='landlord'&&session.role==='caretaker';
      btn.style.display=back?'flex':'none';
      btn.className=back?'back':'';
      btn.innerHTML=back?'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg><span>Back to landlord</span>':'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L3 17.8V21h3.2l.8-.8V18h2v-2h2l1.7-1.7a4 4 0 0 0 5-5.4l-2.7 2.7-2.3-.5-.5-2.3z"/></svg><span>Open caretaker portal</span>';
      btn.onclick=function(){ rfViewAs(back?'landlord':'caretaker'); };
    }
    sync();
  };
  /* the way in for a landlord: a pill beside the property filter on the Finance page */
  var WR='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L3 17.8V21h3.2l.8-.8V18h2v-2h2l1.7-1.7a4 4 0 0 0 5-5.4l-2.7 2.7-2.3-.5-.5-2.3z"/></svg>';
  function placeFin(){
    var t=document.querySelector('#main .fn-tools'); if(!t||!session||session.role!=='landlord'){ return; }
    if(t.querySelector('.fn-ct')) return;
    var b=document.createElement('button'); b.type='button'; b.className='fn-ct'; b.innerHTML=WR+'<span>Caretaker portal</span>'; b.onclick=function(){ rfViewAs('caretaker'); };
    t.appendChild(b);
  }
  var mn=document.getElementById('main'); if(mn) new MutationObserver(function(){ setTimeout(placeFin,0); }).observe(mn,{childList:true}); placeFin();
  /* safety net: whatever rebuilds the sidebar, make sure the button is there */
  function ensure(){ try{ if(session&&(session.role==='landlord'||session.__real)&&!document.getElementById('rfVAbtn')&&document.getElementById('navItems')&&document.getElementById('navItems').children.length) window.buildNav(); }catch(e){} }
  var nv=document.getElementById('navItems'); if(nv) new MutationObserver(function(){ setTimeout(ensure,0); }).observe(nv,{childList:true});
  setInterval(ensure,2500);
  if(session&&session.__real) setTimeout(sync,300);
})();
