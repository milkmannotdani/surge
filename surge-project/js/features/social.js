/* ======================== SOCIAL ======================== */
/* EMOTES (B: wheel), VICTORY POSES (shop), QUICK CHAT (T), PINGS (G / middle mouse) and VOICE LINES.
   Emotes and poses are bought in the shop (or earned from the season pass). Everything here is seen by
   everyone in an online match (sent with netSay). Voice lines use the browser's speech voice (Settings to turn off). */
const EMOTES={wave:{n:'Wave',p:0,ic:'👋'},cheer:{n:'Cheer',p:0,ic:'🙌'},bow:{n:'Bow',p:120,ic:'🙇'},flex:{n:'Flex',p:200,ic:'💪'},
  dance:{n:'Victory Dance',p:300,ic:'🕺'},salute:{n:'Hero Salute',p:150,ic:'🫡'},taunt:{n:'Come At Me',p:200,ic:'👉'},laugh:{n:'Villain Laugh',p:250,ic:'😈'}};
const VPOSES={classic:{n:'Classic',p:0,ic:'🏆'},power:{n:'Power Stance',p:200,ic:'⚡'},hover:{n:'Hero Landing',p:300,ic:'🦸'},salute:{n:'Salute',p:150,ic:'🫡'},
  thinker:{n:'Unbothered',p:250,ic:'😎'},dance:{n:'Dance It Out',p:350,ic:'🕺'}};
const QCHAT=['HELP!','TEAM-UP NOW!','THANKS!','ON MY WAY!','ENEMY HERE!','FALL BACK!','NICE ONE!','PLUS ULTRA!'];
const _ownsS=owns;owns=function(k){if(k==='emote:wave'||k==='emote:cheer'||k==='pose:classic')return true;return _ownsS(k);};
if(!INV.eq.pose)INV.eq.pose='classic';
/* poses as functions of time */
function emotePose(id,t){const B=b_({}),S=Math.sin(t*8),s2=Math.sin(t*4);
  switch(id){
    case 'wave':return b_({rSx:-2.7,rSz:-.35+S*.35,rE:-.5,hd:.05,lSx:-.15,lSz:.18});
    case 'cheer':return b_({lSx:-2.9,rSx:-2.9,lSz:.4,rSz:-.4,hy:Math.abs(s2)*.12,lK:Math.abs(s2)*.4,rK:Math.abs(s2)*.4,hd:-.15});
    case 'bow':return b_({sx:.75,hd:.35,lSx:.2,rSx:.2,lE:-.3,rE:-.3});
    case 'flex':return b_({lSx:-1.5,rSx:-1.5,lSz:1.3,rSz:-1.3,lE:-2.2,rE:-2.2,sy:s2*.15,hd:-.1});
    case 'dance':case 'pose_dance':return b_({sz:s2*.25,hy:Math.abs(S)*.08,lSx:-1.4+S*.8,rSx:-1.4-S*.8,lE:-1.6,rE:-1.6,lHx:S*.4,rHx:-S*.4,lK:.3+Math.max(0,S)*.6,rK:.3+Math.max(0,-S)*.6,hd:s2*.2});
    case 'salute':case 'pose_salute':return b_({rSx:-2.3,rSz:-.85,rE:-2.5,hd:-.05});
    case 'taunt':return b_({rSx:-1.55,rE:-.1+Math.max(0,S)*.6,lSx:-.2,sy:.3,hd:-.1});
    case 'laugh':return b_({sx:-.3+Math.abs(S)*.15,hd:-.4,lSx:-.6,rSx:-.6,lE:-2,rE:-2,lSz:.5,rSz:-.5,hy:Math.abs(Math.sin(t*12))*.05});
    case 'pose_power':return Object.assign({},POSES.charge||B);
    case 'pose_hover':return b_({hy:-.55,lK:2.2,rHx:-1.6,rK:1.4,lHx:.4,sx:.5,lSx:.6,rSx:-.6,lE:-.2,rE:-1.2,hd:-.2});
    case 'pose_thinker':return b_({lSx:-.6,lE:-2.4,rSx:-.5,rE:-2.2,rSz:.4,lSz:-.4,hd:.1,sy:.25});
    default:return Object.assign({},POSES.win||B);}}
// fighters play emotes; winners strike their equipped victory pose
const _tp0=Fighter.prototype.targetPose;
Fighter.prototype.targetPose=function(dt){
  if(this.state==='win'&&this.cos&&this.cos.pose&&this.cos.pose!=='classic')return emotePose('pose_'+this.cos.pose,game.time);
  if(this.emote){const E=this.emote,mv=this.intent&&Math.hypot(this.intent.wx,this.intent.wz)>.2;
    if(game.time>E.until||mv||['idle','run'].indexOf(this.state)<0)this.emote=null;else return emotePose(E.id,game.time-E.t0);}
  return _tp0.call(this,dt);};
onEv('x:emote',o=>{const f=byFid(o.f);if(!f||!EMOTES[o.e])return;f.emote={id:o.e,t0:game.time,until:game.time+(o.e==='dance'?5:3)};bubble(f,EMOTES[o.e].ic,1.6);
  if(o.e==='laugh'&&f.pos.distanceTo(camera.position)<30&&SET.voiceLines!==false)sayLine(f,'Mwa ha ha ha!');});
onEv('x:qc',o=>{const f=byFid(o.f);if(!f||!QCHAT[o.i])return;bubble(f,QCHAT[o.i],2.6);
  if(!ME||ally(f,ME)||game.mode!=='duos')feed(`<b style="--c:${f.hero.css}">${esc(f.name)}</b>: ${QCHAT[o.i]}`);AU.scale=1;AU.tone('sine',880,1100,.12,.06);});
/* speech bubbles over heads */
const BUBS=[];function bubble(f,txt,dur){const e=document.createElement('div');e.className='bub';e.textContent=txt;$('bubs').appendChild(e);BUBS.push({f,e,until:game.time+dur});}
onEv('frame',()=>{for(let i=BUBS.length-1;i>=0;i--){const b=BUBS[i];if(game.time>b.until||!inMatch()||b.f.dead){b.e.remove();BUBS.splice(i,1);continue;}
  const v=b.f.chest(TMP2);v.y+=1.5*b.f.hero.scale+.6;v.project(camera);if(v.z>1){b.e.style.display='none';continue;}b.e.style.display='';b.e.style.transform=`translate(${(v.x+1)/2*innerWidth}px,${(1-v.y)/2*innerHeight}px) translate(-50%,-100%)`;}});
