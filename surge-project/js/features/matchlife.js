/* ======================== TEAMUP ======================== */
/* Team-up combos: when two teammates fire their ultimates within 2 seconds of each other while
   less than 16 m apart, their powers combine into a TEAM-UP strike on the nearest enemy group.
   Works in Duos and in story missions with allies. Bot partners join in when they have a full meter. */
const TU_WIN=2,TU_RANGE=16,TU_RAD=8.5;
// combo names by the pair's main power tags; anything else gets a generic name
const TU_NAMES={'Fire+Ice':'STEAM CATACLYSM','Explosive+Strength':'DETROIT DETONATION','Ice+Explosive':'SHATTER BLAST','Electric+Water':'STORM SURGE',
  'Fire+Wind':'FIRESTORM','Explosive+Fire':'NAPALM NOVA','Water+Wind':'TYPHOON','Gravity+Strength':'METEOR DROP','Shadow+Electric':'BLACK LIGHTNING',
  'Armor+Strength':'IRON WALL CRUSH','Speed+Strength':'FULL COWL CANNON','Speed+Explosive':'HOWITZER DRIVE','Erase Powers+Strength':'ZERO HOUR',
  'Ice+Water':'ABSOLUTE ZERO','Flight+Wind':'SKY RAID','Electric+Explosive':'THUNDER BOMB','Earth+Decay':'RUINATION','Blue Fire+Decay':'ASHEN END',
  'Teleport+Clones':'INFINITE LEGION','Capture+Long Range':'TRICK SHOT','Earth+Blue Fire':'MAGMA BURST'};
const TU_GEN=['UNITED STRIKE','DOUBLE IMPACT','PLUS CHAIN','TWIN SURGE','HERO COMBINATION','ALL-OUT ASSAULT'];
function tuName(a,b){const ta=(a.hero.tags||[])[0]||'',tb=(b.hero.tags||[])[0]||'';const n=TU_NAMES[ta+'+'+tb]||TU_NAMES[tb+'+'+ta];
  if(n)return n;let h=0;for(const ch of a.hero.id+b.hero.id)h=(h*31+ch.charCodeAt(0))|0;return TU_GEN[Math.abs(h)%TU_GEN.length];}
function teamUpFX(a,b,pt,name){const ca=a.chest(new V3()),cb=b.chest(new V3());
  cutLine(ca,pt,a.hero.color,.22,1.1);cutLine(cb,pt,b.hero.color,.22,1.1);cutLine(ca,pt,0xffffff,.07,1.1);cutLine(cb,pt,0xffffff,.07,1.1);
  implode(pt,50,3,[a.hero.color,b.hero.color,0xffffff],.6,2.2);
  setTimeout(()=>{if(!inMatch())return;ring(new V3(pt.x,pt.y+.2,pt.z),a.hero.color,TU_RAD+2,.8,true,2.8);ring(pt,b.hero.color,TU_RAD,.6,false,2.8);
    burst(ADD,pt,120,{colors:[a.hero.color,b.hero.color,a.hero.accent,b.hero.accent,0xffffff],speed:16,up:6,life:.9,size:.5,size1:0,bright:2.8});
    burst(SMK,pt,24,{colors:[0x3a3a3a,0x6a6a6a],speed:6,up:3,life:1.4,size:1,size1:2});flashLight(pt,a.hero.color,20);shake(.6,pt);AU.scale=sndAt(pt);AU.boom(true);AU.scale=1;},650);
  const near=ME&&(a===ME||b===ME||pt.distanceTo(ME.pos)<30);
  if(near){announce('TEAM-UP!','#ffd23f');announceSmall(name);game.slowT=Math.max(game.slowT,.8);}
  feed(`<b style="--c:${a.hero.css}">${esc(a.name)}</b> + <b style="--c:${b.hero.css}">${esc(b.name)}</b>: ${name}!`);}
function teamUp(a,b){a.tuT=b.tuT=game.time;if(a===ME||b===ME)emitEv('teamupMe');
  // aim at the densest enemy spot near the pair
  const mid=a.pos.clone().add(b.pos).multiplyScalar(.5);let best=null,bs=-1;
  for(const e of FS){if(e.dead||ally(e,a))continue;const d=e.pos.distanceTo(mid);if(d>28)continue;let s=0;for(const o of FS)if(!o.dead&&!ally(o,a)&&o.pos.distanceTo(e.pos)<TU_RAD)s++;s-=d*.02;if(s>bs){bs=s;best=e;}}
  const pt=best?best.chest(new V3()):mid.clone().add(new V3(Math.sin(a.face)*8,1.2,Math.cos(a.face)*8));const name=tuName(a,b);
  teamUpFX(a,b,pt,name);netEvent({k:'tu',a:a.id,b:b.id,x:pt.x,y:pt.y,z:pt.z});
  setTimeout(()=>{if(!inMatch()||NET.role==='client')return;for(const e of FS){if(e.dead||ally(e,a))continue;const d=e.pos.distanceTo(pt);if(d>TU_RAD)continue;
    const src=d<TU_RAD*.5?a:b;applyHit(src,e,{dmg:34*(1-d/TU_RAD*.4),kb:15,up:13,launch:true,heavy:true,pt:e.chest(new V3()),noSpark:false});}},680);}
onEv('net:tu',e=>{const a=FS.find(f=>f.id===e.a),b=FS.find(f=>f.id===e.b);if(a&&b)teamUpFX(a,b,new V3(e.x,e.y,e.z),tuName(a,b));});
onEv('ult',f=>{f.ultAt=game.time;if(NET.role==='client')return;
  for(const m of mates(f)){if(m.dead||m.downed||m.pos.distanceTo(f.pos)>TU_RANGE)continue;
    if(m.ultAt&&game.time-m.ultAt<TU_WIN&&!(game.time-(m.tuT||-9)<6)&&!(game.time-(f.tuT||-9)<6)){teamUp(m,f);return;}
    // a bot partner with a full meter answers the call
    if(m.isBot&&m.meter>=100)m.tuCall=game.time+rand(.2,.6);}
  if(f===ME){/* nothing to wait for */}});
