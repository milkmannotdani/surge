/* ======================== GORE ======================== */
/* GORE (heavy) — Settings → GORE ON KILLS, on by default; turn it off for a clean game.
   Every KO: a big burst of blood, a wide pool, a ring of splatter on the ground and up nearby walls, and at least one
   limb torn off. Big finishers (heavy hits, 18+ damage) tear off two or three; ultimates also take the head.
   Explosive ultimate kills (launching hits) blow the body apart: every limb flies off with a shower of chunks.
   Stumps pump blood in pulses for a couple of seconds; limbs and chunks spray as they fly and leave splats where they land.
   Heavy hits that don't kill still draw blood. Limbs come back when a fighter respawns.
   Visual only (each player's own screen); everything is cleaned up when the match ends. */
if(SET.gore===undefined)SET.gore=true;
try{SET_ROWS.push(['gore','GORE ON KILLS','toggle']);}catch(e){}
const GORE={decals:[],limbs:[],chunks:[],spurts:[],lastHit:{}};
const GORE_CHUNK=new THREE.MeshStandardMaterial({color:0x6a0a12,roughness:.45,metalness:0});
const CHUNK_G=[new THREE.DodecahedronGeometry(.11,0),new THREE.BoxGeometry(.16,.1,.13),new THREE.TetrahedronGeometry(.13,0)];
const BLOOD=[0x7a0010,0x9a0a18,0x5a0008,0xb0141e];
const GORE_MAT=new THREE.MeshBasicMaterial({color:0x5a0008,transparent:true,opacity:.92,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
const GORE_WALL=new THREE.MeshBasicMaterial({color:0x6a000c,transparent:true,opacity:.85,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,side:THREE.DoubleSide});
function goreOn(){return SET.gore!==false;}
function bloodBurst(p,n,sp){burst(SMK,p,n,{colors:BLOOD,speed:sp||7,up:3,life:.9,size:.13,size1:.08,grav:14,drag:.5});burst(ADD,p,Math.round(n/3),{colors:[0xc4102a,0x8a0010],speed:(sp||7)*.8,up:2,life:.4,size:.12,size1:0,bright:1.1,grav:12});}
function bloodDecal(x,z,y,r,grow){const g=new THREE.CircleGeometry(1,14);const pa=g.attributes.position;for(let i=1;i<pa.count;i++){const k=.7+Math.random()*.55;pa.setXY(i,pa.getX(i)*k,pa.getY(i)*k);}
  const m=new THREE.Mesh(g,GORE_MAT);m.rotation.x=-Math.PI/2;m.rotation.z=Math.random()*6.28;m.position.set(x,(y==null?floorAt(x,z,4):y)+.03,z);m.scale.setScalar(grow?.05:r);scene.add(m);
  GORE.decals.push({m,r,t:0,grow});if(GORE.decals.length>160){const o=GORE.decals.shift();scene.remove(o.m);o.m.geometry.dispose();}}
function wallSplat(p,n){const g=new THREE.CircleGeometry(.5+Math.random()*.5,12);const m=new THREE.Mesh(g,GORE_WALL);m.position.copy(p).addScaledVector(n,.04);m.lookAt(p.clone().add(n));scene.add(m);
  GORE.decals.push({m,r:1,t:1,grow:false});}
// remember who hit whom last, and how hard, so the finisher can decide how gory it gets
onEv('hit',(a,d,dmg,o)=>{if(!d)return;GORE.lastHit[d.id]={a,dmg,ult:a&&a.state==='ult',heavy:!!(o&&o.heavy),launch:!!(o&&o.launch),t:game.time};
  // heavy hits that don't kill still draw blood
  if(goreOn()&&dmg>=8&&!d.dead&&nearCam(d.pos,50)){const p=(o&&o.pt)||d.chest(new V3());bloodBurst(p,Math.min(40,8+dmg*1.2),5+dmg*.15);if(Math.random()<.6)bloodDecal(d.pos.x+rand(-.6,.6),d.pos.z+rand(-.6,.6),null,rand(.15,.35),false);}});
onEv('kill',(d,a)=>{if(!goreOn()||!d||!d.rig||!nearCam(d.pos,90))return;const c=d.chest(new V3()),L=GORE.lastHit[d.id]||{};
  const away=a&&a!==d?new V3(d.pos.x-a.pos.x,0,d.pos.z-a.pos.z).normalize():new V3(rand(-1,1),0,rand(-1,1)).normalize();
  const fresh=game.time-(L.t||0)<1.5,big=fresh&&(L.ult||L.heavy||(L.dmg||0)>=18),blowApart=fresh&&L.ult&&L.launch;
  bloodBurst(c,140,12);setTimeout(()=>{if(inMatch())bloodBurst(c,70,7);},110);setTimeout(()=>{if(inMatch())bloodBurst(c,40,4);},300);
  burst(SMK,c,22,{colors:[0x5a0008,0x7a0010],speed:3,up:1,life:1.1,size:.5,size1:1.3,drag:2,grav:1});   // blood mist
  bloodDecal(d.pos.x,d.pos.z,d.pos.y,2.6,true);
  for(let k=0;k<14;k++){const r=rand(.8,5.5),a2=Math.atan2(away.z,away.x)+rand(-1.1,1.1);bloodDecal(d.pos.x+Math.cos(a2)*r,d.pos.z+Math.sin(a2)*r,null,rand(.2,.8),false);}
  // splatter up any walls close by
  let walls=0;for(let k=0;k<10&&walls<3;k++){const dir=away.clone().applyAxisAngle(UP,rand(-.9,.9)),q=c.clone().addScaledVector(dir,1.2+k*.5);if(insideBld(q.x,q.z,0,q.y)){wallSplat(c.clone().addScaledVector(dir,.8+k*.5).add(TMP2.set(0,rand(-.6,.9),0)),dir.clone().negate());walls++;}}
  // dismemberment
  const R=d.rig,limbs=['lS','rS','lH','rH'].filter(k=>R[k]&&R[k].visible).sort(()=>Math.random()-.5);
  let n=blowApart?limbs.length:big?(Math.random()<.5?2:3):1;for(let k=0;k<n&&k<limbs.length;k++)tearLimb(d,away,limbs[k]);
  if((L.ult||blowApart||(L.dmg||0)>=30)&&R.head&&R.head.visible)tearLimb(d,away,'head');
  gibs(c,away,blowApart?26:big?14:7);
  if(blowApart){bloodBurst(c,120,15);const hide=[R.spine,R.hips].filter(o=>o&&o.isObject3D);hide.forEach(o=>o.visible=false);(d._goreHid=d._goreHid||[]).push(...hide);}});
// flying chunks of gore
function gibs(c,away,n){for(let k=0;k<n;k++){const m=new THREE.Mesh(pick(CHUNK_G),GORE_CHUNK);m.position.copy(c).add(TMP2.set(rand(-.3,.3),rand(-.3,.4),rand(-.3,.3)));m.scale.setScalar(rand(.6,1.5));scene.add(m);
  const v=away.clone().multiplyScalar(rand(3,11)).add(new V3(rand(-4,4),rand(4,10),rand(-4,4)));GORE.chunks.push({m,v,w:new V3(rand(-15,15),rand(-15,15),rand(-15,15)),t:0,rest:false});}
  if(GORE.chunks.length>120)GORE.chunks.splice(0,GORE.chunks.length-120).forEach(o=>scene.remove(o.m));}
function tearLimb(f,away,key){const R=f.rig,part=R[key];if(!part||!part.visible)return;
  part.updateWorldMatrix(true,true);const p=new V3(),q=new THREE.Quaternion(),s=new V3();part.matrixWorld.decompose(p,q,s);
  const cl=part.clone(true);cl.position.copy(p);cl.quaternion.copy(q);cl.scale.copy(s);scene.add(cl);part.visible=false;(f._goreHid=f._goreHid||[]).push(part);
  const v=away.clone().multiplyScalar(rand(6,10)).add(new V3(rand(-2,2),rand(6,9),rand(-2,2)));
  GORE.limbs.push({m:cl,v,w:new V3(rand(-12,12),rand(-12,12),rand(-12,12)),t:0,rest:false,from:p.clone(),f,key});
  bloodBurst(p,60,8);GORE.spurts.push({f,p:p.clone(),t:0});}
onEv('tick',dt=>{
  for(const D of GORE.decals){if(!D.grow||D.t>=1)continue;D.t=Math.min(1,D.t+dt/1.6);D.m.scale.setScalar(D.r*(1-Math.pow(1-D.t,2)));}
  for(let i=GORE.limbs.length-1;i>=0;i--){const L=GORE.limbs[i];L.t+=dt;
    if(!L.rest){L.v.y-=22*dt;L.m.position.addScaledVector(L.v,dt);L.m.rotation.x+=L.w.x*dt;L.m.rotation.y+=L.w.y*dt;L.m.rotation.z+=L.w.z*dt;
      if(Math.random()<.6)burst(SMK,L.m.position,1,{colors:BLOOD,speed:.5,up:0,life:.6,size:.1,size1:.06,grav:10});
      const gy=floorAt(L.m.position.x,L.m.position.z,L.m.position.y+1)+.12;if(L.m.position.y<gy){L.m.position.y=gy;if(L.v.y<-3){L.v.y*=-.3;L.v.x*=.5;L.v.z*=.5;L.w.multiplyScalar(.4);bloodDecal(L.m.position.x,L.m.position.z,gy-.12,rand(.3,.5),false);}else L.rest=true;}}
    if(L.t>30){scene.remove(L.m);GORE.limbs.splice(i,1);}}
  // chunks
  for(let i=GORE.chunks.length-1;i>=0;i--){const C=GORE.chunks[i];C.t+=dt;if(C.rest){if(C.t>30){scene.remove(C.m);GORE.chunks.splice(i,1);}continue;}
    C.v.y-=22*dt;C.m.position.addScaledVector(C.v,dt);C.m.rotation.x+=C.w.x*dt;C.m.rotation.y+=C.w.y*dt;if(Math.random()<.3)burst(SMK,C.m.position,1,{colors:BLOOD,speed:.3,up:0,life:.5,size:.08,size1:.05,grav:10});
    const gy=floorAt(C.m.position.x,C.m.position.z,C.m.position.y+1)+.06;if(C.m.position.y<gy){C.m.position.y=gy;if(C.v.y<-4){C.v.y*=-.25;C.v.x*=.5;C.v.z*=.5;bloodDecal(C.m.position.x,C.m.position.z,gy-.06,rand(.15,.3),false);}else C.rest=true;}}
  // stumps pump blood in pulses for a couple of seconds
  for(let i=GORE.spurts.length-1;i>=0;i--){const S=GORE.spurts[i];S.t+=dt;if(S.t>2.4||!S.f||!S.f.rig){GORE.spurts.splice(i,1);continue;}
    const pulse=Math.sin(S.t*14)>.3;if(pulse&&nearCam(S.f.pos,50)){const c=S.f.chest(new V3());burst(SMK,c,3,{colors:BLOOD,speed:4*(1-S.t/2.4)+1,up:3,life:.7,size:.11,size1:.07,grav:14});
      if(Math.random()<.08)bloodDecal(S.f.pos.x+rand(-.8,.8),S.f.pos.z+rand(-.8,.8),null,rand(.15,.3),false);}}});
// limbs come back on respawn; everything is cleared at the end of the match
const _goReset=Fighter.prototype.reset;Fighter.prototype.reset=function(){if(this._goreHid){this._goreHid.forEach(p=>p.visible=true);this._goreHid=null;}return _goReset.apply(this,arguments);};
onEv('matchEnd',()=>{GORE.decals.forEach(D=>{scene.remove(D.m);D.m.geometry.dispose();});GORE.decals.length=0;GORE.limbs.forEach(L=>scene.remove(L.m));GORE.limbs.length=0;GORE.chunks.forEach(C=>scene.remove(C.m));GORE.chunks.length=0;GORE.spurts.length=0;GORE.lastHit={};});
;

/* ======================== BLOODFX ======================== */
/* REALISTIC BLOOD — replaces the flat red dots and circles everywhere blood shows up:
   • droplets: glossy, wet 3D drops that stretch along their motion, fall with gravity and leave a splat where they land
   • splatter: painted splat textures (a thick body, satellite drops with tails, smears and drips) with a wet sheen,
     on the ground and running down walls
   • every red "blood" particle burst in the game (gore, blood-style moves, bleeding) is turned into droplets
   • Marrow's BLOOD ARROW (and Rotten Chimera's BLOOD TORRENT) become a heavy, churning stream of liquid blood with
     an explosive splash at the source, drops shedding off it and a trail of splatter on the ground below. */
const BFX={drops:[],max:1400,dec:[],decMax:260};
const BFX_MAT=new THREE.MeshPhysicalMaterial({color:0x6a0008,roughness:.14,metalness:0,clearcoat:1,clearcoatRoughness:.08,emissive:0x1a0002});
const BFX_GEO=new THREE.SphereGeometry(1,8,6);
let BFX_IM=null;const _bm=new THREE.Matrix4(),_bq=new THREE.Quaternion(),_bs=new V3(),_bv=new V3(),_bc=new THREE.Color(),_UP=new V3(0,1,0);
function bfxInit(){if(BFX_IM)return;BFX_IM=new THREE.InstancedMesh(BFX_GEO,BFX_MAT,BFX.max);BFX_IM.count=0;BFX_IM.frustumCulled=false;BFX_IM.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for(let i=0;i<BFX.max;i++){BFX_IM.setColorAt(i,_bc.setHex(0xffffff));}scene.add(BFX_IM);}
// spray droplets from p. dir (optional) biases them, spread 0..1
function bloodDrops(p,n,speed,dir,spread,up){if(!nearCam(p,90)||n<=0)return;bfxInit();if(BFX_IM.parent!==scene)scene.add(BFX_IM);
  n=Math.min(n,160);for(let k=0;k<n;k++){if(BFX.drops.length>=BFX.max)BFX.drops.shift();
    let dx=rand(-1,1),dy=rand(-1,1),dz=rand(-1,1);const l=Math.hypot(dx,dy,dz)||1;dx/=l;dy/=l;dz/=l;const sp=(speed||6)*Math.pow(Math.random(),.6);
    const v=new V3(dx*sp,dy*sp+(up==null?2.5:up)*Math.random(),dz*sp);if(dir){const s=spread==null?.35:spread;v.multiplyScalar(s).addScaledVector(dir,(speed||6)*rand(.5,1.2)*(1-s*.5));}
    const s=Math.random()<.1?rand(.034,.05):rand(.012,.03);
    BFX.drops.push({p:p.clone().add(TMP2.set(rand(-.08,.08),rand(-.08,.08),rand(-.08,.08))),v,s,g:floorAt(p.x,p.z,p.y+.5),t:0,c:Math.random()});}}
onEv('tick',dt=>{if(!BFX_IM)return;let n=0,splats=0;
  for(let i=BFX.drops.length-1;i>=0;i--){const D=BFX.drops[i];D.t+=dt;D.v.y-=19*dt;D.v.multiplyScalar(1-dt*.35);D.p.addScaledVector(D.v,dt);
    if(D.p.y<=D.g+.02||D.t>3||!inMatch()){if(D.t<=3&&inMatch()&&splats<14&&(D.s>.03||Math.random()<.18)){splats++;bloodDecal(D.p.x,D.p.z,D.g,D.s*rand(5,9),false,'drop',D.v);}BFX.drops.splice(i,1);}}
  for(let i=0;i<BFX.drops.length&&n<BFX.max;i++){const D=BFX.drops[i];const sp=D.v.length();_bv.copy(D.v).divideScalar(sp||1);_bq.setFromUnitVectors(_UP,_bv);
    _bs.set(D.s,D.s*(1+Math.min(sp*.13,3.2)),D.s);_bm.compose(D.p,_bq,_bs);BFX_IM.setMatrixAt(n,_bm);_bc.setRGB(.75+D.c*.35,.75+D.c*.25,.75+D.c*.25);BFX_IM.setColorAt(n,_bc);n++;}
  BFX_IM.count=n;BFX_IM.instanceMatrix.needsUpdate=true;if(BFX_IM.instanceColor)BFX_IM.instanceColor.needsUpdate=true;});
onEv('matchEnd',()=>{BFX.drops.length=0;if(BFX_IM)BFX_IM.count=0;});

/* ---------- painted splatter textures ---------- */
const SPLAT_TEX={};
function splatTex(kind,v){const key=kind+v;if(SPLAT_TEX[key])return SPLAT_TEX[key];const S=256,cv=document.createElement('canvas');cv.width=cv.height=S;const x=cv.getContext('2d');
  let seed=v*977+kind.length*131;const R=()=>{seed=(seed*16807)%2147483647;return (seed%10000)/10000;};
  const col=(a)=>{const r=60+R()*40|0,g=R()*6|0,b=4+R()*8|0;return `rgba(${r},${g},${b},${a})`;};
  const blob=(cx,cy,r,pts,amp,fill)=>{x.beginPath();for(let i=0;i<=pts;i++){const a=i/pts*6.283,k=r*(1-amp/2+amp*R());const px=cx+Math.cos(a)*k,py=cy+Math.sin(a)*k;i?x.lineTo(px,py):x.moveTo(px,py);}x.closePath();x.fillStyle=fill;x.fill();};
  const drop=(cx,cy,a,len,w)=>{x.save();x.translate(cx,cy);x.rotate(a);x.beginPath();x.ellipse(0,0,len,w,0,0,6.283);x.fillStyle=col(.95);x.fill();x.restore();};
  const tail=(x0,y0,x1,y1,w)=>{x.strokeStyle=col(.85);x.lineWidth=w;x.lineCap='round';x.beginPath();x.moveTo(x0,y0);x.quadraticCurveTo((x0+x1)/2+(R()-.5)*14,(y0+y1)/2+(R()-.5)*14,x1,y1);x.stroke();};
  const c=S/2;
  if(kind==='splat'||kind==='pool'||kind==='drip'){const r0=kind==='pool'?S*.3:S*.2;
    for(let i=0;i<(kind==='pool'?7:4);i++)blob(c+(R()-.5)*r0*.7,c+(R()-.5)*r0*.7,r0*(.6+R()*.5),36,.35,col(.96));
    const nd=kind==='pool'?10:26;for(let i=0;i<nd;i++){const a=R()*6.283,d=r0*(1.05+R()*1.25),px=c+Math.cos(a)*d,py=c+Math.sin(a)*d,w=Math.max(1.2,(1.9-d/r0)*5*R()+1);
      if(R()<.6)tail(c+Math.cos(a)*r0*.8,c+Math.sin(a)*r0*.8,px,py,w*.7);drop(px,py,a,w*1.8,w);}
    if(kind==='drip')for(let i=0;i<6;i++){const px=c+(R()-.5)*r0*1.6,len=S*.15+R()*S*.3;tail(px,c,px+(R()-.5)*6,c+len,2+R()*4);drop(px,c+len,Math.PI/2,5,4);}}
  else if(kind==='smear'){// a dragged smear with streaks, like a body was pulled through it
    for(let i=0;i<14;i++){const t=i/13,px=S*.12+t*S*.76,w=S*(.2-t*.12)*(.8+R()*.4);blob(px,c+(R()-.5)*10,w,24,.3,col(.75+.2*(1-t)));}
    for(let i=0;i<10;i++){const y=c+(R()-.5)*S*.3,x0=S*(.1+R()*.2),x1=S*(.6+R()*.35);tail(x0,y,x1,y+(R()-.5)*16,1.5+R()*4);if(R()<.5)drop(x1,y,0,4,3);}
    for(let i=0;i<14;i++){const a=R()*6.283,px=S*(.15+R()*.75),py=c+(R()-.5)*S*.6;drop(px,py,a,2+R()*4,1.5+R()*2.5);}}
  else{// a single landed drop, with a crown of tiny specks
    blob(c,c,S*.22,24,.25,col(.97));for(let i=0;i<9;i++){const a=R()*6.283,d=S*(.26+R()*.18);drop(c+Math.cos(a)*d,c+Math.sin(a)*d,a,4+R()*6,2+R()*3);}}
  // darker, thicker middle — fresh blood pools darker
  const gr=x.createRadialGradient(c,c,0,c,c,S*.45);gr.addColorStop(0,'rgba(20,0,2,.55)');gr.addColorStop(1,'rgba(20,0,2,0)');x.globalCompositeOperation='source-atop';x.fillStyle=gr;x.fillRect(0,0,S,S);x.globalCompositeOperation='source-over';
  const T=new THREE.CanvasTexture(cv);T.anisotropy=4;SPLAT_TEX[key]=T;return T;}
const SPLAT_MATS={};
function splatMat(kind,v,wall){const key=kind+v+(wall?'w':'');if(SPLAT_MATS[key])return SPLAT_MATS[key];
  const m=new THREE.MeshStandardMaterial({map:splatTex(kind,v),transparent:true,roughness:.16,metalness:.08,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:wall?THREE.DoubleSide:THREE.FrontSide});
  SPLAT_MATS[key]=m;return m;}
const SPLAT_GEO=new THREE.PlaneGeometry(2,2);
// realistic replacements for gore.js' ground decals and wall splats (same signatures, plus an optional kind and direction)
bloodDecal=function(x,z,y,r,grow,kind,dir){if(typeof GORE==='undefined')return;kind=kind||(r>1.2?'pool':Math.random()<.25?'smear':'splat');
  const m=new THREE.Mesh(SPLAT_GEO,splatMat(kind,(Math.random()*4)|0));m.rotation.x=-Math.PI/2;
  m.rotation.z=dir?Math.atan2(-dir.z,dir.x):Math.random()*6.28;m.position.set(x,(y==null?floorAt(x,z,4):y)+.03+Math.random()*.004,z);m.scale.setScalar(grow?.05:r);m.renderOrder=1;scene.add(m);
  GORE.decals.push({m,r,t:0,grow,shared:true});if(GORE.decals.length>BFX.decMax){const o=GORE.decals.shift();scene.remove(o.m);}};
wallSplat=function(p,n){if(typeof GORE==='undefined')return;const m=new THREE.Mesh(SPLAT_GEO,splatMat('drip',(Math.random()*4)|0,true));m.position.copy(p).addScaledVector(n,.04);m.lookAt(p.clone().add(n));
  m.rotateZ(Math.PI);m.scale.setScalar(.7+Math.random()*.6);scene.add(m);GORE.decals.push({m,r:1,t:1,grow:false,shared:true});};
bloodBurst=function(p,n,sp){bloodDrops(p,Math.round(n*.75),(sp||7)*1.05,null,null,3);burst(SMK,p,Math.max(1,Math.round(n/10)),{colors:[0x4a0006,0x6a000c],speed:(sp||7)*.35,up:.6,life:.7,size:.25,size1:.55,grav:1.5,drag:2});};
// the shared plane must never be disposed when gore clears its decals
const _bfxDisp=SPLAT_GEO.dispose.bind(SPLAT_GEO);SPLAT_GEO.dispose=function(){};
// every red "blood" particle burst becomes droplets
function isBloodCol(h){const r=h>>16&255,g=h>>8&255,b=h&255;return r>=0x48&&r<=0xd0&&g<0x30&&b<0x48;}
const _bfxBurst=burst;burst=function(pool,pos,n,o){if(pool===SMK&&o&&o.colors&&o.colors.length&&isBloodCol(o.colors[0])&&!o._bfx&&(o.grav||0)>4){
    bloodDrops(pos,Math.max(1,Math.round(n*.8)),(o.speed||4)+(o.up||0)*.3,o.dir||null,o.dir?.4:null,o.up||1);if(n>6)_bfxBurst(pool,pos,Math.round(n/8),Object.assign({},o,{_bfx:1,size:(o.size||.1)*2.4,size1:(o.size||.1)*3,grav:1.5,colors:[0x4a0006,0x5a0008]}));return;}
  return _bfxBurst.apply(this,arguments);};

/* ---------- liquid blood stream (Marrow's BLOOD ARROW, Chimera's BLOOD TORRENT) ---------- */
const LB_MAT=new THREE.MeshPhysicalMaterial({color:0x5c0006,roughness:.1,metalness:0,clearcoat:1,clearcoatRoughness:.05,emissive:0x1c0001,side:THREE.DoubleSide});
const LB_MAT2=new THREE.MeshPhysicalMaterial({color:0x78000c,roughness:.15,metalness:0,clearcoat:1,transparent:true,opacity:.5,emissive:0x1a0002,side:THREE.DoubleSide,depthWrite:false});
function liquidBeam(){const g=new THREE.Group();const RS=22,LS=70;
  const mk=(mat,rr)=>{const geo=new THREE.CylinderGeometry(1,1,1,RS,LS,true);geo.rotateX(Math.PI/2);geo.translate(0,0,.5);const m=new THREE.Mesh(geo,mat);m.frustumCulled=false;g.add(m);
    return {m,geo,base:Float32Array.from(geo.attributes.position.array),rr};};
  const core=mk(LB_MAT,1),sheet=mk(LB_MAT2,1.25),sheet2=mk(LB_MAT2,.8);
  const spikes=[];for(let i=0;i<16;i++){const s=new THREE.Mesh(new THREE.ConeGeometry(.09,1,5),LB_MAT);s.geometry.translate(0,.5,0);g.add(s);spikes.push({s,a:rand(0,6.28),ph:rand(0,9)});}
  scene.add(g);g.visible=false;
  const L={g,core,sheet,sheet2,spikes,
    update(org,dir,len,rad,t){g.visible=true;g.position.copy(org);g.quaternion.setFromUnitVectors(new V3(0,0,1),dir.clone().normalize());
      [[core,1,6,.3],[sheet,1.15,9,.45],[sheet2,.75,13,.6]].forEach(([P,rr,fl,amp],li)=>{const a=P.geo.attributes.position,B=P.base;
        for(let i=0;i<a.count;i++){const bx=B[i*3],by=B[i*3+1],bz=B[i*3+2],ang=Math.atan2(by,bx);
          // thickness bulges travel down the stream; the surface churns; the outer sheets tear into streaks
          const zz=bz*len,flow=zz-t*fl*6;let r=rad*rr*(.78+.28*Math.sin(flow*.45+li)+.16*Math.sin(flow*1.7+ang*3+li*2)+amp*.25*Math.sin(ang*(5+li*2)+flow*.9));
          if(li>0)r*=.75+.5*Math.max(0,Math.sin(ang*7+flow*.6+li));const taper=Math.min(1,zz/1.2)*(1-Math.max(0,(zz-len+2)/2)*.4);r*=.35+.65*taper;
          a.setXYZ(i,Math.cos(ang)*r+Math.sin(flow*.3+li)*.12*rad,Math.sin(ang)*r-Math.pow(zz/Math.max(len,1),2)*.6*rad,zz);}
        a.needsUpdate=true;P.geo.computeVertexNormals();});
      // the explosive splash where it leaves the body
      spikes.forEach((S,i)=>{const l=rad*(.8+1.1*Math.abs(Math.sin(t*13+S.ph)));S.s.scale.set(rad*.7,l,rad*.7);const a=S.a+t*2;S.s.position.set(0,0,.2);
        S.s.quaternion.setFromUnitVectors(new V3(0,1,0),new V3(Math.cos(a)*.9,Math.sin(a)*.9,.55+.4*Math.sin(t*7+S.ph)).normalize());});
      // drops shed off the stream, and splatter rains onto the ground beneath it
      const d=dir.clone().normalize();for(let q=0;q<3;q++){const u=Math.random()*len,p=org.clone().addScaledVector(d,u).add(TMP2.set(rand(-1,1)*rad,rand(-1,1)*rad,rand(-1,1)*rad));bloodDrops(p,2,7,d,.5,0);}
      bloodDrops(org.clone().addScaledVector(d,.3),4,9,d,.9,1);
      if(Math.random()<.5){const u=rand(1,len),p=org.clone().addScaledVector(d,u);bloodDecal(p.x+rand(-1,1)*rad,p.z+rand(-1,1)*rad,null,rand(.4,1)*Math.max(1,rad),false,Math.random()<.6?'smear':'splat',d);}},
    hide(){g.visible=false;},dispose(){scene.remove(g);}};
  return L;}
// Marrow's BLOOD ARROW: hide the glowing tubes and draw a liquid stream in their place
const _bfxUp=Fighter.prototype.update;Fighter.prototype.update=function(dt){const r=_bfxUp.apply(this,arguments);const B=this.rig&&this.rig.beam;
  if(B&&this.hero&&this.hero.ult==='bloodarrow'){const on=B.group.visible&&this.state==='ult'&&!this.ultAlt&&!this.dead;
    if(on){if(!this._lb)this._lb=liquidBeam();B.tubes.forEach(m=>m.visible=false);B.rings.forEach(m=>m.visible=false);B.muzzle.visible=false;
      const dir=this.beamDir||this.fwd(),org=B.group.position.clone(),rad=B.group.scale.x*.5,len=this.beamLen||48;this._lb.update(org,dir,len,rad,game.time);
      if(Math.random()<.5)bloodDrops(org.clone().addScaledVector(dir,len),8,9,dir.clone().negate(),.9,3);}
    else if(this._lb)this._lb.hide();}
  return r;};
onEv('matchEnd',()=>{for(const f of FS)if(f._lb){f._lb.dispose();f._lb=null;}});
;

/* ======================== GORETEX ======================== */
/* GORE TEXTURES — painted surfaces for everything fleshy and bony, so it reads as meat and bone instead of flat colour:
   • meat: muscle fibres running through it, marbled fat, darker clots, a wet sheen (gore chunks, torn-limb stumps,
     the Chimera's meat lumps and amalgamation mass, flesh weapons)
   • bone: porous ivory with growth streaks, stains and hairline cracks (bone spikes, ribs, plates, blades)
   • gut: glossy pink with a web of veins (gut ropes, flesh whips)
   • dead skin: blotchy, bruised, veined (the Rotten Chimera's corpse body)
   Each has a matching bump (normal) map. Torn limbs now show a raw stump with a bone end, on the limb and on the body. */
const GTX={};
function gtxCanvas(S){return cv(S,S);}
function gtxNoise(g,S,n,col,rmin,rmax,a){for(let i=0;i<n;i++){g.fillStyle=col(a);g.beginPath();g.arc(Math.random()*S,Math.random()*S,rmin+Math.random()*(rmax-rmin),0,7);g.fill();}}
function goreTex(kind){if(GTX[kind])return GTX[kind];const S=256,[c,g]=gtxCanvas(S),[hc,hg]=gtxCanvas(S);hg.fillStyle='#808080';hg.fillRect(0,0,S,S);
  const wave=(y0,amp,ph,fr)=>x=>y0+Math.sin(x/S*6.283*fr+ph)*amp;
  if(kind==='meat'){g.fillStyle='#7a141a';g.fillRect(0,0,S,S);
    // muscle fibres: long, slightly wavy strands of lighter and darker red
    for(let i=0;i<180;i++){const y0=Math.random()*S,f=wave(y0,rand(2,7),rand(0,6),rand(.5,1.5)),light=Math.random()<.5;g.strokeStyle=light?`rgba(${150+Math.random()*50|0},${20+Math.random()*25|0},${30+Math.random()*20|0},.55)`:`rgba(40,0,6,.5)`;
      g.lineWidth=rand(.6,2.2);g.beginPath();for(let x=-4;x<=S+4;x+=8)x<0?g.moveTo(x,f(x)):g.lineTo(x,f(x));g.stroke();
      hg.strokeStyle=light?'rgba(190,190,190,.5)':'rgba(70,70,70,.5)';hg.lineWidth=g.lineWidth;hg.beginPath();for(let x=-4;x<=S+4;x+=8)x<0?hg.moveTo(x,f(x)):hg.lineTo(x,f(x));hg.stroke();}
    // marbled fat
    for(let i=0;i<14;i++){const y0=Math.random()*S,f=wave(y0,rand(3,9),rand(0,6),rand(.6,1.4));g.strokeStyle=`rgba(232,${200+Math.random()*30|0},${180+Math.random()*30|0},${rand(.35,.7)})`;g.lineWidth=rand(1.5,5);
      g.beginPath();const x0=Math.random()*S,L=rand(40,160);for(let x=x0;x<=x0+L;x+=6)x===x0?g.moveTo(x,f(x)):g.lineTo(x,f(x));g.stroke();hg.strokeStyle='rgba(200,200,200,.6)';hg.lineWidth=g.lineWidth;hg.beginPath();for(let x=x0;x<=x0+L;x+=6)x===x0?hg.moveTo(x,f(x)):hg.lineTo(x,f(x));hg.stroke();}
    gtxNoise(g,S,40,a=>`rgba(${210+Math.random()*30|0},${170+Math.random()*30|0},${150+Math.random()*30|0},${a})`,1.5,5,.45);   // fat specks
    gtxNoise(g,S,60,a=>`rgba(30,0,4,${a})`,1,4,.5);                                                                                // clots
    gtxNoise(g,S,30,a=>`rgba(${200+Math.random()*40|0},40,50,${a})`,2,6,.25);                                                     // fresh blood sheen
  }else if(kind==='bone'){g.fillStyle='#e6dcc4';g.fillRect(0,0,S,S);
    for(let i=0;i<70;i++){const x0=Math.random()*S;g.strokeStyle=`rgba(${190+Math.random()*30|0},${170+Math.random()*30|0},${130+Math.random()*30|0},.35)`;g.lineWidth=rand(1,4);g.beginPath();g.moveTo(x0,0);g.bezierCurveTo(x0+rand(-10,10),S*.3,x0+rand(-10,10),S*.7,x0+rand(-8,8),S);g.stroke();}
    gtxNoise(g,S,500,a=>`rgba(${120+Math.random()*50|0},${100+Math.random()*40|0},${70+Math.random()*30|0},${a})`,.5,1.6,.55);   // pores
    gtxNoise(hg,S,500,a=>`rgba(60,60,60,${a})`,.5,1.6,.7);
    gtxNoise(g,S,10,a=>`rgba(170,140,80,${a})`,8,26,.18);                                                                            // stains
    g.strokeStyle='rgba(70,55,40,.7)';hg.strokeStyle='rgba(40,40,40,.9)';for(let i=0;i<7;i++){let x=Math.random()*S,y=Math.random()*S;g.lineWidth=hg.lineWidth=rand(.6,1.3);g.beginPath();hg.beginPath();g.moveTo(x,y);hg.moveTo(x,y);
      for(let k=0;k<6;k++){x+=rand(-14,14);y+=rand(4,16);g.lineTo(x,y);hg.lineTo(x,y);}g.stroke();hg.stroke();}
  }else if(kind==='gut'){g.fillStyle='#c07074';g.fillRect(0,0,S,S);gtxNoise(g,S,90,a=>`rgba(${200+Math.random()*40|0},${120+Math.random()*40|0},${120+Math.random()*30|0},${a})`,6,20,.25);
    const vein=(x,y,a,w,n)=>{if(n<=0||w<.3)return;const L=rand(10,26),x2=x+Math.cos(a)*L,y2=y+Math.sin(a)*L;g.strokeStyle=`rgba(${90+Math.random()*30|0},10,${40+Math.random()*30|0},.7)`;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a+.7)*L*.5,y+Math.sin(a+.7)*L*.5,x2,y2);g.stroke();
      hg.strokeStyle='rgba(180,180,180,.6)';hg.lineWidth=w;hg.beginPath();hg.moveTo(x,y);hg.lineTo(x2,y2);hg.stroke();vein(x2,y2,a+rand(-.6,.6),w*.82,n-1);if(Math.random()<.45)vein(x2,y2,a+rand(.7,1.3)*(Math.random()<.5?1:-1),w*.6,n-2);};
    for(let i=0;i<12;i++)vein(Math.random()*S,Math.random()*S,rand(0,6.28),2.4,7);
    for(let y=0;y<S;y+=22){hg.strokeStyle='rgba(60,60,60,.5)';hg.lineWidth=5;hg.beginPath();hg.moveTo(0,y);hg.lineTo(S,y+rand(-6,6));hg.stroke();}   // segment folds
  }else{// dead skin
    g.fillStyle='#7a8064';g.fillRect(0,0,S,S);gtxNoise(g,S,70,a=>`rgba(${90+Math.random()*30|0},${70+Math.random()*30|0},${90+Math.random()*30|0},${a})`,10,34,.22);   // bruises
    gtxNoise(g,S,60,a=>`rgba(${120+Math.random()*30|0},${130+Math.random()*30|0},${80+Math.random()*20|0},${a})`,8,28,.2);                                           // rot patches
    gtxNoise(g,S,40,a=>`rgba(60,20,24,${a})`,1,3,.6);gtxNoise(hg,S,300,a=>`rgba(${100+Math.random()*60|0},${100+Math.random()*60|0},${100+Math.random()*60|0},${a})`,1,4,.4);
    const vein=(x,y,a,w,n)=>{if(n<=0||w<.3)return;const L=rand(12,30),x2=x+Math.cos(a)*L,y2=y+Math.sin(a)*L;g.strokeStyle='rgba(60,40,80,.5)';g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();vein(x2,y2,a+rand(-.6,.6),w*.8,n-1);};
    for(let i=0;i<8;i++)vein(Math.random()*S,Math.random()*S,rand(0,6.28),1.8,6);}
  const map=tex(c);map.wrapS=map.wrapT=THREE.RepeatWrapping;const nrm=normalFromHeight(hc,kind==='bone'?1.4:2.2);nrm.wrapS=nrm.wrapT=THREE.RepeatWrapping;
  GTX[kind]={map,nrm};return GTX[kind];}
