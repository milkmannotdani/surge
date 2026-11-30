/* ======================== MOTION ======================== */
/* MOTION — smoother, more fluid movement.
   · Fighters lean into their speed, bank into turns and pitch with acceleration (forward when speeding up,
     back when braking), all smoothed so poses flow instead of snapping.
   · Locomotion poses blend more gradually; attacks stay crisp.
   · The camera trails a touch more smoothly and widens slightly at speed.
   (Base run speed and acceleration are tuned in fighter.js: run 9.2, sprint ×1.6.) */
const _mvPose=Fighter.prototype.applyPose;
Fighter.prototype.applyPose=function(dt){const r=_mvPose.apply(this,arguments);if(!dt||this.dead||this.state==='framed')return r;const R=this.rig;
  const sp=Math.hypot(this.vel.x,this.vel.z),loco=this.state==='run'||this.state==='idle'||this.state==='air';
  // turn rate → bank, speed change → pitch
  const dF=angTo(this._mvF==null?this.face:this._mvF,this.face)/dt;this._mvF=this.face;const acc=(sp-(this._mvS||0))/dt;this._mvS=sp;
  const k=1-Math.exp(-9*dt);
  this._bank=lerp(this._bank||0,loco&&sp>2?clamp(-dF*.045,-.22,.22):0,k);
  this._lean=lerp(this._lean||0,loco?clamp(sp*.016+acc*.012,-.18,.3):0,k);
  if(loco||Math.abs(this._bank)>.003)R.root.rotation.z=this._bank;if(loco||Math.abs(this._lean)>.003){R.spine.rotation.x+=this._lean;R.hips.rotation.x+=this._lean*.35;}
  if(this.state==='run'&&sp>2)R.head.rotation.x-=this._lean*.5;   // keep the eyes level
  return r;};
// smoother camera trailing and a gentle speed FOV
const _mvCam=updateCamera;updateCamera=function(dt){const p0=camera.position.clone();const r=_mvCam.apply(this,arguments);
  if(inMatch()&&!game.cine&&!(typeof HCAM!=='undefined'&&HCAM.on)&&!(typeof DCAM!=='undefined'&&DCAM.on)&&ME&&!ME.dead){camera.position.lerpVectors(p0,camera.position,Math.min(1,.82+dt*2));camera.lookAt(camLook);}
  return r;};
;

/* ======================== CINEMA ======================== */
/* CINEMATIC MOVES — moves speak for themselves: no text pop-ups during fights, more weight and drama instead.
   With Cinematic Moves on (Settings, default on), during a match:
   · no move callouts or flavour pop-ups (ultimate name banners, PARRY!, GUARD BREAK, POWER STOLEN, mode and clash text…).
     Messages you need still show: the zone, eliminations / knock-downs / revives, hazard warnings, objectives,
     anti-teaming strikes, recording and settings messages, and effects that are happening to you.
   · achievement pop-ups wait until the match is over.
   · big hits land with a freeze-frame, a camera punch-in and an impact flash; ultimates get letterbox bars and
     a slow-motion beat when they connect (offline); knock-outs near you get a slow-motion moment (offline). */
if(SET.cinematic===undefined)SET.cinematic=true;
try{SET_ROWS.push(['cinematic','CINEMATIC MOVES (NO MOVE TEXT POP-UPS)','toggle']);}catch(e){}
function cineOn(){return SET.cinematic!==false&&inMatch();}
const CINE_KEEP=/ZONE|ELIMINATED|KNOCKED|REVIV|RESPAWN|STRIKE|TEAMING|SOLO MATCH|CLIP|RECORD|FOOTAGE|DOWNLOAD|SHARING|BROWSER|MICROPHONE|VOICE CHAT|CONTROLLER|LOCK-ON|LOCKED ON|INCOMING|METEORS|SURGE OVER|CIVILIAN|TRIAL|UNLOCKED|SEASON|LEVEL|^YOUR |DRY EYES|BLINKED|TERRIFIED|PARALYZED|STUCK|PRESS |HOLD |HIT BY|FIGHT|CAN'T|MOVE!|JUMP!/;
const _ciSmall=announceSmall;announceSmall=function(t){if(cineOn()&&!CINE_KEEP.test(String(t)))return;return _ciSmall.apply(this,arguments);};
const _ciBig=announce;announce=function(t){if(cineOn()&&!CINE_KEEP.test(String(t)))return;return _ciBig.apply(this,arguments);};
const _ciBan=banner;banner=function(){if(cineOn())return;return _ciBan.apply(this,arguments);};
const _ciFeed=feed;feed=function(h){if(cineOn()&&/beam clash/i.test(String(h)))return;return _ciFeed.apply(this,arguments);};
// achievements: hold the pop-up until the match ends
const CINE_ACH=[];const _ciAch=achGive;achGive=function(id){if(cineOn()&&!ACHS.u[id]&&!game.practice){if(CINE_ACH.indexOf(id)<0)CINE_ACH.push(id);return;}return _ciAch.apply(this,arguments);};
onEv('matchEnd',()=>{const L=CINE_ACH.splice(0);L.forEach((id,i)=>setTimeout(()=>_ciAch(id),1800+i*900));});