onEv('tick',()=>{for(const f of FS){if(f.tuCall&&game.time>=f.tuCall){f.tuCall=0;if(!f.dead&&f.meter>=100&&['idle','run','air','block'].indexOf(f.state)>=0)f.startUlt();}}
  // prompt the player when a partner just ulted nearby
  const el=$('tuP');if(el){let on=false;if(ME&&!ME.dead&&ME.meter>=100)for(const m of mates(ME))if(m.ultAt&&game.time-m.ultAt<TU_WIN&&m.pos.distanceTo(ME.pos)<TU_RANGE&&!(game.time-(m.tuT||-9)<6))on=true;el.classList.toggle('on',on);}});
;

/* ======================== DESTRUCT ======================== */
/* Destructible city: big hits crater the ground, fighters smashed into buildings crack the walls,
   and the streets get more breakable things — benches, bins, sign boards, vending machines and
   fire hydrants that burst into a geyser. (Cars, crates, cones and barriers already broke.) */
const CRATER_MAX=36,CRACK_MAX=30;
// decal textures, drawn once
function crackTex(kind){const S=256,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');const C=S/2;
  if(kind==='crater'){const gr=g.createRadialGradient(C,C,0,C,C,C);gr.addColorStop(0,'rgba(10,8,6,.92)');gr.addColorStop(.45,'rgba(30,26,22,.75)');gr.addColorStop(.7,'rgba(50,44,38,.35)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,S,S);}
  g.strokeStyle=kind==='crater'?'rgba(8,6,4,.95)':'rgba(20,18,16,.9)';g.lineCap='round';
  let seed=kind==='crater'?7:13;const R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  for(let i=0;i<14;i++){let a=i/14*6.283+R()*.4,r=kind==='crater'?S*.16:S*.04,x=C+Math.cos(a)*r,y=C+Math.sin(a)*r;g.lineWidth=kind==='crater'?4:5;g.beginPath();g.moveTo(x,y);
    const L=S*(.3+R()*.2);for(let s=0;s<6;s++){a+=(R()-.5)*.7;const st=L/6;x+=Math.cos(a)*st;y+=Math.sin(a)*st;g.lineTo(x,y);g.lineWidth=Math.max(1,g.lineWidth-.6);}g.stroke();
    if(R()<.5){g.lineWidth=1.5;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a+1)*S*.06,y+Math.sin(a+1)*S*.06);g.stroke();}}
  if(kind==='wall'){g.fillStyle='rgba(15,12,10,.85)';g.beginPath();g.arc(C,C,S*.07,0,6.283);g.fill();}
  const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t;}
const DSTR={craters:[],cracks:[],geysers:[]};
const craterMat=new THREE.MeshStandardMaterial({map:crackTex('crater'),transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-2});
const crackMat=new THREE.MeshStandardMaterial({map:crackTex('wall'),transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-2});
const decalGeo=new THREE.PlaneGeometry(1,1);
function crater(x,z,size,y){if(DSTR.craters.length>=CRATER_MAX){const o=DSTR.craters.shift();scene.remove(o.m);}
  const m=new THREE.Mesh(decalGeo,craterMat.clone());m.rotation.x=-Math.PI/2;m.rotation.z=Math.random()*6.28;const gy=y!=null?y:floorAt(x,z,2);
  m.position.set(x,gy+.03,z);m.scale.setScalar(size*2);m.renderOrder=1;scene.add(m);DSTR.craters.push({m,t:0});
  const p=new V3(x,gy+.2,z);debris(p,Math.round(4+size*3),0,5+size*2,.18+size*.05);dust(p,Math.round(6+size*3),.6+size*.25);}
function wallCrack(p,n,size){if(DSTR.cracks.length>=CRACK_MAX){const o=DSTR.cracks.shift();scene.remove(o.m);}
  const m=new THREE.Mesh(decalGeo,crackMat.clone());m.position.copy(p).addScaledVector(n,.04);m.lookAt(p.clone().add(n));m.rotateZ(Math.random()*6.28);m.scale.setScalar(size*2);m.renderOrder=1;scene.add(m);DSTR.cracks.push({m,t:0});
  debris(p.clone().addScaledVector(n,.4),8,0,6,.22);burst(SMK,p.clone().addScaledVector(n,.3),10,{colors:[0x8a8076,0x6a625a],speed:2.5,life:.9,size:.6,size1:1.4,drag:2});
  const sc=AU.scale;AU.scale=sndAt(p);AU.rock();AU.crash();AU.scale=sc;shake(.3,p);}
onEv('frame',dt=>{for(const L of [DSTR.craters,DSTR.cracks])for(let i=L.length-1;i>=0;i--){const o=L[i];o.t+=dt;if(o.t>45){o.m.material.opacity=Math.max(0,1-(o.t-45)/5);if(o.t>50){scene.remove(o.m);o.m.material.dispose();L.splice(i,1);}}}
  for(let i=DSTR.geysers.length-1;i>=0;i--){const G=DSTR.geysers[i];G.t-=dt;if(G.t<=0||!inMatch()){DSTR.geysers.splice(i,1);continue;}
    if(nearCam(G.p,70))burst(ADD,G.p,3,{colors:[0xbfe8ff,0xffffff,0x7ac8ff],speed:1.2,up:14,life:.9,size:.35,size1:.1,grav:16,bright:1.2,rad:.15});
    // the spray knocks fighters upward
    for(const f of FS)if(!f.dead&&Math.hypot(f.pos.x-G.p.x,f.pos.z-G.p.z)<1.1&&f.pos.y<4){f.vel.y=Math.max(f.vel.y,9);f.onGround=false;}}});
