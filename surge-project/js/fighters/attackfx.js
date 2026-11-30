/* ======================== FX2 ======================== */
/* SIGNATURE VFX — effects that make each inspired fighter's moves look like their inspiration's power.
   Hooks into the existing moves (no kit rewrites). Shared pieces: aura pillars, motion trails, glowing eyes,
   compression cubes, mud/blood goo, bullet tracers, floating words, impact lines, giant ice crags.
   SOLSTICE glaciers are huge, with frost mist; Heat Flash is a roaring fire jet · PISTON blue engine flames + speed trail
   SNARE red glowing eyes while erasing · MARBLE a folding cube before the marble · LEGION mud bursts when copies form / melt
   RECOIL muzzle flash + long tracer · CRIMSON blood trail, melting disguise goo · SAWBACK sparks off the blade bundle
   CUSHION ripples when he soaks a hit · CORROSA bubbling, steaming acid · RESECT red breakdown crackle
   VERDICT red after-trail · DECREE the order written in the air · ZANSHIN black-red spirit aura when released
   HEADLINER golden flight trail · HOPSTAR music notes · OLD GUARD impact lines on vital strikes */
const FX2=[];
function fx2Add(o,life,upd){FX2.push({o,t:0,life,upd});if(o&&!o.parent)scene.add(o);return o;}
function fx2Free(o){if(!o)return;if(o.parent)o.parent.remove(o);o.traverse&&o.traverse(m=>{if(m.geometry&&!m.geometry.__keep)m.geometry.dispose();if(m.material&&!m.material.__keep)m.material.dispose();});}
onEv('tick',dt=>{for(let i=FX2.length-1;i>=0;i--){const e=FX2[i];e.t+=dt;const k=e.t/e.life;if(k>=1||!inMatch()){fx2Free(e.o);FX2.splice(i,1);continue;}try{e.upd&&e.upd(e.o,k,dt);}catch(_){e.t=e.life;}}});
const fxMat=(c,op)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:op==null?.8:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
const G_BOX=new THREE.BoxGeometry(1,1,1);G_BOX.__keep=1;const G_CYL=new THREE.CylinderGeometry(1,1,1,20,1,true);G_CYL.__keep=1;
const G_SPH=new THREE.SphereGeometry(1,10,8);G_SPH.__keep=1;const G_SHARD=new THREE.ConeGeometry(1,1,5);G_SHARD.translate(0,.5,0);G_SHARD.__keep=1;

/* ---------- primitives ---------- */
function trailSeg(a,b,col,w,life){const L=a.distanceTo(b);if(L<.05)return;const m=new THREE.Mesh(G_BOX,fxMat(col,.55));m.scale.set(w,w*.6,L);m.position.copy(a).add(b).multiplyScalar(.5);m.lookAt(b);
  fx2Add(m,life||.3,(o,k)=>{o.material.opacity=.55*(1-k);o.scale.x=o.scale.y=w*(1-k*.7);});}
function trailOn(f,col,w){const c=f.chest(new V3());if(f._tr&&f._tr.distanceTo(c)<6)trailSeg(f._tr,c,col,w||.5,.3);f._tr=c;}
function aura(f,c1,c2,dur){if(f._aura)fx2Free(f._aura.g);const g=new THREE.Group();const a=new THREE.Mesh(G_CYL,fxMat(c1,.2)),b=new THREE.Mesh(G_CYL,fxMat(c2,.16));
  a.scale.set(.75,3.2,.75);b.scale.set(1.05,2.6,1.05);a.position.y=1.5;b.position.y=1.2;g.add(a);g.add(b);scene.add(g);f._aura={g,t:dur};
  fx2Add(g,dur,(o,k)=>{if(f.dead){f._aura=null;return;}o.position.set(f.pos.x,f.pos.y,f.pos.z);const fl=.75+Math.sin(game.time*22)*.12+Math.random()*.1;a.scale.set(.75*fl,3.2+Math.random()*.4,.75*fl);b.scale.set(1.05/fl,2.6,1.05/fl);
    a.material.opacity=.2*(1-k*k);b.material.opacity=.15*(1-k*k);a.rotation.y+=.2;
    if(Math.random()<.8)burst(ADD,TMP2.set(f.pos.x+rand(-.6,.6),f.pos.y+rand(0,1),f.pos.z+rand(-.6,.6)),1,{colors:[c1,c2],speed:.3,up:6,life:.5,size:.3,size1:0,bright:2.2});});}
function fxEyes(f,col,on){const H=f.rig&&f.rig.head;if(!H)return;if(!f._eyes){const g=new THREE.Group();[-1,1].forEach(s=>{const e=new THREE.Mesh(G_SPH,new THREE.MeshBasicMaterial({color:col}));e.scale.setScalar(.028);e.position.set(s*.06,.13,.158);g.add(e);});
  const glow=new THREE.Mesh(G_SPH,fxMat(col,.35));glow.scale.set(.14,.05,.03);glow.position.set(0,.13,.16);g.add(glow);H.add(g);f._eyes=g;}f._eyes.visible=!!on;}
function cubeFold(p,col){const m=new THREE.Mesh(G_BOX,fxMat(col,.45));m.position.copy(p);const w=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1,1,1)),new THREE.LineBasicMaterial({color:0xffffff,transparent:true}));m.add(w);
  fx2Add(m,.45,(o,k)=>{const s=2.2*(1-k)+.08;o.scale.setScalar(s);o.rotation.set(k*3,k*4,k*2);o.material.opacity=.45*(1-k*.5);w.material.opacity=1-k*.6;});
  setTimeout(()=>{if(inMatch()){ring(p,col,1.6,.25,false,2.6);burst(ADD,p,16,{colors:[col,0xffffff],speed:5,life:.3,size:.18,size1:0,bright:2.6});}},430);}
function goo(p,col,n,puddle){for(let i=0;i<(n||14);i++)burst(SMK,TMP2.set(p.x+rand(-.5,.5),p.y+rand(.2,1.8),p.z+rand(-.5,.5)),1,{colors:[col],speed:1.4,up:1.5,life:.7,size:.28,size1:.12,grav:14});
  if(puddle!==false){const d=new THREE.Mesh(new THREE.CircleGeometry(1,20),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.75,depthWrite:false}));d.rotation.x=-Math.PI/2;d.position.set(p.x,floorAt(p.x,p.z,p.y+1)+.04,p.z);
    fx2Add(d,2.2,(o,k)=>{o.scale.setScalar(.2+Math.min(1,k*5)*1.1);o.material.opacity=.75*(1-k);});}}
function tracer(a,b,col){const m=new THREE.Mesh(G_BOX,fxMat(col,.9));const L=a.distanceTo(b);m.scale.set(.06,.06,L);m.position.copy(a).add(b).multiplyScalar(.5);m.lookAt(b);
  fx2Add(m,.35,(o,k)=>{o.material.opacity=.9*(1-k);o.scale.x=o.scale.y=.06+k*.12;});}
const TXT={};function fxTextTex(s,col){const key=s+col;if(TXT[key])return TXT[key];const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');
  g.font='bold 84px Georgia, serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=10;g.strokeStyle='rgba(0,0,0,.75)';g.strokeText(s,256,64);g.fillStyle='#'+new THREE.Color(col).getHexString();g.fillText(s,256,64);
  const t=new THREE.CanvasTexture(c);t.__keep=1;TXT[key]=t;return t;}
function glyph(s,p,col,scale,life){const m=new THREE.SpriteMaterial({map:fxTextTex(s,col),transparent:true,depthWrite:false});const sp=new THREE.Sprite(m);const sc=scale||1;sp.scale.set(3.2*sc,.8*sc,1);sp.position.copy(p);
  fx2Add(sp,life||1.4,(o,k)=>{o.position.y+=.012;o.material.opacity=k<.15?k/.15:1-Math.max(0,(k-.6)/.4);});}
function impactLines(p,col,n){for(let i=0;i<(n||10);i++){const a=i/(n||10)*6.283+rand(-.2,.2),r0=.6,r1=rand(2.2,3.4),q=new V3(Math.cos(a),rand(-.4,.6),Math.sin(a)).normalize();
  trailSeg(p.clone().addScaledVector(q,r0),p.clone().addScaledVector(q,r1),col,.07,.22);}}