/* ---- the wheel: emotes (B) or quick chat (T); pick with the mouse, number keys, or the left stick ---- */
const WH={open:false,page:'emote',mx:0,my:0,sel:-1,items:[]};
function wheelOpen(page){if(!ME||ME.dead||!inMatch())return;WH.open=true;WH.page=page;WH.mx=WH.my=0;WH.sel=-1;
  WH.items=page==='emote'?Object.keys(EMOTES).filter(k=>owns('emote:'+k)).map(k=>({id:k,t:EMOTES[k].ic+' '+EMOTES[k].n})):QCHAT.map((q,i)=>({id:i,t:q}));
  const W=$('wheel');W.innerHTML=`<div class="whc">${page==='emote'?'EMOTES':'QUICK CHAT'}<small>${page==='emote'?'B again: chat':''}</small></div>`+WH.items.map((it,i)=>{const a=i/WH.items.length*6.283-1.571;return `<div class="whi" style="left:calc(50% + ${Math.cos(a)*150}px);top:calc(50% + ${Math.sin(a)*150}px)"><b>${i+1}</b>${it.t}</div>`;}).join('');W.classList.add('on');}
function wheelClose(pick){const W=$('wheel');W.classList.remove('on');if(!WH.open)return;WH.open=false;const it=WH.items[pick!=null?pick:WH.sel];if(!it||!ME)return;
  if(WH.page==='emote')netSay({k:'emote',f:ME.id,e:it.id});else netSay({k:'qc',f:ME.id,i:it.id});}
function wheelHi(){const W=$('wheel');[...W.querySelectorAll('.whi')].forEach((e,i)=>e.classList.toggle('hi',i===WH.sel));}
addEventListener('mousemove',e=>{if(!WH.open)return;WH.mx+=e.movementX;WH.my+=e.movementY;const l=Math.hypot(WH.mx,WH.my);if(l>160){WH.mx*=160/l;WH.my*=160/l;}
  if(l>30){let a=Math.atan2(WH.my,WH.mx)+1.571;if(a<0)a+=6.283;WH.sel=Math.round(a/6.283*WH.items.length)%WH.items.length;wheelHi();}});
addEventListener('mousedown',e=>{if(WH.open&&e.button===0){e.stopPropagation();wheelClose();}},true);
addEventListener('keydown',e=>{const code=mapKey(e.code);
  if(WH.open){const n=parseInt((e.code.match(/^(?:Digit|Numpad)(\d)$/)||[])[1]);if(n>=1&&n<=WH.items.length){e.stopImmediatePropagation();wheelClose(n-1);return;}
    if(code==='KeyB'){e.stopImmediatePropagation();if(WH.page==='emote')wheelOpen('chat');else wheelClose(-1);return;}if(code==='KeyT'||e.code==='Escape'){e.stopImmediatePropagation();wheelClose(-1);return;}}
  if(e.repeat||!inMatch())return;if(code==='KeyB')wheelOpen('emote');else if(code==='KeyT')wheelOpen('chat');else if(code==='KeyG')doPing();},true);
addEventListener('mousedown',e=>{if(e.button===1&&inMatch()){e.preventDefault();doPing();}});
onEv('input',()=>{if(WH.open){pressed.delete('MouseL');pressed.delete('KeyJ');}
  const gp=navigator.getGamepads?[...navigator.getGamepads()].find(g=>g&&g.connected):null;if(!gp)return;const v=!!(gp.buttons[8]&&gp.buttons[8].pressed),l3=!!(gp.buttons[10]&&gp.buttons[10].pressed);
  if(v&&!WH.pv){if(!WH.open)wheelOpen('emote');else if(WH.page==='emote')wheelOpen('chat');else wheelClose(-1);}WH.pv=v;if(l3&&!WH.pl3)doPing();WH.pl3=l3;
  if(WH.open){const x=gp.axes[0]||0,y=gp.axes[1]||0;if(Math.hypot(x,y)>.6){let a=Math.atan2(y,x)+1.571;if(a<0)a+=6.283;WH.sel=Math.round(a/6.283*WH.items.length)%WH.items.length;wheelHi();}
    if(gp.buttons[0]&&gp.buttons[0].pressed&&WH.sel>=0)wheelClose();}});
onEv('intent',()=>{if(WH.open&&ME){ME.intent.light=ME.intent.heavy=false;if(PAD&&(PAD.lx||PAD.ly)){ME.intent.wx=ME.intent.wz=0;}}});
onEv('matchEnd',()=>{wheelClose(-1);BUBS.forEach(b=>b.e.remove());BUBS.length=0;PINGS.forEach(p=>{scene.remove(p.m);p.e.remove();});PINGS.length=0;});
/* ---- pings: mark a spot (or an enemy) where you're looking ---- */
const PINGS=[];const ray=new THREE.Raycaster();
function doPing(){if(!ME||ME.dead)return;const dir=new V3();camera.getWorldDirection(dir);let tgt=null,best=.12;
  for(const f of FS){if(f===ME||f.dead||f.dormant||ally(f,ME))continue;const to=f.chest(new V3()).sub(camera.position),d=to.length();if(d>70)continue;const ang=to.normalize().angleTo(dir);if(ang<best){best=ang;tgt=f;}}
  let p;if(tgt)p=tgt.pos;else{ray.set(camera.position,dir);ray.far=150;const hit=ray.intersectObjects(world.children,true)[0];p=hit?hit.point:camera.position.clone().addScaledVector(dir,40);}
  netSay({k:'ping',f:ME.id,x:+p.x.toFixed(1),y:+p.y.toFixed(1),z:+p.z.toFixed(1),t:tgt?tgt.id:-1});}
onEv('x:ping',o=>{const f=byFid(o.f);if(!f||(NET.role!=='off'&&ME&&f!==ME&&!ally(f,ME)))return;
  const enemy=o.t>=0,col=enemy?0xff3a3a:0x5af0ff;const m=new THREE.Mesh(new THREE.OctahedronGeometry(.45),new THREE.MeshBasicMaterial({color:col,depthTest:false,transparent:true}));m.renderOrder=9;scene.add(m);
  const e=document.createElement('div');e.className='pingl'+(enemy?' en':'');$('bubs').appendChild(e);PINGS.push({m,e,x:o.x,y:o.y,z:o.z,tf:enemy?byFid(o.t):null,until:game.time+6,who:f.name});
  AU.scale=1;AU.tone('sine',enemy?660:990,enemy?440:1320,.15,.08);if(f!==ME)feed(`<b style="--c:${f.hero.css}">${esc(f.name)}</b> pinged ${enemy?'an enemy':'a spot'}`);});