// big hits make craters; ultimates leave a scar where they land
onEv('hit',(att,def,dmg,o)=>{if(!o||def.dead===undefined)return;if((o.heavy&&o.launch&&dmg>=7)||dmg>=16){const s=Math.min(2.6,.9+dmg*.06);
  setTimeout(()=>{if(inMatch())crater(def.pos.x+rand(-.3,.3),def.pos.z+rand(-.3,.3),s);},120);}});
onEv('ult',f=>{setTimeout(()=>{if(inMatch()&&!f.dead)crater(f.pos.x,f.pos.z,2.4,f.onGround?f.pos.y:null);},500);});
// fighters launched into buildings crack the wall
onEv('tick',()=>{for(const f of FS){const sp=Math.hypot(f.vel.x,f.vel.z);
  if(f.wallT&&f.wallT!==f._wt){f._wt=f.wallT;if((f.state==='fly'||f.state==='hit')&&(f._sp||0)>9&&f.wallN){const n=f.wallN,p=new V3(f.pos.x,f.pos.y+1.1*f.hero.scale,f.pos.z).addScaledVector(n,-.55);wallCrack(p,n,1+Math.min(1.2,(f._sp-9)*.08));}}
  f._sp=sp;}});
onEv('matchStart',()=>{for(const L of [DSTR.craters,DSTR.cracks]){L.forEach(o=>{scene.remove(o.m);o.m.material.dispose();});L.length=0;}DSTR.geysers.length=0;});
/* ---- more breakable street furniture (seeded, so every online player gets the same set) ---- */
const benchMat=new THREE.MeshStandardMaterial({color:0x7a5a3a,roughness:.8}),metalMat=new THREE.MeshStandardMaterial({color:0x3a3e46,metalness:.7,roughness:.4});
const binMat=new THREE.MeshStandardMaterial({color:0x2a6a4a,roughness:.6}),signMat=new THREE.MeshStandardMaterial({color:0xf2efe6,roughness:.7});
const hydMat=new THREE.MeshStandardMaterial({color:0xd8282a,roughness:.45,metalness:.3});
const vendCols=[0xd8282a,0x2a6ad8,0xf2f2f2];const vendMats=vendCols.map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.4,metalness:.2}));
const vendFace=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xfff2d8,emissiveIntensity:1.2,roughness:.3});
const signFaceT=(()=>{const c=document.createElement('canvas');c.width=128;c.height=160;const g=c.getContext('2d');g.fillStyle='#f6f2e8';g.fillRect(0,0,128,160);g.fillStyle='#c4202a';g.fillRect(0,0,128,36);
  g.fillStyle='#fff';g.font='bold 26px sans-serif';g.textAlign='center';g.fillText('本日',64,28);g.fillStyle='#222';g.font='bold 30px sans-serif';g.fillText('ラーメン',64,84);g.font='bold 22px sans-serif';g.fillText('¥780',64,128);return new THREE.CanvasTexture(c);})();
const signFaceM=new THREE.MeshStandardMaterial({map:signFaceT,roughness:.7});
function addProp2(kind,x,z,rot){if(insideBld(x,z,1.2)||Math.abs(x)>BOUND-4||Math.abs(z)>BOUND-4)return;const g=new THREE.Group();let r=.6;const B=(w,h,d,m,px,py,pz)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(px||0,py,pz||0);g.add(o);return o;};
  if(kind==='bench'){B(2,.12,.6,benchMat,0,.5);B(2,.5,.1,benchMat,0,.85,-.27);B(.1,.5,.5,metalMat,-.85,.25);B(.1,.5,.5,metalMat,.85,.25);r=1;}
  else if(kind==='bin'){const c=new THREE.Mesh(new THREE.CylinderGeometry(.32,.28,.9,12),binMat);c.position.y=.45;g.add(c);r=.4;}
  else if(kind==='sign'){const a=B(.8,1.1,.06,signFaceM,0,.6,.18);a.rotation.x=-.25;const b=B(.8,1.1,.06,signFaceM,0,.6,-.18);b.rotation.x=.25;r=.5;}
  else if(kind==='vend'){B(1.1,1.9,.8,vendMats[Math.floor(srnd()*3)],0,.95);B(.9,1,.05,vendFace,0,1.25,.41);r=.8;}
  else if(kind==='hydrant'){const c=new THREE.Mesh(new THREE.CylinderGeometry(.18,.22,.7,10),hydMat);c.position.y=.35;g.add(c);B(.5,.12,.12,hydMat,0,.45);const t=new THREE.Mesh(new THREE.SphereGeometry(.2,10,8),hydMat);t.position.y=.72;g.add(t);r=.3;}
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});g.position.set(x,floorAt(x,z,1),z);g.rotation.y=rot||0;world.add(g);props.push({g,kind,x,z,r,broken:false,i:props.length});}
INNER.forEach(a=>BLOCKS.forEach(t=>{for(const sd of [-1,1]){const k=srnd();const off=a+sd*7.6;const kind=k<.25?'bench':k<.45?'bin':k<.6?'vend':k<.75?'sign':k<.88?'hydrant':null;
  if(!kind)continue;const along=t+sr(-15,15);if(srnd()<.5)addProp2(kind,along,off,sd>0?Math.PI:0);else addProp2(kind,off,along,sd>0?-Math.PI/2:Math.PI/2);}}));
