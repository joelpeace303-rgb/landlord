/* STK push, all inside this one file. Safaricom blocks direct browser calls (CORS), so requests go through the CORS relay in RS_STK_CONFIG.proxy.
   SANDBOX TESTING ONLY: the relay is a third party that can see your keys. For live, deploy api/mpesa.js and set proxy:'/api/mpesa'. */
(function(){
  function cfg(){ return window.RS_STK_CONFIG||{}; }
  function serverMode(){ return /\/api\/mpesa$/.test(cfg().proxy||'')||!!cfg().pushUrl; }
  function base(){ return cfg().env==='live'?'https://api.safaricom.co.ke':'https://sandbox.safaricom.co.ke'; }
  function via(u){ var p=cfg().proxy||''; return p?(p+encodeURIComponent(u)):u; }
  function stamp(){ return new Date(Date.now()+3*3600e3).toISOString().replace(/[-:T]/g,'').slice(0,14); }
  function apiFn(){ var w=window; for(var i=0;i<6&&w;i++){ try{ if(typeof w.rfApi==='function') return w.rfApi.bind(w); }catch(e){} var n=w.parent; if(!n||n===w) break; w=n; } return null; }
  async function sPost(body){
    var c=cfg(), f=!c.pushUrl&&apiFn();
    if(f){ var x=await f('mpesa',{body:body}); if(x.error) return {error:x.error.message||'Payment server error'}; return x.data||{}; }
    var r=await fetch(c.pushUrl||c.proxy,{method:'POST',headers:Object.assign({'Content-Type':'application/json'},c.headers||{}),body:JSON.stringify(body)});
    var j={}; try{ j=await r.json(); }catch(e){} if(!r.ok&&!j.error) j.error='Payment server error ('+r.status+')'; return j;
  }
  async function token(){
    var c=cfg(), r=await fetch(via(base()+'/oauth/v1/generate?grant_type=client_credentials'),{headers:{Authorization:'Basic '+btoa(c.consumerKey+':'+c.consumerSecret)}});
    var j={}; try{ j=await r.json(); }catch(e){}
    if(!j.access_token) throw new Error('Safaricom rejected the consumer key/secret ('+r.status+').');
    return j.access_token;
  }
  async function dPost(path,body){
    var t=await token(), r=await fetch(via(base()+path),{method:'POST',headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify(body)});
    var j={}; try{ j=await r.json(); }catch(e){} return j;
  }
  window.rsDirectTest=async function(){
    try{ if(serverMode()){ var s=await sPost({action:'test'}); return s.error?{error:s.error}:{env:s.env||cfg().env}; }
      await token(); return {env:cfg().env}; }
    catch(e){ return {error:String(e&&e.message||e)}; }
  };
  window.rsDirectOn=function(){ var c=cfg(); return !!(c.pushUrl||c.proxy||c.consumerKey)&&!!(c.pushUrl||c.consumerKey); };
  window.rsDirectPush=async function(amt,phone,P){
    try{
      var ph=String(phone||'').replace(/[\s+-]/g,''); if(/^0/.test(ph)) ph='254'+ph.slice(1); else if(/^[71]\d{8}$/.test(ph)) ph='254'+ph;
      if(serverMode()){ var s=await sPost({action:'push',amount:amt,phone:ph,accountRef:(P&&P.acct)||'Rent',desc:'Rent'}); return s.error?{data:{error:s.error}}:{data:{cid:s.cid}}; }
      var c=cfg(), ts=stamp(), j=await dPost('/mpesa/stkpush/v1/processrequest',{BusinessShortCode:c.shortcode,Password:btoa(c.shortcode+c.passkey+ts),Timestamp:ts,TransactionType:'CustomerPayBillOnline',Amount:Math.round(amt),PartyA:ph,PartyB:c.shortcode,PhoneNumber:ph,CallBackURL:c.callbackUrl||'https://example.com/stk-callback',AccountReference:String((P&&P.acct)||'Rent').slice(0,12),TransactionDesc:'Rent'});
      return j.ResponseCode==='0'?{data:{cid:j.CheckoutRequestID}}:{data:{error:j.errorMessage||j.ResponseDescription||'Safaricom did not accept the request.'}};
    }catch(e){ return {data:{error:String(e&&e.message||e)+' Make sure api/mpesa.js is deployed on your Vercel site and you are using the live site address, not a preview.'}}; }
  };
  window.rsDirectStatus=async function(cid){
    try{
      var j; if(serverMode()){ j=await sPost({action:'status',cid:cid}); }
      else{ var c=cfg(), ts=stamp(), q=await dPost('/mpesa/stkpushquery/v1/query',{BusinessShortCode:c.shortcode,Password:btoa(c.shortcode+c.passkey+ts),Timestamp:ts,CheckoutRequestID:cid});
        if(q.ResultCode===undefined) j={status:'pending'}; else { var rc=String(q.ResultCode); j=rc==='0'?{status:'paid'}:rc==='1032'?{status:'cancelled'}:{status:'failed',desc:q.ResultDesc}; } }
      if(j.status==='paid') return {status:'paid',receipt:j.receipt||('STK'+String(cid).slice(-8).toUpperCase())};
      if(j.status==='pending'||!j.status) return {none:true}; return j;
    }catch(e){ return {none:true}; }
  };
})();
