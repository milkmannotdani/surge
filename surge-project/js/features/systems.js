/* ======================== SURGE ======================== */
/* SURGE EVENTS — (OFF: SURGE_RANDOM=false) every so often in a battle royale or arena match, the whole map got a 20-second twist.
   LOW GRAVITY · POWER SWAP · OVERCHARGE · METEOR SHOWER · GOLD RUSH
   The host (or the offline game) picks the event; clients get it through netEvent({k:'surge'}).
   To add an event: add an entry to SURGE_EV with name/col/desc and any of start/tick/end. */
const SURGE={ev:null,t:0,next:0,dur:20,warn:0,pending:null,orbs:[],mT:0,meteors:[]};
const SURGE_EV={
  lowgrav:{name:'LOW GRAVITY',col:'#9ad8ff',desc:'Jumps go sky-high. Fights move to the rooftops!'},
  swap:{name:'POWER SWAP',col:'#ff9af0',desc:'Everyone borrows a random power for 20 s.',
    start(){if(NET.role==='client')return;for(const f of FS){if(f.dead)continue;const L=STEALABLE.filter(s=>s!==f.hero.special);f.stolen=pick(L);f.stolenT=SURGE.dur;
      burst(ADD,f.chest(new V3()),24,{colors:[0xff9af0,0xffffff],speed:5,life:.5,size:.25,size1:0,bright:2.2});if(f===ME)announceSmall('YOUR SPECIAL IS NOW '+(SPNAME[f.stolen]||f.stolen).toUpperCase());}}},
  overcharge:{name:'OVERCHARGE',col:'#ffe03a',desc:'Cooldowns fly by and ultimates charge fast.',
    tick(dt){for(const f of FS){if(f.dead)continue;f.specCD=Math.max(0,(f.specCD||0)-dt*1.5);if(f.xcd)f.xcd=f.xcd.map(c=>Math.max(0,c-dt*1.5));if(NET.role!=='client')f.meter=Math.min(100,f.meter+dt*4);
      if(Math.random()<dt*3&&nearCam(f.pos,50))burst(ADD,TMP2.set(f.pos.x+rand(-.4,.4),f.pos.y+rand(.2,1.8),f.pos.z+rand(-.4,.4)),1,{colors:[0xffe03a,0xffffff],speed:.6,up:2,life:.4,size:.2,size1:0,bright:2});}}},
  meteors:{name:'METEOR SHOWER',col:'#ff7a20',desc:'Watch the ground for red circles!',
    tick(dt){if(NET.role==='client')return;SURGE.mT-=dt;if(SURGE.mT>0)return;SURGE.mT=.45;const L=FS.filter(f=>!f.dead&&!f.dormant);if(!L.length)return;
      const f=pick(L),x=f.pos.x+rand(-7,7),z=f.pos.z+rand(-7,7);surgeMeteor(x,z);netEvent({k:'surgeM',x,z});}},
  gold:{name:'GOLD RUSH',col:'#ffd23f',desc:'Grab the golden orbs for meter and health!',
    start(){if(NET.role==='client')return;const L=FS.filter(f=>!f.dead);const P=[];for(let i=0;i<14;i++){const f=pick(L);if(!f)break;P.push([f.pos.x+rand(-12,12),f.pos.z+rand(-12,12)]);}
      surgeGold(P);netEvent({k:'surgeG',p:P});},
    tick(dt){for(const o of SURGE.orbs){if(!o.m.visible)continue;o.m.position.y=o.y+1+Math.sin(game.time*3+o.x)*.25;o.m.rotation.y+=dt*2;
      if(NET.role==='client')continue;for(const f of FS){if(f.dead||f.dormant)continue;if(Math.hypot(f.pos.x-o.x,f.pos.z-o.z)<1.4&&Math.abs(f.pos.y-o.y)<2.5){surgeTake(o.i,f);netEvent({k:'surgeT',i:o.i,f:f.id});break;}}}},
    end(){SURGE.orbs.forEach(o=>scene.remove(o.m));SURGE.orbs.length=0;}}};
const SURGE_KEYS=Object.keys(SURGE_EV);

// random SURGE EVENTS are switched off (removed by request); the code stays so they could come back as an option
const SURGE_RANDOM=false;
function surgeOn(){return SURGE_RANDOM&&!game.story&&!game.practice&&game.rules!=='raid'&&!PR.on;}

/* ---------- meteors ---------- */
const mtrGeo=new THREE.DodecahedronGeometry(.9,0),mtrMat=new THREE.MeshStandardMaterial({color:0x3a2a20,emissive:0xff5a10,emissiveIntensity:1.4,flatShading:true});
function surgeMeteor(x,z){const y=floorAt(x,z,60);const warn=new THREE.Mesh(new THREE.RingGeometry(1.6,2.2,32),new THREE.MeshBasicMaterial({color:0xff3a1a,transparent:true,opacity:.8,side:THREE.DoubleSide,depthWrite:false}));
  warn.rotation.x=-Math.PI/2;warn.position.set(x,y+.06,z);scene.add(warn);const rock=new THREE.Mesh(mtrGeo,mtrMat);rock.position.set(x+14,y+45,z+6);scene.add(rock);
  SURGE.meteors.push({x,z,y,t:0,warn,rock});}
function surgeMeteorTick(dt){for(let i=SURGE.meteors.length-1;i>=0;i--){const m=SURGE.meteors[i];m.t+=dt;const k=Math.min(1,m.t/1.2);
  m.rock.position.set(m.x+14*(1-k),m.y+45*(1-k)+.5,m.z+6*(1-k));m.rock.rotation.x+=dt*6;m.warn.material.opacity=.4+.4*Math.sin(m.t*20);m.warn.scale.setScalar(1-k*.4);
  if(Math.random()<.6&&nearCam(m.rock.position,90))burst(ADD,m.rock.position,2,{colors:[0xff7a20,0xffd23f],speed:1,life:.4,size:.5,size1:0,bright:2});
  if(m.t>=1.2||!inMatch()){SURGE.meteors.splice(i,1);scene.remove(m.warn);scene.remove(m.rock);m.warn.geometry.dispose();if(!inMatch())continue;
    const p=new V3(m.x,m.y+.5,m.z);explosion(p,2.6,[0xff7a20,0xffc24a,0xff3b10]);shake(.35,p);if(typeof crater==='function')crater(m.x,m.z,1.6);xSnd(p,()=>AU.boom(false));
    if(NET.role!=='client')for(const f of FS){if(f.dead||f.dormant||f.invuln>0)continue;const d=Math.hypot(f.pos.x-m.x,f.pos.z-m.z);if(d<2.6&&Math.abs(f.pos.y-m.y)<3){
      f.hp-=16*DMG_SCALE*(f.take||1);const dir=new V3(f.pos.x-m.x,0,f.pos.z-m.z).normalize();f.vel.set(dir.x*9,12,dir.z*9);f.onGround=false;
      if(f.hp<=0&&!f.dead){f.hp=0;killFighter(f,null,dir);}else if(f===ME)announceSmall('HIT BY A METEOR!');}}}}}