const _breakProp0=breakProp;
breakProp=function(p,fromNet){const was=p.broken;_breakProp0(p,fromNet);if(was||!p.broken)return;const c=new V3(p.x,.9,p.z);
  if(p.kind==='vend'){burst(ADD,c,24,{colors:[0xffffff,0xbfe8ff,0xffd23f],speed:6,life:.4,size:.15,size1:0,bright:2.4});const sc=AU.scale;AU.scale=sndAt(c);AU.glass();AU.zap(1);AU.scale=sc;}
  else if(p.kind==='hydrant'){DSTR.geysers.push({p:new V3(p.x,.4,p.z),t:9});const sc=AU.scale;AU.scale=sndAt(c);AU.water();AU.scale=sc;}
  else if(p.kind==='sign'||p.kind==='bench'){debris(c,6,2,7,.25);}};
;

/* ======================== CIVILIANS ======================== */
/* Civilians to rescue (used by Rescue missions and the Hero License Exam).
   Walk up to a civilian and hold R (gamepad: X/Square, touch: RESCUE) to carry them to safety.
   Also: the objective panel (setObj) and the compass arrow that points at the next target (setArrow). */
const CIVS=[];
const CIV_SHIRTS=[0xd84a4a,0x4a8ad8,0xe8c84a,0x5ac88a,0xc86ad8,0xf2f2f2,0xff9a4a],CIV_SKIN=[0xf2d0b0,0xd8a880,0xa8785a,0x6a4a3a];
const civMats={};function civMat(c){return civMats[c]||(civMats[c]=new THREE.MeshStandardMaterial({color:c,roughness:.7}));}
const helpTex=(()=>{const c=document.createElement('canvas');c.width=128;c.height=64;const g=c.getContext('2d');g.fillStyle='#fff';g.strokeStyle='#111';g.lineWidth=5;
  g.beginPath();g.roundRect?g.roundRect(4,4,120,44,12):g.rect(4,4,120,44);g.fill();g.stroke();g.beginPath();g.moveTo(54,48);g.lineTo(64,62);g.lineTo(74,48);g.fill();
  g.fillStyle='#e8262c';g.font='900 30px Impact,sans-serif';g.textAlign='center';g.fillText('HELP!',64,38);return new THREE.CanvasTexture(c);})();
function makeCiv(x,z,y,peril){const g=new THREE.Group(),sh=civMat(CIV_SHIRTS[Math.floor(Math.random()*CIV_SHIRTS.length)]),sk=civMat(CIV_SKIN[Math.floor(Math.random()*CIV_SKIN.length)]),pa=civMat(0x2a2e3a);
  const B=(w,h,d,m,px,py,pz)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(px,py,pz);o.castShadow=true;g.add(o);return o;};
  B(.18,.8,.2,pa,-.12,.4,0);B(.18,.8,.2,pa,.12,.4,0);B(.5,.65,.28,sh,0,1.12,0);const hd=new THREE.Mesh(new THREE.SphereGeometry(.17,12,10),sk);hd.position.y=1.62;g.add(hd);
  const arm=(s)=>{const p=new THREE.Group();p.position.set(s*.32,1.4,0);const a=new THREE.Mesh(new THREE.BoxGeometry(.13,.6,.14),sh);a.position.y=-.28;p.add(a);g.add(p);return p;};
  const aL=arm(-1),aR=arm(1);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,40,8,1,true),new THREE.MeshBasicMaterial({color:0x5aff8a,transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false}));beam.position.y=20;g.add(beam);
  const help=new THREE.Sprite(new THREE.SpriteMaterial({map:helpTex,depthTest:false}));help.scale.set(1.4,.7,1);help.position.y=2.4;g.add(help);
  g.position.set(x,y!=null?y:floorAt(x,z,2),z);g.rotation.y=Math.random()*6.28;scene.add(g);
  const C={g,aL,aR,beam,help,x,z,y:g.position.y,peril:peril||0,max:peril||0,saved:false,lost:false,prog:0,t:Math.random()*6};CIVS.push(C);return C;}
function clearCivs(){CIVS.forEach(c=>{scene.remove(c.g);});CIVS.length=0;$('civProg').classList.remove('on');setObj('');setArrow(null);}
function civLeft(){return CIVS.filter(c=>!c.saved&&!c.lost);}
// returns {saved:[...], lost:[...]} for this frame
function civTick(dt){const ev={saved:[],lost:[]};let near=null;
  for(const c of CIVS){if(c.saved||c.lost){if(c.liftT!=null){c.liftT+=dt;c.g.position.y=c.y+c.liftT*c.liftT*14;c.g.rotation.y+=dt*6;if(c.liftT>1.2){scene.remove(c.g);c.liftT=null;}}continue;}
    c.t+=dt;c.aL.rotation.z=-2.4+Math.sin(c.t*9)*.5;c.aR.rotation.z=2.4-Math.sin(c.t*9+1)*.5;c.help.position.y=2.4+Math.sin(c.t*3)*.08;
    if(c.max){c.peril-=dt;const k=clamp(c.peril/c.max,0,1);c.beam.material.color.setRGB(1-k*.65,.35+k*.65,.35+k*.2);c.beam.material.opacity=.25+(k<.3?.25*Math.abs(Math.sin(c.t*8)):0);
      if(Math.random()<dt*6&&nearCam(c.g.position,60))burst(SMK,TMP2.set(c.x+rand(-1.5,1.5),c.y+rand(.5,3),c.z+rand(-1.5,1.5)),1,{colors:[0x3a3a3a,0x5a5a5a],speed:1,up:2,life:1.5,size:.6,size1:1.6});
      if(k<.5&&Math.random()<dt*8&&nearCam(c.g.position,60))burst(ADD,TMP2.set(c.x+rand(-1.8,1.8),c.y+rand(0,.6),c.z+rand(-1.8,1.8)),1,{colors:[0xff5a1f,0xffb347],speed:.8,up:4,life:.5,size:.5,size1:0,bright:2});
      if(c.peril<=0){c.lost=true;c.g.visible=false;ev.lost.push(c);burst(SMK,new V3(c.x,c.y+1,c.z),20,{colors:[0x2a2a2a,0x4a4a4a],speed:2,up:3,life:1.6,size:.8,size1:2});continue;}}
    if(ME&&!ME.dead){const d=Math.hypot(ME.pos.x-c.x,ME.pos.z-c.z),dy=Math.abs(ME.pos.y-c.y);if(d<2.4&&dy<2.2&&(!near||d<near.d))near={c,d};}}
  // hold R next to someone to rescue them
  const pe=$('civProg');
  if(near&&ME.intent.revive&&['idle','run','block'].indexOf(ME.state)>=0){const c=near.c;c.prog+=dt;pe.classList.add('on');pe.style.setProperty('--p',Math.min(1,c.prog/1.1)*360+'deg');
    if(c.prog>=1.1){c.saved=true;c.liftT=0;ev.saved.push(c);emitEv('civSaved',c);pe.classList.remove('on');c.help.visible=false;c.beam.material.color.set(0xffffff);c.beam.material.opacity=.8;
      ring(new V3(c.x,c.y+.2,c.z),0x5aff8a,3,.5,true,2.4);burst(ADD,new V3(c.x,c.y+1,c.z),30,{colors:[0x5aff8a,0xffffff],speed:4,up:5,life:.7,size:.3,size1:0,bright:2.2});AU.scale=1;AU.bell();}}
  else{pe.classList.remove('on');if(near)near.c.prog=Math.max(0,near.c.prog-dt*2);}
  $('civHint').classList.toggle('on',!!near&&!(ME.intent.revive));
  return ev;}
