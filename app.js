'use strict';
const KEY='wilma-futter-v1';
const BLOCKED=/zwiebel|knoblauch|lauch|porree|schnittlauch|weintraube|rosine|korinthe|sultanine|avocado/i;
// kind: meat | fat (festes Fett) | oil | carb | veg | milk | supp
const BASE={
 huhn:{name:'Huhn, 5 % Fett (Packung)',kind:'meat',p:21,f:5,kh:0},
 schmalz:{name:'Gänseschmalz',kind:'fat',p:0,f:100,kh:0,src:'BLS 4.0 Q820000'},
 hanf:{name:'Hanföl (ml)',kind:'oil',p:0,f:92,kh:0},
 lachs:{name:'Lachsöl (ml)',kind:'oil',p:0,f:92,kh:0},
 optimix:{name:'Optimix Cani Cooking',kind:'supp',p:0,f:0,kh:0,kcal:0},
 reis:{name:'Reis, roh',kind:'carb',p:null,f:null,kh:null},
 karotte:{name:'Karotte',kind:'veg',p:null,f:null,kh:null},
 apfel:{name:'Apfel',kind:'veg',p:null,f:null,kh:null},
 quark:{name:'Hüttenkäse',kind:'milk',p:null,f:null,kh:null}
};
const DEFAULT={now:21.8,target:20,milk:false,days:14,batch:4,pot:'',
 own:{},saved:[],name:'',rations:{
 false:{huhn:350,reis:30,karotte:100,apfel:50,schmalz:7,hanf:6,lachs:2,optimix:6.5},
 true:{huhn:220,reis:27,quark:85,karotte:85,apfel:45,schmalz:7,hanf:4,lachs:1.5,optimix:6.5}}};
let S=load(), BLS=[], tab='ration', query='';