// apply a gore surface to a material (keeps its colour as a tint)
function goreSurface(m,kind,o){if(!m||m.userData.gtx===kind)return m;const T=goreTex(kind);o=o||{};m.map=T.map;m.normalMap=T.nrm;m.normalScale=new THREE.Vector2(o.n||.8,o.n||.8);
  if(o.tint!==false&&m.color)m.color.setHex(o.tint||0xffffff);if(o.rough!=null)m.roughness=o.rough;m.userData.gtx=kind;m.needsUpdate=true;return m;}
// everything fleshy and bony that already exists
(function(){const S=(m,k,o)=>{try{goreSurface(m,k,o);}catch(e){}};
  if(typeof GORE_CHUNK!=='undefined')S(GORE_CHUNK,'meat',{rough:.3});
  if(typeof CHI_MEAT!=='undefined'){S(CHI_MEAT,'meat',{rough:.3});S(CHI_MEAT2,'meat',{tint:0xffd8d0,rough:.4});S(CHI_BONE,'bone',{rough:.55,n:.6});S(GUT_MAT,'gut',{rough:.22});}
  if(typeof LUMP_A!=='undefined'){S(LUMP_A,'meat',{rough:.25});S(LUMP_B,'meat',{tint:0xffe0c8,rough:.4});}
  if(typeof BLOB_MATS!=='undefined'){S(BLOB_MATS.flesh,'meat',{tint:false,rough:.3,n:1});const bm=BLOB_MATS.flesh;bm.map=bm.map.clone();bm.map.needsUpdate=true;bm.map.repeat.set(3,3);bm.normalMap=bm.normalMap.clone();bm.normalMap.needsUpdate=true;bm.normalMap.repeat.set(3,3);S(BLOB_MATS.tooth,'bone',{rough:.4,n:.4});S(BLOB_MATS.tongue,'gut',{tint:0xffb0b0,rough:.2});S(BLOB_MATS.lip,'gut',{tint:0xd08080,rough:.25});}
  if(typeof STAIN_MAT!=='undefined')S(STAIN_MAT,'meat',{tint:0x8a2020,rough:.2});})();