function crackle(p,col){for(let i=0;i<7;i++){let a=p.clone().add(new V3(rand(-.3,.3),rand(-.6,.6),rand(-.3,.3)));for(let j=0;j<4;j++){const b=a.clone().add(new V3(rand(-.5,.5),rand(-.5,.5),rand(-.5,.5)));trailSeg(a,b,col,.05,.3);a=b;}}}
function crag(x,z,h,life,col){const m=new THREE.Mesh(G_SHARD,new THREE.MeshStandardMaterial({color:col||0xcff4ff,emissive:0x5ab8e8,emissiveIntensity:.35,roughness:.15,metalness:.1,transparent:true,opacity:.88,flatShading:true}));
  const y=floorAt(x,z,10);m.position.set(x,y-.2,z);m.rotation.set(rand(-.35,.35),rand(0,6.28),rand(-.35,.35));const w=h*rand(.22,.32);
  fx2Add(m,life,(o,k)=>{const g=Math.min(1,k*life/.12),s=k>.85?1-(k-.85)/.15:1;o.scale.set(w*s,h*g*s,w*s);});}

/* ---------- hooks into existing moves ---------- */
const inSp=(f,name,v)=>f.state==='special'&&f.curSpecial&&f.curSpecial()===name&&(!v||f.specVar===v);
// SOLSTICE: glaciers twice as tall, with crags and frost mist; Permafrost's glacier is enormous
const _fxIce=iceWave;iceWave=function(f,dir,o){if(heroIs(f,'solstice')){o=Object.assign({},o);o.h=(o.h||1)*2.2;o.w=(o.w||1.3)*1.3;
  const L=Math.min(o.len||16,30);for(let d=2;d<L;d+=1.6){const x=f.pos.x+dir.x*d,z=f.pos.z+dir.z*d,s=new V3(dir.z,0,-dir.x);setTimeout(()=>{if(!inMatch())return;
    crag(x+s.x*rand(-1,1)*o.w,z+s.z*rand(-1,1)*o.w,o.h*rand(1.6,2.6)*(.7+d/L*.6),2.6);if(Math.random()<.6)burst(SMK,TMP2.set(x,.6,z),2,{colors:[0xe8f8ff,0xbfe4ff],speed:1,up:1,life:1.2,size:.9,size1:2.2});},d/(o.sp||30)*1000);}}
  return _fxIce.call(this,f,dir,o);};
// MARBLE: the space around the target folds into a cube first
const _fxCmp=compressO;compressO=function(f,o,t,pop){const ok=_fxCmp.apply(this,arguments);if(ok!==false&&o)cubeFold(o.chest(new V3()),0x9ad8ff);return ok;};
// LEGION: copies are made of mud
const _fxSc=spawnClone;spawnClone=function(f,x,z){const r=_fxSc.apply(this,arguments);if(heroIs(f,'legion'))goo(new V3(x,floorAt(x,z,f.pos.y+2),z),0x3a2a1a,12);return r;};
const _fxMc=meltClone;meltClone=function(c,silent){if(c&&c.pos&&c.f&&heroIs(c.f,'legion'))goo(c.pos.clone(),0x3a2a1a,16);return _fxMc.apply(this,arguments);};
// RECOIL: muzzle flash and a long tracer
const _fxFb=fireBullet;fireBullet=function(f,T,o){const r=_fxFb.apply(this,arguments);if(heroIs(f,'recoil')){const st=(o&&o.from)||muzOf(f);let d=o&&o.dir?o.dir.clone():(T?T.chest(new V3()).sub(st).normalize():f.fwd());
  tracer(st,st.clone().addScaledVector(d,30),0xff4ad8);burst(ADD,st,14,{colors:[0xffffff,0xff9af0],speed:6,life:.15,size:.3,size1:0,bright:3});ring(st,0xff4ad8,1.2,.15,false,2.6);}return r;};
// CORROSA: acid bubbles and steams
const _fxAc=acidAt;acidAt=function(f,x,z,r,life){const res=_fxAc.apply(this,arguments);const y=floorAt(x,z,(f&&f.pos.y||0)+2);let n=0;
  const iv=setInterval(()=>{if(!inMatch()||++n>12){clearInterval(iv);return;}for(let i=0;i<3;i++)burst(ADD,TMP2.set(x+rand(-r,r)*.7,y+.1,z+rand(-r,r)*.7),1,{colors:[0xb8ff3a,0xe8ff9a],speed:.3,up:1.2,life:.4,size:.22,size1:0,bright:1.8});
    if(n%3===0)burst(SMK,TMP2.set(x,y+.3,z),1,{colors:[0xd8ffb0],speed:.4,up:1.2,life:1,size:.6,size1:1.6});},180);return res;};
// RESECT: red breakdown crackle when he takes someone apart
const _fxDis=disO;disO=function(f,o){const ok=_fxDis.apply(this,arguments);if(ok!==false&&o){const c=o.chest(new V3());crackle(c,0xff2a3a);impactLines(c,0xff4a5a,8);}return ok;};
// DECREE: the order appears written in the air
if(typeof giveOrder==='function'){const _fxGo=giveOrder;giveOrder=function(f,k,heard,opt){const r=_fxGo.apply(this,arguments);try{const O=ORDERS[k];if(!O||!f)return r;
  const T=opt&&opt.tid>=0?FS.find(q=>q.id===opt.tid):null;glyph(k==='law'?'§ LAW':O.name,f.pos.clone().add(new V3(0,3,0)),0xffd86a,1,1.6);if(T)glyph(k==='law'?'IF YOU MOVE…':O.name,T.pos.clone().add(new V3(0,2.8,0)),0xffd86a,.8,1.6);}catch(_){}return r;};}
// CRIMSON: the disguise melts on and off
if(typeof disguise==='function'){const _fxDg=disguise;disguise=function(f,T,d){goo(f.pos.clone(),0xc4102a,18);return _fxDg.apply(this,arguments);};
  const _fxUd=undisguise;undisguise=function(f){if(f&&f.dg)goo(f.pos.clone(),0xc4102a,14,false);return _fxUd.apply(this,arguments);};}

onEv('hit',(a,d,dmg)=>{if(!a||!d)return;const c=d.chest(new V3());
  if(heroIs(d,'cushion')&&d.absT>0){ring(c,0xffd23f,1.4,.25,false,2.2);ring(c,0xffa21a,2.2,.35,false,2);}
  if(heroIs(a,'oldguard')&&a.state==='special'&&dmg>6)impactLines(c,0xffffff,12);
  if((heroIs(a,'crimson')||heroIs(a,'verdict'))&&dmg>3)burst(SMK,c,6,{colors:[0x9a0a1a,0xc4102a],speed:3,up:1,life:.5,size:.14,size1:.06,grav:16});});

onEv('ult',f=>{if(heroIs(f,'solstice'))aura(f,0xbfefff,0xff6a1a,1.6);if(heroIs(f,'zanshin'))setTimeout(()=>{if(inMatch()&&!f.dead)aura(f,0xff2a3a,0x1a0a10,f.ultAlt?8.5:13);},800);
  if(heroIs(f,'snare'))f._eyeT=3;if(heroIs(f,'headliner'))aura(f,0xffd86a,0xffffff,1.2);});

