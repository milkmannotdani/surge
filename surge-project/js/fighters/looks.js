/* ======================== LOOKS ======================== */
/* COSTUME UPGRADE: an extra layer of original costume detail on every fighter, themed to their power.
   Each entry in LOOKS picks: em (chest emblem shape), belt, br (bracers), bt (boot style), sh (shoulders), col (collar)
   and an optional sig(X,h) function for one signature accessory. Colors come from the fighter (so shop skins recolor it).
   Emblem shapes: star bolt flame wave drop wing bomb eye orbit shield feather spiral blade crack bone gear crown clock
   portal rune fang snow cross diamond mirror target heart hex.  To restyle a fighter, edit their LOOKS line. */
const LOOKS={
  cinder:{em:'flame',belt:1,br:'plate',bt:'armor',sh:'plate',sig:X=>vents(X,0xff6a1a)},
  riptide:{em:'wave',belt:1,br:'band',bt:'cuff',sh:'none',sig:X=>pendant(X,0x3ad8ff)},
  gale:{em:'wing',belt:1,br:'band',bt:'wing',sh:'none',sig:X=>backRing(X,0xd8e4ff,6)},
  nitro:{em:'bomb',belt:1,br:'spike',bt:'armor',sh:'plate'},
  titan:{em:'star',belt:2,br:'band',bt:'armor',sh:'none',sig:X=>buckleStar(X)},
  volta:{em:'bolt',belt:1,br:'coil',bt:'cuff',sh:'none',sig:X=>antenna(X,0xffe03a)},
  umbra:{em:'eye',belt:1,br:'glove',bt:'cuff',sh:'spike',col:'hood'},
  drift:{em:'orbit',belt:1,br:'band',bt:'cuff',sh:'none',sig:X=>halo(X,0xb07bff)},
  bastion:{em:'shield',belt:2,br:'plate',bt:'armor',sh:'plate'},
  quill:{em:'feather',belt:1,br:'band',bt:'wing',sh:'none',sig:X=>earFeathers(X)},
  void:{em:'spiral',belt:1,br:'glove',bt:'cuff',sh:'none',col:'high'},
  ronin:{em:'blade',belt:'sash',br:'plate',bt:'cuff',sh:'plate',sig:X=>sheath(X)},
  quake:{em:'crack',belt:2,br:'rock',bt:'armor',sh:'rock'},
  marrow:{em:'bone',belt:1,br:'bone',bt:'cuff',sh:'bone'},
  entropy:{em:'crack',belt:1,br:'glove',bt:'cuff',sh:'none',col:'hood'},
  sovereign:{em:'crown',belt:2,br:'plate',bt:'armor',sh:'plate',col:'high',sig:X=>chain(X)},
  strobe:{em:'clock',belt:1,br:'band',bt:'cuff',sh:'none',sig:X=>watch(X)},
  pyre:{em:'flame',belt:1,br:'glove',bt:'cuff',sh:'none',col:'high',sig:X=>vents(X,0x3a8aff)},
  warp:{em:'portal',belt:1,br:'band',bt:'cuff',sh:'none',sig:X=>backRing(X,0x8a5aff,0)},
  hex:{em:'rune',belt:'tags',br:'band',bt:'cuff',sh:'none',col:'hood'},
  scathe:{em:'fang',belt:1,br:'claw',bt:'armor',sh:'spike'},
  solstice:{em:'snow',belt:1,br:'plate',bt:'armor',sh:'half',sig:X=>pendant(X,0x9ae8ff)},
  piston:{em:'gear',belt:2,br:'band',bt:'armor',sh:'plate',sig:X=>exhaust(X)},
  snare:{em:'cross',belt:1,br:'band',bt:'cuff',sh:'none'},
  marble:{em:'diamond',belt:1,br:'glove',bt:'cuff',sh:'none',col:'high'},
  legion:{em:'mirror',belt:1,br:'band',bt:'cuff',sh:'none'},
  recoil:{em:'target',belt:'ammo',br:'band',bt:'armor',sh:'plate',sig:X=>headset(X)},
  crimson:{em:'drop',belt:1,br:'band',bt:'cuff',sh:'none'},
  sawback:{em:'blade',belt:2,br:'spike',bt:'armor',sh:'spike'},
  zanshin:{em:'blade',belt:1,br:'band',bt:'cuff',sh:'none'},
  heir:{em:'bolt',belt:1,br:'band',bt:'armor',sh:'none'},torrent:{em:'target',belt:1,br:'band',bt:'armor',sh:'plate'},oldguard:{em:'fist',belt:1,br:'band',bt:'cuff',sh:'none'},hopstar:{em:'wing',belt:1,br:'band',bt:'cuff',sh:'none'},headliner:{em:'sun',belt:2,br:'armor',bt:'armor',sh:'plate'},
  skitter:{em:'wing',belt:1,br:'band',bt:'cuff',sh:'none'},
  decree:{em:'rune',belt:2,br:'band',bt:'armor',sh:'plate'},
  verdict:{em:'blade',belt:1,br:'band',bt:'cuff',sh:'none'},
  resect:{em:'hex',belt:1,br:'glove',bt:'cuff',sh:'none'},
  cushion:{em:'heart',emY:-.02,emZ:.47,belt:2,br:'pad',bt:'armor',sh:'pad'},
  corrosa:{em:'drop',belt:1,br:'band',bt:'cuff',sh:'none',sig:X=>pendant(X,0xb8ff3a)}};
/* ---- emblem textures (drawn once per shape+color) ---- */
const EMB_C={};
function emblemTex(shape,col){const key=shape+col;if(EMB_C[key])return EMB_C[key];const [c,g]=cv(128,128);g.translate(64,64);const css='#'+new THREE.Color(col).getHexString();
  g.fillStyle='rgba(0,0,0,0)';g.strokeStyle=css;g.fillStyle=css;g.lineWidth=9;g.lineCap=g.lineJoin='round';g.shadowColor=css;g.shadowBlur=10;
  const P=(pts,fill)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();fill?g.fill():g.stroke();};
  const circ=(r,fill)=>{g.beginPath();g.arc(0,0,r,0,6.283);fill?g.fill():g.stroke();};
  switch(shape){
    case 'star':{const pts=[];for(let i=0;i<10;i++){const r=i%2?22:50,a=i/10*6.283-1.571;pts.push([Math.cos(a)*r,Math.sin(a)*r]);}P(pts,1);break;}
    case 'bolt':P([[10,-52],[-28,6],[-2,6],[-12,52],[28,-8],[2,-8]],1);break;
    case 'flame':g.beginPath();g.moveTo(0,52);g.bezierCurveTo(-46,40,-40,-6,-8,-50);g.bezierCurveTo(-6,-20,14,-24,12,-40);g.bezierCurveTo(46,-6,44,40,0,52);g.fill();break;
    case 'wave':for(let k=0;k<3;k++){g.beginPath();for(let x=-48;x<=48;x+=4){const y=-24+k*24+Math.sin(x/12)*9;x===-48?g.moveTo(x,y):g.lineTo(x,y);}g.stroke();}break;
    case 'drop':g.beginPath();g.moveTo(0,-52);g.bezierCurveTo(30,-10,38,10,38,22);g.arc(0,22,38,0,Math.PI);g.bezierCurveTo(-38,10,-30,-10,0,-52);g.fill();break;
    case 'wing':[-1,1].forEach(s=>{for(let k=0;k<3;k++)P([[s*4,10-k*14],[s*(54-k*8),-26-k*8],[s*(46-k*8),-10-k*8]],1);});break;
    case 'bomb':circ(30,1);g.fillRect(-8,-50,16,20);g.lineWidth=5;g.beginPath();g.moveTo(0,-50);g.quadraticCurveTo(18,-62,26,-50);g.stroke();break;
    case 'eye':g.beginPath();g.moveTo(-52,0);g.quadraticCurveTo(0,-44,52,0);g.quadraticCurveTo(0,44,-52,0);g.stroke();circ(16,1);break;
    case 'orbit':circ(14,1);g.save();g.scale(1,.4);circ(48,0);g.restore();g.save();g.rotate(1.1);g.scale(1,.4);circ(48,0);g.restore();break;
    case 'shield':P([[-40,-44],[40,-44],[40,4],[0,52],[-40,4]],0);P([[-22,-26],[22,-26],[22,0],[0,30],[-22,0]],1);break;
    case 'feather':g.beginPath();g.moveTo(-30,48);g.quadraticCurveTo(-40,-30,30,-50);g.quadraticCurveTo(20,20,-30,48);g.fill();break;
    case 'spiral':g.beginPath();for(let a=0;a<14;a+=.2){const r=3+a*3.4;g.lineTo(Math.cos(a)*r,Math.sin(a)*r);}g.stroke();break;
    case 'blade':g.rotate(.78);P([[-6,-54],[6,-54],[6,24],[-6,24]],1);g.fillRect(-20,24,40,8);g.fillRect(-5,32,10,18);break;
    case 'crack':g.beginPath();g.moveTo(-10,-54);g.lineTo(8,-20);g.lineTo(-12,4);g.lineTo(12,26);g.lineTo(-2,54);g.stroke();g.beginPath();g.moveTo(8,-20);g.lineTo(34,-30);g.moveTo(-12,4);g.lineTo(-36,12);g.stroke();break;
    case 'bone':g.fillRect(-36,-8,72,16);[[-36,0],[36,0]].forEach(([x])=>{g.beginPath();g.arc(x,-10,12,0,6.283);g.arc(x,10,12,0,6.283);g.fill();});break;
    case 'gear':for(let k=0;k<8;k++){g.save();g.rotate(k/8*6.283);g.fillRect(-8,-50,16,16);g.restore();}circ(36,1);g.globalCompositeOperation='destination-out';circ(14,1);g.globalCompositeOperation='source-over';break;
    case 'crown':P([[-46,30],[-46,-30],[-22,0],[0,-44],[22,0],[46,-30],[46,30]],1);break;
    case 'clock':circ(46,0);g.beginPath();g.moveTo(0,0);g.lineTo(0,-32);g.moveTo(0,0);g.lineTo(22,10);g.stroke();break;
    case 'portal':g.save();g.scale(.7,1);circ(46,0);circ(28,0);g.restore();circ(8,1);break;
    case 'rune':P([[0,-52],[40,0],[0,52],[-40,0]],0);g.beginPath();g.moveTo(0,-52);g.lineTo(0,52);g.moveTo(-20,-10);g.lineTo(20,10);g.stroke();break;
    case 'fang':P([[-40,-40],[-18,-40],[-28,40]],1);P([[18,-40],[40,-40],[28,40]],1);break;
    case 'snow':for(let k=0;k<6;k++){g.save();g.rotate(k/6*6.283);g.beginPath();g.moveTo(0,0);g.lineTo(0,-50);g.moveTo(0,-30);g.lineTo(-12,-42);g.moveTo(0,-30);g.lineTo(12,-42);g.stroke();g.restore();}break;
    case 'cross':g.lineWidth=14;g.beginPath();g.moveTo(-40,-40);g.lineTo(40,40);g.moveTo(40,-40);g.lineTo(-40,40);g.stroke();break;
    case 'diamond':P([[0,-54],[38,0],[0,54],[-38,0]],1);break;
    case 'mirror':g.beginPath();g.arc(0,0,44,Math.PI*.5,Math.PI*1.5);g.fill();g.beginPath();g.arc(0,0,44,-Math.PI*.5,Math.PI*.5);g.stroke();break;
    case 'target':circ(44,0);circ(22,0);g.beginPath();g.moveTo(0,-56);g.lineTo(0,56);g.moveTo(-56,0);g.lineTo(56,0);g.stroke();break;
    case 'heart':g.beginPath();g.moveTo(0,46);g.bezierCurveTo(-60,4,-36,-48,0,-18);g.bezierCurveTo(36,-48,60,4,0,46);g.fill();break;
    case 'hex':{const pts=[];for(let i=0;i<6;i++){const a=i/6*6.283;pts.push([Math.cos(a)*46,Math.sin(a)*46]);}P(pts,0);circ(12,1);break;}
    default:circ(40,1);}
  const t=tex(c);EMB_C[key]=t;return t;}
/* ---- signature accessories ---- */
function vents(X,col){const m=new THREE.MeshStandardMaterial({color:0x2a2a30,metalness:.8,roughness:.3}),hot=new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:2.4});
  [-1,1].forEach(s=>{for(let k=0;k<3;k++){const v=X.M(new THREE.BoxGeometry(.05,.012,.04),hot);v.position.set(s*.1,.5-k*.035,-.22);X.spine.add(v);}const b=X.M(new THREE.BoxGeometry(.08,.14,.03),m);b.position.set(s*.1,.47,-.215);X.spine.add(b);});}
function pendant(X,col){const g=X.M(new THREE.OctahedronGeometry(.035),new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:1.6,roughness:.1}));g.position.set(0,.3,.13);g.scale.y=1.5;X.neck.add(g);}
function backRing(X,col,blades){const r=X.M(new THREE.TorusGeometry(.2,.018,10,40),new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:1.2,metalness:.5}));r.position.set(0,.45,-.28);X.spine.add(r);
  for(let k=0;k<blades;k++){const b=X.M(new THREE.BoxGeometry(.03,.17,.01),new THREE.MeshStandardMaterial({color:col}));b.position.set(Math.cos(k/blades*6.283)*.1,.45+Math.sin(k/blades*6.283)*.1,-.28);b.rotation.z=k/blades*6.283;X.spine.add(b);}}
function buckleStar(X){const s=X.M(new THREE.PlaneGeometry(.12,.12),new THREE.MeshBasicMaterial({map:emblemTex('star',0xffd23f),transparent:true}));s.position.set(0,.02,.205);X.hips.add(s);}
function antenna(X,col){[-1,1].forEach(s=>{const a=X.M(new THREE.CylinderGeometry(.008,.008,.18,6),X.trim);a.position.set(s*.12,.28,-.02);a.rotation.z=-s*.35;X.head.add(a);const t=X.M(new THREE.SphereGeometry(.022,10,8),new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:2}));t.position.set(s*.155,.36,-.02);X.head.add(t);});}
function halo(X,col){const h=X.M(new THREE.TorusGeometry(.16,.012,8,40),new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:2}));h.rotation.x=Math.PI/2;h.position.y=.42;X.head.add(h);}
function earFeathers(X){[-1,1].forEach(s=>{for(let k=0;k<2;k++){const f=X.M(new THREE.ConeGeometry(.025,.2,6),X.glow);f.scale.z=.3;f.position.set(s*.17,.12+k*.05,-.04);f.rotation.set(-.5,0,-s*(1+k*.3));X.head.add(f);}});}
function sheath(X){const sh=X.M(new THREE.CylinderGeometry(.025,.03,.75,10),new THREE.MeshStandardMaterial({color:0x1a0a0a,roughness:.5}));sh.position.set(-.2,-.05,-.08);sh.rotation.set(.3,0,.9);X.hips.add(sh);
  const hilt=X.M(new THREE.CylinderGeometry(.02,.02,.16,8),X.trim);hilt.position.set(.08,.12,-.02);hilt.rotation.set(.3,0,.9);X.hips.add(hilt);}
function chain(X){const gold=new THREE.MeshStandardMaterial({color:0xd8b060,metalness:1,roughness:.25});for(let k=0;k<9;k++){const l=X.M(new THREE.TorusGeometry(.02,.006,6,12),gold);const a=(k-4)*.17;l.position.set(Math.sin(a)*.2,.48-Math.cos(a)*.08+.08,.22);l.rotation.y=k%2?Math.PI/2:0;X.spine.add(l);}}
function watch(X){const w=X.M(new THREE.CylinderGeometry(.045,.045,.02,20),new THREE.MeshStandardMaterial({color:0xd8b060,metalness:1,roughness:.2}));w.rotation.x=Math.PI/2;w.position.set(.14,-.02,.2);X.hips.add(w);
  const f=X.M(new THREE.CircleGeometry(.035,20),new THREE.MeshBasicMaterial({map:emblemTex('clock',0x111111)}));f.position.set(.14,-.02,.212);X.hips.add(f);}
function exhaust(X){const p=new THREE.MeshStandardMaterial({color:0xc8ccd8,metalness:1,roughness:.2}),hot=new THREE.MeshStandardMaterial({color:0xffb03a,emissive:0xff5a1a,emissiveIntensity:2});
  [-1,1].forEach(s=>{const e=X.M(new THREE.CylinderGeometry(.03,.035,.26,12),p);e.position.set(s*.08,.52,-.24);e.rotation.x=-.3;X.spine.add(e);const t=X.M(new THREE.CylinderGeometry(.026,.026,.01,12),hot);t.position.set(s*.08,.64,-.28);t.rotation.x=-.3;X.spine.add(t);});}
function headset(X){const m=new THREE.MeshStandardMaterial({color:0x1a1a20,metalness:.6,roughness:.4});const band=X.M(new THREE.TorusGeometry(.18,.012,8,30,Math.PI),m);band.position.y=.12;band.rotation.z=0;band.rotation.y=Math.PI/2;X.head.add(band);
  const ear=X.M(new THREE.CylinderGeometry(.05,.05,.04,16),m);ear.rotation.z=Math.PI/2;ear.position.set(.18,.1,0);X.head.add(ear);
  const lens=X.M(new THREE.CylinderGeometry(.03,.03,.06,14),new THREE.MeshStandardMaterial({color:0xff3a96,emissive:0xff3a96,emissiveIntensity:2}));lens.rotation.x=Math.PI/2;lens.position.set(-.07,.15,.17);X.head.add(lens);}