// flesh weapons built per fighter (Marrow's whips and blades; costume bone plates) — patch materials as rigs are built
const _gtxBR=buildRig;buildRig=function(h){const R=_gtxBR.apply(this,arguments);try{
    if(R.whip&&R.whip.segs)R.whip.segs.forEach(s=>{if(s.material&&!s.material.userData.gtx)goreSurface(s.material,'gut',{tint:0xd06070,rough:.2});});
    if(R.blades)R.blades.forEach(b=>{if(b.material&&!b.material.userData.gtx)goreSurface(b.material,'bone',{tint:0xffe8e0,rough:.45,n:.6});});
    if(R.whip&&R.whip.tip&&R.whip.tip.material)goreSurface(R.whip.tip.material,'bone',{rough:.5});
    R.root.traverse(o=>{if(!o.isMesh||!o.material||Array.isArray(o.material))return;const m=o.material;if(m.userData.gtx)return;
      if(m.color&&m.color.getHex()===0xf0e6d6&&m.isMeshStandardMaterial)goreSurface(m,'bone',{rough:.5});});
    if(h&&h.id==='chimera')R.root.traverse(o=>{if(!o.isMesh||!o.material||!o.material.isMeshStandardMaterial||o.material.userData.gtx||o.material===CHI_BONE)return;const m=o.material,c=m.color;
      if(c&&Math.abs(c.r-c.g)<.12&&c.g>c.b&&!m.map&&!m.transparent&&o.geometry&&(o.geometry.type==='LatheGeometry'||o.geometry.type==='SphereGeometry')){const tint=c.clone();goreSurface(m,'skin',{tint:false,n:.6});m.color.copy(tint).multiplyScalar(1.6);}});
  }catch(e){console.warn('goretex',e);}return R;};