// per-frame looks while a move is running
onEv('tick',dt=>{for(const f of FS){if(f.dead)continue;
  // PISTON: blue-white engine flames from the calves + speed trail during Recipro / ult
  if(heroIs(f,'piston')&&(inSp(f,'recipro')||f.state==='ult')){[f.rig.lK,f.rig.rK].forEach(q=>{if(!q)return;q.getWorldPosition(TMP2);burst(ADD,TMP2,2,{colors:[0x9ad8ff,0xffffff,0x3a8aff],speed:2.5,life:.25,size:.35,size1:0,bright:2.8});});trailOn(f,0x7ac8ff,.3);}
  // SNARE: red eyes while erasing (stare trait) or during his ultimate
  if(heroIs(f,'snare')){f._eyeT=Math.max(0,(f._eyeT||0)-dt);fxEyes(f,0xff2a2a,!!f._gz||f._eyeT>0||(f.state==='ult'));}
  // SOLSTICE heat flash: a roaring fire jet from his left side
  if(heroIs(f,'solstice')&&inSp(f,'glacier','alt')&&f.stateT<.4){const fw=f.fwd(),c=f.chest(new V3());for(let i=0;i<6;i++){const d=fw.clone().applyAxisAngle(UP,rand(-.5,.5));burst(ADD,c,1,{colors:[0xff6a1a,0xffd23f,0xff3a1a],speed:rand(10,18),life:.35,size:.5,size1:.1,bright:2.6,dir:d});}}
  // SAWBACK: sparks off the blade bundle
  if(heroIs(f,'sawback')&&(inSp(f,'cleave')||f.state==='ult')&&Math.random()<.7){const c=f.chest(new V3()).addScaledVector(f.fwd(),1.4);burst(ADD,c,3,{colors:[0xffe8a0,0xffffff],speed:5,life:.25,size:.1,size1:0,bright:2.6,grav:12});}
  // VERDICT / CRIMSON: red after-trail on their lunges
  if((heroIs(f,'verdict')||heroIs(f,'crimson'))&&(f.state==='special'||f.state==='ult')&&Math.hypot(f.vel.x,f.vel.z)>10)trailOn(f,0xff1a3a,.45);
  // HEADLINER: golden flight trail · HOPSTAR: leap trail and music notes during her show
  if(heroIs(f,'headliner')&&(inSp(f,'flyby')||f.state==='ult')&&Math.hypot(f.vel.x,f.vel.y,f.vel.z)>12)trailOn(f,0xffd86a,.7);
  if(heroIs(f,'hopstar')){if(inSp(f,'skyhop')&&!f.onGround)trailOn(f,0xb06aff,.4);if(f.state==='ult'&&!f.ultAlt&&Math.random()<dt*5)glyph(pick(['♪','♫','♬']),f.pos.clone().add(new V3(rand(-2.5,2.5),rand(1.5,3),rand(-2.5,2.5))),pick([0xb06aff,0x6affe0]),.7,1.2);}
  // ZANSHIN: flash step leaves an after-image streak
  if(heroIs(f,'zanshin')&&inSp(f,'crescent','alt')&&f.stateT<.12){if(!f._fsp)f._fsp=f.chest(new V3());}else if(f._fsp&&heroIs(f,'zanshin')){trailSeg(f._fsp,f.chest(new V3()),0xff2a3a,.5,.35);f._fsp=null;}
  if(f.state!=='special'&&f.state!=='ult')f._tr=null;}});
onEv('matchEnd',()=>FS.forEach(f=>{f._aura=null;f._tr=null;if(f._eyes)f._eyes.visible=false;}));
;

/* ======================== ULTOPEN ======================== */
/* ULTIMATE OPENINGS — the 0.9 s wind-up before every ultimate, themed per fighter.
   ultOpening(f,t,c,dt) is called each frame of the wind-up (from Fighter.doUlt). Return true to replace the default.
   Fighters without their own opening get a default: an aura pillar in their colors and converging sparks. */
const UO={
  solstice(f,t,c){if(uo1(f,'a')){aura(f,0xbfefff,0xff6a1a,1);}if(uo1(f,'b',.15))for(let i=0;i<8;i++){const a=i/8*6.283;crag(f.pos.x+Math.cos(a)*2.6,f.pos.z+Math.sin(a)*2.6,rand(1.5,2.6),1.6);}
    uoSwirl(f,c,0xff6a1a,0xbfefff,6);},
  piston(f,t,c){[f.rig.lK,f.rig.rK].forEach(q=>{if(!q)return;q.getWorldPosition(TMP2);burst(ADD,TMP2,3,{colors:[0x9ad8ff,0xffffff,0x3a8aff],speed:3,life:.25,size:.4,size1:0,bright:3});});
    if(uo1(f,'r',.3))ring(new V3(f.pos.x,f.pos.y+.2,f.pos.z),0x7ac8ff,4,.3,true,2.6);if(uo1(f,'r2',.6))ring(new V3(f.pos.x,f.pos.y+.2,f.pos.z),0x7ac8ff,6,.3,true,2.6);if(Math.random()<.4)dust(f.pos,2,.6);},
  snare(f,t,c){f._eyeT=Math.max(f._eyeT||0,1.2);for(let i=0;i<2;i++){const a=t*9+i*Math.PI,p=c.clone().add(new V3(Math.cos(a)*1.6,Math.sin(t*6+i)*.6,Math.sin(a)*1.6)),q=c.clone().add(new V3(Math.cos(a-.5)*1.6,Math.sin(t*6+i-.3)*.6,Math.sin(a-.5)*1.6));trailSeg(q,p,0xe8e8f0,.08,.3);}
    if(uo1(f,'f',.7))ring(c,0xff2a2a,3,.25,false,2.6);},
  marble(f,t,c){if(uo1(f,'a'))for(let i=0;i<5;i++)setTimeout(()=>{if(inMatch())cubeFold(c.clone().add(new V3(rand(-2,2),rand(-.5,1.5),rand(-2,2))),0x9ad8ff);},i*120);uoSwirl(f,c,0x9ad8ff,0xffffff,3);},
  legion(f,t,c){if(Math.random()<.5)goo(new V3(f.pos.x+rand(-2,2),f.pos.y,f.pos.z+rand(-2,2)),0x3a2a1a,3,false);if(uo1(f,'p',.1))goo(f.pos.clone(),0x3a2a1a,6);},
  recoil(f,t,c){for(let i=0;i<3;i++){const a=f.face+(i-1)*.6+Math.sin(t*5)*.5,d=new V3(Math.sin(a),0,Math.cos(a));if(Math.random()<.4)trailSeg(c,c.clone().addScaledVector(d,18),0xff4ad8,.03,.12);}
    if(uo1(f,'m',.75)){burst(ADD,c,20,{colors:[0xffffff,0xff9af0],speed:7,life:.2,size:.3,size1:0,bright:3});}},
  crimson(f,t,c){uoSwirl(f,c,0xc4102a,0x6a0a14,5,SMK);if(uo1(f,'g',.2))goo(f.pos.clone(),0xc4102a,10);},
  sawback(f,t,c){for(let i=0;i<4;i++){const a=t*7+i*1.57;const p=c.clone().add(new V3(Math.cos(a)*1.8,.3,Math.sin(a)*1.8)),q=c.clone().add(new V3(Math.cos(a)*1.8,1.4,Math.sin(a)*1.8));if(Math.random()<.5)trailSeg(p,q,0xd8e0e8,.07,.15);}
    if(Math.random()<.5)burst(ADD,c,3,{colors:[0xffe8a0,0xffffff],speed:5,life:.25,size:.1,size1:0,bright:2.6,grav:12});},
  resect(f,t,c){if(Math.random()<.5)crackle(new V3(f.pos.x+rand(-2.5,2.5),f.pos.y+.4,f.pos.z+rand(-2.5,2.5)),0xff2a3a);
    if(uo1(f,'s',.5)){const hs=new Set(FS);for(let i=0;i<8;i++){const a=i/8*6.283;spikeAt(f,f.pos.x+Math.cos(a)*3,f.pos.z+Math.sin(a)*3,1,0,hs);}}},
  cushion(f,t,c){if(uo1(f,'a')){ring(c,0xffd23f,2.4,.3,false,2.4);setTimeout(()=>{if(!f.xHold&&f.rig)f.rig.root.scale.setScalar(f.hero.scale);},950);}if(uo1(f,'b',.3))ring(c,0xffa21a,3.2,.3,false,2.4);if(uo1(f,'c',.6))ring(c,0xffd23f,4,.3,false,2.4);
    const s=f.hero.scale*(1+Math.sin(t*28)*.04);if(!f.xHold)f.rig.root.scale.set(s*1.05,f.hero.scale*(1-Math.sin(t*28)*.03),s*1.05);},
  corrosa(f,t,c){for(let i=0;i<3;i++)burst(ADD,TMP2.set(f.pos.x+rand(-1.5,1.5),f.pos.y+.1,f.pos.z+rand(-1.5,1.5)),1,{colors:[0xb8ff3a,0xe8ff9a],speed:1,up:5,life:.5,size:.3,size1:0,bright:2});
    if(uo1(f,'s',.4))burst(SMK,TMP2.set(f.pos.x,f.pos.y+.5,f.pos.z),6,{colors:[0xd8ffb0],speed:1,up:2,life:1.2,size:.8,size1:2});},
  verdict(f,t,c){if(Math.random()<.35){const p=c.clone().add(new V3(rand(-2,2),rand(-.8,1),rand(-2,2)));trailSeg(p.clone().add(new V3(-.7,.7,0)),p.clone().add(new V3(.7,-.7,0)),0xff1a3a,.06,.3);}
    if(uo1(f,'e',.2)){fxEyes(f,0xff1a3a,true);setTimeout(()=>fxEyes(f,0xff1a3a,false),1500);}},
  decree(f,t,c){['ORDER','LAW','DECREE'].forEach((w,i)=>{if(uo1(f,'w'+i,i*.25))glyph(w,c.clone().add(new V3(Math.cos(i*2.1)*2.2,1.2,Math.sin(i*2.1)*2.2)),0xffd86a,.8,1.1);});uoSwirl(f,c,0xffd86a,0xfff2b0,4);},
  skitter(f,t,c){for(let i=0;i<2;i++){const a=rand(0,6.28),p=new V3(f.pos.x+Math.cos(a)*3,f.pos.y+rand(.2,1.6),f.pos.z+Math.sin(a)*3);trailSeg(p,p.clone().add(new V3(Math.cos(a+1.57)*1.6,0,Math.sin(a+1.57)*1.6)),0x3affc8,.05,.2);}},
  oldguard(f,t,c){if(uo1(f,'s',.45)){ring(new V3(f.pos.x,f.pos.y+.2,f.pos.z),0xffd23f,5,.35,true,2.4);dust(f.pos,16,1.4);shake(.25,f.pos);impactLines(c,0xffffff,10);}
    [f.rig.lF,f.rig.rF].forEach(q=>{if(!q||Math.random()<.6)return;q.getWorldPosition(TMP2);burst(ADD,TMP2,1,{colors:[0xffd23f,0xffffff],speed:2,life:.2,size:.15,size1:0,bright:2.6});});},
  hopstar(f,t,c){if(Math.random()<.2)glyph(pick(['♪','♫']),c.clone().add(new V3(rand(-2,2),rand(.5,2),rand(-2,2))),pick([0xb06aff,0x6affe0]),.6,.8);
    if(uo1(f,'a',.1))ring(new V3(f.pos.x,f.pos.y+.2,f.pos.z),0xb06aff,3,.3,true,2.4);if(uo1(f,'b',.5))ring(new V3(f.pos.x,f.pos.y+.2,f.pos.z),0x6affe0,4.5,.3,true,2.4);},
  headliner(f,t,c){if(Math.random()<.25){const p=c.clone().add(new V3(rand(-4,4),rand(0,2),rand(-4,4)));burst(ADD,p,8,{colors:[0xffffff,0xfff4d8],speed:4,life:.12,size:.4,size1:0,bright:3});}
    if(uo1(f,'s'))aura(f,0xffd86a,0xffffff,1);},
  zanshin(f,t,c){if(uo1(f,'a'))aura(f,0xff2a3a,0x1a0a10,1);uoSwirl(f,c,0xff2a3a,0x1a0a10,4,SMK);if(uo1(f,'r',.6))ring(c,0xff2a3a,4,.3,false,2.6);}};
