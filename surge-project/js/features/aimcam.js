/* ======================== ANIM2 ======================== */
/* ANIMATION 2 — a layer of secondary motion on top of every fighter's poses, so movement reads as alive and weighty:
   • idle: breathing (chest and shoulders rise), a slow weight shift from foot to foot, small head and hand fidgets
   • head tracking: fighters turn their head (and a little of the chest) toward their target or the nearest enemy
   • running: hips and shoulders counter-rotate with each stride, arms pump with the stride, the head stays steady
   • attacks: wind-up twist away from the striking side, a snap through the strike, a lunge of the chest, follow-through
     that settles out; heavy attacks swing bigger
   • hit reactions: the body recoils away from where the hit came from (bends, twists, the head snaps, arms fly),
     scaled by damage, and wobbles back
   • landing: knees absorb the fall, the chest dips, arms drop — harder landings absorb more
   • jumping: knees tuck at the top of the jump; dashing stretches the body into the dash
   Purely visual. */
const A2_ANIM={};
function a2Look(f){let T=f.tgt&&!f.tgt.dead?f.tgt:null;if(!T){let bd=14;for(const o of FS){if(o===f||o.dead||ally(o,f))continue;const d=o.pos.distanceTo(f.pos);if(d<bd){bd=d;T=o;}}}return T;}
onEv('hit',(a,d,dmg)=>{if(!d||!a||a===d||!d.rig)return;const dx=d.pos.x-a.pos.x,dz=d.pos.z-a.pos.z;const yaw=Math.atan2(dx,dz)-d.face;   // where the push goes, in the defender's frame
  const k=Math.min(1.2,.35+(dmg||4)/14);d._fl={x:Math.cos(yaw)*k,z:Math.sin(yaw)*k,t:0};});