// costume bone pieces (Marrow's shoulder plates, rib straps)
if(typeof COS_KIND!=='undefined'){const _cm=cosCtx;cosCtx=function(R,h){const G=_cm.apply(this,arguments);const mat=G.mat;G.mat=(kind,col,o)=>{const m=mat(kind,col,o);if(kind==='bone'&&!m.userData.gtx)goreSurface(m,'bone',{tint:false,rough:.55,n:.6});return m;};return G;};}

/* ---------- raw stumps where limbs are torn off ---------- */
const STUMP_MEAT=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.25,clearcoat:.8,clearcoatRoughness:.2}),STUMP_BONE=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.5});
setTimeout(()=>{try{goreSurface(STUMP_MEAT,'meat',{rough:.25});goreSurface(STUMP_BONE,'bone',{rough:.5});}catch(e){}},0);
const STUMP_G=new THREE.SphereGeometry(.075,14,10),STUMP_BG=new THREE.CylinderGeometry(.022,.026,.07,10);
function stumpOn(par,pos,big){const g=new THREE.Group();g.position.copy(pos);const m=new THREE.Mesh(STUMP_G,STUMP_MEAT);m.scale.set(1,big?.7:.55,1).multiplyScalar(big?1.25:1);g.add(m);
  const b=new THREE.Mesh(STUMP_BG,STUMP_BONE);b.position.y=.025;g.add(b);par.add(g);return g;}