/* ---------- gold orbs ---------- */
const goldGeo=new THREE.OctahedronGeometry(.45,0),goldMat=new THREE.MeshStandardMaterial({color:0xffd23f,emissive:0xffa21a,emissiveIntensity:1.6,metalness:.8,roughness:.2});
function surgeGold(P){P.forEach((p,i)=>{const y=floorAt(p[0],p[1],60);const m=new THREE.Mesh(goldGeo,goldMat);m.position.set(p[0],y+1,p[1]);scene.add(m);SURGE.orbs.push({i,x:p[0],z:p[1],y,m});
  ring(new V3(p[0],y+.2,p[1]),0xffd23f,1.6,.4,true,2);});}
function surgeTake(i,f){const o=SURGE.orbs.find(q=>q.i===i);if(!o||!o.m.visible)return;o.m.visible=false;const c=o.m.position.clone();
  burst(ADD,c,24,{colors:[0xffd23f,0xffffff],speed:5,life:.45,size:.25,size1:0,bright:2.4});ring(c,0xffd23f,2,.3,false,2.4);xSnd(c,()=>AU.levelUp&&AU.levelUp());
  if(f&&NET.role!=='client'){f.meter=Math.min(100,f.meter+25);f.hp=Math.min(100,f.hp+10);}if(f===ME)announceSmall('GOLD! +25 METER · +10 HP');}

/* ---------- HUD chip ---------- */
function surgeChip(){let e=$('surgeChip');if(!e){e=document.createElement('div');e.id='surgeChip';document.body.appendChild(e);}return e;}
function surgeHUD(){const e=surgeChip();if(!inMatch()||(!SURGE.ev&&!SURGE.pending)){e.style.display='none';return;}e.style.display='';
  if(SURGE.ev){const E=SURGE_EV[SURGE.ev];e.style.setProperty('--c',E.col);e.innerHTML=`<i>SURGE EVENT</i><b>${E.name}</b><span>${Math.ceil(SURGE.t)}s</span>`;}
  else{const E=SURGE_EV[SURGE.pending];e.style.setProperty('--c',E.col);e.innerHTML=`<i>SURGE INCOMING</i><b>${E.name}</b><span>${Math.ceil(SURGE.warn)}…</span>`;}}

/* ---------- flow ---------- */
function surgeWarn(key){SURGE.pending=key;SURGE.warn=3;const E=SURGE_EV[key];announceSmall('SURGE INCOMING: '+E.name+' — '+E.desc);AU.sting&&AU.sting();}
function surgeStart(key,dur){const E=SURGE_EV[key];if(!E)return;surgeEnd();SURGE.pending=null;SURGE.ev=key;SURGE.t=dur||SURGE.dur;SURGE.mT=.6;
  announce(E.name,E.col);if(E.start)E.start();if(typeof AU!=='undefined'&&AU.fanfare)AU.fanfare();}
function surgeEnd(){const E=SURGE.ev&&SURGE_EV[SURGE.ev];if(E&&E.end)E.end();if(SURGE.ev==='swap')FS.forEach(f=>{if(f.stolenT>0&&NET.role!=='client')f.stolenT=Math.min(f.stolenT,.1);});SURGE.ev=null;}
onEv('net:surgeW',e=>surgeWarn(e.e));
onEv('net:surge',e=>surgeStart(e.e,e.t));
onEv('net:surgeEnd',()=>surgeEnd());
onEv('net:surgeM',e=>surgeMeteor(e.x,e.z));
onEv('net:surgeG',e=>surgeGold(e.p));
onEv('net:surgeT',e=>surgeTake(e.i,FS.find(f=>f.id===e.f)));
onEv('matchStart',()=>{surgeEnd();SURGE.pending=null;SURGE.next=35;SURGE.last=null;SURGE.meteors.forEach(m=>{scene.remove(m.warn);scene.remove(m.rock);});SURGE.meteors.length=0;});
onEv('matchEnd',()=>{surgeEnd();SURGE.pending=null;surgeHUD();});
onEv('tick',dt=>{surgeMeteorTick(dt);
  if(SURGE.ev){const E=SURGE_EV[SURGE.ev];if(E.tick&&game.phase==='fight')E.tick(dt);SURGE.t-=dt;if(SURGE.t<=0&&NET.role!=='client'){surgeEnd();netEvent({k:'surgeEnd'});announceSmall('SURGE OVER');}}
  if(SURGE.pending){SURGE.warn-=dt;if(SURGE.warn<=0&&NET.role!=='client'){const k=SURGE.pending;surgeStart(k);netEvent({k:'surge',e:k,t:SURGE.dur});}}
  if(NET.role!=='client'&&game.phase==='fight'&&surgeOn()&&!SURGE.ev&&!SURGE.pending&&SET.surgeEv!==false){SURGE.next-=dt;
    if(SURGE.next<=0){SURGE.next=50;const k=pick(SURGE_KEYS.filter(x=>x!==SURGE.last));SURGE.last=k;surgeWarn(k);netEvent({k:'surgeW',e:k});}}
  surgeHUD();});
// low gravity: give back most of the fall speed gravity took this frame
const _surgePhys=Fighter.prototype.physics;
Fighter.prototype.physics=function(dt,fr,grav){if(SURGE.ev==='lowgrav'&&grav&&!this.onGround)this.vel.y+=(this.state==='fly'?26:30)*.62*dt;return _surgePhys.call(this,dt,fr,grav);};
;

/* ======================== CREDITS ======================== */
/* CREDITS + little nods to My Hero Academia (by Kōhei Horikoshi).
   SURGE is an unofficial, fan-made game. Its fighters, story and designs are original; some are inspired by
   characters from My Hero Academia (Kōhei Horikoshi, published by Shueisha) and Jujutsu Kaisen (Gege Akutami, Shueisha).
   The nods: the CREDITS screen, "Inspired by" notes on fighters, Musutafu street signs, a Plus Ultra comeback call-out,
   loading/title tips, and a couple of bot names. */
const VIG_SRC='My Hero Academia: Vigilantes by Hideyuki Furuhashi & Betten Court (based on Kōhei Horikoshi\'s series)';
const INSPIRED_SRC={hollow:'Apex Legends by Respawn Entertainment',zanshin:'Bleach by Tite Kubo',torrent:'Jujutsu Kaisen by Gege Akutami',oldguard:VIG_SRC,hopstar:VIG_SRC,headliner:VIG_SRC,skitter:'My Hero Academia: Vigilantes by Hideyuki Furuhashi & Betten Court (based on Kōhei Horikoshi\'s series)'};
const INSPIRED={solstice:'Shoto Todoroki',piston:'Tenya Iida',snare:'Shota Aizawa (Eraser Head)',marble:'Mr. Compress',legion:'Twice',recoil:'Lady Nagant',
  crimson:'Himiko Toga',sawback:'Spinner',resect:'Overhaul',cushion:'Fat Gum',corrosa:'Mina Ashido',verdict:'Stain (the Hero Killer)',decree:'Star and Stripe',skitter:'Koichi Haimawari (The Crawler)',oldguard:'Knuckleduster',hopstar:'Pop☆Step (Kazuho Haneyama)',headliner:'Captain Celebrity',zanshin:'Ichigo Kurosaki',torrent:'Ryu Ishigori',hollow:'Revenant',heir:'Izuku Midoriya (Deku)'};
// "Inspired by" note under a fighter's description
const _previewHeroC=previewHero;
previewHero=function(i){_previewHeroC(i);const h=heroAt(i),d=$('pvDesc');if(!d||!h||!INSPIRED[h.id])return;
  const n=document.createElement('div');n.className='insp';n.textContent=`Inspired by ${INSPIRED[h.id]} from ${INSPIRED_SRC[h.id]||'My Hero Academia by Kōhei Horikoshi'}`;d.appendChild(n);};