function nearestCiv(){if(!ME)return null;let b=null,bd=1e9;for(const c of civLeft()){const d=Math.hypot(c.x-ME.pos.x,c.z-ME.pos.z)-(c.max?(c.max-c.peril)*.05:0);if(d<bd){bd=d;b=c;}}return b;}
function setObj(html){const e=$('objP');e.innerHTML=html||'';e.classList.toggle('on',!!html);}
function setArrow(p){const e=$('objArrow');if(!p||!ME){e.classList.remove('on');return;}e.classList.add('on');const a=Math.atan2(p.x-ME.pos.x,p.z-ME.pos.z)-camYaw;
  e.style.transform=`translateX(-50%) rotate(${-a}rad)`;e.querySelector('b').textContent=Math.round(Math.hypot(p.x-ME.pos.x,p.z-ME.pos.z))+'m';e.querySelector('b').style.transform=`rotate(${a}rad)`;}
onEv('matchEnd',clearCivs);
// spots to put people: inside ground floors, on low rooftops, out on the street
function civSpots(cx,cz,rad){const out=[];
  INTERIOR.forEach(([x,z])=>{if(Math.hypot(x-cx,z-cz)<rad)out.push({x,z,y:floorAt(x,z,1),where:'inside'});});
  BLDG.forEach(b=>{const x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2;if(b.h<22&&Math.hypot(x-cx,z-cz)<rad){const y=floorAt(x,z,999);if(y>4)out.push({x,z,y,where:'roof'});}});
  return out;}
;

/* ======================== MISSIONS ======================== */
/* Missions screen: RESCUE (save civilians during a villain attack) and the HERO LICENSE EXAM
   (obstacle course → rescue trial → combat trial, graded S/A/B/C).
   Both run on the story-mission engine (storyStart) with their own setup/tick/done hooks. */
const MIS={diff:1,best:{}};try{MIS.best=JSON.parse(store.get('surge.mis')||'{}')||{};}catch(e){}
function misSave(){store.set('surge.mis',JSON.stringify(MIS.best));}
const VILLAIN_IDS=['quake','entropy','sovereign','pyre','warp','marble','legion','recoil'];
function showMissions(){showScreen('missions');const h=heroAt(mySel);$('misHero').innerHTML=`PLAYING AS <b style="color:${h.css}">${esc(h.name)}</b> · change fighter in PLAY VS BOTS`;
  const dc=$('misDiff');dc.innerHTML=['EASY','NORMAL','HARD'].map((t,i)=>`<button class="chip ${i===MIS.diff?'on':''}" data-d="${i}">${t}</button>`).join('');
  [...dc.children].forEach(b=>b.onclick=()=>{AU.ui();MIS.diff=+b.dataset.d;showMissions();});
  const R=MIS.best.rescue,E=MIS.best.exam;$('misRescueBest').textContent=R?`BEST: ${R.saved}/${R.total} SAVED · ${R.score} PTS`:'NOT PLAYED YET';$('misExamBest').textContent=E?`BEST RANK: ${E.rank} · ${E.time}s`:'NOT TAKEN YET';}
function misResult(title,col,lines,again){showScreen('missions');$('misBody').style.display='none';const r=$('misRes');r.style.display='';
  r.innerHTML=`<div class="stt" style="color:${col}">${title}</div>${lines.map(l=>`<div class="stl">${l}</div>`).join('')}<div class="rowb" style="margin-top:16px"><button class="btn cy" id="misAgain">PLAY AGAIN</button><button class="btn" id="misBack2">MISSIONS</button></div>`;
  $('misAgain').onclick=()=>{AU.ui();again();};$('misBack2').onclick=()=>{AU.ui();$('misRes').style.display='none';$('misBody').style.display='';showMissions();};}
function misStart(S){$('misRes').style.display='none';$('misBody').style.display='';STG.camp=STG.camp||'hero';showScreen(null);storyStart(S);}

