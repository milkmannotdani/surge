/* SKIN ACCESSORIES — every shop skin now changes more than colours: each one adds its own set of accessories that
   fit its name (Blue Flame gets a flame crest and wisps, Royal Guard a plume, epaulettes and a sash, Vampire bat
   wings and a high collar, the universal Gilded skin a crown, gold chain and a glowing ring at your feet...).
   Accessories ride on the fighter's bones, work with both the armored suit and the outfit look, are seen by
   everyone online (skins already travel with your fighter), and some of them move (halos, orbiting orbs and
   shards, wings, tails, tendrils, flames).
   ACC_P holds the new pieces; the costume library's pieces (COS_PARTS, costumes.js) are used too. Colours can be
   numbers or the skin tokens 'C' main, 'A' glow, 'S' suit, 'M' secondary. */
const ACC_T=()=>performance.now()/1000;
function accStar(r){const s=new THREE.Shape();for(let i=0;i<10;i++){const a=i/10*Math.PI*2+Math.PI/2,q=i%2?r*.45:r;if(!i)s.moveTo(Math.cos(a)*q,Math.sin(a)*q);else s.lineTo(Math.cos(a)*q,Math.sin(a)*q);}return new THREE.ShapeGeometry(s);}
function accWingGeo(type){const s=new THREE.Shape();
  if(type==='bat'){s.moveTo(0,0);s.lineTo(.25,.32);s.lineTo(.62,.42);s.lineTo(.82,.18);s.quadraticCurveTo(.66,.06,.6,-.12);s.quadraticCurveTo(.46,-.06,.4,-.26);s.quadraticCurveTo(.26,-.12,.18,-.3);s.quadraticCurveTo(.1,-.12,0,-.1);}
  else if(type==='mech'){s.moveTo(0,.02);s.lineTo(.3,.3);s.lineTo(.78,.34);s.lineTo(.7,.2);s.lineTo(.84,.08);s.lineTo(.6,.02);s.lineTo(.7,-.12);s.lineTo(.4,-.1);s.lineTo(.36,-.26);s.lineTo(0,-.08);}
  else if(type==='energy'){s.moveTo(0,0);s.bezierCurveTo(.2,.5,.6,.55,.9,.35);s.bezierCurveTo(.6,.25,.5,.05,.55,-.3);s.bezierCurveTo(.35,-.15,.15,-.2,0,-.1);}
  else{s.moveTo(0,0);s.bezierCurveTo(.2,.42,.55,.5,.86,.38);for(let i=0;i<6;i++){const x=.86-i*.13,y=.38-i*.1;s.quadraticCurveTo(x-.02,y-.2,x-.12,y-.12);}s.quadraticCurveTo(.06,-.25,0,-.08);}
  return new THREE.ShapeGeometry(s,8);}
let ACC_RUNE=null;function accRuneTex(){if(ACC_RUNE)return ACC_RUNE;const S=256,[c,g]=cv(S,S);g.translate(S/2,S/2);g.strokeStyle='#fff';g.lineWidth=5;g.beginPath();g.arc(0,0,118,0,7);g.stroke();g.lineWidth=2.5;g.beginPath();g.arc(0,0,100,0,7);g.stroke();
  g.lineWidth=4;g.beginPath();for(let i=0;i<7;i++){const a=i*Math.PI*2/6-Math.PI/2;g[i?'lineTo':'moveTo'](Math.cos(a)*96,Math.sin(a)*96);}g.stroke();
  g.beginPath();for(let k=0;k<2;k++)for(let i=0;i<4;i++){const a=(i*2/3+k/3)*Math.PI*2-Math.PI/2;g[i?'lineTo':'moveTo'](Math.cos(a)*96,Math.sin(a)*96);}g.stroke();
  g.font='bold 18px serif';g.fillStyle='#fff';g.textAlign='center';const R='ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃ';for(let i=0;i<12;i++){g.save();g.rotate(i/12*Math.PI*2);g.fillText(R[i],0,-104);g.restore();}
  ACC_RUNE=new THREE.CanvasTexture(c);return ACC_RUNE;}