/* ---------- weight & drama ---------- */
const CN={punch:0};
onEv('hit',(att,def,dmg,o)=>{if(!att||!def||SET.cinematic===false)return;const meIn=att===ME||def===ME,near=ME&&def.pos.distanceTo(ME.pos)<22;if(!meIn&&!near)return;
  const ult=att.state==='ult',sp=att.state==='special',big=ult||(o&&o.heavy&&dmg>=10)||dmg>=14;if(!big)return;
  hitStop(ult?.16:sp?.12:.1);CN.punch=Math.min(10,CN.punch+(ult?8:5));
  if(meIn||dmg>=18)impactFlash(ult?.55:.32,ult?att.hero.color:0xffffff);
  if(ult&&o&&(o.launch||o.kb>12)&&NET.role==='off'&&!game.slowT)game.slowT=.35;});
onEv('kill',(d,a)=>{if(SET.cinematic===false||NET.role!=='off'||!ME)return;if(a===ME||d.pos.distanceTo(ME.pos)<18){if(!(typeof KC!=='undefined'&&KC.on))game.slowT=Math.max(game.slowT,.55);}});
function impactFlash(a,col){const e=$('impactFx');if(!e)return;e.style.setProperty('--c','#'+new THREE.Color(col).getHexString());e.style.setProperty('--a',a);e.classList.remove('on');void e.offsetWidth;e.classList.add('on');}
const _ciCam=updateCamera;updateCamera=function(dt){const r=_ciCam.apply(this,arguments);
  if(CN.punch>.01){camera.fov-=CN.punch;camera.updateProjectionMatrix();CN.punch*=Math.exp(-dt*7);camera.fov+=CN.punch;camera.updateProjectionMatrix();}
  const bars=$('cineBars');if(bars)bars.classList.toggle('on',!!((game.cine||(typeof HCAM!=='undefined'&&HCAM.on)||(typeof DCAM!=='undefined'&&DCAM.on))&&SET.cinematic!==false&&inMatch()));return r;};
(function(){if(!$('impactFx')){const d=document.createElement('div');d.id='impactFx';document.body.appendChild(d);}
  if(!$('cineBars')){const d=document.createElement('div');d.id='cineBars';d.innerHTML='<i></i><i></i>';document.body.appendChild(d);}
  document.body.classList.toggle('cineM',SET.cinematic!==false);setInterval(()=>document.body.classList.toggle('cineM',SET.cinematic!==false),1000);})();
;

/* ======================== SIGS ======================== */
/* SIGNATURES — every inspired fighter gets the HEIR treatment:
   1) a constant signature look (like HEIR's green lightning) that says who they are at a glance
   2) moves that didn't fit the inspiration replaced with ones that do
   3) a directed cinematic for their ultimate: a slow close-up while it charges, then a wide shot of it landing,
      letterbox bars, and the camera follows the impact (for the user and anyone within 35 m)
   All original designs; inspirations are credited in credits.js. */