function uo1(f,k,at){if(f.stateT<(at||0))return false;f.vf.uo=f.vf.uo||{};if(f.vf.uo[k])return false;f.vf.uo[k]=1;return true;}
function uoSwirl(f,c,c1,c2,n,sys){for(let i=0;i<(n||4);i++){const a=rand(0,6.28),r=rand(2,3.2),p=new V3(c.x+Math.cos(a)*r,c.y+rand(-1.2,1.2),c.z+Math.sin(a)*r);
  burst(sys||ADD,p,1,{colors:[c1,c2],speed:.3,life:.35,size:sys===SMK?.4:.3,size1:0,bright:2.2,dir:new V3(c.x-p.x,c.y-p.y,c.z-p.z).normalize()});}}
function ultOpening(f,t,c,dt){const k=KIT(f.hero,'elem'),fn=UO[k];
  if(fn){try{fn(f,t,c,dt);}catch(e){}return true;}
  // default: an aura pillar in the fighter's own colors + converging sparks
  if(uo1(f,'def'))aura(f,f.hero.color,f.hero.accent,1);uoSwirl(f,c,f.hero.color,f.hero.accent,4);return true;}
;

/* ======================== HYPER ======================== */
/* HYPER ARMOR — big moves can't be interrupted.
   While a fighter is doing one of these, hits still hurt (85% damage) but can't stagger, knock back, launch,
   freeze, frame, paralyze, compress or grab them — the move always finishes. A golden shimmer shows it's active.
     • every ULTIMATE and ALT ULTIMATE (the whole thing)
     • every CHARGED special (hold-to-charge versions)
     • heavy specials: ground slams, rushes and power strikes (HYPER_SP)
     • extra moves (3/4) that slam, erupt or blast (slam · pillar · burst · wave); dashes for Bruisers/Tanks/Brawlers
     • basic HEAVY attacks and combo finishers that slam (heavy · smash · …H)
   Edit HYPER_SP / HYPER_FORMS to change what counts. */
const HYPER_SP={airburst:1,rocket:1,fault:1,recipro:1,glacier:1,cleave:1,vital:1,skyhop:1,flyby:1,bladeform:1,harden:1,absorb:1,spikeline:1};
const HYPER_FORMS={slam:1,pillar:1,burst:1,wave:1};
const HYPER_DASH_CLS={Bruiser:1,Tank:1,Brawler:1};
function isHyper(f){if(!f||f.dead||f.downed)return false;
  if(f.state==='ult')return true;
  if(f.state==='special'){if(f.specVar==='chg')return true;const sp=f.curSpecial&&f.curSpecial();if(HYPER_SP[sp])return true;
    if(sp==='xm'&&f.xmA){if(HYPER_FORMS[f.xmA.form])return true;if(f.xmA.form==='dash'&&HYPER_DASH_CLS[f.hero.cls])return true;}return false;}
  if(f.state==='attack'){const n=f.moveName||'';return n==='heavy'||n==='smash'||/H$/.test(n);}
  return false;}

// hits: run through the existing "armored" path (no flinch / knockback) but without armor's big damage cut
const _hyHit=applyHit;
applyHit=function(att,def,o){if(!isHyper(def)||!o||def.armorT>0)return _hyHit(att,def,o);
  o=Object.assign({},o);delete o.float;delete o.frame;delete o.hold;delete o.launch;o.dmg=(o.dmg||0)*(.85/.45);
  def.armorT=1e-6;try{return _hyHit(att,def,o);}finally{if(def.armorT<=1e-6)def.armorT=0;}};

// effects that grab or freeze a fighter directly (not through a hit) can't take hold either
const HY_BLOCK={hit:1,fly:1,framed:1,float:1,grabbed:1,stun:1,bstun:1,held:1,carried:1,frozen:1};
const _hySet=Fighter.prototype.set;
Fighter.prototype.set=function(s){if(HY_BLOCK[s]&&s!==this.state&&isHyper(this)){if(!this._hyFx||game.time-this._hyFx>.25){this._hyFx=game.time;hyperSpark(this);}return;}return _hySet.apply(this,arguments);};
function hyperSpark(f){const c=f.chest(new V3());ring(c,0xffd86a,1.8,.22,false,2.6);burst(ADD,c,10,{colors:[0xffd86a,0xffffff],speed:6,life:.22,size:.18,size1:0,bright:2.6});}

// golden shimmer while hyper armor is up
onEv('tick',dt=>{for(const f of FS){if(!isHyper(f)||!nearCam(f.pos,60))continue;if(Math.random()<dt*14){const a=rand(0,6.28);
  burst(ADD,TMP2.set(f.pos.x+Math.cos(a)*.55,f.pos.y+rand(.2,1.9),f.pos.z+Math.sin(a)*.55),1,{colors:[0xffd86a,0xfff4c8],speed:.2,up:.8,life:.3,size:.16,size1:0,bright:2.2});}}});
;

/* ======================== DREAD ======================== */
/* MARROW · DREAD FORM — a second moveset built on FEAR as an energy. Press 5 to switch between BONE and DREAD.
   DREAD swaps everything: specials, extra moves, ultimates, punches (shadow claws that spread fear) and the look
   (violet-black body, sickly green glow, rising fear wisps).
   TERROR (the fear status): foes deal 25% less damage, move slower and sometimes freeze up in panic.
   Marrow FEEDS on fear: every terrified foe within 15 m charges his ultimate and heals him a little.
     1  DREAD WAVE        a cone of ghostly fear — damages and terrifies       (hold: PANIC BURST — a terrifying ring around him)
     2  NIGHTMARE GRASP   a spectral hand drags a far foe to him, terrified
     3  PHANTOM SWARM     a volley of fear phantoms        4  TERROR SCREAM   a stunning shockwave of sound all around
     Q  ABSOLUTE DREAD    darkness falls: every foe nearby is terrified for 6 s and drained each second (he heals)
     Q+back  FEAR INCARNATE  8 s as a towering shadow — armored, stronger, and everyone close to him is terrified
   The form switch goes through the host, so everyone sees the same form online. */