const _a2AP=Fighter.prototype.applyPose;Fighter.prototype.applyPose=function(dt){const r=_a2AP.apply(this,arguments);if(!dt||this.state==='framed')return r;const R=this.rig;if(!R||!R.spine||!R.head)return r;
  const f=this,st=f.state,t=game.time+(f.id||0)*1.7,sp=Math.hypot(f.vel.x,f.vel.z);if(!nearCam(f.pos,60))return r;
  if(typeof isChi==='function'&&isChi(f)&&f.chi&&(f.chi.l===0||f.chi.amal||f._chSplit))return r;
  const S=f._a2||(f._a2={look:0,lookP:0,land:0,wasAir:false,tw:0});
  // the base pose only sets the hips' pitch and the head's nod: start these extra axes from zero every frame
  R.hips.rotation.y=0;R.hips.rotation.z=0;R.head.rotation.y=0;R.head.rotation.z=0;
  // ---- head tracking ----
  let ly=0,lp=0;if(!f.dead&&st!=='down'&&st!=='ko'&&st!=='fly'&&st!=='downed'){const T=a2Look(f);if(T){const dx=T.pos.x-f.pos.x,dz=T.pos.z-f.pos.z;let a=Math.atan2(dx,dz)-f.face;a=Math.atan2(Math.sin(a),Math.cos(a));
      if(Math.abs(a)<2.2){ly=clamp(a,-1,1)*.75;const dy=(T.pos.y-f.pos.y)/Math.max(2,Math.hypot(dx,dz));lp=clamp(-dy,-.4,.4);}}
    else if(st==='idle')ly=Math.sin(t*.37)*.35*Math.max(0,Math.sin(t*.13));}
  const kL=1-Math.exp(-6*dt);S.look+=(ly-S.look)*kL;S.lookP+=(lp-S.lookP)*kL;R.head.rotation.y+=S.look;R.head.rotation.x+=S.lookP;R.spine.rotation.y+=S.look*.18;
  // ---- idle: breathing and weight shift ----
  if(st==='idle'){const br=Math.sin(t*1.9),ws=Math.sin(t*.55);R.spine.rotation.x+=br*.018;R.lS.rotation.z+=br*.025;R.rS.rotation.z-=br*.025;
    R.hips.rotation.z+=ws*.035;R.spine.rotation.z-=ws*.03;R.lH.rotation.z-=ws*.03;R.rH.rotation.z-=ws*.03;R.lK.rotation.x+=Math.max(0,ws)*.08;R.rK.rotation.x+=Math.max(0,-ws)*.08;
    R.lE.rotation.x+=Math.sin(t*.9)*.03;R.rE.rotation.x+=Math.sin(t*.8+1)*.03;}
  // ---- running: counter-rotation ----
  if(st==='run'&&sp>1){const ph=f.runPh||0,s=Math.sin(ph),A=Math.min(1,sp/9);R.hips.rotation.y+=s*.16*A;R.spine.rotation.y-=s*.28*A;R.head.rotation.y+=s*.12*A;
    R.lE.rotation.x-=Math.max(0,s)*.25*A;R.rE.rotation.x-=Math.max(0,-s)*.25*A;R.hips.position.y+=Math.abs(Math.cos(ph))*.025*A;}
  // ---- attacks: wind-up, snap, follow-through ----
  if(st==='attack'&&f.move){const M=f.move,tt=f.stateT,side=M.limb==='l'?-1:1,big=M.heavy?1.5:1;let tw=0,lu=0;
    if(tt<M.st){const u=tt/Math.max(.01,M.st);tw=-side*.32*u*big;lu=-.05*u;}
    else if(tt<M.st+M.ac){const u=(tt-M.st)/Math.max(.01,M.ac);tw=side*(.42*Math.sin(u*Math.PI*.5))*big-side*.32*big*(1-u);lu=.16*Math.sin(u*Math.PI*.5)*big;}
    else{const u=Math.min(1,(tt-M.st-M.ac)/Math.max(.01,M.rc));tw=side*.42*big*(1-u)*(1+.15*Math.sin(u*9)*(1-u));lu=.16*big*(1-u);}
    S.tw+=(tw-S.tw)*(1-Math.exp(-22*dt));R.spine.rotation.y+=S.tw;R.hips.rotation.y-=S.tw*.35;R.spine.rotation.x+=lu;R.head.rotation.y-=S.tw*.4;}
  else S.tw*=Math.exp(-10*dt);
  // ---- hit reactions ----
  if(f._fl){const F=f._fl;F.t+=dt;const e=Math.exp(-F.t*7)*(1+Math.sin(F.t*24)*.25*Math.exp(-F.t*5));if(e<.01)f._fl=null;else{
    R.spine.rotation.x-=F.x*.38*e;R.spine.rotation.z+=F.z*.32*e;R.head.rotation.x-=F.x*.45*e;R.head.rotation.z+=F.z*.3*e;R.spine.rotation.y+=F.z*.25*e;
    R.lS.rotation.z+=.35*e*Math.abs(F.x);R.rS.rotation.z-=.35*e*Math.abs(F.x);R.lS.rotation.x-=.3*e;R.rS.rotation.x-=.3*e;R.hips.position.y-=.04*e;}}
  // ---- landing ----
  const air=!f.onGround;if(S.wasAir&&!air){S.land=Math.min(1,Math.max(.25,(S.fallV||0)/16));}S.wasAir=air;if(air)S.fallV=Math.max(0,-f.vel.y);
  if(S.land>.01){const e=S.land;R.lK.rotation.x+=.7*e;R.rK.rotation.x+=.7*e;R.lH.rotation.x-=.45*e;R.rH.rotation.x-=.45*e;R.hips.position.y-=.12*e;R.spine.rotation.x+=.28*e;R.lS.rotation.z+=.3*e;R.rS.rotation.z-=.3*e;S.land*=Math.exp(-9*dt);}
  // ---- jumping and dashing ----
  if(st==='air'){const up=clamp(f.vel.y/10,-1,1),apex=1-Math.abs(up);R.lK.rotation.x+=apex*.45;R.rK.rotation.x+=apex*.6;R.lH.rotation.x-=apex*.3;R.rH.rotation.x-=apex*.4;
    if(up>0){R.lS.rotation.z+=.2*up;R.rS.rotation.z-=.2*up;}}
  if(st==='dash'){R.spine.rotation.x+=.22;R.lS.rotation.x+=.5;R.rS.rotation.x+=.5;R.head.rotation.x-=.15;}
  return r;};
;

/* ======================== FIXES ======================== */
/* Glitch fixes that cut across systems.
   1. No dashing / flying / lunging through walls. The physics step only pushed a fighter out of whatever wall it ENDED
      inside, so a fast dash (or a launch, or a frame hitch) could carry it past the middle of a thin wall and out the
      far side. Now the whole stretch a fighter covered this frame is checked against the static walls at chest height,
      and it stops at the first one it would have passed through (dashes stop dead; launched fighters slam into it).
      Teleports (more than 7 m in one frame) are left alone, and so is ending up standing on top of the thing (vaults,
      steps). A slow frame used to be enough to walk through a thin wall: from the station hall that meant popping up
      through the street (anything outside the hall has the street as its floor).
   2. Never pop up through the street from underground (outside the stairwell): whatever caused it, you're put back. */