onEv('frame',dt=>{for(let i=PINGS.length-1;i>=0;i--){const P=PINGS[i];if(game.time>P.until){scene.remove(P.m);P.e.remove();PINGS.splice(i,1);continue;}
  const p=P.tf&&!P.tf.dead?P.tf.chest(TMP2).clone().add(new V3(0,1.8*P.tf.hero.scale,0)):new V3(P.x,P.y+1.2,P.z);P.m.position.copy(p);P.m.rotation.y+=dt*3;
  const v=p.clone().project(camera);const on=v.z<1;const x=clamp((v.x+1)/2*innerWidth,20,innerWidth-20),y=clamp((1-v.y)/2*innerHeight,20,innerHeight-20);
  P.e.style.transform=`translate(${on?x:(v.x>0?20:innerWidth-20)}px,${y}px) translate(-50%,-140%)`;P.e.textContent=(P.tf?'⚠ ':'◆ ')+(ME?Math.round(ME.pos.distanceTo(p))+'m':'');}});
/* ---- voice lines (browser speech) ---- */
/* ---------- voices ----------
   Each fighter gets one consistent voice: the best-sounding voice on this device for their build (natural/neural voices first),
   a pitch and speed of their own, and a personal battle cry before each ultimate. */
const VOICE_LOW={titan:1,bastion:1,quake:1,marrow:1,sovereign:1,sawback:1,resect:1,cushion:1,verdict:1,legion:1,snare:1,piston:1,nitro:1,umbra:1,scathe:1,void:1,marble:1,ronin:1,pyre:1,hex:1};
const ULT_CRY={cinder:'Everything burns!',riptide:'Ride the current!',gale:'Feel the storm!',nitro:'Light it up!',titan:'Stand aside!',volta:'Full voltage!',umbra:'From the dark!',
  drift:'Look up!',bastion:'Nothing gets through!',quill:'Take flight!',void:'Into nothing!',ronin:'One clean cut.',quake:'Shake the earth!',marrow:'Bones of steel!',entropy:'All things fade.',
  sovereign:'Your power is mine!',strobe:'Time is up!',pyre:'Blue and bright!',warp:'Nowhere to run!',hex:'You are cursed!',scathe:'You never saw it.',solstice:'Fire and frost!',
  piston:'Full throttle!',snare:'Your power is gone.',marble:'And now, the finale!',legion:'All of us!',recoil:'Target locked.',crimson:'Let me taste it!',sawback:'Feel every blade!',
  resect:'Fall apart.',cushion:'Right back at you!',corrosa:'Melt away!',verdict:'Judgment is here.',decree:'By my order!'};
let VOICES=[];function loadVoices(){try{VOICES=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang));}catch(e){}}
if(window.speechSynthesis){loadVoices();speechSynthesis.onvoiceschanged=loadVoices;}
const V_MALE=/\bmale\b|guy|davis|tony|jason|ryan|christopher|eric|roger|brian|thomas|daniel|george|alex\b|fred|mark|david|james|liam|andrew|william|rishi|ravi|prabhat|aaron|arthur|oliver|gordon|reed|rocko|eddy|ralph|albert|junior|nathan|tom\b|lee\b|connor|mitchell|duncan|neerja-male/i,V_FEM=/female|aria|jenny|sonia|libby|natasha|samantha|zira|susan|karen|moira|tessa|victoria|serena|emma|ava|michelle|hazel|fiona|catherine|heera|veena|neerja|allison|nicky|kate|zoe|martha|flo\b|sandy|shelley|clara|ana\b|jessa|aria|google us english$|linda|joanna|salli|kimberly|ivy|amy|olivia|isla|natalie/i;
function voiceFor(f){if(!VOICES.length)loadVoices();if(!VOICES.length)return null;const id=f.hero.id||f.hero.name,low=!!VOICE_LOW[id]||f.hero.scale>1.3;
  const q=v=>(/natural|neural|online/i.test(v.name)?4:0)+(/google/i.test(v.name)?2:0)+(v.localService?0:1);
  let L=VOICES.filter(v=>low?V_MALE.test(v.name):V_FEM.test(v.name));if(!L.length)L=VOICES;L=L.slice().sort((a,b)=>q(b)-q(a));const top=L.filter(v=>q(v)===q(L[0]));
  return top[hashStr(id)%top.length];}
function vSpeak(f,text,o){const u=new SpeechSynthesisUtterance(text);const v=voiceFor(f);if(v)u.voice=v;const h=hashStr(f.hero.id||f.hero.name),low=!!VOICE_LOW[f.hero.id]||f.hero.scale>1.3;
  u.pitch=Math.max(.1,Math.min(2,(low?.75:1.05)+((h%21)-10)/100+(f.hero.faction==='villain'?-.12:0)+(o.dp||0)));if(f.hero.scale>1.6)u.pitch=.35;
  u.rate=(o.rate||1.05)+((h>>3)%9-4)/100;u.volume=Math.min(1,(SET.sfx||85)/100*(o.vol||1));return u;}
function duckMusic(sec){if(!AU.ctx||!AU.mus)return;try{const g=AU.mus.gain,t=AU.ctx.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(g.value*.35,t+.15);g.linearRampToValueAtTime(g.value,t+sec);}catch(e){}}
function sayLine(f,text,o){if(SET.voiceLines===false||!window.speechSynthesis)return;try{speechSynthesis.cancel();speechSynthesis.speak(vSpeak(f,text,o||{}));}catch(e){}}
// ultimates: personal battle cry, then the ult name called out slower and louder, music dips underneath
function ultCry(f){if(SET.voiceLines===false||!window.speechSynthesis)return;try{speechSynthesis.cancel();const name=(f.ultAlt&&f.hero.altName?f.hero.altName:f.hero.ultName||'ultimate').toLowerCase();
  const cry=ULT_CRY[f.hero.id];if(cry)speechSynthesis.speak(vSpeak(f,cry,{rate:1.12}));speechSynthesis.speak(vSpeak(f,name+'!',{rate:.82,dp:-.08,vol:1.15}));duckMusic(2.6);}catch(e){}}
onEv('ult',f=>{if(f===ME||(ME&&f.pos.distanceTo(ME.pos)<16&&Math.random()<.5))setTimeout(()=>ultCry(f),30);});
onEv('teamupMe',()=>{if(ME)setTimeout(()=>sayLine(ME,'Team up! Plus Ultra!'),100);});

onEv('win',w=>{if(w&&ME&&ally(w,ME))setTimeout(()=>sayLine(ME,ME.hero.faction==='villain'?'Too easy.':'That\'s what heroes do!'),1200);});
/* shop: emotes are owned, not equipped */
const _rsS=renderShop;renderShop=function(){_rsS();if(SH.tab==='emotes'){const b=$('shBuy');if(owns('emote:'+SH.sel)){b.textContent='OWNED · PRESS B IN A MATCH';b.disabled=true;}$('shBig').innerHTML='<div class="mdnote">Emotes play with the emote wheel (B, or View on a controller). Everyone nearby sees them.</div>';}
  else if(SH.tab==='poses')$('shBig').innerHTML='<div class="mdnote">Your fighter strikes this pose when you win a match. Other players see it too.</div>';};