// the credits screen
function showCredits(){showScreen('credits');}
$('bCredits').onclick=()=>{AU.init();AU.ui();showCredits();};$('crBack').onclick=()=>{AU.ui();showScreen('title');};
// Plus Ultra: win a match on 15 HP or less
onEv('win',w=>{if(w&&ME&&ally(w,ME)&&!ME.dead&&ME.hp<=15&&!game.practice)setTimeout(()=>{announce('PLUS ULTRA!','#ffd23f');announceSmall('YOU WENT BEYOND YOUR LIMITS · A NOD TO MY HERO ACADEMIA');},900);});
// title tip line that rotates through a few nods
const NODS=['"Plus Ultra" — the motto of a certain hero academy. Go beyond!','The Hero License Exam mission is a tribute to My Hero Academia.','Win on 15 HP or less for a little surprise.',
  'Some fighters are inspired by My Hero Academia by Kōhei Horikoshi — see CREDITS.','The city in this game borrows its street signs from Musutafu.'];
let nodI=Math.floor(Math.random()*NODS.length);function nodTick(){const e=$('nodTip');if(e){e.textContent=NODS[nodI%NODS.length];nodI++;}}nodTick();setInterval(nodTick,7000);
// a couple of bot names
BOTN.push('PlusUltra','Musutafu Kid');
;

/* ======================== KILLCAM ======================== */
/* KILL CAM · SPECTATE · MATCH RECAP
   When you're knocked out: a ~3 s slow-motion orbit around whoever got you (letterboxed), then a recap card,
   then spectating — cycle who you watch with ◀ ▶ (or the ← → keys).
   The recap (also shown when the match ends): place, KOs, damage dealt / taken, best combo, your nemesis, time survived.
   Stats are tracked for everyone (exact on the host / offline; on clients, damage dealt by others isn't known). */
const RC={st:{},start:0,died:0,shown:false};
function rcS(id){return RC.st[id]||(RC.st[id]={dmg:0,taken:0,best:0,kos:0,by:{}});}
onEv('matchStart',()=>{RC.st={};RC.start=game.time;RC.died=0;RC.shown=false;KC.on=false;kcUI(false);rcHide();FS.forEach(f=>{f._lhp=f.hp;f._cmb=null;});});
onEv('hit',(a,d,dmg)=>{if(!a||!d||a===d||!(dmg>0))return;const A=rcS(a.id),D=rcS(d.id);A.dmg+=dmg;D.by[a.id]=(D.by[a.id]||0)+dmg;
  const c=a._cmb;if(c&&c.d===d&&game.time-c.t<1){c.n++;c.t=game.time;}else a._cmb={d,n:1,t:game.time};A.best=Math.max(A.best,a._cmb.n);});
onEv('kill',(d,a)=>{if(a&&a!==d)rcS(a.id).kos++;});
// damage taken works everywhere (from health drops)
onEv('tick',()=>{for(const f of FS){if(f._lhp!=null&&f.hp<f._lhp)rcS(f.id).taken+=f._lhp-f.hp;f._lhp=f.hp;}
  if(ME&&ME.dead&&!RC.died&&inMatch()){RC.died=game.time;if(!isArena()&&game.rules!=='raid'&&!game.story)startKillCam();}
  if(ME&&!ME.dead&&RC.died&&isArena())RC.died=0;
  if(game.phase==='over'&&!RC.shown&&ME){RC.shown=true;setTimeout(()=>{if(game.phase==='over')rcShow();},1800);}});

/* ---------- kill cam ---------- */
const KC={on:false,t:0,k:null,a0:0};
function startKillCam(){const k=ME.lastHitBy&&ME.lastHitBy!==ME&&!ME.lastHitBy.dead?ME.lastHitBy:(game.specF&&game.specF!==ME?game.specF:null);
  KC.on=true;KC.t=0;KC.k=k;KC.p=ME.pos.clone();KC.a0=k?Math.atan2(k.pos.x-ME.pos.x,k.pos.z-ME.pos.z)+Math.PI*.75:0;
  if(NET.role==='off')game.slowT=Math.max(game.slowT||0,1.1);
  kcUI(true,k?`KO'd by <b style="color:${k.hero.css}">${esc(k.name)}</b> · ${esc(k.hero.name)}`:'Knocked out');}
function kcUI(on,txt){let e=$('kcam');if(!e){e=document.createElement('div');e.id='kcam';e.innerHTML='<div class="kcb t"></div><div class="kcb b"></div><div class="kct"><i>KILL CAM</i><span></span></div>';document.body.appendChild(e);}
  e.classList.toggle('on',!!on);if(txt)e.querySelector('span').innerHTML=txt;}
onEv('frame',dt=>{if(!KC.on)return;KC.t+=dt;if(KC.t>3||!inMatch()){KC.on=false;kcUI(false);if(inMatch()&&game.phase!=='over')rcShow(true);}});
const _kcCam=updateCamera;
updateCamera=function(dt){_kcCam(dt);if(!KC.on)return;const f=KC.k&&!KC.k.dead?KC.k:null,c=f?f.pos:KC.p,ang=KC.a0+KC.t*.8;
  const tgt=TMP2.set(c.x+Math.sin(ang)*4.8,c.y+1.8+Math.sin(KC.t)*.3,c.z+Math.cos(ang)*4.8);camera.position.lerp(tgt,Math.min(1,dt*6));camera.lookAt(c.x,c.y+1.2,c.z);};

/* ---------- spectate cycling ---------- */
function specCycle(d){const L=aliveList().filter(f=>f!==ME);if(!L.length)return;const i=L.indexOf(game.specF);game.specF=L[((i<0?0:i+d)%L.length+L.length)%L.length];if(AU.ui)AU.ui();}
(function(){const s=$('spec');if(!s||$('specPrev'))return;const p=document.createElement('button'),n=document.createElement('button');p.className=n.className='btn ghost';p.id='specPrev';n.id='specNext';
  p.textContent='◀';n.textContent='▶';p.onclick=()=>specCycle(-1);n.onclick=()=>specCycle(1);s.insertBefore(p,s.firstChild);s.appendChild(n);})();
addEventListener('keydown',e=>{if(!inMatch()||!ME||!ME.dead||KC.on)return;if(e.code==='ArrowLeft')specCycle(-1);if(e.code==='ArrowRight')specCycle(1);});

/* ---------- recap card ---------- */
function rcShow(dead){if(!ME)return;const S=rcS(ME.id);let nem=null,nd=0;for(const id in S.by)if(S.by[id]>nd){nd=S.by[id];nem=FS.find(f=>f.id===+id);}
  const alive=Math.round(((RC.died||game.time)-RC.start));const pl=ME.place||(ME.dead?'—':1);
  let e=$('recap');if(!e){e=document.createElement('div');e.id='recap';document.body.appendChild(e);}
  const row=(k,v)=>`<div><span>${k}</span><b>${v}</b></div>`;
  e.innerHTML=`<h4>MATCH RECAP<em>${esc(ME.hero.name)}</em></h4>`+row('PLACE','#'+pl)+row('KOs',S.kos||ME.kills||0)+(S.dmg>0||NET.role!=='client'?row('DAMAGE DEALT',Math.round(S.dmg)):'')+row('DAMAGE TAKEN',Math.round(S.taken))+
    (S.best>1?row('BEST COMBO',S.best+' hits'):'')+(nem?row('NEMESIS',`<span style="color:${nem.hero.css}">${esc(nem.name)}</span> (${Math.round(nd)} dmg)`):'')+row('SURVIVED',Math.floor(alive/60)+':'+String(alive%60).padStart(2,'0'))+
    (typeof rcExtra==='function'?rcExtra():'')+`<button class="btn ghost" id="rcClose">${dead?'KEEP WATCHING':'CLOSE'}</button>`;
  e.classList.add('on');$('rcClose').onclick=rcHide;emitEv('recap',S);}