if(typeof tearLimb==='function'){const _gtxTear=tearLimb;tearLimb=function(f,away,key){const R=f&&f.rig,part=R&&R[key];const was=part&&part.visible;const n0=typeof GORE!=='undefined'?GORE.limbs.length:0;
    const r=_gtxTear.apply(this,arguments);
    if(was&&part&&!part.visible&&typeof GORE!=='undefined'&&GORE.limbs.length>n0){const L=GORE.limbs[GORE.limbs.length-1];
      // the torn-off limb: raw meat and a bone end where it came away
      try{const s=stumpOn(L.m,new V3(0,0,0),key==='head');if(key==='head')s.rotation.x=Math.PI;}catch(e){}
      // and the stump left on the body
      try{if(part.parent){const s=stumpOn(part.parent,part.position.clone(),key==='head');if(key!=='head')s.rotation.x=Math.PI;(f._goreStumps=f._goreStumps||[]).push(s);}}catch(e){}}
    return r;};}
const _gtxReset=Fighter.prototype.reset;Fighter.prototype.reset=function(){if(this._goreStumps){this._goreStumps.forEach(s=>{if(s.parent)s.parent.remove(s);});this._goreStumps=null;}return _gtxReset.apply(this,arguments);};
;

/* ======================== PROJFX ======================== */
/* PROJECTILE FX — every projectile in the game (classic specials, ability-engine shots and volleys, bullets/marbles,
   Dread wisps) gets:
   • a glowing ribbon trail that tapers and fades behind it (in its own colours)
   • a soft pulsing glow halo around it
   • a muzzle flash where it leaves the fighter (ring, sparks, a flash of light)
   • an impact when it ends (spark spray, shock ring, a quick light, a small scorch on the ground when it lands low)
   Purely visual: no gameplay changes. */