/* ================= RESCUE ================= */
function rescueMission(){const diff=MIS.diff,nV=[2,3,5][diff],nC=[8,10,12][diff],T=[260,240,210][diff];
  const vil=[];const pool=VILLAIN_IDS.slice().sort(()=>Math.random()-.5);for(let i=0;i<nV;i++)vil.push({h:pool[i%pool.length],take:[1.2,1,.85][diff]});
  const st={saved:0,lost:0,total:nC,t:T};
  const S={playerIdx:mySel,enemies:vil,diff,custom:true,music:'exam',goal:'Rescue the civilians! Hold R next to them',winText:'RESCUE COMPLETE',loseText:'RESCUE FAILED',
    setup(a,b){let spots=civSpots(a,b,70).sort(()=>Math.random()-.5);const pick=[];
      for(const s of spots){if(pick.length>=nC)break;if(pick.some(p=>Math.hypot(p.x-s.x,p.z-s.z)<9))continue;pick.push(s);}
      while(pick.length<nC){const p=randomOpenPoint(a,b,50);pick.push({x:p.x,z:p.z,y:0});}
      pick.forEach((p,i)=>makeCiv(p.x,p.z,p.y,(70+Math.random()*90)*[1.3,1,.85][diff]));
      // villains spread out around the disaster zone
      FS.forEach(f=>{if(f.team===1){const p=randomOpenPoint(a,b,45);f.reset(p.x,p.z,rand(0,6.28));}});},
    tick(dt){st.t-=dt;const ev=civTick(dt);
      ev.saved.forEach(()=>{st.saved++;announceSmall(`CIVILIAN SAVED! ${st.saved}/${st.total}`);addPoints(10,'RESCUE');});
      ev.lost.forEach(()=>{st.lost++;announceSmall('A CIVILIAN WAS LOST');AU.scale=1;AU.tone('sine',300,120,.6,.12);});
      const n=nearestCiv();setArrow(n);const m=Math.max(0,Math.floor(st.t/60)),s=Math.max(0,Math.floor(st.t%60));
      setObj(`<b>RESCUE</b> · ${st.saved} SAVED · ${st.lost} LOST · ${civLeft().length} WAITING<br><span>${m}:${String(s).padStart(2,'0')} LEFT · HOLD R NEXT TO SOMEONE TO SAVE THEM</span>`);
      if(!civLeft().length||st.t<=0)return st.saved>=Math.ceil(st.total*.6);},
    hud(){return civLeft().length+' TO SAVE';},
    end(){setArrow(null);setObj('');},
    done(win){const kills=0+(ME?0:0);const score=st.saved*100+(FS.length?0:0)+Math.max(0,Math.round(st.t))*2;const b=MIS.best.rescue;
      if(!b||st.saved>b.saved||(st.saved===b.saved&&score>b.score)){MIS.best.rescue={saved:st.saved,total:st.total,score};misSave();}
      if(win)addPoints(Math.round(score/10),'MISSION');progAddXP(mySel,win?160:60,'RESCUE');
      misResult(win?'RESCUE COMPLETE':'RESCUE FAILED',win?'#5aff8a':'#ff4a3f',[`${st.saved} OF ${st.total} CIVILIANS SAVED · ${st.lost} LOST`,`SCORE ${score}`+(win?` · +${Math.round(score/10)} POINTS`:' · SAVE 60% TO PASS')],()=>misStart(rescueMission()));}};
  return S;}

/* ================= HERO LICENSE EXAM ================= */
const EXAM_RANKS=[['S',170,30,250],['A',230,55,150],['B',320,80,90],['C',1e9,1e9,50]];
function ringMesh(col){const g=new THREE.Group();const t=new THREE.Mesh(new THREE.TorusGeometry(1.6,.14,10,40),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));g.add(t);
  const b=new THREE.Mesh(new THREE.CylinderGeometry(.1,.1,60,6,1,true),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.25,blending:THREE.AdditiveBlending,depthWrite:false}));b.position.y=30;g.add(b);scene.add(g);return g;}