const SIG_C={},nc=(f,R)=>nearCam(f.pos,R||38);
function sHead(f){return f.chest(new V3()).add(TMP2.set(0,.55,0));}
function sSide(f,s,up){const fw=f.fwd(),sd=new V3(fw.z,0,-fw.x).multiplyScalar(s);return f.chest(new V3()).add(sd).add(TMP2.set(0,up||0,0));}
function pf(p,col,o){burst(o&&o.smk?SMK:ADD,p,1,Object.assign({colors:Array.isArray(col)?col:[col],speed:.6,up:1.5,life:.5,size:.18,size1:0,bright:2},o||{}));}
const SIG={
  // half ice, half fire: frost mist rises off his right side, embers off his left
  solstice(f){if(Math.random()<.5)pf(sSide(f,-.3,rand(-.2,.4)),[0xcff4ff,0xffffff],{up:1.2,life:.6,size:.22});if(Math.random()<.5)pf(sSide(f,.3,rand(-.2,.4)),[0xff6a1a,0xffc04a],{up:2.4,life:.4,size:.18,bright:2.4});},
  // engines in his calves: exhaust jets behind his legs while moving
  piston(f){const sp=Math.hypot(f.vel.x,f.vel.z);if(sp<3||Math.random()>.8)return;const fw=f.fwd();for(const s of [-.14,.14]){const p=f.pos.clone().add(TMP2.set(fw.z*s-fw.x*.25,.45,-fw.x*s-fw.z*.25));
    ADD.spawn(p.x,p.y,p.z,-fw.x*sp*.6,rand(0,.5),-fw.z*sp*.6,..._rgb(Math.random()<.5?0x8ad8ff:0xffffff,2),.18,.2,.02,0,0);}},
  // red glowing eyes and floating hair while his stare is erasing someone
  snare(f){const on=f.eyeT>(f._eyeP||0);f._eyeP=f.eyeT||0;if(!on)return;const h=sHead(f),fw=f.fwd(),sd=new V3(fw.z,0,-fw.x);
    for(const s of [-.07,.07]){const e=h.clone().addScaledVector(fw,.2).addScaledVector(sd,s);pf(e,[0xff2a2a,0xffffff],{speed:.05,up:0,life:.12,size:.12,bright:3});}if(Math.random()<.3)pf(h.clone().add(TMP2.set(0,.25,0)),0x2a2a2a,{smk:1,up:1.5,life:.4,size:.12});},
  // two compressed marbles orbit his hand
  marble(f){if(!SIG_C.mb)SIG_C.mb=0;const h=limbPos(f,'r',new V3()),t=game.time*4;for(let k=0;k<2;k++){const a=t+k*Math.PI;const p=h.clone().add(TMP2.set(Math.cos(a)*.35,.15+Math.sin(a*1.3)*.1,Math.sin(a)*.35));pf(p,[0x6ad8ff,0xffffff],{speed:0,up:0,life:.07,size:.13,bright:2.6});}},
  // unstable doubles: ghostly afterimages flicker off him when he moves fast
  legion(f){const sp=Math.hypot(f.vel.x,f.vel.z);if(sp<6||Math.random()>.25)return;pf(f.chest(new V3()).add(TMP2.set(rand(-.3,.3),rand(-.6,.6),rand(-.3,.3))),[0x5affd8,0xd8d8ff],{speed:.3,up:0,life:.35,size:.5,bright:1.4});},
  // a sniper's laser sight to her target, and a hot glow at the rifle arm
  recoil(f){const h=limbPos(f,'r',new V3());if(Math.random()<.4)pf(h,[0xffd23f,0xff7a2a],{speed:.2,up:.3,life:.15,size:.1,bright:2.6});const T=f.tgt;
    if(T&&!T.dead&&T.pos.distanceTo(f.pos)<45&&Math.random()<.35){const to=T.chest(new V3());bolt(h,to,0xff2a2a,.012,.06);pf(to,0xff2a2a,{speed:0,up:0,life:.08,size:.14,bright:3});}},
  // blood drips from her hands
  crimson(f){if(Math.random()<.25){const h=limbPos(f,Math.random()<.5?'r':'l',new V3());ADD.spawn(h.x,h.y,h.z,rand(-.2,.2),-.5,rand(-.2,.2),..._rgb(0xc4102a,1.3),.6,.08,.06,9,0);}},
  // steel glints run along the blade bundle
  sawback(f){if(Math.random()<.3){const h=limbPos(f,'r',new V3()).add(TMP2.set(rand(-.3,.3),rand(0,.8),rand(-.3,.3)));pf(h,[0xffffff,0xd8e0e8],{speed:.4,up:.2,life:.15,size:.12,bright:3});}},
  // red restructuring cracks crawl over his hands
  resect(f){if(Math.random()<.35){const h=limbPos(f,Math.random()<.5?'r':'l',new V3());const b=h.clone().add(TMP2.set(rand(-.25,.25),rand(-.25,.25),rand(-.25,.25)));bolt(h,b,0xff2a3a,.02,.1);}},
  // stored kinetic energy glows inside him while he holds it
  cushion(f){if(!(f.absT>0||f.stored>0)&&Math.random()>.12)return;pf(f.chest(new V3()).add(TMP2.set(rand(-.5,.5),rand(-.4,.4),rand(-.5,.5))),[0xffd23f,0xfff0a0],{speed:.4,up:.4,life:.4,size:.2,bright:2});},
  // acid drips off her hands and feet and sizzles
  corrosa(f){if(Math.random()<.3){const h=limbPos(f,pick(['r','l','f']),new V3());ADD.spawn(h.x,h.y,h.z,rand(-.2,.2),-.3,rand(-.2,.2),..._rgb(pick([0x9aff3a,0xff6ad8]),1.6),.5,.09,.05,8,0);}},
  // a long blood-red scarf streams behind him
  verdict(f){const sp=Math.hypot(f.vel.x,f.vel.z);const n=sHead(f).add(TMP2.set(0,-.35,0));if(f._vp&&(sp>2||Math.random()<.3)){const tail=f._vp.clone().add(TMP2.set(0,-.15,0));trailSeg(tail,n,0x9a0a1a,.09,.5);}f._vp=n;},
  // stars sparkle around her
  decree(f){if(Math.random()<.4){const a=Math.random()*6.28;pf(f.chest(new V3()).add(TMP2.set(Math.cos(a)*.8,rand(-.6,1),Math.sin(a)*.8)),[0xffffff,0xff4a5a,0x4a8aff],{speed:.2,up:.3,life:.45,size:.16,bright:2.8});}},
  // skid streaks under his hands and feet when he's sliding fast
  skitter(f){const sp=Math.hypot(f.vel.x,f.vel.z);if(sp<8||Math.random()>.7)return;const p=f.pos.clone().add(TMP2.set(rand(-.3,.3),.08,rand(-.3,.3)));pf(p,[0x2aff6a,0xffffff],{speed:.2,up:0,life:.3,size:.16,bright:2});if(Math.random()<.3)dust(f.pos,1,.4);},
  // dust kicks up from his heavy steps; steam off his knuckles
  oldguard(f){if(Math.random()<.15)pf(limbPos(f,Math.random()<.5?'r':'l',new V3()),[0xd8d8d8],{smk:1,up:.8,life:.6,size:.12,size1:.4});},
  // music notes float off her as she moves
  hopstar(f){if(Math.random()<.12)pf(f.chest(new V3()).add(TMP2.set(rand(-.6,.6),rand(.2,1),rand(-.6,.6))),[0xff6ad8,0x6af0ff,0xffffff],{speed:.3,up:1.2,life:.8,size:.22,bright:2.4});},
  // celebrity glamour: sparkles and the odd camera flash
  headliner(f){if(Math.random()<.25)pf(f.chest(new V3()).add(TMP2.set(rand(-.6,.6),rand(-.8,1),rand(-.6,.6))),[0xffd23f,0xffffff],{speed:.2,up:.4,life:.35,size:.14,bright:3});if(Math.random()<.01)flashLight(f.chest(new V3()),0xffffff,4);},
  // spirit pressure rises off him (red-black while released)
  zanshin(f){if(Math.random()<.45){const rel=f.relT>0;pf(f.pos.clone().add(TMP2.set(rand(-.5,.5),rand(0,1.6),rand(-.5,.5))),rel?[0xff2a2a,0x2a0a0a]:[0x9ad8ff,0xffffff],{speed:.2,up:2.6,life:.5,size:.2,bright:rel?1.6:2.2});}},
  // raw output flickers off his fingertips
  torrent(f){if(Math.random()<.4){const h=limbPos(f,Math.random()<.5?'r':'l',new V3());bolt(h,h.clone().add(TMP2.set(rand(-.3,.3),rand(-.3,.3),rand(-.3,.3))),0x9ad8ff,.025,.08);}}};