const DR_V=0x6a2a9a,DR_G=0x8aff6a,DR_D=0x120a1a;
Object.assign(SPNAME,{dread:'DREAD WAVE'});
Object.assign(HERO_SND,{dread:SND.curse?'curse':'power'});
Object.assign(ULT_RANGE,{absdread:18});
Object.assign(SPECIAL_AI,{dread:[0,9,.6]});
Object.assign(XSPK,{dread:1});
Object.assign(XMOVES,{dread:[['PHANTOM SWARM','volley','shadow','orb',['slow']],['TERROR SCREAM','burst','sound','skull',['stun']]]});
// (the voice tables load later, so register once everything is loaded)
setTimeout(()=>{try{VPROF.dread={sex:'m',a:'au',p:.48,r:.82,v:1.05,vi:3};VCRY.dread=[['Can you feel it?',0],['Your fear... it tastes wonderful.',-.06]];}catch(e){}},0);
if(typeof TRAIT_DESC!=='undefined')TRAIT_DESC.dread='feeds on fear: terrified foes nearby charge his ultimate and heal him · press 5 to switch form';
if(typeof TRAIT_DESC!=='undefined')TRAIT_DESC.marrow='press 5 to switch to DREAD form (fear energy)';

/* ---------- the two forms ---------- */
function dreadHero(base){if(base._dread)return base._dread;const D=Object.assign({},base,{as:{elem:'dread',alt:'dread',wpn:'umbra'},special:'dread',specCD:2.4,ult:'absdread',
  ultName:'ABSOLUTE DREAD',altName:'FEAR INCARNATE',power:'Fear Energy',color:DR_V,accent:DR_G,css:'#a46aff',_xm:null,_bone:base});base._dread=D;return D;}
function isDread(f){return !!(f&&f.hero&&f.hero._bone);}
function canSwitch(f){return f&&!f.dead&&HAS(f.hero._bone||f.hero,'marrow')&&KIT(f.hero._bone||f.hero,'elem')==='marrow'&&['idle','run','air','attack','block'].indexOf(f.state)>=0&&!(f._formCD>game.time);}
function setForm(f,dread){if(!f||isDread(f)===!!dread)return;const base=f.hero._bone||f.hero;f.hero=dread?dreadHero(base):base;f._formCD=game.time+1.5;f.stolen=null;f.stolenT=0;f.bladeT=0;
  formSkin(f,dread);const c=f.chest(new V3());
  if(dread){burst(SMK,c,30,{colors:[DR_D,DR_V],speed:4,up:2,life:.9,size:.6,size1:1.6});ring(c,DR_G,3.2,.35,false,2.6);ring(new V3(f.pos.x,f.pos.y+.2,f.pos.z),DR_V,4,.4,true,2.4);}
  else{burst(ADD,c,24,{colors:[0xe8e4dc,0xc4102a],speed:6,life:.4,size:.25,size1:0,bright:2.2});ring(c,0xe8e4dc,3,.3,false,2.4);}
  xSnd(f.pos,()=>{AU.whoosh(true);if(SND.curse&&dread)SND.curse.hit(1.2);});
  if(f===ME){announceSmall(dread?'DREAD FORM — FEAR IS ENERGY':'BONE FORM');if(typeof buildSlots==='function')buildSlots();}}
// recolor the body: dark violet-black with a sickly green glow (originals are restored when switching back)
function formSkin(f,dread){f.rig.root.traverse(o=>{if(!o.isMesh||!o.material||!o.material.color)return;
  if(dread){if(!o.userData.drOrig){o.userData.drOrig=o.material;o.material=o.material.clone();}const c=o.userData.drOrig.color.clone().convertLinearToSRGB(),l=(c.r+c.g+c.b)/3;
    o.material.color.setHex(l>.6?DR_G:l>.3?DR_V:DR_D);o.material.color.convertSRGBToLinear();if(o.material.emissive){o.material.emissive.setHex(l>.6?DR_G:0x1a0a2a);o.material.emissiveIntensity=l>.6?1.2:.4;}}
  else if(o.userData.drOrig){o.material.dispose();o.material=o.userData.drOrig;o.userData.drOrig=null;}});}
// press 5 (players) — goes through the host online
// (switching is handled by forms.js — the SWITCH MODE action, 5)
function formReq(f,on){if(NET.role==='client'){netSay({k:'mform',id:f.id,on:on?1:0});return;}setForm(f,on);if(NET.role==='host')netSay({k:'mformFx',id:f.id,on:on?1:0});}
onEv('x:mform',e=>{if(NET.role==='host'&&e.from!==NET.myId){const f=FS.find(q=>q.id===e.id);if(f&&!(f._formCD>game.time)){setForm(f,!!e.on);netSay({k:'mformFx',id:f.id,on:e.on});}}});
onEv('x:mformFx',e=>{if(NET.role==='client'){const f=FS.find(q=>q.id===e.id);if(f)setForm(f,!!e.on);}});
// bots switch now and then
onEv('matchEnd',()=>FS.forEach(f=>{if(isDread(f)){f.hero=f.hero._bone;formSkin(f,false);}}));

/* ---------- TERROR ---------- */
function terrify(f,o,t){if(!o||o.dead||ally(o,f))return;const was=o.terrorT>0;o.terrorT=Math.max(o.terrorT||0,t);o.terrorBy=f;o.slowT=Math.max(o.slowT||0,Math.min(t,2.5));
  if(!was){burst(SMK,o.chest(new V3()),12,{colors:[DR_V,DR_D],speed:2,up:2,life:.7,size:.4,size1:1});if(o===ME)announceSmall('TERRIFIED — YOUR HITS ARE WEAKER');}}
const _drHit=applyHit;applyHit=function(att,def,o){if(att&&att.terrorT>0&&o&&o.dmg){o=Object.assign({},o);o.dmg*=.75;}return _drHit(att,def,o);};
onEv('hit',(a,d,dmg)=>{if(a&&isDread(a)&&a.state==='attack'&&d!==a)terrify(a,d,1.6);});
onEv('tick',dt=>{for(const o of FS){if(!(o.terrorT>0))continue;o.terrorT-=dt;if(o.dead){o.terrorT=0;continue;}
    if(Math.random()<dt*7&&nearCam(o.pos,60))burst(SMK,TMP2.set(o.pos.x+rand(-.3,.3),o.pos.y+2.1,o.pos.z+rand(-.3,.3)),1,{colors:[DR_V,DR_G],speed:.2,up:.8,life:.6,size:.25,size1:.5});
    // panic: now and then they freeze up for a moment
    if(NET.role!=='client'&&Math.random()<dt*.35&&['idle','run'].indexOf(o.state)>=0){o.set('hit');o.stunT=.45;o.vel.set(0,o.vel.y,0);}}
  // feeding on fear
  for(const f of FS){if(!isDread(f)||f.dead)continue;let n=0;for(const o of FS)if(o.terrorT>0&&!o.dead&&o.pos.distanceTo(f.pos)<15)n++;
    if(n&&NET.role!=='client'){f.meter=Math.min(100,f.meter+n*2.2*dt);f.hp=Math.min(100,f.hp+n*.8*dt);}
    if(Math.random()<dt*10&&nearCam(f.pos,60)){const a=rand(0,6.28);burst(Math.random()<.5?ADD:SMK,TMP2.set(f.pos.x+Math.cos(a)*.5,f.pos.y+rand(.1,1.8),f.pos.z+Math.sin(a)*.5),1,{colors:[DR_G,DR_V],speed:.2,up:1.6,life:.6,size:.22,size1:.4,bright:1.8});}}});

/* ---------- moves ---------- */
SPECIALS.dread=function(f){once(f,.22,()=>{const T=tgtOf(f,10);if(T)faceTo(f,T);const fw=f.fwd(),c=f.chest(new V3());
    for(let i=0;i<14;i++){const d=fw.clone().applyAxisAngle(UP,rand(-.55,.55));burst(SMK,c,1,{colors:[DR_V,DR_D],speed:rand(8,13),life:.6,size:.6,size1:1.4,dir:d});burst(ADD,c,1,{colors:[DR_G],speed:rand(9,14),life:.4,size:.25,size1:0,bright:2,dir:d});}
    ring(c,DR_G,2.4,.25,false,2.4);xSnd(f.pos,()=>{SND.curse?SND.curse.spec():AU.whoosh(true);});
    if(NET.role!=='client')for(const o of foes(f,9,null,.35)){hitO(f,o,{dmg:8,kb:6,up:2,stun:.5});terrify(f,o,3.5);}});
  vpose(f,.22,'charge','command');endAt(f,.6);return 10;};