/* ---------- inspired fighters: voices closer to their inspirations ----------
   Each gets a matching voice (male/female), pitch, pace and loudness, and an ultimate battle cry written in that
   character's personality (original lines — not quotes from the show). A line can be a list of [text, pitch shift]
   parts spoken back-to-back (Legion argues with himself). Edit VPROF / VCRY to tune them. */
const VPROF={ // sex m/f · a: accent (us gb au in) · p: pitch · r: rate · v: volume — every fighter is different
  // heroes
  cinder:{sex:'m',a:'us',p:1.05,r:1.12},riptide:{sex:'f',a:'au',p:1.15,r:1.05},gale:{sex:'f',a:'gb',p:1.25,r:1.12},nitro:{sex:'m',a:'us',p:1.16,r:1.25,v:1.15},
  titan:{sex:'m',a:'gb',p:.62,r:.85,v:1.15},volta:{sex:'f',a:'us',p:1.2,r:1.2},umbra:{sex:'m',a:'gb',p:.72,r:.92},drift:{sex:'f',a:'gb',p:1.05,r:.92},
  bastion:{sex:'m',a:'us',p:.68,r:.9,v:1.1},quill:{sex:'m',a:'au',p:1.08,r:1.05},void:{sex:'m',a:'gb',p:.8,r:.8},ronin:{sex:'m',a:'gb',p:.86,r:.88},
  // villains
  quake:{sex:'m',a:'us',p:.52,r:.85,v:1.1},marrow:{sex:'m',a:'au',p:.66,r:1},entropy:{sex:'f',a:'in',p:.85,r:.85},sovereign:{sex:'m',a:'gb',p:.76,r:.9},
  strobe:{sex:'f',a:'us',p:1.38,r:1.25},pyre:{sex:'m',a:'us',p:.96,r:1.18},warp:{sex:'m',a:'in',p:.98,r:1.1},hex:{sex:'f',a:'gb',p:.9,r:.88},scathe:{sex:'m',a:'au',p:.7,r:1.05},
  // inspired fighters: matched to their inspiration's voice type and manner
  solstice:{sex:'m',a:'us',p:.9,r:.92},          // calm, quiet, reserved
  piston:{sex:'m',a:'gb',p:1,r:1.22,v:1.1},      // formal, fast, loud
  snare:{sex:'m',a:'us',p:.78,r:.82,v:.85},      // tired, low, flat
  marble:{sex:'m',a:'gb',p:1.08,r:.94},          // theatrical showman
  legion:{sex:'m',a:'us',p:.95,r:1.15},          // two-sided, flips pitch mid-line
  recoil:{sex:'f',a:'us',p:.82,r:.86},           // cold, precise
  crimson:{sex:'f',a:'us',p:1.55,r:1.12},        // high, giggly
  sawback:{sex:'m',a:'us',p:.84,r:1.08},         // rough rebel
  resect:{sex:'m',a:'gb',p:.7,r:.86,v:.9},       // cold, clipped
  cushion:{sex:'m',a:'au',p:.6,r:.95,v:1.1},     // big, deep, jolly
  corrosa:{sex:'f',a:'us',p:1.3,r:1.15},         // bubbly, upbeat
  verdict:{sex:'m',a:'us',p:.5,r:.84},           // very low, harsh
  decree:{sex:'f',a:'us',p:.98,r:1,v:1.15},      // commanding
  skitter:{sex:'m',a:'us',p:1.12,r:1.1},         // earnest, friendly
  oldguard:{sex:'m',a:'gb',p:.58,r:.88},         // gruff veteran
  hopstar:{sex:'f',a:'au',p:1.45,r:1.15,v:1.1},  // bright idol
  headliner:{sex:'m',a:'us',p:.92,r:1.02,v:1.15},// big American showman
  zanshin:{sex:'m',a:'us',p:.88,r:1.06,v:1.1},  // determined, protective
  torrent:{sex:'m',a:'us',p:.72,r:.96,v:1.2},
  heir:{sex:'m',a:'us',p:1.08,r:1.08,v:1.1},
  chimera:{sex:'m',a:'gb',p:.45,r:.82,v:1.2},
  hemlock:{sex:'m',a:'us',p:.62,r:.86,v:1.05},
  hollow:{sex:'m',a:'us',p:.5,r:.8,v:1.1}};  // low, slow drawl  // earnest, determined  // booming, cocky
// spread fighters across the installed voices so two fighters with the same gender/accent still sound different
(function(){const n={};Object.keys(VPROF).forEach(k=>{const P=VPROF[k],key=P.sex+P.a;P.vi=n[key]=(n[key]||0)+1;});})();
const ACC={us:/en[-_]US/i,gb:/en[-_]GB/i,au:/en[-_]AU/i,in:/en[-_]IN/i};
const VCRY={
  solstice:'This time I\'ll use all of it. Ice... and fire.',
  piston:'Engines at full output! Everyone, please stand clear!',
  snare:'Sigh... Let\'s make this quick. I\'m tired.',
  marble:'Ladies and gentlemen... the grand finale!',
  legion:[['Leave it to me!',.15],['No — leave it to us!',-.2],['We\'ve totally got this!',.15],['We\'re doomed!',-.25]],
  recoil:'Hold still. I don\'t miss.',
  crimson:[['Ehehe~',.25],['Hold still... I just want a little taste!',0]],
  sawback:'This is for everyone the world threw away!',
  resect:'Filthy. I\'ll take you apart... and put you back together properly.',
  cushion:'Hah! Took all that and I\'m still hungry! Here it comes!',
  corrosa:'Let\'s dance! Acid style!',
  verdict:'Fakes. Only a true hero may stand before me.',
  decree:'New rule — you lose!',
  skitter:'Coming through — watch your step!',
  oldguard:'Listen up, kid. Power isn\'t everything.',
  hopstar:'Showtime! Everybody, eyes on me!',
  headliner:'Smile for the cameras, folks — the star has arrived!',
  zanshin:'I\'ll protect them. No matter what!',
  torrent:'Come on — show me you can take my full output!',
  heir:'Everyone who came before me — lend me your strength!',
  chimera:'Your arms… your legs… I\'ll wear them all.',
  hemlock:'Run. It\'s more fun when you run.',
  hollow:'I was a person once. I don\'t remember why that mattered.'};