/* ---- the generic pieces ---- */
function looksBuild(h,X){const L=LOOKS[h.id]||(h.as&&LOOKS[h.as.look]);if(!L)return;const {M,head,neck,spine,hips,lS,rS,lE,rE,lK,rK,trim,glow,dark}=X;
  const acc=h.accent,col=h.color;const accM=new THREE.MeshStandardMaterial({color:acc,emissive:acc,emissiveIntensity:1.4,roughness:.3}),metal=new THREE.MeshStandardMaterial({color:0x3a3e48,metalness:.85,roughness:.3});
  // chest emblem
  if(L.em){const ey=L.emY!=null?L.emY:.5,ez=L.emZ||.247;const bk=M(new THREE.CircleGeometry(.092,6),dark);bk.position.set(0,ey,ez);bk.rotation.z=Math.PI/6;spine.add(bk);
    const e=M(new THREE.PlaneGeometry(.15,.15),new THREE.MeshBasicMaterial({map:emblemTex(L.em,acc),transparent:true,depthWrite:false}));e.position.set(0,ey,ez+.003);spine.add(e);}
  // belt
  if(L.belt){const b=M(new THREE.CylinderGeometry(.215,.215,L.belt===2?.08:.05,28,1,true),L.belt==='sash'?new THREE.MeshStandardMaterial({color:col,roughness:.8}):dark);b.position.y=.02;b.scale.set(1,1,.82);hips.add(b);
    if(L.belt!=='sash'&&L.belt!=='tags'&&L.belt!=='ammo'){const bk=M(new THREE.BoxGeometry(.09,L.belt===2?.07:.05,.02),L.belt===2?trim:accM);bk.position.set(0,.02,.18);hips.add(bk);}
    if(L.belt==='sash'){const t=M(new THREE.BoxGeometry(.06,.24,.015),new THREE.MeshStandardMaterial({color:col}));t.position.set(.12,-.1,.15);t.rotation.z=.2;hips.add(t);}
    if(L.belt==='tags')for(let k=0;k<5;k++){const t=M(new THREE.PlaneGeometry(.04,.12),new THREE.MeshStandardMaterial({color:0xf2ead0,emissive:acc,emissiveIntensity:.2,side:THREE.DoubleSide}));const a=(k-2)*.45;t.position.set(Math.sin(a)*.2,-.06,Math.cos(a)*.17);t.rotation.y=a;hips.add(t);}
    if(L.belt==='ammo'){for(let k=0;k<8;k++){const r=M(new THREE.CylinderGeometry(.012,.012,.06,8),new THREE.MeshStandardMaterial({color:0xd8b060,metalness:1,roughness:.3}));const a=(k-3.5)*.22;r.position.set(Math.sin(a)*.21,.02,Math.cos(a)*.175);hips.add(r);}}}
  // bracers
  const brM=L.br==='bone'?new THREE.MeshStandardMaterial({color:0xeee8d8,roughness:.6}):L.br==='rock'?new THREE.MeshStandardMaterial({color:0x7a5a3a,roughness:.95,flatShading:true}):L.br==='glove'?dark:L.br==='pad'?new THREE.MeshStandardMaterial({color:acc,roughness:.6}):trim;
  [lE,rE].forEach(el=>{if(!L.br)return;
    if(L.br==='coil'){for(let k=0;k<4;k++){const r=M(new THREE.TorusGeometry(.074,.01,6,20),accM);r.rotation.x=Math.PI/2;r.position.y=-.08-k*.045;el.add(r);}return;}
    const c=M(new THREE.CylinderGeometry(L.br==='pad'?.09:.076,L.br==='pad'?.085:.07,L.br==='glove'?.2:.13,16),brM);c.position.y=L.br==='glove'?-.2:-.15;el.add(c);
    if(L.br==='spike'||L.br==='claw'||L.br==='bone')for(let k=0;k<3;k++){const s=M(new THREE.ConeGeometry(.018,.08,6),L.br==='bone'?brM:metal);s.position.set(0,-.1-k*.045,-.07);s.rotation.x=L.br==='claw'?-2:-1.57;el.add(s);}
    if(L.br==='band'||L.br==='plate'){const g=M(new THREE.TorusGeometry(.077,.008,6,20),accM);g.rotation.x=Math.PI/2;g.position.y=-.09;el.add(g);}});
  // boots
  [lK,rK].forEach(k=>{if(!L.bt)return;const cuff=M(new THREE.CylinderGeometry(.088,.08,L.bt==='armor'?.16:.06,16),L.bt==='armor'?trim:dark);cuff.position.y=L.bt==='armor'?-.36:-.3;k.add(cuff);
    if(L.bt==='armor'){const kp=M(new THREE.SphereGeometry(.06,12,8,0,Math.PI*2,0,Math.PI*.5),trim);kp.rotation.x=Math.PI/2;kp.position.set(0,-.02,.06);k.add(kp);}
    if(L.bt==='wing'){[-1,1].forEach(s=>{const w=M(new THREE.ConeGeometry(.02,.12,6),accM);w.scale.z=.3;w.position.set(s*.09,-.3,-.02);w.rotation.z=-s*1.1;k.add(w);});}
    const st=M(new THREE.TorusGeometry(.083,.007,6,20),accM);st.rotation.x=Math.PI/2;st.position.y=L.bt==='armor'?-.29:-.27;k.add(st);});
  // shoulders
  [lS,rS].forEach((sh,i)=>{if(!L.sh||L.sh==='none')return;if(L.sh==='half'&&i===1)return;
    const sm=L.sh==='rock'?new THREE.MeshStandardMaterial({color:0x7a5a3a,roughness:.95,flatShading:true}):L.sh==='bone'?new THREE.MeshStandardMaterial({color:0xeee8d8,roughness:.6}):L.sh==='pad'?new THREE.MeshStandardMaterial({color:acc,roughness:.6}):L.sh==='half'?new THREE.MeshStandardMaterial({color:0xcff4ff,roughness:.1,metalness:.3,emissive:0x2a8aff,emissiveIntensity:.4}):trim;
    const p=M(new THREE.SphereGeometry(.13,20,10,0,Math.PI*2,0,Math.PI*.45),sm);p.position.y=.05;p.scale.set(1.1,.7,1);sh.add(p);
    if(L.sh==='spike'||L.sh==='bone')for(let k=0;k<2;k++){const s=M(new THREE.ConeGeometry(.025,.12,6),L.sh==='bone'?sm:metal);s.position.set((k-.5)*.07,.12,0);s.rotation.z=(i?1:-1)*.3;sh.add(s);}
    if(L.sh==='plate'){const r=M(new THREE.TorusGeometry(.12,.008,6,24,Math.PI),accM);r.position.y=.05;r.rotation.y=Math.PI/2;sh.add(r);}});
  // collar
  if(L.col==='high'){const c=M(new THREE.CylinderGeometry(.13,.11,.12,20,1,true,Math.PI*.3,Math.PI*1.4),trim);c.position.y=.02;c.rotation.y=Math.PI;neck.add(c);}
  if(L.col==='hood'){const c=M(new THREE.SphereGeometry(.21,20,12,Math.PI*.35,Math.PI*1.3,0,Math.PI*.55),new THREE.MeshStandardMaterial({color:0x14121a,roughness:.9,side:THREE.DoubleSide}));c.position.set(0,.1,-.03);c.scale.set(1,1.05,1.1);head.add(c);}
  if(L.sig)L.sig(X,h);}
const _mhaPartsL=mhaParts;
mhaParts=function(h,X){const out=_mhaPartsL(h,X);try{if(!h.human)looksBuild(h,X);}catch(e){console.warn('looks',h.id,e);}return out;};
;

/* ======================== HUMANS ======================== */
/* ARMOR OFF: the person under the suit. Toggle it with the ARMOR button on the fighter select screen.
   The helmet, visor, armor pads, gauntlets and boot plates come off; the suit turns into everyday cloth; and every
   fighter gets their own face and hair from HUMAN below (all original looks themed to each fighter's power).
   Entry: [skin tone, hair colour, hair style, eye colour, extra]. Styles: short spiky long pony bun buzz mohawk curly
   slick afro twin bald messy. Extras: beard stubble glasses shades freckles earring. Other players see it online too. */
const SKIN=[0xf6d7c0,0xe8bea0,0xd2a07a,0xb07850,0x8a5a3a,0x5e3a26];
const HUMAN={
  chimera:[5,0x3a2a1a,'bald',0xd8f03a,'stubble'],
  cinder:[2,0xa8401a,'spiky',0xffa040],riptide:[4,0x1a8a9a,'long',0x3ad8ff,'earring'],gale:[0,0xe8e0ff,'pony',0x9a7aff],nitro:[1,0x14141a,'slick',0xff8a1a],
  titan:[2,0x3a2414,'short',0x3a8aff,'stubble'],volta:[1,0xffe03a,'mohawk',0xffe03a],umbra:[0,0x0a0a14,'long',0x8a5aff],drift:[3,0x8a5aff,'bun',0xb07bff],
  bastion:[5,0x6a6a72,'buzz',0x9aa0aa,'beard'],quill:[1,0xff8ab8,'curly',0xff6ab8,'freckles'],void:[3,0x1a2a6a,'curly',0x8ac4ff],ronin:[2,0x14100e,'bun',0xd8b060,'stubble'],
  quake:[4,0x3a2414,'bald',0x8a6a3a,'beard'],marrow:[0,0x9a9aa2,'messy',0xd8d8e0],entropy:[1,0x6a1a2a,'spiky',0xff4a5a],sovereign:[2,0xc8ccd4,'slick',0xc84aff,'beard'],
  strobe:[0,0xff8a3a,'pony',0x3fe0c5,'freckles'],pyre:[1,0xb8682a,'slick',0x3a8aff],warp:[3,0x6a6a7a,'buzz',0x8a5aff,'shades'],hex:[2,0x2a8a4a,'twin',0x5aff8a],
  scathe:[3,0xc4202a,'mohawk',0xff4a1a,'earring'],solstice:[0,0x1a2a5a,'short',0x9ae8ff],piston:[2,0xd86a2a,'mohawk',0xffb03a,'glasses'],snare:[1,0xb89a5a,'bun',0x5a5a62,'stubble'],
  marble:[1,0x14141a,'slick',0x9ae8ff,'beard'],legion:[2,0xd8822a,'curly',0x8a8e9a],recoil:[0,0xe8e8f2,'short',0xff3a96,'earring'],crimson:[1,0x14060a,'pony',0xff1a3a],
  sawback:[3,0x5a3a1a,'buzz',0x7acc5a,'stubble'],resect:[0,0xf0ece4,'pony',0xd84a5a],cushion:[3,0x2a1a10,'afro',0xffd23f,'beard'],corrosa:[2,0x8a3ad8,'curly',0xb8ff3a,'freckles'],verdict:[1,0x1a1a1e,'messy',0xff3a3a,'stubble'],decree:[2,0xe8d8b0,'long',0x3ad8ff],skitter:[1,0x3a2a1a,'messy',0x7affd8],oldguard:[2,0xe8e4dc,'short',0x6a8aaa],hopstar:[1,0x8a4ad8,'long',0x6affe0],headliner:[0,0xf2d27a,'slick',0x3a8aff],heir:[1,0x1a3a26,'curly',0x2aff6a,'freckles'],torrent:[2,0x14141a,'pomp',0x5ab0ff,'stubble'],zanshin:[1,0xd8d8e0,'spiky',0x8a6a4a]};
function humanLook(h){const id=h.as&&h.as.look&&HUMAN[h.as.look]?h.as.look:h.id;if(HUMAN[id])return HUMAN[id];let k=0;for(const c of (h.name||'x'))k=(k*31+c.charCodeAt(0))|0;k=Math.abs(k);
  return [k%6,[0x14141a,0x3a2414,0xa8401a,0xe8c84a,h.accent][k%5],['short','spiky','pony','curly','slick'][k%5],h.accent];}
function geoKind(m){const g=m.geometry;if(!g)return '';const p=g.parameters||{};const t=g.type;
  if(t==='SphereGeometry'&&((p.phiLength!=null&&p.phiLength<6.2)||(p.thetaLength!=null&&p.thetaLength<3.1)))return 'part';return t;}
function humanize(h,X){const L=humanLook(h),skinC=SKIN[L[0]],skin=new THREE.MeshStandardMaterial({color:skinC,roughness:.65}),hairM=new THREE.MeshStandardMaterial({color:L[1],roughness:.55});
  const {M,head,neck,lS,rS,lE,rE,lK,rK,lF,rF,main,suit,trim}=X;
  // helmet and everything on it comes off; a face goes on
  head.children.slice().forEach(c=>{c.visible=false;});
  neck.children.forEach(c=>{if(c.isMesh&&c.geometry&&c.geometry.type==='CylinderGeometry'&&c.position.y<.05)c.material=skin;else if(c!==head)c.visible=false;});
  const F=new THREE.Group();F.position.y=.12;head.add(F);
  const sk=M(new THREE.SphereGeometry(.15,32,24),skin);sk.scale.set(.95,1.12,1.02);F.add(sk);
  const jaw=M(new THREE.SphereGeometry(.11,24,16),skin);jaw.position.set(0,-.07,.03);jaw.scale.set(1,.9,1);F.add(jaw);
  [-1,1].forEach(s=>{const ear=M(new THREE.SphereGeometry(.035,12,10),skin);ear.position.set(s*.142,0,0);ear.scale.set(.5,1,.8);F.add(ear);
    const ew=M(new THREE.SphereGeometry(.026,14,10),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.3}));ew.position.set(s*.052,.02,.128);ew.scale.set(1.2,.8,.5);F.add(ew);
    const ir=M(new THREE.SphereGeometry(.014,12,10),new THREE.MeshStandardMaterial({color:L[3],emissive:L[3],emissiveIntensity:.35,roughness:.2}));ir.position.set(s*.052,.02,.141);F.add(ir);
    const pu=M(new THREE.SphereGeometry(.006,8,6),new THREE.MeshBasicMaterial({color:0x050505}));pu.position.set(s*.052,.02,.153);F.add(pu);
    const br=M(new THREE.BoxGeometry(.05,.009,.012),hairM);br.position.set(s*.054,.06,.135);br.rotation.z=s*-.12;F.add(br);});
  const nose=M(new THREE.ConeGeometry(.018,.05,8),skin);nose.rotation.x=Math.PI/2+.25;nose.position.set(0,-.02,.155);F.add(nose);
  const mouth=M(new THREE.BoxGeometry(.05,.008,.01),new THREE.MeshStandardMaterial({color:0x8a3a3a,roughness:.6}));mouth.position.set(0,-.075,.135);F.add(mouth);
  // hair
  const cap=(sc,y,theta)=>{const c=M(new THREE.SphereGeometry(.158,28,18,0,Math.PI*2,0,Math.PI*(theta||.5)),hairM);c.position.y=y||.01;c.scale.set(sc[0],sc[1],sc[2]);F.add(c);return c;};
  const st=L[2];
  if(st==='short')cap([1,1.12,1.06],.02,.48);
  if(st==='buzz')cap([.97,1.1,1.03],.01,.45);
  if(st==='spiky'||st==='messy'){cap([1,1.12,1.06],.02,.48);for(let k=0;k<(st==='spiky'?10:14);k++){const a=k/(st==='spiky'?10:14)*6.283,c=M(new THREE.ConeGeometry(st==='spiky'?.04:.035,st==='spiky'?.15:.1,6),hairM);
      c.position.set(Math.sin(a)*.1,.15,Math.cos(a)*.09-.01);c.rotation.set(Math.cos(a)*.9-.2,0,-Math.sin(a)*.9);F.add(c);}}
  if(st==='long'){cap([1.04,1.14,1.08],.02,.52);const b=M(new THREE.BoxGeometry(.28,.36,.08),hairM);b.position.set(0,-.12,-.12);F.add(b);[-1,1].forEach(s=>{const sd=M(new THREE.BoxGeometry(.05,.26,.12),hairM);sd.position.set(s*.14,-.07,-.03);F.add(sd);});}
  if(st==='pony'){cap([1.02,1.12,1.07],.02,.5);const t=M(new THREE.CylinderGeometry(.045,.015,.36,10),hairM);t.position.set(0,.02,-.2);t.rotation.x=.55;F.add(t);const tie=M(new THREE.TorusGeometry(.035,.01,6,14),new THREE.MeshStandardMaterial({color:h.accent}));tie.position.set(0,.1,-.16);tie.rotation.x=.55+Math.PI/2;F.add(tie);}
  if(st==='bun'){cap([1.02,1.12,1.07],.02,.5);const b=M(new THREE.SphereGeometry(.065,16,12),hairM);b.position.set(0,.16,-.08);F.add(b);}
  if(st==='twin'){cap([1.02,1.12,1.07],.02,.5);[-1,1].forEach(s=>{const t=M(new THREE.CylinderGeometry(.04,.012,.34,10),hairM);t.position.set(s*.16,-.08,-.06);t.rotation.z=s*.25;F.add(t);});}
  if(st==='mohawk'){cap([.96,1.06,1.02],.0,.42);for(let k=0;k<6;k++){const c=M(new THREE.BoxGeometry(.035,.1,.05),hairM);c.position.set(0,.17-Math.abs(k-2.5)*.012,.09-k*.04);F.add(c);}}
  if(st==='curly'){cap([1.04,1.12,1.07],.02,.5);for(let k=0;k<16;k++){const a=k/16*6.283,b=M(new THREE.SphereGeometry(.04,10,8),hairM);b.position.set(Math.sin(a)*.12,.11+Math.cos(a*2)*.03,Math.cos(a)*.11-.01);F.add(b);}}
  if(st==='slick'){const c=cap([1.03,1.1,1.12],.02,.5);c.rotation.x=-.12;const b=M(new THREE.BoxGeometry(.24,.06,.1),hairM);b.position.set(0,.15,-.1);b.rotation.x=-.4;F.add(b);}
  if(st==='pomp'){const c=cap([1.02,1.08,1.08],.02,.5);c.rotation.x=-.08;const p=M(new THREE.SphereGeometry(.14,18,12),hairM);p.position.set(0,.17,.1);p.scale.set(1,.72,1.75);p.rotation.x=-.18;F.add(p);
    const b=M(new THREE.BoxGeometry(.26,.05,.12),hairM);b.position.set(0,.13,-.1);b.rotation.x=-.35;F.add(b);}
  if(st==='afro'){const a=M(new THREE.SphereGeometry(.22,20,16),hairM);a.position.set(0,.09,-.03);a.scale.set(1,.9,.95);F.add(a);}
  const ex=L[4];
  if(ex==='beard'||ex==='stubble'){const bd=M(new THREE.SphereGeometry(.112,20,14,0,Math.PI*2,Math.PI*.5,Math.PI*.5),ex==='beard'?hairM:new THREE.MeshStandardMaterial({color:L[1],roughness:.9,transparent:true,opacity:.45}));bd.position.set(0,-.06,.035);bd.scale.set(1.02,ex==='beard'?1.1:.95,1.04);F.add(bd);
    if(ex==='beard')mouth.position.z=.15;}
  if(ex==='glasses'||ex==='shades'){const fr=new THREE.MeshStandardMaterial({color:0x14141a,metalness:.6,roughness:.3});[-1,1].forEach(s=>{const l=M(new THREE.TorusGeometry(.025,.004,6,16),fr);l.position.set(s*.052,.02,.148);F.add(l);
      if(ex==='shades'){const g=M(new THREE.CircleGeometry(.025,16),new THREE.MeshStandardMaterial({color:0x0a0a10,metalness:.8,roughness:.1}));g.position.set(s*.052,.02,.149);F.add(g);}});const br=M(new THREE.BoxGeometry(.035,.004,.004),fr);br.position.set(0,.022,.15);F.add(br);}
  if(ex==='freckles')for(let k=0;k<8;k++){const d=M(new THREE.SphereGeometry(.004,6,4),new THREE.MeshBasicMaterial({color:0x8a4a2a}));const s=k<4?-1:1;d.position.set(s*(.05+(k%4)*.012),-.02+(k%2)*.008,.142);F.add(d);}
  if(ex==='earring'){const e=M(new THREE.TorusGeometry(.012,.003,6,12),new THREE.MeshStandardMaterial({color:0xd8b060,metalness:1,roughness:.2}));e.position.set(.145,-.035,0);F.add(e);}
  // armor bits come off: shoulder pads, gauntlets, glowing rings, boot plates, spikes
  const strip=(o,keepFn)=>o.children.forEach(c=>{if(c.isMesh){const k=geoKind(c);if(k==='part'||k==='TorusGeometry'||k==='ConeGeometry'||k==='OctahedronGeometry'||(k==='CylinderGeometry'&&!(keepFn&&keepFn(c)))||k==='PlaneGeometry')c.visible=false;}});
  [lS,rS].forEach(o=>strip(o));[lE,rE].forEach(o=>strip(o));[lK,rK].forEach(o=>strip(o));
  // hands are skin now
  [lF,rF].forEach(f=>f&&f.traverse(c=>{if(c.isMesh&&c.visible)c.material=skin;}));
  // the suit becomes cloth: a jacket/top in their main colour, dark trousers
  [main,suit,trim].forEach(m=>{if(!m)return;m.metalness=0;m.roughness=.9;if('clearcoat' in m)m.clearcoat=0;if(m.envMapIntensity!=null)m.envMapIntensity=.2;});
  if(main){main.color.setHex(h.mainCol!=null?h.mainCol:h.color);main.color.lerp(new THREE.Color(h.color),.35);}}