function sweepWall(x,z,y){if(BG_N!==BLD.length||BG_F!==BLD[0])bgBuild();const L=BG.get(Math.floor(x/BG_CELL)*1000+Math.floor(z/BG_CELL));if(!L)return null;
  for(const b of L)if(x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1&&y<b.h&&y>=(b.y0||0))return b;return null;}
const _tnUpd=Fighter.prototype.update;
Fighter.prototype.update=function(dt){const ox=this.pos.x,oy=this.pos.y,oz=this.pos.z;const r=_tnUpd.apply(this,arguments);
  if(this.dead||!world.visible||this.state==='framed'||this.state==='climb'||this.dormant)return r;
  const dx=this.pos.x-ox,dz=this.pos.z-oz,d=Math.hypot(dx,dz);
  if(oy<-1.2&&this.pos.y>-.45&&d<7&&typeof ugStair==='function'&&!ugStair(this.pos.x,this.pos.z)&&!ugStair(ox,oz)){
    this.pos.set(ox,oy,oz);this.vel.x=this.vel.z=0;if(this.vel.y>0)this.vel.y=0;if(this.rig&&this.rig.root)this.rig.root.position.copy(this.pos);return r;}
  if(d<.22||d>7)return r;
  if(sweepWall(ox,oz,oy+.9))return r;   // already overlapping something at the start: let the normal push-out deal with it
  const dy=this.pos.y-oy,n=Math.ceil(d/.18);
  for(let i=1;i<=n;i++){const k=i/n,x=ox+dx*k,z=oz+dz*k,b=sweepWall(x,z,oy+dy*k+.9);if(!b)continue;
    if(Math.abs(this.pos.y-b.h)<.12&&dy<1.6)continue;   // ended up standing on it: a vault / step-up, not a pass-through
    const kb=Math.max(0,(i-1)/n-.01),px=ox+dx*kb,pz=oz+dz*kb;
    this.pos.set(px,dy>.6?oy:oy+dy*kb,pz);if(dy>.6&&this.vel.y>0)this.vel.y=0;
    const ax=(px<=b.x0||px>=b.x1)?'x':'z',sp=Math.hypot(this.vel.x,this.vel.z);
    if(this.state==='fly'&&sp>7){wallHit(this);this.vel[ax]=-this.vel[ax]*.3;}else this.vel[ax]=0;
    this.wallT=game.time;this.wallN=ax==='x'?new V3(px<=b.x0?-1:1,0,0):new V3(0,0,pz<=b.z0?-1:1);this.wallB=b;
    pushOutBld(this.pos,.45);if(this.rig&&this.rig.root)this.rig.root.position.copy(this.pos);
    if(this.dashDir&&this.state==='dash'&&this===ME&&typeof shake==='function')shake(.12,this.pos);
    break;}
  return r;};
;

/* ======================== AIMCAM ======================== */
/* Over-the-shoulder camera for every fighter (the third-person-shooter view), with AIM on RIGHT CLICK.
   - The camera sits behind your right shoulder and the crosshair is the middle of the screen. Your swings, shots and
     specials go where the crosshair points (it ray-casts into the world: walls, floors and fighters).
   - RIGHT CLICK toggles AIM: the camera tucks in closer over the shoulder, the view zooms, mouse sensitivity drops, you
     move slower, can't sprint, and your fighter turns to face the crosshair. Click again to stop aiming.
     (Left click / J = light attack, K = heavy. On a controller, L3 toggles aim; on touch there's an AIM button.)
   - Settings > CAMERA VIEW switches back to the classic centred camera (right click is a heavy attack there again). */
if(SET.camStyle==null)SET.camStyle='shoulder';
(function(){const i=SET_ROWS.findIndex(r=>r[0]==='cursorLock');SET_ROWS.splice(i<0?SET_ROWS.length:i,0,['camStyle','CAMERA VIEW','choice',[['shoulder','OVER THE SHOULDER · RIGHT CLICK AIMS'],['classic','CLASSIC (CENTRED, RIGHT CLICK = HEAVY)']]]);})();
function shoulderCam(){return SET.camStyle!=='classic';}
var AIM={on:false,k:0,pt:new V3(0,1,0),tgt:null,dist:60,o:new V3(),d:new V3(0,0,1)};   // var: other files check it with typeof
function aimSens(){return AIM.on&&shoulderCam()?.6:1;}
function camPitchMin(){return shoulderCam()?-1:-.25;}
function aimFov(f){return shoulderCam()?lerp(f,48,AIM.k):f;}

