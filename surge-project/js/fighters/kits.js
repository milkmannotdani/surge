/* ======================== DECREE ======================== */
/* DECREE — a commander whose spoken orders become rules of the world. Up to two orders stand at once;
   a third replaces the oldest. Press 1 and SAY an order into your mic (uses the browser's speech recognition —
   the same mic as voice chat), or pick one with 1–9 / a click while the order panel is open.
   Original design; credited in credits.js as inspired by Star and Stripe (My Hero Academia, Kōhei Horikoshi).
   To add an order: add an entry to ORDERS with the words that trigger it and what it does. */
Object.assign(SPNAME,{decree:'ISSUE ORDER'});
Object.assign(HERO_SND,{decree:'power'});
Object.assign(ULT_RANGE,{absolute:16});
Object.assign(SPECIAL_AI,{decree:[0,16,.5]});
Object.assign(XSPK,{decree:1});
Object.assign(DULT_OF,{decree:'nova'});
COPY_BAN.decree=1;

const DGOLD=0xffd86a,DGLOW=0xfff2b0;
const ORDERS={
  rise:{name:'RISE',say:'Rise!',words:['fly','float','rise','soar','levitate','up','air','sky','lift'],self:true,dur:10,
    start(f){f.vel.y=Math.max(f.vel.y,11);f.onGround=false;f.pos.y+=.1;},tick(f,dt){if(!f.onGround)f.vel.y+=30*.82*dt;if(Math.random()<dt*8)dGlow(f);}},
  swift:{name:'SWIFT',say:'Faster!',words:['fast','faster','speed','quick','quickly','run','hurry','swift','haste'],self:true,dur:12,tick(f){f.hasteT=Math.max(f.hasteT||0,.2);}},
  might:{name:'MIGHT',say:'Strength!',words:['strong','stronger','power','strength','punch','hit','mighty','might','smash','attack'],self:true,dur:12,tick(f){f.powT=Math.max(f.powT||0,.2);}},
  iron:{name:'IRON',say:'Iron body!',words:['shield','armor','armour','hard','harden','protect','defend','iron','tough','block'],self:true,dur:9,tick(f){f.armorT=Math.max(f.armorT||0,.2);}},
  mend:{name:'MEND',say:'Heal!',words:['heal','recover','regenerate','mend','life','health','fix','cure'],self:true,dur:8,start(f){f.hp=Math.min(100,f.hp+10);},tick(f,dt){f.hp=Math.min(100,f.hp+5*dt);}},
  halt:{name:'HALT',say:'Halt!',words:['stop','freeze','halt','stay','still','dont move','wait','pause'],dur:2.6,
    start(f){const T=dTgt(f,18);if(T){dLine(f,T);hitO(f,T,{dmg:4,kb:0,up:0,stun:.2,frame:2.4,noSpark:true});}}},
  silence:{name:'SILENCE',say:'Silence!',words:['silence','silent','quiet','erase','cancel','no powers','powerless','shut up','mute'],dur:5,
    start(f){const T=dTgt(f,18);if(T){dLine(f,T);T.eraseT=Math.max(T.eraseT||0,5);hitO(f,T,{dmg:3,kb:2,stun:.4});}}},
  kneel:{name:'KNEEL',say:'Kneel!',words:['kneel','fall','down','drop','sit','bow','ground','crash'],dur:1.6,
    start(f){ring(new V3(f.pos.x,f.pos.y+.2,f.pos.z),DGOLD,10,.5,true,2.6);decFoes(f,10).forEach(o=>{o.vel.y=-22;hitO(f,o,{dmg:8,kb:0,up:-6,stun:1.4,heavy:true});dust(o.pos,6,.8);});shake(.35,f.pos);}},
  repel:{name:'REPEL',say:'Begone!',words:['push','away','back','repel','go','begone','leave','get out','blast'],dur:1,
    start(f){ring(f.chest(new V3()),DGOLD,12,.45,false,2.6);decFoes(f,12).forEach(o=>hitO(f,o,{dmg:9,kb:24,up:8,launch:true,heavy:true}));}},
  summon:{name:'SUMMON',say:'Come here!',words:['come','pull','here','closer','approach','summon'],dur:1,
    start(f){const T=dTgt(f,20);if(T){dLine(f,T);const fw=f.fwd();T.pos.set(f.pos.x+fw.x*1.6,f.pos.y,f.pos.z+fw.z*1.6);hitO(f,T,{dmg:6,kb:0,up:2,stun:.9});}}},
  slow:{name:'SLOW',say:'Slow down!',words:['slow','slower','heavy','crawl','sluggish','weak'],dur:6,
    start(f){decFoes(f,14).forEach(o=>{o.slowT=Math.max(o.slowT||0,6);dLine(f,o);});}},
  ignite:{name:'IGNITE',say:'Burn!',words:['burn','fire','ignite','explode','blow up','flame','boom'],dur:4,
    start(f){const T=dTgt(f,18);if(T){dLine(f,T);explosion(T.chest(new V3()),1.8,[0xffa21a,DGOLD,0xff5a10]);burnOn(T,4,5);hitO(f,T,{dmg:12,kb:8,up:6,launch:true});}}}};
const ORDER_KEYS=Object.keys(ORDERS);
// a named order hits exactly that fighter (anywhere within 35 m); otherwise the usual target / area
function dTgt(f,r){const T=f.dNamed;if(T&&!T.dead&&T.pos.distanceTo(f.pos)<35)return T;return tgtOf(f,r);}
function decFoes(f,r){const T=f.dNamed;if(T&&!T.dead&&T.pos.distanceTo(f.pos)<35)return [T];return foes(f,r);}

/* ---------- named + conditional orders ----------
   Say a fighter's name to aim an order at them:   "Kairo, kneel!"   "Solstice — silence!"
   Or set a condition they must not break (10 s):  "If Kairo moves, burn!"   "If Solstice attacks, he collapses!"
   Conditions: moves / steps / runs (leaves the spot), attacks / hits / uses (any attack or power), jumps.
   Punishments: any targeted order word, or COLLAPSE (heart / die / collapse / drop) — a heavy knockdown. */
const COND_V={move:['move','moves','moving','moved','step','steps','budge','budges','run','runs','leave','leaves','walk','walks','flee','flees','escape','escapes','go'],
  attack:['attack','attacks','attacking','hit','hits','strike','strikes','fight','fights','use','uses','punch','punches','swing','swings'],jump:['jump','jumps','jumping','fly','flies','leap','leaps']};
const PUNISH={
  collapse:{name:'COLLAPSE',run(f,T){ring(T.chest(new V3()),0xff3a3a,2.6,.4,false,2.8);T.vel.y=-14;hitO(f,T,{dmg:30,kb:0,up:-4,stun:.3,frame:2,heavy:true,noSpark:true});
    burst(ADD,T.chest(new V3()),40,{colors:[0xff3a3a,DGOLD,0xffffff],speed:7,life:.5,size:.3,size1:0,bright:2.6});shake(.4,T.pos);xSnd(T.pos,()=>{AU.boom(false);});}},
  halt:{name:'FROZEN',run(f,T){hitO(f,T,{dmg:8,kb:0,stun:.2,frame:3,noSpark:true});}},
  ignite:{name:'IGNITE',run(f,T){explosion(T.chest(new V3()),2.2,[0xffa21a,DGOLD,0xff5a10]);burnOn(T,5,6);hitO(f,T,{dmg:18,kb:10,up:8,launch:true});}},
  kneel:{name:'KNEEL',run(f,T){T.vel.y=-22;hitO(f,T,{dmg:14,kb:0,up:-6,stun:2,heavy:true});dust(T.pos,8,1);}},
  silence:{name:'SILENCE',run(f,T){T.eraseT=Math.max(T.eraseT||0,7);hitO(f,T,{dmg:6,kb:2,stun:.6});}},
  repel:{name:'REPEL',run(f,T){hitO(f,T,{dmg:16,kb:28,up:10,launch:true,heavy:true});}},
  summon:{name:'SUMMON',run(f,T){const fw=f.fwd();T.pos.set(f.pos.x+fw.x*1.6,f.pos.y,f.pos.z+fw.z*1.6);hitO(f,T,{dmg:10,kb:0,up:2,stun:1.2});}},
  slow:{name:'SLOW',run(f,T){T.slowT=Math.max(T.slowT||0,9);hitO(f,T,{dmg:6,kb:0,stun:.4});}}};