onEv('tick',dt=>{for(const f of FS){if(f.dead||!nc(f))continue;const id=f.hero&&f.hero.id,fn=SIG[id];if(!fn)continue;try{fn(f,dt);}catch(e){}}});

/* ---------- moves that now match the inspiration (custom extra moves, run by XCUSTOM in heir.js) ---------- */
Object.assign(XCUSTOM,{
  // SOLSTICE — GLACIER WALL: a towering wall of ice tears across the ground, freezing everyone it catches
  icewall(f){const t=f.stateT,V=f.vf;if(!V.go){V.go=1;const T=tgtOf(f,20);if(T)faceTo(f,T);V.fw=f.fwd();V.o=f.pos.clone();V.d=1;V.hit={};shake(.35,f.pos);xSnd(f.pos,()=>{AU.boom(false);AU.whoosh(true);});}
    f.poseKey=t<.15?'specw':'spech';const reach=Math.min(16,1+t*42);
    while(V.d<reach){const p=V.o.clone().addScaledVector(V.fw,V.d),sd=new V3(V.fw.z,0,-V.fw.x);for(let k=-1;k<=1;k++){const q=p.clone().addScaledVector(sd,k*1.1);crag(q.x,q.z,(k?2.2:3.6)+V.d*.1+rand(0,.6),3.5,0xcff4ff);}
      burst(ADD,p.clone().add(TMP2.set(0,1,0)),5,{colors:[0xcff4ff,0xffffff],speed:4,up:3,life:.5,size:.3,size1:0,bright:2});dust(p,2,.6);
      for(const o of foes(f,3,p)){if(V.hit[o.id])continue;V.hit[o.id]=1;hitO(f,o,{dmg:12,kb:2,up:6,stun:1.3,freeze:1});}V.d+=1.3;}
    if(t>.65)f.set(f.onGround?'idle':'air');return 10;},
  // MARBLE — UNPACK: tosses a marble that unpacks into a burst of compressed rubble where it lands
  unpack(f){const t=f.stateT,V=f.vf;if(!V.go){V.go=1;const T=tgtOf(f,18);if(T)faceTo(f,T);V.to=T?T.pos.clone():f.pos.clone().addScaledVector(f.fwd(),10);V.to.y=floorAt(V.to.x,V.to.z,f.pos.y+2);V.from=limbPos(f,'r',new V3());
      V.m=new THREE.Mesh(new THREE.SphereGeometry(.16,12,10),new THREE.MeshStandardMaterial({color:0x6ad8ff,emissive:0x2a8aff,emissiveIntensity:1.2,roughness:.1}));scene.add(V.m);xSnd(f.pos,()=>AU.whoosh(false));}
    f.poseKey=t<.12?'throwS':'spech';const k=Math.min(1,t/.45);if(V.m){V.m.position.lerpVectors(V.from,V.to,k);V.m.position.y+=Math.sin(k*Math.PI)*2.2;}
    if(k>=1&&!V.pop){V.pop=1;if(V.m){scene.remove(V.m);V.m.geometry.dispose();V.m.material.dispose();V.m=null;}const p=V.to;
      flashLight(p.clone().add(TMP2.set(0,1,0)),0x6ad8ff,10);ring(p.clone().add(TMP2.set(0,.6,0)),0x6ad8ff,3,.25,false,2.6);
      if(typeof physRing==='function')physRing({style:'earth',size:1.1,c1:0x8a7a6a},p,2.4,9);debris(p.clone().add(TMP2.set(0,.8,0)),16,0,12,.5);shake(.4,p);xSnd(p,()=>{AU.boom(false);AU.crash&&AU.crash();});
      for(const o of foes(f,3.6,p))hitO(f,o,{dmg:15,kb:10,up:8,stun:.6,launch:true});}
    if(t>.75){if(V.m){scene.remove(V.m);V.m=null;}f.set(f.onGround?'idle':'air');}return 10;},
  // RECOIL — CURVED SHOT: a round that bends through the air around cover to find its target
  curve(f){const t=f.stateT,V=f.vf;f.poseKey='aim';if(!V.go){V.go=1;V.T=tgtOf(f,60)||nearestEnemy(f,60);if(V.T)faceTo(f,V.T);xSnd(f.pos,()=>{AU.gun?AU.gun():AU.boom(false);});}
    if(t>.18&&!V.f){V.f=1;const a=limbPos(f,'r',new V3()),T=V.T,b=T&&!T.dead?T.chest(new V3()):a.clone().addScaledVector(f.fwd(),40);const fw=f.fwd(),sd=new V3(fw.z,0,-fw.x);
      const mid=a.clone().lerp(b,.5).addScaledVector(sd,a.distanceTo(b)*.35*(Math.random()<.5?1:-1)).add(TMP2.set(0,a.distanceTo(b)*.18,0));const cv=new THREE.QuadraticBezierCurve3(a,mid,b);let prev=a;
      for(let s=1;s<=14;s++){const p=cv.getPoint(s/14);trailSeg(prev,p,0xffd23f,.05,.35);prev=p;}burst(ADD,b,16,{colors:[0xffd23f,0xffffff],speed:7,life:.3,size:.3,size1:0,bright:2.6});
      if(T&&!T.dead)hitO(f,T,{dmg:18,kb:8,up:3,stun:.5,mark:1});}
    if(t>.5)f.set(f.onGround?'idle':'air');return 10;}});