const _vfOld=voiceFor;
voiceFor=function(f){const P=VPROF[KIT(f.hero,'elem')];if(!P)return _vfOld(f);if(!VOICES.length)loadVoices();if(!VOICES.length)return null;
  const q=v=>(/natural|neural|online/i.test(v.name)?4:0)+(/google/i.test(v.name)?2:0)+(v.localService?0:1);
  const sx=v=>P.sex==='f'?V_FEM.test(v.name):V_MALE.test(v.name);
  let L=VOICES.filter(v=>sx(v)&&ACC[P.a]&&ACC[P.a].test(v.lang));if(!L.length)L=VOICES.filter(sx);if(!L.length)L=VOICES;
  L=L.slice().sort((a,b)=>q(b)-q(a)||a.name.localeCompare(b.name));const best=L.filter(v=>q(v)>=q(L[0])-2);return best[(P.vi||0)%best.length];};
const _vsOld=vSpeak;
vSpeak=function(f,text,o){const P=VPROF[KIT(f.hero,'elem')];if(!P)return _vsOld(f,text,o);o=o||{};const u=new SpeechSynthesisUtterance(text);const v=voiceFor(f);if(v)u.voice=v;
  u.pitch=Math.max(.1,Math.min(2,P.p+(o.dp||0)));u.rate=Math.max(.5,Math.min(2,(P.r||1)*((o.rate||1.05)/1.05)));u.volume=Math.min(1,(SET.sfx||85)/100*(P.v||1)*(o.vol||1));return u;};
const _ucOld=ultCry;
ultCry=function(f){const id=KIT(f.hero,'elem'),C=VCRY[id];if(!C)return _ucOld(f);if(SET.voiceLines===false||!window.speechSynthesis)return;
  try{speechSynthesis.cancel();const parts=Array.isArray(C)?C:[[C,0]];parts.forEach(([t,dp])=>speechSynthesis.speak(vSpeak(f,t,{rate:1.05,dp})));
    const name=(f.ultAlt&&f.hero.altName?f.hero.altName:f.hero.ultName||'ultimate').toLowerCase();speechSynthesis.speak(vSpeak(f,name+'!',{rate:.88,dp:-.06,vol:1.15}));duckMusic(3.4);}catch(e){}};

// fighter select: 🔊 plays the fighter's ultimate battle cry
const _vpPv=previewHero;previewHero=function(i){const r=_vpPv.apply(this,arguments);try{const h=heroAt(i);let b=$('pvVoice');
  if(!b){b=document.createElement('button');b.id='pvVoice';b.className='chip';b.title='Hear their voice';b.textContent='🔊 VOICE';const n=$('pvName');if(n&&n.parentNode)n.parentNode.insertBefore(b,n.nextSibling);}
  b.onclick=e=>{e.stopPropagation();loadVoices();ultCry({hero:h,ultAlt:false,name:h.name});};}catch(e){}return r;};
;

/* ======================== KEYBINDS ======================== */
/* Key rebinding. Every action has a default key (KB_ACTIONS); the player can bind any other key in Settings.
   mapKey(physicalCode) turns the key that was pressed into the default code the game listens for.
   A default key that has been moved to another action stops working for its old action. */
const KB_ACTIONS=[['fwd','MOVE FORWARD','KeyW'],['back','MOVE BACK','KeyS'],['left','MOVE LEFT','KeyA'],['right','MOVE RIGHT','KeyD'],['jump','JUMP','Space'],['dash','DASH / SPRINT','ShiftLeft'],
  ['light','LIGHT ATTACK','KeyJ'],['heavy','HEAVY ATTACK','KeyK'],['block','BLOCK','KeyF'],['m1','MOVE 1 (SPECIAL)','Digit1'],['m2','MOVE 2','Digit2'],['m3','MOVE 3','Digit3'],['m4','MOVE 4','Digit4'],
  ['ult','ULTIMATE','KeyQ'],['awk','SWITCH MODE','Digit5'],['res','RESCUE / REVIVE / LIFT CAR','KeyR'],['lock','LOCK-ON','Tab'],['emote','EMOTE WHEEL','KeyB'],['chat','QUICK CHAT','KeyT'],['ping','PING','KeyG'],['ptt','PUSH TO TALK','KeyV'],['arrow','SWITCH ARROWS (HEMLOCK)','KeyX']];
SET.binds=SET.binds||{};let REMAP={};
function rebuildRemap(){REMAP={};const phys={};KB_ACTIONS.forEach(([a,,d])=>{phys[a]=SET.binds[a]||d;});
  KB_ACTIONS.forEach(([a,,d])=>{if(phys[a]!==d)REMAP[phys[a]]=d;});
  KB_ACTIONS.forEach(([a,,d])=>{if(phys[a]!==d&&!KB_ACTIONS.some(([b])=>phys[b]===d))REMAP[d]=REMAP[d]||'__unbound';});
  KB_ACTIONS.forEach(([a,,d])=>{KB_NAMES[a]=keyLabel(phys[a]);});}
function mapKey(c){return REMAP[c]||c;}
function keyLabel(c){if(!c)return '—';if(c.startsWith('Key'))return c.slice(3);if(c.startsWith('Digit'))return c.slice(5);if(c.startsWith('Numpad'))return 'NUM '+c.slice(6);
  return ({Space:'SPACE',ShiftLeft:'L SHIFT',ShiftRight:'R SHIFT',ControlLeft:'L CTRL',ControlRight:'R CTRL',AltLeft:'L ALT',AltRight:'R ALT',Tab:'TAB',CapsLock:'CAPS',Backquote:'`',Minus:'-',Equal:'=',
    BracketLeft:'[',BracketRight:']',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',Backslash:'\\',Enter:'ENTER',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→'})[c]||c.toUpperCase();}
let KB_WAIT=null;
addEventListener('keydown',e=>{if(!KB_WAIT)return;e.preventDefault();e.stopImmediatePropagation();const a=KB_WAIT;KB_WAIT=null;
  if(e.code!=='Escape'){const def=KB_ACTIONS.find(x=>x[0]===a)[2];
    // swap with whatever action already used that key
    const cur=k=>SET.binds[k]||KB_ACTIONS.find(x=>x[0]===k)[2];const other=KB_ACTIONS.find(([b])=>b!==a&&cur(b)===e.code);if(other)SET.binds[other[0]]=cur(a);
    SET.binds[a]=e.code;KB_ACTIONS.forEach(([b,,d])=>{if(SET.binds[b]===d)delete SET.binds[b];});setSave();rebuildRemap();}
  AU.ui();showSettings();},true);
function bindRows(){const L=$('setList');const h=document.createElement('div');h.className='seth';h.textContent='KEY BINDINGS · CLICK A KEY, THEN PRESS THE NEW ONE';L.appendChild(h);
  const g=document.createElement('div');g.className='kbgrid';KB_ACTIONS.forEach(([a,n,d])=>{const r=document.createElement('div');r.className='kbrow';const cur=SET.binds[a]||d;
    r.innerHTML=`<span>${n}</span><button class="chip ${cur!==d?'on':''}">${KB_WAIT===a?'PRESS A KEY…':keyLabel(cur)}</button>`;r.querySelector('button').onclick=()=>{AU.ui();KB_WAIT=a;showSettings();};g.appendChild(r);});
  L.appendChild(g);const rb=document.createElement('div');rb.className='rowb';rb.style.margin='8px 0 0';rb.innerHTML='<button class="btn ghost sm" id="kbReset">RESET KEYS</button>';L.appendChild(rb);
  $('kbReset').onclick=()=>{SET.binds={};setSave();rebuildRemap();AU.ui();showSettings();};}
