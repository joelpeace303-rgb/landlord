/* Smarter tenant-list import for the assistant: finds the header row, cleans the data, shows a preview you confirm, and can be undone */
(function(){
  var $=function(s){ return document.querySelector(s); };
  var esc=function(x){ return String(x==null?'':x).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); };
  var nm=function(x){ return String(x||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim(); };
  var money=function(n){ return 'KSh '+Number(n||0).toLocaleString(); };
  var stat=function(p,r){ return p>=r?'paid':p>0?'partial':'overdue'; };
  var canEdit=function(){ return typeof session!=='undefined'&&!!session&&(session.role==='agent'||session.role==='landlord'); };
  function bot(){ return $('#ai-msgs'); }
  function say(text,cls,acts){
    var box=bot(); if(!box) return null; var m=document.createElement('div'); m.className='ai-m '+cls; m.textContent=text;
    if(acts&&acts.length){ var a=document.createElement('div'); a.className='ai-acts'; acts.forEach(function(x){ var b=document.createElement('button'); b.className='ai-act'; b.textContent=x.label; b.onclick=function(){ a.remove(); x.fn(); }; a.appendChild(b); }); m.appendChild(a); }
    box.appendChild(m); box.scrollTop=box.scrollHeight; return m;
  }
  function refresh(){ try{ rfSaveData(); }catch(e){} var n=document.querySelector('#navItems .nav-item.active'); if(n) n.click(); }
  function findLl(txt){ var q=' '+nm(txt)+' '; if(q.trim()==='') return null; var ex=DATA.landlords.find(function(l){ return nm(l.name)===nm(txt); }); if(ex) return ex; var best=null,bs=0; DATA.landlords.forEach(function(l){ var x=nm(l.name).split(' ').filter(function(w){ return w.length>2&&q.indexOf(' '+w+' ')>=0; }).length; if(x>bs){ bs=x; best=l; } }); return best; }

  /* ---- reading files ---- */
  function splitLine(line,d){ var out=[],cur='',q=false; for(var i=0;i<line.length;i++){ var ch=line[i]; if(ch==='"') q=!q; else if(ch===d&&!q){ out.push(cur); cur=''; } else cur+=ch; } out.push(cur); return out.map(function(x){ return x.trim(); }); }
  function textTable(txt){
    var lines=txt.replace(/^﻿/,'').split(/\r?\n/).filter(function(x){ return x.trim(); }); if(!lines.length) return [];
    var f=lines.slice(0,5).join('\n'), d=',';
    var c={'\t':(f.match(/\t/g)||[]).length,';':(f.match(/;/g)||[]).length,',':(f.match(/,/g)||[]).length,'|':(f.match(/\|/g)||[]).length};
    d=Object.keys(c).sort(function(a,b){ return c[b]-c[a]; })[0]; if(!c[d]) d=null;
    return lines.map(function(l){ return d?splitLine(l,d):l.trim().split(/\s{2,}/); });
  }
  function loadXlsx(){ return new Promise(function(res,rej){ if(window.XLSX) return res(); var s=document.createElement('script'); s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload=res; s.onerror=function(){ rej(new Error('xlsx')); }; document.head.appendChild(s); }); }
  async function readTables(f){
    if(/\.(xlsx|xls|xlsm|ods)$/i.test(f.name)){
      await loadXlsx(); var wb=XLSX.read(await f.arrayBuffer(),{type:'array'});
      return wb.SheetNames.map(function(n){ return {sheet:n,rows:XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,defval:''}).map(function(r){ return r.map(function(x){ return String(x).trim(); }); }).filter(function(r){ return r.some(function(x){ return x; }); })}; }).filter(function(t){ return t.rows.length; });
    }
    if(/\.docx$/i.test(f.name)){
      if(!window.mammoth) await new Promise(function(res,rej){ var sc=document.createElement('script'); sc.src='https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js'; sc.onload=res; sc.onerror=function(){ rej(new Error('load')); }; document.head.appendChild(sc); });
      var out=await mammoth.convertToHtml({arrayBuffer:await f.arrayBuffer()}), doc=new DOMParser().parseFromString(out.value,'text/html'), tabs=[];
      doc.querySelectorAll('table').forEach(function(tb,i){ var rows=[].map.call(tb.querySelectorAll('tr'),function(tr){ return [].map.call(tr.children,function(c){ return c.textContent.replace(/\s+/g,' ').trim(); }); }).filter(function(r){ return r.some(function(x){ return x; }); }); if(rows.length) tabs.push({sheet:'',rows:rows}); });
      var good=tabs.filter(function(t){ return buildRows([t]).rows.length; });
      if(good.length) return good;
      var lines=[].map.call(doc.body.querySelectorAll('p,li'),function(e){ return e.textContent.trim(); }).filter(Boolean).join('\n');
      return [{sheet:'',rows:textTable(lines),loose:lines}];
    }
    if(/\.doc$/i.test(f.name)) throw new Error('olddoc');
    if(/\.(csv|tsv|txt)$/i.test(f.name)||/text/.test(f.type)) return [{sheet:'',rows:textTable(await f.text())}];
    throw new Error('type');
  }

  /* ---- finding columns ---- */
  var HDR={
    first:/^(first|given)\s*name$/i, last:/^(last|sur|family)\s*name$/i,
    name:/^(full\s*)?(tenant|name|occupant|resident|customer)(\s*name)?s?$|tenant|full\s*name/i,
    unit:/^(unit|house|hse|room|apt|apartment|flat|door|plot\s*no|house\s*(no|number)|unit\s*(no|number))\b|\b(house|unit|room|flat|apartment)\b/i,
    rent:/rent|monthly|amount\s*due|\bfee\b|charge|\bksh\b|\bkes\b/i,
    phone:/phone|mobile|\btel\b|cell|contact|msisdn|whatsapp/i,
    plot:/plot|building|property|estate|block|apartments?$/i,
    landlord:/landlord|owner/i,
    paid:/\bpaid\b|received|payment|amount\s*paid/i,
    acct:/acc(oun)?t/i
  };
  var ORDER=['first','last','name','phone','rent','paid','landlord','plot','acct','unit'];
  function mapHeader(row){
    var idx={}, used={};
    ORDER.forEach(function(k){ for(var i=0;i<row.length;i++){ if(used[i]) continue; if(row[i]&&HDR[k].test(row[i].trim())){ idx[k]=i; used[i]=1; break; } } });
    return idx;
  }
  function guessCols(rows){
    var sample=rows.slice(0,15), n=Math.max.apply(null,sample.map(function(r){ return r.length; })), idx={}, used={};
    var score=function(i,fn){ return sample.filter(function(r){ return fn(String(r[i]||'')); }).length; };
    var best=function(fn){ var bi=-1,bs=0; for(var i=0;i<n;i++){ if(used[i]) continue; var s=score(i,fn); if(s>bs){ bs=s; bi=i; } } return bs>=Math.max(2,sample.length/2)?bi:-1; };
    var p=best(function(v){ return /^(\+?254|0)[17]\d{8}$/.test(v.replace(/[\s-]/g,'')); }); if(p>=0){ idx.phone=p; used[p]=1; }
    var r=best(function(v){ var x=v.replace(/[^\d]/g,''); return /^\s*(ksh|kes)?[\s\d,./=-]+$/i.test(v)&&+x>=1000&&+x<=500000; }); if(r>=0){ idx.rent=r; used[r]=1; }
    var u=best(function(v){ return /^[A-Za-z]?\d{1,3}[A-Za-z]?$|^[A-Za-z]{1,2}-?\d{1,3}$/.test(v.trim()); }); if(u>=0){ idx.unit=u; used[u]=1; }
    var nme=best(function(v){ return /^[A-Za-z][A-Za-z.' -]{2,}$/.test(v.trim()); }); if(nme>=0){ idx.name=nme; used[nme]=1; }
    return idx;
  }
  function locate(rows){
    for(var i=0;i<Math.min(rows.length,12);i++){
      var idx=mapHeader(rows[i]);
      if((idx.name!=null||idx.first!=null)&&Object.keys(idx).length>=2) return {idx:idx,start:i+1,header:true};
      if(rows[i].filter(function(x){ return x; }).length===1&&/^(full\s*)?(tenant|name|occupant|resident)(\s*name)?s?$/i.test(rows[i].filter(function(x){ return x; })[0])) return {idx:idx,start:i+1,header:true};
    }
    var g=guessCols(rows); if(g.name!=null) return {idx:g,start:0,header:false};
    return null;
  }

  /* ---- cleaning ---- */
  function cleanPhone(v){ var d=String(v||'').replace(/[^\d+]/g,''); if(!d) return {v:'',ok:true}; d=d.replace(/^\+/,'');
    if(/^254[17]\d{8}$/.test(d)) d='0'+d.slice(3); else if(/^[17]\d{8}$/.test(d)) d='0'+d;
    return {v:d,ok:/^0[17]\d{8}$/.test(d)}; }
  function cleanNum(v){ var s=String(v||'').replace(/\/=|\.00$/g,'').replace(/[^\d.]/g,''); return s?Number(s):0; }
  function cleanName(v){ var s=String(v||'').replace(/\s+/g,' ').trim(); if(s===s.toUpperCase()||s===s.toLowerCase()) s=s.toLowerCase().replace(/(^|[\s'-])([a-z])/g,function(m,a,b){ return a+b.toUpperCase(); }); return s; }
  function cleanUnit(v){ return String(v||'').trim().replace(/^(house|hse|unit|room|flat|apt|no)\.?\s*/i,'').toUpperCase(); }

  function buildRows(tables){
    var rows=[], notes=[];
    tables.forEach(function(t){
      var loc=locate(t.rows); if(!loc){ notes.push('Skipped sheet "'+(t.sheet||'file')+'": no name column found.'); return; }
      var ix=loc.idx;
      t.rows.slice(loc.start).forEach(function(r){
        var name=ix.first!=null?((r[ix.first]||'')+' '+(ix.last!=null?(r[ix.last]||''):'')).trim():String(r[ix.name]||'').trim();
        if(!name||/^(total|sub-?total|grand total|name)$/i.test(name)) return;
        if(/^[\d\s,.]+$/.test(name)) return;
        var ph=cleanPhone(ix.phone!=null?r[ix.phone]:'');
        rows.push({name:cleanName(name),unit:cleanUnit(ix.unit!=null?r[ix.unit]:''),rent:cleanNum(ix.rent!=null?r[ix.rent]:''),paid:ix.paid!=null?cleanNum(r[ix.paid]):0,
          phone:ph.v,phoneBad:!ph.ok,plot:ix.plot!=null?String(r[ix.plot]||'').trim():'',lname:ix.landlord!=null?String(r[ix.landlord]||'').trim():'',sheet:t.sheet||'',acct:ix.acct!=null?String(r[ix.acct]||'').trim():''});
      });
    });
    return {rows:rows,notes:notes};
  }

  /* ---- applying ---- */
  function findExisting(l,r){ return l.tenants.find(function(t){ return nm(t.name)===nm(r.name)||(r.unit&&String(t.unit||'').toLowerCase()===r.unit.toLowerCase()&&nm(t.name).split(' ')[0]===nm(r.name).split(' ')[0]); }); }
  function mkTenant(l,o){
    var plotObj=(l.plots||[]).find(function(p){ return o.plot&&nm(p.name)===nm(o.plot); })||(l.plots||[])[0]||{};
    var sur=nm(l.name).split(' ').pop().slice(0,3).toUpperCase(), acct=o.acct||(window.rfUnitAcct&&rfUnitAcct(l,o.unit))||((o.unit||String(l.tenants.length+1))+'-'+sur), n=2, base=acct;
    var _k=function(a){ return String(a).toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/O/g,'0').replace(/I/g,'1'); }; acct=String(acct).trim().toUpperCase().replace(/\s+/g,''); base=acct; while(rfAcctUsed(acct,l,o.unit)) acct=base+'-'+(n++);
    return {name:o.name,unit:o.unit,plot:plotObj.id,acct:acct,rent:o.rent,paid:o.paid,status:stat(o.paid,o.rent),due:5,phone:o.phone||'',history:[]};
  }
  var lastImport=null;
  function apply(items){
    var added=[],upd=[];
    items.forEach(function(it){
      var l=it.l,r=it.r, ex=findExisting(l,r);
      if(ex){
        var snap={t:ex,rent:ex.rent,phone:ex.phone,paid:ex.paid,status:ex.status};
        if(r.rent) ex.rent=r.rent; if(r.phone) ex.phone=r.phone; if(r.paid) ex.paid=r.paid; ex.status=stat(Number(ex.paid)||0,Number(ex.rent)||0); upd.push(snap);
      } else { var t=mkTenant(l,r); l.tenants.push(t); added.push({l:l,t:t}); }
    });
    lastImport={added:added,upd:upd}; refresh(); return lastImport;
  }
  function undo(){
    if(!lastImport) return; lastImport.added.forEach(function(a){ var i=a.l.tenants.indexOf(a.t); if(i>=0) a.l.tenants.splice(i,1); });
    lastImport.upd.forEach(function(s){ s.t.rent=s.rent; s.t.phone=s.phone; s.t.paid=s.paid; s.t.status=s.status; });
    lastImport=null; refresh(); say('Undone. The imported tenants were removed and updated ones restored.','bot');
  }

  /* ---- preview card ---- */
  function preview(fileName,parsed){
    var rows=parsed.rows, seen={}, dupes=0;
    rows=rows.filter(function(r){ var k=nm(r.name)+'|'+r.unit.toLowerCase(); if(seen[k]){ dupes++; return false; } seen[k]=1; return true; });
    var msg=document.createElement('div'); msg.className='ai-m bot';
    var wrap=document.createElement('div'); wrap.className='ai-imp'; msg.appendChild(wrap);
    var hasCol=rows.some(function(r){ return r.lname; });
    var defaultL=DATA.landlords.length===1?DATA.landlords[0]:null;
    rows.forEach(function(r){ r.l=(r.lname&&findLl(r.lname))||(r.sheet&&findLl(r.sheet))||null; });
    var sheetL=null;
    wrap.innerHTML='<b class="t">Ready to import from '+esc(fileName)+'</b><div class="sum" id="impSum"></div>';
    var sel=null;
    function needsPick(){ return rows.some(function(r){ return !r.l; }); }
    if(needsPick()){
      sel=document.createElement('select'); sel.innerHTML='<option value="">'+(hasCol?'Landlord for the other rows…':'Choose the landlord for these tenants…')+'</option>'+DATA.landlords.map(function(l,i){ return '<option value="'+i+'">'+esc(l.name)+'</option>'; }).join('');
      if(defaultL) sel.value='0'; wrap.appendChild(sel);
    }
    var sc=document.createElement('div'); sc.className='ai-imp-scroll'; wrap.appendChild(sc);
    var wn=document.createElement('div'); wn.className='warn'; wrap.appendChild(wn);
    var acts=document.createElement('div'); acts.className='ai-acts'; wrap.appendChild(acts);
    var go=document.createElement('button'); go.className='ai-act'; var cx=document.createElement('button'); cx.className='ai-act'; cx.textContent='Cancel'; acts.appendChild(go); acts.appendChild(cx);
    function resolved(r){ return r.l||(sel&&sel.value!==''?DATA.landlords[+sel.value]:null); }
    function render(){
      var nNew=0,nUpd=0,nWait=0,noRent=0,badPh=0, body='';
      rows.slice(0,200).forEach(function(r){
        var l=resolved(r), ex=l&&findExisting(l,r), tag;
        if(!l){ tag='<span class="tag s">pick landlord</span>'; } else if(ex){ tag='<span class="tag u">update</span>'; } else tag='<span class="tag n">new</span>';
        body+='<tr><td>'+esc(r.name)+' '+tag+(r.phone?'<small>'+esc(r.phone)+(r.phoneBad?' · check number':'')+'</small>':'')+'</td><td>'+esc(r.unit||'-')+'</td><td style="white-space:nowrap">'+(r.rent?money(r.rent):'<span class="tag s">no rent</span>')+'</td></tr>';
      });
      rows.forEach(function(r){ var l=resolved(r); if(!l) nWait++; else if(findExisting(l,r)) nUpd++; else nNew++; if(!r.rent) noRent++; if(r.phoneBad) badPh++; });
      sc.innerHTML='<table><thead><tr><th>Tenant</th><th>Unit</th><th>Rent</th></tr></thead><tbody>'+body+'</tbody></table>';
      $('#impSum')&&0;
      wrap.querySelector('.sum').textContent=rows.length+' tenants found: '+nNew+' new, '+nUpd+' to update'+(nWait?', '+nWait+' waiting for a landlord':'')+'.'+(rows.length>200?' Showing the first 200.':'');
      var w=[]; if(noRent) w.push(noRent+' have no rent and will show KSh 0.'); if(badPh) w.push(badPh+' phone numbers look wrong; check them after import.'); if(dupes) w.push(dupes+' duplicate rows in the file were ignored.'); parsed.notes.forEach(function(n){ w.push(n); });
      wn.textContent=w.join(' ');
      go.textContent='Import '+(nNew+nUpd)+' tenants'; go.disabled=!!nWait||!(nNew+nUpd); go.style.opacity=go.disabled?'.5':'';
      var box=bot(); if(box) box.scrollTop=box.scrollHeight;
    }
    if(sel) sel.onchange=render;
    cx.onclick=function(){ msg.remove(); say('Okay, nothing imported.','bot'); };
    go.onclick=function(){
      if(go.disabled) return; go.disabled=true;
      var items=rows.map(function(r){ return {l:resolved(r),r:r}; }).filter(function(i){ return i.l; });
      var res=apply(items); msg.remove();
      say('Done. '+res.added.length+' tenants added, '+res.upd.length+' updated. They are saved to your account.','bot',[{label:'Undo import',fn:undo}]);
    };
    bot().appendChild(msg); render();
  }

  /* ---- entry point ---- */
  var TEMPLATE='Name,Unit,Rent,Phone,Landlord,Plot\nJane Wanjiku,B3,9500,0712345678,'+((typeof DATA!=='undefined'&&DATA.landlords[0])?DATA.landlords[0].name:'Landlord name')+',Plot name\n';
  function downloadTemplate(){ var a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([TEMPLATE],{type:'text/csv'})); a.download='rentflow-tenant-template.csv'; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); },500); }
  /* ---- photos and PDFs: read by AI through a Supabase Edge Function ---- */
  function fileToB64(f){ return new Promise(function(res,rej){ var r=new FileReader(); r.onload=function(){ res(String(r.result).split(',')[1]); }; r.onerror=rej; r.readAsDataURL(f); }); }
  function shrinkImage(f){
    return new Promise(function(res,rej){
      var img=new Image(), url=URL.createObjectURL(f);
      img.onload=function(){ var m=1800, k=Math.min(1,m/Math.max(img.width,img.height)), c=document.createElement('canvas'); c.width=Math.round(img.width*k); c.height=Math.round(img.height*k);
        var x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(img,0,0,c.width,c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg',0.85).split(',')[1]); };
      img.onerror=function(){ URL.revokeObjectURL(url); rej(new Error('img')); }; img.src=url;
    });
  }
  /* free, in-browser reading: Tesseract (photos) and pdf.js (PDFs). Nothing is sent to any paid service. */
  function loadScript(src){ return new Promise(function(res,rej){ var s=document.createElement('script'); s.src=src; s.onload=res; s.onerror=function(){ rej(new Error('load')); }; document.head.appendChild(s); }); }
  async function ocrCanvasOrUrl(src,onProg){
    if(!window.Tesseract) await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js');
    var r=await Tesseract.recognize(src,'eng',{logger:function(m){ if(m.status==='recognizing text'&&onProg) onProg(Math.round(m.progress*100)); }});
    return r.data.text||'';
  }
  async function pdfText(f,onProg){
    if(!window.pdfjsLib){ await loadScript('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js'); pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js'; }
    var pdf=await pdfjsLib.getDocument({data:new Uint8Array(await f.arrayBuffer())}).promise, out=[], pages=Math.min(pdf.numPages,10);
    for(var n=1;n<=pages;n++){
      var page=await pdf.getPage(n), tc=await page.getTextContent(), rows={};
      tc.items.forEach(function(it){ if(!it.str||!it.str.trim()) return; var y=Math.round(it.transform[5]/4); (rows[y]=rows[y]||[]).push({x:it.transform[4],t:it.str.trim()}); });
      var lines=Object.keys(rows).map(Number).sort(function(a,b){ return b-a; }).map(function(y){ return rows[y].sort(function(a,b){ return a.x-b.x; }).map(function(c){ return c.t; }).join('  '); });
      if(lines.join('').length<20){                         /* scanned page: no text layer, so read the picture */
        var vp=page.getViewport({scale:2}), cv=document.createElement('canvas'); cv.width=vp.width; cv.height=vp.height;
        await page.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;
        out.push(await ocrCanvasOrUrl(cv,function(pc){ onProg&&onProg(Math.round(((n-1)*100+pc)/pages)); }));
      } else out.push(lines.join('\n'));
      onProg&&onProg(Math.round(n/pages*100));
    }
    return out.join('\n');
  }
  var SKIP=/^(s\/?no\.?|no\.?|name|tenant|tenants|unit|house|rent|phone|mobile|total|totals|sub-?total|landlord|plot|date|page|balance|amount|paid)\b/i;
  /* turn loose lines of text into tenants: pick out the phone, the rent, the unit, and treat the rest as the name */
  function parseLoose(text){
    var rows=[];
    text.split(/\r?\n/).forEach(function(line){
      var t=line.replace(/[|_]+/g,' ').replace(/\s+/g,' ').trim(); if(t.length<4) return;
      t=t.replace(/^\d{1,3}[.)]\s+/,'').replace(/^\d{1,3}\s+(?=[A-Za-z])/,'');
      if(SKIP.test(t)) return;
      var ph='', m=t.match(/(?:\+?254|0)[\s-]?[17](?:[\s-]?\d){8}/); if(m){ ph=m[0]; t=t.replace(m[0],' '); }
      var nums=[], unit='';
      var toks=t.split(' ').filter(function(x){ return x; }), keep=[];
      toks.forEach(function(tok){
        var clean=tok.replace(/[,]/g,'').replace(/\/=$/,'');
        if(/^(ksh|kes|kshs)\.?$/i.test(tok)) return;
        if(/^\d{4,6}(\.\d+)?$/.test(clean)||/^\d{1,3}(,\d{3})+$/.test(tok)){ nums.push(Number(clean)); return; }
        if(!unit&&/^[A-Za-z]{0,2}-?\d{1,3}[A-Za-z]?$/.test(tok)&&/\d/.test(tok)){ unit=tok; return; }
        if(/^[A-Za-z][A-Za-z.'-]*$/.test(tok)) keep.push(tok);
      });
      var name=keep.join(' ').trim(); if(name.replace(/[^A-Za-z]/g,'').length<3||keep.length>5) return;
      var cp=cleanPhone(ph);
      rows.push({name:cleanName(name),unit:cleanUnit(unit),rent:nums[0]||0,paid:nums[1]||0,phone:cp.v,phoneBad:!cp.ok,plot:'',lname:'',sheet:'',acct:''});
    });
    return rows;
  }
  window.rfParseOcrText=function(text){
    var t=buildRows([{sheet:'',rows:textTable(text)}]); if(t.rows.length>=2&&t.rows.some(function(r){ return r.rent||r.unit; })) return t.rows;
    return parseLoose(text);
  };
  /* PDF -> {text, images}: pages with a text layer give text, scanned pages give a picture */
  async function pdfExtract(f){
    if(!window.pdfjsLib){ await loadScript('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js'); pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js'; }
    var pdf=await pdfjsLib.getDocument({data:new Uint8Array(await f.arrayBuffer())}).promise, text=[], images=[], pages=Math.min(pdf.numPages,10);
    for(var n=1;n<=pages;n++){
      var page=await pdf.getPage(n), tc=await page.getTextContent(), rows={};
      tc.items.forEach(function(it){ if(!it.str||!it.str.trim()) return; var y=Math.round(it.transform[5]/4); (rows[y]=rows[y]||[]).push({x:it.transform[4],t:it.str.trim()}); });
      var lines=Object.keys(rows).map(Number).sort(function(a,b){ return b-a; }).map(function(y){ return rows[y].sort(function(a,b){ return a.x-b.x; }).map(function(c){ return c.t; }).join('  '); });
      if(lines.join('').length<20){
        if(images.length<5){ var vp=page.getViewport({scale:1.6}), cv=document.createElement('canvas'); cv.width=vp.width; cv.height=vp.height;
          var cx=cv.getContext('2d'); cx.fillStyle='#fff'; cx.fillRect(0,0,cv.width,cv.height); await page.render({canvasContext:cx,viewport:vp}).promise; images.push(cv.toDataURL('image/jpeg',0.8).split(',')[1]); }
      } else text.push(lines.join('\n'));
    }
    return {text:text.join('\n'),images:images};
  }
  function aiRows(list){
    return (list||[]).map(function(t){ var ph=cleanPhone(t.phone); return {name:cleanName(t.name),unit:cleanUnit(t.unit),rent:cleanNum(t.rent),paid:cleanNum(t.paid),phone:ph.v,phoneBad:!ph.ok,plot:String(t.plot||'').trim(),lname:String(t.landlord||'').trim(),sheet:'',acct:''}; })
      .filter(function(r){ return r.name&&!/^(total|name)$/i.test(r.name); });
  }
  async function askAI(payload){
    if(!window.rfApi) throw new Error('offline');
    var r=await window.rfApi('extract-tenants',{body:payload});
    if(r.error) throw new Error(typeof r.error==='string'?r.error:(r.error.message||'fail'));
    return aiRows(r.data&&r.data.tenants);
  }
  async function importAI(f){
    var isPdf=/\.pdf$/i.test(f.name)||f.type==='application/pdf', what=isPdf?'PDF':'photo';
    var thinking=say('Reading your '+what+' with AI…','bot'), note='', rows=[], src=null;
    var prog=function(pc){ if(thinking&&thinking.isConnected) thinking.textContent='Reading your '+what+'… '+pc+'%'; };
    try{
      /* 1. get the content ready */
      if(isPdf){ if(f.size>15*1024*1024) throw new Error('big'); src=await pdfExtract(f); }
      else src={text:'',images:[await shrinkImage(f)]};
      /* 2. try the AI */
      try{
        rows=await askAI(src.text.length>=40?{text:src.text}:{images:src.images});
        note='Read by AI. Check names, units and amounts before importing.';
      }catch(e){
        var em=String(e&&e.message||'');
        if(/Only the agent|Not signed in/i.test(em)) throw e;
        note=/limit|429/i.test(em)?'The AI free limit is reached, so I used the free reader. Check everything carefully.'
            :/not found|404|FunctionsFetch|Failed to send|relay|GROQ_API_KEY/i.test(em)?'AI reading is not set up yet, so I used the free reader. Check everything carefully.'
            :'The AI could not read it, so I used the free reader. Check everything carefully.';
        /* 3. fall back to the free in-browser reader */
        var text=src.text;
        if(text.length<40){ var parts=[]; for(var k=0;k<src.images.length;k++){ prog(Math.round(k/src.images.length*100)); parts.push(await ocrCanvasOrUrl('data:image/jpeg;base64,'+src.images[k],function(pc){ prog(Math.round((k*100+pc)/src.images.length)); })); } text=parts.join('\n'); }
        rows=window.rfParseOcrText(text).filter(function(r){ return r.name&&!/^(total|name)$/i.test(r.name); });
      }
      if(thinking) thinking.remove();
      if(!rows.length){ say('I could not find tenants in that '+what+'. Try a clearer, straight-on photo with good light, or use Excel or CSV.','bot',[{label:'Download template',fn:downloadTemplate}]); return; }
      preview(f.name,{rows:rows,notes:[note]});
    }catch(e){
      if(thinking) thinking.remove();
      var m=String(e&&e.message||'');
      say(m==='big'?'That PDF is too large. Use one under 15 MB.':/Only the agent/i.test(m)?'Only the agent account can import tenants.':/Not signed in/i.test(m)?'Please sign in again, then try the upload.':/load|network|fetch/i.test(m)?'I could not load the reader. Check your internet connection and try again.':'I could not read that file. Try a clearer photo, or use Excel or CSV.','bot',[{label:'Download template',fn:downloadTemplate}]);
    }
  }
  async function importFile(f,kind){
    if(!f) return;
    if(kind!=='tenants'){
      say('Uploaded: '+f.name,'me');
      var rl=(typeof session!=='undefined'&&session&&session.role)||'';
      if(window.rfImportExpenseDoc&&(rl==='finance'||(rl==='agent'&&/expen|receipt|invoice/i.test(f.name)))) return window.rfImportExpenseDoc(f);
      if(window.rfImportExpenseDoc&&rl==='agent'){ say('What is in this file?','bot',[{label:'Expenses',fn:function(){ window.rfImportExpenseDoc(f); }},{label:'Tenant list',fn:function(){ importFile(f,'tenants'); }}]); return; }
    }
    if(canEdit()&&(/^image\//.test(f.type)||/\.(jpe?g|png|webp|gif|heic|pdf)$/i.test(f.name)||f.type==='application/pdf')) return importAI(f);
    if(!canEdit()){ say('Only the agent account can import tenants. You are signed in as: '+((typeof session!=='undefined'&&session&&session.role)||'nobody')+'.','bot'); return; }
    var thinking=say('Reading your file…','bot'), tables;
    try{ tables=await readTables(f); }
    catch(e){
      if(thinking) thinking.remove();
      say(e&&e.message==='olddoc'?'That is an old Word file (.doc). Open it in Word, choose Save As, pick Word Document (.docx), then upload it again.':e&&e.message==='type'?'I can read Excel (.xlsx, .xls), CSV, Word (.docx), text files, PDFs and photos (JPG, PNG). That file type is not one of them.':'I could not read that file. Check it opens normally, then try again.','bot',[{label:'Download template',fn:downloadTemplate}]); return;
    }
    if(thinking) thinking.remove();
    var parsed=buildRows(tables);
    if(!parsed.rows.length&&tables[0]&&tables[0].loose){ parsed.rows=parseLoose(tables[0].loose); }
    if(!parsed.rows.length){ say('I could not find tenants in that file. It needs a column with the tenant names. Headings like Name, Unit, Rent and Phone help.','bot',[{label:'Download template',fn:downloadTemplate}]); return; }
    preview(f.name,parsed);
  }
  document.addEventListener('change',function(e){
    var t=e.target; if(!t||t.type!=='file'||!t.closest||!t.closest('#ai-bar')) return;
    e.stopImmediatePropagation(); var f=t.files&&t.files[0]; try{ t.value=''; }catch(x){} importFile(f);
  },true);
  /* drag a file onto the chat */
  document.addEventListener('dragover',function(e){ var m=e.target&&e.target.closest&&e.target.closest('#ai-msgs'); if(m){ e.preventDefault(); m.classList.add('ai-drop'); } });
  document.addEventListener('dragleave',function(e){ var m=$('#ai-msgs'); if(m) m.classList.remove('ai-drop'); });
  document.addEventListener('drop',function(e){ var m=e.target&&e.target.closest&&e.target.closest('#ai-msgs'); if(!m) return; e.preventDefault(); m.classList.remove('ai-drop'); var f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0]; if(f) importFile(f); });
  /* typing "template" or "import tenants" */
  function askKey(e){
    var inp=e.target; if(!inp||inp.id!=='ai-in'||e.key!=='Enter') return; var v=(inp.value||'').trim();
    if(/^(import|upload)\s+(a\s+)?(tenants?|tenant list|file)\b|^(tenant\s+)?template$|^how (do i|to) (import|upload)/i.test(v)){
      e.stopImmediatePropagation(); e.preventDefault(); inp.value=''; say(v,'me');
      say('Tap the paperclip and choose an Excel, CSV, Word, PDF or photo of your list, or drag it into this chat. I find the columns, clean the phone numbers and rent, and show you a preview before anything is added. You can undo afterwards.','bot',[{label:'Download template',fn:downloadTemplate}]);
    }
  }
  document.addEventListener('keydown',askKey,true);
  setInterval(function(){ var b=$('#ai-attach'); if(b&&!b.dataset.v2){ b.dataset.v2='1'; b.title='Upload a tenant list (Excel, CSV, photo or PDF)'; } var fi=$('#ai-bar input[type=file]'); if(fi&&!fi.dataset.v2){ fi.dataset.v2='1'; fi.accept='.xlsx,.xls,.csv,.tsv,.txt,.docx,.pdf,image/*'; } },1500);
  window.rfImportFile=importFile;
})();
