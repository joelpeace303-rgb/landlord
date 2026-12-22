(function(){
  function key(a){ return String(a==null?'':a).toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/O/g,'0').replace(/I/g,'1'); }
  function lev(a,b){ var m=a.length,n=b.length,d=[],i,j; for(i=0;i<=m;i++){ d[i]=[i]; } for(j=1;j<=n;j++) d[0][j]=j;
    for(i=1;i<=m;i++) for(j=1;j<=n;j++) d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a.charAt(i-1)===b.charAt(j-1)?0:1)); return d[m][n]; }
  window.rfAcctKey=key;
  /* find who an M-Pesa account reference belongs to: exact (ignoring case, dashes, spaces, O/0), else one typo away if that is unambiguous */
  window.rfAcctFind=function(ref,landlords){
    var k=key(ref), all=[]; (landlords||(typeof DATA!=='undefined'?DATA.landlords:[])).forEach(function(l){ (l.tenants||[]).forEach(function(t){ all.push({t:t,l:l,k:key(t.acct)}); }); });
    var ex=all.filter(function(x){ return x.k===k; }); if(ex.length===1) return {hit:ex[0],how:'exact',near:[]};
    var sc=all.map(function(x){ return {t:x.t,l:x.l,d:lev(k,x.k)}; }).filter(function(x){ return x.d<=2; }).sort(function(a,b){ return a.d-b.d; });
    if(sc.length&&sc[0].d===1&&(sc.length===1||sc[1].d>1)&&k.length>=4) return {hit:sc[0],how:'close',near:[]};
    return {hit:null,how:'none',near:sc.slice(0,3)};
  };
  /* accounts that could be confused with each other when typed by hand */
  window.rfAcctClashes=function(){ var seen={},out=[]; (typeof DATA!=='undefined'?DATA.landlords:[]).forEach(function(l){ (l.tenants||[]).forEach(function(t){ var k=key(t.acct); if(seen[k]) out.push([seen[k],t]); else seen[k]=t; }); }); return out; };
})();