const _showSettings0=showSettings;showSettings=function(){_showSettings0();bindRows();};
const _setReset0=$('setReset').onclick;$('setReset').onclick=()=>{_setReset0();SET.binds={};setSave();rebuildRemap();showSettings();};
rebuildRemap();
;

/* ======================== VOICE ======================== */
/* VOICE CHAT for online rooms (PeerJS audio calls, peer to peer, in the lobby and in matches).
   Settings → VOICE CHAT: OFF / PUSH TO TALK (hold V, or the controller's left bumper+right bumper) / OPEN MIC, plus volume.
   The host shares everyone's connection id; each pair of players makes one call. Your mic is only asked for when voice chat is on. */
const VC={stream:null,calls:new Map(),audio:new Map(),list:[],talking:false,asked:false,meters:new Map()};
function vcOn(){return SET.voice&&SET.voice!=='off'&&NET.role!=='off'&&!NET.local&&!!NET.peer;}
async function vcMic(){if(VC.stream||VC.asked)return VC.stream;VC.asked=true;
  try{VC.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});vcGate();announceSmall('🎙 VOICE CHAT ON');}
  catch(e){announceSmall('MICROPHONE BLOCKED — YOU CAN STILL HEAR OTHERS');}return VC.stream;}
function vcGate(){const on=SET.voice==='open'||(SET.voice==='ptt'&&VC.ptt);VC.talking=!!VC.stream&&on;if(VC.stream)VC.stream.getAudioTracks().forEach(t=>t.enabled=VC.talking);}
function vcAttach(){const P=NET.peer;if(!P||P.__vc)return;P.__vc=true;
  P.on('call',call=>{if(!vcOn()){try{call.close();}catch(e){}return;}vcMic().then(s=>{try{call.answer(s||undefined);}catch(e){}});vcWire(call);});}
function vcWire(call){VC.calls.set(call.peer,call);call.on('stream',s=>vcPlay(call.peer,s));call.on('close',()=>vcDrop(call.peer));call.on('error',()=>vcDrop(call.peer));}
function vcPlay(pid,s){let a=VC.audio.get(pid);if(!a){a=new Audio();a.autoplay=true;VC.audio.set(pid,a);}a.srcObject=s;a.volume=(SET.vcVol!=null?SET.vcVol:80)/100;a.play().catch(()=>{});
  try{if(AU.ctx){const an=AU.ctx.createAnalyser();an.fftSize=256;AU.ctx.createMediaStreamSource(s).connect(an);VC.meters.set(pid,{an,buf:new Uint8Array(an.frequencyBinCount),lvl:0});}}catch(e){}}
function vcDrop(pid){VC.calls.delete(pid);const a=VC.audio.get(pid);if(a){a.srcObject=null;VC.audio.delete(pid);}VC.meters.delete(pid);}
function vcCloseAll(){VC.calls.forEach(c=>{try{c.close();}catch(e){}});VC.calls.clear();VC.audio.forEach(a=>a.srcObject=null);VC.audio.clear();VC.meters.clear();VC.list=[];}
// the host tells everyone who is in the room (peer id + player id)
function vcRoster(){if(NET.role!=='host'||!NET.peer)return;const ids=[{peer:NET.peer.id,pid:0}];NET.conns.forEach(c=>{if(c.pid!=null)ids.push({peer:c.id,pid:c.pid});});const m={t:'vc',ids};NET.conns.forEach(c=>c.send(m));vcConnect(ids);}
const _bl0=broadcastLobby;broadcastLobby=function(){_bl0();vcRoster();};
onEv('cmsg',m=>{if(m.t==='vc'&&Array.isArray(m.ids))vcConnect(m.ids);});
async function vcConnect(ids){VC.list=ids;if(!vcOn())return;vcAttach();const me=NET.peer.id;await vcMic();
  for(const {peer} of ids){if(peer===me||VC.calls.has(peer)||!(me<peer))continue;try{const call=NET.peer.call(peer,VC.stream||vcSilence());if(call)vcWire(call);}catch(e){}}}
function vcSilence(){try{const ctx=AU.ctx||new AudioContext();const d=ctx.createMediaStreamDestination();return d.stream;}catch(e){return undefined;}}
const _ns0=netShutdown;netShutdown=function(){vcCloseAll();_ns0();};
// push to talk (V, or hold both bumpers on a controller) + who is talking
onEv('frame',()=>{let ptt=!!keys.KeyV;const gp=navigator.getGamepads?[...navigator.getGamepads()].find(g=>g&&g.connected):null;if(gp&&gp.buttons[4]&&gp.buttons[5]&&gp.buttons[4].pressed&&gp.buttons[5].pressed&&!inMatch())ptt=true;
  if(ptt!==VC.ptt){VC.ptt=ptt;vcGate();}
  const el=$('vcBox');if(!el)return;const on=NET.role!=='off'&&SET.voice&&SET.voice!=='off';el.classList.toggle('on',!!on);if(!on)return;
  if(NET.local){el.innerHTML='<i>VOICE CHAT NEEDS A REAL ONLINE ROOM</i>';return;}
  const names=pid=>{const L=NET.lobby.find(p=>p.id===pid);return L?L.name:'Player';};let h=`<b class="${VC.talking?'tk':''}">🎙 ${VC.stream?(VC.talking?'TALKING':(SET.voice==='ptt'?'HOLD '+(KB_NAMES.ptt||'V')+' TO TALK':'MUTED')):'NO MIC'}</b>`;
  VC.meters.forEach((M,peer)=>{M.an.getByteFrequencyData(M.buf);let s=0;for(const v of M.buf)s+=v;M.lvl=M.lvl*.7+(s/M.buf.length)*.3;const ent=VC.list.find(x=>x.peer===peer);h+=`<span class="${M.lvl>12?'tk':''}">${M.lvl>12?'🔊':'🔈'} ${esc(ent?names(ent.pid):'Player')}</span>`;});
  if(el.__h!==h){el.innerHTML=h;el.__h=h;}});
// settings changes take effect right away
const _apply0=applySettings;applySettings=function(){_apply0();VC.audio.forEach(a=>a.volume=(SET.vcVol!=null?SET.vcVol:80)/100);vcGate();if(vcOn()&&VC.list.length)vcConnect(VC.list);if(SET.voice==='off'&&VC.calls.size)vcCloseAll();};
;