// assign them to the fighters' extra-move slots (and fix Corrosa's doubled Acid Pool → Acid Shot)
(function(){const ab=(h,o)=>sanitizeAbil(Object.assign({colors:[h.color,h.accent]},o));
  const SET1=[['solstice',1,{name:'GLACIER WALL',form:'wave',style:'ice',shape:'snowflake',fx:['freeze']},'icewall'],['marble',0,{name:'UNPACK',form:'bolt',style:'crystal',shape:'orb',fx:[]},'unpack'],
    ['recoil',0,{name:'CURVED SHOT',form:'bolt',style:'metal',shape:'bullet',fx:[]},'curve']];
  for(const [id,i,o,c] of SET1){const h=HEROES.find(x=>x.id===id);if(!h)continue;const L=xMoves(h);L[i]=Object.assign(ab(h,o),{custom:c});}
  const C=HEROES.find(x=>x.id==='corrosa');if(C){const L=xMoves(C);L[0]=ab(C,{name:'ACID SHOT',form:'volley',style:'poison',shape:'bubble',fx:['poison'],count:4});}})();

/* ---------- directed ultimates ---------- */
const DCAM={on:false};
const DCAM_SKIP={heir:1};   // HEIR has his own director
onEv('ult',f=>{if(!f||!f.hero||!INSPIRED[f.hero.id]||DCAM_SKIP[f.hero.id]||SET.cinematic===false||!ME)return;if(f!==ME&&f.pos.distanceTo(ME.pos)>35)return;
  const T=tgtOf(f,30);DCAM.on=true;DCAM.f=f;DCAM.t0=game.time;DCAM.T=T;DCAM.hit=null;DCAM.side=Math.random()<.5?1:-1;});