function examMission(){const diff=MIS.diff;const st={ph:0,t:0,hp0:100,hpLost:0,cp:[],ci:0,ring:null,boss:null,civN:4,saved:0,phT:[0,0,0]};
  const S={playerIdx:mySel,enemies:[{h:'bastion',name:'PROCTOR GANTRY',take:[.9,.7,.55][diff],boss:true}],diff,custom:true,music:'exam',goal:'Hero License Exam: Trial 1 · Obstacle course',winText:'EXAM COMPLETE',loseText:'EXAM FAILED',
    setup(a,b){st.boss=FS.find(f=>f.team===1);st.boss.hold=true;st.boss.rig.root.visible=false;const p0=randomOpenPoint(a,b+40,30);st.boss.reset(p0.x,p0.z,0);STG.boss=null;
      // checkpoints: down the street, up onto a rooftop, across, and back down
      const roofs=BLDG.filter(B=>B.h<16&&B.h>5).map(B=>({x:(B.x0+B.x1)/2,z:(B.z0+B.z1)/2,y:floorAt((B.x0+B.x1)/2,(B.z0+B.z1)/2,999)})).filter(r=>Math.hypot(r.x-a,r.z-b)<60).sort((p,q)=>Math.hypot(p.x-a,p.z-b)-Math.hypot(q.x-a,q.z-b));
      const st0=ME.pos.clone();const pts=[[st0.x,st0.z+18,1.6]];if(roofs[0])pts.push([roofs[0].x,roofs[0].z,roofs[0].y+1.6]);if(roofs[1])pts.push([roofs[1].x,roofs[1].z,roofs[1].y+1.6]);
      const q=randomOpenPoint(a,b,40);pts.push([q.x,q.z,1.6]);const q2=randomOpenPoint(q.x,q.z,25);pts.push([q2.x,q2.z,5]);pts.push([st0.x,st0.z,1.6]);st.cp=pts;st.ci=0;nextRing();},
    tick(dt){st.t+=dt;if(ME){st.hpLost+=Math.max(0,st.hp0-ME.hp);st.hp0=ME.hp;}
      if(st.ph===0){const c=st.cp[st.ci];if(st.ring){st.ring.rotation.y+=dt*2;st.ring.children[0].scale.setScalar(1+Math.sin(st.t*5)*.06);}
        setArrow({x:c[0],z:c[1]});setObj(`<b>TRIAL 1 · OBSTACLE COURSE</b> · CHECKPOINT ${st.ci+1}/${st.cp.length}<br><span>${fmtT(st.t)} · climb walls, wall-jump, dash</span>`);
        if(ME&&Math.hypot(ME.pos.x-c[0],ME.pos.z-c[1])<2.6&&Math.abs(ME.pos.y+1-c[2])<2.8){burst(ADD,new V3(c[0],c[2],c[1]),30,{colors:[0x5af0ff,0xffffff],speed:5,life:.5,size:.25,size1:0,bright:2.2});AU.scale=1;AU.pick();st.ci++;
          if(st.ci>=st.cp.length){scene.remove(st.ring);st.ring=null;st.phT[0]=st.t;st.ph=1;announce('TRIAL 2','#5af0ff');announceSmall('RESCUE TRIAL · SAVE 4 CIVILIANS');
            const sp=civSpots(ME.pos.x,ME.pos.z,45).sort(()=>Math.random()-.5).filter((s,i,A)=>A.findIndex(o=>Math.hypot(o.x-s.x,o.z-s.z)<8)===i).slice(0,st.civN);
            while(sp.length<st.civN){const p=randomOpenPoint(ME.pos.x,ME.pos.z,35);sp.push({x:p.x,z:p.z,y:0});}sp.forEach(s=>makeCiv(s.x,s.z,s.y,0));}
          else nextRing();}}
      else if(st.ph===1){const ev=civTick(dt);st.saved+=ev.saved.length;setArrow(nearestCiv());
        setObj(`<b>TRIAL 2 · RESCUE</b> · ${st.saved}/${st.civN} SAVED<br><span>${fmtT(st.t)} · hold R next to a civilian</span>`);
        if(st.saved>=st.civN){st.phT[1]=st.t;st.ph=2;clearCivs();announce('TRIAL 3','#ffd23f');announceSmall('COMBAT TRIAL · DEFEAT THE PROCTOR');
          const B=st.boss,p=randomOpenPoint(ME.pos.x,ME.pos.z,14);B.reset(p.x,p.z,Math.atan2(ME.pos.x-p.x,ME.pos.z-p.z));B.hold=false;B.rig.root.visible=true;B.invuln=1.5;portal(B.chest(new V3()),2,true,1.2);STG.boss=B;}}
      else{setArrow(st.boss&&!st.boss.dead?st.boss.pos:null);setObj(`<b>TRIAL 3 · COMBAT</b> · DEFEAT THE PROCTOR<br><span>${fmtT(st.t)}</span>`);if(st.boss.dead){st.phT[2]=st.t;return true;}}
      // a held proctor can't be hurt
      if(st.boss&&st.boss.hold){st.boss.hp=100;st.boss.invuln=1;}},
    hud(){return ['TRIAL 1/3','TRIAL 2/3','TRIAL 3/3'][st.ph];},
    end(){if(st.ring)scene.remove(st.ring);st.ring=null;setArrow(null);setObj('');},
    done(win){const T=Math.round(st.t),L=Math.round(st.hpLost);let R=EXAM_RANKS[3];if(win)R=EXAM_RANKS.find(r=>T<=r[1]&&L<=r[2]);
      const order='SABC';if(win){const b=MIS.best.exam;if(!b||order.indexOf(R[0])<order.indexOf(b.rank)||(R[0]===b.rank&&T<b.time)){MIS.best.exam={rank:R[0],time:T};misSave();}addPoints(R[3],'LICENSE');}
      progAddXP(mySel,win?{S:260,A:200,B:150,C:110}[R[0]]:50,'EXAM');
      misResult(win?`PROVISIONAL HERO LICENSE · RANK ${R[0]}`:'EXAM FAILED',win?'#ffd23f':'#ff4a3f',
        win?[`TOTAL TIME ${fmtT(T)} · DAMAGE TAKEN ${L}`,`COURSE ${fmtT(st.phT[0])} · RESCUE ${fmtT(st.phT[1]-st.phT[0])} · COMBAT ${fmtT(st.phT[2]-st.phT[1])}`,`+${R[3]} POINTS · RANK S NEEDS UNDER ${fmtT(EXAM_RANKS[0][1])} AND ${EXAM_RANKS[0][2]} DAMAGE`]:['You were knocked out. Retake the exam!'],()=>misStart(examMission()));}};
  function nextRing(){if(st.ring)scene.remove(st.ring);const c=st.cp[st.ci];st.ring=ringMesh(st.ci===st.cp.length-1?0xffd23f:0x5af0ff);st.ring.position.set(c[0],c[2],c[1]);}
  return S;}