const _mhaPartsH=mhaParts;
mhaParts=function(h,X){const out=_mhaPartsH(h,X);if(h.human){try{humanize(h,X);}catch(e){console.warn('humanize',h.id,e);}if(out&&out.orbiters){out.orbiters.forEach(o=>o.visible=false);}}return out;};
$('armorBtn').onclick=()=>{AU.init();AU.ui();ARMOR_OFF=!ARMOR_OFF;store.set('surge.armor',ARMOR_OFF?'off':'on');previewHero(PV.idx);};
;

/* ======================== COSTUMES ======================== */
/* COSTUMES — every fighter wears their own outfit: a real face and hair (humans.js) plus clothes and gear themed to who
   they are and what their power does. Fighters inspired by characters from other series take the *idea* of that
   character (their job, attitude, power) into a new outfit of our own — no signature costume pieces are copied.
   The old armored suits are still there: the fighter-select ARMOR toggle (and your saved preference) switches to them.

   How it works: after the body is built, the generic armor bits are removed, the base body is recoloured by region
   (shirt / sleeves / hands / trousers / shoes), and garment pieces are added from the library below. A fighter's
   outfit is one COS entry: base colours + a list of [piece, options]. Colours can be numbers or tokens that follow
   shop skins: 'C' = main colour, 'A' = accent, 'S' = suit colour, 'M' = secondary colour. */

/* ---------- fabric / leather / metal surface textures (normal maps, made once) ---------- */
const CTX={};
function cosNormal(kind){if(CTX[kind])return CTX[kind];const S=128,[c,g]=cv(S,S);g.fillStyle='#808080';g.fillRect(0,0,S,S);
  if(kind==='twill'){g.strokeStyle='rgba(40,40,40,.6)';g.lineWidth=1.5;for(let i=-S;i<S*2;i+=5){g.beginPath();g.moveTo(i,0);g.lineTo(i+S,S);g.stroke();}
    for(let i=0;i<800;i++){const v=110+Math.random()*40|0;g.fillStyle=`rgba(${v},${v},${v},.5)`;g.fillRect(Math.random()*S,Math.random()*S,2,1);}}
  else if(kind==='leather'){for(let i=0;i<260;i++){const v=90+Math.random()*80|0;g.fillStyle=`rgba(${v},${v},${v},.55)`;g.beginPath();g.arc(Math.random()*S,Math.random()*S,1+Math.random()*4,0,7);g.fill();}
    g.strokeStyle='rgba(50,50,50,.35)';g.lineWidth=.8;for(let i=0;i<40;i++){g.beginPath();const x=Math.random()*S,y=Math.random()*S;g.moveTo(x,y);g.quadraticCurveTo(x+rand(-12,12),y+rand(-12,12),x+rand(-18,18),y+rand(-18,18));g.stroke();}}
  else if(kind==='knit'){for(let x=0;x<S;x+=8)for(let y=0;y<S;y+=6){g.fillStyle='rgba(170,170,170,.8)';g.beginPath();g.ellipse(x+2,y+3,2,3.2,.5,0,7);g.fill();g.beginPath();g.ellipse(x+6,y+3,2,3.2,-.5,0,7);g.fill();}}
  else if(kind==='quilt'){g.strokeStyle='rgba(30,30,30,.9)';g.lineWidth=2.5;for(let i=-S;i<S*2;i+=32){g.beginPath();g.moveTo(i,0);g.lineTo(i+S,S);g.stroke();g.beginPath();g.moveTo(i,S);g.lineTo(i+S,0);g.stroke();}
    const gr=g.createRadialGradient(16,16,2,16,16,18);gr.addColorStop(0,'rgba(200,200,200,.6)');gr.addColorStop(1,'rgba(128,128,128,0)');for(let y=-16;y<S;y+=32)for(let x=-16;x<S;x+=32){g.save();g.translate(x+16,y);g.fillStyle=gr;g.fillRect(-16,0,32,32);g.restore();}}
  else if(kind==='scales'){g.strokeStyle='rgba(30,30,30,.9)';g.lineWidth=2;for(let y=0;y<S+12;y+=10)for(let x=(y/10%2)*8;x<S+16;x+=16){g.beginPath();g.arc(x,y,8,0,Math.PI);g.stroke();}}
  else if(kind==='rubber'){for(let i=0;i<1500;i++){const v=118+Math.random()*20|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(Math.random()*S,Math.random()*S,1,1);}}
  else if(kind==='sequin'){for(let y=0;y<S;y+=6)for(let x=(y/6%2)*3;x<S;x+=6){const v=150+Math.random()*80|0;g.fillStyle=`rgb(${v},${v},${v})`;g.beginPath();g.arc(x,y,2.6,0,7);g.fill();}}
  else if(kind==='fur'){g.strokeStyle='rgba(60,60,60,.5)';for(let i=0;i<900;i++){g.lineWidth=rand(.5,1.4);const x=Math.random()*S,y=Math.random()*S;g.beginPath();g.moveTo(x,y);g.lineTo(x+rand(-2,2),y+rand(4,9));g.stroke();}}
  else{// plain woven cloth
    for(let y=0;y<S;y+=4)for(let x=0;x<S;x+=4){const v=((x+y)/4)%2?150:104;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(x,y,4,2);}}
  const t=normalFromHeight(c,kind==='quilt'?2.4:kind==='leather'?1.4:1.6);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(kind==='quilt'?3:6,kind==='quilt'?3:6);CTX[kind]=t;return t;}
const COS_KIND={cloth:{n:'cloth',r:.86},denim:{n:'twill',r:.92},leather:{n:'leather',r:.42,cc:.35},rubber:{n:'rubber',r:.32,cc:.6},metal:{n:'metal',r:.3,m:.85},
  gold:{n:'metal',r:.25,m:1},knit:{n:'knit',r:.95},quilt:{n:'quilt',r:.7},silk:{n:'cloth',r:.38,cc:.25},fur:{n:'fur',r:1},scales:{n:'scales',r:.45,cc:.3},sequin:{n:'sequin',r:.25,m:.6,cc:.5},
  plastic:{n:'rubber',r:.35,cc:.8},glass:{n:null,r:.05,cc:1},glow:{n:null,r:.3,e:1},bone:{n:'leather',r:.6}};

/* ---------- the builder ---------- */
function cosCtx(R,h){const env=R.mats&&R.mats[0]&&R.mats[0].envMap;const cache={};const look=typeof humanLook==='function'?humanLook(h):[2];
  const tok=c=>c==='C'?h.color:c==='A'?h.accent:c==='S'?h.suit:c==='M'?(h.mainCol!=null?h.mainCol:h.color):c==='skin'?SKIN[look[0]]:c==='hair'?look[1]:c;
  const mat=(kind,col,o)=>{col=tok(col);const key=kind+'|'+col+'|'+(o?JSON.stringify(o):'');if(cache[key])return cache[key];const K=COS_KIND[kind]||COS_KIND.cloth;
    const P={color:new THREE.Color(col).convertSRGBToLinear(),roughness:K.r,metalness:K.m||0};if(K.cc){P.clearcoat=K.cc;P.clearcoatRoughness=.4;}
    if(K.e){P.emissive=new THREE.Color(col);P.emissiveIntensity=(o&&o.e)||1.8;}
    if(kind==='glass'){P.transparent=true;P.opacity=(o&&o.op)||.55;}
    const m=K.cc||kind==='glass'?new THREE.MeshPhysicalMaterial(P):new THREE.MeshStandardMaterial(P);
    if(K.n==='metal'){m.normalMap=scratchNormal();m.normalScale=new THREE.Vector2(.3,.3);}else if(K.n){m.normalMap=cosNormal(K.n);m.normalScale=new THREE.Vector2(.5,.5);}
    if(o&&o.side)m.side=THREE.DoubleSide;if(env){m.envMap=env;m.envMapIntensity=K.m?.9:.3;}
    if(kind!=='glow'&&kind!=='glass'){enhanceMat(m,h.accent,.18);R.mats.push(m);}
    cache[key]=m;return m;};
  const add=(par,g,m,p,r,s)=>{const o=new THREE.Mesh(g,m);if(p)o.position.set(p[0],p[1],p[2]);if(r)o.rotation.set(r[0],r[1],r[2]);if(s)o.scale.set(s[0],s[1],s[2]);o.castShadow=true;o.userData.cos=1;par.add(o);return o;};
  return {R,h,B:h.bulk||1,BX:1+((h.bulk||1)-1)*.6,tok,mat,add,anim:[]};}
// body meshes by their (cached) geometry
function cosGeoKey(m){for(const k in GC)if(GC[k]===m.geometry)return k;return null;}
const COS_ARMOR=new Set(['plate','s0.1_32','s0.045_16','emb','embR','strip','pad','padR','gaunt','ring','kp','cuff','sole','belt','buck']);
const COS_BODY={torso:'top','s0.2_32':'pelvis','cap0.07_0.062_0.28':'upper','s0.058_24':'upper','cap0.062_0.052_0.25':'lower','cap0.105_0.08_0.42':'thigh','s0.075_24':'thigh',
  'cap0.078_0.062_0.38':'shin',boot:'shoe',toe:'toe','s0.06_24':'hand','cap0.016_0.014_0.045':'hand','cap0.018_0.015_0.04':'hand'};
function costumeBuild(R,h,C){const G=cosCtx(R,h),{mat,add}=G,b=C.base||{};
  const protect=new Set();[R.whip&&R.whip.group,R.beam&&R.beam.group,R.beast&&R.beast.group,R.frame,R.field,R.sword,R.flames,R.swordTip].concat(R.blades||[],R.spikes?[R.spikes]:[],R.wings||[],R.orbiters||[]).forEach(o=>{if(o&&o.traverse)o.traverse(q=>protect.add(q));});
  if(R.cloth&&R.cloth.mesh&&C.cape!==false&&!C.keepCape){R.cloth.mesh.visible=false;R.cloth=null;}
  const bones=[R.spine,R.hips,R.neck,R.lS,R.rS,R.lE,R.rE,R.lF,R.rF,R.lH,R.rH,R.lK,R.rK];
  const legsR=b.legsR!=null?mat(b.legK||'denim',b.legsR):null;const sl=b.sleeve||'long',top=mat(b.topK||'cloth',b.top!=null?b.top:'S'),legs=mat(b.legK||'denim',b.legs!=null?b.legs:0x2a2c34),shoe=mat(b.shoeK||'leather',b.shoe!=null?b.shoe:0x1a1a1e),
    skin=mat('cloth','skin'),hand=b.hands==null||b.hands==='skin'?skin:mat(b.handK||'leather',b.hands),sole=mat('rubber',b.sole!=null?b.sole:0x111114);
  for(const bn of bones){if(!bn)continue;const list=(bn===R.lF||bn===R.rF)?(()=>{const a=[];bn.traverse(q=>{if(q!==bn)a.push(q);});return a;})():bn.children.slice();
    list.forEach(o=>{if(protect.has(o)||o.userData.cos||o===R.head)return;if(bones.indexOf(o)>=0)return;
      if(!o.isMesh){if(C.hideDecor&&o.parent===bn&&!(C.keepDecor&&C.keepDecor(o,bn,R))&&bn!==R.lF&&bn!==R.rF)o.visible=false;return;}
      const k=cosGeoKey(o);if(k&&COS_ARMOR.has(k)){o.visible=false;return;}
      const reg=k&&COS_BODY[k];if(reg){if(bn===R.neck)return;
        o.visible=true;o.material=reg==='top'?top:reg==='pelvis'?legs:reg==='thigh'?(legsR&&bn===R.rH?legsR:legs):reg==='shin'?(b.shin!=null?mat(b.shinK||'leather',b.shin):legsR&&bn===R.rK?legsR:legs):reg==='shoe'?shoe:reg==='toe'?(b.toe!=null?mat('leather',b.toe):shoe):
          reg==='upper'?(sl==='none'?skin:top):reg==='lower'?(sl==='long'?top:skin):reg==='hand'?(b.fingerless&&(k!=='s0.06_24')?skin:hand):o.material;return;}
      // any other decoration: armor-layer bits always go; power props stay unless this outfit hides them
      if(C.hideDecor&&o.parent===bn&&!(C.keepDecor&&C.keepDecor(o,bn,R)))o.visible=false;});}
  if(R.head)R.head.traverse(o=>{if(o.isMesh&&o.material&&o.material.color&&!o.material.userData.lin&&!o.userData.cos&&o.material.isMeshStandardMaterial){o.material.userData.lin=1;o.material.color.convertSRGBToLinear();}});
  // the old armor neck ring / extra neck pieces stay hidden (humanize did that); shoe soles get a rubber sole
  [R.lK,R.rK].forEach(k=>{if(!k)return;add(k,cg('cSole',()=>new THREE.BoxGeometry(.146,.025,.3)),sole,[0,-.495,.05]);});
  (C.parts||[]).forEach(([name,o])=>{const f=COS_PARTS[name];if(!f){console.warn('no costume part',name);return;}try{f(G,o||{});}catch(e){console.warn('costume part',h.id,name,e);}});
  if(!C.hideDecor&&R.mats){const tc=new THREE.Color(G.tok(b.top!=null?b.top:'S')).convertSRGBToLinear(),lc=new THREE.Color(G.tok(b.legs!=null?b.legs:0x2a2c34)).convertSRGBToLinear();
    if(R.mats[1]&&R.mats[1].color)R.mats[1].color.copy(tc);if(R.mats[0]&&R.mats[0].color)R.mats[0].color.copy(lc);}
  R.cosAnim=G.anim;return G;}
// per-frame motion for coat tails, capes, hanging straps
function cosTick(R,speed,t){if(!R||!R.cosAnim)return;for(const a of R.cosAnim)a(speed||0,t||0);}

