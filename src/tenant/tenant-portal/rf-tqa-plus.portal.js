/* extra understanding for the tenant Rent Assistant: emergencies, Swahili, named months, months ahead, late rent, moving out */
window.tqaPlus=function(raw,f,KES,E,payBtn,offerMsg){
  var q=String(raw).toLowerCase().replace(/[’]/g,"'"), c=f.c, p=f.p;
  var msgBtn='<button class="tqa-act alt" onclick="rfTp.go(\'req\')">Open Messages</button>';
  if(/\b(gas (leak|smell)|smell(s|ing)? (of )?gas|fire|smoke|spark(s|ing)?|electric shock|moto|flood(ing|ed)?)\b/.test(q)&&!/\b(fired|fire extinguisher)\b/.test(q))
    return '<b>Your safety comes first.</b> Get everyone out and away from the danger. For gas, do not touch switches or light anything. Call <b>999</b> or <b>112</b>. Once you are safe, tell your caretaker'+(p.caretakerPhone?' on <b>'+E(p.caretakerPhone)+'</b>':'')+'.<br><a class="tqa-act" style="text-decoration:none" href="tel:999">Call 999</a>'+msgBtn;
  /* Swahili */
  var dd=c.due;
  if(/\b(nadaiwa|salio|deni langu|pesa ngapi|nimebakisha)\b/.test(q))
    return c.total>0?'Unadaiwa <b>'+KES(c.total)+'</b> kwa jumla'+(c.arrears>0?' (mwezi huu '+KES(c.bal)+', miezi ya nyuma '+KES(c.arrears)+')':'')+'.'+payBtn(f):'Huna deni. Umelipa kodi yote. Asante!';
  if(/\b(lini|tarehe gani)\b/.test(q)&&/\b(kodi|kulipa|nalipa|nilipe|rent)\b/.test(q))
    return 'Kodi hulipwa tarehe <b>'+dd+'</b> ya kila mwezi.'+(c.bal>0?' Bado unadaiwa <b>'+KES(c.bal)+'</b> mwezi huu.':' Mwezi huu umeshalipa.');
  if(/\b(nitalipa (aje|vipi)|jinsi ya kulipa|nalipaje|nitalipaje)\b/.test(q))
    return (p.paybill?'Fungua M-Pesa, chagua Lipa na M-Pesa, kisha Paybill <b>'+E(p.paybill)+'</b>, akaunti <b>'+E(p.acct)+'</b>.':'Bonyeza kitufe hapa chini upate ombi la M-Pesa kwenye simu yako.')+'<br><button class="tqa-act" onclick="rfTp.pay()">Lipa sasa</button>';
  /* rent cannot be paid on time */
  if(/\b(can'?t|cannot|can not|unable to|won'?t be able to|struggling to)\b.*\b(pay|rent)\b|\b(pay(ing)? late|late payment|more time|extension|extend)\b|\bsina pesa\b|\bnitachelewa\b/.test(q)&&!/\b(fee|penalt\w*)\b/.test(q))
    return 'It helps to tell the agency early. Only they or your landlord can agree to a later date.<br>'+offerMsg('agency','I may not be able to pay my rent in full on time'+(c.total>0?' (I owe '+KES(c.total)+')':'')+'. Can we agree on a payment date?',raw)+(c.total>1?'<br><button class="tqa-act alt" onclick="rfTp.pay('+Math.ceil(c.total/2)+')">Pay half now</button>':'');
  /* moving out */
  if(/\b(move out|moving out|vacate|vacating|give notice|notice to leave|leaving the house|nahama|kuhama)\b/.test(q))
    return 'Before you move:<br>1. Check your lease for how much notice you must give.<br>2. Tell the agency your moving date in writing.<br>3. Clear any balance'+(c.total>0?' (now <b>'+KES(c.total)+'</b>)':'')+'.<br>4. Ask for the unit inspection, which decides your deposit refund.<br>'+msgBtn;
  /* several months ahead */
  var n=q.match(/\b([2-9]|1[0-2])\s*months?\b|\bmiezi\s*([2-9]|1[0-2])\b/);
  if(n&&/\b(pay|how much|advance|ahead|cost|kodi|ngapi)\b/.test(q)&&!/\b(last|past|previous|paid|owe|notice)\b/.test(q)){
    var k=+(n[1]||n[2]), tot=k*c.rent+(c.total||0);
    return '<b>'+k+' months</b> of rent ahead is <b>'+KES(k*c.rent)+'</b> at today’s rent of '+KES(c.rent)+'.'+(c.total>0?' With the <b>'+KES(c.total)+'</b> you owe now, that is <b>'+KES(tot)+'</b>.':'')+'<br><button class="tqa-act" onclick="rfTp.pay('+tot+')">Pay '+KES(tot)+'</button>';
  }
  /* one named month: "did I pay October?" */
  var M=['january','february','march','april','may','june','july','august','september','october','november','december'];
  var m=q.match(/\b(january|february|march|april|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)\b|\b(?:in|for) (may)\b/);
  if(m&&/\b(pay|paid|rent|owe|owed|balance|receipt|kodi|nililipa)\b/.test(q)){
    var w=(m[1]||m[2]).slice(0,3), i=M.findIndex(function(x){ return x.slice(0,3)===w; }), yr=(q.match(/\b20\d\d\b/)||[])[0];
    var at=f.h.findIndex(function(r){ var s=String(r.month).toLowerCase(); return s.slice(0,3)===w&&(!yr||s.slice(-4)===yr); });
    var name=M[i].charAt(0).toUpperCase()+M[i].slice(1);
    if(at<0) return 'I have no rent record for <b>'+name+(yr?' '+yr:'')+'</b>.<br><button class="tqa-act alt" onclick="rfTp.go(\'pay\')">See all payments</button>';
    var r=f.h[at], due=+r.due||0, got=+r.paid||0, gap=Math.max(0,due-got);
    return 'For <b>'+E(r.month)+'</b> you paid <b>'+KES(got)+'</b> of '+KES(due)+'. '+(gap?'<b>'+KES(gap)+'</b> is still unpaid.':'It is paid in full.')+(got>0?'<br><button class="tqa-act alt" onclick="rfTp.receipt('+at+')">Print receipt</button>':'');
  }
  return null;
};