SPECVAR.dread={
  chg:['PANIC BURST',(f,dt,k)=>{once(f,.25,()=>{const R=6+3*k,c=f.chest(new V3());ring(c,DR_G,R,.4,false,2.6);ring(new V3(f.pos.x,f.pos.y+.2,f.pos.z),DR_V,R,.45,true,2.4);
      burst(SMK,c,40,{colors:[DR_V,DR_D],speed:8+4*k,life:.8,size:.7,size1:1.6,flat:true});shake(.4,f.pos);xSnd(f.pos,()=>AU.boom(false));
      if(NET.role!=='client')for(const o of foes(f,R)){hitO(f,o,{dmg:10+8*k,kb:9,up:5,launch:true});terrify(f,o,3+2*k);}});
    vpose(f,.25,'charge','command');endAt(f,.65);return 10;}],
  alt:['NIGHTMARE GRASP',f=>{once(f,.2,()=>{const T=tgtOf(f,18);if(!T)return;const a=f.chest(new V3()),b=T.chest(new V3());
      for(let i=0;i<3;i++)trailSeg(a.clone().add(new V3(0,i*.15-.15,0)),b,i===1?DR_G:DR_V,.12,.45);burst(SMK,b,20,{colors:[DR_V,DR_D],speed:3,life:.6,size:.5,size1:1.2});
      if(NET.role!=='client'){const fw=f.fwd();T.pos.set(f.pos.x+fw.x*1.6,f.pos.y,f.pos.z+fw.z*1.6);T.vel.set(0,0,0);hitO(f,T,{dmg:6,kb:0,up:0,stun:.9});terrify(f,T,2.5);}
      xSnd(f.pos,()=>SND.curse?SND.curse.hit(1):AU.whoosh(false));});
    vpose(f,.2,'charge','point');endAt(f,.55);return 10;}]};
// ABSOLUTE DREAD: darkness falls; every foe nearby terrified for 6 s and drained each second
ULTX.absdread={r:18,s(f){f.vf.t0=null;f.uEnd=99;f.invuln=Math.max(f.invuln,1);f.poseKey='command';},
  u(f,t){const V=f.vf;if(V.t0==null){V.t0=t;V.L=foes(f,18);f.uEnd=t+2.4;}const r=t-V.t0;f.poseKey=r<.5?'charge':'command';
    atT(f,'dark',V.t0+.4,()=>{const c=f.chest(new V3());ring(c,DR_V,18,.6,false,2.4);ring(new V3(f.pos.x,f.pos.y+.2,f.pos.z),DR_G,18,.6,true,2);shake(.6,c);xSnd(c,()=>AU.boom(true));
      V.L.forEach(o=>{terrify(f,o,6);if(o===ME)dreadDark(5);dreadDrain(f,o,5);});if(f===ME)announceSmall('ABSOLUTE DREAD');});
    if(r>.4&&r<2.2&&Math.random()<.7){const o=pick(V.L);if(o&&!o.dead)burst(SMK,TMP2.set(o.pos.x+rand(-1,1),o.pos.y+rand(.5,2.5),o.pos.z+rand(-1,1)),2,{colors:[DR_V,DR_D,DR_G],speed:1,up:1,life:.8,size:.5,size1:1.2});}
    return 10;}};
function dreadDrain(f,o,n){let k=0;const iv=setInterval(()=>{if(++k>n||!inMatch()||o.dead||f.dead){clearInterval(iv);return;}if(NET.role!=='client'){hitO(f,o,{dmg:4,kb:0,up:0,stun:.15,noSpark:true});f.hp=Math.min(100,f.hp+3);}
  trailSeg(o.chest(new V3()),f.chest(new V3()),DR_G,.06,.4);},1000);}
function dreadDark(sec){let e=$('dreadDark');if(!e){e=document.createElement('div');e.id='dreadDark';document.body.appendChild(e);}e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('on'),sec*1000);}
// FEAR INCARNATE: 8 s as a towering shadow — armored, stronger, foes close to him are terrified
ALTULT.dread={name:'FEAR INCARNATE',r:8,s(f){f.uEnd=1;f.poseKey='charge';},u(f,t){atT(f,'i',.5,()=>{f.incT=8;f.armorT=Math.max(f.armorT||0,8);f.powT=Math.max(f.powT||0,8);f.auraC=DR_V;
  const c=f.chest(new V3());ring(c,DR_V,6,.5,false,2.8);burst(SMK,c,50,{colors:[DR_D,DR_V],speed:5,up:4,life:1.2,size:.9,size1:2});shake(.5,c);if(f===ME)announceSmall('FEAR INCARNATE');});return 10;}};
onEv('tick',dt=>{for(const f of FS){if(!(f.incT>0))continue;f.incT-=dt;const R=f.rig.root;if(f.incT<=0||f.dead){f.incT=0;if(!f.xHold)R.scale.setScalar(f.hero.scale);continue;}
  if(!f.xHold)R.scale.setScalar(f.hero.scale*1.35);if(NET.role!=='client')for(const o of foes(f,7))terrify(f,o,.6);
  if(Math.random()<dt*20)burst(SMK,TMP2.set(f.pos.x+rand(-.8,.8),f.pos.y+rand(0,2.6),f.pos.z+rand(-.8,.8)),1,{colors:[DR_D,DR_V],speed:.4,up:1.4,life:.8,size:.6,size1:1.4});}});
Object.assign(PFX,{dread(a,d,t){terrify(a,d,t>=2?3:1.6);}});
Object.assign(PFX_DESC,{dread:'every hit terrifies; charged hits terrify longer'});
if(typeof UO!=='undefined')UO.dread=(f,t,c)=>{uoSwirl(f,c,DR_V,DR_G,5,SMK);if(uo1(f,'r',.4))ring(c,DR_G,4,.3,false,2.6);};
onEv('matchStart',()=>setTimeout(()=>{if(ME&&KIT(ME.hero._bone||ME.hero,'elem')==='marrow')announceSmall('MARROW: PRESS 5 TO SWITCH BETWEEN BONE AND DREAD FORM');},2500));
;

/* ======================== PROJSHAPE ======================== */
/* PROJECTILE LOOKS — every fighter's projectiles match them instead of the shared glowing orb.
   1. Extra moves (3/4) get a model that fits their name (Bone Rain → bones, Knife Toss → knives, Night Bats → bats…).
   2. Any ability projectile still using the plain orb uses the fighter's signature projectile (PROJ_SIG):
      Cinder flames, Volta lightning, Quill feathers, Marrow bones, Recoil bullets, Hopstar music notes…
   Models come from the shape library in gear.js (CAB_SHAPES2) plus spike/blade/ring/shard/star/arrow/bird. */
const PROJ_MOVE={'BUBBLE PRISON':'bubble','WIND BLADES':'crescent','STICKY BOMBS':'bomb','NIGHT BATS':'bat','METEOR TOSS':'boulder','STAR SHOWER':'star',
  'SPIRIT SLASHES':'crescent','BOULDER TOSS':'boulder','BONE RAIN':'bone','DECAY ORB':'skull','TYRANT ORBS':'eye','AZURE FLARES':'flame','PORTAL BARRAGE':'chakram',
  'CURSED NEEDLES':'spike','CARD TRICK':'card','MUD BOMB':'boulder','FLASH GRENADE':'bomb','SUPPRESSING FIRE':'bullet','KNIFE TOSS':'knife','PHANTOM SWARM':'skull',
  'FEATHER GUARD':'feather','SHADOW SPIKES':'spike','BLADE RUSH':'sword','HAYMAKER':'fist','TAKEDOWN':'hand','SKY HOOK':'hand','IRON GRASP':'hand','SCARF WHIP':'ring'};
const PROJ_SIG={cinder:'flame',riptide:'bubble',gale:'tornado',nitro:'bomb',titan:'fist',volta:'lightning',umbra:'bat',drift:'boulder',bastion:'fist',quill:'feather',
  void:'star',ronin:'crescent',quake:'boulder',marrow:'bone',entropy:'skull',sovereign:'eye',strobe:'chakram',pyre:'flame',warp:'chakram',hex:'eye',scathe:'crescent',
  solstice:'snowflake',piston:'fist',snare:'ring',marble:'card',legion:'boulder',recoil:'bullet',crimson:'knife',sawback:'sword',resect:'spike',cushion:'fist',
  corrosa:'bubble',verdict:'knife',decree:'coin',skitter:'coin',oldguard:'fist',hopstar:'note',headliner:'star',zanshin:'crescent',dread:'skull'};
