window.rfTrendToggle=function(btn,keep){
  var wrap=btn.parentNode.querySelector('.trend-wrap'); if(!wrap) return;
  var open=!wrap.classList.contains('open');
  if(open){
    /* restart the bars so they grow when the section opens */
    [].forEach.call(wrap.querySelectorAll('.perf-bar-fill'),function(el){ el.style.transition='none'; el.style.height='0%'; });
    void wrap.offsetHeight;
    [].forEach.call(wrap.querySelectorAll('.perf-bar-fill'),function(el){ el.style.transition=''; });
  }
  wrap.classList.toggle('open',open); btn.setAttribute('aria-expanded',open);
  if(keep) window.__rfTrendU=open;
  if(open){ try{ drawTenantChart(); }catch(e){} setTimeout(function(){ try{ btn.scrollIntoView({behavior:'smooth',block:'nearest'}); }catch(e){} },120); }
};