const PJFX=[];const PFX_MAX=90;
let PFX_GLOWTEX=null;function pfxGlowTex(){if(PFX_GLOWTEX)return PFX_GLOWTEX;const [c,g]=cv(64,64);const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.25,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);PFX_GLOWTEX=new THREE.CanvasTexture(c);return PFX_GLOWTEX;}
const PFX_SPR={};function pfxSprMat(col){if(PFX_SPR[col])return PFX_SPR[col];const m=new THREE.SpriteMaterial({map:pfxGlowTex(),color:col,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:.6});PFX_SPR[col]=m;return m;}
const PFX_TRAILMAT=new THREE.MeshBasicMaterial({vertexColors:true,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,side:THREE.DoubleSide});
const PFX_N=16;
function pfxAdd(g,c1,c2,size,o){if(!g||g.userData.pfx||!nearCam(g.position,110))return;o=o||{};if(PJFX.length>=PFX_MAX){const old=PJFX.shift();pfxEnd(old,true);}
  g.userData.pfx=1;const col1=new THREE.Color(c1==null?0xffffff:c1),col2=new THREE.Color(c2==null?c1:c2);size=Math.max(.25,Math.min(2.2,size||.6));
  // glow halo
  const spr=new THREE.Sprite(pfxSprMat(c1==null?0xffffff:c1));spr.scale.setScalar(size*1.5);spr.userData.pfx=1;scene.add(spr);
  // ribbon trail (lives in the scene, follows the projectile's path)
  const geo=new THREE.BufferGeometry(),pos=new Float32Array(PFX_N*2*3),colA=new Float32Array(PFX_N*2*3),idx=[];
  for(let i=0;i<PFX_N-1;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}geo.setIndex(idx);geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('color',new THREE.BufferAttribute(colA,3));
  const tr=new THREE.Mesh(geo,PFX_TRAILMAT);tr.frustumCulled=false;scene.add(tr);
  const p0=g.getWorldPosition(new V3());spr.position.copy(p0);const hist=[];for(let i=0;i<PFX_N;i++)hist.push(p0.clone());
  const E={g,spr,tr,geo,hist,col1,col2,size,w:(o.w||.2)*size,t:0,last:p0.clone(),ph:Math.random()*6,ground:!!o.ground};PJFX.push(E);
  // muzzle flash
  if(!o.noFlash){ring(p0,c1,size*.9,.16,false,2.2);burst(ADD,p0,8,{colors:[c1,c2==null?0xffffff:c2,0xffffff],speed:5,life:.2,size:size*.35,size1:0,bright:2.4});if(typeof flashLight==='function'&&Math.random()<.5)flashLight(p0,c1,4);}
  return E;}