const PROJ_OK=new Set([...CAB_SHAPES,...(typeof CAB_SHAPES2!=='undefined'?CAB_SHAPES2:[])]);
// 1) extra moves: pick the model from the move's name
for(const k in XMOVES)XMOVES[k].forEach(m=>{const s=PROJ_MOVE[m[0]];if(s&&PROJ_OK.has(s))m[3]=s;else if(m[3]==='orb'){const sig=PROJ_SIG[k];if(sig&&PROJ_OK.has(sig))m[3]=sig;}});
HEROES.forEach(h=>{h._xm=null;});
// 2) anything still drawn as a plain orb uses the fighter's signature projectile
const _pjMesh=cabMesh;
cabMesh=function(A,s,f){if(A&&A.shape==='orb'&&f&&f.hero){const sig=PROJ_SIG[KIT(f.hero,'elem')];if(sig&&PROJ_OK.has(sig))A=Object.assign({},A,{shape:sig});}
  const g=_pjMesh.call(this,A,s,f);if(f&&g&&A.shape!=='orb')projReadable(g,A);return g;};
// fighters' projectile models: solid main body (so the shape reads), softer glow on the accent parts
function projReadable(g,A){const c1=new THREE.Color(A.c1).multiplyScalar(2.2);g.traverse(o=>{const m=o.material;if(!m||!m.color||m.blending!==THREE.AdditiveBlending)return;
  const d=Math.abs(m.color.r-c1.r)+Math.abs(m.color.g-c1.g)+Math.abs(m.color.b-c1.b);
  if(d<.06){m.blending=THREE.NormalBlending;m.color.setHex(A.c1);m.opacity=Math.min(1,(m.opacity||1)+.15);m.depthWrite=true;m.needsUpdate=true;}
  else{m.color.multiplyScalar(.55);m.needsUpdate=true;}});}
;

/* ======================== UNIQATK ======================== */
/* UNIQUE BASIC ATTACKS — every fighter has their own light combo, finisher and heavy, plus swing trails in their colors
   and hits that land with their element (fire embers, ice shards, sparks, splashes, dust, fear smoke…).
   Built from move pieces (TPL) per fighter (UATK spec):  c = light combo, h = heavy, sp = speed, fx = hit effect.
   Total combo damage is kept close to the default so longer, faster combos hit softer per hit.
   Umbra, Ronin, Scathe, Marrow, Piston and Recoil keep their own weapon combos (shadow claws, sword, claws, whips/blades,
   kicks, shots) — they just get the swing trails and hit effects too. */
const TPL={
  jR:{st:.07,ac:.07,rc:.17,dmg:4,rng:1.75,kb:2.4,up:0,stun:.34,lunge:3.5,w:'jabRw',h:'jabRh',limb:'r'},
  jL:{st:.07,ac:.07,rc:.19,dmg:4,rng:1.75,kb:2.4,up:0,stun:.36,lunge:3.5,w:'jabLw',h:'jabLh',limb:'l'},
  pa:{st:.09,ac:.08,rc:.2,dmg:4.5,rng:1.9,kb:4,up:0,stun:.38,lunge:3,w:'jabRw',h:'point',limb:'r'},
  bk:{st:.08,ac:.08,rc:.19,dmg:4,rng:1.9,kb:3,up:0,stun:.36,lunge:3.5,w:'jabLw',h:'slashL',limb:'l'},
  el:{st:.08,ac:.08,rc:.19,dmg:4,rng:2,kb:3,up:0,stun:.36,lunge:3.8,w:'jabRw',h:'slash',limb:'r'},
  hk:{st:.1,ac:.09,rc:.22,dmg:5,rng:2.1,kb:4,up:2,stun:.4,lunge:4,w:'kickw',h:'kickh',limb:'f'},
  lk:{st:.09,ac:.08,rc:.2,dmg:4.5,rng:2,kb:3,up:0,stun:.4,lunge:3.5,w:'kickw',h:'kickLh',limb:'f'},
  sk:{st:.13,ac:.1,rc:.3,dmg:7,rng:2.3,kb:10,up:5,stun:.45,lunge:4.5,w:'heavyw',h:'kickSpin',limb:'f',launch:true,heavy:true},
  ax:{st:.16,ac:.1,rc:.32,dmg:8,rng:2.1,kb:3,up:0,stun:.6,lunge:3,w:'charge',h:'axeKick',limb:'f',heavy:true},
  up:{st:.12,ac:.1,rc:.3,dmg:7,rng:1.9,kb:4,up:13,stun:.5,lunge:4,w:'heavyw',h:'heavyh',limb:'r',launch:true,heavy:true},
  sm:{st:.3,ac:.1,rc:.45,dmg:13,rng:2.4,kb:14,up:6,stun:.5,lunge:5,w:'heavyw',h:'smashh',limb:'r',launch:true,heavy:true,shock:true},
  cm:{st:.2,ac:.1,rc:.35,dmg:9,rng:3.4,kb:12,up:4,stun:.5,lunge:1.5,w:'charge',h:'command',limb:'r',launch:true,heavy:true,lat:1.5},
  dk:{st:.14,ac:.12,rc:.3,dmg:9,rng:2.2,kb:11,up:6,stun:.5,lunge:10,w:'jump',h:'airh',limb:'f',launch:true,heavy:true},
  ds:{st:.25,ac:.1,rc:.4,dmg:11,rng:2.6,kb:8,up:9,stun:.5,lunge:4,w:'slamAir',h:'slamLand',limb:'f',launch:true,heavy:true,shock:true}};
const UATK={
  cinder:{c:'jR jL sk',h:'cm',fx:'fire'},           riptide:{c:'pa bk pa sk',h:'up',fx:'water'},        gale:{c:'jR hk lk sk',h:'dk',sp:1.15,fx:'wind'},
  nitro:{c:'jR jR up',h:'sm',fx:'blast'},            titan:{c:'el bk up',h:'sm',sp:.85,d:1.15,fx:'earth'},   volta:{c:'jR jL pa cm',h:'dk',sp:1.1,fx:'spark'},
  drift:{c:'pa pa ax',h:'up',fx:'void'},             bastion:{c:'el bk sm',h:'sm',sp:.85,d:1.1,fx:'metal'},  quill:{c:'hk lk ax',h:'dk',sp:1.1,fx:'feather'},
  void:{c:'pa bk cm',h:'cm',fx:'void'},              quake:{c:'jR jL sm',h:'ds',sp:.9,d:1.1,fx:'earth'},     entropy:{c:'bk pa el cm',h:'ds',fx:'decay'},
  sovereign:{c:'bk pa cm',h:'up',fx:'spirit'},       strobe:{c:'jR jL jR jL jR',h:'dk',sp:1.3,fx:'time'},     pyre:{c:'bk jR sk',h:'cm',fx:'bluefire'},
  warp:{c:'pa dk bk',h:'ax',fx:'void'},              hex:{c:'pa bk ax',h:'cm',fx:'curse'},                    solstice:{c:'jR el sk',h:'up',fx:'icefire'},
  snare:{c:'lk hk jR sk',h:'dk',fx:'light'},            marble:{c:'pa bk pa',h:'cm',fx:'crystal'},              legion:{c:'jR jL jR up',h:'dk',sp:1.1,fx:'mud'},
  crimson:{c:'el bk el sk',h:'dk',sp:1.15,fx:'blood'},sawback:{c:'el bk sk',h:'sm',fx:'blade'},              resect:{c:'pa pa up',h:'sm',fx:'redcrackle'},
  cushion:{c:'jR jL sm',h:'sm',sp:.85,d:1.15,fx:'cushion'},corrosa:{c:'hk lk sk ax',h:'dk',sp:1.15,fx:'acid'},  verdict:{c:'el bk el bk',h:'dk',sp:1.2,fx:'blood'},
  decree:{c:'pa jR cm',h:'cm',fx:'gold'},            skitter:{c:'lk lk sk',h:'dk',sp:1.15,fx:'teal'},        oldguard:{c:'el jR jL bk up',h:'sm',fx:'impact'},
  hopstar:{c:'hk lk ax',h:'ds',sp:1.1,fx:'sound'},   headliner:{c:'jR jL up',h:'dk',fx:'gold'},              zanshin:{c:'bk el bk sk',h:'ds',fx:'spirit'},
  dread:{c:'pa bk cm',h:'cm',fx:'dread'}};
