/* shows which version is live (testing). Remove this block before going live. */
(function(){ window.RF_BUILD='build 1128-coll'; var o=window.enterApp; if(typeof o!=='function') return;
//#if app
  window.enterApp=function(){ var r=o.apply(this,arguments); try{ var e=document.getElementById('whoRole'); if(e&&!/build/.test(e.textContent)) e.textContent+=' \u00b7 '+window.RF_BUILD; }catch(x){} return r; }; })();
//#else
  window.enterApp=function(){ var r=o.apply(this,arguments); try{ var e=document.getElementById('whoRole'); if(e&&!/build/.test(e.textContent)) {} }catch(x){} return r; }; })();
//#endif
