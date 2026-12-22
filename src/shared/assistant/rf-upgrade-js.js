/* Time-aware, warm greeting. short=true for the plain "hi" reply, voice=true for the live voice opener. */
window.rfGreet=function(short,voice){
  var n='';try{n=((typeof session!=='undefined'&&session&&session.name)||'').trim().split(/\s+/)[0];}catch(e){}
  var d=new Date(),h=d.getHours(),w=d.getDay();
  var tod=h<5?'Hello':h<12?'Good morning':h<17?'Good afternoon':'Good evening';
  var who=n?(', '+n):'';
  var pick=function(a){return a[Math.floor(Math.random()*a.length)];};
  var warm=h<5?"You're up late, so I'll keep it simple."
    :h<12?pick(["I hope your morning is going well.","Hope the day is off to a good start."])
    :h<17?pick(["I hope the afternoon is treating you well.","Hope your day is going smoothly."])
    :h<22?pick(["I hope the day went well.","Hope you had a good day."])
    :"It's getting late, so I'll keep it short.";
  var day=w===1?" A fresh week begins.":w===5?" Happy Friday.":(w===0||w===6)?" Enjoy the weekend.":"";
  if(voice) return tod+who+". I'm listening. Just talk, and cut in whenever you like.";
  if(short) return tod+who+". I'm RentFlow AI, glad to help. "+warm+day;
  return tod+who+". I'm your RentFlow assistant. "+warm+day+" Ask me anything, or tell me where to go.";
};
/* Built-in conversation brain: small talk, greetings in English/Swahili/Sheng, advice, quick maths.
   Runs offline and instantly. Returns null when the message is about the data so the normal engine takes over. */