const UATK_KEEP={umbra:'shadow',ronin:'blade',scathe:'blade',marrow:'blood',piston:'impact',recoil:'gold'};
// build the moves
(function(){const BASE=15;for(const id in UATK){const S=UATK[id],toks=S.c.split(' '),sp=S.sp||1,d=S.d||1;
  const raw=toks.reduce((a,t)=>a+TPL[t].dmg,0),k=BASE*d/raw*(toks.length>3?1.08:1);
  toks.forEach((t,i)=>{const M=Object.assign({},TPL[t]);M.st/=sp;M.ac/=sp;M.rc/=sp;M.dmg=+(M.dmg*k).toFixed(1);
    const last=i===toks.length-1;if(last){M.launch=true;M.heavy=true;M.kb=Math.max(M.kb,9);M.up=Math.max(M.up,5);}else{delete M.launch;if(t!=='ax')delete M.heavy;delete M.shock;M.kb=Math.min(M.kb,4);M.up=Math.min(M.up,2);}
    if(!last)M.next='u_'+id+'_'+(i+1);MOVES['u_'+id+'_'+i]=M;});
  const H=Object.assign({},TPL[S.h]);H.st=Math.max(.24,H.st/sp);H.ac/=sp;H.rc=Math.max(.36,H.rc/sp);H.dmg=+(Math.max(11,H.dmg)*d).toFixed(1);H.launch=true;H.heavy=true;H.kb=Math.max(H.kb,10);
  H.vfx=2;MOVES['u_'+id+'_H']=H;}})();
const _uaL=Fighter.prototype.lightMove,_uaH=Fighter.prototype.heavyMove;
Fighter.prototype.lightMove=function(){if(this.hero.gear&&this.hero.gear.type!=='none')return _uaL.call(this);const id=KIT(this.hero,'wpn');return UATK[id]?'u_'+id+'_0':_uaL.call(this);};
Fighter.prototype.heavyMove=function(){if(this.hero.gear&&this.hero.gear.type!=='none')return _uaH.call(this);const id=KIT(this.hero,'wpn');return UATK[id]?'u_'+id+'_H':_uaH.call(this);};
// Dread form gets its own set
if(typeof dreadHero==='function'){const _dh=dreadHero;dreadHero=function(b){const D=_dh(b);D.as.wpn='dread';return D;};}

/* ---------- swing trails + element hits ---------- */
const UFX={ofa:[0x2aff6a,0xd8ffe0],fire:[0xff6a1a,0xffd23f],water:[0x2a8aff,0x9ae0ff],wind:[0xd8f4ff,0x8ad8c8],blast:[0xff8a1a,0xffe03a],earth:[0xa8906a,0x6a5a4a],spark:[0xffe03a,0x9ad8ff],
  void:[0x9a6aff,0x2a0a4a],metal:[0xc8d0dc,0x7a8494],feather:[0xfff0e0,0x9ad8ff],decay:[0x8a8290,0x5a5560],spirit:[0x7affd8,0xffffff],time:[0x3fe0c5,0xffffff],
  bluefire:[0x3a8aff,0x9ad8ff],curse:[0x9a2aff,0x5aff8a],icefire:[0xbfefff,0xff6a1a],light:[0xff2a2a,0xe8e8f0],crystal:[0x9ad8ff,0xff9af0],mud:[0x6a4a2a,0x3a2a1a],
  blood:[0xc4102a,0xff3a4a],blade:[0xd8e0e8,0xffffff],redcrackle:[0xff2a3a,0xe8e0d0],cushion:[0xffd23f,0xffa21a],acid:[0xb8ff3a,0x6aff2a],gold:[0xffd86a,0xfff4d8],
  teal:[0x3affc8,0xffffff],impact:[0xffd23f,0xffffff],sound:[0xb06aff,0x6affe0],dread:[0x6a2a9a,0x8aff6a],shadow:[0x5a2a8a,0x1a0a2a]};
function uFxOf(f){const w=KIT(f.hero,'wpn');return (UATK[w]&&UATK[w].fx)||UATK_KEEP[w]||null;}
function limbPos(f,limb,out){const r=f.rig;const n=limb==='l'?r.lF||r.lE:limb==='f'?(r.rK||r.lK):r.rF||r.rE;if(n&&n.getWorldPosition)return n.getWorldPosition(out);return f.chest(out);}
onEv('tick',dt=>{for(const f of FS){if(f.state!=='attack'||!f.move||f.dead){f._sw=null;continue;}const fx=uFxOf(f);if(!fx||!nearCam(f.pos,45))continue;const M=f.move,t=f.stateT;
  if(t>M.st*.6&&t<M.st+M.ac+.04){const p=limbPos(f,M.limb,new V3());if(f._sw&&f._sw.distanceTo(p)<3)trailSeg(f._sw,p,UFX[fx][0],M.heavy?.22:.12,M.heavy?.28:.18);f._sw=p;}else f._sw=null;}});
onEv('hit',(a,d,dmg,o)=>{if(!a||!d||a.state!=='attack'||!nearCam(d.pos,50))return;const fx=uFxOf(a);if(!fx)return;const C=UFX[fx],p=(o&&o.pt)||d.chest(new V3()),big=a.move&&a.move.heavy;
  switch(fx){
    case 'fire':case 'bluefire':case 'blast':burst(ADD,p,big?14:7,{colors:C,speed:3,up:3,life:.4,size:.22,size1:0,bright:2.4});if(fx==='blast'&&big)burst(SMK,p,6,{colors:[0x4a4a4a],speed:2,up:1,life:.7,size:.5,size1:1});break;
    case 'water':burst(ADD,p,big?16:8,{colors:C,speed:4,up:2,life:.45,size:.16,size1:0,bright:1.8,grav:14});break;
    case 'wind':case 'sound':ring(p,C[0],big?2.4:1.4,.25,false,2.2);if(fx==='sound'&&big)glyph(pick(['♪','♫']),p.clone().add(new V3(0,.6,0)),C[0],.5,.7);break;
    case 'earth':case 'mud':dust(d.pos,big?10:4,big?1.2:.7);burst(SMK,p,big?8:4,{colors:C,speed:3,up:2,life:.5,size:.2,size1:.1,grav:14});break;
    case 'spark':for(let i=0;i<(big?4:2);i++){const q=p.clone().add(new V3(rand(-.8,.8),rand(-.6,.8),rand(-.8,.8)));trailSeg(p,q,C[i%2],.05,.18);}break;
    case 'void':case 'curse':case 'decay':case 'shadow':case 'dread':burst(SMK,p,big?12:6,{colors:C,speed:2,up:1.2,life:.6,size:.35,size1:.8});break;
    case 'metal':case 'blade':case 'impact':burst(ADD,p,big?12:6,{colors:C,speed:6,life:.18,size:.1,size1:0,bright:2.8,grav:10});if(big&&typeof impactLines==='function')impactLines(p,0xffffff,8);break;
    case 'feather':for(let i=0;i<(big?6:3);i++)burst(ADD,TMP2.copy(p).add(new V3(rand(-.4,.4),rand(-.2,.4),rand(-.4,.4))),1,{colors:C,speed:1.5,up:1.5,life:.8,size:.18,size1:.1,bright:1.4,grav:2});break;
    case 'spirit':case 'time':case 'light':case 'gold':case 'teal':case 'crystal':ring(p,C[0],big?2:1.2,.22,false,2.4);burst(ADD,p,big?10:5,{colors:C,speed:4,life:.25,size:.18,size1:0,bright:2.6});break;
    case 'icefire':burst(ADD,p,big?12:6,{colors:(a._side||0)%2?[0xbfefff,0xffffff]:[0xff6a1a,0xffd23f],speed:3.5,up:2,life:.35,size:.2,size1:0,bright:2.4});break;
    case 'blood':burst(SMK,p,big?10:5,{colors:C,speed:3,up:1,life:.5,size:.14,size1:.06,grav:16});break;
    case 'redcrackle':if(typeof crackle==='function'&&big)crackle(p,C[0]);burst(ADD,p,5,{colors:C,speed:3,life:.2,size:.15,size1:0,bright:2.4});break;
    case 'cushion':ring(p,C[0],big?2.2:1.3,.25,false,2.2);break;
    case 'acid':burst(ADD,p,big?12:6,{colors:C,speed:2.5,up:2,life:.45,size:.18,size1:0,bright:2,grav:8});break;}});
;