onEv('hit',(a,d)=>{if(DCAM.on&&a===DCAM.f&&a.state==='ult'&&!DCAM.hit){DCAM.hit=d;DCAM.hitT=game.time;}});
const _dcCam=updateCamera;updateCamera=function(dt){const r=_dcCam.apply(this,arguments);if(!DCAM.on)return r;const f=DCAM.f,e=game.time-DCAM.t0;
  if(!f||f.dead||!inMatch()||e>4||(e>.6&&f.state!=='ult')){DCAM.on=false;return r;}
  const fw=f.fwd(),sd=new V3(fw.z,0,-fw.x).multiplyScalar(DCAM.side),c=f.chest(new V3());let pos,look,fov;
  if(e<.9){const a=.6+e*1.1;pos=c.clone().addScaledVector(fw,Math.cos(a)*5.8).addScaledVector(sd,Math.sin(a)*5.8).add(TMP2.set(0,.1,0));look=c;fov=46;}
  else{const tgt=DCAM.hit&&!DCAM.hit.dead?DCAM.hit.pos:DCAM.T&&!DCAM.T.dead?DCAM.T.pos:f.pos.clone().addScaledVector(fw,9);const mid=f.pos.clone().lerp(tgt,.5),span=Math.max(6,f.pos.distanceTo(tgt));
    pos=mid.clone().addScaledVector(sd,span*.9+5).addScaledVector(fw,-span*.25).add(TMP2.set(0,3.5+span*.12,0));look=mid.clone().add(TMP2.set(0,1.2,0));fov=DCAM.hit&&game.time-DCAM.hitT<.25?56:64;}
  {const kk=rayBld(look,pos,16);if(kk<1)pos=look.clone().lerp(pos,Math.max(.3,kk*.9));}
  const k=1-Math.exp(-(e<.9?12:5)*dt);camera.position.lerp(pos,k);camera.lookAt(look);camera.fov=lerp(camera.fov,fov,k);camera.updateProjectionMatrix();
  const bars=$('cineBars');if(bars)bars.classList.add('on');return r;};
onEv('matchEnd',()=>{DCAM.on=false;});
;

/* ======================== ANIM ======================== */
/* ANIMATION — smoother motion everywhere, and ultimates that act out what they do.
   SMOOTHING: every joint now follows its target pose with a critically-damped spring (in fighter.js applyPose),
     so limbs accelerate and settle instead of snapping, and it looks the same at any frame rate. Attacks stay quick.
   ULTIMATE ANIMATIONS: every ultimate is classed by what it does, and the fighter performs it:
     punch    — twist back into a deep wind-up, then one huge straight punch held through the impact
     beam     — hands drawn to the hip to charge, then both palms thrust forward, trembling with the output
     slam     — crouch, leap with both fists overhead, then the downward slam
     barrage  — wind-up, then a blur of alternating punches ending in a finisher
     aoe      — curl in tight, then explode outward, arms and legs flung wide
     sky      — both arms raised to the sky, then one arm brought down to call it in
     ground   — drop to one knee and slam a palm into the ground
     slash    — blade drawn back overhead, then alternating wide cuts
     rush     — low sprinting lunge
     shot     — braced aim with recoil kicks
     roar     — curl in, then a flexing power-up roar
     command  — a commanding point and outstretched hand
     gaze     — the stare
   The wind-up plays during the ult's charge-up, the action once it fires. Ults that already have their own
   specific choreography (Legacy Strike, Street Surge, the leaping slams…) keep it. */
Object.assign(POSES,{
  ultWind:b_({sy:-1.05,sx:.12,hy:-.3,rSx:.95,rSz:-.35,rE:-1.7,lSx:-1.3,lSz:.1,lE:-.45,lHx:-.85,lK:1.15,rHx:.45,rK:.6,hd:.15}),
  ultPunch:b_({sy:.95,sx:.32,hy:-.24,rSx:-1.62,rSz:.02,rE:0,lSx:.45,lSz:.55,lE:-1.45,lHx:-.95,lK:.85,rHx:.65,rK:.1,hd:.1}),
  beamCup:b_({sy:-.65,sx:.05,hy:-.26,lSx:.45,lSz:.65,lE:-1.95,rSx:.55,rSz:-.5,rE:-1.95,lHx:-.55,lK:.85,rHx:.35,rK:.6}),
  beamPush:b_({sx:.2,hy:-.16,lSx:-1.52,lSz:-.28,lE:-.12,rSx:-1.52,rSz:.28,rE:-.12,lHx:-.65,lK:.75,rHx:.55,rK:.3}),
  armsUp:b_({sx:-.28,hd:-.45,hy:.02,lSx:-2.95,lSz:.38,lE:-.1,rSx:-2.95,rSz:-.38,rE:-.1,lHz:.12,rHz:-.12}),
  skyCall:b_({sx:.1,hd:-.1,sy:.25,rSx:-1.7,rSz:-.05,rE:-.05,lSx:-2.8,lSz:.3,lE:-.15,lHx:-.4,lK:.4,rHx:.3}),
  burstIn:b_({hy:-.38,sx:.6,hd:.45,lSx:-.6,lSz:-.5,lE:-2.25,rSx:-.6,rSz:.5,rE:-2.25,lHx:-.95,lK:1.35,rHx:-.95,rK:1.35}),
  burstOut:b_({sx:-.38,hd:-.4,hy:.06,lSx:-.7,lSz:1.55,lE:0,rSx:-.7,rSz:-1.55,rE:0,lHz:.38,rHz:-.38,lK:.08,rK:.08}),
  kneelPalm:b_({hy:-.58,sx:.85,hd:.3,rSx:-1.25,rSz:-.05,rE:-.08,lSx:.25,lSz:.5,lE:-1.05,lHx:-1.45,lK:2.1,rHx:.65,rK:2.3}),
  roar:b_({sx:-.38,hd:-.6,hy:-.1,lSx:-.2,lSz:1.25,lE:-1.7,rSx:-.2,rSz:-1.25,rE:-1.7,lHz:.32,rHz:-.32,lK:.38,rK:.38}),
  slashWind:b_({sy:-.95,sx:-.1,hy:-.22,rSx:-2.65,rSz:-.6,rE:-.6,lSx:-2.45,lSz:.2,lE:-.8,lHx:-.75,lK:.95,rHx:.3}),
  braceAim:b_({sy:.15,sx:.12,hy:-.2,rSx:-1.55,rSz:.05,rE:-.05,lSx:-1.45,lSz:-.35,lE:-.65,lHx:-.6,lK:.8,rHx:.5,rK:.45}),
  recoilK:b_({sy:.1,sx:-.12,hy:-.14,rSx:-1.85,rSz:.05,rE:-.35,lSx:-1.6,lSz:-.35,lE:-.9,lHx:-.5,lK:.7,rHx:.55,rK:.4,hd:-.1})});