/* ---------- the camera ---------- */
function camShoulder(F,dt){if(!shoulderCam())return false;
  AIM.k+=((AIM.on&&F===ME?1:0)-AIM.k)*(1-Math.exp(-13*dt));const a=AIM.k;
  const sc=Math.min(1.6,Math.max(.85,(F.hero&&F.hero.scale)||1)),spr=F.sprinting&&!AIM.on?.55:0;
  const D=lerp(3.85+spr,2.15,a)*sc,O=lerp(.74,.9,a)*Math.min(1.35,sc),up=lerp(1.62,1.58,a)*sc;
  const cp=Math.cos(camPitch),sp=Math.sin(camPitch),fx=Math.sin(camYaw)*cp,fy=-sp,fz=Math.cos(camYaw)*cp,rx=-Math.cos(camYaw),rz=Math.sin(camYaw);
  const hx=F.pos.x,hy=F.pos.y+up,hz=F.pos.z,head=TMP2.set(hx,hy,hz);
  // shoulder: shrink the offset if there's a wall right there, then pull the camera in front of anything behind
  let off=O;{const sh=new V3(hx+rx*O,hy,hz+rz*O),k=rayBld(head,sh,4);if(k<1)off=O*Math.max(0,k*.8);}
  const px=hx+rx*off,pz=hz+rz*off;camT.set(px-fx*D,hy-fy*D,pz-fz*D);
  if(typeof camClampY==='function')camClampY(F,camT);else if(camT.y<.4)camT.y=.4;
  const piv=new V3(px,hy,pz),k=rayBld(piv,camT,14);if(k<1)camT.lerpVectors(piv,camT,Math.max(.08,k*.9));
  lookT.set(camT.x+fx*30,camT.y+fy*30,camT.z+fz*30);
  if(F.hardLock&&F.tgt&&!F.tgt.dead)lookT.lerp(TMP.set(F.tgt.pos.x,F.tgt.pos.y+1.2,F.tgt.pos.z),.35);
  return true;}

/* ---------- what the crosshair is on ---------- */
function aimCast(){const o=AIM.o,d=AIM.d;camera.getWorldPosition(o);camera.getWorldDirection(d);
  const t0=ME?Math.max(0,(ME.pos.x-o.x)*d.x+(ME.pos.y+1.2-o.y)*d.y+(ME.pos.z-o.z)*d.z):0;
  let best=150,tg=null;const c=new V3();
  for(const f of FS){if(f===ME||f.dead||f.dormant||!f.rig||!f.rig.root.visible)continue;f.chest(c);const t=(c.x-o.x)*d.x+(c.y-o.y)*d.y+(c.z-o.z)*d.z;if(t<t0||t>best)continue;
    const qx=o.x+d.x*t-c.x,qy=o.y+d.y*t-c.y,qz=o.z+d.z*t-c.z,r=.72*((f.hero&&f.hero.scale)||1);if(qx*qx+qy*qy*.42+qz*qz<r*r){best=t;tg=f;}}
  let t=t0+.3,step=.35;
  while(t<best){const x=o.x+d.x*t,y=o.y+d.y*t,z=o.z+d.z*t;
    if(insideBld(x,z,0,y)||y<floorAt(x,z,y+.3)-.03||Math.abs(x)>BOUND+60||Math.abs(z)>BOUND+60){best=t;tg=null;break;}t+=step;step=Math.min(2.2,step*1.07);}
  AIM.pt.set(o.x+d.x*best,o.y+d.y*best,o.z+d.z*best);AIM.tgt=tg;AIM.dist=best;}
// where a shot from `from` should go to land on the crosshair
function aimDir(from){const v=AIM.pt.clone().sub(from);if(v.lengthSq()<1)v.copy(AIM.d);return v.normalize();}
function aimingMe(f){return f===ME&&!!ME&&shoulderCam()&&inMatch();}