function fmtT(t){t=Math.max(0,Math.round(t));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0');}
$('bMissions').onclick=()=>{AU.init();AU.ui();showMissions();};
$('misBack').onclick=()=>{AU.ui();showScreen('gmodes');};
$('misRescue').onclick=()=>{AU.init();AU.ui();misStart(rescueMission());};
$('misExam').onclick=()=>{AU.init();AU.ui();misStart(examMission());};
window.__mis={rescueMission,examMission,misStart,CIVS,MIS};
;

/* ======================== PROGRESS ======================== */
/* Progression: every fighter earns XP and levels up (max level 20).
   XP: +25 per knockout, +100 per win, +20 for finishing a match, +120 per story mission cleared,
   plus Rescue and Exam rewards. Levels and story milestones unlock costumes in the shop (SKINS_U entries below).
   To add an unlockable costume: add it to SKINS_U with price LOCKED and give it a rule in UNLOCKS. */
const MAXLV=20,LOCKED=1e9;
let PROG={};try{PROG=JSON.parse(store.get('surge.prog')||'{}')||{};}catch(e){PROG={};}
function progSave(){store.set('surge.prog',JSON.stringify(PROG));}
function heroKey(i){const h=heroAt(i);return i>=CUST0?'c:'+h.name:h.id;}
function lvNeed(L){return 80+L*40;}
function lvOf(xp){let L=1;while(L<MAXLV&&xp>=lvNeed(L)){xp-=lvNeed(L);L++;}return {L,xp,need:L<MAXLV?lvNeed(L):0};}
function progLevel(k){return lvOf(PROG[k]||0).L;}
function progBadge(i){const k=heroKey(i),v=lvOf(PROG[k]||0);return `<div class="lvb" title="${v.L<MAXLV?v.xp+'/'+v.need+' XP':'MAX LEVEL'}">LV ${v.L}</div>`;}
// unlockable costumes (format like the other universal skins: name, suit, main, trim, glow, material, price)
Object.assign(SKINS_U,{
  academy:['Aegis Uniform',0x141c34,0x2a3a5e,0xd8d8e0,0xffd23f,null,LOCKED],
  licensed:['Pro License',0x0a1430,0x2a4aa8,0xffffff,0x8ad8ff,'gloss',LOCKED],
  veteran:['Veteran',0x2a2418,0x6a5a3a,0xb8a070,0xffe8b0,null,LOCKED],
  elite:['Elite',0x0a0a14,0x22223a,0xffd23f,0xfff2b0,'gloss',LOCKED],
  severance:['Severance',0x0a0408,0x2a0a1a,0x8a2aff,0xc84aff,'gloss',LOCKED],
  legend:['Legend',0x1a1a2a,0xf0f0ff,0xffd23f,0xffffff,'pearl',LOCKED]});
function campDone(key,i){try{const v=JSON.parse(store.get(key)||'null');return !!(v&&v.done&&v.done.indexOf(i)>=0);}catch(e){return false;}}
const UNLOCKS={
  academy:{why:'Finish the tutorial',ok:()=>store.get('surge.tutDone')==='1'||campDone('surge.train',0)},
  licensed:{why:'Get rank A or S in the Hero License Exam',ok:()=>{const E=(typeof MIS!=='undefined'&&MIS.best.exam)||null;return !!E&&(E.rank==='S'||E.rank==='A');}},
  veteran:{why:'Reach level 5 with this fighter',ok:h=>progLevel(h)>=5},
  elite:{why:'Reach level 10 with this fighter',ok:h=>progLevel(h)>=10},
  severance:{why:'Win 25 matches',ok:()=>{try{return (ACHS.c.wins||0)>=25;}catch(e){return false;}}},
  legend:{why:'Reach level 20 with this fighter',ok:h=>progLevel(h)>=20}};
const _owns0=owns;
owns=function(key){const m=/^skin:([^:]+):(.+)$/.exec(key);if(m&&UNLOCKS[m[2]])return UNLOCKS[m[2]].ok(m[1]);return _owns0(key);};
// shop: locked costumes show how to unlock them instead of a price
const _renderShop0=renderShop;
renderShop=function(){_renderShop0();if(SH.tab!=='skins')return;const H=HEROES[SH.hero],items=skinList(H.id),g=$('shGrid');
  items.forEach(([id],i)=>{const U=UNLOCKS[id],d=g.children[i];if(!U||!d)return;if(!U.ok(H.id)){d.classList.add('lockd');d.querySelector('.shp').textContent='🔒 LOCKED';}});
  const U=UNLOCKS[SH.sel];if(U&&!U.ok(H.id)){const b=$('shBuy');b.textContent='🔒 '+U.why.toUpperCase();b.disabled=true;}};
function progAddXP(i,n,why){if(i==null||game.practice||!n)return;const k=heroKey(i),before=lvOf(PROG[k]||0).L;PROG[k]=(PROG[k]||0)+n;progSave();const v=lvOf(PROG[k]);
  if(v.L>before){const h=heroAt(i);setTimeout(()=>{announceSmall(`${h.name} REACHED LEVEL ${v.L}!`);AU.levelUp();
    ['veteran','elite','legend'].forEach(sid=>{const lv={veteran:5,elite:10,legend:20}[sid];if(before<lv&&v.L>=lv)setTimeout(()=>announceSmall(`UNLOCKED: ${SKINS_U[sid][0].toUpperCase()} COSTUME`),1600);});},400);}
  xpPop(n,why);}
function xpPop(n,why){const me=$('me');if(!me)return;const e=document.createElement('div');e.className='ptpop xp';e.textContent='+'+n+' XP '+(why||'');me.appendChild(e);setTimeout(()=>e.remove(),1700);}
function myHeroIdx(){if(game.story&&game.story.S){const S=game.story.S;return S.playerIdx!=null?S.playerIdx:heroIdx(S.player);}return mySel;}
onEv('kill',(def,att)=>{if(att&&att===ME&&!ally(att,def))progAddXP(myHeroIdx(),25,'KO');});
onEv('win',w=>{if(w&&ME&&ally(w,ME)&&!game.story)progAddXP(mySel,100,'WIN');});
onEv('matchEnd',()=>{if(ME&&!game.practice&&!game.story&&game.matchT>30)progAddXP(mySel,20,'');});
onEv('missionEnd',(win,S)=>{if(win&&S&&!S.done)progAddXP(S.playerIdx!=null?S.playerIdx:heroIdx(S.player),120,'MISSION');});
// show the selected fighter's level on the fighter preview
onEv('frame',()=>{const e=$('pvLv');if(!e||!$('setup').classList.contains('on'))return;const v=lvOf(PROG[heroKey(mySel)]||0);const s=`LV ${v.L}`+(v.L<MAXLV?` · ${v.xp}/${v.need} XP`:' · MAX');if(e.textContent!==s)e.textContent=s;e.style.setProperty('--p',(v.L<MAXLV?v.xp/v.need*100:100)+'%');});
;