const UA_KIND={supernova:'aoe',tidal:'beam',tempest:'rush',chain:'barrage',cataclysm:'punch',thunderdome:'sky',eclipse:'roar',meteor:'sky',unbreakable:'rush',skyfall:'sky',
  singularity:'command',thousandcuts:'slash',tectonic:'slam',bloodarrow:'beam',collapse:'ground',arsenal:'command',stopmotion:'barrage',azureinferno:'aoe',abyss:'command',
  sealedarena:'ground',dominion:'slash',permafrost:'ground',overdrive:'rush',erasure:'gaze',curtaincall:'command',sanctuary:'aoe',deadeye:'shot',bloodfrenzy:'slash',
  colossus:'slash',reassemble:'ground',release:'punch',acidveil:'aoe',execution:'slash',absolute:'command',streetsurge:'rush',beatdown:'barrage',showstopper:'sky',
  premiere:'punch',finalrelease:'roar',absdread:'aoe',legacy:null};
const UA_ALT={cinder:'sky',riptide:'aoe',gale:'aoe',nitro:'sky',titan:'slam',volta:'beam',umbra:'sky',drift:'aoe',bastion:'roar',quill:'slam',void:'aoe',ronin:'slash',quake:'ground',
  marrow:'ground',entropy:'ground',sovereign:'command',strobe:'slash',pyre:'sky',warp:'command',hex:'sky',scathe:'ground',solstice:'aoe',piston:'rush',snare:'command',
  marble:'sky',legion:'slam',recoil:'shot',crimson:'roar',sawback:'slash',resect:'roar',cushion:'aoe',corrosa:'sky',verdict:'command',decree:'command',skitter:'rush',
  oldguard:'roar',hopstar:'slam',headliner:'command',zanshin:'roar',dread:'roar',heir:'command'};
const UA_FORM={beam:'beam',burst:'aoe',zone:'ground',rain:'sky',dash:'rush',slam:'slam',summon:'sky',cone:'beam',bolt:'punch',volley:'barrage',grab:'command',pillar:'ground',orbit:'roar',shield:'roar',buff:'roar',blink:'rush',wave:'beam'};
function ultKind(f){const h=f.hero;if(f.ultAlt){const k=KIT(h,'alt');if(k==='cab'){const A=h.cab&&h.cab.ultAlt;return A?UA_FORM[A.form]:null;}return UA_ALT[k]||null;}
  if(h.ult==='cab'){const A=h.cab&&h.cab.ult;return A?UA_FORM[A.form]:null;}return UA_KIND[h.ult]!==undefined?UA_KIND[h.ult]:'roar';}
// wind-up pose (during the charge-up) and action pose (r = seconds since it fired, D = its length)
const UA_PRE={punch:'ultWind',beam:'beamCup',slam:'burstIn',barrage:'ultWind',aoe:'burstIn',sky:'armsUp',ground:'burstIn',slash:'slashWind',rush:'ultWind',shot:'braceAim',roar:'burstIn',command:'point',gaze:'stare'};
function ultActPose(kind,f,r,D){const end=D-r;   // the wind-up already played during the charge-up, so the release is immediate
  switch(kind){
    case 'punch':return 'ultPunch';
    case 'beam':return 'beamPush';
    case 'slam':return (f.onGround&&r>.3)?'slamLand':'slamAir';
    case 'barrage':if(end<.35)return 'ultPunch';return (Math.floor(r/.085)%2)?'jabLh':'jabRh';
    case 'aoe':return 'burstOut';
    case 'sky':return r<.15?'armsUp':'skyCall';
    case 'ground':return 'kneelPalm';
    case 'slash':return (Math.floor(r/.2)%2)?'slashL':'slash';
    case 'rush':return 'dash';
    case 'shot':return (r%.55)<.1?'recoilK':'braceAim';
    case 'roar':return 'roar';
    case 'command':return r<.3?'point':'command';
    case 'gaze':return 'stare';}return null;}