function rcHide(){const e=$('recap');if(e)e.classList.remove('on');}
onEv('matchEnd',()=>{rcHide();KC.on=false;kcUI(false);});
;

/* ======================== ACHIEVE ======================== */
/* ACHIEVEMENTS · RANKED · FIGHTER MASTERY  (new tabs on the PROGRESS screen)
   ACHIEVEMENTS  ~30 badges, unlocked with a toast. Add one: push {id,n:'NAME',d:'description'} to ACH and call achGive(id) somewhere.
   RANKED        every battle royale (not story/practice) moves your Rank Points by placement and KOs.
                 Tiers: ROOKIE → SIDEKICK → PRO → ACE → LEGEND → SYMBOL. A new season starts each month (RP halves).
   MASTERY       XP per fighter: titles at levels 3 (ADEPT), 6 (EXPERT), 10 (MASTER); level 7+ adds a gold ring to their
                 ultimate opening; MASTER shows a gold title next to your name in matches. */
const ACH=[
  ['first','FIRST BLOOD','Get your first KO'],['ko10','BRAWLER','10 KOs'],['ko100','HEADHUNTER','100 KOs'],['ko500','LEGEND OF THE STREETS','500 KOs'],
  ['win1','PLUS ULTRA','Win a battle royale'],['win10','REGULAR HERO','Win 10 battle royales'],['win50','SYMBOL OF VICTORY','Win 50 battle royales'],
  ['noult','NO SHORTCUTS','Win without using your ultimate'],['clutch','BY A THREAD','Win with under 15 HP'],['fresh','UNTOUCHABLE','Win with over 75 HP'],
  ['combo10','COMBO KING','Land a 10-hit combo'],['dmg1k','HEAVY HITTER','Deal 1,000 damage in one match'],['ko5','RAMPAGE','5 KOs in one match'],
  ['car','CAR TOSS','KO someone with a thrown car'],['meteor','DUCK AND COVER','Survive a Meteor Shower'],['gold','GOLD DIGGER','Grab 5 gold orbs in one match'],
  ['clip1','DIRECTOR','Save your first clip'],['clip10','HIGHLIGHT REEL','Save 10 clips'],['train','LAST STOP','Get hit by the train'],
  ['awaken','TRANSFORMED','Switch into your second mode'],['teamup','TEAM PLAYER','Pull off a team-up'],['civ','RESCUER','Save 10 civilians'],
  ['share','GOING VIRAL','Share or download a clip'],['roster10','VERSATILE','Win with 10 different fighters'],['roster','FULL ROSTER','Play every fighter'],
  ['law','THE LAW','Lay down a law as Decree'],['erase','NOT ON MY WATCH','Erase a power for 5 s as Snare'],['wall','STRAIGHT UP','Glide up a 30 m wall as Skitter'],
  ['rankpro','GOING PRO','Reach PRO rank'],['master','MASTER','Reach mastery 10 with any fighter']].map(([id,n,d])=>({id,n,d}));
const ACHS=(()=>{try{return JSON.parse(store.get('surge.ach')||'{}');}catch(e){return {};}})();ACHS.u=ACHS.u||{};ACHS.c=ACHS.c||{};
function achSave(){store.set('surge.ach',JSON.stringify(ACHS));}
function achGive(id){if(ACHS.u[id]||game.practice)return;const A=ACH.find(a=>a.id===id);if(!A)return;ACHS.u[id]=Date.now();achSave();
  const e=document.createElement('div');e.className='achpop';e.innerHTML=`<i>ACHIEVEMENT UNLOCKED</i><b>${A.n}</b><span>${A.d}</span>`;document.body.appendChild(e);setTimeout(()=>e.remove(),4200);
  if(AU.levelUp)AU.levelUp();}
function achAdd(k,n){ACHS.c[k]=(ACHS.c[k]||0)+(n||1);achSave();return ACHS.c[k];}
const real=()=>inMatch()&&!game.practice&&!game.story;

/* ---------- tracking ---------- */
const AM={};onEv('matchStart',()=>{AM.ult=false;AM.kos=0;AM.gold=0;AM.carT=0;AM.ended=false;AM.mapk=game.mapK||'city';if(ME&&real()){const L=ACHS.c.played||{};L[ME.hero.id]=1;ACHS.c.played=L;achSave();if(Object.keys(L).length>=HEROES.length)achGive('roster');}});
onEv('ult',f=>{if(f===ME)AM.ult=true;});
onEv('kill',(d,a)=>{if(!real()||!ME)return;if(a===ME&&d!==ME){AM.kos++;const n=achAdd('kos');achGive('first');if(n>=10)achGive('ko10');if(n>=100)achGive('ko100');if(n>=500)achGive('ko500');if(AM.kos>=5)achGive('ko5');if(game.time-AM.carT<3)achGive('car');}});
onEv('carMe',()=>{AM.carT=game.time;});
onEv('modeMe',()=>achGive('awaken'));onEv('teamupMe',()=>achGive('teamup'));onEv('civSaved',()=>{if(achAdd('civ')>=10)achGive('civ');});
onEv('recap',S=>{if(S.best>=10)achGive('combo10');if(S.dmg>=1000)achGive('dmg1k');});
onEv('tick',dt=>{if(!ME||!real())return;
  if(typeof SURGE!=='undefined'){if(SURGE.ev==='meteors'){AM.met=true;}else if(AM.met){AM.met=false;if(!ME.dead)achGive('meteor');}
}
  if(ME.glideOn&&ME.pos.y>30)achGive('wall');
  if(heroIs(ME,'snare')&&ME.eyeT>=5)achGive('erase');
  if(ME.trainT>game.time&&!AM.tr){AM.tr=1;achGive('train');}});
if(typeof surgeTake==='function'){const _st=surgeTake;surgeTake=function(i,f){const r=_st.apply(this,arguments);if(f===ME&&real()){AM.gold++;if(AM.gold>=5)achGive('gold');}return r;};}
if(typeof giveOrder==='function'){const _go=giveOrder;giveOrder=function(f,k){const r=_go.apply(this,arguments);if(f===ME&&k==='law')achGive('law');return r;};}

/* ---------- end of match: wins, rank, mastery ---------- */
function matchDone(){if(AM.ended||!ME||!real())return;AM.ended=true;const won=game.winner&&ally(game.winner,ME),S=typeof rcS==='function'?rcS(ME.id):{dmg:0,kos:0};
  if(won){const n=achAdd('wins');achGive('win1');if(n>=10)achGive('win10');if(n>=50)achGive('win50');if(!AM.ult)achGive('noult');if(ME.hp<15)achGive('clutch');if(ME.hp>75)achGive('fresh');
    const W=ACHS.c.wonWith||{};W[ME.hero.id]=1;ACHS.c.wonWith=W;achSave();
    if(Object.keys(W).length>=10)achGive('roster10');}
  if(game.rules==='br')rankApply(won);masteryApply(won,S);}