/* ---------- input: right click toggles, everything faces the crosshair ---------- */
const _aimPI=playerIntent;
playerIntent=function(dt){_aimPI.apply(this,arguments);if(!ME)return;const I=ME.intent;
  if(!shoulderCam()||!inMatch()){AIM.on=false;AIM.tgt=null;return;}
  if(pressed.has('MouseR')&&!paused&&!ME.dead&&game.phase!=='over'){AIM.on=!AIM.on;AU.scale=.6;AU.tone('triangle',AIM.on?660:520,AIM.on?880:400,.06,.05);AU.scale=1;}
  if(typeof PAD!=='undefined'&&PAD.on){if(PAD.lt&&!AIM.padOn){AIM.on=true;AIM.padOn=true;}else if(!PAD.lt&&AIM.padOn){AIM.on=false;AIM.padOn=false;}}   // controller: hold LT
  if(ME.dead||game.phase==='over')AIM.on=false;
  aimCast();
  if(!ME.hardLock&&!ME.dead){const dx=AIM.pt.x-ME.pos.x,dz=AIM.pt.z-ME.pos.z;if(dx*dx+dz*dz>2.2)I.aim=Math.atan2(dx,dz);}
  if(AIM.on){I.sprint=false;I.wx*=.62;I.wz*=.62;
    if(AIM.tgt&&!AIM.tgt.dead&&!ally(AIM.tgt,ME)&&!ME.hardLock){ME.tgt=AIM.tgt;manualTgtT=game.time;}}};
onEv('tick',dt=>{if(!ME||ME.dead||!AIM.on||ME.hardLock||!shoulderCam())return;if(['idle','run','air','block'].indexOf(ME.state)<0)return;ME.face=angLerp(ME.face,ME.intent.aim,Math.min(1,18*dt));});
onEv('matchStart',()=>{AIM.on=false;AIM.k=0;AIM.tgt=null;});
onEv('matchEnd',()=>{AIM.on=false;AIM.tgt=null;});

/* ---------- ranged weapons shoot at the crosshair (up and down too) ---------- */
const _aimGS=gearShot;
gearShot=function(f,M){if(aimingMe(f)&&!f.hardLock){const c=f.chest(new V3()),d=aimDir(c);f.fwd=function(v){return (v||new V3()).copy(d);};try{return _aimGS.apply(this,arguments);}finally{delete f.fwd;}}
  return _aimGS.apply(this,arguments);};

/* ---------- crosshair ---------- */
(function(){const d=document.createElement('div');d.id='axh';d.innerHTML='<i class="t"></i><i class="b"></i><i class="l"></i><i class="r"></i><b></b><em></em>';document.body.appendChild(d);
  const v=document.createElement('div');v.id='aimVig';document.body.appendChild(v);
  const st=document.createElement('style');st.textContent=`#axh{position:fixed;left:50%;top:50%;width:0;height:0;pointer-events:none;z-index:7;display:none}
#axh i{position:absolute;background:#fff;box-shadow:0 0 2px #000,0 0 5px rgba(0,0,0,.55);border-radius:1px;transition:all .12s ease-out}
#axh .t,#axh .b{width:2px;height:8px;left:-1px}#axh .l,#axh .r{height:2px;width:8px;top:-1px}
#axh .t{top:-17px}#axh .b{top:9px}#axh .l{left:-17px}#axh .r{left:9px}
#axh b{position:absolute;width:4px;height:4px;left:-2px;top:-2px;border-radius:50%;background:#fff;box-shadow:0 0 3px #000}
#axh em{position:absolute;left:-15px;top:-15px;width:26px;height:26px;border:2px solid rgba(255,255,255,.85);border-radius:50%;opacity:0;transform:scale(1.6);transition:all .14s ease-out;box-shadow:0 0 3px rgba(0,0,0,.6)}
#axh.aim .t{top:-10px;height:5px}#axh.aim .b{top:5px;height:5px}#axh.aim .l{left:-10px;width:5px}#axh.aim .r{left:5px;width:5px}#axh.aim em{opacity:1;transform:scale(1)}
#axh.foe i,#axh.foe b{background:#ff4a4a}#axh.foe em{border-color:#ff4a4a}
#aimVig{position:fixed;inset:0;pointer-events:none;z-index:5;opacity:0;transition:opacity .18s;background:radial-gradient(ellipse at center,transparent 52%,rgba(0,0,0,.42) 100%)}
#aimVig.on{opacity:1}`;document.head.appendChild(st);})();
onEv('frame',()=>{const x=$('axh'),v=$('aimVig');const on=inMatch()&&shoulderCam()&&!!ME&&!ME.dead&&!paused&&!game.cine&&game.phase!=='over'&&!(typeof KC!=='undefined'&&KC.on)&&!(typeof HCAM!=='undefined'&&HCAM.on)&&!(typeof DCAM!=='undefined'&&DCAM.on);
  if(x){x.style.display=on?'block':'none';x.classList.toggle('aim',on&&AIM.on);x.classList.toggle('foe',on&&!!AIM.tgt&&!ally(AIM.tgt,ME));}
  if(v)v.classList.toggle('on',on&&AIM.on&&AIM.k>.4);
  if(on){const xh=$('xh');if(xh)xh.style.display='none';}});
;