const ACC_P={
  crown(G,o){const {R,mat,add}=G,m=mat('gold',o.col||0xd8b060);add(R.head,cg('aCrB',()=>new THREE.CylinderGeometry(.172,.166,.06,28,1,true)),m,[0,.27,0],null,[1,1,1.06]);
    for(let i=0;i<(o.n||7);i++){const a=i/(o.n||7)*Math.PI*2;add(R.head,cg('aCrP',()=>new THREE.ConeGeometry(.024,.085,4)),m,[Math.sin(a)*.17,.335,Math.cos(a)*.18]);}
    add(R.head,cg('aCrG',()=>new THREE.OctahedronGeometry(.022)),mat('glow',o.gem||'A',{e:2}),[0,.27,.185]);},
  halo(G,o){const {R,mat,add}=G;const h=add(R.head,cg('aHa'+(o.r||.15),()=>new THREE.TorusGeometry(o.r||.15,.012,8,40)),mat('glow',o.col||'A',{e:2.2}),[0,.5,-.02],[Math.PI/2-.2,0,0]);h.castShadow=false;
    G.anim.push(()=>{const t=ACC_T();h.position.y=.5+Math.sin(t*2)*.02;h.rotation.z=t*.6;});},
  flamecrest(G,o){const {R,mat,add}=G,m=mat('glow',o.col||'A',{e:2.4}),L=[];for(let i=0;i<7;i++){const a=-.55+i*.24,c=add(R.head,cg('aFc',()=>{const g=new THREE.ConeGeometry(.04,.2,6);g.translate(0,.1,0);return g;}),m,[(i%2?.03:-.03),.12+Math.cos(a)*.16,Math.sin(a)*-.17],[-a-.25,0,(i%2?.15:-.15)]);c.castShadow=false;L.push(c);}
    G.anim.push(()=>{const t=ACC_T();L.forEach((c,i)=>c.scale.set(1,.8+Math.sin(t*13+i*1.7)*.3,1));});},
  orbs(G,o){const {R,mat,add}=G,g=new THREE.Group();g.position.set(0,o.y||.45,0);R.spine.add(g);const m=mat('glow',o.col||'A',{e:2.2}),n=o.n||4,L=[];
    for(let i=0;i<n;i++){const a=i/n*Math.PI*2,s=add(g,cg('aOb',()=>new THREE.SphereGeometry(.038,12,8)),m,[Math.cos(a)*(o.r||.48),0,Math.sin(a)*(o.r||.48)]);s.castShadow=false;L.push(s);}
    G.anim.push(()=>{const t=ACC_T();g.rotation.y=t*(o.sp||1.4);L.forEach((s,i)=>s.position.y=Math.sin(t*2+i*1.6)*.08);});},
  shards(G,o){const {R,mat,add}=G,g=new THREE.Group();g.position.set(0,o.y||.62,0);R.spine.add(g);const m=o.glow?mat('glow',o.col||'A',{e:1.8}):mat(o.k||'glass',o.col||'A',{op:.8}),n=o.n||5,L=[];
    for(let i=0;i<n;i++){const a=i/n*Math.PI*2,s=add(g,cg('aSh',()=>new THREE.OctahedronGeometry(.05)),m,[Math.cos(a)*.4,(i%2)*.1,Math.sin(a)*.4],null,[.7,1.6,.7]);L.push(s);}
    G.anim.push(()=>{const t=ACC_T();g.rotation.y=-t*.8;L.forEach((s,i)=>{s.rotation.y=t*2+i;s.position.y=(i%2)*.1+Math.sin(t*1.7+i)*.05;});});},
  stars(G,o){const {R,mat,add}=G,g=new THREE.Group();g.position.set(0,.36,0);R.head.add(g);const m=mat('glow',o.col||'A',{e:2.2,side:1});
    for(let i=0;i<(o.n||5);i++){const a=i/(o.n||5)*Math.PI*2,s=add(g,cg('aSt',()=>accStar(.045)),m,[Math.cos(a)*.27,0,Math.sin(a)*.27],[0,-a+Math.PI/2,0]);s.castShadow=false;}
    G.anim.push(()=>{g.rotation.y=ACC_T()*1.8;});},
  petals(G,o){const {R,mat,add}=G,g=new THREE.Group();R.spine.add(g);const m=mat('silk',o.col||0xffb8d8,{side:1}),L=[];
    for(let i=0;i<12;i++){const s=add(g,cg('aPt',()=>new THREE.CircleGeometry(.03,6)),m,[0,0,0],null,[1,.6,1]);s.castShadow=false;L.push(s);}
    G.anim.push(()=>{const t=ACC_T();L.forEach((s,i)=>{const a=t*.9+i*.52,y=((t*.25+i/12)%1);s.position.set(Math.cos(a)*(.45+y*.2),.9-y*1.3,Math.sin(a)*(.45+y*.2));s.rotation.set(t*3+i,t*2,i);});});},
  rings(G,o){const {R,mat,add}=G,m=mat('glow',o.col||'A',{e:2}),a=add(R.hips,cg('aRg1',()=>new THREE.TorusGeometry(.5,.01,6,48)),m,[0,.15,0],[Math.PI/2+.35,0,0]),b=add(R.hips,cg('aRg2',()=>new THREE.TorusGeometry(.58,.007,6,48)),m,[0,.15,0],[Math.PI/2-.3,.2,0]);
    a.castShadow=b.castShadow=false;G.anim.push(()=>{const t=ACC_T();a.rotation.z=t*.8;b.rotation.z=-t*.6;});},
  runes(G,o){const {R,BX}=G,M=new THREE.MeshBasicMaterial({map:accRuneTex(),color:new THREE.Color(G.tok(o.col||'A')),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
    const p=new THREE.Mesh(cg('aRn',()=>new THREE.PlaneGeometry(.75,.75)),M);p.position.set(0,.48,-.36*BX);p.userData.cos=1;R.spine.add(p);G.anim.push(()=>{p.rotation.z=ACC_T()*.5;});},
  wings(G,o){const {R,mat,BX}=G,ty=o.type||'feather',m=ty==='energy'?mat('glow',o.col||'A',{e:1.6,side:1}):mat(ty==='mech'?'metal':ty==='bat'?'leather':'cloth',o.col||'C',{side:1});const geo=cg('aWg'+ty,()=>accWingGeo(ty)),L=[];
    [-1,1].forEach(s=>{const p=new THREE.Group();p.position.set(s*.07,.56,-.2*BX);R.spine.add(p);const w=new THREE.Mesh(geo,m);w.scale.set(s*(o.sc||1),o.sc||1,1);w.castShadow=ty!=='energy';w.userData.cos=1;p.add(w);p.rotation.y=-s*.45;L.push([p,s]);});
    G.anim.push((sp)=>{const t=ACC_T();L.forEach(([p,s])=>{p.rotation.y=-s*(.45+Math.sin(t*(sp>1?7:2))*(sp>1?.18:.06));});});},
  tail(G,o){const {R,mat,add}=G,m=mat(o.k||'scales',o.col||'C'),n=o.n||7,segs=[];let par=new THREE.Group();par.position.set(0,-.05,-.16);par.rotation.x=.9;R.hips.add(par);const root=par;
    for(let i=0;i<n;i++){const r=(o.w||.07)*(1-i/(n+1));add(par,cg('aTl'+i+(o.w||.07),()=>{const g=new THREE.CylinderGeometry(r*.85,r,.13,10);g.translate(0,-.065,0);return g;}),m);const nx=new THREE.Group();nx.position.y=-.12;par.add(nx);segs.push(nx);par=nx;}
    if(o.tip)add(par,cg('aTlT',()=>new THREE.ConeGeometry(.04,.12,6)),mat('bone',o.tip),[0,-.05,0],[Math.PI,0,0]);
    G.anim.push((sp)=>{const t=ACC_T();segs.forEach((s,i)=>{s.rotation.z=Math.sin(t*3-i*.6)*.18;s.rotation.x=-.12+Math.sin(t*2-i*.5)*.05;});});},
  tendrils(G,o){const {R,mat,add,BX}=G,m=o.glow?mat('glow',o.col||'A',{e:1.6}):mat(o.k||'rubber',o.col||'C'),all=[];
    [[-.1,.55,-1],[.1,.55,1],[-.08,.32,-1],[.08,.32,1]].forEach(([x,y,s],k)=>{let par=new THREE.Group();par.position.set(x,y,-.2*BX);par.rotation.set(-.9,0,s*.9);R.spine.add(par);const segs=[];
      for(let i=0;i<6;i++){add(par,cg('aTd'+i,()=>{const g=new THREE.CylinderGeometry(.018*(1-i/7),.024*(1-i/7),.1,8);g.translate(0,.05,0);return g;}),m);const nx=new THREE.Group();nx.position.y=.095;par.add(nx);segs.push(nx);par=nx;}all.push([segs,k]);});
    G.anim.push(()=>{const t=ACC_T();all.forEach(([segs,k])=>segs.forEach((s,i)=>{s.rotation.x=Math.sin(t*2.6+i*.7+k)*.3;s.rotation.z=Math.cos(t*2+i*.5+k)*.2;}));});},
  antlers(G,o){const {R,mat,add}=G,m=mat(o.k||'bone',o.col||0x8a6a4a);[-1,1].forEach(s=>{const g=new THREE.Group();g.position.set(s*.085,.27,-.02);g.rotation.set(-.2,0,-s*.5);R.head.add(g);
    add(g,cg('aAnB',()=>{const c=new THREE.CylinderGeometry(.012,.018,.26,8);c.translate(0,.13,0);return c;}),m);
    [[.09,.6],[.17,-.5],[.23,.4]].forEach(([y,a])=>add(g,cg('aAnT',()=>{const c=new THREE.CylinderGeometry(.007,.011,.1,6);c.translate(0,.05,0);return c;}),m,[0,y,0],[0,0,s*a]));});},
  ears(G,o){const {R,mat,add}=G,m=mat(o.k||'fur',o.col||'C');[-1,1].forEach(s=>{if(o.type==='bunny')add(R.head,cg('aEb',()=>new THREE.SphereGeometry(.04,12,10)),m,[s*.06,.4,-.03],[0,0,-s*.15],[.8,3,.5]);
    else add(R.head,cg('aEc',()=>new THREE.ConeGeometry(.055,.12,4)),m,[s*.105,.3,-.01],[0,Math.PI/4,-s*.35]);});},
  mohawk(G,o){const {R,mat,add}=G,m=o.glow?mat('glow',o.col||'A',{e:2}):mat(o.k||'plastic',o.col||'A');for(let i=0;i<8;i++){const a=-.7+i*.24;add(R.head,cg('aMh',()=>{const g=new THREE.ConeGeometry(.022,.13,5);g.translate(0,.065,0);return g;}),m,[0,.12+Math.cos(a)*.165,Math.sin(a)*-.17],[-a,0,0],[1,1+(i<4?i*.12:(7-i)*.12),1]);}},
  plume(G,o){const {R,mat,add}=G,m=mat(o.k||'fur',o.col||'C');for(let i=0;i<11;i++){const a=-.45+i*.16;add(R.head,cg('aPl',()=>{const g=new THREE.BoxGeometry(.03,.14,.05);g.translate(0,.07,0);return g;}),m,[0,.12+Math.cos(a)*.17,Math.sin(a)*-.175],[-a,0,0],[1,1.2-Math.abs(i-4)*.08,1]);}},
  tophat(G,o){const {R,mat,add}=G,m=mat(o.k||'silk',o.col||0x101014);add(R.head,cg('aThC',()=>new THREE.CylinderGeometry(.12,.125,.22,24)),m,[0,.4,-.01],[-.06,0,0]);add(R.head,cg('aThB',()=>new THREE.CylinderGeometry(.21,.21,.012,28)),m,[0,.29,-.005],[-.06,0,0]);
    add(R.head,cg('aThBd',()=>new THREE.CylinderGeometry(.127,.127,.04,24)),mat('silk',o.band||'A'),[0,.32,-.008],[-.06,0,0]);},
  monocle(G,o){const {R,mat,add}=G;add(R.head,cg('aMo',()=>new THREE.TorusGeometry(.036,.006,8,20)),mat('gold',o.col||0xd8b060),[-.058,.135,.162]);add(R.head,cg('aMoG',()=>new THREE.CircleGeometry(.034,16)),mat('glass',o.lens||0xbff0ff,{op:.4}),[-.058,.135,.163]);},
  visor(G,o){const {R,mat,add}=G;const v=add(R.head,cg('aVi',()=>new THREE.SphereGeometry(.17,24,6,Math.PI*.16,Math.PI*.68,Math.PI*.43,Math.PI*.1)),mat('glow',o.col||'A',{e:2.4,side:1}),[0,.12,.004],null,[1,1.12,1.1]);v.castShadow=false;},
  skullmask(G,o){const {R,mat,add}=G,m=mat('bone',o.col||0xe8dcc0,{side:1});add(R.head,cg('aSkM',()=>new THREE.SphereGeometry(.174,28,16,Math.PI*.1,Math.PI*.8,Math.PI*.28,Math.PI*.46)),m,[0,.12,.004],null,[1,1.12,1.1]);
    const d=mat('glow',o.eyes||0x1a0004,{e:o.eyes?2.2:.2});[-1,1].forEach(s=>add(R.head,cg('aSkE',()=>new THREE.SphereGeometry(.034,12,8)),d,[s*.058,.155,.165],null,[1.2,1,.45]));
    add(R.head,cg('aSkT',()=>new THREE.BoxGeometry(.09,.012,.01)),mat('cloth',0x1a1214),[0,.045,.178]);},
  beak(G,o){const {R,mat,add}=G;add(R.head,cg('aBk',()=>new THREE.ConeGeometry(.05,.24,12)),mat(o.k||'leather',o.col||0xe8e0d0),[0,.08,.27],[Math.PI/2+.25,0,0]);
    [-1,1].forEach(s=>add(R.head,cg('aBkL',()=>new THREE.CylinderGeometry(.03,.03,.02,14)),mat('glass',o.lens||0xff3a3a,{op:.85}),[s*.058,.15,.165],[Math.PI/2,0,0]));},
  fins(G,o){const {R,mat,add,BX}=G,m=mat(o.k||'rubber',o.col||'C',{side:1});const sh=new THREE.Shape();sh.moveTo(0,0);sh.quadraticCurveTo(-.05,.18,-.28,.26);sh.quadraticCurveTo(-.16,.1,-.22,0);sh.lineTo(0,0);
    const g=cg('aFn',()=>new THREE.ShapeGeometry(sh));add(R.spine,g,m,[0,.3,-.22*BX],[0,Math.PI/2,0],[1.4,1.4,1]);[R.lE,R.rE].forEach(e=>add(e,g,m,[0,-.08,-.06],[Math.PI,Math.PI/2,0],[.7,.7,1]));},
  rods(G,o){const {R,mat,add}=G,m=mat('metal',o.metal||0x8a8e9a),gl=mat('glow',o.col||'A',{e:2.6});[R.lS,R.rS].forEach((s,i)=>{add(s,cg('aRd',()=>new THREE.CylinderGeometry(.008,.01,.22,6)),m,[(i?-1:1)*.04,.17,-.05],[-.2,0,(i?1:-1)*.2]);
    const tp=add(s,cg('aRdT',()=>new THREE.SphereGeometry(.022,10,8)),gl,[(i?-1:1)*.065,.28,-.075]);tp.castShadow=false;});},
  shoulderspikes(G,o){const {R,mat,add}=G,m=o.glow?mat('glow',o.col||'A',{e:1.8}):mat(o.k||'metal',o.col||0x2a2a32);[R.lS,R.rS].forEach((s,i)=>{for(let k=0;k<3;k++)add(s,cg('aSs',()=>{const g=new THREE.ConeGeometry(.026,.13,6);g.translate(0,.065,0);return g;}),m,[(i?-1:1)*(.02+k*.03),.1,-.04+k*.04],[0,0,(i?1:-1)*(.3+k*.15)]);});},
  aura(G,o){const {R,mat,add}=G,m=mat('glow',o.col||'A',{e:1.6});const a=add(R.root,cg('aAu',()=>new THREE.TorusGeometry(.62,.012,6,56)),m,[0,.03,0],[Math.PI/2,0,0]),b=add(R.root,cg('aAu2',()=>new THREE.TorusGeometry(.48,.008,6,48)),m,[0,.035,0],[Math.PI/2,0,0]);
    a.castShadow=b.castShadow=false;G.anim.push(()=>{const t=ACC_T();b.scale.setScalar(1+Math.sin(t*3)*.08);a.rotation.z=t*.5;});},
  medal(G,o){const {R,mat,add,BX}=G;add(R.spine,cg('aMdR',()=>new THREE.BoxGeometry(.05,.14,.01)),mat('silk',o.ribbon||0xc4102a),[0,.6,.24*BX],[-.15,0,0]);add(R.spine,cg('aMdD',()=>new THREE.CylinderGeometry(.05,.05,.012,24)),mat('gold',o.col||0xffd23f),[0,.5,.255*BX],[Math.PI/2-.15,0,0]);},
  laurel(G,o){const {R,mat,add}=G,m=mat('gold',o.col||0xd8b060);for(let i=0;i<16;i++){const a=(i/16)*Math.PI*1.6+Math.PI*1.2;if(Math.abs(Math.sin(a/2))<.1)continue;add(R.head,cg('aLr',()=>new THREE.SphereGeometry(.026,8,6)),m,[Math.sin(a)*.17,.24,Math.cos(a)*.18],[0,a,.5],[.5,.35,1.2]);}},
  flower(G,o){const {R,mat,add}=G,m=mat('silk',o.col||0xffb8d8),c=mat('glow',o.mid||0xffd23f,{e:1.2});const s=o.side==='l'?1:-1;for(let i=0;i<5;i++){const a=i/5*Math.PI*2;add(R.head,cg('aFlP',()=>new THREE.SphereGeometry(.024,8,6)),m,[s*.14+Math.cos(a)*.026,.24+Math.sin(a)*.026,.05],null,[1,1,.4]);}
    add(R.head,cg('aFlC',()=>new THREE.SphereGeometry(.014,8,6)),c,[s*.14,.24,.058]);},
  jets(G,o){const {R,mat,add,BX}=G,m=mat('metal',o.metal||0x3a3e48),f=mat('glow',o.col||'A',{e:2.4}),L=[];[-1,1].forEach(s=>{add(R.spine,cg('aJt',()=>new THREE.CylinderGeometry(.05,.06,.26,14)),m,[s*.1,.42,-.27*BX]);
    const fl=add(R.spine,cg('aJtF',()=>{const g=new THREE.ConeGeometry(.04,.14,10);g.translate(0,-.07,0);return g;}),f,[s*.1,.28,-.27*BX],[Math.PI,0,0]);fl.castShadow=false;L.push(fl);});
    G.anim.push(()=>{const t=ACC_T();L.forEach((l,i)=>l.scale.set(1,.7+Math.sin(t*25+i)*.3,1));});},
  spoiler(G,o){const {R,mat,add,BX}=G,m=mat(o.k||'plastic',o.col||'C');add(R.spine,cg('aSpW',()=>new THREE.BoxGeometry(.5,.02,.1)),m,[0,.72,-.36*BX],[.25,0,0]);[-1,1].forEach(s=>add(R.spine,cg('aSpS',()=>new THREE.BoxGeometry(.02,.14,.04)),m,[s*.16,.66,-.3*BX],[-.4,0,0]));},
  gem(G,o){const {R,mat,add,BX}=G;add(R.spine,cg('aGm',()=>new THREE.OctahedronGeometry(.045)),mat('glow',o.col||'A',{e:2}),[0,.52,.25*BX],null,[1,1.3,.5]);},
  cape(G,o){if(G.R.cloth){COS_PARTS.halfcape(G,o);return;}COS_PARTS.cape(G,o);}};

// [heroId] -> [extras for their 1st shop skin, extras for their 2nd]
const ACC_SKIN={
  cinder:[[['flamecrest',{col:'A'}],['orbs',{col:'A',n:3}],['visor',{col:'A'}]],[['shoulderspikes',{k:'metal',col:0x1a0c08}],['horns',{col:0x2a1208,len:.2}],['aura',{col:'C'}]]],
  riptide:[[['fins',{col:'S'}],['tendrils',{glow:1,col:'A'}],['visor',{col:'A'}]],[['antlers',{col:'M',k:'plastic'}],['earrings',{col:0xffe0d0}],['sash',{col:'C'}],['flower',{col:'M',mid:0xfff0f0}]]],
  gale:[[['orbs',{col:0xd8e0f0,n:5,r:.55}],['scarf',{col:0xffffff,wraps:3}],['rods',{col:'A'}]],[['petals',{col:'C'}],['flower',{col:'C'}],['sash',{col:'M'}]]],
  nitro:[[['tanks',{col:0x3a8a2a}],['mask',{col:0x1a2a1a,filters:0x3aff3a}],['badge',{col:0xffd23f}]],[['stars',{col:'A'}],['jets',{col:0xff8a2a}],['goggles',{forehead:1,lens:'C'}]]],
  titan:[[['plume',{col:0xc4102a}],['pauldrons',{k:'gold',col:'C',big:1}],['cape',{col:0x8a1010}]],[['circlet',{col:'C'}],['shards',{col:'A',glow:1}],['earrings',{col:'C'}]]],
  volta:[[['rods',{col:'A'}],['mohawk',{glow:1,col:'A'}],['goggles',{forehead:1,lens:'A'}]],[['shards',{col:'A'}],['visor',{col:'A'}],['collar',{type:'high',col:'C'}]]],
  umbra:[[['halo',{col:0xff3048,r:.2}],['wings',{type:'bat',col:'S'}],['horns',{col:0x1a0004}]],[['hood',{up:1,col:0xf4f6ff}],['orbs',{col:'A',n:3}],['chain',{col:0xd8dce6}]]],
  drift:[[['halo',{col:'C',r:.22}],['wings',{type:'feather',col:'C'}]],[['stars',{col:'A'}],['rings',{col:'A'}],['visor',{col:'C'}]]],
  bastion:[[['shoulderspikes',{col:0x16161c}],['horns',{col:0x16161c,len:.24}],['cape',{col:0x6a0a10}]],[['plume',{col:'C'}],['epaulettes',{col:'C'}],['sash',{col:'C'}],['aiguillette',{col:'C'}]]],
  quill:[[['wings',{type:'feather',col:'S'}],['plume',{col:'C'}]],[['tail',{k:'silk',col:'C',w:.09,n:6}],['circlet',{col:'M'}],['stars',{col:'A',n:3}]]],
  void:[[['rings',{col:'C'}],['aura',{col:'M'}],['flamecrest',{col:'A'}]],[['halo',{col:'C'}],['shards',{col:'A',glow:1}],['stars',{col:'M'}]]],
  ronin:[[['horns',{col:0xd8c8a8,len:.16}],['mask',{col:'C'}],['sash',{col:'S'}]],[['halo',{col:'A',r:.13}],['scarf',{col:'C',wraps:3}],['sheathback',{col:0x1a1a24}]]],
  quake:[[['shoulderspikes',{glow:1,col:'C'}],['shards',{col:0x1a1a20,k:'metal'}],['horns',{col:0x1a1a20}]],[['hood',{up:1,col:'C'}],['scarf',{col:'C'}],['goggles',{forehead:1,lens:0xffe0a0}],['strap',{ammo:0xd8b080}]]],
  marrow:[[['spikes',{col:'C',n:6}],['skullmask',{col:'C',eyes:'A'}],['bones',{spine:1,col:'C'}]],[['tendrils',{col:'C',k:'rubber'}],['mask',{col:0x1a2a0a,filters:'A'}]]],
  entropy:[[['shoulderspikes',{col:'M',k:'metal'}],['chain',{col:'C'}],['goggles',{forehead:1,lens:'A'}]],[['halo',{col:'A'}],['circlet',{col:0xd8c8a0}],['earrings',{col:0xd8c8a0}]]],
  sovereign:[[['crown',{col:'C',gem:'M'}],['epaulettes',{col:'C'}],['cape',{col:'M'}],['chain',{col:'C'}]],[['crown',{col:0x1ab86a,gem:'A'}],['shards',{col:'A'}],['sash',{col:'C'}]]],
  strobe:[[['hat',{col:0x0a0a0a}],['shades',{}],['scarf',{col:0xe8e8e8}]],[['headset',{col:'C'}],['visor',{col:'M'}],['stars',{col:'C'}]]],
  pyre:[[['flamecrest',{col:'M'}],['orbs',{col:'A',n:4}],['chain',{col:0x1a3a1a}]],[['halo',{col:0xffffff}],['flamecrest',{col:0xffffff}],['aura',{col:'M'}]]],
  warp:[[['rings',{col:'C'}],['halo',{col:'M'}]],[['visor',{col:'M'}],['shards',{col:'A',glow:1}],['headset',{col:'C'}]]],
  hex:[[['runes',{col:'M'}],['horns',{col:0x1a0004}],['chain',{col:'M'}]],[['runes',{col:'A'}],['shards',{col:'C'}],['circlet',{col:'M'}]]],
  scathe:[[['hood',{up:1,col:'C'}],['skullmask',{col:0xd8d8d8}],['chain',{col:'M'}]],[['horns',{col:0x1a0400,len:.22}],['flamecrest',{col:'M'}],['wings',{type:'bat',col:'S'}]]],
  solstice:[[['orbs',{col:'C',n:2,r:.5}],['shards',{col:'M'}],['scarf',{col:'C'}]],[['halo',{col:'M',r:.18}],['cape',{col:'S'}],['circlet',{col:'A'}]]],
  piston:[[['visor',{col:'A'}],['spoiler',{col:'C'}],['badge',{col:'M',x:-.12}]],[['jets',{col:'M'}],['goggles',{forehead:1,lens:'M'}],['rods',{col:'A'}]]],
  snare:[[['goggles',{lens:'A'}],['scarf',{col:'M',wraps:4}],['chain',{col:'M'}]],[['badge',{col:'A'}],['epaulettes',{col:'M'}],['headset',{col:'C'}]]],
  marble:[[['tophat',{col:'C',band:'M'}],['monocle',{col:'M'}],['epaulettes',{col:'M'}]],[['tophat',{col:'S',band:'M'}],['cape',{col:'C'}],['orbs',{col:'A',n:6,r:.42}]]],
  crimson:[[['tie',{col:'M'}],['backpack',{col:'C',k:'leather'}],['flower',{col:'M'}]],[['wings',{type:'bat',col:'S'}],['collar',{type:'high',col:'S'}],['earrings',{col:'M'}]]],
  sawback:[[['tail',{col:'C'}],['mohawk',{col:'M'}],['crown',{col:'M',n:5}]],[['tail',{col:'C',tip:0xa86a3a}],['spikes',{col:'M',n:7}],['strap',{ammo:0xa86a3a}]]],
  resect:[[['beak',{col:0xe8e8ee}],['hood',{up:1,col:0x8a8a96}],['gauntlets',{k:'leather',col:'M'}]],[['strap',{ammo:'M',dir:-1}],['mask',{col:'C'}],['hat',{col:0x0a0a0c}]]],
  cushion:[[['headband',{col:'M'}],['sash',{col:'M'}],['wristbands',{col:'A'}]],[['medal',{col:'C'}],['laurel',{col:'C'}],['chain',{col:'C'}]]],
  chimera:[[['tendrils',{col:'M',k:'rubber'}],['horns',{col:0xd8c8a0,len:.22}],['aura',{col:'A'}]],[['chain',{col:0x6a6a72}],['bones',{spine:1,col:'A'}],['shoulderspikes',{col:'A',k:'bone'}]]],
  hollow:[[['skullmask',{col:'C',eyes:'A'}],['horns',{col:'C'}],['chain',{col:'M'}]],[['flamecrest',{col:'A'}],['shards',{col:'A',glow:1}]]],
  hemlock:[[['furtrim',{col:0xf0f0ea}],['antlers',{col:0xd8d8d0}],['hood',{up:1,col:'C'}]],[['skullmask',{col:0xd8c8a8,eyes:'A'}],['halo',{col:'A',r:.2}],['plume',{col:0x1a0606}]]],
  heir:[[['scarf',{col:'M'}],['headband',{col:'M'}]],[['hood',{up:1,col:'C'}],['orbs',{col:'M',n:3}],['mask',{col:0x0a0a0a}]]],
  torrent:[[['shades',{}],['orbs',{col:0xd8e4f0,n:5,r:.55}]],[['aura',{col:'M'}],['flamecrest',{col:'M'}]]],
  zanshin:[[['halo',{col:'M'}],['sheathback',{col:'C'}],['scarf',{col:'C'}]],[['scarf',{col:'M',wraps:3}],['flamecrest',{col:'M'}]]],
  oldguard:[[['hat',{col:0x0a0a10}],['badge',{col:'M'}],['shades',{}]],[['hardhat',{col:'M'}],['strap',{ammo:'A'}],['goggles',{forehead:1,lens:'A'}]]],
  hopstar:[[['headset',{col:'C'}],['stars',{col:'M'}],['ears',{type:'bunny',col:'C',k:'cloth'}]],[['visor',{col:'M'}],['stars',{col:'A'}],['earrings',{col:'M'}]]],
  headliner:[[['shades',{}],['chain',{col:'M'}],['cape',{col:'S'}]],[['stars',{col:'A'}],['visor',{col:'A'}],['epaulettes',{col:0xd8dce4}]]],
  skitter:[[['backpack',{col:'S'}],['cap',{col:'M'}],['goggles',{forehead:1,lens:'M'}]],[['headband',{col:'M'}],['shades',{}],['scarf',{col:'C'}]]],
  decree:[[['crown',{col:'M',gem:'A'}],['cape',{col:'S'}],['runes',{col:'M'}]],[['circlet',{col:'M'}],['epaulettes',{col:'M'}],['halo',{col:'A'}]]],
  verdict:[[['skullmask',{col:'C',eyes:'M'}],['scarf',{col:'M',wraps:3}],['spikes',{col:'S'}]],[['hood',{up:1,col:'S'}],['chain',{col:'M'}],['visor',{col:'M'}]]],
  corrosa:[[['antlers',{col:'C',k:'plastic'}],['crown',{col:'M',n:5,gem:'A'}],['tail',{col:'C',k:'rubber'}]],[['ears',{col:'C',k:'cloth'}],['stars',{col:'A'}],['headband',{col:'M'}]]],
  legion:[[['mask',{col:'C'}],['strap',{ammo:'M'}],['hood',{up:1,col:'S'}]],[['halo',{col:'M'}],['chain',{col:'M'}],['orbs',{col:'A',n:3}]]],
  recoil:[[['strap',{ammo:'A'}],['visor',{col:'C'}],['earrings',{col:'M'}]],[['monocle',{col:'M',lens:'A'}],['headset',{col:'S'}],['backpack',{col:'S'}]]]};
// universal skins (any fighter)
const ACC_U={gilded:[['crown',{col:'C',gem:'A'}],['chain',{col:'C'}],['epaulettes',{col:'C'}],['aura',{col:'A'}]],
  obsidian:[['shoulderspikes',{col:'C',k:'metal'}],['shards',{col:0x2a2a34,k:'metal'}],['horns',{col:0x08080c}]],
  neon:[['visor',{col:'M'}],['orbs',{col:'A',n:4}],['headset',{col:'C'}]],
  chrome:[['wings',{type:'mech',col:'C'}],['visor',{col:'A'}],['jets',{col:'A'}]],
  prism:[['halo',{col:'M'}],['wings',{type:'energy',col:'A'}],['stars',{col:'M'}]],
  // unlockable costumes (progress.js / meta.js)
  academy:[['tie',{col:'A'}],['badge',{col:'A'}],['cap',{col:'C'}]],
  licensed:[['badge',{col:'A'}],['epaulettes',{col:'M'}],['headset',{col:'C'}]],
  veteran:[['scarf',{col:'M'}],['strap',{ammo:'A'}],['medal',{col:'A'}]],
  elite:[['circlet',{col:'C'}],['shoulderspikes',{glow:1,col:'C'}],['cape',{col:'S'}]],
  severance:[['horns',{col:0x0a0408,len:.22}],['runes',{col:'A'}],['chain',{col:'C'}]],
  legend:[['crown',{col:'M',gem:'A'}],['wings',{type:'energy',col:'M'}],['aura',{col:'M'}]],
  season1:[['cape',{col:'M'}],['headband',{col:'M'}],['stars',{col:'A'}]]};
const ACC_NAME={crown:'crown',halo:'halo',flamecrest:'flame crest',orbs:'orbiting orbs',shards:'floating shards',stars:'star ring',petals:'drifting petals',rings:'energy rings',runes:'rune circle',
  wings:'wings',tail:'tail',tendrils:'tendrils',antlers:'antlers',ears:'ears',mohawk:'crest',plume:'plume',tophat:'top hat',monocle:'monocle',visor:'glowing visor',skullmask:'skull mask',beak:'plague beak',
  fins:'fins',rods:'lightning rods',shoulderspikes:'shoulder spikes',aura:'aura ring',medal:'medal',laurel:'laurel',flower:'flower pin',jets:'jets',spoiler:'spoiler',gem:'gem',cape:'cape',
  horns:'horns',circlet:'circlet',scarf:'scarf',goggles:'goggles',shades:'shades',mask:'mask',hood:'hood',chain:'chain',epaulettes:'epaulettes',sash:'sash',pauldrons:'pauldrons',
  earrings:'earrings',headset:'headset',hat:'hat',cap:'cap',hardhat:'hard hat',headband:'headband',tanks:'tanks',badge:'badge',backpack:'backpack',sheathback:'sheath',strap:'bandolier',
  furtrim:'fur trim',collar:'collar',tie:'tie',bones:'bone plates',spikes:'back spikes',aiguillette:'braid',gauntlets:'gauntlets',wristbands:'wristbands'};
function accFor(hid,sid){if(!sid||sid==='default')return null;if(ACC_U[sid])return ACC_U[sid];const m=/^h(\d)$/.exec(sid);return m&&ACC_SKIN[hid]?ACC_SKIN[hid][+m[1]]||null:null;}
function accLabel(hid,sid){const L=accFor(hid,sid);if(!L)return '';const seen=[];L.forEach(([n,o])=>{let t=ACC_NAME[n]||n;if(n==='wings'&&o&&o.type&&o.type!=='feather')t=o.type+' wings';if(seen.indexOf(t)<0)seen.push(t);});return seen.join(' · ');}

const _accSH=skinHero;skinHero=function(h,sid){const r=_accSH(h,sid);if(r&&r!==h){const L=accFor(h.id,sid);if(L)r.skinAcc=L;}return r;};
const _accBR=buildRig;buildRig=function(h,sc){const R=_accBR.apply(this,arguments);
  if(h&&h.skinAcc&&R&&R.head&&R.spine&&typeof cosCtx==='function'){try{if(!R.mats)R.mats=[];const G=cosCtx(R,h);
    for(const [n,o] of h.skinAcc){const f=ACC_P[n]||COS_PARTS[n];if(!f){console.warn('no accessory',n);continue;}try{f(G,Object.assign({},o||{}));}catch(e){console.warn('accessory',h.id,n,e);}}
    if(G.anim.length)R.cosAnim=(R.cosAnim||[]).concat(G.anim);}catch(e){console.warn('skinacc',h.id,e);}}
  return R;};

/* PER-FIGHTER UNIVERSAL SKINS — the shared skins (all but Gilded, Obsidian and Chrome) are no longer identical on
   everyone: each fighter gets its own version. The colours blend the skin's palette with that fighter's own colours,
   and the accessories are a different combination for every fighter, drawn from a themed pool per skin (at most one
   piece per head-top / eyes / back slot, so nothing clashes). Same fighter + same skin always gives the same look. */
const ACC_POOL={
  neon:[['visor',{col:'A'}],['orbs',{col:'A',n:4}],['headset',{col:'C'}],['mohawk',{glow:1,col:'A'}],['rods',{col:'A'}],['stars',{col:'A'}],['rings',{col:'A'}],['shoulderspikes',{glow:1,col:'A'}],['flamecrest',{col:'A'}],['aura',{col:'A'}]],
  prism:[['halo',{col:'M'}],['wings',{type:'energy',col:'A'}],['stars',{col:'M'}],['shards',{col:'A',glow:1}],['orbs',{col:'M',n:5}],['aura',{col:'A'}],['rings',{col:'M'}],['circlet',{col:'M'}],['petals',{col:'M'}],['gem',{col:'A'}],['visor',{col:'M'}],['earrings',{col:'M'}]],
  academy:[['tie',{col:'A'}],['badge',{col:'A'}],['cap',{col:'C'}],['backpack',{col:'S'}],['headband',{col:'A'}],['scarf',{col:'A'}],['earrings',{col:'A'}],['goggles',{forehead:1,lens:'A'}],['sash',{col:'A'}]],
  licensed:[['badge',{col:'A'}],['epaulettes',{col:'M'}],['headset',{col:'C'}],['aiguillette',{col:'A'}],['medal',{col:'A'}],['cape',{col:'C'}],['collar',{type:'high',col:'C'}],['visor',{col:'A'}],['shades',{}]],
  veteran:[['scarf',{col:'M'}],['strap',{ammo:'A'}],['medal',{col:'A'}],['hat',{col:'S'}],['goggles',{forehead:1,lens:'A'}],['bracers',{col:'M'}],['pouches',{col:'M'}],['headband',{col:'M'}],['furtrim',{col:'A'}]],
  elite:[['circlet',{col:'C'}],['shoulderspikes',{glow:1,col:'C'}],['cape',{col:'S'}],['crown',{col:'C',gem:'A'}],['epaulettes',{col:'C'}],['visor',{col:'C'}],['gem',{col:'C'}],['aura',{col:'C'}],['pauldrons',{k:'gold',col:'C'}]],
  severance:[['horns',{col:0x0a0408,len:.22}],['runes',{col:'A'}],['chain',{col:'C'}],['skullmask',{col:0xd8d0e0,eyes:'A'}],['tendrils',{glow:1,col:'A'}],['wings',{type:'bat',col:'S'}],['shards',{col:'A',glow:1}],['hood',{up:1,col:'S'}],['mask',{col:'S'}]],
  legend:[['crown',{col:'M',gem:'A'}],['wings',{type:'energy',col:'M'}],['aura',{col:'M'}],['halo',{col:'M'}],['laurel',{col:'M'}],['cape',{col:'C'}],['stars',{col:'M'}],['gem',{col:'M'}],['shards',{col:'M',glow:1}]],
  season1:[['cape',{col:'M'}],['headband',{col:'M'}],['stars',{col:'A'}],['badge',{col:'A'}],['scarf',{col:'M'}],['epaulettes',{col:'A'}],['visor',{col:'A'}],['medal',{col:'A'}],['orbs',{col:'M',n:3}]]};
const ACC_SLOT={crown:'top',cap:'top',hat:'top',hood:'top',tophat:'top',plume:'top',mohawk:'top',flamecrest:'top',laurel:'top',circlet:'top',headband:'top',hardhat:'top',beanie:'top',
  visor:'eyes',shades:'eyes',goggles:'eyes',mask:'eyes',skullmask:'eyes',beak:'eyes',monocle:'eyes',
  cape:'back',wings:'back',backpack:'back',jets:'back',runes:'back',tendrils:'back',tanks:'back',
  orbs:'orbit',shards:'orbit',stars:'orbit',petals:'orbit',rings:'orbit'};
const ACC_COMBOS={};
function accCombos(sid){if(ACC_COMBOS[sid])return ACC_COMBOS[sid];const P=ACC_POOL[sid],n=P.length,out=[];
  for(let a=0;a<n;a++)for(let b=a+1;b<n;b++)for(let c=b+1;c<n;c++){const L=[P[a],P[b],P[c]],seen={};let ok=true;for(const [k] of L){const s=ACC_SLOT[k];if(!s)continue;if(seen[s]){ok=false;break;}seen[s]=1;}if(ok)out.push(L);}
  // a fixed shuffle (seeded by the skin id) so neighbouring fighters in the roster don't get near-identical sets
  let h=0;for(const ch of sid)h=(h*31+ch.charCodeAt(0))>>>0;const rnd=()=>{h=(h*1664525+1013904223)>>>0;return h/4294967296;};
  for(let i=out.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[out[i],out[j]]=[out[j],out[i]];}
  return ACC_COMBOS[sid]=out;}
function accHeroIdx(hid){const i=HEROES.findIndex(h=>h.id===hid);return i<0?0:i;}
const _accFor0=accFor;accFor=function(hid,sid){if(ACC_POOL[sid]){const C=accCombos(sid);return C[accHeroIdx(hid)%C.length];}return _accFor0(hid,sid);};
// colours: blend the skin palette with the fighter's own
function accMix(a,b,t){if(a==null)return b;if(b==null)return a;const A=new THREE.Color(a),B=new THREE.Color(b);return A.lerp(B,t).getHex();}
const ACC_TINT={neon:[.15,.35,.85],prism:[.2,.3,.45],academy:[.25,.35,.55],licensed:[.25,.35,.55],veteran:[.25,.4,.5],elite:[.2,.3,.5],severance:[.2,.35,.6],legend:[.15,.3,.5],season1:[.2,.35,.55]};
const _accSD=skinDef;skinDef=function(hid,sid){const d=_accSD(hid,sid);if(!d||!ACC_TINT[sid])return d;const h=HEROES.find(x=>x.id===hid);if(!h)return d;const [tS,tM,tG]=ACC_TINT[sid];
  return Object.assign({},d,{suit:accMix(d.suit,h.suit,tS),main:accMix(d.main,h.mainCol!=null?h.mainCol:h.color,tM),trim:accMix(d.trim,h.color,tM),glow:accMix(d.glow!=null?d.glow:h.accent,h.accent,tG)});};