onEv('tick',()=>{if(game.phase==='over')matchDone();if(ME&&ME.dead&&RC.died&&game.rules==='br'&&!game.story&&game.time-RC.died>.5)matchDone();});

/* ranked */
const TIERS=[['ROOKIE',0,'#9aa4b4'],['SIDEKICK',150,'#5ad8a0'],['PRO',350,'#3a9aff'],['ACE',650,'#b06aff'],['LEGEND',1000,'#ffb03a'],['SYMBOL',1500,'#ff3a4a']];
const RANK=(()=>{try{return JSON.parse(store.get('surge.rank')||'{}');}catch(e){return {};}})();
function seasonId(){const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1);}
function rankSeason(){if(RANK.season!==seasonId()){if(RANK.season)RANK.rp=Math.floor((RANK.rp||0)*.5);RANK.season=seasonId();RANK.best=RANK.rp||0;store.set('surge.rank',JSON.stringify(RANK));}}
function tierOf(rp){let t=TIERS[0];for(const T of TIERS)if(rp>=T[1])t=T;return t;}
function rankApply(won){rankSeason();const N=Math.max(2,FS.length),pl=won?1:(ME.place||N),k=AM.kos;
  let d=Math.round((N-pl)/(N-1)*40-12)+k*5+(won?15:0);const before=RANK.rp||0;RANK.rp=Math.max(0,before+d);RANK.best=Math.max(RANK.best||0,RANK.rp);RANK.last=RANK.rp-before;
  store.set('surge.rank',JSON.stringify(RANK));const t0=tierOf(before),t1=tierOf(RANK.rp);if(t1!==t0&&RANK.rp>before)setTimeout(()=>announce('RANK UP: '+t1[0],t1[2]),2500);
  if(RANK.rp>=350)achGive('rankpro');}
/* mastery */
const MAST=(()=>{try{return JSON.parse(store.get('surge.mastery')||'{}');}catch(e){return {};}})();
const MLV=[0,100,250,450,700,1000,1400,1900,2500,3200];
function mLevel(id){const x=MAST[id]||0;let l=1;MLV.forEach((v,i)=>{if(x>=v)l=i+1;});return l;}
function mTitle(l){return l>=10?'MASTER':l>=6?'EXPERT':l>=3?'ADEPT':'';}
function masteryApply(won,S){const id=ME.hero.id,l0=mLevel(id);const gain=20+15*AM.kos+(won?60:0)+Math.floor((S.dmg||0)/20);MAST[id]=(MAST[id]||0)+gain;MAST._last={id,gain};store.set('surge.mastery',JSON.stringify(MAST));
  const l1=mLevel(id);if(l1>l0)setTimeout(()=>announce(ME.hero.name+' MASTERY '+l1+(mTitle(l1)?' · '+mTitle(l1):''),ME.hero.css),3200);if(l1>=10)achGive('master');}
// shown in the recap
function rcExtra(){let s='';if(!real()&&!(game.phase==='over'))return s;rankSeason();const t=tierOf(RANK.rp||0);
  s+=`<div><span>RANK</span><b style="color:${t[2]}">${t[0]} · ${RANK.rp||0} RP${RANK.last!=null&&AM.ended?` (${RANK.last>=0?'+':''}${RANK.last})`:''}</b></div>`;
  if(ME){const l=mLevel(ME.hero.id);s+=`<div><span>MASTERY</span><b>LV ${l}${mTitle(l)?' · '+mTitle(l):''}${MAST._last&&MAST._last.id===ME.hero.id&&AM.ended?' (+'+MAST._last.gain+' XP)':''}</b></div>`;}return s;}
// mastery 7+: gold ring on the ultimate opening · MASTER: gold title next to your name
onEv('ult',f=>{if(f===ME&&mLevel(f.hero.id)>=7)setTimeout(()=>{if(!f.dead)ring(f.chest(new V3()),0xffd23f,4,.4,false,2.8);},300);});
onEv('matchStart',()=>{if(!ME)return;const l=mLevel(ME.hero.id),t=mTitle(l);if(t&&$('meName'))$('meName').innerHTML+=` <span class="mtitle ${l>=10?'gold':''}">${t}</span>`;});
// fighter select: mastery tag
const _acPv=previewHero;previewHero=function(i){const r=_acPv.apply(this,arguments);try{const h=heroAt(i),l=mLevel(h.id),T=$('pvTags2');if(T&&!(i>=CUST0))T.innerHTML+=`<span class="tag o">MASTERY ${l}${mTitle(l)?' · '+mTitle(l):''}</span>`;}catch(e){}return r;};

/* ---------- progress screen tabs ---------- */
const _acProg=showProgress;
showProgress=function(tab){const want=tab||PG.tab||'ch',mine=['ach','rank','mas'].indexOf(want)>=0;_acProg.call(this,mine?'ch':want);PG.tab=want;
  const T=$('pgTabs');T.innerHTML=[['ch','CHALLENGES'],['sp','SEASON PASS'],['sk','SKILLS'],['ach','ACHIEVEMENTS'],['rank','RANKED'],['mas','MASTERY']].map(([k,n])=>`<button class="chip ${want===k?'on':''}" data-t="${k}">${n}</button>`).join('');
  [...T.children].forEach(b=>b.onclick=()=>{AU.ui();showProgress(b.dataset.t);});if(!mine)return;const B=$('pgBody');
  if(want==='ach'){const n=ACH.filter(a=>ACHS.u[a.id]).length;B.innerHTML=`<div class="seth">${n} / ${ACH.length} UNLOCKED</div><div class="achgrid">${ACH.map(a=>`<div class="ach ${ACHS.u[a.id]?'got':''}"><b>${ACHS.u[a.id]?'★ ':''}${a.n}</b><span>${a.d}</span></div>`).join('')}</div>`;}
  if(want==='rank'){rankSeason();const rp=RANK.rp||0,t=tierOf(rp),i=TIERS.indexOf(t),nx=TIERS[i+1];
    B.innerHTML=`<div class="sph"><b style="color:${t[2]}">${t[0]}</b> · ${rp} RP · SEASON ${RANK.season}<div class="chb big"><i style="width:${nx?Math.min(100,(rp-t[1])/(nx[1]-t[1])*100):100}%;background:${t[2]}"></i></div><span>${nx?(nx[1]-rp)+' RP TO '+nx[0]:'TOP TIER!'} · season best ${RANK.best||rp} RP</span></div>
      <div class="ranktiers">${TIERS.map(T=>`<div class="${rp>=T[1]?'got':''}" style="--c:${T[2]}"><b>${T[0]}</b><span>${T[1]} RP</span></div>`).join('')}</div>
      <div class="mdnote">Every battle royale counts: better placements and KOs earn RP, early knockouts cost a little. A new season starts each month and your RP is halved.</div>`;}
  if(want==='mas'){const L=HEROES.map(h=>({h,l:mLevel(h.id),x:MAST[h.id]||0})).sort((a,b)=>b.x-a.x);
    B.innerHTML=`<div class="mdnote">Mastery XP comes from playing a fighter: KOs, damage and wins. LV 3 ADEPT · LV 6 EXPERT · LV 7 gold ultimate ring · LV 10 MASTER (gold title in matches).</div><div class="mastgrid">${L.map(({h,l,x})=>{const nx=MLV[l]||null,pv=MLV[l-1];
      return `<div class="mast"><b style="color:${h.css}">${h.name}</b><span>LV ${l}${mTitle(l)?' · '+mTitle(l):''}</span><div class="chb"><i style="width:${nx?(x-pv)/(nx-pv)*100:100}%"></i></div></div>`;}).join('')}</div>`;}};