function pfxEnd(E,quiet){scene.remove(E.tr);E.geo.dispose();scene.remove(E.spr);
  if(quiet||!inMatch()||!nearCam(E.last,90))return;const p=E.last,c1=E.col1.getHex(),c2=E.col2.getHex();
  burst(ADD,p,14,{colors:[c1,c2,0xffffff],speed:7,life:.3,size:E.size*.35,size1:0,bright:2.4,grav:6});ring(p,c1,E.size*2.4,.22,false,2.2);
  if(p.y<1.2){ring(TMP2.set(p.x,floorAt(p.x,p.z,p.y+1)+.08,p.z).clone(),c1,E.size*3,.3,true,1.6);if(typeof scorch==='function'&&Math.random()<.5)scorch(p.x,p.z,E.size*1.4);}
  if(typeof flashLight==='function'&&Math.random()<.4)flashLight(p,c1,5);}
const _pfxCam=new V3(),_pfxD=new V3(),_pfxS=new V3();
onEv('tick',dt=>{if(!PJFX.length)return;camera.getWorldPosition(_pfxCam);
  for(let i=PJFX.length-1;i>=0;i--){const E=PJFX[i];E.t+=dt;
    if(!E.g.parent||!inMatch()){pfxEnd(E,!inMatch());PJFX.splice(i,1);continue;}
    const p=E.g.getWorldPosition(new V3());if(p.distanceToSquared(E.last)>2500){E.hist.forEach(h=>h.copy(p));}
    E.last.copy(p);E.hist.pop();E.hist.unshift(p.clone());
    E.spr.position.copy(p);E.spr.scale.setScalar(E.size*(1.4+Math.sin(E.t*30+E.ph)*.2));
    // rebuild the ribbon facing the camera
    const pos=E.geo.attributes.position.array,col=E.geo.attributes.color.array;
    for(let k=0;k<PFX_N;k++){const a=E.hist[k],b=E.hist[Math.min(PFX_N-1,k+1)],c=E.hist[Math.max(0,k-1)];_pfxD.subVectors(c,b);if(_pfxD.lengthSq()<1e-6)_pfxD.set(0,0,1);
      _pfxS.subVectors(_pfxCam,a);_pfxS.crossVectors(_pfxD,_pfxS).normalize();const u=k/(PFX_N-1),w=E.w*(1-u)*(1-u*.3);
      pos[k*6]=a.x+_pfxS.x*w;pos[k*6+1]=a.y+_pfxS.y*w;pos[k*6+2]=a.z+_pfxS.z*w;pos[k*6+3]=a.x-_pfxS.x*w;pos[k*6+4]=a.y-_pfxS.y*w;pos[k*6+5]=a.z-_pfxS.z*w;
      const f=(1-u)*(1-u)*.85,cr=E.col1.r*(1-u)+E.col2.r*u,cg2=E.col1.g*(1-u)+E.col2.g*u,cb=E.col1.b*(1-u)+E.col2.b*u;
      col[k*6]=col[k*6+3]=cr*f;col[k*6+1]=col[k*6+4]=cg2*f;col[k*6+2]=col[k*6+5]=cb*f;}
    E.geo.attributes.position.needsUpdate=true;E.geo.attributes.color.needsUpdate=true;}});