// these are what ult code uses as a placeholder; anything more specific is the ult's own choreography and is kept
const UA_GENERIC={charge:1,specw:1,spech:1,point:1,command:1,float:1,showcase:1,idle:1,guard:1,relaxed:1,undefined:1};
const _uaTP=Fighter.prototype.targetPose;Fighter.prototype.targetPose=function(dt){
  if(this.state==='ult'&&this.hero){if(!this._uaK||this._uaS!==this._ultId){this._uaS=this._ultId;this._uaK=ultKind(this);this._uaA=null;}
    const kind=this._uaK;if(kind&&UA_GENERIC[this.poseKey]){
      if(!this.u1)this.poseKey=UA_PRE[kind]||'charge';
      else{if(this._uaA==null)this._uaA=this.stateT;const r=this.stateT-this._uaA,D=Math.max(.6,(this.uEnd<50?this.uEnd:this._uaA+2.5)-this._uaA);const k=ultActPose(kind,this,r,D);if(k)this.poseKey=k;}}}
  else if(this._uaK){this._uaK=null;}
  const P=_uaTP.apply(this,arguments);
  // a trembling push while a beam is pouring out
  if(this.state==='ult'&&this._uaK==='beam'&&this.u1&&P){const j=Math.sin(game.time*55)*.035;P.lSx+=j;P.rSx-=j;}
  return P;};
const _uaStart=Fighter.prototype.startUlt;Fighter.prototype.startUlt=function(){this._ultId=(this._ultId||0)+1;this._uaK=null;return _uaStart.apply(this,arguments);};
;

/* ======================== ARENAPING ======================== */
/* ARENA PING — in Arena mode, PING (G · middle mouse · L3) sends out a sonar pulse that reveals every enemy for 5 s:
   a red marker over each one (seen through walls) with its distance, and an arrow at the screen edge for anyone
   off-screen. 10 s cooldown; while it's cooling down, G falls back to the normal team ping. Bots don't use it.
   Outside Arena, G is the normal ping. */
const APING={cd:0,until:0,els:{}};
function arenaPing(){if(!ME||ME.dead||!isArena())return false;if(game.time<APING.cd)return false;
  APING.cd=game.time+10;APING.until=game.time+5;const p=ME.pos.clone();
  for(let k=0;k<3;k++)setTimeout(()=>{if(inMatch())ring(TMP2.set(p.x,p.y+.15,p.z).clone(),0xff3a4a,60,1.1,true,1.6);},k*180);
  try{AU.init();AU.tone('sine',1200,700,.5,.07);setTimeout(()=>AU.tone('sine',1200,700,.4,.05),220);}catch(e){}
  return true;}
const _apPing=doPing;doPing=function(){if(isArena()&&arenaPing())return;return _apPing.apply(this,arguments);};
// markers
onEv('tick',()=>{const box=$('apMarks');if(!box)return;const on=inMatch()&&isArena()&&ME&&game.time<APING.until;
  const hint=$('apHint');if(hint){const show=inMatch()&&isArena()&&ME&&!ME.dead;hint.style.display=show?'block':'none';if(show){const cd=Math.max(0,APING.cd-game.time);hint.innerHTML=cd>0?`<kbd>G</kbd> PING · ${Math.ceil(cd)}s`:`<kbd>G</kbd> PING ENEMIES`;hint.classList.toggle('ready',cd<=0);}}
  const seen={};if(on){const W=innerWidth,H=innerHeight,v=new V3();
    for(const f of FS){if(f===ME||f.dead||ally(f,ME))continue;seen[f.id]=1;let el=APING.els[f.id];if(!el){el=document.createElement('div');el.className='apm';el.innerHTML='<i></i><span></span>';box.appendChild(el);APING.els[f.id]=el;}
      v.copy(f.pos);v.y+=2.4;const d=Math.round(f.pos.distanceTo(ME.pos));v.project(camera);let x=(v.x*.5+.5)*W,y=(-v.y*.5+.5)*H;const behind=v.z>1;
      let off=behind||x<20||x>W-20||y<20||y>H-20;if(behind){x=W-x;y=H-y;}
      if(off){const cx=W/2,cy=H/2,dx=x-cx,dy=y-cy,s=Math.min((W/2-34)/Math.abs(dx||1e-3),(H/2-34)/Math.abs(dy||1e-3));x=cx+dx*s;y=cy+dy*s;el.style.setProperty('--r',Math.atan2(dy,dx)+'rad');}
      el.classList.toggle('off',off);el.style.transform=`translate(${x}px,${y}px)`;el.querySelector('span').textContent=d+'m';el.style.setProperty('--c',f.hero.css);el.style.opacity=Math.min(1,(APING.until-game.time)/1);}}
  for(const id in APING.els){if(!seen[id]){APING.els[id].remove();delete APING.els[id];}}});
onEv('matchStart',()=>{APING.cd=0;APING.until=0;});
(function(){if(!$('apMarks')){const d=document.createElement('div');d.id='apMarks';document.body.appendChild(d);}if(!$('apHint')){const d=document.createElement('div');d.id='apHint';document.body.appendChild(d);}})();
;