;

/* ======================== ACCESS ======================== */
/* ACCESSIBILITY (Settings → ACCESSIBILITY)
   COLORBLIND MODE  re-maps the game picture's colors so reds/greens (or blues/yellows) stay distinguishable
   BIGGER TEXT      scales up the HUD, menus and pop-ups
   REDUCE FLASHING  no full-screen flashes, softer light bursts, less shake, no lightning; strong flashes are dimmed */
(function(){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('width','0');svg.setAttribute('height','0');svg.style.position='absolute';
  // daltonization-style matrices: shift the lost channel's information into channels the viewer can still tell apart
  const M={deut:'0.625 0.375 0 0 0  0.7 0.3 0 0 0  0 0.3 0.7 0 0  0 0 0 1 0',prot:'0.567 0.433 0 0 0  0.558 0.442 0 0 0  0 0.242 0.758 0 0  0 0 0 1 0',trit:'0.95 0.05 0 0 0  0 0.433 0.567 0 0  0 0.475 0.525 0 0  0 0 0 1 0'};
  const C={deut:'1.25 -.25 0 0 0  -.2 1.2 0 0 0  .3 -.3 1 0 0  0 0 0 1 0',prot:'1.3 -.3 0 0 0  -.25 1.25 0 0 0  .35 -.35 1 0 0  0 0 0 1 0',trit:'1 0 0 0 0  0 1.2 -.2 0 0  .25 -.25 1 0 0  0 0 0 1 0'};
  svg.innerHTML='<defs>'+Object.keys(M).map(k=>`<filter id="cb-${k}" color-interpolation-filters="linearRGB"><feColorMatrix type="matrix" values="${C[k]}"/></filter>`).join('')+'</defs>';document.body.appendChild(svg);})();
function applyAccess(){const cv=renderer.domElement;cv.style.filter=SET.cbMode&&SET.cbMode!=='off'?`url(#cb-${SET.cbMode})`:'';
  document.body.classList.toggle('bigtext',!!SET.bigText);document.body.classList.toggle('calm',!!SET.calm);}
const _acApply=applySettings;applySettings=function(){const r=_acApply.apply(this,arguments);try{applyAccess();}catch(e){}return r;};applyAccess();
// reduce flashing: screen flashes off, light bursts dimmed, shake capped, lightning skipped
const _acFlash=screenFlash;screenFlash=function(o,p){if(SET.calm)return;return _acFlash.apply(this,arguments);};
if(typeof flashLight==='function'){const _acFL=flashLight;flashLight=function(p,c,i){return _acFL.call(this,p,c,SET.calm?(i||1)*.3:i);};}
const _acShake=shake;shake=function(a,p){return _acShake.call(this,SET.calm?Math.min(a,.15):a,p);};
;

/* ======================== TUTORIAL ======================== */
/* TUTORIAL — TUTORIAL button on the title screen. Runs in the training room with dummies.
   Each step waits until you actually do the thing: move, double jump, dash, light combo, heavy, block, special,
   extra moves, ultimate, break out, switch mode. SKIP moves on, EXIT leaves. Edit TUTL_STEPS to change the lessons. */
const TUT={on:false,i:0,acc:0,p0:null,hits:0};
const TUTL_STEPS=[
  {t:'MOVE',d:'Move around with <b>WASD</b> (or the left stick). Look around with the mouse.',start(){TUT.p0=ME.pos.clone();},ok(){return ME.pos.distanceTo(TUT.p0)>8;}},
  {t:'DOUBLE JUMP',d:'Press <b>SPACE</b> to jump — press it again in the air to jump a second time.',ok(){return !!ME.dj||ME.pos.y>3.2;}},
  {t:'DASH',d:'Press <b>SHIFT</b> to dash. You\'re briefly untouchable while dashing.',ok(){return ME.state==='dash'||!!ME.glideOn;}},
  {t:'LIGHT COMBO',d:'Walk up to a dummy and <b>left-click</b> (or <b>J</b>) three times for a combo.',start(){TUT.hits=0;},ok(){return TUT.hits>=3;}},
  {t:'HEAVY HIT',d:'<b>Right-click</b> (or <b>K</b>) for a slower, stronger heavy hit. Heavies and combo finishers trigger your power hits.',start(){TUT.hv=0;},ok(){return TUT.hv>0;}},
  {t:'BLOCK',d:'Hold <b>F</b> to block for a second. Blocking takes much less damage — but guard breaks get through.',start(){TUT.acc=0;},ok(dt){if(ME.state==='block'||ME.state==='bstun')TUT.acc+=dt;return TUT.acc>1;}},
  {t:'SPECIAL',d:'Press <b>1</b> for your special. Hold it to charge a stronger version; press <b>2</b> for its alternate.',ok(){return ME.state==='special';}},
  {t:'EXTRA MOVES',d:'Press <b>3</b> or <b>4</b> for your two extra moves.',ok(){return ME.state==='special'&&ME.xmOn||(ME.xcd&&(ME.xcd[0]>0||ME.xcd[1]>0));}},
  {t:'ULTIMATE',d:'Your ultimate fills as you fight — here it\'s full. Press <b>Q</b>! (Hold back or be in the air for your alternate ultimate.)',start(){ME.meter=100;},ok(){return ME.state==='ult';}},
  {t:'BREAK OUT',d:'Taking hits fills your <b>BREAK</b> bar. When it\'s full and you\'re being combo\'d, press <b>SHIFT</b> to burst out. Try it now!',
    start(){TUT.bt=0;},ok(dt){TUT.bt-=dt;if(TUT.bt<=0&&ME.state!=='hit'){TUT.bt=1.2;ME.brk=100;const d=FS.find(f=>f!==ME&&!f.dead);if(d)hitO(d,ME,{dmg:1,kb:1,stun:1.4});}return ME.brk<50&&TUT.bt<1.1;}},
  {t:'SWITCH MODE',d:'Every fighter has a second <b>MODE</b> with new specials, extra moves, punches, ultimate and look. Press <b>5</b> to switch, and again to switch back.',start(){TUT.aw=false;ME._formCD=0;},ok(){return TUT.aw;}},
  {t:'YOU\'RE READY!',d:'That\'s everything. Battle royale: be the last one standing while the zone closes in. Good luck — go beyond!',ok(){return false;},last:true}];
onEv('modeMe',()=>{if(TUT.on)TUT.aw=true;});
onEv('hit',(a,d)=>{if(TUT.on&&a===ME)TUT.hits++;});
function startTutorial(){TUT.wait=false;if(typeof startPractice!=='function')return;PR.count=2;PR.look='dummy';PR.act='stand';startPractice();TUT.on=true;TUT.i=0;tutStep();
  $('prac').classList.remove('on');}
