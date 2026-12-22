(function(){var P=Storage.prototype,g=P.getItem,s=P.setItem,r=P.removeItem,m=function(k){return k==='rf_session'?'rf_child_session':k;};
P.getItem=function(k){return g.call(this,m(k));};P.setItem=function(k,v){return s.call(this,m(k),v);};P.removeItem=function(k){return r.call(this,m(k));};
try{if(/^#join/.test(parent.location.hash))location.hash=parent.location.hash;}catch(e){}})();