/* ---------- garment library ---------- */
const TOP_PROFILE=(grow,ext)=>{const P=TORSO.slice(1,-1).map(([y,r])=>[y,r*grow+.012]);if(ext)P.unshift([-ext,.26*grow],[-ext*.5,.235*grow]);return P;};
const COS_PARTS={
  belly(G,o){const {R,mat}=G;R.spine.children.forEach(c=>{if(c.isMesh&&c.geometry&&c.geometry.type==='SphereGeometry'&&c.geometry.parameters.radius>=.4)c.material=mat(o.k||'quilt',o.col||'C');});},
  bib(G,o){// overalls: a front bib with two straps over the shoulders
    const {R,mat,add,B,BX}=G,m=mat(o.k||'denim',o.col||0x3a4a5a,{side:1});add(R.spine,cg('cBib',()=>new THREE.LatheGeometry(TOP_PROFILE(1.11,0).filter(([y])=>y<.44).map(([y,r])=>new THREE.Vector2(r,y)),24,-.55,1.1)),m,null,null,[B,1,.72*BX]);
    [-1,1].forEach(s=>add(R.spine,cg('cBibS',()=>new THREE.TorusGeometry(.2,.016,6,24)),m,[s*.1*B,.45,0],[0,Math.PI/2,0],[1,1.3,.98*BX]));
    [-1,1].forEach(s=>add(R.spine,cg('cBibB',()=>new THREE.CylinderGeometry(.015,.015,.01,10)),mat('metal',0xc8c8d0),[s*.1,.42,.25*BX],[Math.PI/2,0,0]));},
  bands(G,o){// reflective / coloured bands around the torso
    const {R,mat,add,B,BX}=G,m=mat(o.k||'plastic',o.col||0xd8d8d8);(o.y||[.22,.36]).forEach(y=>add(R.spine,cg('cBd'+y,()=>new THREE.TorusGeometry(.285,.016,6,40)),m,[0,y,0],[Math.PI/2,0,0],[B*(y<.3?.92:1.02),.75*BX*(y<.3?.92:1.02),1]));},
  ropecoil(G,o){const {R,mat,add}=G,m=mat(o.k||'rubber',o.col||0x8a9ab0);for(let i=0;i<4;i++)add(R.hips,cg('cRc',()=>new THREE.TorusGeometry(.07,.014,6,20)),m,[o.side==='r'?-.24:.24,-.06+i*.018,0],[0,Math.PI/2,0]);},
  visorcap(G,o){const {R,mat,add}=G;add(R.head,cg('cVcB',()=>new THREE.CylinderGeometry(.165,.165,.03,24,1,true)),mat('cloth',o.band||0x1a1a14),[0,.2,0],[-.1,0,0]);
    add(R.head,cg('cVcV',()=>new THREE.CylinderGeometry(.14,.15,.01,20,1,false,-Math.PI*.4,Math.PI*.8)),mat('glass',o.col||0x2a8a4a,{op:.7}),[0,.19,.15],[-.25,0,0]);},
  hairstar(G,o){const {R,add}=G,M=new THREE.MeshBasicMaterial({map:emblemTex('star',G.tok(o.col||'A')),transparent:true,depthWrite:false,side:THREE.DoubleSide});[-1,1].forEach(s=>add(R.head,new THREE.PlaneGeometry(.07,.07),M,[s*.12,.22,.06],[0,s*.9,0]));},
  wristbands(G,o){const {R,mat,add}=G,m=mat('knit',o.col||'A');[R.lE,R.rE].forEach(e=>add(e,cg('cWb',()=>new THREE.CylinderGeometry(.07,.066,.06,16)),m,[0,-.24,0]));},
  // jacket / coat body over the torso. o: col, k(kind), open, len ('hip'|'waist'), sleeves ('long'|'short'|'none'|'rolled'), collar, trim
  jacket(G,o){const {R,mat,add,B,BX}=G,m=mat(o.k||'cloth',o.col||'C',{side:1}),open=o.open?(o.gap||.42):0;const ext=o.len==='waist'?0:o.len==='crop'?-.12:.16,gr=o.grow||1.09;
    const mk=(p0,pl)=>cg('cJk'+ext+'_'+gr+'_'+p0.toFixed(3)+'_'+pl.toFixed(3),()=>{let P=TOP_PROFILE(gr,ext>0?ext:0);if(ext<0)P=P.filter(([y])=>y>-ext);return new THREE.LatheGeometry(P.map(([y,r])=>new THREE.Vector2(r,y)),40,p0,pl);});
    if(o.split){add(R.spine,mk(open,Math.PI-open),mat(o.k||'cloth',o.split[0],{side:1}),null,null,[B,1,.72*BX]);add(R.spine,mk(Math.PI,Math.PI-open),mat(o.k||'cloth',o.split[1],{side:1}),null,null,[B,1,.72*BX]);}
    else add(R.spine,mk(open,Math.PI*2-open*2),m,[0,0,0],[0,0,0],[B,1,.72*BX]);
    if(o.sleeves!=='none'){const up=cg('cSlU',()=>capsule(.079,.071,.27)),lo=cg('cSlL',()=>capsule(.071,.062,.22));[[R.lS,R.lE],[R.rS,R.rE]].forEach(([s,e],si)=>{const sm=o.split?mat(o.k||'cloth',o.split[si],{side:1}):m;add(s,up,sm,[0,-.005,0],null,[B,1,B]);
      if(o.sleeves!=='short'&&o.sleeves!=='rolled')add(e,lo,sm,[0,0,0],null,[B,1,B]);if(o.sleeves==='rolled')add(e,cg('cRoll',()=>new THREE.TorusGeometry(.068,.022,8,20)),m,[0,-.02,0],[Math.PI/2,0,0],[B,B,1]);
      if(o.cuff)add(e,cg('cCuf',()=>new THREE.CylinderGeometry(.068,.064,.05,18)),mat(o.cuffK||o.k||'cloth',o.cuff),[0,-.2,0],null,[B,1,B]);});}
    if(o.collar)COS_PARTS.collar(G,{col:o.collarCol||o.col||'C',k:o.collarK||o.k,type:o.collar});
    if(open&&o.lapel!==false){const lm=mat(o.k||'cloth',o.lapelCol||o.col||'C',{side:1});[-1,1].forEach(s=>add(R.spine,cg('cLap',()=>{const g=new THREE.BoxGeometry(.06,.24,.012);g.translate(0,-.12,0);return g;}),lm,[s*.07*B,.62,.2*BX],[-.18,s*.25,s*.32]));}
    if(o.trim){const tm=mat('cloth',o.trim);const hemY=ext>0?-ext+.01:-ext+.03;add(R.spine,cg('cHem'+B,()=>new THREE.TorusGeometry(.268,.012,6,40)),tm,[0,ext>0?-ext+.012:Math.max(.02,-ext),0],[Math.PI/2,0,0],[B*(ext>0?1.0:.85),.72*BX*(ext>0?1:.85),1]);}
    if(o.zip!==false&&!open)add(R.spine,cg('cZip',()=>new THREE.BoxGeometry(.012,.5,.008)),mat('metal',o.zipCol||0x9a9aa4),[0,.3,.232*BX],[-.05,0,0]);},
  // a vest / waistcoat / tank top: no sleeves
  vest(G,o){COS_PARTS.jacket(G,Object.assign({sleeves:'none',len:'waist',zip:false,grow:1.045},o));},
  // long coat skirt hanging from the waist in panels that swing with the legs
  coat(G,o){const {R,mat,add,B}=G,m=mat(o.k||'cloth',o.col||'C',{side:1}),L=o.len||.75,rT=.25*B,rB=(o.flare||.34)*B;
    const mk=(t0,tl)=>cg('cCt'+L+'_'+rT+'_'+rB+'_'+t0+'_'+tl,()=>{const g=new THREE.CylinderGeometry(rT,rB,L,14,4,true,t0,tl);g.translate(0,-L/2,0);return g;});
    const piv=(t0,tl)=>{const p=new THREE.Group();p.position.set(0,.02,0);R.hips.add(p);const s=add(p,mk(t0,tl),m);s.scale.z=.82;return p;};
    const open=o.open===false?0:.35,back=piv(Math.PI*.62,Math.PI*.76),lf=piv(open,Math.PI*.62-open),rf=piv(Math.PI*1.38,Math.PI*.62-open);
    if(o.trim){const tm=mat('cloth',o.trim);[back,lf,rf].forEach(p=>{const ch=p.children[0],gp=ch.geometry.parameters;const r=add(p,new THREE.CylinderGeometry(rB+.004,rB+.006,.035,14,1,true,gp.thetaStart,gp.thetaLength),tm,[0,-L+.02,0]);r.scale.z=.82;});}
    G.anim.push((sp)=>{const lx=R.lH.rotation.x,rx=R.rH.rotation.x,fl=Math.min(.9,sp*.045);lf.rotation.x=Math.min(.2,lx*.75)-fl*.2;rf.rotation.x=Math.min(.2,rx*.75)-fl*.2;
      back.rotation.x=Math.max(0,Math.max(lx,rx))*.7+fl;lf.rotation.z=.04;rf.rotation.z=-.04;});},
  // a skirt / kilt / tasset ring around the hips
  skirt(G,o){const {R,mat,add,B}=G,L=o.len||.3,m=mat(o.k||'cloth',o.col||'C',{side:1});const g=cg('cSk'+L+(o.flare||.36),()=>{const g=new THREE.CylinderGeometry(.24,(o.flare||.36),L,24,2,true);g.translate(0,-L/2,0);return g;});
    const p=new THREE.Group();p.position.y=.04;R.hips.add(p);const s=add(p,g,m,null,null,[B,1,.85*B]);
    if(o.pleats)for(let i=0;i<16;i++){const a=i/16*6.283;add(p,cg('cPl'+L,()=>new THREE.BoxGeometry(.012,L*.96,.012)),m,[Math.sin(a)*(.24+(o.flare||.36))/2*B,-L/2,Math.cos(a)*(.24+(o.flare||.36))/2*.85*B],[Math.cos(a)*-.35,0,Math.sin(a)*.35]);}
    G.anim.push(sp=>{const lx=R.lH.rotation.x,rx=R.rH.rotation.x;p.rotation.x=(lx+rx)*.25+Math.min(.5,sp*.03);});},
  // wide pleated trousers (one flared tube per leg) — follow the legs
  hakama(G,o){const {R,mat,add,B}=G,m=mat(o.k||'cloth',o.col||'C',{side:1});const g=cg('cHk',()=>{const g=new THREE.CylinderGeometry(.122,.17,.92,16,1,true);g.translate(0,-.46,0);return g;});
    [R.lH,R.rH].forEach(hp=>add(hp,g,m,[0,.02,0],null,[B,1,B]));if(o.waist!==false)add(R.hips,cg('cHkW',()=>new THREE.CylinderGeometry(.235,.25,.16,24,1,true)),m,[0,.0,0],null,[B,1,.85*B]);},
  // pant details
  legstripe(G,o){const {R,mat,add}=G,m=mat('cloth',o.col||'A');[R.lH,R.rH].forEach((hp,i)=>{const s=i?-1:1;add(hp,cg('cLs',()=>new THREE.BoxGeometry(.014,.46,.012)),m,[s*.1,-.22,0]);});
    [R.lK,R.rK].forEach((k,i)=>{const s=i?-1:1;add(k,cg('cLs2',()=>new THREE.BoxGeometry(.012,.38,.012)),m,[s*.075,-.19,0]);});},
  kneepads(G,o){const {R,mat,add}=G,m=mat(o.k||'rubber',o.col||0x1a1a1e);[R.lK,R.rK].forEach(k=>add(k,cg('cKp',()=>new THREE.SphereGeometry(.085,16,10,0,Math.PI*2,0,Math.PI*.55)),m,[0,-.01,.045],[Math.PI/2,0,0],[1,1,.8]));},
  greaves(G,o){const {R,mat,add}=G,m=mat(o.k||'metal',o.col||0x6a6e78);[R.lK,R.rK].forEach(k=>{add(k,cg('cGr',()=>new THREE.CylinderGeometry(.088,.078,.3,16,1,true,-1.3,2.6)),m,[0,-.2,.004]);
    add(k,cg('cGk',()=>new THREE.SphereGeometry(.08,16,10,0,Math.PI*2,0,Math.PI*.55)),m,[0,-.01,.05],[Math.PI/2,0,0],[1,1,.8]);});},
  // footwear
  boots(G,o){const {R,mat,add}=G,m=mat(o.k||'leather',o.col||0x1a1410);[R.lK,R.rK].forEach(k=>{add(k,cg('cBt'+(o.h||.24),()=>new THREE.CylinderGeometry(.084,.08,o.h||.24,18)),m,[0,-.42+(o.h||.24)/2,0]);
      if(o.cuff)add(k,cg('cBc',()=>new THREE.TorusGeometry(.086,.014,6,18)),mat(o.cuffK||'leather',o.cuff),[0,-.42+(o.h||.24),0],[Math.PI/2,0,0]);
      if(o.buckles)for(let i=0;i<2;i++)add(k,cg('cBb',()=>new THREE.BoxGeometry(.04,.018,.012)),mat('metal',0xb0b0b8),[0,-.36+i*.08,.085]);});
    if(o.shoe!==false)[R.lK,R.rK].forEach(k=>k.children.forEach(c=>{if(c.isMesh&&(cosGeoKey(c)==='boot'||cosGeoKey(c)==='toe'))c.material=m;}));},
  sneakers(G,o){const {R,mat}=G,m=mat('leather',o.col||0xf2f2f2),a=mat('rubber',o.acc||'A');[R.lK,R.rK].forEach(k=>{k.children.forEach(c=>{if(!c.isMesh)return;const gk=cosGeoKey(c);if(gk==='boot')c.material=m;if(gk==='toe')c.material=a;});
      G.add(k,cg('cSnS',()=>new THREE.BoxGeometry(.148,.02,.18)),a,[0,-.47,.0]);});},
  sandals(G,o){const {R,mat,add}=G,s=mat('cloth','skin'),w=mat('leather',o.col||0x3a2a1a);[R.lK,R.rK].forEach(k=>{k.children.forEach(c=>{if(!c.isMesh)return;const gk=cosGeoKey(c);if(gk==='boot'||gk==='toe')c.material=s;});
      add(k,cg('cSdl',()=>new THREE.BoxGeometry(.15,.03,.31)),w,[0,-.5,.05]);add(k,cg('cSdS',()=>new THREE.TorusGeometry(.07,.01,6,16,Math.PI)),w,[0,-.47,.1],[0,0,0],[1,.6,1]);});},
  wraps(G,o){// bandage / cloth wraps around forearms or shins
    const {R,mat,add}=G,m=mat(o.k||'cloth',o.col||0xe8e0cc),where=o.where||'arms';const segs=where==='arms'?[R.lE,R.rE]:[R.lK,R.rK];
    segs.forEach(e=>{for(let i=0;i<(o.n||5);i++)add(e,cg('cWr'+where,()=>new THREE.TorusGeometry(where==='arms'?.064:.08,.014,6,18)),m,[0,(where==='arms'?-.05:-.1)-i*.045,0],[Math.PI/2+(i%2?.18:-.18),0,0]);});},
  // hands
  gauntlets(G,o){const {R,mat,add,B}=G,m=mat(o.k||'metal',o.col||0x5a5e68);[R.lE,R.rE].forEach(e=>{add(e,cg('cGa'+(o.big?1:0),()=>new THREE.CylinderGeometry(o.big?.09:.074,o.big?.1:.066,o.big?.2:.16,18)),m,[0,-.2,0],null,[B,1,B]);
      if(o.spikes)for(let i=0;i<3;i++)add(e,cg('cGs',()=>new THREE.ConeGeometry(.016,.07,6)),mat('metal',0xc8c8d0),[0,-.14-i*.045,-.08],[-1.57,0,0]);
      if(o.glow)add(e,cg('cGg',()=>new THREE.TorusGeometry(o.big?.093:.075,.008,6,20)),mat('glow',o.glow),[0,-.13,0],[Math.PI/2,0,0]);});},
  knuckles(G,o){const {R,mat,add}=G,m=mat('gold',o.col||0xc8a050);[R.lF,R.rF].forEach(f=>add(f,cg('cKn',()=>new THREE.BoxGeometry(.11,.03,.03)),m,[0,-.05,.06]));},
  // neck
  collar(G,o){const {R,mat,add}=G,m=mat(o.k||'cloth',o.col||'C',{side:1}),t=o.type||'high';
    if(t==='high'||t==='pop')add(R.neck,cg('cCo'+t,()=>new THREE.CylinderGeometry(t==='pop'?.135:.105,.1,t==='pop'?.12:.09,24,1,true,Math.PI*(t==='pop'?.34:.26),Math.PI*(t==='pop'?1.32:1.48))),m,[0,t==='pop'?.02:.015,-.012],[t==='pop'?.12:0,Math.PI,0]);
    if(t==='fur'||t==='puff')add(R.neck,cg('cCoF',()=>new THREE.TorusGeometry(.13,.05,10,24)),mat(t==='fur'?'fur':o.k||'cloth',o.col||'C'),[0,-.02,-.01],[Math.PI/2,0,0],[1.15,1,1]);
    if(t==='turtle')add(R.neck,cg('cCoT',()=>new THREE.CylinderGeometry(.085,.09,.1,20)),m,[0,.02,0]);
    if(t==='shirt'){[-1,1].forEach(s=>add(R.neck,cg('cCoS',()=>new THREE.BoxGeometry(.07,.04,.01)),m,[s*.05,-.02,.08],[.5,s*.4,s*.6]));}},
  scarf(G,o){const {R,mat,add}=G,m=mat(o.k||'knit',o.col||'A',{side:1});for(let i=0;i<(o.wraps||2);i++)add(R.neck,cg('cSc'+i,()=>new THREE.TorusGeometry(.1+i*.012,.035,10,24)),m,[0,-.02+i*.04,0],[Math.PI/2+(i?.15:-.1),0,0],[1.1,1,1]);
    const tails=[];const tl=o.len||.45;(o.tails||[[.06,1],[-.02,1]]).forEach(([x,back],i)=>{const p=new THREE.Group();p.position.set(x,-.02,back?-.12:.12);R.neck.add(p);
      add(p,cg('cScT'+tl,()=>{const g=new THREE.BoxGeometry(.075,tl,.018,1,6);g.translate(0,-tl/2,0);return g;}),m);tails.push([p,back,i]);});
    G.anim.push((sp,t)=>{tails.forEach(([p,back,i])=>{p.rotation.x=(back?1:-1)*(.1+Math.min(1.1,sp*.08))+Math.sin(t*5+i)*.06*(1+sp*.1);});});},
  tie(G,o){const {R,mat,add,BX}=G,m=mat(o.k||'silk',o.col||'A');if(o.bow){[-1,1].forEach(s=>add(R.neck,cg('cBow',()=>new THREE.ConeGeometry(.03,.06,4)),m,[s*.028,-.035,.085],[0,0,s*Math.PI/2]));return;}
    add(R.spine,cg('cTie',()=>{const g=new THREE.BoxGeometry(.045,.34,.012);g.translate(0,-.17,0);return g;}),m,[0,.64,.225*BX],[-.12,0,0]);},
  hood(G,o){const {R,mat,add}=G,m=mat(o.k||'cloth',o.col||'C',{side:1});if(o.up){add(R.head,cg('cHdU',()=>new THREE.SphereGeometry(.2,24,18,-Math.PI*.72,Math.PI*1.44,0,Math.PI*.78)),m,[0,.12,-.02],[0,-Math.PI/2,0],[1.12,1.1,1]);return;}   // the opening faces forward (it used to face the side and hide the face)
    add(R.neck,cg('cHdD',()=>new THREE.SphereGeometry(.17,20,14,0,Math.PI*2,Math.PI*.35,Math.PI*.4)),m,[0,-.02,-.1],[-.5,0,0],[1.1,.7,.9]);},
  // head
  headband(G,o){const {R,mat,add}=G,m=mat(o.k||'cloth',o.col||'A');add(R.head,cg('cHb',()=>new THREE.TorusGeometry(.158,.016,8,30)),m,[0,.19,0],[Math.PI/2-.12,0,0],[.98,1.07,1]);
    if(o.tails!==false){const p=new THREE.Group();p.position.set(0,.19,-.17);R.head.add(p);for(let i=0;i<2;i++)add(p,cg('cHbT',()=>{const g=new THREE.BoxGeometry(.03,.22,.006);g.translate(0,-.11,0);return g;}),m,[(i-.5)*.03,0,0],[.4,0,(i-.5)*.3]);
      G.anim.push((sp,t)=>{p.rotation.x=.3+Math.min(1,sp*.07)+Math.sin(t*6)*.05;});}
    if(o.plate)add(R.head,cg('cHbP',()=>new THREE.BoxGeometry(.09,.04,.01)),mat('metal',o.plate),[0,.2,.155],[-.12,0,0]);},
  goggles(G,o){const {R,mat,add}=G,fr=mat('rubber',o.frame||0x1a1a1e),ln=mat('glass',o.lens||'A',{op:.75}),y=o.forehead?.23:.135,tilt=o.forehead?-.5:0;
    [-1,1].forEach(s=>{add(R.head,cg('cGgF',()=>new THREE.CylinderGeometry(.032,.034,.03,18)),fr,[s*.052,y,.142+(o.forehead?-.02:0)],[Math.PI/2+tilt,0,0]);add(R.head,cg('cGgL',()=>new THREE.CircleGeometry(.027,18)),ln,[s*.052,y+(o.forehead?.008:0),.158+(o.forehead?-.026:0)],[tilt,0,0]);});
    add(R.head,cg('cGgS',()=>new THREE.TorusGeometry(.162,.009,6,30)),fr,[0,y,0],[Math.PI/2+tilt*.4,0,0],[1,1.06,1]);},
  shades(G,o){const {R,mat,add}=G,m=mat('glass',o.col||0x101014,{op:.9});add(R.head,cg('cSh'+(o.visor?1:0),()=>new THREE.SphereGeometry(.158,24,6,Math.PI*.18,Math.PI*.64,Math.PI*.44,Math.PI*(o.visor?.1:.08))),m,[0,.12,0],[0,0,0],[.98,1.1,1.07]);
    if(o.glow)add(R.head,cg('cShG',()=>new THREE.SphereGeometry(.16,24,4,Math.PI*.2,Math.PI*.6,Math.PI*.47,Math.PI*.02)),mat('glow',o.glow),[0,.12,0],null,[.98,1.1,1.07]);},
  mask(G,o){// lower-face mask (cloth / respirator / surgical)
    const {R,mat,add}=G,m=mat(o.k||'cloth',o.col||0x1a1a1e,{side:1});add(R.head,cg('cMk',()=>new THREE.SphereGeometry(.156,24,12,Math.PI*.12,Math.PI*.76,Math.PI*.5,Math.PI*.34)),m,[0,.12,.006],null,[.99,1.13,1.08]);
    if(o.filters)[-1,1].forEach(s=>add(R.head,cg('cMkF',()=>new THREE.CylinderGeometry(.03,.034,.04,16)),mat('rubber',o.filters),[s*.07,.02,.13],[Math.PI/2,0,s*.5]));
    if(o.loops)[-1,1].forEach(s=>add(R.head,cg('cMkL',()=>new THREE.TorusGeometry(.03,.004,4,12)),m,[s*.14,.1,.02],[0,Math.PI/2,0]));},
  eyemask(G,o){const {R,mat,add}=G;add(R.head,cg('cEm',()=>new THREE.SphereGeometry(.158,24,6,Math.PI*.14,Math.PI*.72,Math.PI*.4,Math.PI*.14)),mat(o.k||'cloth',o.col||0x101014,{side:1}),[0,.12,.002],null,[.99,1.11,1.08]);},
  cap(G,o){const {R,mat,add}=G,m=mat(o.k||'cloth',o.col||'C');add(R.head,cg('cCp',()=>new THREE.SphereGeometry(.168,24,12,0,Math.PI*2,0,Math.PI*.42)),m,[0,.15,-.005],[o.back?.12:-.1,0,0],[1,1.02,1.06]);
    add(R.head,cg('cCpB',()=>new THREE.CylinderGeometry(.12,.13,.012,20,1,false,-Math.PI*.4,Math.PI*.8)),mat(o.k||'cloth',o.brim||o.col||'C'),o.back?[0,.205,-.14]:[0,.205,.14],[o.back?.15:-.15,o.back?Math.PI:0,0],[1,1,.9]);},
  hat(G,o){const {R,mat,add}=G,m=mat(o.k||'cloth',o.col||0x1a1a1e);add(R.head,cg('cHtB'+(o.brim||.28),()=>new THREE.CylinderGeometry(o.brim||.28,o.brim||.28,.012,28)),m,[0,.24,0],[o.tilt||-.08,0,0]);
    add(R.head,cg('cHtC'+(o.h||.12),()=>new THREE.CylinderGeometry(o.top||.13,.15,o.h||.12,24)),m,[0,.24+(o.h||.12)/2,0],[o.tilt||-.08,0,0]);
    if(o.band)add(R.head,cg('cHtR',()=>new THREE.CylinderGeometry(.152,.152,.03,24,1,true)),mat('silk',o.band),[0,.265,0],[o.tilt||-.08,0,0]);},
  hardhat(G,o){const {R,mat,add}=G,m=mat('plastic',o.col||'C');add(R.head,cg('cHh',()=>new THREE.SphereGeometry(.175,24,14,0,Math.PI*2,0,Math.PI*.5)),m,[0,.17,0],null,[1,.95,1.08]);
    add(R.head,cg('cHhB',()=>new THREE.CylinderGeometry(.205,.205,.012,24)),m,[0,.17,.01],[-.05,0,0],[1,1,1.12]);add(R.head,cg('cHhR',()=>new THREE.BoxGeometry(.03,.03,.3)),m,[0,.34,0]);},
  beanie(G,o){const {R,mat,add}=G,m=mat('knit',o.col||'C');add(R.head,cg('cBn',()=>new THREE.SphereGeometry(.172,24,14,0,Math.PI*2,0,Math.PI*.46)),m,[0,.15,-.01],[-.15,0,0],[1,1.12,1.06]);
    add(R.head,cg('cBnR',()=>new THREE.TorusGeometry(.16,.02,8,28)),m,[0,.17,.0],[Math.PI/2-.15,0,0],[1,1.06,1]);},
  horns(G,o){const {R,mat,add}=G,m=mat(o.k||'bone',o.col||0x1a1214);[-1,1].forEach(s=>add(R.head,cg('cHn'+(o.len||.18),()=>new THREE.ConeGeometry(.03,o.len||.18,10)),m,[s*.09,.27,-.01],[-.3,0,-s*.45]));},
  circlet(G,o){const {R,mat,add}=G,m=mat('gold',o.col||0xd8b060);add(R.head,cg('cCi',()=>new THREE.TorusGeometry(.162,.009,6,30)),m,[0,.21,0],[Math.PI/2-.15,0,0],[.98,1.06,1]);
    if(o.gem)add(R.head,cg('cCiG',()=>new THREE.OctahedronGeometry(.022)),mat('glow',o.gem),[0,.22,.16],[0,0,0],[1,1.4,.6]);},
  headset(G,o){const {R,mat,add}=G,m=mat('plastic',o.col||0x1a1a20);add(R.head,cg('cHsB',()=>new THREE.TorusGeometry(.17,.01,6,24,Math.PI)),m,[0,.13,0],[0,Math.PI/2,0]);
    [-1,1].forEach(s=>add(R.head,cg('cHsE',()=>new THREE.CylinderGeometry(.05,.05,.035,18)),m,[s*.16,.12,0],[0,0,Math.PI/2]));
    if(o.mic)add(R.head,cg('cHsM',()=>new THREE.CylinderGeometry(.006,.006,.16,6)),m,[.13,.06,.09],[1.2,0,.5]);
    if(o.eye)add(R.head,cg('cHsY',()=>new THREE.CylinderGeometry(.03,.03,.04,14)),mat('glow',o.eye),[-.07,.14,.15],[Math.PI/2,0,0]);},
  earrings(G,o){const {R,mat,add}=G;[-1,1].forEach(s=>{if(o.one&&s<0)return;add(R.head,cg('cEr',()=>new THREE.TorusGeometry(.014,.004,6,12)),mat('gold',o.col||0xd8b060),[s*.142,.08,0],[0,Math.PI/2,0]);});},
  // torso extras
  belt(G,o){const {R,mat,add,B}=G,m=mat(o.k||'leather',o.col||0x1a1410);add(R.hips,cg('cBl',()=>new THREE.CylinderGeometry(.218,.222,o.w||.05,28,1,true)),m,[0,o.y!=null?o.y:.04,0],null,[B*1.02,1,.86*B]);
    if(o.buckle!==false)add(R.hips,cg('cBlB',()=>new THREE.BoxGeometry(.07,.05,.015)),mat(o.buckleK||'metal',o.buckle||0xb8b8c0),[0,o.y!=null?o.y:.04,.19*B]);
    (o.pouches||[]).forEach(a=>add(R.hips,cg('cBlP',()=>THREE.RoundedBoxGeometry?new THREE.RoundedBoxGeometry(.07,.08,.04,2,.012):new THREE.BoxGeometry(.07,.08,.04)),mat(o.pk||o.k||'leather',o.pcol||o.col||0x1a1410),[Math.sin(a)*.22*B,(o.y||.04)-.03,Math.cos(a)*.19*B],[0,a,0]));},
  sash(G,o){const {R,mat,add,B}=G,m=mat(o.k||'silk',o.col||'A',{side:1});add(R.hips,cg('cSs',()=>new THREE.CylinderGeometry(.226,.23,.09,28,1,true)),m,[0,.06,0],null,[B,1,.86*B]);
    const p=new THREE.Group();p.position.set(o.side||.14,.04,.17*B);R.hips.add(p);add(p,cg('cSsT',()=>{const g=new THREE.BoxGeometry(.07,.34,.012);g.translate(0,-.17,0);return g;}),m);
    G.anim.push((sp,t)=>{p.rotation.x=-.1-Math.min(.6,sp*.04)+Math.sin(t*4)*.05;});},
  strap(G,o){// a strap / bandolier diagonally across the chest (o.dir 1 or -1), optional ammo/vials
    const {R,mat,add,B,BX}=G,m=mat(o.k||'leather',o.col||0x2a1a10),d=o.dir||1;
    const grp=new THREE.Group();grp.position.set(0,.4,0);grp.rotation.z=d*.78;R.spine.add(grp);add(grp,cg('cSt',()=>new THREE.TorusGeometry(.33,.018,6,40)),m,[0,0,0],[Math.PI/2,0,0],[.96*B,.72*BX,1]);
    if(o.ammo||o.vials){const am=o.vials?mat('glass',o.vials,{op:.85}):mat('gold',o.ammo);for(let i=0;i<(o.n||7);i++){const a=-.9+i*.3;const s=add(grp,cg(o.vials?'cStV':'cStA',()=>new THREE.CylinderGeometry(o.vials?.018:.012,o.vials?.018:.012,o.vials?.07:.055,8)),am,[Math.sin(a)*.32*B,0,Math.cos(a)*.72*.32*BX*1.33],[Math.PI/2,0,0]);s.rotation.set(0,0,Math.PI/2);}}},
  harness(G,o){const {R,mat,add,B,BX}=G,m=mat(o.k||'leather',o.col||0x1a1410);[-1,1].forEach(s=>add(R.spine,cg('cHr',()=>new THREE.TorusGeometry(.2,.014,6,30)),m,[s*.1*B,.45,0],[0,Math.PI/2,0],[1,1.35,.95*BX]));
    add(R.spine,cg('cHrC',()=>new THREE.BoxGeometry(.24,.02,.01)),m,[0,.36,.21*BX]);if(o.ring)add(R.spine,cg('cHrR',()=>new THREE.TorusGeometry(.03,.008,6,14)),mat('metal',0xb0b0b8),[0,.36,.222*BX]);},
  apron(G,o){const {R,mat,add,BX}=G,m=mat(o.k||'leather',o.col||0x3a2a1a,{side:1});const L=o.len||.95;
    add(R.spine,cg('cAp'+L,()=>{const g=new THREE.CylinderGeometry(.24,.3,L,16,6,true,-.9,1.8);g.translate(0,-L/2,0);return g;}),m,[0,.6,.005],null,[1,1,.95*BX]);
    if(o.ties)add(R.spine,cg('cApT',()=>new THREE.TorusGeometry(.255,.01,6,30)),m,[0,.15,0],[Math.PI/2,0,0],[1,.75*BX,1]);},
  tabard(G,o){// front + back cloth panels hanging from the belt
    const {R,mat,add,B}=G,m=mat(o.k||'cloth',o.col||'C',{side:1}),L=o.len||.55,w=o.w||.22;const mk=()=>cg('cTb'+L+w,()=>{const g=new THREE.BoxGeometry(w,L,.012);g.translate(0,-L/2,0);return g;});
    const f=new THREE.Group();f.position.set(0,.03,.2*B);R.hips.add(f);add(f,mk(),m);const bk=new THREE.Group();bk.position.set(0,.03,-.18*B);R.hips.add(bk);add(bk,mk(),m);
    if(o.emb)add(f,new THREE.PlaneGeometry(w*.7,w*.7),new THREE.MeshBasicMaterial({map:emblemTex(o.emb,G.tok(o.embCol||'A')),transparent:true,depthWrite:false}),[0,-L*.35,.008]);
    G.anim.push(sp=>{const lx=R.lH.rotation.x,rx=R.rH.rotation.x;f.rotation.x=Math.min(lx,rx,0)*.9-Math.min(.3,sp*.02);bk.rotation.x=Math.max(lx,rx,0)*.9+Math.min(.6,sp*.04);});},
  chestplate(G,o){const {R,mat,add,B,BX}=G,m=mat(o.k||'metal',o.col||0x5a5e68);add(R.spine,lathe('plate',PLATE,40,-Math.PI*.55,Math.PI*1.1),m,[0,0,0],null,[1.08*B,1,.8*BX]);
    if(o.emb)add(R.spine,new THREE.PlaneGeometry(.14,.14),new THREE.MeshBasicMaterial({map:emblemTex(o.emb,G.tok(o.embCol||'A')),transparent:true,depthWrite:false}),[0,.48,.252*BX]);},
  pauldrons(G,o){const {R,mat,add,B}=G,m=mat(o.k||'metal',o.col||0x5a5e68);[R.lS,R.rS].forEach((s,i)=>{if(o.one&&i!==(o.one==='r'?1:0))return;add(s,cg('cPd'+(o.big?1:0),()=>new THREE.SphereGeometry(o.big?.15:.125,20,12,0,Math.PI*2,0,Math.PI*.5)),m,[0,.04,0],[0,0,(i?-1:1)*-.2],[1.1*B,.75,1.05*B]);
      if(o.spikes)for(let k=0;k<(o.spikes|0||2);k++)add(s,cg('cPdS',()=>new THREE.ConeGeometry(.022,.1,6)),mat('metal',0xc8c8d0),[(k-.5)*.06,.13,0],[0,0,(i?1:-1)*.25]);
      if(o.trim)add(s,cg('cPdT'+(o.big?1:0),()=>new THREE.TorusGeometry(o.big?.15:.125,.01,6,24)),mat('cloth',o.trim),[0,.04,0],[Math.PI/2,0,0],[1.1*B,1.05*B,1]);});},
  backpack(G,o){const {R,mat,add,BX}=G,m=mat(o.k||'cloth',o.col||0x2a2c30);add(R.spine,cg('cBp',()=>THREE.RoundedBoxGeometry?new THREE.RoundedBoxGeometry(.3,.32,.14,3,.04):new THREE.BoxGeometry(.3,.32,.14)),m,[0,.42,-.25*BX]);
    if(o.glow)add(R.spine,cg('cBpG',()=>new THREE.BoxGeometry(.22,.03,.01)),mat('glow',o.glow),[0,.48,-.325*BX]);if(o.straps!==false)COS_PARTS.harness(G,{col:o.strapCol||0x1a1a1e});},
  tanks(G,o){const {R,mat,add,BX}=G,m=mat(o.k||'metal',o.col||0xb0b4bc);[-1,1].forEach(s=>{add(R.spine,cg('cTk',()=>new THREE.CylinderGeometry(.06,.06,.36,16)),m,[s*.08,.42,-.26*BX]);add(R.spine,cg('cTkC',()=>new THREE.SphereGeometry(.06,14,8,0,Math.PI*2,0,Math.PI/2)),m,[s*.08,.6,-.26*BX]);
      if(o.glow)add(R.spine,cg('cTkG',()=>new THREE.TorusGeometry(.062,.008,6,18)),mat('glow',o.glow),[s*.08,.42,-.26*BX],[Math.PI/2,0,0]);});
    if(o.hose){const cur=new THREE.CatmullRomCurve3([new V3(.08,.25,-.26*BX),new V3(.26,.2,-.15),new V3(.33,.4,-.02)]);add(R.spine,new THREE.TubeGeometry(cur,12,.014,6),mat('rubber',o.hose));}},
  pouches(G,o){const {R,mat,add}=G,m=mat(o.k||'cloth',o.col||0x3a3a2a);[R.lH,R.rH].forEach((hp,i)=>{if(o.one&&i)return;add(hp,cg('cPo',()=>THREE.RoundedBoxGeometry?new THREE.RoundedBoxGeometry(.06,.1,.09,2,.015):new THREE.BoxGeometry(.06,.1,.09)),m,[(i?-1:1)*.11,-.2,0]);});},
  patch(G,o){// an emblem decal: where 'chest','back','arm'
    const {R,add,BX}=G,M=new THREE.MeshBasicMaterial({map:emblemTex(o.emb||'star',G.tok(o.col||'A')),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
    const w=o.where||'chest',s=o.size||.12;if(w==='chest')add(R.spine,new THREE.PlaneGeometry(s,s),M,[o.x||0,o.y||.47,.268*BX+(o.z||0)],[-.12,0,0]);
    else if(w==='back')add(R.spine,new THREE.PlaneGeometry(s*1.6,s*1.6),M,[0,.42,-.25*BX],[0,Math.PI,0]);else add(o.side==='r'?R.rS:R.lS,new THREE.PlaneGeometry(s*.7,s*.7),M,[(o.side==='r'?-1:1)*.08,-.1,0],[0,(o.side==='r'?-1:1)*Math.PI/2,0]);},
  stripes(G,o){// rings around sleeves / legs
    const {R,mat,add}=G,m=mat(o.k||'cloth',o.col||'A');(o.where==='legs'?[R.lK,R.rK]:[R.lE,R.rE]).forEach(e=>{for(let i=0;i<(o.n||2);i++)add(e,cg('cSr'+(o.where||'a'),()=>new THREE.TorusGeometry(o.where==='legs'?.08:.072,.008,6,20)),m,[0,(o.y||-.08)-i*.04,0],[Math.PI/2,0,0]);});},
  chain(G,o){const {R,mat,add,BX}=G,m=mat('gold',o.col||0xc8c8d0);const n=o.n||9;for(let k=0;k<n;k++){const a=(k-(n-1)/2)*(o.spread||.17);const l=add(o.on==='hips'?R.hips:R.spine,cg('cChL',()=>new THREE.TorusGeometry(.02,.006,6,12)),m,
      o.on==='hips'?[Math.sin(a)*.24,-.02-Math.cos(a)*.05+.05,Math.cos(a)*.19]:[Math.sin(a)*.2,.56-Math.cos(a)*.08+.08,.222*BX]);l.rotation.y=k%2?Math.PI/2:0;}},
  cape(G,o){const {R,mat}=G,m=mat(o.k||'cloth',o.col||'C',{side:1});const c=makeCloth(o.w||.62,o.len||1.2,6,16,m,o.amp||.75);c.mesh.position.set(0,o.y||.62,-(o.z||.2));c.mesh.userData.cos=1;R.spine.add(c.mesh);R.cloth=c;
    if(o.inner){const mi=mat(o.ik||'silk',o.inner,{side:1});mi.side=THREE.BackSide;const ci=new THREE.Mesh(c.mesh.geometry,mi);ci.userData.cos=1;c.mesh.add(ci);}},
  halfcape(G,o){// a short cape over one shoulder
    const {R,mat,add}=G,m=mat(o.k||'cloth',o.col||'C',{side:1}),sh=o.side==='r'?R.rS:R.lS;const p=new THREE.Group();p.position.set(0,.08,-.02);sh.add(p);
    add(p,cg('cHc',()=>{const g=new THREE.CylinderGeometry(.14,.24,.5,14,3,true,-Math.PI*.1,Math.PI*1.2);g.translate(0,-.25,0);return g;}),m,null,[0,o.side==='r'?Math.PI:0,0]);
    G.anim.push((sp,t)=>{p.rotation.x=Math.min(.7,sp*.05)+Math.sin(t*3)*.03;});},
  robe(G,o){// a long robe: jacket + coat to the ankles, crossed at the front
    COS_PARTS.jacket(G,Object.assign({open:false,zip:false,len:'hip'},o));COS_PARTS.coat(G,Object.assign({len:o.len||.95,open:false,flare:.38},o));
    const {R,mat,add,B,BX}=G,m=mat(o.k||'cloth',o.cross||o.col||'C');[-1,1].forEach(s=>add(R.spine,cg('cRbX',()=>new THREE.BoxGeometry(.035,.5,.012)),m,[s*.05,.4,.235*BX],[-.1,0,s*.38]));},
  kimono(G,o){// crossed-front top (wrap) with wide sleeves
    const {R,mat,add,B,BX}=G,m=mat(o.k||'cloth',o.col||'C',{side:1});COS_PARTS.jacket(G,{col:o.col,k:o.k,open:false,zip:false,len:'hip',sleeves:'short'});
    [[R.lS,R.lE],[R.rS,R.rE]].forEach(([s,e])=>add(s,cg('cKmS',()=>{const g=new THREE.CylinderGeometry(.09,.16,.34,14,1,true);g.translate(0,-.2,0);return g;}),m,null,null,[B,1,B]));
    const tm=mat(o.k||'cloth',o.trim||'A');add(R.spine,cg('cKmX',()=>new THREE.BoxGeometry(.04,.46,.012)),tm,[.06,.42,.236*BX],[-.1,0,.42]);add(R.spine,cg('cKmX',()=>new THREE.BoxGeometry(.04,.46,.012)),tm,[-.05,.4,.238*BX],[-.1,0,-.42]);},
  hoodiepocket(G,o){const {R,mat,add,BX}=G;add(R.spine,cg('cHp',()=>new THREE.BoxGeometry(.2,.09,.015)),mat(o.k||'cloth',o.col||'C'),[0,.16,.205*BX],[-.2,0,0]);},
  buttons(G,o){const {R,mat,add,BX}=G,m=mat('gold',o.col||0xd8b060);for(let i=0;i<(o.n||4);i++)[-1,1].forEach(s=>{if(!o.double&&s<0)return;add(R.spine,cg('cBu',()=>new THREE.SphereGeometry(.012,8,6)),m,[(o.double?s*.06:0),.2+i*.1,.235*BX+(i>2?.01:0)]);});},
  epaulettes(G,o){const {R,mat,add}=G,m=mat('gold',o.col||0xd8b060);[R.lS,R.rS].forEach((s,i)=>{add(s,cg('cEp',()=>new THREE.CylinderGeometry(.09,.09,.02,18)),m,[0,.09,0],[0,0,(i?1:-1)*.15]);
      for(let k=0;k<8;k++){const a=k/8*Math.PI-Math.PI/2;add(s,cg('cEpF',()=>new THREE.CylinderGeometry(.006,.006,.06,4)),m,[Math.cos(a)*.085*(i?-1:1)*0+(i?-1:1)*.08,.06,Math.sin(a)*.08]);}});},
  aiguillette(G,o){const {R,mat,add,BX}=G;add(R.spine,cg('cAg',()=>new THREE.TorusGeometry(.12,.01,6,20,Math.PI)),mat('gold',o.col||0xd8b060),[.12,.45,.22*BX],[0,0,-1.9]);},
  vents(G,o){const {R,mat,add,BX}=G,hot=mat('glow',o.col||'A');[-1,1].forEach(s=>{for(let k=0;k<3;k++)add(R.spine,cg('cVn',()=>new THREE.BoxGeometry(.05,.012,.02)),hot,[s*.1,.5-k*.035,-.23*BX]);});},
  piping(G,o){// glowing seams down the jacket and sleeves
    const {R,mat,add,BX}=G,m=mat('glow',o.col||'A',{e:o.e||1.4});[-1,1].forEach(s=>add(R.spine,cg('cPp',()=>new THREE.BoxGeometry(.008,.5,.008)),m,[s*.12,.34,.226*BX],[-.1,0,s*.12]));
    [R.lS,R.rS,R.lE,R.rE].forEach(b=>add(b,cg('cPpA',()=>new THREE.BoxGeometry(.006,.26,.006)),m,[0,-.14,.075]));},
  spikes(G,o){const {R,mat,add,BX}=G,m=mat('metal',o.col||0xc8c8d0);for(let i=0;i<(o.n||5);i++)add(R.spine,cg('cSp',()=>new THREE.ConeGeometry(.02,.08,6)),m,[(i-(o.n||5)/2+.5)*.07,.6,-.18*BX],[-1.9,0,0]);
    if(o.shoulders)[R.lS,R.rS].forEach((s,i)=>{for(let k=0;k<3;k++)add(s,cg('cSp',()=>new THREE.ConeGeometry(.02,.08,6)),m,[(k-1)*.05,.11,0],[0,0,(i?1:-1)*.2]);});},
  tassets(G,o){const {R,mat,add,B}=G,m=mat(o.k||'metal',o.col||0x5a5e68);for(let i=0;i<(o.n||6);i++){const a=(i/(o.n||6))*6.283;add(R.hips,cg('cTs',()=>{const g=new THREE.BoxGeometry(.12,.18,.012);g.translate(0,-.09,0);return g;}),m,[Math.sin(a)*.24*B,0,Math.cos(a)*.2*B],[.18,a,0]);}},
  lantern(G,o){const {R,mat,add}=G;add(R.hips,cg('cLnF',()=>new THREE.CylinderGeometry(.04,.045,.1,8)),mat('metal',0x2a2a30),[-.24,-.08,.05]);add(R.hips,cg('cLnG',()=>new THREE.CylinderGeometry(.03,.03,.07,8)),mat('glow',o.col||'A',{e:2.4}),[-.24,-.08,.05]);},
  holster(G,o){const {R,mat,add}=G;add(o.side==='r'?R.rH:R.lH,cg('cHl',()=>new THREE.BoxGeometry(.05,.16,.1)),mat('leather',o.col||0x1a1410),[(o.side==='r'?-1:1)*.11,-.14,0]);},
  sheathback(G,o){const {R,mat,add,BX}=G;add(R.spine,cg('cShB',()=>new THREE.CylinderGeometry(.03,.035,.9,10)),mat('leather',o.col||0x1a0a0a),[0,.35,-.24*BX],[0,0,.7]);},
  number(G,o){const {R,add,BX}=G;const [c,g]=cv(128,128);g.fillStyle='#'+new THREE.Color(G.tok(o.col||'A')).getHexString();g.font='bold 96px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(String(o.n||1),64,68);
    add(R.spine,new THREE.PlaneGeometry(.18,.18),new THREE.MeshBasicMaterial({map:tex(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),[0,.42,-.255*BX],[0,Math.PI,0]);},
  furtrim(G,o){const {R,mat,add,B}=G;add(R.spine,cg('cFt',()=>new THREE.TorusGeometry(.268,.03,8,36)),mat('fur',o.col||0xe8e0d0),[0,-.15,0],[Math.PI/2,0,0],[B,.72,1]);},
  tag(G,o){// paper talismans / tags hanging from the belt
    const {R,mat,add,B}=G,m=mat('cloth',o.col||0xf2ead0,{side:1});for(let k=0;k<(o.n||5);k++){const a=(k-(o.n||5)/2+.5)*.45+(o.off||0);add(R.hips,cg('cTg',()=>new THREE.PlaneGeometry(.045,.13)),m,[Math.sin(a)*.235*B,-.04,Math.cos(a)*.2*B],[0,a,0]);}},
  shoulderwrap(G,o){// a cloth draped from one shoulder across the body
    const {R,mat,add,B,BX}=G,m=mat(o.k||'cloth',o.col||'A',{side:1});const g=new THREE.Group();g.position.set(0,.36,0);g.rotation.z=(o.dir||1)*.65;R.spine.add(g);
    add(g,cg('cSw',()=>new THREE.CylinderGeometry(.33,.33,.13,32,1,true)),m,null,null,[.92*B,1,.72*BX]);},
  bracers(G,o){const {R,mat,add,B}=G,m=mat(o.k||'leather',o.col||0x2a1a10);[R.lE,R.rE].forEach(e=>{add(e,cg('cBr',()=>new THREE.CylinderGeometry(.07,.064,.14,18)),m,[0,-.16,0],null,[B,1,B]);
    if(o.lace)for(let i=0;i<3;i++)add(e,cg('cBrL',()=>new THREE.BoxGeometry(.04,.006,.006)),mat('cloth',o.lace),[0,-.12-i*.035,.07]);});},
  badge(G,o){const {R,mat,add,BX}=G;add(R.spine,cg('cBg',()=>new THREE.CylinderGeometry(.03,.03,.008,6)),mat('gold',o.col||0xd8b060),[o.x||.12,.5,.248*BX],[Math.PI/2,0,0]);},
  shirttails(G,o){const {R,mat,add,B}=G;COS_PARTS.skirt(G,{col:o.col,len:.12,flare:.26,k:'cloth'});},
  bones(G,o){// bone plates / ribs worn on the outside
    const {R,mat,add,BX}=G,m=mat('bone',o.col||0xe8dcc0);for(let i=0;i<4;i++)[-1,1].forEach(s=>add(R.spine,cg('cRb',()=>new THREE.TorusGeometry(.12,.016,6,12,Math.PI*.7)),m,[s*.03,.34+i*.06,.2*BX],[0,s>0?0:Math.PI,s>0?-.3:.3]));
    if(o.spine)for(let i=0;i<6;i++)add(R.spine,cg('cVt',()=>new THREE.SphereGeometry(.03,10,8)),m,[0,.15+i*.08,-.2*BX],null,[1.4,.8,1]);},
};

/* ---------- every fighter's outfit ---------- */
const DK=0x1a1a1e,WHT=0xf2f2ee;
const COS={
  // CINDER — smokejumper: charred leather jacket with ember seams, cargo pants, buckled boots, smoke goggles
  cinder:{hideDecor:1,base:{top:0x3a1a10,legs:0x3a3630,shoe:0x1a1410,hands:DK,fingerless:1},parts:[['jacket',{col:0x2a2420,k:'leather',open:1,collar:'pop',trim:'C'}],['piping',{col:'C'}],['vents',{col:'A'}],
    ['belt',{pouches:[.9,-.9,2.6]}],['boots',{h:.26,buckles:1,col:0x1a1410}],['goggles',{forehead:1,lens:'C'}],['kneepads',{col:0x2a2420,k:'leather'}]]},
  // RIPTIDE — deep-water diver: wetsuit with glowing panels, rubber fin gauntlets, dive goggles
  riptide:{hideDecor:1,base:{top:0x0e1a2a,topK:'rubber',legs:0x0e1a2a,legK:'rubber',shoe:0x0e1a2a,shoeK:'rubber',hands:0x0e1a2a,handK:'rubber'},parts:[['jacket',{col:0x0e1a2a,k:'rubber',collar:'turtle',zipCol:'A'}],['piping',{col:'C'}],
    ['legstripe',{col:'C'}],['gauntlets',{k:'rubber',col:'C',glow:'A'}],['boots',{k:'rubber',col:0x0e1a2a,h:.16,cuff:'C',cuffK:'rubber'}],['goggles',{forehead:1,lens:'A'}],['belt',{k:'rubber',col:0x1a2a3a,buckle:'A'}]]},
  // GALE — windrunner: sleeveless tunic, long trailing scarf, sash, wide trousers, wrapped arms and shins
  gale:{hideDecor:1,base:{top:0xe8e4f4,sleeve:'none',legs:0x3a2e5a,legK:'cloth',shoe:0xd8d0ec,shoeK:'cloth'},parts:[['vest',{col:0x3a2e5a,grow:1.06,trim:'C'}],['scarf',{col:0xf2f0fa,k:'silk',len:.78,wraps:2,tails:[[.07,1],[-.05,1]]}],
    ['sash',{col:'C'}],['hakama',{col:0xb8a8e0,waist:false}],['wraps',{col:0xd8d0ec,n:5}],['wraps',{where:'legs',col:0xd8d0ec,n:4}]]},
  // NITRO — demolition crew: hi-vis vest over a work shirt, padded blast mitts, ear defenders, canister bandolier
  nitro:{hideDecor:1,base:{top:0x2a2a2e,legs:0x4a4030,shoe:0x3a2a1a,hands:0x2a2a2e,handK:'rubber'},parts:[['jacket',{col:0x2a2a2e,sleeves:'rolled',zip:false,collar:'shirt'}],['vest',{col:0xffa820,k:'rubber',grow:1.15}],['bands',{col:0xd8d8dc,y:[.22,.36]}],
    ['gauntlets',{big:1,k:'rubber',col:0x2a2a2e,glow:'C'}],['headset',{col:0xffa820}],['kneepads',{}],['boots',{h:.22,col:0x3a2a1a,cuff:0xffa820}],['strap',{dir:-1,ammo:0xc85020,n:6,col:0x2a2a2e}]]},
  // TITAN — the champion: white entrance coat with blue trim, sleeveless top, gold title belt, taped wrists
  titan:{hideDecor:1,base:{top:'C',topK:'knit',sleeve:'none',legs:0x1a2a4a,shoe:'C'},parts:[['jacket',{open:1,col:0xf4f4f8,k:'silk',trim:'C',collar:'high'}],['coat',{col:0xf4f4f8,k:'silk',len:.7,trim:'C'}],
    ['belt',{w:.1,k:'gold',col:0xc8a050,buckle:0xffe08a,buckleK:'gold'}],['wraps',{col:WHT,n:3}],['boots',{col:'C',h:.3,cuff:0xf4f4f8}],['patch',{where:'back',emb:'star',col:'A'}]]},
  // VOLTA — punk lineworker: studded leather vest, insulated rubber gloves, battery pack, ripped jeans
  volta:{hideDecor:1,base:{top:0x2a2a2e,sleeve:'short',legs:0x2a3a5a,shoe:DK,hands:'C',handK:'rubber'},parts:[['vest',{col:0x141418,k:'leather',grow:1.07}],['spikes',{shoulders:1,n:0}],['gauntlets',{k:'rubber',col:'C'}],
    ['backpack',{col:0x2a2a2e,glow:'C',strapCol:0x141418}],['tanks',{col:0x3a3a40,glow:'C',hose:0x141418}],['boots',{h:.2,col:DK}],['goggles',{forehead:1,lens:'C'}],['chain',{on:'hips',n:7}]]},
  // UMBRA — night stalker: long tattered leather coat with a dark fur collar, clawed gloves
  umbra:{hideDecor:1,keepDecor:o=>false,base:{top:0x1a1426,legs:0x14101e,shoe:0x0e0c14,hands:0x0e0c14},parts:[['jacket',{col:0x1a1426,k:'leather',open:1,collar:'fur',collarCol:0x2a2236}],['coat',{col:0x1a1426,k:'leather',len:.92,flare:.4,trim:'C'}],
    ['gauntlets',{k:'leather',col:0x0e0c14,spikes:1}],['boots',{h:.3,col:0x0e0c14}],['belt',{col:0x0e0c14,buckle:'A'}]]},
  // DRIFT — orbital engineer: padded flight suit, harness, small air tanks, mission patches, headset
  drift:{base:{top:0xe8e4f8,topK:'quilt',legs:0xe8e4f8,legK:'quilt',shoe:0xf2f2f6,shoeK:'rubber',hands:0xf2f2f2,handK:'rubber'},parts:[['jacket',{col:0xe8e4f8,k:'quilt',zipCol:'C',collar:'turtle'}],['harness',{col:0x5a4a7a,ring:1}],
    ['tanks',{col:0xf0f0f4,glow:'C'}],['patch',{where:'arm',emb:'orbit',col:'C'}],['patch',{where:'chest',emb:'orbit',col:'C',x:-.1,size:.08}],['boots',{col:0xf2f2f6,h:.22,k:'rubber',cuff:'C'}],['headset',{mic:1,col:0xf2f2f2}],['legstripe',{col:'C'}]]},
  // BASTION — riot breaker: layered heavy plates, tassets, greaves, big gauntlets
  bastion:{base:{top:0x3a3a40,topK:'knit',sleeve:'none',legs:0x2a2a30,shoe:0x1a1a1e},parts:[['chestplate',{col:0x4a4e56,emb:'shield',embCol:'C'}],['pauldrons',{big:1,trim:'C',col:0x4a4e56}],['tassets',{col:0x4a4e56}],
    ['greaves',{col:0x4a4e56}],['gauntlets',{big:1,col:0x4a4e56}],['belt',{col:0x1a1a1e,w:.07}]]},
  // QUILL — crystal-feather aviator: cropped leather flight jacket, high boots, feather earrings
  quill:{base:{top:0xf2e8ec,legs:0x1a1a22,shoe:0x1a1a22,hands:0x1a1a22,fingerless:1},parts:[['jacket',{k:'leather',col:0x2a1e26,open:1,len:'waist',collar:'high',trim:'C'}],['boots',{h:.32,cuff:'C',col:0x1a1a22}],
    ['earrings',{col:'C'}],['belt',{col:'C',k:'leather',buckle:'A'}],['scarf',{col:'C',k:'silk',len:.32,wraps:1,tails:[[.06,1]]}]]},
  // VOID — cosmic monk: long navy robe with a crossed front, sash, gemmed circlet, wrapped forearms (keeps his star cloak)
  void:{keepCape:1,hideDecor:1,keepDecor:(o,bn,R)=>false,base:{top:0x10142a,legs:0x10142a,shoe:0x2a2a3a,shoeK:'cloth'},parts:[['robe',{col:0x10142a,k:'silk',cross:'C',len:.95}],['sash',{col:'C'}],['circlet',{gem:'A'}],['wraps',{col:0x2a3050,n:5}],['sandals',{col:0x2a2a3a}]]},
  // RONIN — wandering swordsman: wrap-front kimono, wide hakama, sash, headband, sandals
  ronin:{hideDecor:1,base:{top:0x2a1618,legs:0x16161e,legK:'cloth'},parts:[['kimono',{col:0x2a1618,trim:'C'}],['hakama',{col:0x16161e}],['sash',{col:'C'}],['sandals',{}],['headband',{col:'C'}],['wraps',{col:0xe8e0cc,n:3}],['sheathback',{}]]},
  // QUAKE — quarry foreman: flannel shirt with rolled sleeves, denim overalls, tool belt, hard hat, work boots (keeps his rock shoulders)
  quake:{base:{top:0x8a3a2a,legs:0x3a4a5a,shoe:0x5a3a1a,hands:0x8a6a3a},parts:[['jacket',{col:0x8a3a2a,sleeves:'rolled',zip:false,collar:'shirt',len:'waist'}],['bib',{col:0x3a4a5a}],['belt',{col:0x5a3a1a,pouches:[1,-1,2.2,-2.2]}],
    ['boots',{h:.22,col:0x5a3a1a,cuff:0x3a2a1a}],['hardhat',{col:'C'}]]},
  // MARROW — the anatomist: long dark coat with a high collar, stained butcher's apron, bone shoulder plates, rubber gloves
  marrow:{hideDecor:1,base:{top:0x2a0e14,legs:0x14080c,shoe:0x0e0608,hands:DK,handK:'rubber'},parts:[['jacket',{col:0x1a0a10,k:'leather',open:1,collar:'high'}],['coat',{col:0x1a0a10,k:'leather',len:.85,trim:'C'}],
    ['apron',{col:0x4a2a22,len:.82,ties:1}],['pauldrons',{k:'bone',col:0xe8dcc0,spikes:2}],['boots',{h:.26,col:0x0e0608}],['bones',{}]]},
  // ENTROPY — ash vagrant: frayed hooded long coat, worn scarf, bandaged hands, faint cracks glowing at the seams
  entropy:{hideDecor:1,base:{top:0x3a3436,legs:0x2a2a30,shoe:0x3a3434,hands:0x8a8278,fingerless:1},parts:[['jacket',{col:0x2e2a32,open:1}],['coat',{col:0x2e2a32,len:.82,flare:.42}],['hood',{col:0x2e2a32}],
    ['scarf',{col:0x6a5a5a,k:'cloth',len:.35,wraps:1}],['wraps',{col:0x8a8278,n:4}],['boots',{h:.2,col:0x3a3434}],['piping',{col:'A',e:.6}]]},
  // SOVEREIGN — the crime lord: three-piece suit, coat over the shoulders, silk tie, gold chain, leather gloves
  sovereign:{hideDecor:1,base:{top:0xe8e4f0,legs:0x14121a,legK:'cloth',shoe:0x0a0a0c,hands:DK},parts:[['vest',{col:0x2a2236,k:'silk'}],['tie',{col:'C'}],['jacket',{col:0x14121a,k:'silk',open:1,gap:.34,collar:'high'}],
    ['coat',{col:0x0e0c14,k:'silk',len:.92,trim:'C'}],['chain',{}],['buttons',{n:3,col:0xd8b060}]]},
  // STROBE — track sprinter: zip track jacket with sleeve stripes, striped track pants, neon trainers, sweatband
  strobe:{hideDecor:1,base:{top:0x14262a,legs:0x1a2a2a,legK:'cloth',shoe:WHT},parts:[['jacket',{col:0x14262a,zipCol:'C',collar:'turtle'}],['stripes',{col:'C',n:2}],['legstripe',{col:'C'}],['sneakers',{col:WHT,acc:'C'}],
    ['headband',{col:'C',tails:false}],['wristbands',{col:'C'}],['number',{n:7,col:'C'}]]},
  // PYRE — the lamplighter: long dark duster with blue-glowing seams, a blue lantern at the hip, tall boots
  pyre:{hideDecor:1,base:{top:0x1a1c24,legs:0x14161e,shoe:0x0e0e12,hands:DK,fingerless:1},parts:[['jacket',{col:0x101218,k:'leather',open:1,collar:'high'}],['coat',{col:0x101218,k:'leather',len:.95}],['piping',{col:'A'}],
    ['lantern',{col:'C'}],['belt',{}],['boots',{h:.3,col:0x0e0e12}]]},
  // WARP — the concierge: waistcoat, bow tie, sleeve garters, sharp slacks, polished shoes
  warp:{hideDecor:1,base:{top:0xf2f0ea,legs:0x1a1a22,legK:'cloth',shoe:0x0a0a0c},parts:[['vest',{col:0x1e1838,k:'silk'}],['tie',{bow:1,col:'C'}],['stripes',{col:'C',n:1,y:-.02}],['buttons',{n:4,col:0xd8b060}],['collar',{type:'shirt',col:0xf2f0ea}],
    ['badge',{col:'C',x:-.12}]]},
  // HEX — hedge witch: short jacket, pleated skirt, striped stockings, talisman tags, a hooded cloak
  hex:{hideDecor:1,base:{top:0x1a2a1e,legs:0x0e1a12,legK:'knit',shoe:0x14141a},parts:[['jacket',{col:0x14201a,open:1,len:'waist',collar:'high'}],['skirt',{col:0x0e1a12,len:.32,pleats:1}],['tag',{n:6}],
    ['stripes',{where:'legs',col:'C',n:4,y:-.05}],['boots',{h:.3,col:0x14141a}],['cape',{col:0x0e1a12,len:1,w:.6,inner:'C'}],['hood',{col:0x0e1a12}]]},
  // SCATHE — street slasher: studded leather vest, spiked shoulders, chain belt, claw gloves, bandana mask
  scathe:{hideDecor:1,keepDecor:(o,bn,R)=>bn===R.rF||bn===R.lF,base:{top:0x3a1a1a,sleeve:'none',legs:0x1a1a20,shoe:DK},parts:[['vest',{col:0x1a1416,k:'leather',grow:1.06}],['spikes',{shoulders:1,n:0}],['chain',{on:'hips'}],['belt',{}],
    ['gauntlets',{k:'leather',col:0x1a1416,spikes:1}],['boots',{h:.26,buckles:1}],['mask',{col:'C'}],['kneepads',{col:0x1a1416,k:'leather'}]]},
  // SOLSTICE — frost & flame: high-collared fitted jacket with icy trim, a frost mantle on one shoulder, heat-glow bracer
  solstice:{base:{top:0x1a2236,legs:0x0e1220,shoe:0x0e1220},parts:[['jacket',{col:0x1a2236,collar:'high',trim:0xe8f4ff}],['halfcape',{side:'r',col:0xe8f4ff,k:'silk'}],['bracers',{col:0x2a1a1a}],
    ['belt',{col:0x0e1220}],['boots',{h:.28,col:0x0e1220,cuff:0xe8f4ff}]]},
  // PISTON — the racer: racing suit with stripes and patches, racing gloves (keeps his engine legs)
  piston:{base:{top:'C',legs:'C',legK:'cloth',shoe:0xf2f2f2,hands:0xf2f2f2},parts:[['jacket',{col:'C',collar:'turtle',zipCol:0xf2f2f2}],['legstripe',{col:0xf2f2f2}],['stripes',{col:0xf2f2f2,n:2}],
    ['patch',{where:'chest',emb:'gear',col:0xf2f2f2,x:.1,size:.09}],['patch',{where:'arm',emb:'gear',col:'A'}],['belt',{col:0x1a1a22}]]},
  // SNARE — night-shift investigator: long trench coat, turtleneck, glowing tinted shades, coiled binding cable
  snare:{hideDecor:1,base:{top:0x1a1a1e,legs:0x1a1a20,shoe:0x101012,hands:0x101012},parts:[['collar',{type:'turtle',col:0x1a1a1e}],['jacket',{col:0x2a2a30,open:1,collar:'pop'}],['coat',{col:0x2a2a30,len:.86}],
    ['belt',{col:0x101012,pouches:[2.2,-2.2]}],['ropecoil',{}],['shades',{glow:'C'}],['boots',{h:.2,col:0x101012}]]},
  // MARBLE — the dealer: waistcoat, bow tie, green eyeshade, sleeve garters (keeps his crystal marbles)
  marble:{base:{top:0xf2f0e8,legs:0x101014,legK:'cloth',shoe:0x0a0a0c},parts:[['vest',{col:0x1a1a14,k:'silk'}],['tie',{bow:1,col:'C'}],['stripes',{col:'C',n:1,y:-.02}],['visorcap',{}],['buttons',{n:4}],['collar',{type:'shirt',col:0xf2f0e8}]]},
  // LEGION — two of a kind: a hoodie and trousers split down the middle in two tones, mismatched trainers
  legion:{hideDecor:1,base:{top:0x2a2c34,legs:0x2a2c34,legsR:0xb8bcc8,shoe:0x2a2c34},parts:[['jacket',{split:[0x2a2c34,0xb8bcc8],zipCol:'A'}],['hood',{col:0x2a2c34}],['hoodiepocket',{col:0x2a2c34}],
    ['sneakers',{col:0xb8bcc8,acc:'A'}],['patch',{where:'chest',emb:'mirror',col:'A',x:.1,size:.08}]]},
  // RECOIL — recon sniper: high-collared field jacket, tactical vest, ammo bandolier, scope headset (keeps her rifle arm)
  recoil:{base:{top:0x2a2a30,legs:0x2a2620,shoe:0x14141a,hands:DK},parts:[['jacket',{col:0x3a3440,collar:'high'}],['vest',{col:0x2a2620,grow:1.15}],['strap',{dir:1,ammo:0xd8b060}],['belt',{pouches:[1,-1,2,-2]}],
    ['kneepads',{}],['boots',{h:.26,col:0x14141a}],['headset',{eye:'C',mic:1}],['hood',{col:0x3a3440}]]},
  // CRIMSON — red raincoat: glossy rubber raincoat, hood down, a bandolier of blood vials, platform boots
  crimson:{hideDecor:1,base:{top:0x1a1a1e,legs:0x1a1a1e,shoe:0x14141a},parts:[['jacket',{col:'C',k:'rubber',collar:'high',zipCol:DK}],['coat',{col:'C',k:'rubber',len:.55,open:false}],['hood',{col:'C',k:'rubber'}],
    ['strap',{vials:0xc4102a,dir:-1,col:DK}],['boots',{h:.32,col:0x14141a,k:'rubber'}],['stripes',{where:'legs',col:WHT,n:2,y:-.02}]]},
  // SAWBACK — scrapyard nomad: scale-patterned top, a tattered shawl, wrapped arms and shins (keeps his blade bundle)
  sawback:{base:{top:0x5a7a3a,topK:'scales',sleeve:'none',legs:0x4a4030,shoe:0x3a2a1a},parts:[['vest',{col:0x5a7a3a,k:'scales'}],['scarf',{col:0x6a5a3a,k:'cloth',len:.5,wraps:1}],['wraps',{col:0xc8b890,n:5}],
    ['wraps',{where:'legs',col:0xc8b890,n:4}],['belt',{pouches:[1.2,-1.2]}],['boots',{h:.22,col:0x3a2a1a}]]},
  // RESECT — the surgeon: scrubs, a long white lab coat, surgical mask, nitrile gloves, ID badge
  resect:{hideDecor:1,base:{top:0x3a7a8a,legs:0x3a7a8a,legK:'cloth',shoe:0xf2f2f2,hands:0x7ab8d8,handK:'rubber'},parts:[['jacket',{col:0xeeeeea,open:1,collar:'shirt'}],['coat',{col:0xeeeeea,len:.72}],['mask',{col:0xa8d8e0,loops:1}],['badge',{col:0xc8c8d0,x:.12}],['sneakers',{col:0xf2f2f2,acc:0xc8c8d0}]]},
  // CUSHION — the gentle giant: quilted padded top, headband, wristbands, big trainers (keeps his huge build)
  cushion:{base:{top:'C',topK:'quilt',legs:0x2a2a30,shoe:WHT},parts:[['belly',{}],['headband',{col:'A'}],['wristbands',{col:'A'}],['sneakers',{col:WHT,acc:'A'}]]},
  // CORROSA — hazmat chic: cropped rubber jacket, acid-green goggles, utility belt, platform boots with acid trim
  corrosa:{hideDecor:1,base:{top:0x1a1418,legs:0x2a1a2a,shoe:0x1a1418},parts:[['jacket',{col:'C',k:'rubber',open:1,len:'crop',collar:'high'}],['goggles',{forehead:1,lens:'A'}],['belt',{col:0x2a1a2a,pouches:[1,-1]}],
    ['legstripe',{col:'A'}],['boots',{h:.32,k:'rubber',col:0x1a1418,cuff:'A',cuffK:'rubber'}],['gauntlets',{k:'rubber',col:0x1a1418,glow:'A'}]]},
  // VERDICT — the executioner-judge: tattered black robe with a crimson cross, red sash, knife strap, hood up
  verdict:{hideDecor:1,keepDecor:(o,bn,R)=>bn===R.rF||bn===R.lF,base:{top:0x141216,legs:0x141216,shoe:0x0e0e10},parts:[['robe',{col:0x141216,len:.8,cross:'C'}],['sash',{col:'C'}],['strap',{col:0x2a1a14,dir:1}],['hood',{col:0x141216,up:1}],
    ['wraps',{col:0x8a7a6a,n:4}],['boots',{h:.26,col:0x0e0e10}]]},
  // DECREE — the field marshal: dress coat with gold epaulettes and braid, sash, white gloves, peaked cap, tall boots
  decree:{hideDecor:1,base:{top:0x1a2a4a,legs:0xe8e4d8,legK:'cloth',shoe:0x0e0e12,hands:WHT,handK:'cloth'},parts:[['jacket',{col:0x1a2a4a,collar:'high',zip:false,trim:'C'}],['coat',{col:0x1a2a4a,len:.55,trim:'C'}],['epaulettes',{}],['aiguillette',{}],
    ['buttons',{double:1,n:4}],['sash',{col:'C'}],['boots',{h:.36,col:0x0e0e12}],['cap',{col:0x1a2a4a,brim:0x0e0e12}],['badge',{x:-.12}]]},
  // SKITTER — bike courier: hoodie, messenger strap and bag, beanie, knee pads, trainers, fingerless gloves
  skitter:{hideDecor:1,base:{top:'C',legs:0x2a2a30,shoe:WHT,hands:DK,fingerless:1},parts:[['jacket',{col:'C',zip:false}],['hoodiepocket',{col:'C'}],['hood',{col:'C'}],['strap',{dir:-1,col:0x2a2a2a}],['pouches',{one:1,col:0x2a2a2a}],
    ['kneepads',{}],['sneakers',{acc:'A'}],['beanie',{col:0x2a2a30}]]},
  // OLD GUARD — old-school brawler: trench coat, waistcoat and braces, fedora, brass knuckles, taped hands
  oldguard:{hideDecor:1,base:{top:0xe8e0d0,legs:0x2a2a30,shoe:0x3a2414},parts:[['vest',{col:0x3a2a1e}],['jacket',{col:0x6a5038,open:1,collar:'pop'}],['coat',{col:0x6a5038,len:.8}],['hat',{col:0x3a2a1e,brim:.26,band:0x1a1410}],
    ['knuckles',{}],['wraps',{col:WHT,n:3}],['belt',{col:0x2a1a10}]]},
  // HOPSTAR — street-dance performer: cropped satin bomber, pleated skirt over leggings, leg warmers, high-tops, star clips
  hopstar:{hideDecor:1,base:{top:WHT,legs:0x1a1a22,legK:'knit',shoe:WHT},parts:[['jacket',{col:'C',k:'silk',open:1,len:'crop',collar:'high',trim:'A'}],['skirt',{col:0x2a1a3a,len:.22,pleats:1,flare:.34}],['wraps',{where:'legs',col:'A',k:'knit',n:5}],
    ['sneakers',{col:WHT,acc:'A'}],['patch',{where:'arm',emb:'star',col:'A'}],['hairstar',{col:'A'}]]},
  // HEADLINER — the showman: sequinned stage jacket, white flares, a white cape with a coloured lining, gold buckle
  headliner:{hideDecor:1,base:{top:WHT,legs:WHT,legK:'silk',shoe:WHT},parts:[['jacket',{col:'C',k:'sequin',open:1,collar:'pop',trim:WHT}],['cape',{col:0xf4f4f4,inner:'C',len:1.2,k:'silk'}],['belt',{k:'gold',col:0xd8b060,w:.07,buckle:0xffe08a,buckleK:'gold'}],
    ['boots',{col:WHT,h:.26,cuff:'C'}]]},
  // ZANSHIN — spirit hunter: charcoal coat with a crimson lining, grey hakama, bandaged forearms, sash (keeps his blade)
  zanshin:{base:{top:0x1a1a1e,legs:0x3a3a44,legK:'cloth',shoe:0x14141a},parts:[['jacket',{col:0x24242a,open:1,collar:'high',lapelCol:'C'}],['coat',{col:0x24242a,len:.65,trim:'C'}],['hakama',{col:0x3a3a44,waist:false}],['wraps',{col:0xe8e0cc,n:5}],['sash',{col:'C'}]]},
  // TORRENT — biker boss: leather biker jacket with a popped collar and glowing piping, chains, jeans, buckled boots
  torrent:{hideDecor:1,base:{top:0x1a1a22,legs:0x1e2a3a,shoe:0x0e0e12},parts:[['jacket',{col:0x14141c,k:'leather',open:1,collar:'pop'}],['piping',{col:'C'}],['chain',{on:'hips'}],['belt',{}],['boots',{h:.26,buckles:1,col:0x0e0e12}],['patch',{where:'back',emb:'target',col:'C'}]]},
  // HEIR — hero in training: green hooded track jacket, joggers with a stripe, utility belt, fingerless gloves, trainers
  heir:{hideDecor:1,base:{top:0xf2f2f2,legs:0x1a1a1e,legK:'cloth',shoe:WHT,hands:DK,fingerless:1},parts:[['jacket',{col:'C',zipCol:WHT,collar:'turtle',trim:WHT}],['hood',{col:'C'}],['stripes',{col:WHT,n:1}],['legstripe',{col:'C'}],
    ['sneakers',{col:WHT,acc:'C'}],['belt',{col:0x2a2a2a,pouches:[1.2,-1.2,2.4]}],['kneepads',{col:0x2a2a2a}]]},
};

/* ---------- wiring ---------- */
// the armored suits are the default look (armor2.js); the fighter-select ARMOR toggle switches to these outfits
const _cosBR=buildRig;buildRig=function(h,sc){if(!h||!h.human||h.armor||h.custom||h.id==='chimera'||!COS[h.id])return _cosBR.apply(this,arguments);
  const a=[].slice.call(arguments);const R=_cosBR.apply(this,a);try{costumeBuild(R,a[0],COS[h.id]);}catch(e){console.warn('costume',h.id,e);}return R;};
// coat tails, scarves and sashes move with the body
const _cosAP=Fighter.prototype.applyPose;Fighter.prototype.applyPose=function(dt){const r=_cosAP.apply(this,arguments);const R=this.rig;if(R&&R.cosAnim&&nearCam(this.pos,45))cosTick(R,Math.hypot(this.vel.x,this.vel.z),game.time);return r;};
const _cosPRiv=setInterval(()=>{if(typeof poseRig!=='function')return;clearInterval(_cosPRiv);const _cosPR=poseRig;poseRig=function(R,P,t){const r=_cosPR.apply(this,arguments);if(R&&R.cosAnim)cosTick(R,0,t||0);return r;};},5);
;

/* ======================== ARMOR2 ======================== */
/* ARMOR 2 — the original armored hero suits, rebuilt with far more detail. Every fighter keeps their own colours,
   emblem, helmet parts and power props; the suit underneath is upgraded:
   • true-to-colour materials (the suits used to render washed-out), a technical hex-weave undersuit, armour plates
     with machined panel lines and wear, carbon-weave dark parts
   • sculpted, segmented chest plates with a sternum channel, layered abdominal bands, flank and back plates,
     a gorget around the neck and glowing seams between the plates
   • layered pauldrons, bicep plates, elbow cops, stacked gauntlet cuffs, knuckle guards
   • thigh plates, hip tassets, layered knee guards, shin ridges, heels and ankle cuffs on the boots
   • a sculpted helmet: jaw guard, brow ridge, cheek vents, a crest and a glassy visor with reflections
   The costume outfits (costumes.js) are still there behind the fighter-select ARMOR toggle. */
const A2N={};
function a2Normal(kind){if(A2N[kind])return A2N[kind];const S=256,[c,g]=cv(S,S);g.fillStyle='#808080';g.fillRect(0,0,S,S);
  if(kind==='panel'){// machined panel grooves + light wear
    g.strokeStyle='rgba(30,30,30,.95)';g.lineWidth=2.2;const cut=(x0,y0,x1,y1)=>{g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();};
    cut(0,64,S,64);cut(0,192,S,192);cut(96,64,96,192);cut(200,0,200,64);cut(40,192,40,S);cut(160,192,160,S);cut(150,64,150,120);cut(150,120,256,120);
    g.fillStyle='rgba(40,40,40,.9)';[[110,80],[110,176],[186,80],[186,176],[20,40],[236,40],[60,220],[200,220]].forEach(([x,y])=>{g.beginPath();g.arc(x,y,3,0,7);g.fill();});   // rivets
    g.strokeStyle='rgba(70,70,70,.5)';for(let i=0;i<60;i++){g.lineWidth=rand(.4,1.1);g.beginPath();const x=Math.random()*S,y=Math.random()*S;g.moveTo(x,y);g.lineTo(x+rand(-20,20),y+rand(-20,20));g.stroke();}
    for(let i=0;i<2500;i++){const v=118+Math.random()*20|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(Math.random()*S,Math.random()*S,1,1);}}
  else if(kind==='hex'){g.strokeStyle='rgba(40,40,40,.9)';g.lineWidth=1.6;const r=7,h=r*Math.sqrt(3);for(let row=-1;row<S/h+1;row++)for(let col=-1;col<S/(r*1.5)+1;col++){const cx=col*r*1.5,cy=row*h+(col%2?h/2:0);
      g.beginPath();for(let k=0;k<6;k++){const a=k/6*Math.PI*2;g.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);}g.closePath();g.stroke();}}
  else{// carbon weave
    for(let y=0;y<S;y+=8)for(let x=0;x<S;x+=8){const o=((x+y)/8)%2;const gr=g.createLinearGradient(x,y,o?x+8:x,o?y:y+8);gr.addColorStop(0,'#5a5a5a');gr.addColorStop(.5,'#b0b0b0');gr.addColorStop(1,'#5a5a5a');g.fillStyle=gr;g.fillRect(x,y,8,8);}}
  const t=normalFromHeight(c,kind==='panel'?2.2:1.4);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(kind==='hex'?5:kind==='panel'?1.5:6,kind==='hex'?5:kind==='panel'?1.5:6);A2N[kind]=t;return t;}
const A2_HIDE=new Set(['plate','s0.1_32','s0.045_16','strip']);
function a2Key(m){for(const k in GC)if(GC[k]===m.geometry)return k;return null;}
function a2Profile(y){for(let i=0;i<TORSO.length-1;i++){const [y0,r0]=TORSO[i],[y1,r1]=TORSO[i+1];if(y>=y0&&y<=y1)return r0+(r1-r0)*((y-y0)/((y1-y0)||1));}return .2;}
function a2Band(y0,y1,grow,p0,pl,seg){return cg('a2b'+y0+'_'+y1+'_'+grow+'_'+p0+'_'+pl,()=>{const P=[];for(let k=0;k<=(seg||3);k++){const y=y0+(y1-y0)*k/(seg||3);P.push(new THREE.Vector2(a2Profile(y)*grow+.012,y));}
  return new THREE.LatheGeometry(P,28,p0,pl);});}
function armorUpgrade(R,h){const suit=R.mats[0],main=R.mats[1],trim=R.mats[2],glow=R.glow;let dark=null;
  R.lF&&R.lF.traverse(o=>{if(!dark&&o.isMesh&&o.material&&o.material!==suit&&o.material!==main&&o.material!==trim&&o.material!==glow)dark=o.material;});dark=dark||main;
  // true-to-colour, richer materials
  [main,trim].forEach(m=>{if(m&&m.color&&!m.userData.a2lin){m.userData.a2lin=1;const c0=m.color.clone();m.color.convertSRGBToLinear().lerp(c0,.35);}});
  suit.normalMap=a2Normal('hex');suit.normalScale=new THREE.Vector2(.35,.35);suit.roughness=.55;
  [main,trim].forEach(m=>{m.normalMap=a2Normal('panel');m.normalScale=new THREE.Vector2(.55,.55);if(m.envMapIntensity!=null)m.envMapIntensity*=1.25;});
  if(dark&&dark!==main){dark.normalMap=a2Normal('carbon');dark.normalScale=new THREE.Vector2(.4,.4);dark.roughness=.32;}
  const B=h.bulk||1,BX=1+(B-1)*.6,add=(par,g,m,p,r,s)=>{if(!par)return null;const o=new THREE.Mesh(g,m);if(p)o.position.set(p[0],p[1],p[2]);if(r)o.rotation.set(r[0],r[1],r[2]);if(s)o.scale.set(s[0],s[1],s[2]);o.castShadow=true;o.userData.a2=1;par.add(o);return o;};
  const L=typeof LOOKS!=='undefined'?(LOOKS[h.id]||(h.as&&LOOKS[h.as.look])||{}):{};
  // the old single chest shell, the bumpy abs and the stuck-on strips go
  [R.spine].forEach(bn=>bn.children.forEach(o=>{if(o.isMesh&&A2_HIDE.has(a2Key(o)))o.visible=false;}));
  const sp=R.spine,TS=[B,1,.72*BX];
  // segmented chest: two pectoral plates with a sternum channel, glowing seam beneath
  add(sp,lathe('a2pecL',PLATE,24,.09,1.42),main,null,null,[1.06*B,1,.78*BX]);add(sp,lathe('a2pecR',PLATE,24,-1.51,1.42),main,null,null,[1.06*B,1,.78*BX]);
  add(sp,cg('a2sternG',()=>new THREE.BoxGeometry(.008,.12,.012)),glow,[0,.33,.236*BX],[-.05,0,0]);
  add(sp,a2Band(.232,.244,1.1,-1.25,2.5,1),glow,null,null,TS);
  // segmented abdominal plates (two rows, split down the middle)
  [[.135,.222],[.05,.125]].forEach(([y0,y1],i)=>[[.06,.82-i*.06],[-.88+i*.06,.82-i*.06]].forEach(([p0,pl])=>add(sp,a2Band(y0,y1,1.05,p0,pl,2),main,null,null,TS)));
  // armoured waist ring over the hips
  add(R.hips,cg('a2wr',()=>new THREE.LatheGeometry([[.252,.03],[.262,-.03],[.272,-.085]].map(([r,y])=>new THREE.Vector2(r,y)),32,.55,Math.PI*2-1.1)),dark,null,null,[B,1,.84*BX]);
  // flank plates and shoulder blades
  [[1.45,.8],[-2.25,.8]].forEach(([p0,pl])=>add(sp,a2Band(.16,.5,1.06,p0,pl,4),dark,null,null,TS));
  [[Math.PI*.62,Math.PI*.34],[Math.PI*1.04,Math.PI*.34]].forEach(([p0,pl])=>add(sp,a2Band(.36,.6,1.07,p0,pl,4),main,null,null,TS));
  for(let i=0;i<5;i++)add(sp,cg('a2vert',()=>THREE.RoundedBoxGeometry?new THREE.RoundedBoxGeometry(.07,.045,.04,2,.012):new THREE.BoxGeometry(.07,.045,.04)),i%2?trim:dark,[0,.12+i*.06,-.205*BX]);
  // gorget around the neck
  add(sp,cg('a2gor',()=>new THREE.LatheGeometry([[.15,.585],[.16,.62],[.125,.665],[.1,.69]].map(([r,y])=>new THREE.Vector2(r,y)),28)),trim,null,null,[B,1,.9*BX]);
  add(sp,cg('a2gorG',()=>new THREE.TorusGeometry(.152,.006,6,32)),glow,[0,.6,0],[Math.PI/2,0,0],[B,.9*BX,1]);
  // arms: layered pauldrons (unless the fighter's own shoulder armour is there), bicep plates, elbow cops, gauntlet cuffs, knuckles
  [[R.lS,R.lE,R.lF,1],[R.rS,R.rE,R.rF,-1]].forEach(([s,e,f,sd])=>{if(!s)return;
    if(!L.sh||L.sh==='none'){s.children.forEach(o=>{const k=o.isMesh&&a2Key(o);if(k==='pad'||k==='padR')o.visible=false;});
      add(s,cg('a2pd0',()=>new THREE.SphereGeometry(.13,28,14,0,Math.PI*2,0,Math.PI*.48)),main,[0,.03,0],[0,0,sd*.25],[1.12*B,.82,1.06*B]);
      add(s,cg('a2pd1',()=>new THREE.SphereGeometry(.142,28,6,0,Math.PI*2,Math.PI*.38,Math.PI*.14)),trim,[0,.0,0],[0,0,sd*.3],[1.12*B,.9,1.06*B]);
      add(s,cg('a2pd2',()=>new THREE.SphereGeometry(.15,28,6,0,Math.PI*2,Math.PI*.42,Math.PI*.12)),main,[0,-.035,0],[0,0,sd*.34],[1.1*B,.9,1.04*B]);
      add(s,cg('a2pdG',()=>new THREE.TorusGeometry(.133,.006,6,32)),glow,[0,.028,0],[Math.PI/2,sd*.25,0],[1.12*B,1.06*B,1]);}
    const tc=sd*Math.PI/4;add(s,cg('a2bi'+sd,()=>new THREE.CylinderGeometry(.08,.074,.16,16,1,true,tc-1.05,2.1)),main,[0,-.15,0],null,[B,1,B]);
    add(e,cg('a2el',()=>new THREE.SphereGeometry(.058,16,10,0,Math.PI*2,0,Math.PI*.5)),trim,[0,.01,-.035],[-Math.PI/2,0,0],[B,B,.9]);
    if(!L.br||L.br==='band'){[-.1,-.135].forEach((y,i)=>add(e,cg('a2cf'+i,()=>new THREE.CylinderGeometry(.069-i*.002,.067-i*.002,.03,22,1,true)),i?main:trim,[0,y,0],null,[B,1,B]));}
    add(e,cg('a2fr',()=>THREE.RoundedBoxGeometry?new THREE.RoundedBoxGeometry(.05,.16,.03,2,.01):new THREE.BoxGeometry(.05,.16,.03)),dark,[0,-.1,-.06],[.08,0,0],[B,1,1]);
    if(f){add(f,cg('a2kn',()=>THREE.RoundedBoxGeometry?new THREE.RoundedBoxGeometry(.115,.028,.05,2,.01):new THREE.BoxGeometry(.115,.028,.05)),trim,[0,-.055,.045],[.2,0,0]);
      add(f,cg('a2bh',()=>THREE.RoundedBoxGeometry?new THREE.RoundedBoxGeometry(.09,.06,.02,2,.008):new THREE.BoxGeometry(.09,.06,.02)),main,[0,-.01,-.05]);}});
  // legs: thigh plates, hip tassets, layered knee guards, shin ridges, heels and ankle cuffs
  [[R.lH,R.lK,1],[R.rH,R.rK,-1]].forEach(([hp,kn,sd])=>{if(!hp)return;
    add(hp,cg('a2th',()=>new THREE.CylinderGeometry(.114,.098,.28,18,1,true,-1.1,2.2)),main,[0,-.2,.006],null,[B,1,B]);
    add(hp,cg('a2thS'+sd,()=>new THREE.CylinderGeometry(.112,.1,.22,12,1,true,sd*Math.PI/2-.45,.9)),trim,[0,-.18,0],null,[B,1,B]);
    kn.children.forEach(o=>{if(o.isMesh&&a2Key(o)==='kp')o.visible=false;});
    add(kn,cg('a2kp',()=>new THREE.SphereGeometry(.078,20,12,0,Math.PI*2,0,Math.PI*.55)),main,[0,.0,.05],[Math.PI/2,0,0],[1,1,.85]);
    add(kn,cg('a2kp2',()=>new THREE.SphereGeometry(.07,18,8,0,Math.PI*2,Math.PI*.3,Math.PI*.22)),trim,[0,-.045,.04],[Math.PI/2,0,0],[1,1,.9]);
    add(kn,cg('a2kpG',()=>new THREE.CylinderGeometry(.012,.012,.012,10)),glow,[0,.0,.128],[Math.PI/2,0,0]);
    add(kn,cg('a2sh',()=>THREE.RoundedBoxGeometry?new THREE.RoundedBoxGeometry(.05,.26,.03,2,.012):new THREE.BoxGeometry(.05,.26,.03)),trim,[0,-.2,.072],[-.06,0,0],[B,1,1]);
    add(kn,cg('a2shS'+sd,()=>new THREE.CylinderGeometry(.082,.07,.2,12,1,true,sd*Math.PI/2-.5,1)),main,[0,-.2,0],null,[B,1,B]);
    if(!L.bt||L.bt==='cuff'){add(kn,cg('a2an',()=>new THREE.CylinderGeometry(.086,.088,.05,20,1,true)),trim,[0,-.34,0]);}
    add(kn,cg('a2hl',()=>THREE.RoundedBoxGeometry?new THREE.RoundedBoxGeometry(.13,.07,.07,2,.015):new THREE.BoxGeometry(.13,.07,.07)),dark,[0,-.47,-.085]);
    add(kn,cg('a2tr',()=>new THREE.BoxGeometry(.15,.016,.31)),dark,[0,-.52,.05]);});
  [[1.35,.75],[-2.1,.75]].forEach(([p0,pl])=>add(R.hips,cg('a2ts'+p0,()=>{const g=new THREE.CylinderGeometry(.25,.29,.16,14,1,true,p0,pl);g.translate(0,-.08,0);return g;}),trim,[0,-.02,0],null,[B*1.02,1,.86*B]));
  // helmet: jaw guard, brow ridge, cheek vents, crest, glassy visor
  const hd=R.head;if(hd){const HS=[.98,1.1,1.06];
    add(hd,cg('a2jaw',()=>new THREE.SphereGeometry(.172,32,10,Math.PI*.16,Math.PI*.68,Math.PI*.6,Math.PI*.24)),trim,[0,.12,.004],null,HS);
    add(hd,cg('a2brow',()=>new THREE.SphereGeometry(.177,32,3,Math.PI*.08,Math.PI*.84,Math.PI*.385,Math.PI*.035)),trim,[0,.12,0],null,HS);
    [-1,1].forEach(s=>{for(let k=0;k<3;k++)add(hd,cg('a2vent',()=>new THREE.BoxGeometry(.004,.012,.05)),dark,[s*.165,.065-k*.02,.06],[0,s*.45,0]);});
    add(hd,cg('a2crest',()=>THREE.RoundedBoxGeometry?new THREE.RoundedBoxGeometry(.024,.04,.2,2,.008):new THREE.BoxGeometry(.024,.04,.2)),main,[0,.3,-.01],[-.1,0,0]);
    add(hd,cg('a2crG',()=>new THREE.BoxGeometry(.008,.012,.16)),glow,[0,.322,-.01],[-.1,0,0]);
    const vg=new THREE.MeshPhysicalMaterial({color:0x101418,metalness:.2,roughness:.04,clearcoat:1,clearcoatRoughness:.02,transparent:true,opacity:.32,envMap:main.envMap,envMapIntensity:1.6});
    add(hd,cg('a2vis',()=>new THREE.SphereGeometry(.176,40,12,Math.PI*.08,Math.PI*.84,Math.PI*.42,Math.PI*.17)),vg,[0,.12,0],null,HS).userData.noTint=true;}
  R.a2=true;return R;}
// armored rigs (the default look) get the upgrade
const _a2BR=buildRig;buildRig=function(h,sc){const R=_a2BR.apply(this,arguments);if(h&&!h.human&&h.id!=='chimera'&&R&&R.mats&&R.spine){try{armorUpgrade(R,h);}catch(e){console.warn('armor2',h.id,e);}}return R;};
;