function tutStep(){const S=TUTL_STEPS[TUT.i];if(!S)return tutEnd();if(S.start)try{S.start();}catch(e){}
  let e=$('tutBox');if(!e){e=document.createElement('div');e.id='tutBox';document.body.appendChild(e);}
  e.innerHTML=`<div class="tdots">${TUTL_STEPS.map((s,i)=>`<i class="${i<TUT.i?'d':i===TUT.i?'c':''}"></i>`).join('')}</div><i class="tn">STEP ${TUT.i+1} / ${TUTL_STEPS.length}</i><b>${S.t}</b><span>${S.d}</span>
    <div class="tbtn">${S.last?'<button class="btn" id="tutDone">FINISH</button>':'<button class="btn ghost" id="tutSkip">SKIP</button>'}<button class="btn ghost" id="tutExit">EXIT</button></div>`;
  e.classList.add('on');const sk=$('tutSkip'),dn=$('tutDone');if(sk)sk.onclick=()=>{TUT.i++;tutStep();};if(dn)dn.onclick=tutEnd;$('tutExit').onclick=tutEnd;}
function tutEnd(){TUT.on=false;const e=$('tutBox');if(e)e.classList.remove('on');store.set('surge.tutDone','1');if(inMatch()&&typeof leaveToTitle==='function')leaveToTitle();}
onEv('tick',dt=>{if(!TUT.on)return;if(!ME||!PR.on){TUT.on=false;const e=$('tutBox');if(e)e.classList.remove('on');return;}
  if(ME.intent&&(ME.intent.heavy||ME.bufH>0))TUT.hv=(TUT.hv||0)+1;
  const S=TUTL_STEPS[TUT.i];if(TUT.wait||!S||S.last)return;
  if(S.ok(dt)){TUT.wait=true;if(AU.levelUp)AU.levelUp();announceSmall('✔ '+S.t);setTimeout(()=>{TUT.wait=false;if(TUT.on){TUT.i++;tutStep();}},700);}});
(function(){const c=$('bCreate');if(c&&!$('bTutorial')){const b=document.createElement('button');b.className='chip tb2';b.id='bTutorial';b.textContent='TUTORIAL';b.onclick=()=>{AU.ui&&AU.ui();startTutorial();};c.parentNode.insertBefore(b,c);}})();
// first launch: point new players at it
setTimeout(()=>{if(!store.get('surge.tutDone')&&!inMatch()){const b=$('bTutorial');if(b)b.classList.add('pulse');}},1500);
;

/* ======================== ANTITEAM ======================== */
/* ANTI-TEAMING — the Truce Meter (online solo matches only; bots and offline play are never affected).
   The host watches every pair of real players. The meter for a pair fills ONLY while the two:
     • stay within 16 m of each other,  • never hurt each other,  • and both damage the same third player.
   Hurting each other drains it hard. Each time it fills, the pair gets a strike:
     STRIKE 1  MARKED    — a red TEAMING tag shows them through walls to everyone, plus a warning
     STRIKE 2  WEAKENED  — they deal 30% less damage for 40 s
     STRIKE 3  DESTROYED — both explode, are eliminated, and lose ALL saved progress
                           (skins, pets, points, levels, season pass, skills, missions, story, training, created fighters)
   Safeguard: before wiping, each player's own game double-checks that it really saw them spend a long time
   next to that same player this match — a host alone can't trigger a wipe on someone it never saw teaming.
   Strikes fade after 90 s without cooperating. Settings, keybinds and your name are never erased. */
const TRUCE={pairs:{},hitLog:{},near:{},R:16,FILL:4,FADE:90,CONFIRM:45};
const PROGRESS_KEYS=['surge.inv','surge.points','surge.prog','surge.meta','surge.mis','surge.story','surge.vstory','surge.train','surge.customs','surge.hero','surge.armor','surge.ach','surge.rank','surge.mastery'];
const isHuman=f=>f&&!f.isBot&&!f.dummy&&!f.raidBoss;
function truceOn(){return (NET.role==='host'||window.__truceTest)&&inMatch()&&!game.story&&!game.practice&&game.rules!=='raid';}
const pairKey=(a,b)=>a.id<b.id?a.id+':'+b.id:b.id+':'+a.id;

onEv('matchStart',()=>{TRUCE.pairs={};TRUCE.hitLog={};TRUCE.near={};FS.forEach(f=>{f.teamMark=0;f.teamWeak=0;});truceTag();
  if(NET.role&&NET.role!=='off'&&!game.story&&game.rules!=='raid')setTimeout(()=>announceSmall('SOLO MATCH: TEAMING IS DETECTED — 3 STRIKES AND YOU\'RE DESTROYED AND LOSE ALL PROGRESS'),3000);});

// record who damaged whom; betrayal between a pair drains their meter
onEv('hit',(a,d,dmg)=>{if(!a||!d||a===d||!(dmg>0))return;(TRUCE.hitLog[a.id]||(TRUCE.hitLog[a.id]={}))[d.id]=game.time;
  const P=TRUCE.pairs[pairKey(a,d)];if(P){P.m=Math.max(0,P.m-60);P.betray=game.time;}});

let truceAcc=0;
onEv('tick',dt=>{
  // every player's own game keeps its own record of time spent near each other player (used to confirm a wipe)
  if(ME&&!ME.dead&&inMatch())for(const o of FS){if(o===ME||o.dead)continue;if(Math.hypot(o.pos.x-ME.pos.x,o.pos.z-ME.pos.z)<TRUCE.R)TRUCE.near[o.id]=(TRUCE.near[o.id]||0)+dt;}
  if(!truceOn())return;truceAcc+=dt;if(truceAcc<.25)return;const st=truceAcc;truceAcc=0;
  const H=FS.filter(f=>isHuman(f)&&!f.dead&&!f.dormant);
  for(let i=0;i<H.length;i++)for(let j=i+1;j<H.length;j++){const a=H[i],b=H[j];if(ally(a,b))continue;const k=pairKey(a,b);const P=TRUCE.pairs[k]||(TRUCE.pairs[k]={m:0,s:0,last:game.time});
    const near=Math.hypot(a.pos.x-b.pos.x,a.pos.z-b.pos.z)<TRUCE.R;const LA=TRUCE.hitLog[a.id]||{},LB=TRUCE.hitLog[b.id]||{};
    let coop=false;if(near&&!(game.time-(P.betray||-99)<10))for(const v in LA){if(+v===a.id||+v===b.id)continue;if(game.time-LA[v]<6&&LB[v]&&game.time-LB[v]<6){coop=true;break;}}
    if(coop){P.m+=st*TRUCE.FILL;P.last=game.time;}else P.m=Math.max(0,P.m-st*(near?.5:3));
    if(P.s>0&&game.time-P.last>TRUCE.FADE){P.s--;P.last=game.time;truceStage(a,b,P.s,true);}
    if(P.m>=100){P.m=0;P.s++;truceStage(a,b,P.s);}}});