(function(){
  var lastPick={};
  function pick(key,a){ var i,tries=0; do{ i=Math.floor(Math.random()*a.length); tries++; }while(a.length>1&&lastPick[key]===i&&tries<6); lastPick[key]=i; return a[i]; }
  function fmt(n){ if(!isFinite(n)) return null; var r=Math.round(n*100)/100; return r.toLocaleString('en-KE',{maximumFractionDigits:2}); }
  function num(s){ return parseFloat(String(s).replace(/,/g,'')); }

  /* ---- quick maths, no eval of arbitrary text ---- */
  function maths(raw){
    var t=raw.toLowerCase().replace(/ksh\.?|kes|shillings?/g,' ').replace(/[?=]+/g,' ').trim(), m;
    if((m=t.match(/(\d[\d,.]*)\s*(?:%|percent)\s*of\s*(\d[\d,.]*)/))){ var a=num(m[1]),b=num(m[2]); return fmt(a*b/100)+' ('+fmt(a)+'% of '+fmt(b)+')'; }
    if((m=t.match(/(\d[\d,.]*)\s*(?:is\s*)?what\s*percent(?:age)?\s*of\s*(\d[\d,.]*)/))||(m=t.match(/what\s*percent(?:age)?\s*(?:is|of)\s*(\d[\d,.]*)\s*(?:of|in|out of)\s*(\d[\d,.]*)/))){ var x=num(m[1]),y=num(m[2]); if(y) return fmt(x/y*100)+'%'; }
    if((m=t.match(/(\d[\d,.]*)\s*(?:%|percent)\s*(?:more|increase|up|extra)\s*(?:on|to|of)\s*(\d[\d,.]*)/))){ var p=num(m[1]),v=num(m[2]); return fmt(v*(1+p/100))+' (after a '+fmt(p)+'% increase on '+fmt(v)+')'; }
    var e=t.replace(/^(what'?s|what is|whats|calculate|calc|compute|how much is|work out|solve)\s+/,'').replace(/\bplus\b/g,'+').replace(/\bminus\b/g,'-').replace(/\b(times|multiplied by|x)\b/g,'*').replace(/\b(divided by|over)\b/g,'/').replace(/×/g,'*').replace(/÷/g,'/').replace(/(\d),(?=\d{3})/g,'$1').replace(/\s+/g,'');
    if(/^[\d.+\-*/()]+$/.test(e)&&/\d/.test(e)&&/[+\-*/]/.test(e.replace(/^-/,''))&&e.length<60){
      try{ var r=Function('"use strict";return ('+e+')')(); var f=fmt(r); if(f!==null) return f; }catch(_){}
    }
    return null;
  }

  var THANKS=["Anytime, {n}.","My pleasure.","Always here for you.","You're welcome, {n}.","Happy to help."];
  var BYE=["Alright {n}, take care. I'll be here when you need me.","See you soon, {n}.","Bye for now. Good luck out there.","Take care, {n}."];
  var JOKES=["Why did the tenant bring a ladder to the landlord's office? To reach the rent that was always above their budget.","A landlord's favourite exercise? Chasing the 5th of the month.","What do you call a tenant who always pays on the 1st? A myth, but I'm glad you might have a few.","Why was the rent so calm? It had a good paybill account, nothing was ever misplaced."];
  var MOTIV=["Every shilling collected is a tenant you served well. Keep going, {n}.","Steady follow-up beats chasing. A friendly reminder on time solves most arrears.","Good property management is quiet consistency. You're building that, {n}.","One tenant at a time. Start with the biggest balance and the rest feels lighter."];
  var TIPS=["A tip that works: send the reminder 2 to 3 days before the due date, not after. Most late payers just forget.","Make paying effortless: give every tenant the paybill and their own account number in the same message, every month.","Be consistent with late fees. Tenants respect a rule that is the same for everyone and written down.","For a tenant who keeps slipping, call once personally before sending anything formal. A short conversation often sets a payment date.","Part-payments are better than silence. Agree a date for the balance and note it, so nobody argues later."];

  window.rfChat=function(raw,q,name){
    var n=name||'', w=q.trim().split(' ').length, has=function(r){ return r.test(q); };
    var say=function(key,a){ return {text:pick(key,a).replace(/\{n\}/g,n||'friend').replace(/, friend/g,n?'':', friend').replace(/\s+\./g,'.')}; };
    var h=new Date().getHours();

    /* maths first: "15% of 45000", "2500*12", "45,000 - 12,000" */
    var mr=maths(raw); if(mr) return {text:mr+'.'};

    /* Swahili / Sheng greetings */
    if(w<=5&&has(/^ (mambo|niaje|sasa|vipi|habari|hujambo|jambo|shikamoo|hamjambo|mzuri|za asubuhi|za mchana|za jioni|bambam|wassup|uko aje|uko poa)\b/)){
      var sw=h<12?'Habari ya asubuhi':h<17?'Habari ya mchana':'Habari ya jioni';
      return say('sw',[sw+", {n}! Niko poa sana. Leo tuangalie nini, makusanyo ama wanaodaiwa?","Poa sana {n}! Karibu. Niulize chochote kuhusu rent, wapangaji ama mapato.","Niaje {n}! Mambo ni mazuri hapa. Nikusaidie aje leo?","Sawa kabisa, {n}. Niko tayari, unataka nini kwanza?"]);
    }
    /* replies to "how are you": fine, good, poa */
    if(w<=4&&has(/^ (i m |im |am |i am |me )?(fine|good|great|well|okay|ok|alright|poa|sawa|mzima|doing well|doing good|not bad)( too| also| thanks| thank you| and you)? $/))
      return say('fine',["Glad to hear it, {n}. What shall we look at today?","Good to hear. Want me to brief you on where collections stand?","Nice. Just say the word and I'll pull up anything you need."]);
    if(has(/\b(i m|im|i am|am)\s+(so\s+|very\s+|really\s+)?(tired|exhausted|stressed|overwhelmed|busy|swamped|drained)\b/))
      return say('tired',["That sounds like a heavy day, {n}. Let me carry some of it. Want a quick brief so you only focus on what needs you?","Take a breath, {n}. I can tell you the three things that matter today if you say 'brief me'.","Long days happen. Ask me who needs follow-up and I'll keep it short."]);
    if(has(/\b(i m|im|i am|am)\s+(so\s+|very\s+|really\s+)?(bored|sad|down|worried|happy|excited)\b/))
      return say('mood',["Thanks for telling me, {n}. If it helps, a quick look at good news: say 'brief me' and I'll show what's going well.","I hear you, {n}. I'm here, and I'm happy to help with anything on your mind or in the app."]);
    /* thanks, goodbye */
    if(has(/\b(thank you|thanks|thank u|thanx|asante|asante sana|shukran|cheers|appreciate it|much appreciated)\b/)&&w<=6) return say('thx',THANKS);
    if(has(/\b(you re welcome|no problem|no worries)\b/)&&w<=4) return say('wel',["Anytime.","Of course."]);
    if(w<=6&&has(/\b(bye|goodbye|see you|see ya|cya|tutaonana|kwaheri|good night|usiku mwema|later|ttyl|i m off|am off|nitakuja baadaye)\b/)) return say('bye',BYE);
    /* wishes */
    if(w<=5&&has(/\b(happy|merry|blessed|have a)\s+(birthday|new year|christmas|friday|monday|weekend|easter|eid|day|week)\b/))
      return say('wish',["Thank you, {n}, and the same to you. Wishing you a great one.","That's kind, {n}. Same to you, truly."]);
    if(w<=5&&has(/\b(congrats|congratulations|well done|good job|nice job|great job|nice work|good work|awesome|amazing|brilliant|you re (smart|great|good|clever|the best|awesome|amazing|helpful|cool|nice|brilliant)|you are (smart|great|good|clever|the best|awesome|amazing|helpful|cool|nice|brilliant)|love it|nice one|poa sana)\b/))
      return say('praise',["Thank you, {n}. That means a lot. Anything else I can take off your plate?","Appreciate it, {n}. I'm just getting warmed up, ask me anything.","Kind of you to say. I'll keep getting better the more you use me."]);
    if(has(/\b(you re|you are|u r|ur)\s+(stupid|useless|dumb|bad|slow|rubbish|wrong)\b/))
      return say('rude',["Sorry I missed the mark, {n}. Tell me what you needed and I'll try again, or give me a simpler question.","Fair. I can still learn from it. What were you after?"]);
    if(w<=3&&has(/^ (sorry|my bad|apologies|oops) $/)) return say('sorry',["No problem at all, {n}.","All good."]);
    if(w<=3&&has(/^ (lol|haha|hahaha|lmao|hehe|funny|nice) $/)) return say('lol',["Glad that landed.","Ha, good one.","Right? Anyway, what's next?"]);
    if(w<=3&&has(/^ (ok|okay|alright|cool|sure|got it|fine|noted|sawa|aya|sawa basi|i see|great) $/)) return say('ok',["Alright.","Sure thing.","Got it. Tell me when you're ready for the next thing."]);
    if(w<=3&&has(/^ (yes|yeah|yep|yup|ndio|ndiyo) $/)) return say('yes',["Okay, what shall I do?","Got it. Go ahead, I'm listening."]);
    if(w<=3&&has(/^ (no|nope|nah|hapana) $/)) return say('no',["No problem. I'm here if you need anything.","Alright, no rush."]);
    /* about me */
    if(has(/\b(who made you|who created you|who built you|who programmed you|who owns you|who s your (creator|developer|maker))\b/))
      return {text:"I was built right into RentFlow by the developer who made this system, to help you run your rentals faster. I live inside the app, so I know your landlords, tenants and numbers."};
    if(has(/\b(are you (a )?(real|human|robot|bot|ai|person|alive|chatgpt|gpt)|am i talking to (a )?(human|robot|bot|person)|is this (a )?(human|bot|robot))\b/))
      return {text:"I'm an AI assistant, not a person. I live inside RentFlow, I'm fast with your numbers, and I always have time for you."};
    if(has(/\b(how old are you|your age|when were you born|where are you from|where do you live|do you sleep|do you eat|do you have (a )?(family|friends|feelings))\b/))
      return say('me',["I don't have an age or a home like you do. I live in RentFlow and I'm awake whenever you are.","No sleep needed, {n}. I'm always on, which is handy at month end."]);
    if(has(/\b(i love you|love you|you are my friend|my friend)\b/)) return say('love',["That's sweet, {n}. I'm glad to be useful to you. Now, shall we go through collections?","Thank you, {n}. I'm always on your side. Let's make rent day easy."]);
    if(has(/\b(tell me a joke|make me laugh|say something funny|joke|crack a joke)\b/)) return say('joke',JOKES);
    if(has(/\b(motivate me|motivation|encourage me|inspire me|cheer me up|i need encouragement)\b/)) return say('mot',MOTIV);
    if(has(/\b(tip|tips|advice|suggestion)\b/)&&has(/\b(rent|tenants?|collect\w*|pay|payments?|arrears|landlords?|late)\b/)||has(/\b(how (do|can|should) i (get|make|convince|motivate)\b.*\b(pay|tenants?))\b/)||has(/\b(how to (collect|get)\b.*(rent|pay))\b/))
      return say('tip',TIPS);
    if(has(/\b(how do i (talk|speak|write|word|ask)|polite(ly)?)\b/)&&has(/\b(remind|reminder|tenant|pay|late)\b/))
      return {text:"Keep it short, kind and specific: greet them by name, state the amount and the due date, give the paybill and account number, and thank them. For example: \"Hello Anne, a friendly reminder that your rent of KSh 12,000 is due on the 5th. Paybill 123456, account A2. Thank you.\" I can also send these for you, just say 'remind unpaid'."};
    if(has(/\b(what is|what s|whats|explain|meaning of|define)\b/)&&has(/\b(paybill|till number|deposit|security deposit|arrears|eviction notice|notice period|lease|tenancy agreement|commission|late fee)\b/)){
      var k=(q.match(/\b(paybill|till number|security deposit|deposit|arrears|eviction notice|notice period|tenancy agreement|lease|commission|late fee)\b/)||[])[1];
      var D={paybill:"A paybill is an M-Pesa business number. The tenant pays to it and enters an account number, so every payment is matched to the right unit automatically.",'till number':"A till number lets customers pay a business directly from M-Pesa, usually for shops. For rent, a paybill with account numbers is easier to reconcile.",deposit:"A deposit is money the tenant pays upfront, held against damages or unpaid rent and normally returned when they move out, after fair deductions.",'security deposit':"A security deposit is money the tenant pays upfront, held against damages or unpaid rent and normally returned when they move out, after fair deductions.",arrears:"Arrears are rent that is overdue, the unpaid balance carried over from earlier months.",'eviction notice':"An eviction notice is the formal written notice that ends a tenancy. The process and notice period must follow your tenancy agreement and Kenyan law, so check with a lawyer for a specific case.",'notice period':"The notice period is how long before leaving or ending a tenancy either side must warn the other, set in the tenancy agreement. One month is common.",'tenancy agreement':"A tenancy agreement is the written contract between landlord and tenant: rent, due date, deposit, notice period and rules. Having one signed prevents most disputes.",lease:"A lease is the agreement that fixes the rent, term and rules of a tenancy.",commission:"Commission is the agent's share of the rent collected, a percentage agreed with each landlord. You can set it per landlord.",'late fee':"A late fee is an extra charge when rent is paid after the grace days. You can turn it on and set it in Settings."};
      if(D[k]) return {text:D[k]};
    }
    if(has(/\b(what can you do for me|are you able to|can you really)\b/)) return {text:"I can answer questions about your rent, tenants, earnings and risk, take you anywhere in the app, add landlords and expenses, send reminders and invoices, read tenant lists from files, and do quick maths. And yes, I'm happy to just chat."};
    if(has(/\b(good (morning|afternoon|evening)|goodmorning|gm)\b/)&&w<=4){
      var tod=h<12?'Good morning':h<17?'Good afternoon':'Good evening';
      return say('gm',[tod+", {n}. Ready when you are. Say 'brief me' for the day's picture.",tod+", {n}. I hope it's off to a good start."]);
    }
    return null;
  };
})();