onEv('matchEnd',()=>{PJFX.forEach(E=>pfxEnd(E,true));PJFX.length=0;});
// colours for the classic projectile types
const PFX_COL={fireball:[0xff5a1f,0xffb347,1],feather:[0xff4f8b,0xffd0e0,.5],airburst:[0xcfe4ff,0xffffff,1.6],slashwave:[0xff6060,0xffffff,1],sigil:[0x5aff8a,0xd8ffe0,.8],
  bubble:[0xb58cff,0xf2e8ff,.8],meteor:[0xff8a3a,0xffd04a,1.2],blade:[0x1fb8ff,0x9af0ff,1],cyclone:[0xb57bff,0xf0ddff,1],siphon:[0x8a3cff,0xe0c8ff,.7]};
// hook every projectile system
const _pfxSpawn=spawnProj;spawnProj=function(f,type){const n0=projs.length;const r=_pfxSpawn.apply(this,arguments);if(projs.length>n0){const p=projs[projs.length-1];
    if(p&&p.mesh&&!p.ground&&!p.big){const C=PFX_COL[type]||[f&&f.hero?f.hero.accent:0xffffff,f&&f.hero?f.hero.color:0xffffff,.7];pfxAdd(p.mesh,C[0],C[1],C[2]);}}return r;};
if(typeof cabProj==='function'){const _pfxCab=cabProj;cabProj=function(f,A){const n0=CABP.length;const r=_pfxCab.apply(this,arguments);if(CABP.length>n0){const p=CABP[CABP.length-1];
    if(p&&p.g)pfxAdd(p.g,A.c1,A.c2,(A.size||1)*.6,{noFlash:p.pos.y>8});}return r;};}
if(typeof xShot==='function'){const _pfxX=xShot;xShot=function(f,o){const p=_pfxX.apply(this,arguments);if(p&&p.g)pfxAdd(p.g,o.col||(f&&f.hero?f.hero.accent:0xffffff),0xffffff,o.kind==='bullet'?(o.big?.7:.35):.6,{w:o.kind==='bullet'?.12:.2});return p;};}
;