function truceStage(a,b,s,fade){const msg={k:'truce',a:a.id,b:b.id,s,fade:!!fade};if(NET.role==='host')netEvent(msg);applyTruce(msg);}
onEv('net:truce',e=>applyTruce(e));
function applyTruce(e){const a=FS.find(f=>f.id===e.a),b=FS.find(f=>f.id===e.b);if(!a||!b)return;const pair=[a,b];
  if(e.fade){pair.forEach(f=>{f.teamMark=Math.min(f.teamMark||0,e.s);if(e.s<2)f.teamWeak=0;});truceTag();return;}
  const meIn=pair.indexOf(ME)>=0,other=pair.find(f=>f!==ME);
  if(e.s===1){pair.forEach(f=>f.teamMark=1);truceTag();
    if(meIn)announce('TEAMING DETECTED','#ff3a3a'),setTimeout(()=>announceSmall('STRIKE 1/3 with '+other.name.toUpperCase()+' — FIGHT EACH OTHER OR SPLIT UP. STRIKE 3 ERASES ALL YOUR PROGRESS.'),900);
    else announceSmall(a.name.toUpperCase()+' & '+b.name.toUpperCase()+' ARE TEAMING — THEY\'RE MARKED');}
  if(e.s===2){pair.forEach(f=>{f.teamMark=2;f.teamWeak=40;});truceTag();
    if(meIn)announce('STRIKE 2/3 — WEAKENED','#ff3a3a'),setTimeout(()=>announceSmall('ONE MORE STRIKE WITH '+other.name.toUpperCase()+' AND YOU EXPLODE AND LOSE EVERYTHING'),900);}
  if(e.s>=3){pair.forEach(f=>destroyTeamer(f));announceSmall(a.name.toUpperCase()+' & '+b.name.toUpperCase()+' WERE DESTROYED FOR TEAMING');
    if(meIn)wipeIfConfirmed(other);}}

// weakened teamers deal 30% less damage
onEv('tick',dt=>{for(const f of FS)if(f.teamWeak>0){f.teamWeak-=dt;if(f.teamWeak<=0)f.teamWeak=0;}});
const _atHit=applyHit;applyHit=function(att,def,o){if(att&&att.teamWeak>0&&o&&o.dmg){o=Object.assign({},o);o.dmg*=.7;}return _atHit(att,def,o);};

function destroyTeamer(f){if(!f||f.dead)return;const c=f.chest(new V3());explosion(c,4,[0xff3a1a,0xffd23f,0xffffff]);ring(c,0xff3a3a,8,.5,false,2.8);shake(.8,c);xSnd(c,()=>AU.boom(true));
  if(NET.role!=='client'){f.hp=0;killFighter(f,null,new V3(0,1,0));}}

function wipeIfConfirmed(other){const seen=TRUCE.near[other&&other.id]||0;
  if(seen<TRUCE.CONFIRM){announceSmall('ELIMINATED — but your game didn\'t see enough teaming to erase progress');return;}
  PROGRESS_KEYS.forEach(k=>{try{localStorage.removeItem(k);}catch(e){}});
  let e=$('teamWipe');if(!e){e=document.createElement('div');e.id='teamWipe';document.body.appendChild(e);}
  e.innerHTML='<b>DESTROYED FOR TEAMING</b><span>You teamed up in a solo match three times. All your progress — skins, pets, points, levels, season pass, skills, missions and story — has been erased.</span><i>Restarting…</i>';
  if(!window.__noReload)setTimeout(()=>location.reload(),5000);}

// the red TEAMING tag: shows through walls above marked players
const TEAMTAGS=[];
function truceTag(){TEAMTAGS.forEach(t=>{if(t.s.parent)t.s.parent.remove(t.s);});TEAMTAGS.length=0;
  for(const f of FS){if(!f.teamMark)continue;const m=new THREE.SpriteMaterial({map:fxTextTex(f.teamMark>=2?'TEAMING ×2':'TEAMING',0xff3a3a),transparent:true,depthTest:false,depthWrite:false});
    const s=new THREE.Sprite(m);s.scale.set(3.2,.8,1);s.renderOrder=999;scene.add(s);TEAMTAGS.push({f,s});}}
onEv('tick',()=>{for(const t of TEAMTAGS){if(t.f.dead||!t.f.teamMark){t.s.visible=false;continue;}t.s.visible=true;t.s.position.set(t.f.pos.x,t.f.pos.y+3.1+Math.sin(game.time*4)*.08,t.f.pos.z);}});
onEv('matchEnd',()=>{FS.forEach(f=>{f.teamMark=0;f.teamWeak=0;});truceTag();});
;

/* ======================== STABILITY ======================== */
/* STABILITY — keeps the game running when something goes wrong.
   1. A fighter whose update throws is reset to a safe state (instead of throwing every frame and freezing the match).
   2. Any other error inside a frame is caught, logged once, and the scene is still drawn.
   3. When a match ends, each fighter's meshes, materials and textures are freed on the GPU
      (before, every match leaked ~200 geometries — after many matches the tab could run out of memory and crash).
   4. If the browser drops the WebGL context (GPU reset / out of memory), a clear "click to reload" message appears.
   Recent errors are kept in window.__errs (and localStorage 'surge.errors') to help track bugs down. */
window.__errs=[];
function logErr(where,e){const msg=where+': '+(e&&e.message||e);if(__errs.some(x=>x.msg===msg)){return;}
  __errs.push({msg,stack:String(e&&e.stack||'').slice(0,500),t:new Date().toISOString()});console.error('[SURGE]',msg,e);
  try{localStorage.setItem('surge.errors',JSON.stringify(__errs.slice(-20)));}catch(_){}}

// 1. per-fighter guard
const _stUpd=Fighter.prototype.update;
Fighter.prototype.update=function(dt){try{return _stUpd.call(this,dt);}catch(e){logErr('fighter '+(this.hero&&this.hero.id)+' in '+this.state,e);
  try{this.vf={};this.stolen=null;this.framedT=0;this.xHold=null;if(this.rig&&this.rig.root)this.rig.root.scale.setScalar(this.hero.scale||1);
    this.set(this.onGround?'idle':'air');if(!isFinite(this.pos.x)||!isFinite(this.pos.y)||!isFinite(this.pos.z))this.pos.set(0,5,0);if(!isFinite(this.vel.x+this.vel.y+this.vel.z))this.vel.set(0,0,0);}catch(_){}}};

// 2. frame guard
const _stStep=step;
step=function(r){try{return _stStep(r);}catch(e){logErr('frame',e);try{if(r&&!window.__norender)renderer.render(scene,camera);}catch(_){}}};

// 3. free GPU memory for a fighter's model when it is removed
function freeObj(root){if(!root)return;root.traverse(o=>{if(o.geometry&&o.geometry.dispose)o.geometry.dispose();
  const M=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];M.forEach(m=>{if(!m||!m.dispose)return;for(const k in m){const v=m[k];if(v&&v.isTexture&&!v.__keep)v.dispose();}m.dispose();});});}
const _stDisp=Fighter.prototype.dispose;
Fighter.prototype.dispose=function(){const root=this.rig&&this.rig.root;try{_stDisp.call(this);}catch(e){logErr('dispose',e);}try{freeObj(root);}catch(e){logErr('free',e);}};

// 4. lost graphics context
renderer.domElement.addEventListener('webglcontextlost',()=>{setTimeout(()=>{if(!window.__ctxLost)return;let e=$('ctxLost');if(!e){e=document.createElement('div');e.id='ctxLost';
  e.innerHTML='<b>GRAPHICS RESET</b><span>Your browser reset the 3D graphics (usually low GPU memory). Click to reload the game.</span>';e.onclick=()=>location.reload();document.body.appendChild(e);}},1500);},false);
renderer.domElement.addEventListener('webglcontextrestored',()=>{window.__ctxLost=false;const e=$('ctxLost');if(e)e.remove();},false);
;