function nameIn(text,L){const t=' '+String(text||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ')+' ';let best=null,bl=0;
  for(const o of L){for(const n of [o.name,o.hero.name]){const w=String(n||'').toLowerCase().replace(/\(bot\)/,'').trim();if(w.length<3)continue;if(t.indexOf(' '+w+' ')>=0&&w.length>bl){best=o;bl=w.length;}}}return best;}
function parseCommand(f,text){const t=' '+String(text||'').toLowerCase().replace(/[^a-z ]/g,' ').replace(/\s+/g,' ')+' ';
  const T=nameIn(text,FS.filter(o=>o!==f&&!o.dead&&!ally(o,f)));
  const m=/ if (.*)$/.exec(t);if(m&&T){let type=null,at=-1;for(const k in COND_V)for(const v of COND_V[k]){const i=m[1].indexOf(' '+v+' ');if(i>=0&&(at<0||i<at)){at=i;type=k;}}
    if(type){const rest=m[1].slice(at).replace(/^ [a-z]+ /,' ');let p=/heart|die |dies|dead|collapse|drop|faint|perish|fall over/.test(rest)?'collapse':parseOrder(rest);if(!PUNISH[p])p='collapse';
      return {k:'law',tid:T.id,cond:type,p};}}
  const k=parseOrder(text)||(T?'halt':null);return k?{k,tid:T?T.id:-1}:null;}
// the LAW order: watches one fighter for 10 s and punishes them if they break the condition
ORDERS.law={name:'LAW',say:'That is the law.',words:[],dur:10,start(f){}};
const LAWMS=[];
// markers whose law ended any other way (replaced, revoked, silenced, match over) get cleaned up here
onEv('tick',()=>{for(let i=LAWMS.length-1;i>=0;i--){const L=LAWMS[i];if(!L.f.orders||L.f.orders.indexOf(L.o)<0||!inMatch()){if(L.m.parent)scene.remove(L.m);L.m.geometry.dispose();LAWMS.splice(i,1);}}});
function lawMark(T){const m=new THREE.Mesh(new THREE.RingGeometry(.9,1.15,40),new THREE.MeshBasicMaterial({color:DGOLD,transparent:true,opacity:.85,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
  m.rotation.x=-Math.PI/2;scene.add(m);return m;}
onEv('tick',dt=>{for(const f of FS){if(!f.orders)continue;for(let i=f.orders.length-1;i>=0;i--){const o=f.orders[i];if(o.k!=='law'||!o.c)continue;const C=o.c,T=FS.find(q=>q.id===C.tid);
  if(!T||T.dead||f.dead||o.t<=0){if(C.m){scene.remove(C.m);C.m.geometry.dispose();}if(o.t>0)f.orders.splice(i,1);continue;}
  if(!C.m){C.m=lawMark(T);LAWMS.push({m:C.m,f,o});}C.m.position.set(C.x,T.pos.y+.06,C.z);C.m.material.opacity=.5+.35*Math.sin(game.time*8);
  if(Math.random()<dt*6)burst(ADD,TMP2.set(T.pos.x,T.pos.y+2.3,T.pos.z),1,{colors:[DGOLD,0xffffff],speed:.3,up:.6,life:.5,size:.2,size1:0,bright:2});
  C.age=(C.age||0)+dt;if(C.age<.35||NET.role==='client')continue;
  const broke=C.cond==='move'?Math.hypot(T.pos.x-C.x,T.pos.z-C.z)>1.8:C.cond==='attack'?['attack','special','ult'].indexOf(T.state)>=0:(!T.onGround&&T.pos.y-C.y>1.2);
  if(broke){f.orders.splice(i,1);scene.remove(C.m);C.m.geometry.dispose();PUNISH[C.p].run(f,T);if(NET.role==='host')netSay({k:'decreeLaw',id:f.id,tid:T.id,p:C.p});lawBroken(f,T,C.p);}}}});
function lawBroken(f,T,p){if(T===ME||f===ME||(ME&&T.pos.distanceTo(ME.pos)<25))announce('LAW BROKEN — '+PUNISH[p].name,'#ffd86a');}
onEv('x:decreeLaw',e=>{if(NET.role==='client'){const f=FS.find(q=>q.id===e.id),T=FS.find(q=>q.id===e.tid);if(f&&T)lawBroken(f,T,e.p);}});

function dGlow(f){burst(ADD,TMP2.set(f.pos.x+rand(-.4,.4),f.pos.y+rand(.1,1.9),f.pos.z+rand(-.4,.4)),1,{colors:[DGOLD,DGLOW],speed:.4,up:1.4,life:.5,size:.22,size1:0,bright:2});}
function dLine(f,o){cutLine(f.chest(new V3()),o.chest(new V3()),DGOLD,.06,.35);ring(o.chest(new V3()),DGOLD,1.6,.3,false,2.4);}

/* match spoken / typed words to an order (the order that matches the most words wins; unknown = MIGHT) */
function parseOrder(text){const t=' '+String(text||'').toLowerCase().replace(/[^a-z ]/g,' ').replace(/\s+/g,' ')+' ';let best=null,bs=0;
  for(const k of ORDER_KEYS){let s=0;for(const w of ORDERS[k].words)if(t.indexOf(' '+w+' ')>=0||t.indexOf(' '+w+'s ')>=0)s+=w.indexOf(' ')>0?2:1;if(s>bs){bs=s;best=k;}}return best;}

/* apply an order to fighter f (host/offline only; clients ask the host) */
function giveOrder(f,k,heard,opt){const O=ORDERS[k];if(!O||!f||f.dead)return;f.orders=f.orders||[];opt=opt||{};const T=opt.tid>=0?FS.find(q=>q.id===opt.tid):null;
  if(f.orders.length>=2){const old=f.orders.shift();if(ORDERS[old.k].end)ORDERS[old.k].end(f);}
  const ord={k,t:O.dur};f.orders.push(ord);
  if(k==='law'&&T){ord.c={tid:T.id,cond:opt.cond,p:opt.p,x:T.pos.x,z:T.pos.z,y:T.pos.y};dLine(f,T);}
  else{f.dNamed=T;try{if(O.start)O.start(f);}finally{f.dNamed=null;}if(!O.self)ord.t=Math.min(ord.t,O.dur);}
  burst(ADD,f.chest(new V3()),26,{colors:[DGOLD,DGLOW,0xffffff],speed:5,life:.5,size:.26,size1:0,bright:2.4});ring(f.chest(new V3()),DGOLD,2.4,.35,false,2.6);
  xSnd(f.pos,()=>SND.power.hit(1.2));showOrder(f,k,heard,opt);}
function decName(o){return String(o.name||'').replace(/\s*\(bot\)\s*/i,'');}
function orderText(k,opt){const T=opt&&opt.tid>=0?FS.find(q=>q.id===opt.tid):null;if(k==='law'&&T){const c={move:'MOVES',attack:'ATTACKS',jump:'JUMPS'}[opt.cond];return `IF ${decName(T).toUpperCase()} ${c}: ${PUNISH[opt.p].name}`;}
  return ORDERS[k].name+(T?' → '+decName(T).toUpperCase():'');}
function showOrder(f,k,heard,opt){const O=ORDERS[k];if(!O)return;const T=opt&&opt.tid>=0?FS.find(q=>q.id===opt.tid):null;
  if(f===ME||T===ME||(ME&&f.pos.distanceTo(ME.pos)<25)){
  announceSmall(`${f.name.toUpperCase()}: “${(heard||O.say).toUpperCase()}” → ${orderText(k,opt)}`);if(T===ME&&k==='law')announce('DON\'T '+({move:'MOVE',attack:'ATTACK',jump:'JUMP'}[opt.cond])+'!','#ffd86a');
  if(typeof sayLine==='function'&&!heard)sayLine(f,k==='law'&&T?('If '+decName(T)+' '+({move:'moves',attack:'attacks',jump:'jumps'}[opt.cond])+', '+PUNISH[opt.p].name.toLowerCase()+'!'):O.say,{rate:.95,vol:1.1});}}
function requestOrder(f,k,heard,opt){opt=opt||{};const pkt={id:f.id,o:k,h:heard||'',tid:opt.tid==null?-1:opt.tid,cond:opt.cond||'',p:opt.p||''};
  if(NET.role==='client'){netSay(Object.assign({k:'decree'},pkt));showOrder(f,k,heard,opt);}else{giveOrder(f,k,heard,opt);if(NET.role==='host')netSay(Object.assign({k:'decreeFx'},pkt));}}
onEv('x:decree',e=>{if(NET.role==='host'&&e.from!==NET.myId){const f=FS.find(q=>q.id===e.id);if(f)giveOrder(f,e.o,e.h,{tid:e.tid,cond:e.cond,p:e.p});}});
onEv('x:decreeFx',e=>{if(NET.role==='client'){const f=FS.find(q=>q.id===e.id);if(f&&f!==ME)showOrder(f,e.o,e.h,{tid:e.tid,cond:e.cond,p:e.p});}});
onEv('tick',dt=>{for(const f of FS){if(!f.orders||!f.orders.length)continue;if(f.dead||!inMatch()||f.eraseT>0){f.orders.forEach(o=>ORDERS[o.k].end&&ORDERS[o.k].end(f));f.orders=[];continue;}
  for(let i=f.orders.length-1;i>=0;i--){const o=f.orders[i],O=ORDERS[o.k];o.t-=dt;if(O.tick)O.tick(f,dt);if(o.t<=0){f.orders.splice(i,1);if(O.end)O.end(f);}}}
  dOrdersHUD();});
onEv('matchStart',()=>{FS.forEach(f=>f.orders=[]);dListenStop();});
onEv('matchEnd',()=>{FS.forEach(f=>f.orders=[]);dListenStop();});

/* ---------- the order panel + speech recognition ---------- */
const DL={on:false,rec:null,t:0,heard:''};
function dPanel(){let e=$('decreeBox');if(!e){e=document.createElement('div');e.id='decreeBox';document.body.appendChild(e);
  e.addEventListener('mousedown',ev=>{const b=ev.target.closest('[data-o]');if(b){ev.preventDefault();ev.stopPropagation();dPick(b.dataset.o,'');}},true);}return e;}
function dPanelDraw(msg){const e=dPanel();e.style.display='';const sr=!!(window.SpeechRecognition||window.webkitSpeechRecognition);
  e.innerHTML=`<div class="dt">${sr?'🎙 SAY AN ORDER':'PICK AN ORDER'} <span>${msg||''}</span></div><div class="dh">${DL.heard?'“'+esc(DL.heard)+'”':(sr?'e.g. “Rise!”, “Halt!”, “Faster!”, “Kneel!” — or press a number':'press a number or click')}</div>`+
  `<div class="dn">Say a name to aim it: <b>“${esc(dNames()[0]||'Kairo')}, kneel!”</b> · set a law: <b>“If ${esc(dNames()[0]||'Kairo')} moves, collapse!”</b><br>Nearby: ${dNames().map(esc).join(' · ')||'—'}</div>`+
  `<div class="dg">${ORDER_KEYS.filter(k=>k!=='law').map((k,i)=>`<b data-o="${k}">${i<9?'<i>'+(i+1)+'</i>':''}${ORDERS[k].name}</b>`).join('')}</div><div class="ds">Up to 2 orders stand at once · the oldest is replaced</div>`;}
function dNames(){return ME?FS.filter(o=>o!==ME&&!o.dead&&!ally(o,ME)&&o.pos.distanceTo(ME.pos)<35).sort((a,b)=>a.pos.distanceTo(ME.pos)-b.pos.distanceTo(ME.pos)).slice(0,5).map(decName):[];}
function dListen(){if(DL.on)return;DL.on=true;DL.t=5;DL.heard='';dPanelDraw('');const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR||SET.decreeVoice===false)return;try{const r=new SR();DL.rec=r;r.lang='en-US';r.interimResults=true;r.maxAlternatives=3;r.continuous=false;
    r.onresult=ev=>{let txt='';for(const res of ev.results)txt+=res[0].transcript+' ';DL.heard=txt.trim();dPanelDraw('');
      const last=ev.results[ev.results.length-1];if(last.isFinal){let C=null;for(let a=0;a<last.length&&!C;a++)C=parseCommand(ME,last[a].transcript);if(!C)C=parseCommand(ME,DL.heard);dPickC(C||{k:'might'},DL.heard);}};
    r.onerror=ev=>{if(DL.on)dPanelDraw(ev.error==='not-allowed'?'(mic blocked — pick one)':'(didn’t catch that — pick one)');};
    r.onend=()=>{DL.rec=null;};r.start();}catch(e){dPanelDraw('(speech not available — pick one)');}}
function dListenStop(){DL.on=false;if(DL.rec){try{DL.rec.abort();}catch(e){}DL.rec=null;}const e=$('decreeBox');if(e)e.style.display='none';}
function dPick(k,heard){if(!DL.on||!ME)return;dListenStop();requestOrder(ME,k,heard);}
function dPickC(C,heard){if(!DL.on||!ME)return;dListenStop();requestOrder(ME,C.k,heard,C);}
addEventListener('keydown',e=>{if(!DL.on)return;const m=/^(Digit|Numpad)([1-9])$/.exec(e.code);if(m){const k=ORDER_KEYS.filter(q=>q!=='law')[+m[2]-1];if(k){e.preventDefault();e.stopImmediatePropagation();dPick(k,'');}}
  else if(e.code==='Escape'){e.stopImmediatePropagation();dListenStop();}},true);
onEv('tick',dt=>{if(!DL.on)return;DL.t-=dt;if(DL.t<=0||!ME||ME.dead||!inMatch()){const h=DL.heard;if(h&&ME&&!ME.dead&&inMatch()){dPickC(parseCommand(ME,h)||{k:'might'},h);}else dListenStop();}});

function dOrdersHUD(){let e=$('decreeHud');const on=ME&&ME.hero.id==='decree'&&inMatch()&&!ME.dead;if(!e){if(!on)return;e=document.createElement('div');e.id='decreeHud';document.body.appendChild(e);}
  if(!on){e.style.display='none';return;}e.style.display='';const L=ME.orders||[];
  e.innerHTML='<i>ORDERS</i>'+[0,1].map(i=>L[i]?`<b>${L[i].c?orderText('law',L[i].c):ORDERS[L[i].k].name}<span>${Math.ceil(L[i].t)}s</span></b>`:'<b class="em">—</b>').join('');}

/* ---------- kit ---------- */
SPECIALS.decree=function(f){const t=f.stateT,V=f.vf;f.poseKey=t<.25?'command':'spech';
  once(f,.05,()=>{ring(f.chest(new V3()),DGOLD,2,.3,false,2.4);
    if(f===ME)dListen();
    else if(f.isBot&&NET.role!=='client'){const T=tgtOf(f,16),d=T?f.pos.distanceTo(T.pos):99;let k;
      if(T&&Math.random()<.3){giveOrder(f,'law','',{tid:T.id,cond:pick(['move','attack']),p:pick(['collapse','halt','ignite','kneel'])});return;}
      if(f.hp<45&&Math.random()<.6)k='mend';else if(d<9&&Math.random()<.4)k=pick(['kneel','repel','halt']);else if(d<18&&Math.random()<.5)k=pick(['halt','silence','ignite','summon','slow']);else k=pick(['might','swift','iron','rise']);
      giveOrder(f,k);}});
  if(t>.5)f.set(f.onGround?'idle':'air');return 10;};
// move 2: REVOKE — strip a foe's buffs and borrowed powers
SPECVAR.decree={alt:['REVOKE',f=>{once(f,.15,()=>{const T=tgtOf(f,16);if(!T)return;dLine(f,T);
    T.armorT=0;T.powT=0;T.hasteT=0;T.fieldT=0;T.vowT=0;T.bladeT=0;T.stolenT=0;T.oathT=0;T.ovT=0;if(T.orders){T.orders=[];}
    hitO(f,T,{dmg:8,kb:4,up:2,stun:.7});burst(ADD,T.chest(new V3()),24,{colors:[DGOLD,0xffffff],speed:6,life:.4,size:.24,size1:0,bright:2.4});if(f===ME)announceSmall('REVOKED: '+T.name.toUpperCase()+'\'S BUFFS ARE GONE');xSnd(f.pos,()=>SND.power.spec());});
  vpose(f,.15,'command','spech');endAt(f,.5);return 10;}]};
// ULT: ABSOLUTE DECREE — every foe nearby must kneel, then pillars of gold light strike each one
ULTX.absolute={r:16,s(f){f.vf.L=foes(f,16);f.uEnd=2.3;f.poseKey='command';f.invuln=Math.max(f.invuln,.6);},
  u(f,t){const V=f.vf;f.poseKey=t<.7?'command':'spech';
    atT(f,'kneel',.5,()=>{ring(new V3(f.pos.x,f.pos.y+.2,f.pos.z),DGOLD,16,.6,true,2.8);shake(.5,f.pos);if(f===ME)announceSmall('“KNEEL.”');
      V.L.forEach(o=>{if(o.dead)return;dLine(f,o);o.vel.y=-20;hitO(f,o,{dmg:6,kb:0,up:-5,stun:.3,frame:1.6,noSpark:true});});});
    V.L.forEach((o,i)=>atT(f,'p'+i,1.3+i*.08,()=>{if(o.dead)return;const p=o.pos.clone();if(o.state==='framed')o.framedT=0;
      const col=new THREE.Mesh(new THREE.CylinderGeometry(.9,.9,30,16,1,true),new THREE.MeshBasicMaterial({color:DGOLD,transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
      col.position.set(p.x,p.y+15,p.z);scene.add(col);let k=0;const iv=setInterval(()=>{k+=.06;col.material.opacity=.8*(1-k);col.scale.set(1+k,1,1+k);if(k>=1){clearInterval(iv);scene.remove(col);col.geometry.dispose();col.material.dispose();}},30);
      burst(ADD,new V3(p.x,p.y+1,p.z),30,{colors:[DGOLD,DGLOW,0xffffff],speed:8,up:6,life:.6,size:.3,size1:0,bright:2.6});
      hitO(f,o,{dmg:24,kb:8,up:14,launch:true,heavy:true,stun:.9});xSnd(p,()=>AU.boom(false));}));
    return 10;}};
// ALT ULT: TWIN DECREE — instantly fills both order slots with IRON and MIGHT, plus a burst of speed
ALTULT.decree={name:'TWIN DECREE',r:10,s(f){f.uEnd=1;f.poseKey='command';},u(f,t){atT(f,'o',.45,()=>{if(NET.role==='client')return;f.orders=[];giveOrder(f,'iron');giveOrder(f,'might');f.hasteT=Math.max(f.hasteT||0,8);
  if(f===ME)announceSmall('TWIN DECREE: IRON + MIGHT');});return 10;}};
Object.assign(PFX,{decree(a,d,t){if(t>=2)d.slowT=Math.max(d.slowT||0,1.2);}});
Object.assign(PFX_DESC,{decree:'charged hits slow the target'});
Object.assign(XMOVES,{decree:[['LAW SPEAR','beam','light','arrow',['pierce']],['EDICT WAVE','wave','light','ring',['push']]]});

/* ---------- look: ivory + deep teal commander coat, gold epaulettes, high collar, glowing script halo (original design) ---------- */
const _mhaPartsD=mhaParts;
mhaParts=function(h,X){const out=_mhaPartsD(h,X);if(h.id!=='decree')return out;const {M,head,spine,lS,rS}=X;
  const gold=new THREE.MeshStandardMaterial({color:0xe8c24a,metalness:.9,roughness:.25}),coat=new THREE.MeshStandardMaterial({color:0x0e3a3a,roughness:.7,side:THREE.DoubleSide}),
    glow=new THREE.MeshBasicMaterial({color:DGLOW,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false});
  const halo=M(new THREE.TorusGeometry(.26,.012,8,48),glow);halo.position.set(0,.16,-.16);head.add(halo);
  for(let k=0;k<12;k++){const a=k/12*6.283,g=M(new THREE.BoxGeometry(.035,.014,.01),glow);g.position.set(Math.cos(a)*.3,.16+Math.sin(a)*.3,-.16);g.rotation.z=a;head.add(g);}
  const collar=M(new THREE.CylinderGeometry(.16,.2,.14,20,1,true,Math.PI*.25,Math.PI*1.5),coat);collar.position.set(0,.62,0);collar.rotation.y=Math.PI;spine.add(collar);
  const tail=M(new THREE.CylinderGeometry(.27,.42,.9,18,1,true,Math.PI/2+.25,Math.PI-.5),coat);tail.position.set(0,-.25,-.02);spine.add(tail);
  [lS,rS].forEach(S=>{if(!S)return;const ep=M(new THREE.CylinderGeometry(.11,.11,.03,16),gold);ep.position.set(0,.04,0);S.add(ep);
    for(let k=0;k<5;k++){const fr=M(new THREE.CylinderGeometry(.008,.008,.07,4),gold);const a=k/5*Math.PI-Math.PI/2;fr.position.set(Math.sin(a)*.1,0,Math.cos(a)*.1);S.add(fr);}});
  const sash=M(new THREE.BoxGeometry(.06,.62,.02),gold);sash.position.set(0,.3,.2);sash.rotation.z=.6;spine.add(sash);
  return out;};
;

/* ======================== SKITTER ======================== */
/* SKITTER — a street-level vigilante who slides over any surface on three points of contact:
   along the ground, up walls and across rooftops. Original design (courier gear, grip-pad gloves, orange visor);
   credited in credits.js as inspired by Koichi Haimawari ("The Crawler") from My Hero Academia: Vigilantes. */
Object.assign(SPNAME,{skate:'SKID RUN'});
Object.assign(HERO_SND,{skitter:'wind'});
Object.assign(ULT_RANGE,{streetsurge:22});
Object.assign(SPECIAL_AI,{skate:[3,16,.6]});
Object.assign(XSPK,{skate:1});
Object.assign(DULT_OF,{skitter:'barrage'});
// low three-point slide pose: chest down, one hand skimming the ground
POSES.crawl=b_({sx:1.15,hy:-.55,lSx:-1.45,lSz:.3,lE:-.05,rSx:.45,rSz:-.45,rE:-.7,lHx:-.95,lK:1.65,rHx:.15,rK:1.25});

const SKC=0x3affc8,SKO=0xff8a2a;
function skTrail(f){if(Math.random()<.7)burst(ADD,TMP2.set(f.pos.x,f.pos.y+.15,f.pos.z),2,{colors:[SKC,0xffffff],speed:.6,up:.3,life:.3,size:.18,size1:0,bright:2});
  if(Math.random()<.25)dust(f.pos,2,.5);}

/* SKID RUN (1): drop to three points and surf forward fast, steering with the movement keys.
   Slams through foes (knock-up) and rides straight UP any wall it meets, then pops over the top. */
SPECIALS.skate=function(f,dt){const t=f.stateT,V=f.vf,dur=1.25;
  if(!V.d){const T=tgtOf(f,16);V.d=T?xDirTo(f,T):f.fwd();V.hs=new Set();V.up=0;xSnd(f.pos,()=>AU.whoosh(true));}
  if(t<dur){f.poseKey='crawl';const I=f.intent||{};
    if(I.wx||I.wz){const want=new V3(I.wx,0,I.wz).normalize();V.d.lerp(want,Math.min(1,dt*4)).normalize();}
    f.face=Math.atan2(V.d.x,V.d.z);const sp=21*(f.hasteT>0?1.25:1);
    if(f.wallT&&game.time-f.wallT<.08&&V.up<1.4){V.up+=dt;f.vel.y=Math.max(f.vel.y,13);f.onGround=false;f.vel.x=V.d.x*4;f.vel.z=V.d.z*4;if(f===ME&&V.up<dt*1.5)announceSmall('WALL SLIDE');}
    else{f.vel.x=V.d.x*sp;f.vel.z=V.d.z*sp;if(f.onGround)f.vel.y=Math.min(f.vel.y,0);else f.vel.y=Math.max(f.vel.y,-6);}
    skTrail(f);
    for(const o of foes(f,1.6))if(!V.hs.has(o)){V.hs.add(o);hitO(f,o,{dmg:9,kb:8,up:12,launch:true,stun:.5});xSnd(o.pos,()=>SND.wind.hit(1.1));}
    return 6;}
  f.poseKey='airh';if(t>dur+.18)f.set(f.onGround?'idle':'air');return 10;};

/* SKIM SHOT (2): flick a pebble that skims along the ground at high speed and pops up into the first foe it reaches */
const SKP=[];const skGeo=new THREE.SphereGeometry(.12,8,6),skMat=new THREE.MeshBasicMaterial({color:SKO});
SPECVAR.skate={alt:['SKIM SHOT',f=>{once(f,.12,()=>{const T=tgtOf(f,30),d=T?xDirTo(f,T):f.fwd();const m=new THREE.Mesh(skGeo,skMat);m.position.set(f.pos.x+d.x*.8,f.pos.y+.2,f.pos.z+d.z*.8);scene.add(m);
    SKP.push({f,m,d,t:0,hs:new Set()});xSnd(f.pos,()=>SND.wind.spec());});vpose(f,.12,'crawl','throwS');endAt(f,.45);return 10;}]};
onEv('tick',dt=>{for(let i=SKP.length-1;i>=0;i--){const p=SKP[i];p.t+=dt;const m=p.m;m.position.x+=p.d.x*34*dt;m.position.z+=p.d.z*34*dt;
  m.position.y=floorAt(m.position.x,m.position.z,m.position.y+2)+.2+Math.abs(Math.sin(p.t*18))*.25;
  if(Math.random()<.8)burst(ADD,m.position,1,{colors:[SKO,0xffd23f],speed:.3,life:.25,size:.16,size1:0,bright:2});
  let done=p.t>1.1||!inMatch();
  if(!done&&NET.role!=='client')for(const o of FS){if(o.dead||ally(o,p.f)||p.hs.has(o))continue;if(Math.hypot(o.pos.x-m.position.x,o.pos.z-m.position.z)<1.1&&Math.abs(o.pos.y-m.position.y)<2){
    hitO(p.f,o,{dmg:11,kb:6,up:14,launch:true,stun:.6});burst(ADD,o.chest(new V3()),18,{colors:[SKO,0xffffff],speed:5,life:.35,size:.22,size1:0,bright:2.3});done=true;break;}}
  if(done){scene.remove(m);SKP.splice(i,1);}}});

/* STREET SURGE (ult): skid through up to five foes in a zig-zag, knocking each up, then a spinning launch kick */
ULTX.streetsurge={r:22,s(f){f.vf.L=foes(f,22).slice(0,5);f.vf.i=0;f.vf.t0=null;f.uEnd=99;f.invuln=Math.max(f.invuln,6);f.poseKey='charge';},
  u(f,t){const V=f.vf;if(V.t0==null){V.t0=t;V.leg=.35;f.uEnd=t+.35+Math.max(1,V.L.length)*.42+.9;}const r=t-V.t0;
    if(r<.35){f.poseKey='charge';return 10;}
    if(V.i<V.L.length){const o=V.L[V.i];f.poseKey='crawl';skTrail(f);
      if(o.dead){V.i++;V.leg=r;}else{const d=new V3(o.pos.x-f.pos.x,0,o.pos.z-f.pos.z),L=d.length();d.normalize();f.face=Math.atan2(d.x,d.z);
        if(L<1.6||r-V.leg>.42){V.i++;V.leg=r;f.vel.x*=.3;f.vel.z*=.3;if(L<3.5){hitO(f,o,{dmg:9,kb:3,up:13,launch:true,stun:.8});ring(o.chest(new V3()),SKC,2,.3,false,2.4);xSnd(o.pos,()=>SND.wind.hit(1.3));}}
        else{const sp=Math.min(40,Math.max(18,L/.1));f.vel.x=d.x*sp;f.vel.z=d.z*sp;}}
      return 6;}
    f.vel.x*=.85;f.vel.z*=.85;f.poseKey='kickSpin';
    atT(f,'fin',V.t0+V.leg+.12,()=>{const c=f.chest(new V3());ring(c,SKC,7,.4,false,2.6);ring(new V3(f.pos.x,f.pos.y+.2,f.pos.z),SKO,6,.4,true,2.4);shake(.4,c);
      foes(f,7).forEach(o=>hitO(f,o,{dmg:20,kb:16,up:14,launch:true,heavy:true,stun:.8}));if(f===ME)announceSmall('STREET SURGE!');xSnd(c,()=>AU.boom(false));f.uEnd=Math.min(f.uEnd,t+.5);f.invuln=Math.max(f.invuln,.5);});
    return 10;}};
/* ROOFTOP RUN (alt ult): 10 s of free gliding — faster, falls turn into a slow glide, and every dash is a skid that hits */
ALTULT.skitter={name:'ROOFTOP RUN',r:8,s(f){f.uEnd=.6;f.poseKey='crawl';},u(f,t){atT(f,'o',.3,()=>{f.glideT=10;f.hasteT=Math.max(f.hasteT||0,10);f.auraC=SKC;
  ring(f.chest(new V3()),SKC,3,.4,false,2.4);if(f===ME)announceSmall('ROOFTOP RUN: GLIDE ANYWHERE');});return 10;}};
onEv('tick',dt=>{for(const f of FS){if(!(f.glideT>0))continue;f.glideT-=dt;if(f.dead){f.glideT=0;continue;}
  if(!f.onGround&&f.vel.y<-3)f.vel.y=-3;                                  // glide instead of falling
  if(f.wallT&&game.time-f.wallT<.08&&f.vel.y<9){f.vel.y=9;f.onGround=false;} // run straight up walls
  if(Math.hypot(f.vel.x,f.vel.z)>9){skTrail(f);if(NET.role!=='client')for(const o of foes(f,1.4)){if(o._skCD>game.time)continue;o._skCD=game.time+.8;hitO(f,o,{dmg:6,kb:7,up:8,stun:.4});}}}});
Object.assign(PFX,{skitter(a,d,t){const sp=Math.hypot(a.vel.x,a.vel.z);if(sp>8)d.vel.addScaledVector(a.fwd(),sp*.4);}});
Object.assign(PFX_DESC,{skitter:'hits while moving fast send foes flying further'});
Object.assign(XMOVES,{skitter:[['GLIDE STEP','dash','wind','arrow',['push']],['ROOFTOP DROP','slam','wind','ring',['launch']]]});

/* look: teal courier suit, orange visor band, glowing grip pads on the palms, a messenger satchel (original design) */
const _mhaPartsK=mhaParts;
mhaParts=function(h,X){const out=_mhaPartsK(h,X);if(h.id!=='skitter')return out;const {M,head,spine,hips,lF,rF}=X;
  const orange=new THREE.MeshStandardMaterial({color:SKO,emissive:SKO,emissiveIntensity:.9,roughness:.3}),strap=new THREE.MeshStandardMaterial({color:0x2a2a30,roughness:.8}),
    bag=new THREE.MeshStandardMaterial({color:0xd8d0c0,roughness:.85}),pad=new THREE.MeshBasicMaterial({color:SKC});
  const band=M(new THREE.TorusGeometry(.17,.022,8,32,Math.PI*1.2),orange);band.rotation.set(0,0,Math.PI*-.1);band.position.set(0,.14,.01);band.rotation.x=Math.PI/2;band.rotation.z=-Math.PI*.1-Math.PI*.1;head.add(band);
  const vis=M(new THREE.BoxGeometry(.24,.05,.04),orange);vis.position.set(0,.14,.15);head.add(vis);
  const sl=M(new THREE.BoxGeometry(.05,.75,.02),strap);sl.position.set(0,.3,.17);sl.rotation.z=-.65;spine.add(sl);
  const sl2=M(new THREE.BoxGeometry(.05,.75,.02),strap);sl2.position.set(0,.3,-.17);sl2.rotation.z=.65;spine.add(sl2);
  const sat=M(new THREE.BoxGeometry(.28,.22,.1),bag);sat.position.set(.22,-.02,-.12);if(hips)hips.add(sat);else spine.add(sat);
  [lF,rF].forEach(F=>{if(!F)return;const p=M(new THREE.CylinderGeometry(.05,.05,.015,12),pad);p.position.set(0,-.33,.035);p.rotation.x=Math.PI/2;F.add(p);});
  return out;};

/* GLIDE (Skitter's dash): HOLD Shift to drop to three points and glide — steer with the movement keys.
   He only keeps moving while it's held. Gliding into a wall carries him straight up it and over the top.
   A quick tap (and bot dashes) gives a short burst of glide. */
const GLIDE_OK={idle:1,run:1,air:1,dash:1,climb:1};
function isSkitter(f){return f&&f.hero&&KIT(f.hero,'elem')==='skitter';}
const _skDash=Fighter.prototype.startDash;
Fighter.prototype.startDash=function(mv,dirO){if(!isSkitter(this))return _skDash.call(this,mv,dirO);
  this.glideKick=.45;this.dashCD=.25;if(mv&&mv.lengthSq()>.05)this.face=Math.atan2(mv.x,mv.z);xSnd(this.pos,()=>AU.whoosh(false));};
const _skPhys=Fighter.prototype.physics;
Fighter.prototype.physics=function(dt,fr,grav){
  if(isSkitter(this)){const I=this.intent||{};this.glideKick=Math.max(0,(this.glideKick||0)-dt);
    const want=!this.dead&&!this.downed&&inMatch()&&GLIDE_OK[this.state]&&(I.sprint||this.glideKick>0);
    if(want){if(!this.glideOn){this.glideOn=true;this.glUp=0;this.glFresh=false;dust(this.pos,6,.6);}
      if(this.state==='climb'||this.state==='dash')this.set(this.onGround?'run':'air');
      let dx=I.wx||0,dz=I.wz||0;const m=Math.hypot(dx,dz);if(m>.1){dx/=m;dz/=m;}else{const fw=this.fwd();dx=fw.x;dz=fw.z;}
      this.face=angLerp(this.face,Math.atan2(dx,dz),Math.min(1,10*dt));
      const sp=17*(this.hasteT>0?1.25:1)*(this.slowT>0?.6:1);
      if(!this.glDir)this.glDir=new V3(dx,0,dz);if(!this.glFresh){this.glDir.set(dx,0,dz);}this.glFresh=true;
      this.glDir.lerp(TMP2.set(dx,0,dz),Math.min(1,8*dt)).normalize();dx=this.glDir.x;dz=this.glDir.z;
      const onWall=this.wallT&&game.time-this.wallT<.12;
      if(onWall){                                   // ride straight up the wall
        this.vel.y=Math.max(this.vel.y,18);this.vel.x=dx*4;this.vel.z=dz*4;this.onGround=false;this.glUp=.3;
        if(Math.random()<.6)burst(ADD,TMP2.set(this.pos.x+dx*.4,this.pos.y+.4,this.pos.z+dz*.4),2,{colors:[SKC,0xffffff],speed:.8,life:.3,size:.2,size1:0,bright:2});}
      else{this.vel.x=dx*sp;this.vel.z=dz*sp;
        if(this.glUp>0){this.glUp-=dt;this.vel.y=Math.max(this.vel.y,6);}   // pop over the top edge
        else if(!this.onGround)this.vel.y=Math.max(this.vel.y,-3.5);}     // glide instead of dropping
      if(Math.hypot(this.vel.x,this.vel.z)>6)skTrail(this);}
    else if(this.glideOn){this.glideOn=false;this.glFresh=false;this.vel.x*=.55;this.vel.z*=.55;}}
  return _skPhys.call(this,dt,fr,grav);};
const _skPose=Fighter.prototype.targetPose;
Fighter.prototype.targetPose=function(dt){if(this.glideOn&&isSkitter(this))return POSES.crawl;return _skPose.call(this,dt);};
onEv('matchEnd',()=>FS.forEach(f=>{f.glideOn=false;f.glideKick=0;}));
onEv('matchStart',()=>setTimeout(()=>{if(ME&&isSkitter(ME))announceSmall('SKITTER: HOLD SHIFT TO GLIDE — GLIDE INTO A WALL TO RIDE UP IT');},2500));
;

/* ======================== VIGILANTES ======================== */
/* VIGILANTES — street heroes without licenses. Original designs; credited in credits.js as inspired by characters
   from My Hero Academia: Vigilantes (Hideyuki Furuhashi & Betten Court, based on Kōhei Horikoshi's series).
     OLD GUARD  ← Knuckleduster   a powerless veteran brawler: vital-point punches, counters, sheer grit
     HOPSTAR    ← Pop☆Step        a street idol with a huge leap: sky hops, stomps, a show that stuns the crowd
     HEADLINER  ← Captain Celebrity  a flying showman: flying punches, camera flashes, a spotlight premiere
   Every fighter with vig:true in roster.js shows under the VIGILANTES tab. */
Object.assign(SPNAME,{vital:'VITAL STRIKE',skyhop:'SKY HOP',flyby:'FLYING PUNCH'});
Object.assign(HERO_SND,{oldguard:'power',hopstar:'wind',headliner:'light'});
Object.assign(ULT_RANGE,{beatdown:6,showstopper:10,premiere:24});
Object.assign(SPECIAL_AI,{vital:[0,5,.6],skyhop:[4,18,.55],flyby:[4,20,.55]});
Object.assign(XSPK,{vital:1,skyhop:1,flyby:1});
Object.assign(DULT_OF,{oldguard:'vengeance',hopstar:'barrage',headliner:'nova'});
for(const k of ['oldguard','hopstar','headliner'])if(!SND[HERO_SND[k]])HERO_SND[k]='power';

/* ================= OLD GUARD ================= */
// VITAL STRIKE (1): a short lunge into one precise punch — breaks guards, ignores armor, staggers hard
SPECIALS.vital=function(f){const t=f.stateT,V=f.vf;
  if(t<.18){f.poseKey='charge';if(!V.d){V.T=tgtOf(f,6);V.d=xDirTo(f,V.T);f.face=Math.atan2(V.d.x,V.d.z);}return 14;}
  if(t<.34&&!V.hit){f.poseKey='smashh';f.vel.x=V.d.x*16;f.vel.z=V.d.z*16;
    for(const o of foes(f,1.9,null,.3)){V.hit=1;f.vel.x*=.1;f.vel.z*=.1;const a=o.armorT;o.armorT=0;
      hitO(f,o,{dmg:15,kb:9,up:4,stun:1.2,gb:true,heavy:true});if(a)o.armorT=a*.5;
      const c=o.chest(new V3());ring(c,0xffd23f,2.4,.25,false,2.6);burst(ADD,c,24,{colors:[0xffd23f,0xffffff],speed:7,life:.3,size:.22,size1:0,bright:2.4});shake(.3,c);
      xSnd(c,()=>AU.hit(1.6));if(f===ME)announceSmall('VITAL POINT!');break;}return 6;}
  f.poseKey='heavyh';if(t>.62)f.set(f.onGround?'idle':'air');return 10;};
// IRON COUNTER (2): brace for a moment — the first hit that lands is answered with a crushing counter
SPECVAR.vital={alt:['IRON COUNTER',f=>{const V=f.vf;if(!V.on){V.on=1;f.counterT=.8;f.armorT=Math.max(f.armorT||0,.8);ring(f.chest(new V3()),0xc8c8d0,1.8,.3,false,2.2);}
  f.poseKey=f.counterT>0?'block':'smashh';endAt(f,.9);return 10;}]};
onEv('hit',(a,d)=>{if(!d||!(d.counterT>0)||!a||a===d||NET.role==='client')return;d.counterT=0;const A=a;
  setTimeout(()=>{if(!inMatch()||d.dead||A.dead)return;faceTo(d,A);d.poseKey='smashh';hitO(d,A,{dmg:18,kb:14,up:8,launch:true,heavy:true,stun:.9,gb:true});
    ring(A.chest(new V3()),0xffd23f,2.6,.3,false,2.6);xSnd(A.pos,()=>AU.hit(1.7));if(d===ME||A===ME)announceSmall('COUNTER!');},40);});
onEv('tick',dt=>{for(const f of FS){if(f.counterT>0)f.counterT-=dt;if(f.gritT>0){f.gritT-=dt;if(!f.dead&&f.hp<1)f.hp=1;}}});
// BACK-ALLEY BEATDOWN (ult): grabs the closest foe for a flurry of punches and a final uppercut
ULTX.beatdown={r:6,s(f){f.vf.T=foes(f,6)[0]||null;f.vf.t0=null;f.uEnd=99;f.invuln=Math.max(f.invuln,3);f.poseKey='charge';},
  u(f,t){const V=f.vf;if(V.t0==null){V.t0=t;f.uEnd=t+(V.T?2.2:.8);}const r=t-V.t0,T=V.T;
    if(!T||T.dead){f.poseKey='heavyh';return 10;}
    const fw=f.fwd();if(r<1.6){T.pos.set(f.pos.x+fw.x*1.3,f.pos.y,f.pos.z+fw.z*1.3);T.vel.set(0,0,0);if(NET.role!=='client'&&T.state!=='hit')T.set('hit');}
    for(let k=0;k<9;k++)atT(f,'p'+k,V.t0+.2+k*.15,()=>{f.poseKey=k%2?'smashh':'heavyh';const c=T.chest(new V3());burst(ADD,c,10,{colors:[0xffd23f,0xffffff],speed:5,life:.2,size:.18,size1:0,bright:2.2});
      hitO(f,T,{dmg:3,kb:0,up:0,stun:.4,noSpark:true});xSnd(c,()=>AU.hit(.9+k*.05));});
    atT(f,'up',V.t0+1.65,()=>{f.poseKey='airh';const c=T.chest(new V3());ring(c,0xffd23f,3.4,.35,false,2.8);shake(.5,c);hitO(f,T,{dmg:18,kb:6,up:20,launch:true,heavy:true,stun:1});xSnd(c,()=>AU.boom(false));if(f===ME)announceSmall('BEATDOWN!');});
    return 10;}};
// GRIT (alt ult): 8 s where hits can't knock him out, and he hits harder
ALTULT.oldguard={name:'GRIT',r:6,s(f){f.uEnd=.9;f.poseKey='command';},u(f,t){atT(f,'g',.4,()=>{f.gritT=8;f.powT=Math.max(f.powT||0,8);f.auraC=0xffd23f;ring(f.chest(new V3()),0xffd23f,3,.4,false,2.6);
  if(f===ME)announceSmall('GRIT: NOTHING PUTS YOU DOWN FOR 8 S');});return 10;}};
const _vigHit=applyHit;
applyHit=function(att,def,o){if(def&&def.gritT>0&&o&&o.dmg){o=Object.assign({},o);o.dmg=Math.min(o.dmg,Math.max(0,(def.hp-1)/2.2));}return _vigHit(att,def,o);};

/* ================= HOPSTAR ================= */
const HPC=0xb06aff,HPA=0x6affe0;
function hopLand(f,r,dmg,hs){const p=new V3(f.pos.x,f.pos.y+.2,f.pos.z);ring(p,HPC,r,.35,true,2.6);ring(p,HPA,r*.7,.3,true,2.4);dust(f.pos,14,1.2);shake(.25,p);xSnd(p,()=>AU.hit(1.3));
  for(const o of foes(f,r)){if(hs&&hs.has(o))continue;if(hs)hs.add(o);hitO(f,o,{dmg,kb:9,up:10,launch:true,stun:.6});}}
// her jumps follow an exact arc (specials normally fall slowly), so she lands right where she aimed
const HG=34;
function hopArc(f,dt,V){const t=f.stateT-V.t0;const y=V.y0+V.vy*t-.5*HG*t*t;f.pos.x=V.x0+V.vx*t;f.pos.z=V.z0+V.vz*t;f.vel.set(0,0,0);f.onGround=false;
  const fl=floorAt(f.pos.x,f.pos.z,Math.max(y,V.y0)+1);if(t>.12&&V.vy-HG*t<0&&y<=fl+.02){f.pos.y=fl;f.onGround=true;return true;}f.pos.y=Math.max(y,fl);return false;}
function hopTo(f,V,dist,vy,dir){V.t0=f.stateT;V.vy=vy;V.x0=f.pos.x;V.y0=f.pos.y;V.z0=f.pos.z;const T=2*vy/HG,h=Math.min(dist,22)/T;V.vx=dir.x*h;V.vz=dir.z*h;}
// SKY HOP (1): a huge arcing leap that lands right on a foe, with a stomp
SPECIALS.skyhop=function(f,dt){const V=f.vf;dt=dt||1/60;
  if(!V.go){V.go=1;const T=tgtOf(f,22),dir=xDirTo(f,T),d=T?Math.hypot(T.pos.x-f.pos.x,T.pos.z-f.pos.z):10;f.face=Math.atan2(dir.x,dir.z);
    hopTo(f,V,d,14,dir);ring(new V3(f.pos.x,f.pos.y+.1,f.pos.z),HPA,2.4,.3,true,2.4);xSnd(f.pos,()=>AU.whoosh(true));}
  if(!V.land){f.poseKey=f.stateT-V.t0<.12?'charge':'airh';if(Math.random()<.5)burst(ADD,f.chest(TMP2),1,{colors:[HPC,HPA],speed:.4,life:.4,size:.25,size1:0,bright:2});
    if(hopArc(f,dt,V)||f.stateT>2){V.land=f.stateT;hopLand(f,4,12);}return 6;}
  f.poseKey='slamLand';if(f.stateT>V.land+.25)f.set('idle');return 10;};
// ENCORE (2): three quick bouncing hops toward a foe, a shockwave on every landing
SPECVAR.skyhop={alt:['ENCORE',(f,dt)=>{const V=f.vf;dt=dt||1/60;
  if(!V.n){V.n=1;V.hs=new Set();const T=tgtOf(f,14),dir=xDirTo(f,T);V.dir=dir;f.face=Math.atan2(dir.x,dir.z);hopTo(f,V,4,8,dir);}
  f.poseKey='airh';
  if(V.n<=3&&hopArc(f,dt,V)){hopLand(f,V.n===3?3.4:2.6,V.n===3?9:6,null);V.n++;if(V.n<=3)hopTo(f,V,4,8,V.dir);}
  if(V.n>3||f.stateT>3){f.poseKey='slamLand';f.set(f.onGround?'idle':'air');}return 6;}]};
// SHOWSTOPPER (ult): a 4-second show — sound rings pulse out, dazing and hurting foes, cheering up allies
ULTX.showstopper={r:10,s(f){f.vf.t0=null;f.uEnd=99;f.invuln=Math.max(f.invuln,1);f.poseKey='command';},
  u(f,t){const V=f.vf;if(V.t0==null){V.t0=t;f.uEnd=t+4.3;}const r=t-V.t0;f.vel.x*=.8;f.vel.z*=.8;f.poseKey=Math.floor(r*3)%2?'showcase':'command';
    for(let k=0;k<8;k++)atT(f,'b'+k,V.t0+.2+k*.5,()=>{const c=f.chest(new V3());ring(c,k%2?HPC:HPA,10,.45,false,2.6);ring(new V3(f.pos.x,f.pos.y+.2,f.pos.z),HPA,10,.45,true,2.2);
      for(let j=0;j<6;j++)burst(ADD,TMP2.set(f.pos.x+rand(-3,3),f.pos.y+rand(1,3),f.pos.z+rand(-3,3)),2,{colors:[HPC,HPA,0xffffff],speed:1,up:2,life:.6,size:.3,size1:0,bright:2.2});
      if(typeof AU!=='undefined'&&AU.ctx&&AU.mBus&&typeof OR!=='undefined'){const n=[74,77,81,79,77,74,72,74][k];sndHere(f,()=>{OR.choir(mtof(n),0,.45,.05,AU.sfx);OR.bell(mtof(n+12),0,.05,AU.sfx);});}
      if(NET.role==='client')return;for(const o of foes(f,10)){hitO(f,o,{dmg:4,kb:2,up:2,stun:.55,noSpark:true});o.slowT=Math.max(o.slowT||0,1.5);}
      for(const q of FS)if(!q.dead&&q!==f&&ally(q,f)&&q.pos.distanceTo(f.pos)<10)q.hp=Math.min(100,q.hp+3);f.hp=Math.min(100,f.hp+2);});
    return 10;}};
// SKY HIGH (alt ult): launch sky-high, then dive-bomb the nearest foe with a huge stomp
ALTULT.hopstar={name:'SKY HIGH',r:20,s(f){f.uEnd=99;f.vf.t0=null;f.poseKey='charge';f.invuln=Math.max(f.invuln,2.5);},u(f,t){const V=f.vf;if(V.t0==null){V.t0=t;V.T=foes(f,20)[0]||null;f.vel.set(0,30,0);f.onGround=false;f.pos.y+=.1;xSnd(f.pos,()=>AU.whoosh(true));}
  const r=t-V.t0;f.poseKey=r<.9?'airh':'slamAir';
  if(r>.9&&!V.dive){V.dive=1;const p=V.T&&!V.T.dead?V.T.pos:f.pos.clone().addScaledVector(f.fwd(),6);const d=new V3(p.x-f.pos.x,0,p.z-f.pos.z);f.vel.set(d.x*1.6,-34,d.z*1.6);}
  if(V.dive&&!V.land&&f.vel.y<0){f.vel.y=-34;}if(V.dive&&(f.onGround||r>3||f.pos.y<=floorAt(f.pos.x,f.pos.z,f.pos.y+1)+.1)&&!V.land){V.land=1;hopLand(f,7,24);f.uEnd=t+.4;if(f===ME)announceSmall('SKY HIGH!');}
  if(r>.9&&!V.land&&Math.random()<.8)burst(ADD,f.chest(TMP2),2,{colors:[HPC,HPA],speed:.5,life:.4,size:.35,size1:0,bright:2.2});return 6;}};

/* ================= HEADLINER ================= */
const HLG=0xffd86a,HLW=0xfff4d8;
// FLYING PUNCH (1): rockets in a straight line toward a foe, fist first
SPECIALS.flyby=function(f){const t=f.stateT,V=f.vf;
  if(!V.d){const T=tgtOf(f,20);V.d=T?new V3(T.chest(new V3()).x-f.chest(new V3()).x,T.chest(new V3()).y-f.chest(new V3()).y,T.chest(new V3()).z-f.chest(new V3()).z).normalize():f.fwd();V.hs=new Set();f.face=Math.atan2(V.d.x,V.d.z);xSnd(f.pos,()=>AU.whoosh(true));}
  if(t<.55){f.poseKey='fly';f.vel.set(V.d.x*30,V.d.y*30+2,V.d.z*30);f.onGround=false;if(Math.random()<.8)burst(ADD,f.chest(TMP2),2,{colors:[HLG,HLW],speed:.6,life:.3,size:.28,size1:0,bright:2.2});
    for(const o of foes(f,1.9))if(!V.hs.has(o)){V.hs.add(o);hitO(f,o,{dmg:13,kb:14,up:7,launch:true,heavy:true,stun:.7});ring(o.chest(new V3()),HLG,2.4,.3,false,2.6);shake(.3,o.pos);}return 6;}
  f.poseKey='airh';f.vel.x*=.7;f.vel.z*=.7;if(t>.75)f.set(f.onGround?'idle':'air');return 10;};
// PHOTO OP (2): strikes a pose — a blinding camera flash dazes every foe in front of him
SPECVAR.flyby={alt:['PHOTO OP',f=>{if(!f.vf.fc){f.vf.fc=1;const T=tgtOf(f,12);if(T)faceTo(f,T);}once(f,.25,()=>{const c=f.chest(new V3());ring(c,0xffffff,6,.25,false,3);burst(ADD,c,40,{colors:[0xffffff,HLG],speed:9,life:.3,size:.3,size1:0,bright:3});
    if(f===ME||(ME&&ME.pos.distanceTo(f.pos)<12))screenFlash(.55,f.pos);xSnd(f.pos,()=>AU.shutter&&AU.shutter(3));
    if(NET.role!=='client')for(const o of foes(f,9,null,-.1))hitO(f,o,{dmg:5,kb:3,up:1,stun:1.1,noSpark:true});});
  vpose(f,.25,'showcase','point');endAt(f,.7);return 10;}]};
// GRAND PREMIERE (ult): rises into the sky, spotlights lock onto every foe nearby, then comet-dives through the brightest
ULTX.premiere={r:24,s(f){f.vf.t0=null;f.uEnd=99;f.invuln=Math.max(f.invuln,3);f.poseKey='command';},
  u(f,t){const V=f.vf;if(V.t0==null){V.t0=t;V.L=foes(f,24).slice(0,6);f.vel.set(0,16,0);f.onGround=false;f.pos.y+=.1;f.uEnd=t+3;}const r=t-V.t0;
    if(r<.6){f.poseKey='fly';}else if(r<1.9){f.vel.set(0,0,0);f.poseKey='showcase';}
    V.L.forEach((o,i)=>atT(f,'s'+i,V.t0+.7+i*.12,()=>{if(o.dead)return;const p=o.pos.clone();const col=new THREE.Mesh(new THREE.CylinderGeometry(.4,1.6,26,16,1,true),new THREE.MeshBasicMaterial({color:HLW,transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
      col.position.set(p.x,p.y+13,p.z);scene.add(col);let k=0;const iv=setInterval(()=>{k+=.04;if(!o.dead)col.position.set(o.pos.x,o.pos.y+13,o.pos.z);col.material.opacity=.35+(k>.7?.5:0);
        if(k>=1){clearInterval(iv);scene.remove(col);col.geometry.dispose();col.material.dispose();if(NET.role!=='client'&&!o.dead&&inMatch()){hitO(f,o,{dmg:14,kb:4,up:10,launch:true,stun:.8});burst(ADD,o.chest(new V3()),24,{colors:[HLG,0xffffff],speed:7,life:.4,size:.3,size1:0,bright:2.6});}}},40);}));
    atT(f,'dive',V.t0+1.9,()=>{const T=V.L.find(o=>!o.dead);const p=T?T.pos:f.pos.clone().addScaledVector(f.fwd(),8);const d=new V3(p.x-f.pos.x,p.y-f.pos.y,p.z-f.pos.z);V.dd=d.normalize();});
    if(V.dd&&!V.hitG){f.poseKey='fly';f.vel.set(V.dd.x*40,V.dd.y*40,V.dd.z*40);burst(ADD,f.chest(TMP2),3,{colors:[HLG,HLW],speed:.6,life:.35,size:.4,size1:0,bright:2.4});
      if(f.onGround||r>2.8){V.hitG=1;const c=new V3(f.pos.x,f.pos.y+.4,f.pos.z);explosion(c,3,[HLG,0xffffff,0xff9a3a]);shake(.6,c);xSnd(c,()=>AU.boom(true));
        for(const o of foes(f,6))hitO(f,o,{dmg:22,kb:14,up:12,launch:true,heavy:true,stun:.9});f.uEnd=t+.4;if(f===ME)announceSmall('GRAND PREMIERE!');}}
    return 6;}};
// FAN SERVICE (alt ult): the crowd goes wild — heals 30 and pumps him up (faster + stronger) for 8 s
ALTULT.headliner={name:'FAN SERVICE',r:8,s(f){f.uEnd=1.1;f.poseKey='showcase';},u(f,t){atT(f,'c',.5,()=>{f.hp=Math.min(100,f.hp+30);f.powT=Math.max(f.powT||0,8);f.hasteT=Math.max(f.hasteT||0,8);f.auraC=HLG;
  for(let j=0;j<20;j++)burst(ADD,TMP2.set(f.pos.x+rand(-4,4),f.pos.y+rand(.5,3),f.pos.z+rand(-4,4)),2,{colors:[HLG,0xffffff,0xff6ab0],speed:2,up:3,life:.7,size:.25,size1:0,bright:2.2});
  if(typeof AU!=='undefined'&&AU.fanfare)sndHere(f,()=>AU.fanfare());if(f===ME)announceSmall('FAN SERVICE: +30 HP · FASTER · STRONGER');});return 10;}};

Object.assign(PFX,{oldguard(a,d,t){if(t>=2)d.slowT=Math.max(d.slowT||0,1);},hopstar(a,d,t){if(t>=2&&!a.onGround)d.vel.y-=8;},headliner(a,d,t){if(t>=2)d.vel.addScaledVector(a.fwd(),6);}});
Object.assign(PFX_DESC,{oldguard:'charged hits stagger and slow',hopstar:'charged air hits spike foes into the ground',headliner:'charged hits send foes flying'});
Object.assign(XMOVES,{
  oldguard:[['HAYMAKER','dash','metal','orb',['stun']],['TAKEDOWN','grab','earth','orb',['stun']]],
  hopstar:[['BEAT DROP','slam','sound','ring',['launch']],['HIGH NOTE','wave','sound','ring',['slow']]],
  headliner:[['STAR TURN','burst','light','ring',['push']],['SPOTLIGHT','beam','light','arrow',['stun']]]});

/* ---------- looks (all original designs) ---------- */
const _mhaPartsV=mhaParts;
mhaParts=function(h,X){const out=_mhaPartsV(h,X);const id=h.id;if(id!=='oldguard'&&id!=='hopstar'&&id!=='headliner')return out;const {M,head,spine,lF,rF,lS,rS}=X;
  const mat=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.6},o||{}));
  if(id==='oldguard'){ // brown bomber jacket collar, short-brim cap, white beard, steel knuckle plates
    const cap=M(new THREE.CylinderGeometry(.17,.18,.08,20),mat(0x3a3028));cap.position.set(0,.25,0);head.add(cap);const brim=M(new THREE.BoxGeometry(.24,.02,.12),mat(0x3a3028));brim.position.set(0,.22,.14);head.add(brim);
    const beard=M(new THREE.SphereGeometry(.12,14,10,0,Math.PI*2,Math.PI*.45,Math.PI*.55),mat(0xe8e4dc,{roughness:.95}));beard.position.set(0,.06,.07);head.add(beard);
    const col=M(new THREE.TorusGeometry(.17,.05,8,20),mat(0x6a4a2a,{roughness:.8}));col.rotation.x=Math.PI/2;col.position.set(0,.62,0);spine.add(col);
    [lF,rF].forEach(F=>{if(!F)return;const k=M(new THREE.BoxGeometry(.11,.035,.06),mat(0xc8ccd4,{metalness:.9,roughness:.25}));k.position.set(0,-.38,.05);F.add(k);});}
  if(id==='hopstar'){ // over-ear headphones with a glowing band, music-note hair clips, a short layered skirt
    const band=M(new THREE.TorusGeometry(.19,.018,8,24,Math.PI),new THREE.MeshBasicMaterial({color:HPA}));band.position.set(0,.14,0);head.add(band);
    [-1,1].forEach(s=>{const cup=M(new THREE.CylinderGeometry(.07,.07,.05,16),mat(HPC,{emissive:HPC,emissiveIntensity:.5}));cup.rotation.z=Math.PI/2;cup.position.set(s*.18,.12,0);head.add(cup);});
    const note=M(new THREE.SphereGeometry(.035,8,6),new THREE.MeshBasicMaterial({color:HPA}));note.position.set(.1,.27,.06);head.add(note);const stem=M(new THREE.BoxGeometry(.012,.09,.012),new THREE.MeshBasicMaterial({color:HPA}));stem.position.set(.13,.31,.06);head.add(stem);
    const sk=M(new THREE.CylinderGeometry(.22,.34,.22,18,1,true),mat(HPC,{side:THREE.DoubleSide}));sk.position.set(0,-.12,0);spine.add(sk);}
  if(id==='headliner'){ // gold-and-white showman: tinted shades, slicked crest, a long cape with a spotlight lining
    const sh=M(new THREE.BoxGeometry(.24,.05,.04),new THREE.MeshStandardMaterial({color:0x101014,metalness:.9,roughness:.1}));sh.position.set(0,.14,.155);head.add(sh);
    const crest=M(new THREE.SphereGeometry(.13,12,8),mat(0xf2d27a,{roughness:.4}));crest.scale.set(.8,.6,1.2);crest.position.set(0,.27,-.02);head.add(crest);
    const cape=M(new THREE.CylinderGeometry(.3,.5,1.2,18,1,true,Math.PI/2+.35,Math.PI-.7),mat(0xf4efe2,{side:THREE.DoubleSide}));cape.position.set(0,0,-.05);spine.add(cape);
    const lin=M(new THREE.CylinderGeometry(.29,.49,1.18,18,1,true,Math.PI/2+.4,Math.PI-.8),mat(HLG,{side:THREE.DoubleSide,emissive:HLG,emissiveIntensity:.3}));lin.position.set(0,0,-.04);spine.add(lin);
    [lS,rS].forEach(S=>{if(!S)return;const ep=M(new THREE.SphereGeometry(.1,12,8),mat(HLG,{metalness:.8,roughness:.3}));ep.scale.set(1,.55,1);ep.position.set(0,.04,0);S.add(ep);});}
  return out;};
;

/* ======================== FAITHFUL ======================== */
/* SIGNATURE TRAITS — always-on habits that make each inspired fighter fight like their inspiration.
   (Names and looks stay original; these are about HOW they fight.)
   SOLSTICE   right hand freezes, left hand burns: basic hits alternate chill and burn; sprinting skates on an ice trail
   PISTON     engines stall: after Recipro Extend or his ultimate the engines sputter (slowed for a moment); exhaust when sprinting
   SNARE      erasure stare: the foe he's looking at can't use specials — until his eyes dry out and he has to blink
   CRIMSON    knife and blood: basic hits make foes bleed and heal her a little; MASQUERADE disguises her as the victim
   LEGION     panic doubles: the first time he drops low, two copies burst out to cover him
   RECOIL     high-ground sniper: hits on foes well below her deal +30%
   SAWBACK    lizard grip: climbs walls much faster
   CUSHION    sink in: anyone who punches him while he absorbs gets stuck in his body for a moment
   CORROSA    acid skating: sprinting lays down a trail of acid that burns foes */
function heroIs(f,id){return f&&f.hero&&KIT(f.hero,'elem')===id;}
const TRAIT_DESC={solstice:'basic hits alternate freezing and burning · sprinting skates on ice',piston:'engines stall briefly after Recipro Extend / ultimate',
  snare:'the foe he stares at can\'t use specials — until he blinks',crimson:'basic hits draw blood (bleed + heal) · Masquerade disguises her',
  legion:'panic doubles when he first drops low',recoil:'+30% damage from high ground',sawback:'climbs walls fast',cushion:'attackers get stuck in him while absorbing',corrosa:'sprinting leaves burning acid'};

onEv('hit',(a,d,dmg,o)=>{if(!a||!d||a===d||d.dead||NET.role==='client')return;
  const basic=a.state==='attack';
  // SOLSTICE: right = ice, left = fire
  if(heroIs(a,'solstice')&&basic){a._side=(a._side||0)+1;const c=d.chest(new V3());
    if(a._side%2){d.slowT=Math.max(d.slowT||0,1.2);burst(ADD,c,10,{colors:[0xbfefff,0xffffff],speed:3,life:.35,size:.2,size1:0,bright:2});}
    else{burnOn(d,1.6,3);burst(ADD,c,10,{colors:[0xff6a1a,0xffd23f],speed:3,up:2,life:.35,size:.2,size1:0,bright:2.2});}}
  // CRIMSON: every cut draws blood
  if(heroIs(a,'crimson')&&basic){if(typeof dotOn==='function')dotOn(d,'bleed',2,2,a);a.hp=Math.min(100,a.hp+1.5);}
  // RECOIL: shooting down from a rooftop
  if(heroIs(a,'recoil')&&a.pos.y-d.pos.y>4&&dmg>0){d.hp-=dmg*.3;if(a===ME)announceSmall('HIGH GROUND +30%');if(d.hp<=0&&!d.dead){d.hp=0;killFighter(d,a,a.fwd());}}
  // CUSHION: punching him while he absorbs = stuck in his body
  if(heroIs(d,'cushion')&&d.absT>0&&!a.dead&&a.pos.distanceTo(d.pos)<3.2&&a.state!=='framed'){const v=new V3(a.pos.x-d.pos.x,0,a.pos.z-d.pos.z).normalize();
    a.pos.set(d.pos.x+v.x*1.05,a.pos.y,d.pos.z+v.z*1.05);a.vel.set(0,0,0);a.set('framed');a.framedT=.9;ring(a.chest(new V3()),0xffd23f,1.8,.3,false,2.4);
    if(a===ME||d===ME)announceSmall('STUCK IN THE CUSHION!');}
  // LEGION: panic copies
  if(heroIs(d,'legion')&&d.hp<30&&!d._panic&&typeof spawnClone==='function'){d._panic=1;const [fw,sd]=xBasis(d);[-1,1].forEach(s=>spawnClone(d,d.pos.x+sd.x*s*1.8,d.pos.z+sd.z*s*1.8,6));
    if(d===ME)announceSmall('PANIC DOUBLES!');}});
onEv('matchStart',()=>FS.forEach(f=>{f._panic=0;f.eyeT=0;f.blinkT=0;f.stallT=0;}));

/* SNARE: erasure stare + dry eyes */
const ERASE_MAX=3,BLINK=3;   // balance pass: was 5 s of stare / 1.6 s blink (≈75% uptime in a duel)
onEv('tick',dt=>{for(const f of FS){if(!heroIs(f,'snare')||f.dead||f.downed)continue;
  if(f.blinkT>0){f.blinkT-=dt;f.eyeT=0;if(f._gz){f._gz=null;}continue;}
  const ok=['idle','run','attack','block','air','special'].indexOf(f.state)>=0;let T=null;
  if(ok){const L=foes(f,12,null,.96);T=f.tgt&&L.indexOf(f.tgt)>=0?f.tgt:L[0]||null;}
  if(T){f.eyeT=(f.eyeT||0)+dt;T.eraseT=Math.max(T.eraseT||0,.25);
    if(f._gz!==T){f._gz=T;if(T===ME)announceSmall('YOUR POWER IS ERASED — GET OUT OF HIS SIGHT');else if(f===ME)announceSmall('ERASING '+T.name.toUpperCase());}
    if(Math.random()<dt*8)burst(ADD,TMP2.set(T.pos.x,T.pos.y+2.1,T.pos.z),1,{colors:[0xff2a2a,0xffffff],speed:.2,up:.4,life:.35,size:.16,size1:0,bright:2.2});
    if(f.eyeT>=ERASE_MAX){f.blinkT=BLINK;f._gz=null;if(f===ME)announceSmall('DRY EYES — BLINK!');if(T===ME)announceSmall('HE BLINKED — POWERS BACK!');}}
  else{f._gz=null;f.eyeT=Math.max(0,(f.eyeT||0)-dt*.8);}}});

/* PISTON: engine stall after the big bursts; exhaust while sprinting */
onEv('tick',dt=>{for(const f of FS){if(!heroIs(f,'piston')||f.dead)continue;
  const was=f._pst;f._pst=f.state;
  if(was!==f.state&&(was==='ult'||(was==='special'&&f._pVar==='chg'))){f.stallT=was==='ult'?1.6:1.2;f.slowT=Math.max(f.slowT||0,f.stallT);if(f===ME)announceSmall('ENGINE STALL');}
  if(f.state==='special')f._pVar=f.specVar;
  if(f.stallT>0){f.stallT-=dt;if(Math.random()<dt*14)burst(SMK,TMP2.set(f.pos.x+rand(-.3,.3),f.pos.y+.4,f.pos.z+rand(-.3,.3)),1,{colors:[0x4a4a50,0x2a2a2e],speed:.4,up:1.5,life:.7,size:.4,size1:.9});}
  else if(f.sprinting&&f.onGround&&Math.random()<dt*20)[f.rig.lK,f.rig.rK].forEach(q=>{if(!q)return;q.getWorldPosition(TMP2);burst(ADD,TMP2,1,{colors:[0xffb03a,0xff5a1f],speed:.6,life:.25,size:.22,size1:0,bright:2.2});});}});

/* SOLSTICE ice skating trail · CORROSA acid trail · SAWBACK fast climbing */
const _ftPhys=Fighter.prototype.physics;
Fighter.prototype.physics=function(dt,fr,grav){
  if(this.state==='climb'&&heroIs(this,'sawback'))this.vel.y=Math.max(this.vel.y,7.5);
  if(this.sprinting&&this.onGround&&!this.dead){
    if(heroIs(this,'solstice')&&Math.random()<dt*16)burst(ADD,TMP2.set(this.pos.x+rand(-.3,.3),this.pos.y+.08,this.pos.z+rand(-.3,.3)),1,{colors:[0xbfefff,0xffffff],speed:.2,life:.6,size:.35,size1:.1,bright:1.6});
    if(heroIs(this,'corrosa')){this._acT=(this._acT||0)-dt;if(Math.random()<dt*12)burst(ADD,TMP2.set(this.pos.x,this.pos.y+.1,this.pos.z),1,{colors:[0xb8ff3a,0x6aff2a],speed:.3,life:.4,size:.25,size1:0,bright:1.8});
      if(this._acT<=0&&NET.role!=='client'&&typeof acidAt==='function'){this._acT=.45;acidAt(this,this.pos.x,this.pos.z,1.2,3);}}}
  return _ftPhys.call(this,dt,fr,grav);};

/* CRIMSON: MASQUERADE also disguises her — the victim's colors and name for 12 s */
if(ALTULT.crimson){const A=ALTULT.crimson,_u=A.u;A.u=function(f,t){const r=_u.call(this,f,t);const T=f.vf.T;
  if(T&&!f.vf.dg&&f.stateT>.9){f.vf.dg=1;disguise(f,T,12);}return r;};}
function disguise(f,T,dur){undisguise(f);const mats=[];f.rig.root.traverse(o=>{if(!o.isMesh||!o.material||!o.material.color)return;if(!o.userData.dgOrig){o.userData.dgOrig=o.material;o.material=o.material.clone();}
  const c=o.material.color,l=(c.r+c.g+c.b)/3;o.material.color.setHex(l>.55?T.hero.accent:l>.25?T.hero.color:T.hero.suit);mats.push(o);});
  f.dg={meshes:mats,name:f.name,t:dur};f.name=T.name;burst(ADD,f.chest(new V3()),40,{colors:[T.hero.color,T.hero.accent,0xffffff],speed:6,life:.6,size:.3,size1:0,bright:2.4});
  if(f===ME)announceSmall('DISGUISED AS '+T.name.toUpperCase());}
function undisguise(f){if(!f.dg)return;f.dg.meshes.forEach(o=>{if(o.userData.dgOrig){o.material.dispose();o.material=o.userData.dgOrig;o.userData.dgOrig=null;}});f.name=f.dg.name;f.dg=null;}
onEv('tick',dt=>{for(const f of FS){if(!f.dg)continue;f.dg.t-=dt;if(f.dg.t<=0||f.dead)undisguise(f);}});
onEv('matchEnd',()=>FS.forEach(undisguise));

/* show the trait in the fighter select move list */
if(typeof movesHTML==='function'){const _mh=movesHTML;movesHTML=function(h){const s=_mh(h),d=TRAIT_DESC[KIT(h,'elem')];return d?s+`<br><b>TRAIT</b><i> ${d}</i>`:s;};}
;

/* ======================== ZANSHIN ======================== */
/* ZANSHIN — a spirit swordsman with a huge black greatsword that fires crescent waves of spirit energy.
   Original design (long black battle coat with a torn red-lined hem, silver hair, a jagged black greatsword);
   credited in credits.js as inspired by Ichigo Kurosaki from Bleach by Tite Kubo.
   FINAL RELEASE turns the greatsword into a slim black blade: he gets much faster, and every swing throws a crescent. */
Object.assign(SPNAME,{crescent:'CRESCENT FANG'});
Object.assign(HERO_SND,{zanshin:'blade'});
Object.assign(ULT_RANGE,{finalrelease:20});
Object.assign(SPECIAL_AI,{crescent:[3,20,.6]});
Object.assign(XSPK,{crescent:1});
Object.assign(DULT_OF,{zanshin:'vengeance'});
const ZC=0x1a0a10,ZR=0xff2a3a,ZW=0xfff0f0;

/* ---------- crescent waves ---------- */
const CRS=[];let crsGeo=null;
function crescent(f,dir,o){o=o||{};if(!crsGeo)crsGeo=new THREE.TorusGeometry(1,.16,6,28,Math.PI*.95);
  const s=o.size||1,g=new THREE.Group();
  const core=new THREE.Mesh(crsGeo,new THREE.MeshBasicMaterial({color:o.black?ZC:ZW,transparent:true,opacity:.95,depthWrite:false}));
  const glow=new THREE.Mesh(crsGeo,new THREE.MeshBasicMaterial({color:ZR,transparent:true,opacity:.7,blending:THREE.AdditiveBlending,depthWrite:false}));glow.scale.set(1.12,1.12,2.2);
  g.add(core);g.add(glow);g.scale.setScalar(1.6*s);const c=f.chest(new V3());g.position.copy(c).addScaledVector(dir,.8);g.position.y=c.y-.1;
  g.rotation.set(0,Math.atan2(dir.x,dir.z),0);g.rotateX(Math.PI/2);g.rotateZ(Math.PI*.025+(o.tilt||0));scene.add(g);
  CRS.push({f,g,dir:dir.clone(),sp:o.speed||34,life:o.life||.7,t:0,dmg:o.dmg||12,w:1.4*s,hs:new Set(),kb:o.kb||10});
  xSnd(f.pos,()=>{AU.whoosh(true);SND.blade.spec&&SND.blade.spec();});}
onEv('tick',dt=>{for(let i=CRS.length-1;i>=0;i--){const C=CRS[i];C.t+=dt;C.g.position.addScaledVector(C.dir,C.sp*dt);const k=C.t/C.life;
  C.g.children.forEach(m=>m.material.opacity=(m===C.g.children[0]?.95:.7)*(1-k*k));C.g.scale.multiplyScalar(1+dt*.6);
  if(Math.random()<.7)burst(ADD,C.g.position,2,{colors:[ZR,ZW],speed:1.2,life:.3,size:.3,size1:0,bright:2.2});
  if(NET.role!=='client'&&inMatch())for(const o of FS){if(o.dead||ally(o,C.f)||C.hs.has(o))continue;const dx=o.pos.x-C.g.position.x,dz=o.pos.z-C.g.position.z;
    if(Math.hypot(dx,dz)<C.w+.6&&Math.abs(o.pos.y+1-C.g.position.y)<2.2){C.hs.add(o);hitO(C.f,o,{dmg:C.dmg,kb:C.kb,up:6,launch:true,heavy:C.dmg>14,stun:.6});
      burst(ADD,o.chest(new V3()),18,{colors:[ZR,ZW],speed:6,life:.35,size:.25,size1:0,bright:2.4});}}
  if(k>=1||!inMatch()){scene.remove(C.g);C.g.children.forEach(m=>m.material.dispose());CRS.splice(i,1);}}});

/* CRESCENT FANG (1): one big swing that throws a crescent of spirit energy. HOLD to charge a bigger one. */
SPECIALS.crescent=function(f){const t=f.stateT,V=f.vf;
  once(f,.2,()=>{const T=tgtOf(f,26);if(T)faceTo(f,T);const rel=f.relT>0;crescent(f,f.fwd(),{dmg:rel?16:13,size:rel?1.1:1,black:rel,speed:rel?40:34});shake(.2,f.pos);});
  vpose(f,.2,'heavyw','slash');endAt(f,.55);return 10;};
SPECVAR.crescent={
  chg:['GREAT CRESCENT',(f,dt,k)=>{once(f,.28,()=>{const T=tgtOf(f,30);if(T)faceTo(f,T);crescent(f,f.fwd(),{dmg:16+12*k,size:1.4+.8*k,speed:38,life:.8,kb:14,black:f.relT>0});shake(.4+.2*k,f.pos);});
    vpose(f,.28,'heavyw','slash');endAt(f,.65);return 10;}],
  // FLASH STEP (2): vanish and reappear behind a foe with a cut (or dart forward if no one is close)
  alt:['FLASH STEP',f=>{once(f,.06,()=>{const T=tgtOf(f,14);burst(SMK,f.chest(new V3()),12,{colors:[0x1a1a22,0x3a0a12],speed:2,life:.35,size:.4,size1:.1});
      if(T){const d=xDirTo(f,T);f.pos.set(T.pos.x+d.x*1.3,T.pos.y,T.pos.z+d.z*1.3);faceTo(f,T);cutLine(T.chest(new V3()).add(new V3(-.9,.7,0)),T.chest(new V3()).add(new V3(.9,-.7,0)),ZR,.08,.35);
        hitO(f,T,{dmg:9,kb:6,up:4,stun:.6});}
      else{const fw=f.fwd();f.pos.x+=fw.x*8;f.pos.z+=fw.z*8;}
      f.invuln=Math.max(f.invuln,.25);burst(SMK,f.chest(new V3()),12,{colors:[0x1a1a22,0x3a0a12],speed:2,life:.35,size:.4,size1:.1});xSnd(f.pos,()=>AU.whoosh(false));});
    vpose(f,.06,'dash','slash');endAt(f,.35);return 10;}]};

/* FINAL RELEASE (ult): a pillar of black-red spirit, a giant black crescent, then 12 s released:
   the greatsword becomes a slim black blade, he's much faster, and every basic swing throws a crescent */
ULTX.finalrelease={r:20,s(f){f.vf.t0=null;f.uEnd=99;f.invuln=Math.max(f.invuln,2);f.poseKey='charge';},
  u(f,t){const V=f.vf;if(V.t0==null){V.t0=t;f.uEnd=t+1.7;}const r=t-V.t0;
    if(r<.9){f.poseKey='charge';if(Math.random()<.9)burst(ADD,TMP2.set(f.pos.x+rand(-.6,.6),f.pos.y+rand(0,3),f.pos.z+rand(-.6,.6)),2,{colors:[ZR,ZC,ZW],speed:1,up:6,life:.5,size:.4,size1:0,bright:2.4});}
    atT(f,'rel',V.t0+.9,()=>{const c=f.chest(new V3());ring(c,ZR,8,.5,false,2.8);ring(new V3(f.pos.x,f.pos.y+.2,f.pos.z),ZC,9,.5,true,2);shake(.6,c);xSnd(c,()=>AU.boom(true));
      setRelease(f,12);if(f===ME)announceSmall('FINAL RELEASE');});
    atT(f,'big',V.t0+1.2,()=>{const T=tgtOf(f,30);if(T)faceTo(f,T);crescent(f,f.fwd(),{dmg:30,size:2.6,speed:42,life:.9,kb:18,black:true});shake(.7,f.pos);f.poseKey='slash';});
    if(r>1.2)f.poseKey='slash';return 10;}};
function zBlades(f){if(!f.rig)return null;if(f.rig.zB!==undefined)return f.rig.zB;let big=null,slim=null;f.rig.root.traverse(o=>{if(o.userData.zBig)big=o;if(o.userData.zSlim)slim=o;});f.rig.zB=big&&slim?{big,slim}:null;return f.rig.zB;}
function setRelease(f,dur){f.relT=dur;f.hasteT=Math.max(f.hasteT||0,dur);f.powT=Math.max(f.powT||0,dur);f.auraC=ZR;const B=zBlades(f);if(B){B.big.visible=false;B.slim.visible=true;}}
onEv('tick',dt=>{for(const f of FS){if(!(f.relT>0))continue;f.relT-=dt;if(f.relT<=0||f.dead){f.relT=0;const B=zBlades(f);if(B){B.big.visible=true;B.slim.visible=false;}}}});
onEv('matchEnd',()=>FS.forEach(f=>{if(f.relT>0){f.relT=0;const B=zBlades(f);if(B){B.big.visible=true;B.slim.visible=false;}}}));
// released: each basic swing throws a small crescent (host decides; at most one every .3 s)
const _zAtk=Fighter.prototype.attack;
Fighter.prototype.attack=function(k){const r=_zAtk.apply(this,arguments);if(this.relT>0&&heroIs(this,'zanshin')&&NET.role!=='client'&&!(this._zc>game.time)){this._zc=game.time+.3;const f=this;
  setTimeout(()=>{if(inMatch()&&!f.dead)crescent(f,f.fwd(),{dmg:7,size:.7,speed:36,life:.5,kb:7,black:true});},120);}return r;};
// INNER BEAST (alt ult): 8 s of fury — tougher, harder-hitting, and every hit heals him
ALTULT.zanshin={name:'INNER BEAST',r:8,s(f){f.uEnd=1;f.poseKey='charge';},u(f,t){atT(f,'b',.5,()=>{f.beastT=8;f.powT=Math.max(f.powT||0,8);f.armorT=Math.max(f.armorT||0,8);f.auraC=0xff2a3a;
  ring(f.chest(new V3()),ZR,5,.5,false,2.8);shake(.4,f.pos);xSnd(f.pos,()=>AU.boom(false));if(f===ME)announceSmall('INNER BEAST: TOUGHER · STRONGER · HITS HEAL');});return 10;}};
onEv('hit',(a,d,dmg)=>{if(a&&a.beastT>0&&!a.dead&&dmg>0)a.hp=Math.min(100,a.hp+dmg*.35);});
onEv('tick',dt=>{for(const f of FS)if(f.beastT>0)f.beastT-=dt;});
Object.assign(PFX,{zanshin(a,d,t){if(t>=2&&NET.role!=='client')setTimeout(()=>{if(inMatch()&&!a.dead)crescent(a,a.fwd(),{dmg:6,size:.6,speed:34,life:.4,kb:6,black:a.relT>0});},60);}});
Object.assign(PFX_DESC,{zanshin:'charged hits throw a small crescent'});
Object.assign(XMOVES,{zanshin:[['BLADE RUSH','dash','blade','blade',['pierce']],['SKY SPLITTER','slam','blade','blade',['launch']]]});
if(typeof TRAIT_DESC!=='undefined')TRAIT_DESC.zanshin='Final Release: faster, and every swing throws a crescent';

/* ---------- look: black battle coat, torn red-lined hem, silver hair, jagged greatsword on the back (original) ---------- */
const _mhaPartsZ=mhaParts;
mhaParts=function(h,X){const out=_mhaPartsZ(h,X);if(h.id!=='zanshin')return out;const {M,head,spine}=X;
  const coat=new THREE.MeshStandardMaterial({color:0x0e0c10,roughness:.85,side:THREE.FrontSide}),lin=new THREE.MeshStandardMaterial({color:0x3a060c,roughness:.8,side:THREE.BackSide}),
    blk=new THREE.MeshStandardMaterial({color:0x101014,metalness:.85,roughness:.3}),edge=new THREE.MeshStandardMaterial({color:0xe8e8f0,metalness:.95,roughness:.15}),
    grip=new THREE.MeshStandardMaterial({color:0x3a0a12,roughness:.7});
  const hair=M(new THREE.SphereGeometry(.17,12,8),new THREE.MeshStandardMaterial({color:0xd8d8e0,roughness:.6}));hair.scale.set(1,.55,1.05);hair.position.set(0,.24,-.01);head.add(hair);
  const tail=M(new THREE.CylinderGeometry(.28,.5,1.3,18,1,true,Math.PI/2+.3,Math.PI-.6),coat);tail.position.set(0,-.3,-.02);spine.add(tail);
  const tl=M(new THREE.CylinderGeometry(.275,.49,1.28,18,1,true,Math.PI/2+.32,Math.PI-.64),lin);tl.position.set(0,-.3,-.01);spine.add(tl);
  for(let k=0;k<7;k++){const s=M(new THREE.BoxGeometry(.1,rand(.12,.3),.01),coat);const a=Math.PI/2+.45+k*.32;s.position.set(Math.sin(a)*.5,-.98,Math.cos(a)*.5);s.rotation.y=a;spine.add(s);}
  // the greatsword: wide black blade with a jagged spine and a silver edge
  const big=new THREE.Group();const bl=M(new THREE.BoxGeometry(.3,1.35,.03),blk);bl.position.y=.68;big.add(bl);const eg=M(new THREE.BoxGeometry(.04,1.35,.035),edge);eg.position.set(.15,.68,0);big.add(eg);
  for(let k=0;k<5;k++){const tooth=M(new THREE.ConeGeometry(.05,.12,4),blk);tooth.rotation.z=Math.PI/2;tooth.position.set(-.17,.25+k*.24,0);big.add(tooth);}
  const hd=M(new THREE.CylinderGeometry(.03,.03,.32,8),grip);hd.position.y=-.14;big.add(hd);const gd=M(new THREE.BoxGeometry(.36,.05,.06),blk);gd.position.y=.02;big.add(gd);
  big.position.set(.05,.15,-.24);big.rotation.z=.5;spine.add(big);
  // the released blade: slim, all black, red glow along the edge
  const slim=new THREE.Group();const sb=M(new THREE.BoxGeometry(.07,1.25,.02),blk);sb.position.y=.63;slim.add(sb);const se=M(new THREE.BoxGeometry(.015,1.25,.025),new THREE.MeshBasicMaterial({color:ZR}));se.position.set(.035,.63,0);slim.add(se);
  const sh=M(new THREE.CylinderGeometry(.025,.025,.28,8),grip);sh.position.y=-.12;slim.add(sh);slim.position.set(.05,.15,-.24);slim.rotation.z=.5;slim.visible=false;spine.add(slim);
  big.userData.zBig=1;slim.userData.zSlim=1;return out;};
;