/* ======================== META ======================== */
/* PROGRESS screen: daily & weekly CHALLENGES, the free SEASON PASS track, and per-fighter SKILL upgrades.
   Challenges count events (see CH_POOL 'ev'); new ones each day / week. Season XP comes from all fighter XP plus challenges.
   Skills: every fighter gets 1 skill point per level after 1. Skills apply in offline matches, story and missions
   (online matches stay even for everyone). */
const CH_POOL=[
  {id:'ko',t:'Knock out {n} fighters',ev:'ko',d:[5,8],w:[40,60]},{id:'win',t:'Win {n} matches',ev:'win',d:[1,2],w:[5,8]},
  {id:'civ',t:'Rescue {n} civilians',ev:'civ',d:[5,8],w:[25,40]},{id:'tu',t:'Land {n} team-up combos',ev:'tu',d:[1,2],w:[5,8]},
  {id:'ult',t:'Use {n} ultimates',ev:'ult',d:[5,8],w:[25,40]},{id:'awk',t:'Switch modes {n} times',ev:'awk',d:[3,5],w:[10,15]},
  {id:'play',t:'Finish {n} matches',ev:'play',d:[3,4],w:[12,18]},{id:'dmg',t:'Deal {n} damage',ev:'dmg',d:[1500,2500],w:[9000,14000]},
  {id:'car',t:'Throw {n} cars',ev:'car',d:[2,3],w:[8,12]},{id:'mis',t:'Clear {n} story missions or missions',ev:'mis',d:[1,2],w:[5,7]},
  {id:'vwin',t:'Win {n} matches as a villain',ev:'vwin',d:[1,1],w:[3,5]},{id:'raid',t:'Defeat {n} raid bosses',ev:'raid',d:[1,1],w:[3,4]},
  {id:'nomu',t:'Help defeat {n} Giga Nomu',ev:'nomu',d:[1,1],w:[2,3]}];