function load(){try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.rations)return Object.assign(structuredClone(DEFAULT),d)}catch(e){}return structuredClone(DEFAULT)}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){alert('Speichern nicht möglich.')}}
const food=id=>S.own[id]||BASE[id];
const ration=()=>S.rations[S.milk];
const num=v=>{const n=parseFloat(String(v).replace(',','.'));return isFinite(n)&&n>=0?n:0};
const fmt=(n,d=0)=>n.toLocaleString('de-DE',{maximumFractionDigits:d});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function calc(){
 const t={p:0,f:0,kh:0,kcal:0,mg:0,mf:0,missing:[]};
 for(const [id,g] of Object.entries(ration())){
  const x=food(id); if(!x||!g)continue;
  if(x.p==null||x.f==null||x.kh==null){t.missing.push(x.name);continue}
  t.p+=x.p*g/100;t.f+=x.f*g/100;t.kh+=x.kh*g/100;
  t.kcal+=(x.kcal!=null?x.kcal:4*x.p+9*x.f+4*x.kh)*g/100;
  if(x.kind==='meat'||x.kind==='fat'){t.mg+=+g;t.mf+=x.f*g/100}
 }
 const mbw=Math.pow(S.target||20,0.75);
 t.pMin=5*mbw;t.fMin=1.5*mbw;t.kcalT=103*mbw;
 t.pct=t.mg?100*t.mf/t.mg:0;
 // zusätzliches Schmalz bis 8 % Fett in Fleisch + festem Fett
 const lard=food('schmalz').f/100;
 t.add=t.mg&&t.pct<8?(0.08*t.mg-t.mf)/(lard-0.08):0;
 return t;
}
function plan(){
 if(S.target!=20)return {};
 return S.milk?{huhn:'194–242',reis:'gekocht 90–112',quark:'76–95',karotte:'Gemüse+Obst 114–142',optimix:'6–8',hanf:'Öle 5–6'}
  :{huhn:'285–360',reis:'roh 24–30',karotte:'Gemüse+Obst 140–180',optimix:'6,4',hanf:'ab 6',lachs:'ab 1'};
}
function status(label,value,cls,sub){return `<div class="row"><div><b>${label}</b><br><small>${sub}</small></div><b class="${cls}">${value}</b></div>`}
function results(){
 const t=calc();
 if(t.missing.length)return `<div class="card note"><p>Für diese Zutaten fehlen noch Nährwerte: <b>${esc(t.missing.join(', '))}</b>. Trag sie unter „Zutaten“ ein. Vorher zeigt die App keine Summen.</p></div>`;
 const e=t.kcal/t.kcalT;
 let h='<div class="card">'+
  status('Protein',fmt(t.p)+' g',t.p>=t.pMin?'ok':'bad','mindestens '+fmt(t.pMin)+' g')+
  status('Fett',fmt(t.f)+' g',t.f>=t.fMin?'ok':'bad','mindestens '+fmt(t.fMin)+' g')+
  status('Fett in Fleisch + Schmalz',fmt(t.pct,1)+' %',t.pct>=7.95&&t.pct<=12?'ok':'warn','Optimix: 8 bis 12 %')+
  status('Energie',fmt(t.kcal)+' kcal',e>1.05||e<0.85?'warn':'ok','Ziel '+fmt(t.kcalT)+' kcal')+
  status('Kohlenhydrate',fmt(t.kh)+' g','','nur Anzeige')+'</div>';
 if(t.add>=0.5)h+=`<div class="card note"><p><b>Vorschlag:</b> ${fmt(Math.ceil(t.add))} g mehr Gänseschmalz, dann sind es 8 %. Langsam steigern (alle paar Tage 1–2 g).</p></div>`;
 if(t.pct>12)h+='<div class="card stop"><p>Mehr als 12 % Fett. Bitte Schmalz oder fettes Fleisch reduzieren.</p></div>';
 return h;
}
const VIEWS={
ration(){
 const r=ration(),p=plan();
 return `<h1>Tagesration</h1><div class="sub">Wilma${S.name?' · '+esc(S.name):''}</div>
 <div class="two"><label class="sub">Gewicht jetzt (kg)<input inputmode="decimal" data-set="now" value="${fmt(S.now,1)}"></label>
 <label class="sub">Zielgewicht (kg)<input inputmode="decimal" data-set="target" value="${fmt(S.target,1)}"></label></div>
 <p><button data-act="milk" class="${S.milk?'on':''}" style="width:100%">Milchprodukte: ${S.milk?'an':'aus'}</button></p>
 <div class="card">${Object.keys(r).map(id=>`<div class="row"><span>${esc(food(id).name)}${p[id]?` <small>Plan ${p[id]}</small>`:''}</span>
 <input class="g" inputmode="decimal" aria-label="${esc(food(id).name)} in Gramm" data-g="${id}" value="${String(r[id]).replace('.',',')}">
 <button class="x" data-del="${id}" aria-label="Entfernen">✕</button></div>`).join('')}</div>
 <select data-add><option value="">+ Zutat hinzufügen</option>${[...Object.keys(BASE),...Object.keys(S.own).filter(i=>!BASE[i])].filter(i=>!(i in r)).map(i=>`<option value="${i}">${esc(food(i).name)}</option>`).join('')}</select>
 <div id="res">${results()}</div>
 <h2>Gespeicherte Rationen</h2>
 <div class="two"><button data-act="save" class="on">Ration speichern</button><button data-act="new">Neue Ration</button></div>
 <div class="card">${S.saved.length?S.saved.map((x,i)=>`<div class="row"><span>${esc(x.name)}<br><small>${x.milk?'mit':'ohne'} Milchprodukte</small></span><button data-load="${i}">Laden</button><button class="x" data-drop="${i}" aria-label="${esc(x.name)} löschen">✕</button></div>`).join(''):'<div class="row"><small>Noch nichts gespeichert.</small></div>'}</div>
 <small>Mindestwerte nach FEDIAF. Die App ersetzt keine tierärztliche Ernährungsberatung. Wilma alle zwei Wochen wiegen.</small>`;
},
analyse(){
 const t=calc(),head=`<h1>Analyse</h1><div class="sub">${S.name?esc(S.name):'Aktuelle Ration'} · pro Tag</div>`;
 if(t.missing.length)return head+results();
 const items=Object.entries(ration()).filter(([i,g])=>food(i)&&g>0).map(([i,g])=>{const x=food(i),k=g/100;return{name:x.name.replace(' (ml)',''),kind:x.kind,g:+g,p:x.p*k,f:x.f*k,kh:x.kh*k,fib:(x.fib||0)*k,kcal:(x.kcal!=null?x.kcal:4*x.p+9*x.f+4*x.kh)*k}});
 if(!items.length)return head+'<div class="card"><p>Die Ration ist leer.</p></div>';
 const sum=(k,f)=>items.filter(f||(()=>true)).reduce((a,x)=>a+x[k],0);
 const need=[['Energie',t.kcal,t.kcalT,'kcal'],['Protein',t.p,t.pMin,'g'],['Fett',t.f,t.fMin,'g']];
 const max=Math.max(125,...need.map(n=>100*n[1]/n[2]));
 const cls=(n,v)=>n==='Energie'?(v>105||v<85?'warn':'ok'):(v<99.5?'bad':'ok');
 const bars=`<div class="bars"><i class="line" style="bottom:${10000/max}%"></i>${need.map(([n,a,b])=>{const v=100*a/b;return `<div><span class="${cls(n,v)}" style="height:${100*v/max}%"><b>${fmt(v)} %</b></span></div>`}).join('')}</div><div class="labels">${need.map(n=>`<span>${n[0]}</span>`).join('')}</div>`;
 const diff=need.map(([n,a,b,u])=>{const d=a-b;let txt;
  if(n==='Energie')txt=d<0?`${fmt(-d)} kcal unter dem Ziel`:`${fmt(d)} kcal über dem Ziel`;
  else txt=d<0?`${fmt(-d,1)} ${u} zu wenig`:`Minimum erreicht, ${fmt(d,1)} ${u} darüber`;
  return `<div class="row"><span><b>${n}</b><br><small>${fmt(a)} von ${fmt(b)} ${u}</small></span><small class="${cls(n,100*a/b)}" style="text-align:right">${txt}</small></div>`}).join('');
 const groups=[['Fleisch',['meat']],['Kohlenhydrate',['carb']],['Gemüse & Obst',['veg']],['Milchprodukte',['milk']],['Fette & Öle',['fat','oil']],['Zusätze',['supp']]];
 const table=[['p','Protein','g',1],['f','Fett','g',1],['kh','Kohlenhydrate','g',1],['kcal','Energie','kcal',0]].map(([k,l,u,dg])=>{const all=sum(k);return `<h2>${l}: woher?</h2><div class="card">${items.filter(x=>x[k]>=0.05).sort((a,b)=>b[k]-a[k]).map(x=>`<div class="src"><div><span>${esc(x.name)}</span><b>${fmt(x[k],dg)} ${u}</b></div><i style="width:${all?100*x[k]/all:0}%"></i></div>`).join('')}</div>`}).join('');
 return head+`<h2>Bedarfsdeckung</h2><div class="card">${bars}${diff}</div>
 <small>Protein und Fett sind Mindestwerte: über 100 % ist in Ordnung. Beim Fett zählt zusätzlich der Anteil in Fleisch + Schmalz: ${fmt(t.pct,1)} % (Optimix: 8 bis 12 %).</small>
 <h2>Gewicht der Zutatengruppen</h2>${pie(groups.map(([l,k])=>[l,sum('g',x=>k.includes(x.kind))]))}
 <h2>Gewicht der Makronährstoffe</h2>${pie([['Protein',sum('p')],['Fett',sum('f')],['Kohlenhydrate',sum('kh')],['Ballaststoffe',sum('fib')]])}
 <h2>Energie der Makronährstoffe</h2>${pie([['Protein',4*sum('p')],['Fett',9*sum('f')],['Kohlenhydrate',4*sum('kh')]])}
 ${table}`;
},
zutaten(){
 const ids=[...new Set([...Object.keys(BASE),...Object.keys(S.own)])];
 return `<h1>Zutaten</h1><div class="sub">Werte je 100 g. Antippen zum Ändern.</div>
 <div class="card">${ids.map(i=>{const x=food(i);return `<div class="row" data-edit="${i}" role="button"><span>${esc(x.name)}<br><small>${x.p==null?'<b class="bad">Werte fehlen</b>':`Protein ${fmt(x.p,1)} · Fett ${fmt(x.f,1)} · KH ${fmt(x.kh,1)}`}</small></span><small>${S.own[i]?(x.src||'Eigene'):(x.src||'')}</small></div>`}).join('')}</div>
 <h2>Suche in der Datenbank (BLS)</h2><small>Treffer antippen, um ihn zur Ration hinzuzufügen.</small>${BLS.length?`<input id="q" placeholder="z. B. Zucchini" value="${esc(query)}"><div id="hits"></div>`:'<small>Die Datenbank ist noch nicht eingebaut.</small>'}
 <h2>Eigene Zutat</h2>
 <form id="own" class="card"><p><input name="name" placeholder="Name" required></p>
 <p><select name="kind"><option value="meat">Fleisch</option><option value="carb">Kohlenhydrate</option><option value="veg">Gemüse/Obst</option><option value="milk">Milchprodukt</option><option value="fat">festes Fett</option><option value="oil">Öl</option><option value="supp">Sonstiges</option></select></p>
 <div class="two"><input name="p" inputmode="decimal" placeholder="Protein g" required><input name="f" inputmode="decimal" placeholder="Fett g" required><input name="kh" inputmode="decimal" placeholder="Kohlenhydrate g" required><input name="kcal" inputmode="decimal" placeholder="kcal (optional)"></div>
 <p><input name="g" inputmode="decimal" placeholder="Gramm pro Tag (leer = nur speichern)"></p><input type="hidden" name="id"><p><button class="on" style="width:100%">Speichern</button></p></form>
 <div class="card stop"><p><b>Gesperrt:</b> Zwiebeln, Knoblauch, Lauch, Schnittlauch, Weintrauben, Rosinen, Avocado. Kartoffeln und Bohnen nie roh. Keine Leber zusammen mit Optimix.</p></div>
 <h2>Sicherung</h2><p><button data-act="export">Sicherung speichern</button></p>
 <label class="sub">Sicherung laden<input type="file" id="import" accept=".json,application/json"></label>
 <p><small>Datenquelle: Max Rubner-Institut (2025): Bundeslebensmittelschlüssel, Version 4.0, CC BY 4.0.</small></p><p><small>App-Version 5</small></p>`;
},
vorkochen(){
 const r=ration(),d=S.days,n=Math.ceil(d/S.batch);
 const line=id=>{const g=r[id]*d,x=food(id);let v=fmt(g)+(id==='hanf'||id==='lachs'?' ml':' g');if(id==='huhn')v+=` = ${Math.ceil(g/500)} Blöcke à 500 g`;return `<div class="row"><span>${esc(x.name.replace(' (ml)',''))}</span><b>${v}</b></div>`};
 const ids=Object.keys(r).filter(i=>r[i]>0),cooked=i=>!['oil','supp','milk'].includes(food(i).kind);
 return `<h1>Vorkochen</h1><div class="sub">Für wie viele Tage?</div>
 <p style="display:flex;gap:8px"><button data-act="minus">−</button><input inputmode="numeric" data-set="days" value="${d}" style="text-align:center"><button data-act="plus">+</button></p>
 <h2>Mitkochen</h2><div class="card">${ids.filter(cooked).map(line).join('')}</div>
 <h2>Erst beim Füttern dazu</h2><div class="card">${ids.filter(i=>!cooked(i)).map(line).join('')}</div>
 <div class="card"><div class="row"><span>Tagesrationen je Durchgang</span><input class="g" inputmode="numeric" data-set="batch" value="${S.batch}"></div>
 <div class="row"><span>Durchgänge</span><b>${n}</b></div>
 <div class="row"><span>Topfinhalt nach dem Kochen, alle Durchgänge (g)</span><input class="g" inputmode="numeric" data-set="pot" value="${esc(S.pot)}"></div>
 <div class="row"><span>Portion pro Tag (gekocht)</span><b id="portion">${portion()}</b></div></div>`;
},
kochen(){
 const r=ration(),n=Math.min(S.batch,S.days),rice=(r.reis||0)*n,water=Math.max(250,Math.round(rice*3/50)*50);
 return `<h1>Kochen</h1><div class="sub">Ninja Foodi, Schnellkochfunktion · ${n} Tagesrationen je Durchgang</div>
 <div class="card stop"><p><b>Keine Knochen mitkochen.</b> Gekochte Knochen können splittern.</p></div>
 <div class="card"><ol>
 <li>Huhn auftauen, abwiegen, in Stücke schneiden.</li>
 <li>In den Topf: ${fmt(rice)} g Reis und ${fmt(water)} ml Wasser.</li>
 <li>Huhn, Gemüse, Obst und Schmalz dazugeben. Höchstens bis zur Hälfte füllen (Reis quillt).</li>
 <li>Deckel zu, Ventil auf SEAL, PRESSURE auf HI, 10 Minuten.</li>
 <li>10 Minuten von allein abdampfen lassen, dann Ventil auf VENT. Hände und Gesicht weg vom Dampf.</li>
 <li>Prüfen, ob das Huhn durchgegart ist (innen mindestens 70 °C für 2 Minuten).</li>
 <li>Abkühlen lassen, wiegen, portionieren. Was nicht bald gefüttert wird, einfrieren.</li>
 <li>Beim Füttern Optimix und Öle untermischen. Optimix über 4 bis 5 Tage einschleichen.</li></ol></div>
 <small>Mindestens 250 ml Flüssigkeit und die Füllhöhe stammen aus der Ninja-Anleitung (OL550). Kochzeit und Wassermenge sind Startwerte: nach dem ersten Mal an dein Ergebnis anpassen.</small>`;
}};
function pie(parts){
 const col={'Fleisch':'#a5432f','Kohlenhydrate':'#d69a2d','Gemüse & Obst':'#3f8a53','Milchprodukte':'#7c9cbf','Fette & Öle':'#8a6bb0','Zusätze':'#666e69','Protein':'#a5432f','Fett':'#8a6bb0','Ballaststoffe':'#3f8a53'};
 const all=parts.reduce((a,x)=>a+x[1],0),shown=parts.filter(x=>x[1]>0);let at=0;
 const stops=shown.map(([l,v])=>{const a=at;at+=100*v/all;return `${col[l]} ${a}% ${at}%`}).join(',');
 return `<div class="card pie"><div class="disc" style="background:conic-gradient(${stops})"></div><ul>${shown.map(([l,v])=>`<li><i style="background:${col[l]}"></i>${l}<b>${fmt(100*v/all)} %</b></li>`).join('')}</ul></div>`;
}
function portion(){return num(S.pot)&&S.days?fmt(num(S.pot)/S.days)+' g':'–'}
function hits(){
 const el=document.getElementById('hits');if(!el)return;
 const q=query.trim().toLowerCase();
 if(q.length<2){el.innerHTML='';return}
 el.innerHTML='<div class="card">'+BLS.filter(b=>b[1].toLowerCase().includes(q)).slice(0,30).map(b=>`<div class="row" data-bls="${esc(b[0])}" role="button"><span>${esc(b[1])}<br><small>Protein ${fmt(b[2],1)} · Fett ${fmt(b[3],1)} · KH ${fmt(b[4],1)}</small></span><b>+</b></div>`).join('')+'</div>';
}
function render(){
 document.getElementById('app').innerHTML=VIEWS[tab]();
 document.getElementById('nav').innerHTML=[['ration','Ration'],['analyse','Analyse'],['zutaten','Zutaten'],['vorkochen','Vorkochen'],['kochen','Kochen']].map(([k,l])=>`<button data-tab="${k}" class="${tab===k?'on':''}">${l}</button>`).join('');
 hits();
}
const KINDS={meat:'Fleisch/Fisch',carb:'Kohlenhydrate',veg:'Gemüse/Obst',milk:'Milch/Ei',fat:'festes Fett',oil:'Öl',supp:'Sonstiges'};
function guess(code,name){
 const c=code[0];
 if('TUVW'.includes(c))return 'meat';
 if('BCD'.includes(c))return 'carb';
 if(c==='E')return /^(Hühner|Wachtel)?[Ee]i(er|gelb|klar|weiß)?\b|^Hühnerei/.test(name)?'milk':'carb';
 if('FGH'.includes(c))return 'veg';
 if(c==='K')return /kartoffel/i.test(name)?'carb':'veg';
 if(c==='M')return 'milk';
 if(c==='Q')return /öl\b/i.test(name)?'oil':'fat';
 return 'supp';
}
// Treffer aus der Datenbank direkt in die aktuelle Tagesration übernehmen
function ask(b){
 const id=BASE_IDS[b[0]]||'bls-'+b[0],old=food(id),dlg=document.createElement('dialog');
 const kind=old?old.kind:guess(b[0],b[1]);
 dlg.innerHTML=`<form method="dialog"><h2>${esc(b[1])}</h2>
 <label class="sub">Gramm pro Tag<input name="g" inputmode="decimal" placeholder="z. B. 50" value="${ration()[id]?String(ration()[id]).replace('.',','):''}"></label>
 <label class="sub">Art<select name="kind" ${BASE[id]?'disabled':''}>${Object.entries(KINDS).map(([k,l])=>`<option value="${k}" ${k===kind?'selected':''}>${l}</option>`).join('')}</select></label>
 <p><button value="ok" class="on">Zur Ration hinzufügen</button></p><p><button value="no">Abbrechen</button></p></form>`;
 document.body.append(dlg);
 dlg.addEventListener('close',()=>{
  const f=dlg.querySelector('form').elements;
  if(dlg.returnValue==='ok'){
   if(!BASE[id])S.own[id]={name:b[1],kind:f.kind.value,p:b[2],f:b[3],kh:b[4],kcal:b[5],fib:b[6],src:'BLS'};
   ration()[id]=num(f.g.value);save();tab='ration';render();
   document.querySelector(`[data-g="${id}"]`).scrollIntoView({block:'center'});
  }
  dlg.remove();
 });
 dlg.showModal();
}
function fill(id){
 const x=food(id),f=document.getElementById('own');
 for(const k of ['name','kind','p','f','kh','kcal'])f.elements[k].value=x[k]==null?'':String(x[k]).replace('.',',');
 f.elements.id.value=id;f.scrollIntoView({behavior:'smooth'});
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-tab],[data-act],[data-del],[data-edit],[data-bls],[data-load],[data-drop]');if(!el)return;
 const d=el.dataset;
 if(d.tab){tab=d.tab;render();scrollTo(0,0);return}
 if(d.edit){fill(d.edit);return}
 if(d.bls){
  const b=BLS.find(x=>x[0]===d.bls);
  if(BLOCKED.test(b[1])){alert(b[1]+' ist für Hunde gesperrt.');return}
  ask(b);return;
 }
 if(d.del){delete ration()[d.del]}
 if(d.load){const x=S.saved[d.load];if(!confirm(`„${x.name}“ laden? Nicht gespeicherte Änderungen gehen verloren.`))return;S.milk=x.milk;S.rations[S.milk]=structuredClone(x.ration);S.name=x.name}
 if(d.drop){if(!confirm(`„${S.saved[d.drop].name}“ löschen?`))return;S.saved.splice(d.drop,1)}
 if(d.act==='save'){
  const name=(prompt('Name der Ration',S.name||'Ration '+(S.saved.length+1))||'').trim();if(!name)return;
  const entry={name,milk:S.milk,ration:structuredClone(ration())},i=S.saved.findIndex(x=>x.name===name);
  if(i<0)S.saved.push(entry);else{if(!confirm(`„${name}“ überschreiben?`))return;S.saved[i]=entry}
  S.name=name;
 }
 if(d.act==='new'){if(!confirm('Neue Ration beginnen? Nicht gespeicherte Änderungen gehen verloren.'))return;S.rations[S.milk]={optimix:6.5};S.name=''}
 if(d.act==='milk'){S.milk=!S.milk;S.name=''}
 if(d.act==='minus')S.days=Math.max(1,S.days-1);
 if(d.act==='plus')S.days=Math.min(60,S.days+1);
 if(d.act==='export'){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,1)],{type:'application/json'}));
  a.download='wilma-futter-sicherung.json';a.click();return;
 }
 save();render();
});
document.addEventListener('input',e=>{
 const d=e.target.dataset;
 if(e.target.id==='q'){query=e.target.value;hits();return}
 if(d.g){ration()[d.g]=num(e.target.value);save();document.getElementById('res').innerHTML=results()}
});
document.addEventListener('change',e=>{
 const d=e.target.dataset,v=e.target.value;
 if(e.target.id==='import'){
  const file=e.target.files[0];if(!file)return;
  file.text().then(t=>{const x=JSON.parse(t);if(!x.rations)throw 0;S=Object.assign(structuredClone(DEFAULT),x);save();render();alert('Sicherung geladen.')}).catch(()=>alert('Das ist keine gültige Sicherung.'));return;
 }
 if(d.add!==undefined&&v){ration()[v]=0}
 else if(d.set){
  if(d.set==='pot')S.pot=v;
  else if(d.set==='days')S.days=Math.min(60,Math.max(1,Math.round(num(v))||1));
  else if(d.set==='batch')S.batch=Math.max(1,Math.round(num(v))||1);
  else S[d.set]=num(v)||DEFAULT[d.set];
 }else return;
 save();render();
});
document.addEventListener('submit',e=>{
 if(e.target.getAttribute('id')!=='own')return; // .id wäre das versteckte Feld "id"
 e.preventDefault();const f=e.target.elements,name=f.name.value.trim();
 if(BLOCKED.test(name)){alert(name+' ist für Hunde gesperrt.');return}
 const id=f.id.value||'own-'+Date.now();
 S.own[id]={name,kind:f.kind.value,p:num(f.p.value),f:num(f.f.value),kh:num(f.kh.value),src:'Eigene'};
 if(f.kcal.value.trim())S.own[id].kcal=num(f.kcal.value);
 if(f.g.value.trim()){ration()[id]=num(f.g.value);tab='ration'}
 save();render();
});
const BASE_IDS={};
fetch('bls.json').then(r=>r.ok?r.json():[]).then(j=>{BLS=j.foods||[];
 for(const [id,code] of Object.entries(j.base||{})){BASE_IDS[code]=id;const b=BLS.find(x=>x[0]===code);if(b&&BASE[id])Object.assign(BASE[id],{p:b[2],f:b[3],kh:b[4],kcal:b[5],fib:b[6],src:'BLS'})}
 render()}).catch(()=>{});
render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