let META={};try{META=JSON.parse(store.get('surge.meta')||'{}')||{};}catch(e){META={};}
META.sxp=META.sxp||0;META.claimed=META.claimed||0;META.skills=META.skills||{};
function metaSave(){store.set('surge.meta',JSON.stringify(META));}
function dayKey(){const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
function weekKey(){const d=new Date(),j=new Date(d.getFullYear(),0,1);return d.getFullYear()+'-W'+Math.ceil(((d-j)/864e5+j.getDay()+1)/7);}
function seededPick(seed,n){const ids=CH_POOL.map((c,i)=>i);let h=hashStr(seed);const out=[];while(out.length<n){h=(h*1103515245+12345)&0x7fffffff;const i=ids.splice(h%ids.length,1)[0];out.push(i);}return out;}
function chRefresh(){const dk=dayKey(),wk=weekKey();
  if(META.day!==dk){META.day=dk;META.d=seededPick('d'+dk,3).map(i=>{const C=CH_POOL[i];return {id:C.id,n:C.d[hashStr(dk+C.id)%2],p:0,done:false};});}
  if(META.week!==wk){META.week=wk;META.w=seededPick('w'+wk,3).map(i=>{const C=CH_POOL[i];return {id:C.id,n:C.w[hashStr(wk+C.id)%2],p:0,done:false};});}metaSave();}
function chBump(ev,amt){chRefresh();let any=false;for(const [L,pts,sx] of [[META.d,40,150],[META.w,150,500]])for(const c of L){const C=CH_POOL.find(x=>x.id===c.id);if(!C||C.ev!==ev||c.done)continue;
    c.p=Math.min(c.n,c.p+(amt||1));any=true;if(c.p>=c.n){c.done=true;setTimeout(()=>{announceSmall('CHALLENGE COMPLETE: '+C.t.replace('{n}',c.n).toUpperCase());addPoints(pts,'CHALLENGE');seasonXP(sx);},300);}}
  if(any)metaSave();}
// what counts
onEv('kill',(d,a)=>{if(a&&a===ME&&!ally(a,d)){chBump('ko');if(d.evt)chBump('nomu');}else if(d.evt&&ME&&!ME.dead&&ME.pos.distanceTo(d.pos)<30)chBump('nomu');});
onEv('win',w=>{if(!w||!ME||!ally(w,ME)||game.story)return;chBump('win');if(ME.hero.faction==='villain')chBump('vwin');if(game.rules==='raid')chBump('raid');});
onEv('civSaved',()=>chBump('civ'));onEv('teamupMe',()=>chBump('tu'));onEv('modeMe',()=>chBump('awk'));onEv('carMe',()=>chBump('car'));
onEv('ult',f=>{if(f===ME)chBump('ult');});
onEv('hit',(a,d,dmg)=>{if(a===ME&&!game.practice&&!ally(a,d)){META._dmg=(META._dmg||0)+dmg;if(META._dmg>=50){chBump('dmg',Math.floor(META._dmg));META._dmg=0;}}});
onEv('matchEnd',()=>{if(ME&&!game.practice&&game.matchT>30&&!game.story)chBump('play');});
onEv('missionEnd',(win,S)=>{if(win)chBump('mis');});
/* ---------------- season pass ---------------- */
const SEASON={name:'SEASON 1 · PLUS ULTRA',per:500,tiers:[
  ['pts',100],['card','dusk'],['emote','flex'],['tag','neon'],['pts',150],['pet','orb'],['pose','power'],['card','circuit'],['emote','dance'],['pts',200],
  ['tag','toxic'],['pet','slime'],['card','stars'],['emote','salute'],['pts',250],['pose','hover'],['tag','ice'],['pet','ghost'],['card','sakura'],['pts',300],
  ['emote','laugh'],['pet','drone'],['pose','salute'],['card','glitch'],['pts',400],['tag','rainbow'],['pet','fox'],['card','champion'],['pet','dragon'],['skin','season1']]};
Object.assign(SKINS_U,{season1:['Season 1: Plus Ultra',0x0a0a1a,0xf2f2f2,0xe8262c,0xffd23f,'gloss',LOCKED]});
UNLOCKS.season1={why:'Reach tier 30 of the Season 1 pass',ok:()=>seasonTier()>=30};
function seasonTier(){return Math.min(SEASON.tiers.length,Math.floor(META.sxp/SEASON.per));}
function rewardName(r){const [k,v]=r;if(k==='pts')return '★ '+v+' POINTS';if(k==='card')return 'CARD · '+CARDS[v].n;if(k==='tag')return 'NAME TAG · '+TAGS[v].n;if(k==='pet')return 'PET · '+PETS[v].n;
  if(k==='emote')return 'EMOTE · '+((typeof EMOTES!=='undefined'&&EMOTES[v])?EMOTES[v].n:v);if(k==='pose')return 'VICTORY POSE · '+((typeof VPOSES!=='undefined'&&VPOSES[v])?VPOSES[v].n:v);if(k==='skin')return 'COSTUME · '+SKINS_U[v][0];return k;}
function grantReward(r){const [k,v]=r;if(k==='pts'){POINTS+=v;store.set('surge.points',String(POINTS));renderPoints();return;}if(k==='skin')return;INV.own[k+':'+v]=1;saveInv();}
function seasonXP(n){if(!n)return;const before=seasonTier();META.sxp+=n;const now=seasonTier();
  while(META.claimed<now){const r=SEASON.tiers[META.claimed];grantReward(r);META.claimed++;const tn=META.claimed;setTimeout(()=>{announceSmall(`SEASON TIER ${tn}: ${rewardName(r)}`);AU.levelUp();},900+tn*50);}metaSave();}
const _progAddXP0=progAddXP;progAddXP=function(i,n,why){_progAddXP0(i,n,why);if(i!=null&&!game.practice&&n)seasonXP(n);};
/* ---------------- skills ---------------- */
const SKILLS=[['pow','POWER','+3% damage per rank'],['vit','VITALITY','−3% damage taken per rank'],['spd','SPEED','+2% move speed per rank'],['foc','FOCUS','−5% special cooldown per rank'],['srg','SURGE','+8% ultimate meter gain per rank']];
const SK_MAX=5;
function skOf(i){const k=heroKey(i);return META.skills[k]||(META.skills[k]={});}
function skPoints(i){const lv=progLevel(heroKey(i)),S=skOf(i);return Math.max(0,lv-1-Object.values(S).reduce((a,b)=>a+b,0));}
function skOn(){return NET.role==='off'&&!game.practice;}
onEv('matchStart',()=>{if(!ME||!skOn())return;const i=myHeroIdx(),S=skOf(i);ME.sk=S;if(!Object.keys(S).length)return;const h=ME.hero;
  ME.hero=Object.assign({},h,{pow:h.pow*(1+.03*(S.pow||0)),spd:h.spd*(1+.02*(S.spd||0)),specCD:(h.specCD||2.2)*(1-.05*(S.foc||0))});});
onEv('hit',(a,d,dmg)=>{if(!skOn())return;if(d===ME&&ME.sk&&ME.sk.vit)d.hp+=dmg*.03*ME.sk.vit;if(a===ME&&ME.sk&&ME.sk.srg)a.meter=Math.min(100,a.meter+dmg*1.3*.08*ME.sk.srg);});
/* ---------------- the PROGRESS screen ---------------- */
const PG={tab:'ch',hero:0};
function showProgress(tab){if(tab)PG.tab=tab;chRefresh();showScreen('prog');const T=$('pgTabs');T.innerHTML=[['ch','CHALLENGES'],['sp','SEASON PASS'],['sk','SKILLS']].map(([k,n])=>`<button class="chip ${PG.tab===k?'on':''}" data-t="${k}">${n}</button>`).join('');
  [...T.children].forEach(b=>b.onclick=()=>{AU.ui();showProgress(b.dataset.t);});const B=$('pgBody');
  if(PG.tab==='ch'){const row=(c,pts)=>{const C=CH_POOL.find(x=>x.id===c.id);return `<div class="chrow ${c.done?'done':''}"><div class="cht">${C.t.replace('{n}',c.n.toLocaleString())}</div><div class="chb"><i style="width:${c.p/c.n*100}%"></i></div><div class="chn">${c.done?'✔ DONE':c.p.toLocaleString()+' / '+c.n.toLocaleString()}</div><div class="chr">+${pts} ★</div></div>`;};
    B.innerHTML=`<div class="seth">DAILY · NEW EVERY DAY</div>${META.d.map(c=>row(c,40)).join('')}<div class="seth">WEEKLY · NEW EVERY WEEK</div>${META.w.map(c=>row(c,150)).join('')}<div class="mdnote">Challenges also give Season XP.</div>`;}
  else if(PG.tab==='sp'){const t=seasonTier(),into=META.sxp-t*SEASON.per;
    B.innerHTML=`<div class="sph"><b>${SEASON.name}</b> · TIER ${t} / ${SEASON.tiers.length}<div class="chb big"><i style="width:${t>=SEASON.tiers.length?100:into/SEASON.per*100}%"></i></div><span>${t>=SEASON.tiers.length?'SEASON COMPLETE!':into+' / '+SEASON.per+' SEASON XP TO NEXT TIER · earn it by playing anything'}</span></div>
      <div class="sptrack">${SEASON.tiers.map((r,i)=>`<div class="spt ${i<t?'got':''} ${i===t?'next':''}"><b>${i+1}</b><span>${rewardName(r)}</span></div>`).join('')}</div>`;
    const nx=B.querySelector('.spt.next');if(nx)nx.scrollIntoView({block:'nearest',inline:'center'});}
  else{const h=heroAt(PG.hero),S=skOf(PG.hero),pts=skPoints(PG.hero);
    B.innerHTML=`<div class="skh"><select id="pgHero">${HEROES.map((x,i)=>`<option value="${i}" ${i===PG.hero?'selected':''}>${x.name}</option>`).join('')}</select> <b style="color:${h.css}">LV ${progLevel(heroKey(PG.hero))}</b> · <span>${pts} SKILL POINT${pts===1?'':'S'}</span></div>
      ${SKILLS.map(([k,n,d])=>`<div class="setrow"><span class="setl">${n}<small>${d}</small></span><div class="skr">${[1,2,3,4,5].map(r=>`<i class="${(S[k]||0)>=r?'on':''}"></i>`).join('')}</div><button class="chip" data-k="${k}" ${pts<=0||(S[k]||0)>=SK_MAX?'disabled':''}>+ UPGRADE</button></div>`).join('')}
      <div class="rowb" style="margin-top:8px"><button class="btn ghost sm" id="skReset">REFUND POINTS</button></div><div class="mdnote">Earn 1 skill point per level. Skills work in offline matches, story mode and missions — online matches stay fair for everyone.</div>`;
    $('pgHero').onchange=e=>{PG.hero=+e.target.value;AU.ui();showProgress();};
    B.querySelectorAll('button[data-k]').forEach(b=>b.onclick=()=>{const k=b.dataset.k;if(skPoints(PG.hero)>0&&(S[k]||0)<SK_MAX){S[k]=(S[k]||0)+1;metaSave();AU.levelUp();showProgress();}});
    $('skReset').onclick=()=>{META.skills[heroKey(PG.hero)]={};metaSave();AU.ui();showProgress();};}}
$('bProgress').onclick=()=>{AU.init();AU.ui();PG.hero=Math.min(mySel,HEROES.length-1);showProgress('ch');};
$('pgBack').onclick=()=>{AU.ui();showScreen('title');};
chRefresh();
;
