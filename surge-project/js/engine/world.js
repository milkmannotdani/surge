/* ======================== CITYTEX ======================== */
/* City textures, all drawn on canvases at load (no image files).
   Compared to the first versions they are:
   - sharper: canvases are drawn at 2x on HIGH graphics (CTQ), in the same layout units, so building UVs still line up
   - lit properly: every surface carries a normal map (paver bevels, window recesses, sills, tile grout, planks) and a
     roughness/metalness map (glass is glossy and reflects the sky, concrete and wood are matte, tar seams shine)
   - weathered: tone variation, grain, rain streaks under sills, sealed cracks, oil stains, tyre tracks, worn paint
   Window textures keep the 3 floors x 4 windows tile (128x192 units) that world.js maps with boxUV(8,12). */
const CTQ=GFX.high?2:1;
function ctCv(w,h){const [c,g]=cv(Math.round(w*CTQ),Math.round(h*CTQ));g.scale(CTQ,CTQ);return [c,g];}
// per-pixel grain: aggregate in concrete and asphalt, dust on paint
function ctGrain(g,amt,colour){const c=g.canvas,im=g.getImageData(0,0,c.width,c.height),d=im.data;
  for(let i=0;i<d.length;i+=4){const n=(Math.random()-.5)*amt;d[i]+=n;d[i+1]+=colour?(Math.random()-.5)*amt:n;d[i+2]+=colour?(Math.random()-.5)*amt:n;}g.putImageData(im,0,0);}
// smooth, seamlessly tiling low-frequency noise blended over the canvas (big stains, sun bleaching, patchy repairs)
function ctCloud(g,w,h,n,alpha,mode,lo,hi){const [s,sg]=cv(n+2,n+2),v=[];for(let i=0;i<n*n;i++)v.push(lo+Math.random()*(hi-lo));
  const im=sg.createImageData(n+2,n+2);for(let y=0;y<n+2;y++)for(let x=0;x<n+2;x++){const k=v[((y+n-1)%n)*n+((x+n-1)%n)]|0,i=(y*(n+2)+x)*4;im.data[i]=im.data[i+1]=im.data[i+2]=k;im.data[i+3]=255;}
  sg.putImageData(im,0,0);g.save();g.globalAlpha=alpha;g.globalCompositeOperation=mode||'overlay';g.imageSmoothingEnabled=true;g.drawImage(s,1,1,n,n,0,0,w,h);g.restore();}
// height canvas -> tangent-space normal map (green points up the texture, which is what three.js expects)
function ctNormal(hc,str){const w=hc.width,h=hc.height,src=hc.getContext('2d').getImageData(0,0,w,h).data;const [c,g]=cv(w,h);const out=g.createImageData(w,h),o=out.data;
  const H=(x,y)=>src[(((y+h)%h)*w+((x+w)%w))*4]/255;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=(H(x-1,y)-H(x+1,y))*str,dy=(H(x,y+1)-H(x,y-1))*str,l=Math.hypot(dx,dy,1),i=(y*w+x)*4;
    o[i]=(dx/l*.5+.5)*255;o[i+1]=(dy/l*.5+.5)*255;o[i+2]=(1/l*.5+.5)*255;o[i+3]=255;}
  g.putImageData(out,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;}
function ctData(c){const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;}
function ctRep(t){t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}
function ctShade(hex,k){const c=new THREE.Color(hex);if(k>0)c.lerp(new THREE.Color(1,1,1),k);else c.multiplyScalar(1+k);return '#'+c.getHexString();}
// a wandering crack; tar-sealed ones are glossy (low roughness) and sit slightly proud
function ctCrack(L,x,y,len,ang,wd,col,seal){const P=[[x,y]];let a=ang;for(let s=0;s<len;s+=rand(3,7)){a+=rand(-.6,.6);x+=Math.cos(a)*5;y+=Math.sin(a)*5;P.push([x,y]);}
  const line=(g,st,lw)=>{g.strokeStyle=st;g.lineWidth=lw;g.lineJoin='round';g.lineCap='round';g.beginPath();P.forEach(([px,py],i)=>i?g.lineTo(px,py):g.moveTo(px,py));g.stroke();};
  line(L.g,col,wd);if(L.h)line(L.h,seal?'rgba(200,200,200,.55)':'rgba(0,0,0,.8)',wd*.8);if(L.o&&seal)line(L.o,'rgb(0,70,0)',wd);
  if(!seal&&Math.random()<.6){const b=P[Math.floor(P.length/2)];ctCrack({g:L.g,h:L.h},b[0],b[1],len*.4,ang+rand(-1.2,1.2),wd*.6,col,false);}}
// dirty water running down from a ledge
function ctStreaks(g,x0,x1,y,n,len,a){for(let i=0;i<n;i++){const sx=rand(x0,x1),l=rand(len*.3,len),gr=g.createLinearGradient(0,y,0,y+l);
  gr.addColorStop(0,`rgba(22,18,14,${a})`);gr.addColorStop(1,'rgba(22,18,14,0)');g.fillStyle=gr;g.fillRect(sx,y,rand(.6,2.4),l);}}
// general weathering for a facade tile
function ctGrime(g,w,h,k){ctCloud(g,w,h,3,.35*k,'overlay',60,200);ctCloud(g,w,h,9,.18*k,'soft-light',40,220);ctStreaks(g,0,w,0,Math.round(10*k),h*.45,.12*k);
  const gr=g.createLinearGradient(0,h*.82,0,h);gr.addColorStop(0,'rgba(30,26,20,0)');gr.addColorStop(1,`rgba(30,26,20,${.12*k})`);g.fillStyle=gr;g.fillRect(0,h*.82,w,h*.18);ctGrain(g,14*k);}
// four contexts drawn together: colour, emissive, rough/metal (G = roughness, B = metalness), height
function ctLayers(w,h,base,rough,metal){const [c,g]=ctCv(w,h),[e,eg]=ctCv(w,h),[o,og]=ctCv(w,h),[hc,hg]=ctCv(w,h);
  g.fillStyle=base||'#808080';g.fillRect(0,0,w,h);eg.fillStyle='#000';eg.fillRect(0,0,w,h);og.fillStyle=`rgb(0,${(rough==null?.85:rough)*255|0},${(metal||0)*255|0})`;og.fillRect(0,0,w,h);
  hg.fillStyle='#808080';hg.fillRect(0,0,w,h);return {c,g,e,eg,o,og,hc,hg,L:{g,e:eg,o:og,h:hg}};}
function ctRect(ctx,st,x,y,w,h){if(!ctx)return;ctx.fillStyle=st;ctx.fillRect(x,y,w,h);}

/* ---------- windows ---------- */
const CT_CURT=['#c8b8a0','#8a9ab8','#b88a8a','#e8e0d0','#9ab89a','#d8c890','#a890b8','#f0ece4','#6a7a98'];
// one window: reveal, glass (sky reflection or a lit room), curtains / blinds / a plant, frame + mullion, sill and the streaks under it
function ctWin(L,x,y,w,h,O){O=O||{};const g=L.g,e=L.e,fr=O.frame||'#9aa0a8',fw=O.fw||1.3,lit=!!O.lit,col=O.col||'#ffd59a';
  ctRect(g,'rgba(0,0,0,.5)',x-1.1,y-1.1,w+2.2,h+2.2);ctRect(L.h,'#262626',x-.6,y-.6,w+1.2,h+1.2);
  if(lit){const gr=g.createLinearGradient(x,y,x,y+h);gr.addColorStop(0,ctShade(col,.25));gr.addColorStop(.6,col);gr.addColorStop(1,ctShade(col,-.5));g.fillStyle=gr;g.fillRect(x,y,w,h);
    e.globalAlpha=rand(.55,1);const ge=e.createLinearGradient(x,y,x,y+h);ge.addColorStop(0,ctShade(col,.3));ge.addColorStop(1,ctShade(col,-.55));e.fillStyle=ge;e.fillRect(x,y,w,h);e.globalAlpha=1;
    for(let i=0;i<2;i++){const fw2=rand(w*.2,w*.5),fh=rand(h*.12,h*.32),fx=x+rand(0,w-fw2);ctRect(g,'rgba(24,16,10,.4)',fx,y+h-fh,fw2,fh);ctRect(e,'rgba(0,0,0,.5)',fx,y+h-fh,fw2,fh);}}
  else{const t=rand(-.18,.12),gr=g.createLinearGradient(x,y,x+w*.6,y+h);gr.addColorStop(0,ctShade(O.sky||'#a4b8cc',t));gr.addColorStop(.45,ctShade('#435670',t));gr.addColorStop(1,'#0e131b');g.fillStyle=gr;g.fillRect(x,y,w,h);
    ctRect(g,'rgba(0,0,0,.28)',x+rand(0,w*.5),y+h*.55,rand(w*.2,w*.5),h*.45);}
  if(O.dress!==false){const it=Math.random(),cc=pick(CT_CURT);
    if(it<.3){const cw=rand(.16,.42)*w;[[x,cw],[x+w-cw*rand(.5,1),cw]].forEach(([cx,c2])=>{c2=Math.min(c2,x+w-cx);g.globalAlpha=lit?.88:.6;ctRect(g,cc,cx,y,c2,h);g.globalAlpha=1;
        for(let s=cx+.6;s<cx+c2;s+=2.1)ctRect(g,'rgba(0,0,0,.18)',s,y,.8,h);ctRect(e,'rgba(0,0,0,.6)',cx,y,c2,h);});}
    else if(it<.52){const bd=rand(.25,1)*h;for(let s=y;s<y+bd;s+=1.7){ctRect(g,lit?'rgba(255,248,236,.4)':'rgba(214,220,228,.3)',x,s,w,.9);ctRect(e,'rgba(0,0,0,.55)',x,s+.9,w,.8);}}
    else if(it<.6){g.fillStyle='#2e5a2a';g.beginPath();g.ellipse(x+w*.24,y+h*.86,w*.17,h*.13,0,0,7);g.fill();ctRect(g,'#6a4a2a',x+w*.16,y+h*.9,w*.16,h*.1);}}
  g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.fillStyle=`rgba(255,255,255,${rand(.04,.13)})`;const sx=x+rand(-w*.3,w*.6);
  g.beginPath();g.moveTo(sx,y);g.lineTo(sx+w*.32,y);g.lineTo(sx+w*.08,y+h);g.lineTo(sx-w*.24,y+h);g.fill();g.restore();
  ctRect(L.o,'rgb(0,20,70)',x,y,w,h);
  const bars=[[x,y,w,fw],[x,y+h-fw,w,fw],[x,y,fw,h],[x+w-fw,y,fw,h]];if(O.mull!==0)bars.push([x+w/2-fw*.45,y,fw*.9,h]);if(O.transom)bars.push([x,y+h*O.transom,w,fw*.8]);
  bars.forEach(b=>{ctRect(g,fr,...b);ctRect(L.h,'#b8b8b8',...b);ctRect(L.o,'rgb(0,120,210)',...b);});ctRect(g,'rgba(255,255,255,.14)',x,y,w,.45);
  if(O.sill!==false){ctRect(g,O.sillC||'#b4b0a6',x-2,y+h+.3,w+4,2);ctRect(g,'rgba(255,255,255,.18)',x-2,y+h+.3,w+4,.5);ctRect(g,'rgba(0,0,0,.38)',x-2,y+h+2.3,w+4,.9);
    ctRect(L.h,'#e8e8e8',x-2,y+h+.3,w+4,2);ctStreaks(g,x-1,x+w+1,y+h+2.4,4,O.streak||18,.24);}}
// a split-system condenser hung on the wall
function ctAC(L,x,y,s){s=s||1;const w=9*s,h=6.4*s,g=L.g;ctRect(g,'rgba(0,0,0,.3)',x+.8,y+.8,w,h);ctRect(g,'#d6d6d0',x,y,w,h);ctRect(g,'rgba(0,0,0,.12)',x,y+h-1,w,1);
  g.fillStyle='#3a3c40';g.beginPath();g.arc(x+w*.38,y+h/2,h*.36,0,7);g.fill();g.strokeStyle='#9a9c9e';g.lineWidth=.35;for(let r=h*.1;r<h*.36;r+=h*.08){g.beginPath();g.arc(x+w*.38,y+h/2,r,0,7);g.stroke();}
  ctRect(g,'#b0b0aa',x+w*.75,y+1,w*.18,h-2);ctRect(L.h,'#d8d8d8',x,y,w,h);ctRect(L.o,'rgb(0,150,40)',x,y,w,h);ctStreaks(g,x,x+w,y+h,2,10,.2);}
function windowTex(wall,litP,hue,style){const W=128,H=192,T=ctLayers(W,H,wall,.9,.02),{g,hg}=T,L=T.L;
  ctCloud(g,W,H,3,.4,'overlay',60,200);ctGrain(hg,22);
  const fr=Math.random()<.55?'#a6acb4':'#26282d',lit=()=>Math.random()<litP,col=()=>Math.random()<.75?(hue||'#ffd59a'):'#cfe9ff';
  if(style==='brick'){for(let r=0;r*3<H;r++){const y=r*3,off=(r%2)*4;for(let x=-8;x<W;x+=8){const t=rand(-1,1);g.fillStyle=t>0?`rgba(255,210,170,${t*.12})`:`rgba(0,0,0,${-t*.14})`;g.fillRect(x+off,y,7.6,2.6);
      ctRect(g,'rgba(0,0,0,.2)',x+off+7.6,y,.4,3);ctRect(hg,'#5a5a5a',x+off+7.6,y,.45,3);}ctRect(g,'rgba(0,0,0,.2)',0,y+2.6,W,.4);ctRect(hg,'#5a5a5a',0,y+2.6,W,.45);}}
  else{for(let k=0;k<=4;k++){ctRect(g,'rgba(0,0,0,.18)',k*32-.5,0,1,H);ctRect(hg,'#5c5c5c',k*32-.6,0,1.2,H);}}
  for(let f=0;f<3;f++){const fy=f*64;
    // floor slab band with a drip edge
    ctRect(g,'rgba(255,255,255,.08)',0,fy+55,W,6.5);ctRect(g,'rgba(0,0,0,.25)',0,fy+61.5,W,1);ctRect(g,'rgba(0,0,0,.18)',0,fy+54.2,W,.8);ctRect(hg,'#a8a8a8',0,fy+55,W,6.5);
    ctStreaks(g,0,W,fy+62.5,5,14,.14);
    if(style==='band'){const on=Math.random()<litP*1.4,c=col();for(let k=0;k<8;k++)ctWin(L,k*16+.7,fy+11,14.6,36,{lit:on&&Math.random()<.85,col:c,frame:fr,mull:0,sill:false,transom:.22});
      ctRect(g,'#9a978f',0,fy+47.3,W,2);ctRect(hg,'#e0e0e0',0,fy+47.3,W,2);ctStreaks(g,0,W,fy+49.5,8,12,.2);}
    else if(style==='tall'){for(let k=0;k<4;k++){ctWin(L,k*32+8,fy+5,16,46,{lit:lit(),col:col(),frame:fr,mull:0,transom:.2});}}
    else for(let k=0;k<4;k++){const x=k*32+5,y=fy+8;ctWin(L,x,y,22,40,{lit:lit(),col:col(),frame:fr,transom:.26});if(Math.random()<.16)ctAC(L,x+(Math.random()<.5?-1:14),y+42.6,.9);}}
  ctGrime(g,W,H,.8);
  const a=ctRep(tex(T.c)),b=ctRep(tex(T.e)),ro=ctData(T.o),n=ctNormal(T.hc,2.4);return [a,b,ro,n];}

/* ---------- facades for the building kinds ---------- */
// draw(g,e,w,h,o,hg,L): colour, emissive, rough/metal, height (see ctLayers). Opts: grime (0 = none), bump (normal strength)
function facMat(w,h,draw,emI,extra,opt){opt=opt||{};const X=extra||{},T=ctLayers(w,h,'#808080',X.roughness!=null?X.roughness:.6,X.metalness!=null?X.metalness:.2);
  draw(T.g,T.eg,w,h,T.og,T.hg,T.L);if(opt.grime!==0)ctGrime(T.g,w,h,opt.grime||1);
  const a=ctRep(tex(T.c)),b=ctRep(tex(T.e)),r=ctData(T.o),n=ctNormal(T.hc,opt.bump||2.2);
  return new THREE.MeshStandardMaterial(Object.assign({map:a,emissiveMap:b,emissive:0xffffff,emissiveIntensity:emI||1.2,envMapIntensity:1.2},X,
    {roughness:1,metalness:1,roughnessMap:r,metalnessMap:r,normalMap:n,normalScale:new THREE.Vector2(.85,.85)}));}
// glass office tower: curtain wall, fritted spandrels hiding the slabs, whole floors lit at once
const glassFac=facMat(128,192,(g,e,w,h,o,hg)=>{ctRect(g,'#1c2a3a',0,0,128,192);
  for(let f=0;f<3;f++){const fy=f*64,litF=Math.random()<.42;
    ctRect(g,'#25323f',0,fy+50,128,14);for(let x=0;x<128;x+=1.5)ctRect(g,'rgba(255,255,255,.035)',x,fy+50,.6,14);ctRect(o,'rgb(0,70,170)',0,fy+50,128,14);ctRect(hg,'#707070',0,fy+50,128,14);
    for(let k=0;k<4;k++){const x=k*32+1.2,y=fy+.8,ww=29.6,hh=49;const t=rand(-.12,.12);
      const gr=g.createLinearGradient(x,y,x+ww*.3,y+hh);gr.addColorStop(0,ctShade('#b6cadb',t));gr.addColorStop(.35,ctShade('#6c88a4',t));gr.addColorStop(.7,'#2a4058');gr.addColorStop(1,'#142233');g.fillStyle=gr;g.fillRect(x,y,ww,hh);
      g.save();g.beginPath();g.rect(x,y,ww,hh);g.clip();for(let i=0;i<3;i++){g.fillStyle=`rgba(255,255,255,${rand(.05,.14)})`;g.beginPath();g.ellipse(x+rand(0,ww),y+rand(0,hh*.5),rand(6,16),rand(2,5),0,0,7);g.fill();}g.restore();
      if(litF&&Math.random()<.85){const a=rand(.35,.75);e.globalAlpha=a;ctRect(e,'#cfe6ff',x,y,ww,hh);e.globalAlpha=1;ctRect(g,'rgba(210,230,255,.35)',x,y,ww,hh);
        for(let s=y+3;s<y+hh*.5;s+=9){ctRect(e,'rgba(255,255,255,.9)',x+2,s,ww-4,1);ctRect(g,'rgba(255,255,255,.4)',x+2,s,ww-4,1);}
        ctRect(e,'rgba(0,0,0,.45)',x,y+hh*.72,ww,hh*.28);ctRect(g,'rgba(20,30,40,.35)',x,y+hh*.72,ww,hh*.28);}
      if(Math.random()<.3){const bd=rand(.2,.9)*hh;for(let s=y;s<y+bd;s+=1.6){ctRect(g,'rgba(220,226,232,.3)',x,s,ww,.8);ctRect(e,'rgba(0,0,0,.6)',x,s+.8,ww,.8);}}
      ctRect(o,'rgb(0,16,95)',x,y,ww,hh);}
    [[0,fy+49.6,128,1.6],[0,fy+63.2,128,1.6]].forEach(b=>{ctRect(g,'#aeb8c4',...b);ctRect(hg,'#c0c0c0',...b);ctRect(o,'rgb(0,90,235)',...b);});}
  for(let k=0;k<=4;k++){const b=[k*32-1.2,0,2.4,192];ctRect(g,'#a8b4c0',...b);ctRect(g,'rgba(0,0,0,.25)',k*32+.8,0,.4,192);ctRect(hg,'#d0d0d0',...b);ctRect(o,'rgb(0,90,235)',...b);}
},1,{roughness:.12,metalness:.85},{grime:.25,bump:2.6});
// apartment ("mansion"): small tiles, balcony sliding doors with curtains, condensers by the doors
const aptFac=facMat(128,192,(g,e,w,h,o,hg,L)=>{ctRect(g,'#d6d0c2',0,0,128,192);
  for(let y=0;y<192;y+=3){for(let x=(y/3%2)*3;x<128;x+=6){const t=rand(-1,1);ctRect(g,t>0?`rgba(255,255,255,${t*.08})`:`rgba(0,0,0,${-t*.08})`,x,y,5.6,2.6);}ctRect(g,'rgba(0,0,0,.08)',0,y+2.6,128,.4);ctRect(hg,'#6a6a6a',0,y+2.6,128,.4);}
  for(let f=0;f<3;f++){const fy=f*64;ctRect(g,'#e2dcd0',0,fy+56,128,8);ctRect(g,'rgba(0,0,0,.22)',0,fy+63.4,128,.8);ctRect(hg,'#b0b0b0',0,fy+56,128,8);ctStreaks(g,0,128,fy+64,6,12,.12);
    for(let k=0;k<2;k++){const x=9+k*62,y=fy+9;ctWin(L,x,y,46,45,{lit:Math.random()<.5,col:pick(['#ffd59a','#ffe9c4','#ffcf8a','#cfe9ff']),frame:'#b4b8bc',fw:1.5,sill:false});
      ctRect(g,'#8a8e94',x+22.3,y,1.4,45);if(Math.random()<.55)ctAC(L,x+(k?-11:47.5),fy+47,.95);}}
},1,{roughness:.75,metalness:.05},{grime:.9});
// small shop buildings: glazed tile with grout, framed windows, a gas pipe running down the wall
const shopFacs=['#c8b8a0','#a8b4b0','#b89a8a','#9aa0b8'].map(col=>facMat(128,128,(g,e,w,h,o,hg,L)=>{ctRect(g,col,0,0,128,128);
  for(let y=0;y<128;y+=4){for(let x=0;x<128;x+=8){const t=rand(-1,1);ctRect(g,t>0?`rgba(255,255,255,${t*.1})`:`rgba(0,0,0,${-t*.1})`,x,y,7.6,3.6);ctRect(g,'rgba(0,0,0,.1)',x+7.6,y,.4,4);ctRect(hg,'#666',x+7.6,y,.4,4);}
    ctRect(g,'rgba(0,0,0,.1)',0,y+3.6,128,.4);ctRect(hg,'#666',0,y+3.6,128,.4);}ctRect(o,'rgb(0,110,20)',0,0,128,128);
  for(let k=0;k<2;k++){const x=12+k*60,y=20;ctWin(L,x,y,44,56,{lit:Math.random()<.55,col:pick(['#ffd59a','#ffc0d8','#bfe6ff','#e8ffd0']),frame:pick(['#a8acb2','#2a2c30','#e8e8e4']),transom:.22});
    if(Math.random()<.35)ctAC(L,x+30,y+60,.9);}
  const px=Math.random()<.5?4:122;ctRect(g,'#8c8a86',px,0,1.6,128);ctRect(g,'rgba(255,255,255,.25)',px,0,.5,128);ctRect(hg,'#d0d0d0',px,0,1.6,128);for(let y=10;y<128;y+=30)ctRect(g,'#5a5a58',px-.6,y,2.8,1.2);
  ctRect(g,'#8a8478',0,118,128,10);ctRect(g,'rgba(0,0,0,.25)',0,117.4,128,.8);ctRect(hg,'#a8a8a8',0,118,128,10);
},1,{roughness:.55,metalness:.05},{grime:1}));
// wooden ramen shop / izakaya: weathered planks with grain and knots, glowing paper screens
function ctPlanks(g,hg,o,x0,y0,w,h,bw,base){for(let x=x0;x<x0+w;x+=bw){const t=rand(-.18,.12);ctRect(g,ctShade(base,t),x,y0,bw-.6,h);ctRect(g,'rgba(0,0,0,.6)',x+bw-.6,y0,.6,h);ctRect(hg,'#909090',x,y0,bw-.6,h);ctRect(hg,'#303030',x+bw-.6,y0,.6,h);
    g.strokeStyle='rgba(0,0,0,.22)';g.lineWidth=.35;for(let i=0;i<3;i++){const ph=rand(0,6),gx=x+rand(1,bw-1.6);g.beginPath();for(let y=y0;y<=y0+h;y+=2)g.lineTo(gx+Math.sin(y*.15+ph)*.7,y);g.stroke();}
    if(Math.random()<.4){const ky=y0+rand(5,h-5);g.fillStyle='rgba(20,10,4,.55)';g.beginPath();g.ellipse(x+bw/2,ky,1.1,1.8,0,0,7);g.fill();}}
  ctRect(o,'rgb(0,215,0)',x0,y0,w,h);}
function ctShoji(g,e,hg,o,x,y,w,h,cell,frame){ctRect(g,'#f2e2bf',x,y,w,h);ctRect(e,'#ffd49a',x,y,w,h);const gr=g.createLinearGradient(x,y,x,y+h);gr.addColorStop(0,'rgba(255,240,210,.3)');gr.addColorStop(1,'rgba(120,80,40,.2)');g.fillStyle=gr;g.fillRect(x,y,w,h);
  ctRect(hg,'#505050',x,y,w,h);ctRect(o,'rgb(0,240,0)',x,y,w,h);g.fillStyle=frame;e.fillStyle='rgba(0,0,0,.85)';
  for(let cx=x;cx<=x+w+.1;cx+=cell){g.fillRect(cx-.6,y,1.2,h);e.fillRect(cx-.6,y,1.2,h);ctRect(hg,'#909090',cx-.6,y,1.2,h);}
  for(let cy=y;cy<=y+h+.1;cy+=cell*.75){g.fillRect(x,cy-.6,w,1.2);e.fillRect(x,cy-.6,w,1.2);ctRect(hg,'#909090',x,cy-.6,w,1.2);}
  g.strokeStyle=frame;g.lineWidth=3;g.strokeRect(x-1.5,y-1.5,w+3,h+3);ctRect(hg,'#c0c0c0',x-3,y-3,w+6,3);ctRect(hg,'#c0c0c0',x-3,y+h,w+6,3);}
const woodFac=facMat(128,128,(g,e,w,h,o,hg)=>{ctPlanks(g,hg,o,0,0,128,128,8,'#43291a');
  ctShoji(g,e,hg,o,16,30,96,50,16,'#2e1c10');ctRect(g,'#5a3a22',12,82,104,3);ctRect(hg,'#e0e0e0',12,82,104,3);
  const gr=g.createLinearGradient(0,0,0,14);gr.addColorStop(0,'rgba(0,0,0,.55)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,128,14);
},1.1,{roughness:.85,metalness:0},{grime:.6});
const woodGF=facMat(128,128,(g,e,w,h,o,hg)=>{ctPlanks(g,hg,o,0,0,128,128,6,'#352014');
  ctShoji(g,e,hg,o,14,24,100,70,10,'#2a180c');ctRect(g,'#1e120a',14,94,100,1.5);ctRect(g,'#4a3020',0,104,128,24);for(let x=0;x<128;x+=16)ctRect(g,'rgba(0,0,0,.4)',x,104,.8,24);ctRect(hg,'#b0b0b0',0,104,128,24);
},1.1,{roughness:.85,metalness:0},{grime:.5});
// convenience store: white composite panels, brand stripes, a bright glass front full of shelves
const konbiniFac=[['#2aa84a','#3a8ad8'],['#3a6ad8','#7ac8ff'],['#e8702a','#2a9a4a']].map(([a,b])=>facMat(128,64,(g,e,w,h,o,hg)=>{ctRect(g,'#f2f2ee',0,0,128,64);
  for(let x=0;x<=128;x+=32){ctRect(g,'rgba(0,0,0,.12)',x-.4,0,.8,64);ctRect(hg,'#5a5a5a',x-.4,0,.8,64);}ctRect(o,'rgb(0,90,60)',0,0,128,64);
  ctRect(g,a,0,14,128,10);ctRect(g,b,0,26,128,6);ctRect(g,'rgba(255,255,255,.25)',0,14,128,1);ctRect(e,'#3a3a3a',0,14,128,18);ctRect(hg,'#a0a0a0',0,14,128,18);ctStreaks(g,0,128,32,10,20,.1);
},1,{roughness:.4,metalness:.1},{grime:.45}));
const konbiniGF=facMat(128,128,(g,e,w,h,o,hg)=>{ctRect(g,'#d8dde2',0,0,128,128);{const kg=g.createLinearGradient(0,10,0,110);kg.addColorStop(0,'#eef4fa');kg.addColorStop(1,'#9aa2aa');g.fillStyle=kg;g.fillRect(6,10,116,100);const ke=e.createLinearGradient(0,10,0,110);ke.addColorStop(0,'#c8d4e0');ke.addColorStop(1,'#3a4048');e.fillStyle=ke;e.fillRect(6,10,116,100);}ctRect(o,'rgb(0,25,60)',6,10,116,100);ctRect(hg,'#303030',6,10,116,100);
  for(let r=0;r<3;r++){const sy=42+r*20;ctRect(g,'#b8c0c8',8,sy+12,112,2);for(let x=9;x<119;x+=rand(2.5,5)){const c=pick(['#e84a4a','#4a8ae8','#f0c040','#4ac06a','#f08a30','#ffffff','#a060d0']),ph=rand(5,11);
      ctRect(g,c,x,sy+12-ph,rand(1.8,3.6),ph);ctRect(e,ctShade(c,.2),x,sy+12-ph,2,ph);}}
  ctRect(g,'rgba(255,255,255,.7)',8,13,112,2.4);ctRect(e,'#ffffff',8,13,112,2.4);
  [[16,30,14,18,'#e8404a'],[92,28,18,12,'#2a7ae8']].forEach(([x,y,w2,h2,c])=>{ctRect(g,c,x,y,w2,h2);ctRect(g,'rgba(255,255,255,.6)',x+2,y+2,w2-4,2);});
  [[4,8,2,104],[122,8,2,104],[62,10,4,100],[4,8,120,2],[4,110,120,3]].forEach(b=>{ctRect(g,'#9aa4ae',...b);ctRect(hg,'#c0c0c0',...b);ctRect(o,'rgb(0,90,220)',...b);ctRect(e,'#000',...b);});
  g.fillStyle='rgba(255,255,255,.1)';g.beginPath();g.moveTo(20,10);g.lineTo(48,10);g.lineTo(30,110);g.lineTo(6,110);g.fill();
},.55,{roughness:.2,metalness:.3},{grime:.3});
// pachinko parlour: loud red and gold, rows of bulbs in chrome sockets
const pachiFac=facMat(128,128,(g,e,w,h,o,hg)=>{const gr=g.createLinearGradient(0,0,0,128);gr.addColorStop(0,'#c4102a');gr.addColorStop(1,'#6a0a3a');g.fillStyle=gr;g.fillRect(0,0,128,128);
  for(let y=0;y<128;y+=24){ctRect(g,'#d8a830',0,y,128,1.6);ctRect(g,'rgba(255,255,255,.5)',0,y,128,.4);ctRect(hg,'#d0d0d0',0,y,128,1.6);ctRect(o,'rgb(0,70,230)',0,y,128,1.6);}
  for(let y=6;y<128;y+=12)for(let x=6;x<128;x+=12){const c=pick(['#ffd23f','#ffffff','#ff5aa8','#5af0ff']);g.fillStyle='#c8c8cc';g.beginPath();g.arc(x,y,4.2,0,7);g.fill();g.fillStyle=c;g.beginPath();g.arc(x,y,3,0,7);g.fill();
    g.fillStyle='rgba(255,255,255,.7)';g.beginPath();g.arc(x-.9,y-.9,.9,0,7);g.fill();e.fillStyle=c;e.beginPath();e.arc(x,y,3.4,0,7);e.fill();
    hg.fillStyle='#e8e8e8';hg.beginPath();hg.arc(x,y,3.6,0,7);hg.fill();o.fillStyle='rgb(0,40,200)';o.beginPath();o.arc(x,y,4.2,0,7);o.fill();}
},2.2,{roughness:.4,metalness:.1},{grime:.3});
// shopping mall: big stone panels and a glass band
const mallFac=facMat(128,128,(g,e,w,h,o,hg,L)=>{for(let y=0;y<128;y+=16)for(let x=((y/16)%2)*16;x<160;x+=32){ctRect(g,ctShade('#e2dccf',rand(-.06,.04)),x-16,y,31.4,15.4);ctRect(hg,'#909090',x-16,y,31.4,15.4);}
  for(let y=0;y<128;y+=16){ctRect(g,'rgba(0,0,0,.18)',0,y+15.4,128,.6);ctRect(hg,'#505050',0,y+15.4,128,.6);}
  for(let k=0;k<8;k++)ctWin(L,k*16+.6,40,14.8,48,{lit:Math.random()<.35,col:'#d8eeff',frame:'#6a6e74',fw:.7,mull:0,sill:false,dress:false,sky:'#c4d4e2'});
  ctRect(g,'#cfc8b8',0,88,128,3);ctRect(hg,'#e0e0e0',0,88,128,3);ctStreaks(g,0,128,91,8,16,.14);
},1,{roughness:.45,metalness:.05},{grime:.6});
const mallGF=facMat(128,128,(g,e,w,h,o,hg)=>{ctRect(g,'#c8ccd0',0,0,128,128);const mg=g.createLinearGradient(0,6,0,122);mg.addColorStop(0,'#dfe8f0');mg.addColorStop(1,'#8a96a2');g.fillStyle=mg;g.fillRect(4,6,120,116);ctRect(e,'#c8d4de',4,6,120,116);ctRect(o,'rgb(0,22,60)',4,6,120,116);ctRect(hg,'#303030',4,6,120,116);
  for(let k=0;k<3;k++){const x=6+k*40;ctRect(g,pick(['#f4d8e0','#d8e8f4','#f4ecd0']),x+4,50,30,50);ctRect(g,'rgba(0,0,0,.2)',x+4,96,30,4);for(let i=0;i<5;i++){const c=pick(['#e84a7a','#4a7ae8','#f0c040','#303030','#ffffff']);ctRect(g,c,x+6+i*5.6,62,3.4,22);}}
  for(let x=4;x<128;x+=40){const b=[x,6,3,116];ctRect(g,'#9aa4ae',...b);ctRect(hg,'#c0c0c0',...b);ctRect(o,'rgb(0,90,220)',...b);ctRect(e,'#000',...b);}
  g.fillStyle='rgba(255,255,255,.12)';g.beginPath();g.moveTo(14,6);g.lineTo(40,6);g.lineTo(22,122);g.lineTo(4,122);g.fill();
},.32,{roughness:.15,metalness:.4},{grime:.25});

/* ---------- ground: sidewalk pavers ---------- */
function concreteTex(){const S=512,T=ctLayers(S,S,'#3c3e42',.98,0),{g,hg,og}=T,PW=64,PH=32;ctRect(hg,'#282828',0,0,S,S);
  for(let r=0;r<S/PH;r++){const off=r%2?PW/2:0;for(let k=0;k<S/PW;k++){const x0=k*PW+off,y=r*PH,o=Math.random(),t=rand(-9,9),wm=rand(-3,3),b=o<.05?80:o<.09?116:98;
    const col=`rgb(${b+t+wm|0},${b+t|0},${b+t-wm+3|0})`,rv=rand(200,228)|0;
    for(const x of (x0+PW>S?[x0,x0-S]:[x0])){ctRect(g,col,x+1,y+1,PW-2,PH-2);ctRect(g,'rgba(255,255,255,.06)',x+1,y+1,PW-2,1.1);ctRect(g,'rgba(0,0,0,.1)',x+1,y+PH-2.1,PW-2,1.1);
      ctRect(hg,'#9a9a9a',x+1,y+1,PW-2,PH-2);ctRect(hg,'#c6c6c6',x+2.6,y+2.6,PW-5.2,PH-5.2);ctRect(og,`rgb(0,${rv},0)`,x+1,y+1,PW-2,PH-2);
      if(o>.95){ctCrack({g,h:hg},x+rand(4,PW-4),y+1,PH,Math.PI/2+rand(-.5,.5),.7,'rgba(10,10,10,.7)',false);}}}}
  ctCloud(g,S,S,6,.5,'overlay',70,180);ctCloud(g,S,S,17,.22,'overlay',90,170);ctGrain(g,24);ctGrain(hg,34);
  for(let i=0;i<14;i++){const x=rand(0,S),y=rand(0,S),r=rand(12,46);for(const ox of [0,-S,S])for(const oy of [0,-S,S]){const gr=g.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,r);gr.addColorStop(0,'rgba(0,0,0,.13)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x+ox-r,y+oy-r,r*2,r*2);}}
  for(let i=0;i<40;i++){g.fillStyle=`rgba(${rand(10,40)|0},${rand(10,40)|0},${rand(10,40)|0},${rand(.15,.35)})`;g.beginPath();g.ellipse(rand(0,S),rand(0,S),rand(.6,1.6),rand(.5,1.3),rand(0,3),0,7);g.fill();}
  for(let i=0;i<3;i++){const x=rand(30,S-30),y=rand(30,S-30),r=rand(18,40),gr=og.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgb(0,120,0)');gr.addColorStop(1,'rgba(0,214,0,0)');og.fillStyle=gr;og.beginPath();og.ellipse(x,y,r*1.4,r,0,0,7);og.fill();
    const g2=g.createRadialGradient(x,y,0,x,y,r);g2.addColorStop(0,'rgba(0,0,0,.12)');g2.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=g2;g.beginPath();g.ellipse(x,y,r*1.4,r,0,0,7);g.fill();}
  const t=ctRep(tex(T.c));t.repeat.set(420/8,420/8);const n=ctNormal(T.hc,2.2),ro=ctData(T.o);n.repeat.copy(t.repeat);ro.repeat.copy(t.repeat);t.userData={normal:n,rough:ro};return t;}

/* ---------- roads ---------- */
function asphalt(L,S){const g=L.g;ctRect(g,'#2b2d31',0,0,S,S);ctCloud(g,S,S,5,.55,'overlay',60,190);ctCloud(g,S,S,15,.25,'overlay',80,170);ctGrain(g,30);
  for(let i=0;i<3000;i++){const v=rand(80,150)|0,r=rand(.35,1.1);ctRect(g,`rgba(${v},${v},${v-4},${rand(.2,.55)})`,rand(0,S),rand(0,S),r,r*rand(.6,1));}
  if(L.h){ctRect(L.h,'#7a7a7a',0,0,S,S);ctGrain(L.h,80);}
  for(let i=0;i<2;i++){const w=rand(40,110),h=rand(30,70),x=rand(0,S-w),y=rand(24,S-h-24);ctRect(g,`rgba(${Math.random()<.5?0:70},${Math.random()<.5?0:70},${Math.random()<.5?0:74},.16)`,x,y,w,h);
    g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=1.4;g.strokeRect(x,y,w,h);if(L.h){L.h.strokeStyle='rgba(220,220,220,.5)';L.h.lineWidth=1.2;L.h.strokeRect(x,y,w,h);}}
  for(let i=0;i<7;i++)ctCrack(L,rand(0,S),rand(10,S-10),rand(30,90),rand(0,7),rand(1.3,2.4),'rgba(8,8,10,.85)',true);}
// worn paint: drawn on its own layer, then nibbled away so the asphalt shows through
function ctPaint(L,S,draw,wear){const [pc,pg]=ctCv(S,S);draw(pg);pg.globalCompositeOperation='destination-out';
  for(let i=0;i<S*S*.02*wear;i++){pg.fillStyle=`rgba(0,0,0,${rand(.3,1)})`;pg.fillRect(rand(0,S),rand(0,S),rand(.4,1.6),rand(.4,1.6));}
  for(let i=0;i<26*wear;i++){const x=rand(0,S),y=rand(0,S),r=rand(8,40),gr=pg.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(0,0,0,${rand(.25,.75)})`);gr.addColorStop(1,'rgba(0,0,0,0)');pg.fillStyle=gr;pg.fillRect(x-r,y-r,r*2,r*2);}
  L.g.save();L.g.setTransform(1,0,0,1,0,0);L.g.drawImage(pc,0,0);L.g.restore();
  if(L.h){L.h.save();L.h.setTransform(1,0,0,1,0,0);L.h.globalAlpha=.25;L.h.globalCompositeOperation='lighter';L.h.drawImage(pc,0,0);L.h.restore();}}
function roadTex(){const S=512,PX=S/14,T=ctLayers(S,S,'#2b2d31',.88,0),{g,og}=T,L=T.L;asphalt(L,S);
  // tyre tracks: darker, polished bands where the wheels run; oil drips down the middle of each lane
  [.7*PX+(S/2-.7*PX)/2,S-(.7*PX+(S/2-.7*PX)/2)].forEach(c=>{[-30,30].forEach(o=>{const y=c+o,gr=g.createLinearGradient(0,y-8,0,y+8);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.5,'rgba(0,0,0,.2)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,y-8,S,16);
      const gr2=og.createLinearGradient(0,y-8,0,y+8);gr2.addColorStop(0,'rgba(0,225,0,0)');gr2.addColorStop(.5,'rgba(0,150,0,.8)');gr2.addColorStop(1,'rgba(0,225,0,0)');og.fillStyle=gr2;og.fillRect(0,y-8,S,16);});
    for(let i=0;i<5;i++){const x=rand(0,S),r=rand(4,12);for(const ox of [0,-S,S]){const gr=g.createRadialGradient(x+ox,c,0,x+ox,c,r*1.8);gr.addColorStop(0,'rgba(5,5,8,.5)');gr.addColorStop(1,'rgba(5,5,8,0)');g.fillStyle=gr;g.beginPath();g.ellipse(x+ox,c+rand(-6,6),r*1.8,r,0,0,7);g.fill();
      og.fillStyle='rgba(0,70,0,.5)';og.beginPath();og.ellipse(x+ox,c,r,r*.6,0,0,7);og.fill();}}});
  // kerb gutters
  [[0,8],[S-8,8]].forEach(([y,h])=>{ctRect(g,'#8b8d90',0,y,S,h);ctRect(T.hg,'#c8c8c8',0,y,S,h);ctRect(og,'rgb(0,220,0)',0,y,S,h);ctRect(g,'rgba(0,0,0,.4)',0,y?y-1.4:h,S,1.4);});
  ctGrain(g,10);
  ctPaint(L,S,p=>{p.fillStyle='rgba(222,222,216,.88)';p.fillRect(0,.7*PX,S,5);p.fillRect(0,S-.7*PX-5,S,5);p.fillStyle='#e6b72e';p.fillRect(0,S/2-6,S*.45,4);p.fillRect(0,S/2+2,S*.45,4);},1);
  // wet patches: low roughness puddles that mirror the sky
  for(let i=0;i<8;i++){const x=rand(0,S),y=40+rand(0,S-80),r=rand(10,30),gr=og.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgb(0,22,0)');gr.addColorStop(.7,'rgb(0,60,0)');gr.addColorStop(1,'rgba(0,200,0,0)');og.fillStyle=gr;og.beginPath();og.ellipse(x,y,r*1.6,r,0,0,7);og.fill();}
  const t=ctRep(tex(T.c));t.userData={rough:ctData(T.o),normal:ctNormal(T.hc,1.6)};return t;}
let CT_XB=null;
function crossTex(center){const S=512,PX=S/14;
  if(!CT_XB){const T=ctLayers(S,S,'#2b2d31',.88,0);asphalt(T.L,S);CT_XB={T,rough:ctData(T.o),normal:ctNormal(T.hc,1.6)};}
  const B=CT_XB.T,[c,g]=cv(B.c.width,B.c.height);g.drawImage(B.c,0,0);g.scale(CTQ,CTQ);
  ctPaint({g},S,p=>{p.fillStyle='rgba(222,222,216,.86)';for(let k=1;k<13;k+=1.5){p.fillRect(k*PX,0,.75*PX,2.2*PX);p.fillRect(k*PX,S-2.2*PX,.75*PX,2.2*PX);p.fillRect(0,k*PX,2.2*PX,.75*PX);p.fillRect(S-2.2*PX,k*PX,2.2*PX,.75*PX);}
    if(center){p.save();p.translate(S/2,S/2);p.strokeStyle='rgba(120,220,255,.75)';p.lineWidth=10;p.beginPath();p.arc(0,0,4*PX,0,7);p.stroke();
      p.fillStyle='rgba(255,190,70,.8)';p.beginPath();for(let i=0;i<6;i++){const a=i/6*Math.PI*2-Math.PI/2;p.lineTo(Math.cos(a)*3*PX,Math.sin(a)*3*PX);}p.closePath();p.fill();
      p.globalCompositeOperation='destination-out';p.font=`bold ${2.6*PX}px sans-serif`;p.textAlign='center';p.textBaseline='middle';p.fillText('7',0,PX*.2);p.restore();}},1.2);
  const t=tex(c);t.userData={rough:CT_XB.rough,normal:CT_XB.normal};return t;}

/* ---------- smaller surfaces: storefronts, floors, roofs, precast concrete, props ---------- */
// ground-floor storefront (4 m wide tile): sign band, framed glass with a lit shop behind it, kick plate
function ctStoreTex(){const T=ctLayers(256,256,'#2a2c33',.5,.6),{g,eg,og,hg}=T;
  ctRect(g,'#1c1d22',0,0,256,30);for(let x=0;x<256;x+=4)ctRect(g,'rgba(255,255,255,.03)',x,0,2,30);
  const gr=g.createLinearGradient(0,40,0,212);gr.addColorStop(0,'#4a5a6a');gr.addColorStop(.5,'#2a3440');gr.addColorStop(1,'#141920');g.fillStyle=gr;g.fillRect(14,40,228,172);
  const wc=pick(['#ffd9a0','#fff0d8','#d8ecff']),PAL=['#8a4a4a','#4a5a8a','#a08a4a','#4a7a5a','#c8c4bc','#6a4a7a','#b87a4a','#d8d4cc'];
  ctRect(g,'rgba(0,0,0,.35)',14,190,228,22);[22,76,180,234].forEach(x=>ctRect(g,'#2a2b30',x,70,2.4,142));
  for(let r=0;r<4;r++){const sy=88+r*30;ctRect(g,'#3a3634',20,sy,216,2.4);ctRect(g,'rgba(0,0,0,.35)',20,sy+2.4,216,2);
    for(let x=21;x<234;){const pw=rand(2.2,6),ph=rand(5,14),c=ctShade(pick(PAL),rand(-.35,0));if(Math.random()<.15){x+=pw;continue;}ctRect(g,c,x,sy-ph,pw-.4,ph);ctRect(g,'rgba(255,255,255,.12)',x,sy-ph,pw-.4,.8);x+=pw;}}
  ctRect(g,'rgba(18,26,36,.38)',14,40,228,172);
  g.globalCompositeOperation='screen';const g2=g.createLinearGradient(0,40,0,212);g2.addColorStop(0,ctShade(wc,-.3));g2.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=g2;g.fillRect(14,40,228,172);g.globalCompositeOperation='source-over';
  const ge=eg.createLinearGradient(0,40,0,212);ge.addColorStop(0,ctShade(wc,-.55));ge.addColorStop(1,'#000');eg.fillStyle=ge;eg.fillRect(14,40,228,172);
  ctRect(og,'rgb(0,20,70)',14,40,228,172);ctRect(hg,'#303030',14,40,228,172);
  g.fillStyle='rgba(255,255,255,.1)';g.beginPath();g.moveTo(30,40);g.lineTo(72,40);g.lineTo(42,212);g.lineTo(18,212);g.fill();
  [[0,30,256,10],[0,212,256,4],[0,30,14,186],[242,30,14,186],[124,40,8,172]].forEach(b=>{ctRect(g,'#33353c',...b);ctRect(g,'rgba(255,255,255,.12)',b[0],b[1],b[2],.6);ctRect(hg,'#c0c0c0',...b);ctRect(og,'rgb(0,110,220)',...b);});
  ctRect(g,'#25262b',0,216,256,40);for(let y=218;y<256;y+=6)ctRect(g,'rgba(255,255,255,.04)',0,y,256,1);ctRect(hg,'#a0a0a0',0,216,256,40);ctRect(og,'rgb(0,90,220)',0,216,256,40);
  ctGrain(g,10);return {map:ctRep(tex(T.c)),emissiveMap:ctRep(tex(T.e)),orm:ctData(T.o),normal:ctNormal(T.hc,2.4)};}
// interior floor: polished stone tiles (tile 60 cm, texture spans 2.4 m)
function ctFloorTex(){const T=ctLayers(256,256,'#5a564e',.95,0),{g,og,hg}=T;for(let i=0;i<4;i++)for(let j=0;j<4;j++){const c=(i+j)%2?'#8a8478':'#9a9488',x=i*64,y=j*64;ctRect(g,ctShade(c,rand(-.06,.06)),x+.8,y+.8,62.4,62.4);
    g.strokeStyle='rgba(255,255,255,.08)';g.lineWidth=.6;for(let v=0;v<3;v++){g.beginPath();let px=x+rand(0,64),py=y;g.moveTo(px,py);for(let s=0;s<8;s++){px+=rand(-8,8);py+=8;g.lineTo(Math.min(x+63,Math.max(x+1,px)),py);}g.stroke();}
    ctRect(og,`rgb(0,${rand(55,85)|0},0)`,x+.8,y+.8,62.4,62.4);ctRect(hg,'#b0b0b0',x+.8,y+.8,62.4,62.4);}
  ctGrain(g,8);const m=ctRep(tex(T.c));return {map:m,orm:ctData(T.o),normal:ctNormal(T.hc,1.4)};}
// flat roof: bitumen membrane in overlapping sheets, gravel, patches and dried puddle marks (texture spans 6 m)
function ctRoofTex(){const S=256,T=ctLayers(S,S,'#3a3b3f',.92,0),{g,og,hg}=T;ctCloud(g,S,S,4,.5,'overlay',60,190);
  for(let y=0;y<S;y+=64){ctRect(g,'rgba(255,255,255,.07)',0,y,S,3);ctRect(g,'rgba(0,0,0,.3)',0,y+3,S,.8);ctRect(hg,'#a8a8a8',0,y,S,3);}
  for(let i=0;i<1800;i++){const v=rand(60,140)|0;ctRect(g,`rgba(${v},${v},${v},.5)`,rand(0,S),rand(0,S),rand(.5,1.3),rand(.5,1.3));}
  for(let i=0;i<3;i++){const x=rand(0,S-60),y=rand(0,S-50),w=rand(20,60),h=rand(16,44);ctRect(g,'rgba(10,10,12,.35)',x,y,w,h);ctRect(og,'rgb(0,150,0)',x,y,w,h);}
  for(let i=0;i<3;i++){const x=rand(20,S-20),y=rand(20,S-20),r=rand(14,34);g.strokeStyle='rgba(200,190,170,.12)';g.lineWidth=1;g.beginPath();g.ellipse(x,y,r*1.5,r,0,0,7);g.stroke();
    const gr=og.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgb(0,90,0)');gr.addColorStop(1,'rgba(0,234,0,0)');og.fillStyle=gr;og.beginPath();og.ellipse(x,y,r*1.5,r,0,0,7);og.fill();}
  ctGrain(g,26);ctGrain(hg,60);return {map:ctRep(tex(T.c)),orm:ctData(T.o),normal:ctNormal(T.hc,1.8)};}
// precast concrete: form-tie holes, panel joints, rain marks (texture spans 4 m)
function ctConcTex(base){const S=256,T=ctLayers(S,S,base,.88,0),{g,hg}=T;ctCloud(g,S,S,5,.45,'overlay',70,190);ctCloud(g,S,S,13,.2,'soft-light',50,210);
  for(let y=32;y<S;y+=64)for(let x=32;x<S;x+=64){g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.arc(x,y,1.6,0,7);g.fill();g.fillStyle='rgba(255,255,255,.08)';g.beginPath();g.arc(x+.4,y+.4,2.4,0,7);g.fill();hg.fillStyle='#303030';hg.beginPath();hg.arc(x,y,1.6,0,7);hg.fill();}
  [0,128].forEach(p=>{ctRect(g,'rgba(0,0,0,.22)',p,0,1,S);ctRect(g,'rgba(0,0,0,.22)',0,p,S,1);ctRect(hg,'#404040',p,0,1.2,S);ctRect(hg,'#404040',0,p,S,1.2);});
  ctStreaks(g,0,S,0,14,120,.1);ctGrain(g,20);ctGrain(hg,40);return {map:ctRep(tex(T.c)),orm:ctData(T.o),normal:ctNormal(T.hc,1.8)};}
// rooftop condenser front: louvres and a fan grille
function ctAcTex(){const T=ctLayers(64,48,'#cfcfc8',.6,.1),{g,hg}=T;ctRect(g,'rgba(0,0,0,.15)',0,0,64,2);
  g.fillStyle='#2e3034';g.beginPath();g.arc(24,24,17,0,7);g.fill();g.strokeStyle='#8a8c8e';g.lineWidth=.8;for(let r=4;r<17;r+=3){g.beginPath();g.arc(24,24,r,0,7);g.stroke();}
  for(let a=0;a<4;a++){g.beginPath();g.moveTo(24,24);g.lineTo(24+Math.cos(a*1.57)*17,24+Math.sin(a*1.57)*17);g.stroke();}
  for(let y=8;y<42;y+=3)ctRect(g,'rgba(0,0,0,.25)',46,y,14,1);hg.fillStyle='#404040';hg.beginPath();hg.arc(24,24,17,0,7);hg.fill();
  ctStreaks(g,0,64,40,4,8,.25);ctGrain(g,12);return {map:tex(T.c),normal:ctNormal(T.hc,1.5)};}
// breakable props
function ctCrateTex(){const T=ctLayers(128,128,'#8a6232',.85,0),{g,hg,og}=T;
  for(let y=0;y<128;y+=16){ctRect(g,ctShade('#94683a',rand(-.12,.08)),0,y,128,15.2);ctRect(g,'rgba(0,0,0,.5)',0,y+15.2,128,.8);ctRect(hg,'#909090',0,y,128,15.2);
    g.strokeStyle='rgba(60,30,10,.25)';g.lineWidth=.5;for(let i=0;i<4;i++){const gy=y+rand(2,13),ph=rand(0,6);g.beginPath();for(let x=0;x<=128;x+=4)g.lineTo(x,gy+Math.sin(x*.08+ph)*1.2);g.stroke();}}
  g.lineWidth=11;g.strokeStyle='#6a4622';g.strokeRect(5.5,5.5,117,117);g.beginPath();g.moveTo(8,8);g.lineTo(120,120);g.stroke();hg.lineWidth=11;hg.strokeStyle='#d8d8d8';hg.strokeRect(5.5,5.5,117,117);hg.beginPath();hg.moveTo(8,8);hg.lineTo(120,120);hg.stroke();
  [[6,6],[122,6],[6,122],[122,122],[64,64]].forEach(([x,y])=>{g.fillStyle='#3a3a3a';g.beginPath();g.arc(x,y,1.6,0,7);g.fill();og.fillStyle='rgb(0,80,230)';og.beginPath();og.arc(x,y,1.6,0,7);og.fill();});
  g.font='bold 13px sans-serif';g.textAlign='center';g.fillStyle='rgba(20,10,0,.45)';g.fillText('SURGE CO.',64,50);g.fillText('▲ ▲',64,92);
  ctGrime(g,128,128,.6);return {map:tex(T.c),normal:ctNormal(T.hc,2.4),orm:ctData(T.o)};}
function ctBarrierTex(){const T=ctLayers(128,32,'#f2f2f2',.6,0),{g,hg}=T;for(let i=-1;i<9;i++){g.fillStyle=i%2?'#f2f2ee':'#ff7a1a';g.beginPath();g.moveTo(i*16,32);g.lineTo(i*16+16,0);g.lineTo(i*16+32,0);g.lineTo(i*16+16,32);g.fill();}
  for(let i=0;i<30;i++)ctRect(g,`rgba(40,30,20,${rand(.1,.3)})`,rand(0,128),rand(0,32),rand(1,6),rand(.4,1.4));ctRect(g,'rgba(0,0,0,.25)',0,0,128,1.2);ctRect(g,'rgba(0,0,0,.25)',0,30.8,128,1.2);
  ctRect(hg,'#b0b0b0',0,1.5,128,29);ctGrime(g,128,32,.7);return {map:tex(T.c),normal:ctNormal(T.hc,2)};}
// granite paving for plazas, planters and the shrine
function ctStoneTex(){const T=ctLayers(128,128,'#5a5c60',.8,0),{g,hg}=T;for(let y=0;y<128;y+=32)for(let x=((y/32)%2)*16;x<160;x+=32){ctRect(g,ctShade('#72747a',rand(-.1,.08)),x-16+.8,y+.8,30.4,30.4);ctRect(hg,'#a0a0a0',x-16+.8,y+.8,30.4,30.4);}
  ctGrain(g,30,true);ctCloud(g,128,128,4,.4,'overlay',70,190);ctGrain(hg,40);return {map:ctRep(tex(T.c)),normal:ctNormal(T.hc,2)};}
;

/* ======================== MALL ======================== */
/* The shopping malls: a real two-level interior instead of a solid block.
   - ground floor + upper floor around a skylit atrium, joined by a pair of escalators that carry you up / down
   - shops all round both floors: glass fronts with lit signs, stock that matches the shop (clothes on racks, shoe walls,
     TVs and laptops, bookshelves, cafe counters, jewellery cases...), a counter and ceiling lights in each
   - a food court upstairs: five stalls with menu boards and food on the counters, tables and chairs overlooking the atrium
   - all of it is merged per material like the rest of the city (a few draw calls per mall); colliders go into BLD,
     the escalators into RAMPS (sloped floors that floorAt understands; station.js makes them move you)
   Loaded before world.js; world.js calls mallBuilding() for the MALLS blocks. */
const RAMPS=[];   // sloped floors (stairs, escalators): {x0,x1,z0,z1,ax,a0,a1,y0,y1,carry}
function rampY(r,x,z){const c=r.ax==='z'?z:x,k=Math.max(0,Math.min(1,(c-r.a0)/(r.a1-r.a0)));return r.y0+(r.y1-r.y0)*k;}
function rampAt(x,z,y,tol){if(!world.visible)return null;for(const r of RAMPS)if(x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1){const h=rampY(r,x,z);if(Math.abs(h-y)<(tol||.9))return {r,h};}return null;}
const MALLS_INFO=[];   // per mall: {x,z,walk:[[x0,x1,z0,z1,y]...], esc:{up,down}} for NPCs and bot navigation

/* ---------- textures: shop signs, menu boards, shelf stock, escalator steps ---------- */
const MALL_SHOPS=[['NOVA THREADS','#14141a','#ff5aa8','racks',3],['STRIDE SHOES','#f2f0ea','#1a1a1a','shelves',1],['VOLT TECH','#0a1a2a','#5af0ff','tech',2],['PAGE & INK','#2a1a10','#ffd9a0','shelves',0],
  ['TOY BOX','#ffd23f','#c4102a','shelves',4],['GLOW BEAUTY','#fbe8f0','#c8407a','jewel',5],['PIXEL PLAY','#1a0a2a','#7dff8a','tech',7],['PEAK SPORTS','#1a4a8a','#ffffff','shelves',8],
  ['SPARKLE','#101010','#f0d080','jewel',9],['BLOOM','#eaf4e4','#3a8a4a','shelves',10],['DAILY BREAD','#7a4a24','#fff0d0','cafe',11],['BEAN THERE','#2a1c14','#e8c89a','cafe',13],
  ['HOME & CO','#e8e4dc','#2a4a6a','shelves',14],['SNACK STOP','#e8401a','#ffffff','shelves',6],['SOUND WAVE','#0a0a0a','#ff7a3a','shelves',7],['MEGA MART','#2a8a3a','#ffffff','shelves',15],
  ['URBAN KICKS','#ff7a1a','#101010','shelves',1],['LUMEN LAB','#ffffff','#2a6ad8','tech',12],['THREADLINE','#e8e0d0','#6a3a2a','racks',3],['KAWAII CORNER','#ffc0d8','#8a2a6a','shelves',4]];
const MALL_FOOD=[['ラーメン SLURP','#c4102a','#ffffff'],['SUSHI GO','#1a2a5a','#ffffff'],['BURGER BLAST','#ffb020','#5a1a0a'],['CURRY HOUSE','#e8a020','#3a1a0a'],['CREPE CLOUD','#ffd8e8','#c8407a']];
const MALL_SIGN_TEX=(()=>{const [c,g]=cv(1024,1024);g.fillStyle='#000';g.fillRect(0,0,1024,1024);
  const sign=(i,txt,bg,fg)=>{const x=(i%4)*256,y=Math.floor(i/4)*64;g.fillStyle=bg;g.fillRect(x+2,y+2,252,60);g.strokeStyle=fg;g.globalAlpha=.6;g.lineWidth=2;g.strokeRect(x+7,y+7,242,50);g.globalAlpha=1;
    g.font="900 30px 'Bebas Neue', Impact, 'Noto Sans JP','Hiragino Sans','Yu Gothic','Meiryo',sans-serif";g.textAlign='center';g.textBaseline='middle';g.fillStyle=fg;g.shadowColor=fg;g.shadowBlur=8;g.fillText(txt,x+128,y+34,228);g.shadowBlur=0;};
  MALL_SHOPS.forEach(([n,bg,fg],i)=>sign(i,n,bg,fg));MALL_FOOD.forEach(([n,bg,fg],i)=>sign(20+i,n,bg,fg));
  // menu boards (256x128 each, rows 8-15): pictures of the dishes and prices
  const dish=[['#f0d8a0','#7a3a1a','#f8f0e0'],['#f4f0e8','#e85a3a','#2a3a2a'],['#c8802a','#7a4a1a','#3a8a2a'],['#e8b020','#7a3a10','#ffffff'],['#f8e0c0','#e84a7a','#ffffff']];
  MALL_FOOD.forEach(([n,bg,fg],m)=>{const x=(m%4)*256,y=512+Math.floor(m/4)*128;g.fillStyle='#14110e';g.fillRect(x+2,y+2,252,124);
    for(let k=0;k<3;k++){const cx=x+44+k*84,cy=y+50,[a,b,c2]=dish[m];g.fillStyle='#ffffff';g.beginPath();g.ellipse(cx,cy,34,22,0,0,7);g.fill();g.fillStyle=a;g.beginPath();g.ellipse(cx,cy,28,17,0,0,7);g.fill();
      g.fillStyle=b;for(let q=0;q<5;q++){g.beginPath();g.arc(cx+rand(-16,16),cy+rand(-9,9),rand(3,7),0,7);g.fill();}g.fillStyle=c2;g.beginPath();g.arc(cx+rand(-10,10),cy+rand(-6,6),5,0,7);g.fill();
      g.fillStyle='#ffd23f';g.font="bold 18px 'Bebas Neue', Impact, sans-serif";g.textAlign='center';g.fillText('¥'+(480+Math.floor(rand(0,9))*60),cx,y+102);}
    g.fillStyle=bg;g.fillRect(x+2,y+112,252,14);});
  const t=tex(c);return t;})();
const MALL_PROD_TEX=(()=>{const S=128,[c,g]=cv(512,512);const C=['#c84a4a','#4a7ac8','#e8c84a','#4ac07a','#a860d0','#f0f0f0','#f08a30','#303030','#e86aa0','#6ad0e0'];
  const cell=(i,fn)=>{const x=(i%4)*S,y=Math.floor(i/4)*S;g.save();g.beginPath();g.rect(x,y,S,S);g.clip();g.fillStyle='#e8e4dc';g.fillRect(x,y,S,S);fn(x,y);
    for(let r=1;r<4;r++){g.fillStyle='#b8b2a8';g.fillRect(x,y+r*S/4-3,S,4);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x,y+r*S/4+1,S,2);}g.restore();};
  const rows=(x,y,fn)=>{for(let r=0;r<4;r++)fn(x,y+r*32,r);};
  cell(0,(x,y)=>rows(x,y,(X,Y)=>{for(let k=X+2;k<X+S-3;){const w=rand(3,7),h=rand(18,27);g.fillStyle=pick(C);g.fillRect(k,Y+29-h,w,h);g.fillStyle='rgba(255,255,255,.35)';g.fillRect(k,Y+31-h,w,1.5);k+=w+.6;}}));
  cell(1,(x,y)=>rows(x,y,(X,Y)=>{for(let k=X+2;k<X+S-10;k+=21){const c2=pick(C);g.fillStyle=c2;g.fillRect(k,Y+16,19,13);g.fillStyle='#ffffff';g.fillRect(k+2,Y+19,7,3);g.fillStyle=c2;g.fillRect(k+2,Y+5,17,11);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(k+2,Y+13,17,3);}}));
  cell(2,(x,y)=>rows(x,y,(X,Y)=>{for(let k=X+4;k<X+S-14;k+=24){g.fillStyle='#202226';g.fillRect(k,Y+8,18,21);g.fillStyle=pick(['#5af0ff','#7dff8a','#ff7a3a','#c58bff']);g.fillRect(k+2,Y+10,14,15);}}));
  cell(3,(x,y)=>rows(x,y,(X,Y)=>{for(let k=X+3;k<X+S-20;k+=24){const c2=pick(C);for(let s=0;s<4;s++){g.fillStyle=c2;g.fillRect(k,Y+25-s*5,21,4.4);g.fillStyle='rgba(0,0,0,.2)';g.fillRect(k,Y+29-s*5,21,.8);}}}));
  cell(4,(x,y)=>rows(x,y,(X,Y)=>{for(let k=X+2;k<X+S-14;k+=17){g.fillStyle=pick(C);g.fillRect(k,Y+9,15,20);g.fillStyle=pick(C);g.beginPath();g.arc(k+7.5,Y+18,5,0,7);g.fill();g.fillStyle='#fff';g.fillRect(k+2,Y+25,11,2);}}));
  cell(5,(x,y)=>rows(x,y,(X,Y)=>{for(let k=X+3;k<X+S-8;k+=10){const h=rand(12,22);g.fillStyle=pick(['#f8d8e8','#e8a0c0','#ffffff','#d8c0f0','#f0e0b0']);g.fillRect(k,Y+29-h,7,h);g.fillStyle='#c0a060';g.fillRect(k+1.5,Y+27-h,4,3);}}));
  cell(6,(x,y)=>rows(x,y,(X,Y)=>{for(let k=X+2;k<X+S-12;k+=14){g.fillStyle=pick(['#e8401a','#ffd23f','#3a8ad8','#4ac06a','#ff7ab0']);g.fillRect(k,Y+8,12,21);g.fillStyle='rgba(255,255,255,.6)';g.beginPath();g.arc(k+6,Y+16,3.4,0,7);g.fill();}}));
  cell(7,(x,y)=>rows(x,y,(X,Y)=>{for(let k=X+2;k<X+S-3;k+=5){g.fillStyle=pick(['#101014','#2a2a40','#3a1a2a','#1a3a3a']);g.fillRect(k,Y+8,4.4,21);g.fillStyle=pick(C);g.fillRect(k+.6,Y+11,3,4);}}));
  cell(8,(x,y)=>rows(x,y,(X,Y)=>{for(let k=X+8;k<X+S-8;k+=18){g.fillStyle=pick(['#f08a30','#ffffff','#e8e04a','#2a2a2a']);g.beginPath();g.arc(k,Y+20,8,0,7);g.fill();g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=1;g.beginPath();g.arc(k,Y+20,8,0,7);g.stroke();}}));
  cell(9,(x,y)=>{g.fillStyle='#2a0a1a';g.fillRect(x,y,S,S);rows(x,y,(X,Y)=>{for(let k=X+8;k<X+S-6;k+=14){g.fillStyle=pick(['#f0d080','#e8e8f0','#ff8ab0','#8ad8ff']);g.beginPath();g.arc(k,Y+18,3,0,7);g.fill();g.fillStyle='#fff';g.fillRect(k-.5,Y+15,1,2);}});});
  cell(10,(x,y)=>rows(x,y,(X,Y)=>{for(let k=X+8;k<X+S-6;k+=16){g.fillStyle='#3a7a3a';g.fillRect(k-1,Y+18,2,11);for(let p=0;p<5;p++){g.fillStyle=pick(['#ff5a7a','#ffd23f','#ffffff','#c86ad8','#ff9a4a']);g.beginPath();g.arc(k+rand(-5,5),Y+12+rand(-4,4),3.4,0,7);g.fill();}}}));
  cell(11,(x,y)=>rows(x,y,(X,Y)=>{for(let k=X+4;k<X+S-14;k+=19){g.fillStyle=pick(['#c8802a','#e0a050','#a86020','#f0c070']);g.beginPath();g.ellipse(k+8,Y+21,9,6,0,0,7);g.fill();g.strokeStyle='rgba(80,40,10,.6)';g.lineWidth=1;g.beginPath();g.moveTo(k+3,Y+19);g.lineTo(k+13,Y+19);g.stroke();}}));
  cell(12,(x,y)=>{g.fillStyle='#14161a';g.fillRect(x,y,S,S);for(let r=0;r<2;r++)for(let k=0;k<2;k++){const gx=x+6+k*60,gy=y+8+r*58;const gr=g.createLinearGradient(gx,gy,gx+54,gy+48);gr.addColorStop(0,pick(['#3a8ad8','#ff7a3a','#7dff8a','#c58bff']));gr.addColorStop(1,pick(['#102040','#401020','#103020']));g.fillStyle=gr;g.fillRect(gx,gy,54,48);}});
  cell(13,(x,y)=>rows(x,y,(X,Y)=>{for(let k=X+4;k<X+S-10;k+=14){g.fillStyle=pick(['#f4f0e8','#3a2418','#c8a070']);g.fillRect(k,Y+12,10,17);g.fillStyle='#6a3a1a';g.fillRect(k+1,Y+16,8,4);}}));
  cell(14,(x,y)=>rows(x,y,(X,Y)=>{for(let k=X+6;k<X+S-10;k+=18){g.fillStyle=pick(['#d8d8dc','#2a2a2e','#e85a3a','#4a8ad8']);g.beginPath();g.ellipse(k+6,Y+22,8,6,0,0,7);g.fill();g.fillRect(k-2,Y+20,16,3);}}));
  cell(15,(x,y)=>rows(x,y,(X,Y)=>{for(let k=X+2;k<X+S-14;k+=16){g.fillStyle=pick(['#c8a070','#b89060','#d8b080']);g.fillRect(k,Y+10,15,19);g.fillStyle='rgba(0,0,0,.3)';g.fillRect(k+6,Y+10,3,19);g.fillStyle=pick(C);g.fillRect(k+2,Y+20,6,5);}}));
  const t=tex(c);return t;})();
const MALL_STEP_TEX=(()=>{const [c,g]=cv(64,64);g.fillStyle='#3a3c40';g.fillRect(0,0,64,64);for(let x=0;x<64;x+=4){g.fillStyle='#55585e';g.fillRect(x,0,2,64);}g.fillStyle='#e8c030';g.fillRect(0,0,4,64);g.fillRect(60,0,4,64);g.fillStyle='#202226';g.fillRect(0,0,64,5);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;})();
// interior surfaces light themselves a little (the malls are enclosed, so sun and sky barely reach inside)
function selfLit(m,k){m.emissive=m.color.clone().multiplyScalar(k);if(m.map){m.emissiveMap=m.map;m.emissive.setScalar(k);}return m;}
const MALL_FLOOR=(()=>{const T=ctFloorTex();const m=new THREE.MeshStandardMaterial({map:T.map,normalMap:T.normal,roughnessMap:T.orm,roughness:.6,metalness:.1,color:0xfff8ee});return selfLit(m,.1);})();
const MWT=ctConcTex('#cfc8bc'),mallWallMat=selfLit(new THREE.MeshStandardMaterial({map:MWT.map,normalMap:MWT.normal,color:0xf0ebe2,roughness:.8}),.1),mallCeilMat=selfLit(new THREE.MeshStandardMaterial({color:0xe8e6e2,roughness:.9}),.16);
[MALL_FLOOR,mallWallMat,mallCeilMat].forEach(m=>m.envMapIntensity=.35);
const mallGlassMat=new THREE.MeshStandardMaterial({color:0xb8dcea,transparent:true,opacity:.2,metalness:.6,roughness:.04,depthWrite:false});mallGlassMat.userData.noShadow=true;
const mallSignMat=new THREE.MeshBasicMaterial({map:MALL_SIGN_TEX});mallSignMat.color.setScalar(1.25);mallSignMat.userData.noShadow=true;
const mallProdMat=new THREE.MeshStandardMaterial({map:MALL_PROD_TEX,emissiveMap:MALL_PROD_TEX,emissive:0x3a3a3a,roughness:.7});
const mallSteel=selfLit(new THREE.MeshStandardMaterial({color:0xb8bcc2,metalness:.75,roughness:.3}),.15),mallDark=selfLit(new THREE.MeshStandardMaterial({color:0x26272c,roughness:.5}),.08);
const escMats=[0,1].map(()=>{const t=MALL_STEP_TEX.clone();t.needsUpdate=true;return new THREE.MeshStandardMaterial({map:t,metalness:.6,roughness:.4,emissiveMap:t,emissive:0x404040});});
// vertex-coloured, self-lit: shelves, racks, clothes, counters, tables, chairs, food... (one material, merged)
const mallVC=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.65,emissive:0x262626,envMapIntensity:.45});
mallVC.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n#ifdef USE_COLOR\n totalEmissiveRadiance*=vColor;\n#endif');};
mallVC.customProgramCacheKey=()=>'mallVC';
function mColor(g,col){const c=new THREE.Color(col).convertSRGBToLinear(),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b;}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g;}
function mBoxC(col,w,h,d,x,y,z){const g=new THREE.BoxGeometry(w,h,d);g.translate(x,y,z);mGeo(mallVC,mColor(g,col));}
function mCylC(col,r0,r1,h,x,y,z,seg){const g=new THREE.CylinderGeometry(r0,r1,h,seg||14);g.translate(x,y,z);mGeo(mallVC,mColor(g,col));}
function mQuad(mat,w,h,x,y,z,ry,uv){const g=new THREE.PlaneGeometry(w,h);if(uv){const a=g.attributes.uv;for(let i=0;i<a.count;i++)a.setXY(i,uv[0]+a.getX(i)*(uv[2]-uv[0]),uv[1]+a.getY(i)*(uv[3]-uv[1]));}
  g.rotateY(ry||0);g.translate(x,y,z);mGeo(mat,g);}
const signUV=i=>{const c=i%4,r=Math.floor(i/4);return [c/4,1-(r+1)/16,(c+1)/4,1-r/16];};
const menuUV=m=>{const c=m%4,r=8+2*Math.floor(m/4);return [c/4,1-(r+2)/16,(c+1)/4,1-r/16];};
const prodUV=i=>{const c=i%4,r=Math.floor(i/4);return [c/4+.004,1-(r+1)/4+.004,(c+1)/4-.004,1-r/4-.004];};

function mallBuilding(X,Z,mi){
  const H1=6.4,C0=6,C1=12.4,ROOF=13,E=15.5,T=.5,I=15,AT=5;   // floor/ceiling heights, half size, wall, interior half, atrium half
  const box=(mat,u0,u1,v0,v1,y0,y1,uvs,coll)=>{const w=u1-u0,d=v1-v0,h=y1-y0;if(w<=.01||d<=.01||h<=.01)return;
    if(Array.isArray(uvs))mBox(mat,w,h,d,X+(u0+u1)/2,(y0+y1)/2,Z+(v0+v1)/2,uvs[0],uvs[1]);else mBox(mat,w,h,d,X+(u0+u1)/2,(y0+y1)/2,Z+(v0+v1)/2,uvs);
    if(coll)BLD.push({x0:X+u0,x1:X+u1,z0:Z+v0,z1:Z+v1,y0,h:y1,top:coll==='top'});};
  const boxC=(col,u0,u1,v0,v1,y0,y1,coll)=>{mBoxC(col,u1-u0,y1-y0,v1-v0,X+(u0+u1)/2,(y0+y1)/2,Z+(v0+v1)/2);if(coll)BLD.push({x0:X+u0,x1:X+u1,z0:Z+v0,z1:Z+v1,y0,h:y1,top:coll==='top'});};
  /* --- shell: ground floor (glass fronts, an entrance in the middle of every side), upper floor, roof with a skylight --- */
  [-1,1].forEach(s=>{const v0=s<0?-E:E-T,v1=v0+T;
    box(mallGF,-E,-2.5,v0,v1,0,C0,[4,6],'wall');box(mallGF,2.5,E,v0,v1,0,C0,[4,6],'wall');box(trimMat,-2.5,2.5,v0,v1,3.8,C0,-4,'wall');box(mallFac,-E,E,v0,v1,C0,C1,[8,12],'wall');
    const u0=s<0?-E:E-T,u1=u0+T;box(mallGF,u0,u1,-I,-2.5,0,C0,[4,6],'wall');box(mallGF,u0,u1,2.5,I,0,C0,[4,6],'wall');box(trimMat,u0,u1,-2.5,2.5,3.8,C0,-4,'wall');box(mallFac,u0,u1,-I,I,C0,C1,[8,12],'wall');});
  BLD.push({x0:X-E,x1:X+E,z0:Z-E,z1:Z+E,y0:C1,h:ROOF,top:true});
  [[-E-.3,E+.3,-E-.3,-AT],[-E-.3,E+.3,AT,E+.3],[-E-.3,-AT,-AT,AT],[AT,E+.3,-AT,AT]].forEach(([a,b,c,d])=>{box(roofMat,a,b,c,d,C1,ROOF,-6);box(mallCeilMat,Math.max(a,-I),Math.min(b,I),Math.max(c,-I),Math.min(d,I),C1-.06,C1);});
  box(mallGlassMat,-AT,AT,-AT,AT,ROOF-.12,ROOF-.02);for(let k=-AT;k<=AT+.01;k+=2.5){box(finMat,k-.06,k+.06,-AT,AT,ROOF-.2,ROOF);box(finMat,-AT,AT,k-.06,k+.06,ROOF-.2,ROOF);}
  box(mallCeilMat,-AT-.3,AT+.3,-AT-.3,-AT,C1-.6,C1);box(mallCeilMat,-AT-.3,AT+.3,AT,AT+.3,C1-.6,C1);box(mallCeilMat,-AT-.3,-AT,-AT,AT,C1-.6,C1);box(mallCeilMat,AT,AT+.3,-AT,AT,C1-.6,C1);
  /* --- floors: ground, and the upper floor ringed round the atrium --- */
  box(MALL_FLOOR,-I,I,-I,I,0,.04,-2.4);
  [[-I,I,-I,-AT],[-I,I,AT,I],[-I,-AT,-AT,AT],[AT,I,-AT,AT]].forEach(([a,b,c,d])=>{box(mallCeilMat,a,b,c,d,C0,H1-.03);box(MALL_FLOOR,a,b,c,d,H1-.03,H1,-2.4);BLD.push({x0:X+a,x1:X+b,z0:Z+c,z1:Z+d,y0:C0,h:H1,top:true});});
  box(mallSteel,-AT-.05,AT+.05,-AT-.05,-AT+.05,C0-.2,H1);box(mallSteel,-AT-.05,AT+.05,AT-.05,AT+.05,C0-.2,H1);box(mallSteel,-AT-.05,-AT+.05,-AT,AT,C0-.2,H1);box(mallSteel,AT-.05,AT+.05,-AT,AT,C0-.2,H1);
  // ceiling light panels on both floors
  for(let a=-12;a<=12;a+=6)for(let b=-12;b<=12;b+=6){if(Math.abs(a)<=AT+1&&Math.abs(b)<=AT+1)continue;box(panelMat,a-1.2,a+1.2,b-.3,b+.3,C0-.08,C0-.02);box(panelMat,a-1.2,a+1.2,b-.3,b+.3,C1-.08,C1-.02);}
  // glass balustrade round the atrium upstairs (gap where the escalators land)
  const rail=(u0,u1,v0,v1)=>{box(mallGlassMat,u0,u1,v0,v1,H1,H1+1.05,0,'wall');const cu=(u0+u1)/2,cv2=(v0+v1)/2,al=u1-u0>v1-v0;box(finMat,al?u0:cu-.05,al?u1:cu+.05,al?cv2-.05:v0,al?cv2+.05:v1,H1+1.02,H1+1.12);};
  rail(-AT,AT,-AT-.06,-AT+.06);rail(-AT,-4.95,AT-.06,AT+.06);rail(-1.65,AT,AT-.06,AT+.06);rail(-AT-.06,-AT+.06,-AT,AT);rail(AT-.06,AT+.06,-AT,AT);
  /* --- escalators: up (west lane) and down (east lane), carry you at 2.4 m/s --- */
  const ea=-4,eb=AT,th=Math.atan2(H1,eb-ea),L=Math.hypot(H1,eb-ea),vm=(ea+eb)/2,ym=H1/2;
  const slope=(mat,w,h,d,u,lift,col)=>{const g=new THREE.BoxGeometry(w,h,d);g.translate(0,lift,0);g.rotateX(-th);g.translate(X+u,ym,Z+vm);if(col!=null)mColor(g,col);mGeo(mat,g);};
  [[-4.15,1,0],[-2.55,-1,1]].forEach(([u,dir,k])=>{
    const st=new THREE.PlaneGeometry(1.0,L);st.rotateX(-Math.PI/2);st.rotateX(-th);st.translate(X+u,ym+.03,Z+vm);const a=st.attributes.uv;for(let i=0;i<a.count;i++)a.setXY(i,a.getX(i),a.getY(i)*L/.42);
    const sm=new THREE.Mesh(st,escMats[k]);sm.receiveShadow=true;world.add(sm);escMats[k].userData.dir=dir;
    RAMPS.push({x0:X+u-.62,x1:X+u+.62,z0:Z+ea-.75,z1:Z+eb+.12,ax:'z',a0:Z+ea,a1:Z+eb,y0:0,y1:H1,carry:2.4*dir,esc:true});
    [-.62,.62].forEach(o=>{slope(mallSteel,.14,1.0,L,u+o,.5);slope(mallGlassMat,.03,.8,L,u+o*.92,1.25);slope(mallDark,.1,.12,L+.6,u+o*.92,1.68);});
    box(mallSteel,u-.6,u+.6,ea-.75,ea,0,.05);box(mallSteel,u-.6,u+.6,eb,eb+.6,H1-.02,H1+.03);});
  slope(mallSteel,3.4,.9,L,-3.35,-.55);   // the truss underneath
  for(let v=ea+1.2;v<eb-.2;v+=1.2){const h=H1*(v-.8-ea)/(eb-ea)-.3;if(h>.5)BLD.push({x0:X-4.95,x1:X-1.75,z0:Z+v,z1:Z+Math.min(eb,v+1.2),y0:0,h});}
  /* --- the atrium floor: a fountain, planters, benches --- */
  {const fx=X+2.4,fz=Z;mCylC(0x9a9690,1.8,1.9,.55,fx,.28,fz,28);mCylC(0x4ab0e8,1.62,1.62,.08,fx,.5,fz,28);mCylC(0xd8dcd8,.18,.25,1.6,fx,.9,fz,12);mCylC(0xbfe8ff,.5,.05,.5,fx,1.85,fz,12);solids.push({x:fx,z:fz,r:1.9});
    [[-1,-1],[1,1]].forEach(([a,b])=>{const px=X+2.4+a*3.2,pz=Z+b*3.6;mBoxC(0x6a6c70,1.6,.6,1.6,px,.3,pz);const lf=new THREE.Mesh(leafGeo,leafMats[1]);lf.position.set(px,1.3,pz);lf.scale.setScalar(.85);world.add(lf);solids.push({x:px,z:pz,r:1});});
    [[0,-3.6],[0,3.6]].forEach(([a,b])=>{boxC(0x8a5a34,a+.2,a+2.6,b-.25,b+.25,.4,.48,'top');boxC(0x3a3c40,a+.3,a+.45,b-.2,b+.2,0,.4);boxC(0x3a3c40,a+2.35,a+2.5,b-.2,b+.2,0,.4);});}
  /* --- shops --- */
  const used=new Set();const pickShop=()=>{let i;do{i=Math.floor(srnd()*MALL_SHOPS.length);}while(used.has(i)&&used.size<MALL_SHOPS.length);used.add(i);return i;};
  // (side: which way the shop front faces; frontage [t0,t1] is glass, the rest of the front edge is wall)
  const shop=(F,C,u0,u1,v0,v1,side,t0,t1,si)=>{const S=MALL_SHOPS[si],style=S[3],cell=S[4];
    const fd=side==='n'?[0,1]:side==='s'?[0,-1]:side==='e'?[1,0]:[-1,0];const alongU=side==='n'||side==='s';
    const fl=side==='n'?v1:side==='s'?v0:side==='e'?u1:u0,D=alongU?v1-v0:u1-u0,ta=alongU?u0:v0,tb=alongU?u1:v1;
    const P=(t,d)=>alongU?[t,fl-fd[1]*d]:[fl-fd[0]*d,t];       // shop coords (along the front, depth in) -> mall coords
    const ry=Math.atan2(fd[0],fd[1]),WT=.18;
    const wall=(t0w,t1w,d0,d1,y0,y1,mat,coll)=>{const [a,b]=P(t0w,d0),[c,d]=P(t1w,d1);box(mat||mallWallMat,Math.min(a,c),Math.max(a,c),Math.min(b,d),Math.max(b,d),y0,y1,0,coll===undefined?'wall':coll);};
    // side walls (skip the outside wall of the building)
    [[ta,1],[tb,-1]].forEach(([t,s])=>{if(Math.abs(Math.abs(t)-I)>.05)wall(t-WT/2,t+WT/2,0,D,F,C);});
    // the back is the outside wall: line it
    wall(ta,tb,D-.06,D,F,C,mallWallMat,null);
    // shop front: solid where it isn't glass, glass either side of a 2.6 m doorway, a lit sign band, bulkhead above
    if(t0>ta+.05)wall(ta,t0,-WT/2,WT/2,F,C);if(t1<tb-.05)wall(t1,tb,-WT/2,WT/2,F,C);
    const tc=(t0+t1)/2,gh=4.1;[[t0,tc-1.3],[tc+1.3,t1]].forEach(([a,b])=>{if(b-a>.1){wall(a,b,-.04,.04,F,F+gh,mallGlassMat);wall(a,b,-.06,.06,F,F+.12,mallSteel,null);}});
    [t0,tc-1.3,tc+1.3,t1].forEach(t=>wall(t-.05,t+.05,-.07,.07,F,F+gh,mallSteel,null));
    wall(t0,t1,-.12,.12,F+gh,F+gh+1.1,mallDark);wall(ta,tb,-.12,.12,F+gh+1.1,C,mallWallMat);
    {const [sx,sz]=P(tc,-.14);mQuad(mallSignMat,Math.min(5,t1-t0-.4),1.0,X+sx,F+gh+.55,Z+sz,ry,signUV(si));}
    // ceiling lights
    for(let k=0;k<2;k++){const [lx,lz]=P(ta+(tb-ta)*(k+1)/3,D/2);mBox(panelMat,alongU?2:.5,.06,alongU?.5:2,X+lx,C-.08,Z+lz);}
    // stock on the back wall: shelving units with product faces
    const W=tb-ta,nU=Math.max(1,Math.floor((W-.6)/1.9)),uw=(W-.6)/nU,bc=style==='jewel'?0x2a1a20:0xf0ece4;
    for(let k=0;k<nU;k++){const t=ta+.3+uw*(k+.5);const [a,b]=P(t,D-.4);const hh=style==='cafe'?2.4:2.3;
      const hw=alongU?uw/2-.05:.3,hd=alongU?.3:uw/2-.05;boxC(bc,a-hw,a+hw,b-hd,b+hd,F,F+hh,'top');
      const [qa,qb]=P(t,D-.71);mQuad(mallProdMat,uw-.25,hh-.25,X+qa,F+hh/2,Z+qb,ry,prodUV(style==='tech'&&k%2?12:cell));}
    const fxt=(t,d,w2,d2,h2,col,coll)=>{const [a,b]=P(t,d);const hw=alongU?w2/2:d2/2,hd=alongU?d2/2:w2/2;boxC(col,a-hw,a+hw,b-hd,b+hd,F,F+h2,coll);return [a,b];};
    const mid=(ta+tb)/2;
    if(style==='racks'){for(let r=0;r<2;r++){const t=ta+(tb-ta)*(r+1)/3,d=D*.5;const [a,b]=P(t,d);const len=Math.min(2.6,(tb-ta)/3);
        [-1,1].forEach(s=>{const [pa,pb]=P(t+s*len/2,d);boxC(0x9a9ea4,pa-.03,pa+.03,pb-.03,pb+.03,F,F+1.7);});const [r0a,r0b]=P(t-len/2,d),[r1a,r1b]=P(t+len/2,d);
        boxC(0xc0c4c8,Math.min(r0a,r1a)-.03,Math.max(r0a,r1a)+.03,Math.min(r0b,r1b)-.03,Math.max(r0b,r1b)+.03,F+1.66,F+1.72);
        for(let q=0;q<9;q++){const tq=t-len/2+.15+q*(len-.3)/8;const [ga,gb]=P(tq,d);const c=pick([0xc84a4a,0x2a3a5a,0xe8e0d0,0x3a3a3a,0x6a8ac8,0xe8a0b0,0x5a7a4a,0xd8b060]);
          boxC(c,ga-(alongU?.03:.25),ga+(alongU?.03:.25),gb-(alongU?.25:.03),gb+(alongU?.25:.03),F+.75,F+1.62);}}
      [[ta+.9,1.2],[tb-.9,1.2]].forEach(([t,d])=>{const [a,b]=P(t,d);boxC(0xe8e4dc,a-.14,a+.14,b-.14,b+.14,F,F+1.05);boxC(pick([0x2a2a30,0xc84a4a,0x4a6a9a]),a-.22,a+.22,b-.14,b+.14,F+1.05,F+1.65);mCylC(0xe8e4dc,.13,.13,.26,X+a,F+1.82,Z+b,10);});}
    else if(style==='shelves'){if(D>4.5){const t=mid,d=D*.5,len=Math.min(4,W-2.4);const [a,b]=P(t,d);const hw=alongU?len/2:.45,hd=alongU?.45:len/2;boxC(0xf0ece4,a-hw,a+hw,b-hd,b+hd,F,F+1.5,'top');
        [-1,1].forEach(s=>{const [qa,qb]=P(t,d+s*.46);mQuad(mallProdMat,len-.2,1.3,X+qa,F+.72,Z+qb,s>0?ry+Math.PI:ry,prodUV(cell));});}
      if(cell===1||cell===8)fxt(mid,1.6,1.8,.5,.45,0x6a4a34,'top');}
    else if(style==='tech'){[ta+W*.3,ta+W*.7].forEach(t=>{const [a,b]=fxt(t,D*.45,1.7,.9,.9,0xf4f4f6,'top');
        [-.45,.45].forEach(o=>{const [la,lb]=P(t+o,D*.45);mBoxC(0x2a2c30,alongU?.5:.34,.03,alongU?.34:.5,X+la,F+.92,Z+lb);const [sa,sb]=P(t+o,D*.45+.17);mQuad(mallProdMat,.48,.3,X+sa,F+1.08,Z+sb,ry,prodUV(12));});});}
    else if(style==='cafe'){fxt(mid,D-1.5,Math.min(4,W-1),.7,1.05,0x8a5a34,'top');const [qa,qb]=P(mid,D-1.86);mQuad(mallProdMat,Math.min(3.6,W-1.4),.8,X+qa,F+.55,Z+qb,ry,prodUV(cell));
      [ta+W*.3,ta+W*.7].forEach(t=>{const [a,b]=P(t,D*.35);mCylC(0xe8e4dc,.38,.38,.05,X+a,F+.74,Z+b,16);mCylC(0x2a2c30,.04,.04,.72,X+a,F+.36,Z+b,8);
        [[-.6,0],[.6,0]].forEach(([o,_])=>{const [ca,cb]=P(t+o,D*.35);mBoxC(0x5a3a24,.38,.45,.38,X+ca,F+.22,Z+cb);});});}
    else if(style==='jewel'){[ta+W*.3,ta+W*.7].forEach(t=>{const [a,b]=fxt(t,D*.45,1.5,.6,.85,0x2a1a20,'top');const [qa,qb]=P(t,D*.45-.31);mQuad(mallProdMat,1.4,.3,X+qa,F+.6,Z+qb,ry,prodUV(9));
        mBox(mallGlassMat,alongU?1.5:.6,.35,alongU?.6:1.5,X+a,F+1.03,Z+b);});}
    // a counter by the door with a till
    if(style!=='cafe'){const t=tb-(tb-ta)*.18>tc+1.6?tb-1.1:ta+1.1;const [a,b]=fxt(t,1.5,1.4,.6,1.0,0x3a3c44,'top');mBoxC(0x14161a,.3,.25,.3,X+a,F+1.13,Z+b);}
  };
  // ground floor: two big corner shops on the north/south sides, two on west/east, an entrance corridor in the middle of each side
  const F0=0;shop(F0,C0,-I,-2.5,-I,-9,'n',-9,-2.5,pickShop());shop(F0,C0,2.5,I,-I,-9,'n',2.5,9,pickShop());
  shop(F0,C0,-I,-2.5,9,I,'s',-9,-2.5,pickShop());shop(F0,C0,2.5,I,9,I,'s',2.5,9,pickShop());
  shop(F0,C0,-I,-9,-9,-2.5,'e',-9,-2.5,pickShop());shop(F0,C0,-I,-9,2.5,9,'e',2.5,9,pickShop());
  shop(F0,C0,9,I,-9,-2.5,'w',-9,-2.5,pickShop());shop(F0,C0,9,I,2.5,9,'w',2.5,9,pickShop());
  // upper floor: shops south/west/east, the food court along the north side
  shop(H1,C1,-I,-2.5,-I,-9,'n',-9,-2.5,pickShop());shop(H1,C1,-2.5,2.5,-I,-9,'n',-2.5,2.5,pickShop());shop(H1,C1,2.5,I,-I,-9,'n',2.5,9,pickShop());
  shop(H1,C1,-I,-9,-9,-2.5,'e',-9,-2.5,pickShop());shop(H1,C1,-I,-9,-2.5,AT,'e',-2.5,AT,pickShop());
  shop(H1,C1,9,I,-9,-2.5,'w',-9,-2.5,pickShop());shop(H1,C1,9,I,-2.5,AT,'w',-2.5,AT,pickShop());
  /* --- food court --- */
  const FS0=10.5;box(mallWallMat,-I,-I+.06,AT,FS0,H1,C1);box(mallWallMat,I-.06,I,AT,FS0,H1,C1);box(mallWallMat,-I,-9,AT-.09,AT+.09,H1,C1,0,'wall');box(mallWallMat,9,I,AT-.09,AT+.09,H1,C1,0,'wall');
  MALL_FOOD.forEach(([n],m)=>{const u0=-I+m*6,u1=u0+6,uc=u0+3;
    if(m)box(mallWallMat,u0-.09,u0+.09,FS0,I,H1,C1,0,'wall');box(mallWallMat,u0,u1,I-.06,I,H1,C1);
    boxC(0xd8d4cc,u0+.4,u1-.4,FS0+.1,FS0+.8,H1,H1+1.05,'top');boxC(0x3a3c44,u0+.4,u1-.4,FS0+.1,FS0+.16,H1,H1+.95);
    for(let k=0;k<4;k++){const bx=X+u0+1+k*1.3;mCylC(0xffffff,.2,.14,.1,bx,H1+1.1,Z+FS0+.45,12);mCylC(pick([0xc8802a,0xe8c050,0xd84a2a,0xf0e0c0]),.17,.17,.04,bx,H1+1.16,Z+FS0+.45,12);}
    boxC(0xc8ccd0,u0+.5,u1-.5,I-1,I-.1,H1,H1+.95,'top');boxC(0x2a2c30,u0+1,u0+2.4,I-.9,I-.2,H1+.95,H1+1.05);
    mQuad(mallSignMat,4.2,2.1,X+uc,H1+3.1,Z+I-.08,Math.PI,menuUV(m));mQuad(mallSignMat,4.6,.95,X+uc,H1+4.65,Z+FS0-.14,Math.PI,signUV(20+m));
    box(mallDark,u0,u1,FS0-.12,FS0+.12,H1+4.1,H1+5.2,0,'wall');box(mallWallMat,u0,u1,FS0-.12,FS0+.12,H1+5.2,C1,0,'wall');
    mBox(panelMat,4,.06,.5,X+uc,C1-.08,Z+12.8);});
  // tables and chairs (you can stand on the tables)
  [6.9,9.1].forEach((v,r)=>{for(let u=-13;u<=13;u+=3.6){if(r===0&&u>-6.5&&u<-.5)continue;if(r===1&&u>-5.2&&u<-1.2)continue;const tx=X+u,tz=Z+v;
    mCylC(0xf4f2ee,.55,.55,.05,tx,H1+.76,tz,18);mCylC(0x3a3c40,.05,.05,.72,tx,H1+.38,tz,8);mCylC(0x3a3c40,.3,.3,.03,tx,H1+.02,tz,12);
    BLD.push({x0:tx-.45,x1:tx+.45,z0:tz-.45,z1:tz+.45,y0:H1,h:H1+.78,top:true});
    [[-.85,0],[.85,0]].forEach(([o])=>{const c=pick([0xe8a020,0xd84a3a,0x3a7ad8,0x4ac07a]);mBoxC(c,.42,.06,.42,tx+o,H1+.46,tz);mBoxC(c,.06,.45,.42,tx+o*1.24,H1+.7,tz);mBoxC(0x3a3c40,.05,.44,.05,tx+o,H1+.22,tz);});}});
  /* --- where people can walk (NPC shoppers, bots) --- */
  const walk=[[-9,9,-9,-AT-.4,0],[-9,9,AT+.4,9,0],[-9,-AT-.4,-AT,AT,0],[AT+.4,9,-AT,AT,0],[-2,2,-I+.6,-9,0],[-2,2,9,I-.6,0],[-I+.6,-9,-2,2,0],[9,I-.6,-2,2,0],
    [-9,9,-9,-AT-.4,H1],[-9,-AT-.4,-AT,AT,H1],[AT+.4,9,-AT,AT,H1],[-14,14,AT+.4,FS0-.9,H1]].map(([a,b,c,d,y])=>[X+a,X+b,Z+c,Z+d,y]);
  MALLS_INFO.push({x:X,z:Z,walk,H1,escUp:{x:X-4.15,z0:Z+ea-.5,z1:Z+eb+.4},escDown:{x:X-2.55,z0:Z+eb+.4,z1:Z+ea-.5}});
  /* --- the street side --- */
  const doors=[[0,-1],[0,1],[-1,0],[1,0]].map(([nx,nz])=>({nx,nz,x:X+nx*E,z:Z+nz*E,len:31}));
  const B={x0:X-E,x1:X+E,z0:Z-E,z1:Z+E,h:ROOF,doors,kind:'mall'};BLDG.push(B);
  ROOFSIGN.push([X,ROOF+3.2,Z+(srnd()<.5?-9:9),16,4.4,1,0]);
  bldDetail(X,Z,31,31,C1,'mall',true);}
;

/* ======================== CLUB ======================== */
/* NEON SIREN — a strip club / nightclub on the block across from the station (an original venue, non-explicit:
   the performers dance in full stage costumes). This file builds the building itself (loaded before world.js, which
   calls clubBuilding() for its block, like mallBuilding()); the people, the lights show and the music are in
   js/features/club.js.
   Inside: a T-shaped stage (main stage with two poles and a mirror wall, a runway, a round podium with a third pole),
   club chairs along the runway, a long bar with a lit back bar, booths along the south wall, a DJ booth with speaker
   stacks, a cashier by the door. Outside: a big neon sign, a marquee with bulbs over the door, a red carpet and
   velvet ropes, and a blade sign on the corner. Everything has colliders: the stage is a real platform, the bar is a
   counter you can vault, the poles are solid. */
const CLUBS=[[24,24]];
const CLUB_INFO=[];
const CLUB_MAT=(()=>{const neon=(c,k)=>{const m=new THREE.MeshBasicMaterial({color:c});m.color.multiplyScalar(k);m.userData.noShadow=true;return m;};
  const cvT=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t;};
  const rep=(t,x,y)=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;if(x)t.repeat.set(x,y);return t;};
  const F="'Bebas Neue', Impact, 'Arial Black', sans-serif";
  // floor: glossy black and plum tiles
  const floorT=rep(cvT(256,256,(g)=>{for(let y=0;y<4;y++)for(let x=0;x<4;x++){g.fillStyle=(x+y)%2?'#140a1c':'#24123a';g.fillRect(x*64,y*64,64,64);
      const gr=g.createLinearGradient(x*64,y*64,x*64+64,y*64+64);gr.addColorStop(0,'rgba(255,255,255,.05)');gr.addColorStop(1,'rgba(0,0,0,.1)');g.fillStyle=gr;g.fillRect(x*64,y*64,64,64);}
    g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=2;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*64,0);g.lineTo(i*64,256);g.stroke();g.beginPath();g.moveTo(0,i*64);g.lineTo(256,i*64);g.stroke();}}));
  // interior walls: deep violet panels with a soft vertical sheen
  const wallT=rep(cvT(256,256,(g)=>{g.fillStyle='#1c0f2a';g.fillRect(0,0,256,256);for(let x=0;x<256;x+=32){const gr=g.createLinearGradient(x,0,x+32,0);gr.addColorStop(0,'rgba(255,255,255,.02)');gr.addColorStop(.5,'rgba(255,120,220,.07)');gr.addColorStop(1,'rgba(0,0,0,.25)');g.fillStyle=gr;g.fillRect(x,0,32,256);}}));
  // facade: charcoal ribbed panels
  const facT=rep(cvT(256,256,(g)=>{g.fillStyle='#17151c';g.fillRect(0,0,256,256);for(let x=0;x<256;x+=16){g.fillStyle=x%32?'#1d1a23':'#121016';g.fillRect(x,0,14,256);}for(let y=0;y<256;y+=64){g.fillStyle='rgba(0,0,0,.5)';g.fillRect(0,y,256,3);}}));
  // ceiling: black with tiny star lights
  const ceilT=rep(cvT(256,256,(g)=>{g.fillStyle='#07050c';g.fillRect(0,0,256,256);for(let i=0;i<90;i++){const x=Math.random()*256,y=Math.random()*256,r=Math.random()*1.3+.4;g.fillStyle=Math.random()<.3?'#ff9ae8':'#ffffff';g.beginPath();g.arc(x,y,r,0,7);g.fill();}}));
  // sequin curtain behind the main stage
  const seqT=rep(cvT(128,128,(g)=>{g.fillStyle='#2a0a30';g.fillRect(0,0,128,128);for(let y=0;y<128;y+=4)for(let x=(y/4)%2*2;x<128;x+=4){const v=Math.random();g.fillStyle=v<.12?'#ffffff':v<.4?'#ff4ad8':v<.6?'#b04aff':'#5a1a6a';g.fillRect(x,y,3,3);}}));
  // the big sign
  const signT=cvT(1024,256,(g,w,h)=>{g.fillStyle='#050308';g.fillRect(0,0,w,h);g.textAlign='center';g.textBaseline='middle';
    g.shadowColor='#ff3ad0';g.shadowBlur=28;g.strokeStyle='#ff6ae0';g.lineWidth=10;g.font=`900 150px ${F}`;g.strokeText('NEON SIREN',w/2,h/2-10);g.shadowBlur=10;g.fillStyle='#ffe0f8';g.fillText('NEON SIREN',w/2,h/2-10);
    g.shadowColor='#3ae8ff';g.shadowBlur=16;g.fillStyle='#bff8ff';g.font=`700 38px ${F}`;g.fillText('★  GENTLEMEN’S & LADIES’ CLUB  ·  LIVE SHOWS NIGHTLY  ★',w/2,h-34);});
  // vertical blade sign
  const bladeT=cvT(128,512,(g,w,h)=>{g.fillStyle='#050308';g.fillRect(0,0,w,h);g.textAlign='center';g.textBaseline='middle';g.shadowColor='#3ae8ff';g.shadowBlur=20;g.fillStyle='#c8faff';g.font=`900 92px ${F}`;
    'CLUB'.split('').forEach((c,i)=>g.fillText(c,w/2,70+i*112));});
  // marquee / poster panel
  const postT=cvT(256,384,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#3a0a4a');gr.addColorStop(1,'#0a0418');g.fillStyle=gr;g.fillRect(0,0,w,h);g.textAlign='center';
    g.fillStyle='#ff6ae0';g.font=`900 40px ${F}`;g.fillText('TONIGHT',w/2,60);g.fillStyle='#ffffff';g.font=`900 54px ${F}`;g.fillText('SIRENS',w/2,130);g.fillText('ON STAGE',w/2,188);
    g.fillStyle='#3ae8ff';g.font=`700 26px ${F}`;g.fillText('DJ · BAR · VIP BOOTHS',w/2,250);g.fillStyle='#ffd23f';g.font=`700 24px ${F}`;g.fillText('18+ · ID REQUIRED',w/2,330);
    g.strokeStyle='#ff6ae0';g.lineWidth=4;g.strokeRect(10,10,w-20,h-20);});
  // back bar: rows of lit bottles
  const barT=rep(cvT(512,128,(g,w,h)=>{g.fillStyle='#0c0810';g.fillRect(0,0,w,h);const cols=['#ff9a3a','#5aff8a','#3ae8ff','#ff4ad8','#ffd23f','#c8c8ff','#ff5a5a'];
    for(let r=0;r<2;r++){g.fillStyle='#3a2a1a';g.fillRect(0,58+r*62,w,5);for(let x=6;x<w;x+=13){const c=cols[(x*7+r*3)%cols.length],bh=26+((x*13)%14);g.fillStyle=c;g.globalAlpha=.85;g.fillRect(x,58+r*62-bh,8,bh);g.fillRect(x+2,58+r*62-bh-8,4,8);g.globalAlpha=1;
      g.fillStyle='rgba(255,255,255,.5)';g.fillRect(x+1,58+r*62-bh+3,2,bh-6);}}}));
  const lit=(m,k)=>{m.emissive=m.color.clone().multiplyScalar(k);if(m.map){m.emissiveMap=m.map;m.emissive.setScalar(k);}return m;};
  const M={
    floor:lit(new THREE.MeshStandardMaterial({map:floorT,roughness:.18,metalness:.25,envMapIntensity:.9}),.35),
    wall:lit(new THREE.MeshStandardMaterial({map:wallT,roughness:.6}),.42),
    fac:new THREE.MeshStandardMaterial({map:facT,roughness:.5,metalness:.35}),
    ceil:lit(new THREE.MeshStandardMaterial({map:ceilT,roughness:1}),1),
    seq:lit(new THREE.MeshStandardMaterial({map:seqT,roughness:.3,metalness:.6}),.9),
    stage:lit(new THREE.MeshStandardMaterial({color:0x0c0a10,roughness:.08,metalness:.5,envMapIntensity:1.2}),.1),
    chrome:new THREE.MeshStandardMaterial({color:0xf0f0f4,roughness:.08,metalness:1,envMapIntensity:1.6}),
    leather:lit(new THREE.MeshStandardMaterial({color:0x5a0a22,roughness:.4,metalness:.05}),.18),
    wood:lit(new THREE.MeshStandardMaterial({color:0x2a160c,roughness:.3,metalness:.1}),.15),
    mirror:new THREE.MeshStandardMaterial({color:0x40384a,roughness:.04,metalness:1,envMapIntensity:2}),
    carpet:lit(new THREE.MeshStandardMaterial({color:0x7a0a1a,roughness:.95}),.1),
    dark:lit(new THREE.MeshStandardMaterial({color:0x101014,roughness:.5,metalness:.4}),.05),
    glass:new THREE.MeshStandardMaterial({color:0x40205a,roughness:.05,metalness:.2,transparent:true,opacity:.45}),
    roof:new THREE.MeshStandardMaterial({color:0x2a2a30,roughness:.9}),
    pink:neon(0xff3ad0,2.2),cyan:neon(0x3ae8ff,2),violet:neon(0x9a4aff,2.2),gold:neon(0xffd23f,2),red:neon(0xff2a3a,1.6),white:neon(0xfff4ff,2),
    sign:new THREE.MeshBasicMaterial({map:signT}),blade:new THREE.MeshBasicMaterial({map:bladeT}),post:new THREE.MeshBasicMaterial({map:postT}),bar:new THREE.MeshBasicMaterial({map:barT})};
  M.sign.color.setScalar(1.6);M.blade.color.setScalar(1.6);M.post.color.setScalar(1.25);M.bar.color.setScalar(1.3);
  [M.sign,M.blade,M.post,M.bar].forEach(m=>m.userData.noShadow=true);
  return M;})();

function clubBuilding(X,Z){const M=CLUB_MAT,W=15,D=12,H=8.5,T=.4;
  const coll=(x0,x1,z0,z1,y0,h,top)=>BLD.push({x0,x1,z0,z1,y0,h,top:!!top});
  const B=(m,ax,bx,az,bz,y0,y1,uv)=>{const x0=Math.min(ax,bx),x1=Math.max(ax,bx),z0=Math.min(az,bz),z1=Math.max(az,bz);mBox(m,x1-x0,y1-y0,z1-z0,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,uv);};
  const cyl=(m,r0,r1,h,x,y,z,seg)=>{const g=new THREE.CylinderGeometry(r0,r1,h,seg||16);g.translate(x,y,z);mGeo(m,g);};
  const x0=X-W,x1=X+W,z0=Z-D,z1=Z+D,DH=3.3,dz0=Z-2.2,dz1=Z+2.2;
  // ---- shell: outer skin (facade) + inner skin (violet panels); the west wall has the doorway
  B(M.fac,x0,x1,z0,z0+.2,0,H,-4);B(M.wall,x0+.2,x1-.2,z0+.2,z0+T,0,H-.4,-3);coll(x0,x1,z0,z0+T,0,H);
  B(M.fac,x0,x1,z1-.2,z1,0,H,-4);B(M.wall,x0+.2,x1-.2,z1-T,z1-.2,0,H-.4,-3);coll(x0,x1,z1-T,z1,0,H);
  B(M.fac,x1-.2,x1,z0,z1,0,H,-4);B(M.wall,x1-T,x1-.2,z0+.2,z1-.2,0,H-.4,-3);coll(x1-T,x1,z0,z1,0,H);
  [[z0,dz0],[dz1,z1]].forEach(([a,b])=>{B(M.fac,x0,x0+.2,a,b,0,H,-4);B(M.wall,x0+.2,x0+T,a+(a===z0?.2:0),b-(b===z1?.2:0),0,H-.4,-3);coll(x0,x0+T,a,b,0,H);});
  B(M.fac,x0,x0+.2,dz0,dz1,DH,H,-4);B(M.wall,x0+.2,x0+T,dz0,dz1,DH,H-.4,-3);coll(x0,x0+T,dz0,dz1,DH,H);
  // roof (walkable) and the ceiling seen from inside
  B(M.roof,x0,x1,z0,z1,H-.4,H,-6);coll(x0,x1,z0,z1,H-.4,H,true);
  B(M.ceil,x0+T,x1-T,z0+T,z1-T,H-.46,H-.4,-6);
  // floor
  B(M.floor,x0+T,x1-T,z0+T,z1-T,0,.02,-4);
  // ---- outside: neon trim, sign, marquee, carpet, ropes, blade sign, rooftop
  B(M.pink,x0-.06,x1+.06,z0-.06,z0,H-.55,H-.45);B(M.pink,x0-.06,x1+.06,z1,z1+.06,H-.55,H-.45);B(M.pink,x1,x1+.06,z0,z1,H-.55,H-.45);B(M.pink,x0-.06,x0,z0,z1,H-.55,H-.45);
  B(M.violet,x0-.05,x0,z0+.5,dz0-.6,.5,.56);B(M.violet,x0-.05,x0,dz1+.6,z1-.5,.5,.56);
  mBox(M.dark,.3,2.6,9.6,x0-.18,5.55,Z);mQuad(M.sign,9.2,2.3,x0-.34,5.55,Z,-Math.PI/2);
  B(M.cyan,x0-.36,x0-.3,Z-4.85,Z+4.85,6.86,6.92);B(M.cyan,x0-.36,x0-.3,Z-4.85,Z+4.85,4.18,4.24);
  // marquee over the door: a slab with rows of bulbs underneath, on chrome posts
  B(M.dark,x0-2.8,x0,dz0-.9,dz1+.9,DH+.15,DH+.45);B(M.gold,x0-2.82,x0,dz0-.92,dz0-.86,DH+.2,DH+.4);B(M.gold,x0-2.82,x0,dz1+.86,dz1+.92,DH+.2,DH+.4);B(M.gold,x0-2.86,x0-2.8,dz0-.9,dz1+.9,DH+.2,DH+.4);
  for(let a=x0-2.5;a<x0;a+=.5)for(let b=dz0-.6;b<=dz1+.61;b+=.6){const g=new THREE.SphereGeometry(.06,8,6);g.translate(a,DH+.12,b);mGeo(M.white,g);}
  [[x0-2.65,dz0-.75],[x0-2.65,dz1+.75]].forEach(([a,b])=>{cyl(M.chrome,.06,.06,DH+.15,a,(DH+.15)/2,b,10);solids.push({x:a,z:b,r:.25});});
  // doors: open glass doors folded back against the jambs, a pink frame
  B(M.pink,x0-.04,x0+.02,dz0-.08,dz0,0,DH);B(M.pink,x0-.04,x0+.02,dz1,dz1+.08,0,DH);B(M.pink,x0-.04,x0+.02,dz0,dz1,DH-.08,DH);
  B(M.glass,x0+.4,x0+.46,dz0,dz0+1.1,.02,DH-.1);B(M.glass,x0+.4,x0+.46,dz1-1.1,dz1,.02,DH-.1);
  // red carpet + velvet ropes on chrome stanchions
  B(M.carpet,x0-3.4,x0+3,Z-1.3,Z+1.3,.005,.03,-2);
  [-1.75,1.75].forEach(o=>{for(let k=0;k<3;k++){const a=x0-3+k*1.2;cyl(M.chrome,.035,.05,.95,a,.475,Z+o,10);cyl(M.chrome,.06,.06,.08,a,.97,Z+o,10);if(k<2){const r=new THREE.CylinderGeometry(.025,.025,1.2,6);r.rotateZ(Math.PI/2);r.translate(a+.6,.84,Z+o);mGeo(M.red,r);}}});
  // posters either side of the door
  [[dz0-2.4,0],[dz1+2.4,0]].forEach(([b])=>{mBox(M.dark,.12,2.5,1.75,x0-.07,1.75,b);mQuad(M.post,1.6,2.4,x0-.14,1.75,b,-Math.PI/2);B(M.pink,x0-.16,x0-.12,b-.86,b+.86,.48,.52);B(M.pink,x0-.16,x0-.12,b-.86,b+.86,2.98,3.02);});
  // blade sign on the north-west corner
  mBox(M.dark,.3,4.2,1.15,x0-.75,5.4,z1-.8);[-1,1].forEach(s=>mQuad(M.blade,1,3.9,x0-.75+s*.16,5.4,z1-.8,s<0?-Math.PI/2:Math.PI/2));B(M.cyan,x0-.95,x0-.55,z1-1.4,z1-.2,7.5,7.56);B(M.cyan,x0-.95,x0-.55,z1-1.4,z1-.2,3.24,3.3);
  // rooftop: AC units and a neon star
  [[X+6,Z-6],[X+9,Z+5],[X-6,Z+7]].forEach(([a,b])=>{mBox(M.dark,2.2,1.3,1.6,a,H+.65,b);coll(a-1.1,a+1.1,b-.8,b+.8,H,H+1.3,true);});
  {const s=new THREE.Shape();for(let i=0;i<10;i++){const r=i%2?.55:1.3,a=i/10*Math.PI*2+Math.PI/2;i?s.lineTo(Math.cos(a)*r,Math.sin(a)*r):s.moveTo(Math.cos(a)*r,Math.sin(a)*r);}
    const g=new THREE.ExtrudeGeometry(s,{depth:.12,bevelEnabled:false});g.rotateY(Math.PI/2);g.translate(x0+1.2,H+2.1,Z);mGeo(M.pink,g);mBox(M.dark,.12,1.6,.12,x0+1.2,H+.8,Z);}
  // ---- inside
  // main stage (east), mirror wall + sequin curtain behind it, LED edges, steps
  const SY=.9,sx0=X+8,sz0=Z-6,sz1=Z+6;
  B(M.stage,sx0,x1-T,sz0,sz1,0,SY);coll(sx0,x1-T,sz0,sz1,0,SY,true);
  B(M.pink,sx0-.04,sx0,sz0,sz1,SY-.08,SY-.02);B(M.pink,sx0,x1-T,sz0-.04,sz0,SY-.08,SY-.02);B(M.pink,sx0,x1-T,sz1,sz1+.04,SY-.08,SY-.02);
  mQuad(M.seq,10,5.6,x1-T-.02,SY+2.8,Z,-Math.PI/2,[0,0,4,2.2]);
  [[Z-6,Z-5.02],[Z+5.02,Z+6]].forEach(([a,b])=>B(M.mirror,x1-T-.1,x1-T-.02,a,b,SY,SY+5.6));
  B(M.violet,x1-T-.12,x1-T-.06,sz0-.1,sz1+.1,SY+5.62,SY+5.7);B(M.violet,x1-T-.12,x1-T-.06,sz0-.1,sz0-.04,SY,SY+5.7);B(M.violet,x1-T-.12,x1-T-.06,sz1+.04,sz1+.1,SY,SY+5.7);
  [[sz0-1.1,sz0],[sz1,sz1+1.1]].forEach(([a,b])=>{B(M.stage,sx0+.3,sx0+1.8,a,b,0,SY*.5);coll(sx0+.3,sx0+1.8,a,b,0,SY*.5,true);B(M.cyan,sx0+.3,sx0+1.8,a,b,SY*.5,SY*.5+.01);});
  // runway with cyan LED edges, and the round podium at its end
  const rz0=Z-1.3,rz1=Z+1.3,rx0=X-2;B(M.stage,rx0,sx0,rz0,rz1,0,SY);coll(rx0,sx0,rz0,rz1,0,SY,true);
  B(M.cyan,rx0,sx0,rz0-.04,rz0,SY-.08,SY-.02);B(M.cyan,rx0,sx0,rz1,rz1+.04,SY-.08,SY-.02);
  for(let a=rx0+.6;a<sx0;a+=1.2){B(M.white,a,a+.4,Z-.05,Z+.05,SY,SY+.008);}
  const px=X-2.6;cyl(M.stage,2.1,2.1,SY,px,SY/2,Z,36);{const r=new THREE.TorusGeometry(2.1,.035,6,48);r.rotateX(Math.PI/2);r.translate(px,SY-.05,Z);mGeo(M.pink,r);}
  coll(px-1.85,px+1.85,Z-1.05,Z+1.05,0,SY,true);coll(px-1.05,px+1.05,Z-1.85,Z+1.85,0,SY,true);coll(px-1.5,px+1.5,Z-1.5,Z+1.5,0,SY,true);
  // poles: chrome, floor-to-ceiling, with flanges
  const poles=[[px,Z],[X+11,Z-3.2],[X+11,Z+3.2]];
  poles.forEach(([a,b])=>{cyl(M.chrome,.045,.045,H-.4-SY,a,SY+(H-.4-SY)/2,b,14);cyl(M.chrome,.14,.16,.05,a,SY+.025,b,20);cyl(M.chrome,.12,.12,.05,a,H-.45,b,20);coll(a-.07,a+.07,b-.07,b+.07,SY,H-.4);});
  // club chairs along the runway (people sit here)
  const seats=[];for(let a=X-.6;a<sx0-.4;a+=2.1){[[rz0-1.5,0],[rz1+1.5,Math.PI]].forEach(([b,f])=>{const s=b<Z?-1:1;B(M.leather,a-.38,a+.38,b-.32,b+.32,.38,.5);B(M.leather,a-.38,a+.38,b+s*.24,b+s*.36,.5,1.05);B(M.dark,a-.3,a+.3,b-.25,b+.25,0,.38);seats.push([a,b,f,.47]);});}
  // around the podium
  [[-1,0],[0,1],[0,-1]].forEach(([ox,oz])=>{const a=px+ox*3.3,b=Z+oz*3.3,f=Math.atan2(px-a,Z-b);
    const g=new THREE.BoxGeometry(.76,.12,.64);g.rotateY(f);g.translate(a,.44,b);mGeo(M.leather,g);const bk=new THREE.BoxGeometry(.76,.55,.12);bk.translate(0,0,-.3);bk.rotateY(f);bk.translate(a,.78,b);mGeo(M.leather,bk);
    const lg=new THREE.BoxGeometry(.6,.38,.5);lg.rotateY(f);lg.translate(a,.19,b);mGeo(M.dark,lg);seats.push([a,b,f,.47]);});
  // bar: counter (wood top, glowing front), back bar with bottles, mirror, stools
  const bx0=X-10,bx1=X+4,bz=Z+8.4;B(M.dark,bx0,bx1,bz,bz+.9,0,1.05);B(M.wood,bx0-.06,bx1+.06,bz-.08,bz+.95,1.05,1.12);coll(bx0,bx1,bz,bz+.95,0,1.12);
  B(M.violet,bx0,bx1,bz-.04,bz,.12,.18);B(M.pink,bx0,bx1,bz-.04,bz,.98,1.02);
  B(M.wood,bx0,bx1,z1-T-.5,z1-T,0,.9);coll(bx0,bx1,z1-T-.5,z1-T,0,.9);mQuad(M.bar,bx1-bx0,1.8,(bx0+bx1)/2,1.95,z1-T-.02,Math.PI,[0,0,2.2,1]);
  B(M.mirror,bx0,bx1,z1-T-.04,z1-T-.01,2.85,3.6);B(M.gold,bx0,bx1,z1-T-.06,z1-T-.02,2.84,2.88);
  const stools=[];for(let a=bx0+.8;a<bx1-.4;a+=1.55){cyl(M.chrome,.04,.08,.74,a,.37,bz-.55,10);cyl(M.leather,.22,.2,.1,a,.78,bz-.55,16);stools.push([a,bz-.55,Math.PI*0,.8]);}
  // booths along the south wall: leather benches + backs, little round tables
  const booths=[];for(let a=X-11;a<X+6;a+=5){B(M.leather,a-1.9,a+1.9,z0+T,z0+T+.8,0,.46);coll(a-1.9,a+1.9,z0+T,z0+T+.8,0,.46,true);B(M.leather,a-1.9,a+1.9,z0+T,z0+T+.25,.46,1.25);
    B(M.pink,a-1.9,a+1.9,z0+T+.01,z0+T+.03,1.6,1.66);cyl(M.chrome,.05,.12,.68,a,.34,z0+T+1.7,10);cyl(M.wood,.5,.5,.05,a,.7,z0+T+1.7,24);
    booths.push([a-1,z0+T+.5,0,.46],[a+1,z0+T+.5,0,.46]);}
  // DJ booth (north-east): raised deck, desk with decks, speaker stacks
  const dx=X+11.4,dz=Z+9.6;B(M.stage,X+8.6,x1-T,Z+8.2,z1-T,0,.35);coll(X+8.6,x1-T,Z+8.2,z1-T,0,.35,true);
  B(M.dark,X+9.2,X+13.8,Z+8.25,Z+8.95,.35,1.4);coll(X+9.2,X+13.8,Z+8.25,Z+8.95,.35,1.4);B(M.cyan,X+9.2,X+13.8,Z+8.2,Z+8.25,.5,1.3);
  [-1.2,1.2].forEach(o=>cyl(M.dark,.2,.2,.04,dx+o,1.42,Z+8.6,20));B(M.violet,dx-.5,dx+.5,Z+8.4,Z+8.8,1.4,1.43);
  [[X+8.4,Z+7.6],[x1-T-.5,Z+7.6]].forEach(([a,b])=>{B(M.dark,a-.45,a+.45,b-.4,b+.4,0,2.3);coll(a-.45,a+.45,b-.4,b+.4,0,2.3);
    [[.6,.28],[1.45,.2],[1.95,.1]].forEach(([y,r])=>{const g=new THREE.CylinderGeometry(r,r,.03,20);g.rotateX(Math.PI/2);g.translate(a,y,b-.41);mGeo(M.violet,g);});});
  // cashier booth by the door
  B(M.dark,x0+T,x0+2.6,Z+3.2,Z+5.6,0,1.1);coll(x0+T,x0+2.6,Z+3.2,Z+5.6,0,1.1);B(M.glass,x0+2.55,x0+2.6,Z+3.2,Z+5.6,1.1,2.4);B(M.pink,x0+T,x0+2.6,Z+3.15,Z+3.2,2.4,2.46);
  // neon wall art: lines, a star and a wave over the booths
  B(M.violet,x0+T,x1-T,z0+T,z0+T+.04,3.4,3.46);B(M.cyan,x0+T,x0+T+.04,z0+T,z1-T,3.4,3.46);
  {const s=new THREE.Shape();for(let i=0;i<10;i++){const r=i%2?.35:.85,a=i/10*Math.PI*2+Math.PI/2;i?s.lineTo(Math.cos(a)*r,Math.sin(a)*r):s.moveTo(Math.cos(a)*r,Math.sin(a)*r);}
    const g=new THREE.ExtrudeGeometry(s,{depth:.05,bevelEnabled:false});g.translate(X-3.5,4.9,z0+T+.02);mGeo(M.pink,g);
    const pts=[];for(let i=0;i<=40;i++)pts.push(new V3(X+.5+i*.2,4.6+Math.sin(i*.45)*.35,z0+T+.05));const tg=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),80,.035,6,false);mGeo(M.cyan,tg);}
  // truss over the stage for the moving lights
  B(M.dark,X-4,x1-T,Z-.08,Z+.08,H-1.3,H-1.1);B(M.dark,X+7.6,X+7.76,z0+T,z1-T,H-1.3,H-1.1);
  // minimap footprint
  const info={x:X,z:Z,W,D,H,x0,x1,z0,z1,SY,px,poles,seats,stools,booths,dj:[dx,Z+10.6,Math.PI],door:[x0,Z],bar:[bx0,bx1,bz+1.55],
    stage:[sx0+.4,x1-T-.4,sz0+.4,sz1-.4],runway:[rx0,sx0,rz0,rz1],
    walk:[[x0+1.2,X-4.8,z0+2.6,Z+7.6,0],[X-4.8,sx0-.4,z0+2.8,rz0-2.1,0],[X-4.8,sx0-.4,rz1+2.1,Z+7.6,0]]};
  CLUB_INFO.push(info);}
;

/* ======================== WORLD ======================== */
/* The city map: roads, buildings, interiors, colliders (floorAt / pushOutBld), street props */
/* ================= WORLD (seeded, identical for all players) ================= */
const PRE_WORLD=new Set(scene.children);
const world=new THREE.Group();scene.add(world);
// a road every 48 m; blocks between them (16 x 16 of them since the city grew)
const NBLK=Math.round((BOUND+6)/24);const ROADS=[],BLOCKS=[];for(let i=-NBLK/2;i<=NBLK/2;i++)ROADS.push(i*48);for(let i=0;i<NBLK;i++)BLOCKS.push(-NBLK*24+24+i*48);
const RW=14,INNER=ROADS.slice(1,-1);
const MAPH=BOUND+10;   // half-size of the minimap
const BLD=[];       // colliders {x0,x1,z0,z1,y0,h}: boxes from height y0 (default 0) up to h
const BLDG=[];      // whole buildings, for street dressing: {x0,x1,z0,z1,h,doors:[{nx,nz,x,z}]}
// spatial grid so collision checks only look at nearby boxes
const BG_CELL=16;let BG=null,BG_N=-1,BG_F=null;
function bgBuild(){BG=new Map();BG_N=BLD.length;BG_F=BLD[0];for(const b of BLD){const c0=Math.floor(b.x0/BG_CELL),c1=Math.floor(b.x1/BG_CELL),r0=Math.floor(b.z0/BG_CELL),r1=Math.floor(b.z1/BG_CELL);
  for(let i=c0;i<=c1;i++)for(let j=r0;j<=r1;j++){const k=i*1000+j;let L=BG.get(k);if(!L)BG.set(k,L=[]);L.push(b);}}}
const BG_EMPTY=[];
// moving colliders (the train) live in DYNB; they're added to lookups that fall inside the DYNR box
const DYNB=[],DYNR={x0:0,x1:0,z0:0,z1:0};
function bgNear(x,z){if(BG_N!==BLD.length||BG_F!==BLD[0])bgBuild();const L=BG.get(Math.floor(x/BG_CELL)*1000+Math.floor(z/BG_CELL))||BG_EMPTY;
  if(!DYNB.length||x<DYNR.x0||x>DYNR.x1||z<DYNR.z0||z>DYNR.z1)return L;return L.concat(DYNB);}
function bgNearPad(x,z,pad,cb){if(pad<=1){for(const b of bgNear(x,z))if(cb(b))return true;return false;}
  const seen=new Set();for(const dx of [-pad,0,pad])for(const dz of [-pad,0,pad])for(const b of bgNear(x+dx,z+dz)){if(seen.has(b))continue;seen.add(b);if(cb(b))return true;}return false;}
const solids=[];    // round colliders {x,z,r}
// with no height given this asks "is this spot on the ground blocked?" (walls block, the open floor inside a building doesn't)
function insideBld(x,z,pad,y){pad=pad||0;if(y===undefined)y=.5;let hit=null;
  bgNearPad(x,z,pad+.6,b=>{if(x>b.x0-pad&&x<b.x1+pad&&z>b.z0-pad&&z<b.z1+pad&&y<b.h&&y>=(b.y0||0)){hit=b;return true;}return false;});return hit;}
function bgList(x,z,r){const out=[],seen=new Set();for(const dx of [-r-.6,0,r+.6])for(const dz of [-r-.6,0,r+.6])for(const b of bgNear(x+dx,z+dz)){if(!seen.has(b)){seen.add(b);out.push(b);}}return out;}
// highest walkable top (roof) under x,z that is at or below y; 0 is the street
// ugBase (station.js) gives the ground under the street: the station / tunnel floor, and no street where the stairwell is cut;
// RAMPS (mall.js) are sloped floors: stairs and escalators. Both are no-ops until something is registered.
let ugBase=null;
function floorAt(x,z,y){let g=ugBase?ugBase(x,z,y):0;for(const b of bgNear(x,z)){if(b.h>g&&b.h<=y&&x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1&&b.top)g=b.h;}
  if(world.visible)for(let i=0;i<RAMPS.length;i++){const r=RAMPS[i];if(x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1){const h=rampY(r,x,z);if(h<=y+.6&&h>g)g=h;}}return g;}
function pushOutBld(p,r,tall){tall=tall||1.7;let hit=null;for(const b of bgList(p.x,p.z,r)){if(p.y>=b.h||p.y+tall<=(b.y0||0))continue;
  if(b.top&&tall>1&&b.h-p.y<=.55&&p.x>b.x0-r&&p.x<b.x1+r&&p.z>b.z0-r&&p.z<b.z1+r&&!insideBld(p.x,p.z,r*.5,b.h+.9)){p.y=b.h;continue;}const x0=b.x0-r,x1=b.x1+r,z0=b.z0-r,z1=b.z1+r;
  if(p.y<(b.y0||0)&&p.x>b.x0&&p.x<b.x1&&p.z>b.z0&&p.z<b.z1){p.y=b.y0-tall;if(!hit)hit={b,ceil:true};continue;}
  if(p.x>x0&&p.x<x1&&p.z>z0&&p.z<z1){const dl=p.x-x0,dr=x1-p.x,dn=p.z-z0,df=z1-p.z,m=Math.min(dl,dr,dn,df);
    if(m===dl)p.x=x0;else if(m===dr)p.x=x1;else if(m===dn)p.z=z0;else p.z=z1;hit={b,ax:(m===dl||m===dr)?'x':'z',s:(m===dl||m===dn)?-1:1};}}return hit;}
// fast things (projectiles) can cover more than a thin wall's thickness in one frame: check the stretch they just flew
// through, not only where they ended up. On a hit the thing is put back at the last clear spot (so it bursts on this side).
function segBld(p,v,dt,yo){yo=yo||0;const sx=v.x*dt,sy=v.y*dt,sz=v.z*dt,L=Math.hypot(sx,sz);
  if(L>.3){const n=Math.min(16,Math.ceil(L/.25)),ox=p.x-sx,oy=p.y-sy,oz=p.z-sz;for(let i=1;i<n;i++){const k=i/n;if(insideBld(ox+sx*k,oz+sz*k,0,oy+sy*k+yo)){const b=(i-1)/n;p.x=ox+sx*b;p.y=oy+sy*b;p.z=oz+sz*b;return true;}}}
  return !!insideBld(p.x,p.z,0,p.y+yo);}
function rayBld(from,to,steps){const d=TMP3.subVectors(to,from);for(let i=1;i<=steps;i++){const k=i/steps;const x=from.x+d.x*k,y=from.y+d.y*k,z=from.z+d.z*k;if(insideBld(x,z,.3,y))return (i-1)/steps;
  for(const s of solidsNear(x,z))if(s.tree){const dx=x-s.x,dy=y-3.9,dz=z-s.z;if(dx*dx+dy*dy*1.4+dz*dz<6.2)return (i-1)/steps;}}return 1;}

// ground, road, crossing and window textures: see citytex.js
function textTex(lines,w,h,col,bg){const [c,g]=cv(w,h);g.fillStyle=bg||'rgba(0,0,0,0)';g.fillRect(0,0,w,h);g.textAlign='center';g.textBaseline='middle';
  lines.forEach(([t,size,y,cl])=>{g.font=`${size}px 'Bebas Neue', Impact, sans-serif`;g.fillStyle=cl||col;g.shadowColor=cl||col;g.shadowBlur=18;g.fillText(t,w/2,y);});return tex(c);}

// ground
const cT=concreteTex();const ground=new THREE.Mesh(new THREE.PlaneGeometry(BOUND*2+160,BOUND*2+160),new THREE.MeshStandardMaterial({map:cT,normalMap:cT.userData.normal,normalScale:new THREE.Vector2(.75,.75),roughnessMap:cT.userData.rough,roughness:1,metalness:.04,envMapIntensity:.6}));
ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;world.add(ground);
const outer=new THREE.Mesh(new THREE.PlaneGeometry(BOUND*2+700,BOUND*2+700),new THREE.MeshStandardMaterial({color:0x25262a,roughness:.9}));
outer.rotation.x=-Math.PI/2;outer.position.y=-.03;world.add(outer);
const ROADL=BOUND*2+30;const rT=roadTex();rT.repeat.set(ROADL/14,1);
rT.userData.rough.repeat.set(ROADL/14,1);rT.userData.normal.repeat.set(ROADL/14,1);
const roadMat=new THREE.MeshStandardMaterial({map:rT,roughnessMap:rT.userData.rough,normalMap:rT.userData.normal,normalScale:new THREE.Vector2(.7,.7),roughness:1,metalness:.1,envMapIntensity:1.1,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
const xMk=t=>new THREE.MeshStandardMaterial({map:t,normalMap:t.userData.normal,normalScale:new THREE.Vector2(.7,.7),roughnessMap:t.userData.rough,roughness:1,metalness:.1,envMapIntensity:1.1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
const xMat=xMk(crossTex(false)),xMatC=xMk(crossTex(true));
// buildings
const WT=[windowTex('#4a4e5c',.35,null,'panel'),windowTex('#6b5a4c',.3,'#ffc27a','brick'),windowTex('#2f3a44',.45,'#a8e1ff','band'),windowTex('#5a5f66',.25,null,'tall')];
const bmats=WT.map(([m,e,r,n])=>new THREE.MeshStandardMaterial({map:m,emissiveMap:e,emissive:0xffffff,emissiveIntensity:1.35,roughnessMap:r,metalnessMap:r,normalMap:n,normalScale:new THREE.Vector2(.9,.9),roughness:1,metalness:1,envMapIntensity:1.2}));
const RFT=ctRoofTex(),roofMat=new THREE.MeshStandardMaterial({map:RFT.map,normalMap:RFT.normal,roughnessMap:RFT.orm,roughness:1,metalness:.02});
const blinkers=[];
// rooms: each kind gets its own furniture
function furnish(x,z,w,d,f){const iw=w-2.2,id=d-2.2;
  const solid=(mat,fw,fh,fd,fx,fz)=>{mBox(mat,fw,fh,fd,fx,fh/2,fz);solids.push({x:fx,z:fz,r:Math.max(fw,fd)*.42});};
  if(f==='konbini'){for(let k=-1;k<=1;k++)solid(shelfMat,iw*.55,1.5,.7,x,z+k*id/4);mBox(panelMat,iw*.8,.06,1,x,FH-.14,z);solid(furnMats[2],2.4,1,.8,x+iw/2-1.4,z-id/2+1.2);return;}
  if(f==='counter'){mBox(furnMats[0],iw*.75,1.05,.7,x,.52,z-id/6);BLD.push({x0:x-iw*.375,x1:x+iw*.375,z0:z-id/6-.35,z1:z-id/6+.35,h:1.05,top:true});
    for(let k=0;k<5;k++){const sx=x-iw*.3+k*iw*.15;mBox(stoolMat,.4,.7,.4,sx,.35,z-id/6+.75);}return;}
  if(f==='machines'){for(let r=-1;r<=1;r+=2)for(let k=0;k<Math.max(2,Math.floor(iw/1.4));k++){const mx=x-iw/2+.8+k*1.4;if(mx>x+iw/2-.6)break;const mz=z+r*id/4;
      mBox(blackMat,1,1.8,.7,mx,.9,mz);mBox(k%2?machineMat:machineMat2,.8,.9,.05,mx,1.2,mz-r*.36);solids.push({x:mx,z:mz,r:.55});}return;}
  if(f==='mall'){const fr=new THREE.Mesh(new THREE.CylinderGeometry(2.4,2.6,.8,24),furnMats[2]);fr.position.set(x,.4,z);world.add(fr);
    const wt=new THREE.Mesh(new THREE.CylinderGeometry(2.1,2.1,.1,24),new THREE.MeshStandardMaterial({color:0x3a9ad8,roughness:.05,metalness:.3,transparent:true,opacity:.85}));wt.position.set(x,.78,z);world.add(wt);solids.push({x,z,r:2.6});
    // little shops along the inside walls
    [[0,-1],[0,1],[-1,0],[1,0]].forEach(([nx,nz])=>{for(let k=-1;k<=1;k+=2){const kx=x+nx*(iw/2-1)+(nz?k*iw/4:0),kz=z+nz*(id/2-1)+(nx?k*id/4:0);
      mBox(pick(furnMats),nz?3:1.2,1.1,nz?1.2:3,kx,.55,kz);mBox(pick([machineMat,machineMat2,lanternMat]),nz?3:.06,.5,nz?.06:3,kx-nx*.62,2.6,kz-nz*.62);solids.push({x:kx,z:kz,r:1.2});}});
    for(let i=0;i<6;i++)mBox(panelMat,2.6,.06,.9,x+sr(-iw/3,iw/3),FH-.14,z+sr(-id/3,id/3));return;}
  for(let k=0;k<(w>16?3:1);k++){const fx=x+sr(-w/4,w/4),fz=z+sr(-d/4,d/4),fw=sr(1.6,3.2),fd=sr(.8,1.4),fh=sr(.9,1.6);if(Math.abs(fx-x)<1.5&&Math.abs(fz-z)<1.5)continue;
    solid(furnMats[Math.floor(srnd()*furnMats.length)],fw,fh,fd,fx,fz);}}
// outside: balconies, noren curtains, lanterns, vertical signs, rooftop billboards
function dressBuilding(B,K,x,z,w,d,h){
  if(K.balcony){const nx=srnd()<.5?1:0,face=srnd()<.5?1:-1;for(let y=FH+3;y<h-1;y+=3.2){if(nx){mBox(trimMat,.9,.18,d-1,x+face*(w/2+.45),y,z,-4);mBox(railMat,.06,.9,d-1,x+face*(w/2+.88),y+.5,z);}
      else{mBox(trimMat,w-1,.18,.9,x,y,z+face*(d/2+.45),-4);mBox(railMat,w-1,.9,.06,x,y+.5,z+face*(d/2+.88));}}}
  B.doors.forEach(o=>{const along=o.nz!==0;
    if(K.noren){const nm=pick(norenMats);mBox(nm,along?DOOR_W:.04,1.1,along?.04:DOOR_W,o.x+o.nx*.08,DOOR_H-.55,o.z+o.nz*.08);}
    if(K.lantern)[-1,1].forEach(sd=>LANTERNS.push([o.x+o.nx*.5+(along?sd*(DOOR_W/2+.5):0),DOOR_H-.2,o.z+o.nz*.5+(along?0:sd*(DOOR_W/2+.5))]));});
  for(let i=0;i<(K.vs||0);i++){const o=B.doors[Math.floor(srnd()*4)],along=o.nz!==0,len=along?w:d,sd=srnd()<.5?-1:1,off=sd*(len/2-.6);
    const sh=Math.min(h-FH-1,sr(6,11));if(sh<3)continue;const sx=along?x+off:o.x+o.nx*.9,sz=along?o.z+o.nz*.9:z+off;
    VSIGN.push([sx,FH+1+sh/2+i*.2,sz,1.1,sh,1,o.nx?(o.nx>0?Math.PI/2:-Math.PI/2):(o.nz>0?0:Math.PI)]);}
  if((K.roof||(h>30&&srnd()<.35))&&w>10){const along=srnd()<.5;ROOFSIGN.push([x,h+3.2,z+(along?0:0),Math.min(w,16),4.4,1,along?0:Math.PI/2]);}}
// --- merged city geometry: every box of a material becomes one mesh, so a big city stays a few draw calls ---
const MGEO=new Map(),MGEO_FAR=new Map();let MG_FAR=false;
// merged meshes are split into CHUNK x CHUNK m pieces so the camera / shadow frustums can skip whole parts of the (big) city,
// and pieces further than CULL_D are hidden (the skyline ring is merged separately and never culled)
const CHUNK=192,CULL_D=470,CITY_CHUNKS=[];
function boxUV(g,tw,th){const uv=g.attributes.uv,pa=g.parameters;for(let i=0;i<uv.count;i++){const f=Math.floor(i/4);let u=uv.getX(i),v=uv.getY(i);
  if(f===2||f===3){u=.02;v=.02;}else{const fw=f<2?pa.depth:pa.width;u*=Math.max(1,Math.round(fw/tw));v*=Math.max(1,Math.round(pa.height/th));}uv.setXY(i,u,v);}}
// tw<0: world-scale UVs, one texture tile per -tw metres on every face (roofs, concrete, stone)
function boxUVW(g,s){const uv=g.attributes.uv,pa=g.parameters;for(let i=0;i<uv.count;i++){const f=Math.floor(i/4);const fw=f<2?pa.depth:pa.width,fh=(f===2||f===3)?pa.depth:pa.height;uv.setXY(i,uv.getX(i)*fw/s,uv.getY(i)*fh/s);}}
function mGeo(mat,g){const M=MG_FAR?MGEO_FAR:MGEO;let L=M.get(mat);if(!L)M.set(mat,L=[]);L.push(g);}
function mBox(mat,w,h,d,x,y,z,tw,th){const g=new THREE.BoxGeometry(w,h,d);if(tw>0)boxUV(g,tw,th);else if(tw<0)boxUVW(g,-tw);g.translate(x,y,z);mGeo(mat,g);}
function mergeList(mat,L,far){let nv=0,ni=0;L.forEach(g=>{if(!g.index){const n=g.attributes.position.count,ix=new Uint32Array(n);for(let i=0;i<n;i++)ix[i]=i;g.setIndex(new THREE.BufferAttribute(ix,1));}nv+=g.attributes.position.count;ni+=g.index.count;});
  const P=new Float32Array(nv*3),N=new Float32Array(nv*3),U=new Float32Array(nv*2),I=new Uint32Array(ni),CL=L[0].attributes.color?new Float32Array(nv*3):null;let ov=0,oi=0;
  L.forEach(g=>{P.set(g.attributes.position.array,ov*3);N.set(g.attributes.normal.array,ov*3);U.set(g.attributes.uv.array,ov*2);if(CL&&g.attributes.color)CL.set(g.attributes.color.array,ov*3);const ix=g.index.array;for(let k=0;k<ix.length;k++)I[oi+k]=ix[k]+ov;ov+=g.attributes.position.count;oi+=ix.length;g.dispose();});
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(P,3));G.setAttribute('normal',new THREE.BufferAttribute(N,3));G.setAttribute('uv',new THREE.BufferAttribute(U,2));G.setIndex(new THREE.BufferAttribute(I,1));if(CL)G.setAttribute('color',new THREE.BufferAttribute(CL,3));G.computeBoundingSphere();
  const m=new THREE.Mesh(G,mat);m.castShadow=!mat.userData.noShadow;m.receiveShadow=true;world.add(m);if(!far)CITY_CHUNKS.push(m);return m;}
function mergeCity(){for(const [mat,L] of MGEO){const B=new Map();for(const g of L){const p=g.attributes.position.array,n=p.length/3;let sx=0,sz=0;for(let i=0;i<p.length;i+=3){sx+=p[i];sz+=p[i+2];}
      const k=Math.floor(sx/n/CHUNK)*1000+Math.floor(sz/n/CHUNK);let a=B.get(k);if(!a)B.set(k,a=[]);a.push(g);}
    for(const a of B.values())mergeList(mat,a,false);}
  for(const [mat,L] of MGEO_FAR)mergeList(mat,L,true);MGEO.clear();MGEO_FAR.clear();}
let _ccT=0;onEv('frame',dt=>{if((_ccT-=dt)>0)return;_ccT=.2;const c=camera.position;for(const m of CITY_CHUNKS){const s=m.geometry.boundingSphere;m.visible=Math.hypot(s.center.x-c.x,s.center.z-c.z)-s.radius<CULL_D;}});
// round colliders (trees, poles, lamps...) on a grid too, so physics / NPCs / camera rays only look at nearby ones
const SOLG_CELL=16;let SOLG=null,SOLG_N=-1,SOLG_F=null;
function solidsNear(x,z){if(!SOLG||SOLG_N!==solids.length||SOLG_F!==solids[0]){SOLG=new Map();SOLG_N=solids.length;SOLG_F=solids[0];for(const s of solids){const e=s.r+1.2,c0=Math.floor((s.x-e)/SOLG_CELL),c1=Math.floor((s.x+e)/SOLG_CELL),r0=Math.floor((s.z-e)/SOLG_CELL),r1=Math.floor((s.z+e)/SOLG_CELL);
    for(let i=c0;i<=c1;i++)for(let j=r0;j<=r1;j++){const k=i*1000+j;let L=SOLG.get(k);if(!L)SOLG.set(k,L=[]);L.push(s);}}}
  return SOLG.get(Math.floor(x/SOLG_CELL)*1000+Math.floor(z/SOLG_CELL))||BG_EMPTY;}
// storefront (ground floor walls), interior floor, ceiling light panels
const SFT=ctStoreTex(),shopMat=new THREE.MeshStandardMaterial({map:SFT.map,emissiveMap:SFT.emissiveMap,emissive:0xffffff,emissiveIntensity:.6,normalMap:SFT.normal,roughnessMap:SFT.orm,metalnessMap:SFT.orm,roughness:1,metalness:1,envMapIntensity:1.3});
const FLT=ctFloorTex(),floorMat=new THREE.MeshStandardMaterial({map:FLT.map,normalMap:FLT.normal,roughnessMap:FLT.orm,roughness:1,metalness:.1});floorMat.userData.noShadow=true;
const ceilMat=new THREE.MeshStandardMaterial({color:0x3a3c42,roughness:.9});
const panelMat=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xfff2dd,emissiveIntensity:2.2});panelMat.userData.noShadow=true;
// precast concrete for trims, parapets and stair housings; lighter stone for copings and cornices
const TRT=ctConcTex('#5a5c63'),CPT=ctConcTex('#8e8c88');
const trimMat=new THREE.MeshStandardMaterial({map:TRT.map,normalMap:TRT.normal,roughnessMap:TRT.orm,roughness:1,metalness:.05});
const capMat=new THREE.MeshStandardMaterial({map:CPT.map,normalMap:CPT.normal,roughnessMap:CPT.orm,roughness:1,metalness:.05});
const finMat=new THREE.MeshStandardMaterial({color:0x2c3138,metalness:.85,roughness:.32,envMapIntensity:1.3});
const pipeMat=new THREE.MeshStandardMaterial({color:0x6a6c70,metalness:.55,roughness:.45});
const ACT=ctAcTex(),acMat=new THREE.MeshStandardMaterial({map:ACT.map,normalMap:ACT.normal,roughness:.55,metalness:.15});
const tankMats=[0xb8bec4,0x6a9ac0,0xd8d4c8].map(c=>new THREE.MeshStandardMaterial({color:c,metalness:.35,roughness:.4}));
const crownMat=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xdff2ff,emissiveIntensity:1.6});crownMat.userData.noShadow=true;
const furnMats=[0x5a3a24,0x2a3a5a,0x6a6a72,0x3a5a3a].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.7}));
const FH=5.2,DOOR_H=3.4,DOOR_W=3.6,WALL_T=.5;   // ground floor height, door size, wall thickness
const INTERIOR=[];  // spots for breakable crates inside buildings
// ---------- Japanese city: building kinds ----------
const JPF="'Noto Sans JP','Hiragino Kaku Gothic ProN','Hiragino Sans','Yu Gothic','Meiryo','MS Gothic',sans-serif";
// facMat and the facade materials (glassFac, aptFac, shopFacs, woodFac, woodGF, konbiniFac/GF, pachiFac, mallFac/GF) live in citytex.js
const nightGlow=c=>{const m=new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:2.4});m.userData.noShadow=true;return m;};
const norenMats=[0x1e2a5a,0x8a1a1a,0x2a2a2a,0xe8e0d0].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.9,side:THREE.DoubleSide}));
const lanternMat=nightGlow(0xff3a1f),machineMat=nightGlow(0x7ad8ff),machineMat2=nightGlow(0xffd23f),shelfMat=new THREE.MeshStandardMaterial({color:0xe8e8ec,roughness:.5}),stoolMat=new THREE.MeshStandardMaterial({color:0x8a1a1a,roughness:.6});
const railMat=new THREE.MeshStandardMaterial({color:0x9aa0a8,metalness:.7,roughness:.35}),toriiMat=new THREE.MeshStandardMaterial({color:0xd8401a,roughness:.55}),blackMat=new THREE.MeshStandardMaterial({color:0x1a1a1e,roughness:.6});
const VSIGN=[],ROOFSIGN=[],LANTERNS=[],VEND=[];
// what each kind looks like, how tall it is, its door signs and its rooms
const BKIND={
  office:{fac:()=>glassFac,gf:()=>shopMat,h:[45,82],sign:[17,20]},
  apartment:{fac:()=>aptFac,gf:()=>shopMat,h:[20,40],balcony:true,sign:[4,9]},
  dept:{fac:()=>bmats[Math.floor(srnd()*bmats.length)],gf:()=>mallGF,h:[24,36],vs:2,roof:true,sign:[16,16]},
  konbini:{fac:()=>pick(konbiniFac),gf:()=>konbiniGF,h:[6.6,8],sign:[3,3],furn:'konbini'},
  ramen:{fac:()=>woodFac,gf:()=>woodGF,h:[8,11],sign:[0,0],furn:'counter',noren:true,lantern:true},
  izakaya:{fac:()=>woodFac,gf:()=>woodGF,h:[8,12],sign:[6,6],furn:'counter',noren:true,lantern:true},
  sushi:{fac:()=>woodFac,gf:()=>woodGF,h:[8,11],sign:[1,1],furn:'counter',noren:true,lantern:true},
  pachinko:{fac:()=>pachiFac,gf:()=>shopMat,h:[10,16],sign:[11,11],furn:'machines',vs:1},
  karaoke:{fac:()=>pick(shopFacs),gf:()=>shopMat,h:[16,28],sign:[2,2],vs:3},
  arcade:{fac:()=>pick(shopFacs),gf:()=>shopMat,h:[12,20],sign:[7,7],furn:'machines',vs:2},
  pencil:{fac:()=>pick(shopFacs),gf:()=>shopMat,h:[20,34],sign:[4,15],vs:4},
  shop:{fac:()=>pick(shopFacs),gf:()=>shopMat,h:[10,20],sign:[4,15]},
  mall:{fac:()=>mallFac,gf:()=>mallGF,h:[18,24],sign:[12,12],furn:'mall',roof:true}};
const SMALL_KINDS=['konbini','ramen','izakaya','sushi','pachinko','karaoke','arcade','pencil','pencil','shop','shop','apartment'];
function building(x,z,w,d,h,collide,kind){
  const K=BKIND[kind||'shop']||BKIND.shop;const bm=collide&&kind?K.fac():bmats[Math.floor(srnd()*bmats.length)],gfm=collide&&kind?K.gf():shopMat;
  if(!collide){mBox(bm,w,h,d,x,h/2,z,8,12);mBox(roofMat,w+.6,.6,d+.6,x,h+.3,z,-6);skyDetail(x,z,w,d,h,bm);return;}
  // upper floors: solid, with a roof you can stand on
  const uh=h-FH;mBox(bm,w,uh,d,x,FH+uh/2,z,8,12);mBox(roofMat,w+.6,.6,d+.6,x,h+.3,z,-6);mBox(trimMat,w+.4,.5,d+.4,x,FH+.25,z,-4);mBox(ceilMat,w-.2,.1,d-.2,x,FH-.05,z);
  BLD.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,y0:FH,h:h+.6,top:true});
  // ground floor: four walls, each with a door you can walk through
  const doors=[];
  [[0,-1,w],[0,1,w],[-1,0,d],[1,0,d]].forEach(([nx,nz,len])=>{const off=sr(-1,1)*Math.max(0,len/2-DOOR_W/2-2.5);const cx=x+nx*(w/2-WALL_T/2),cz=z+nz*(d/2-WALL_T/2),along=nz!==0;
    const seg=(u0,u1,y0,y1)=>{if(u1-u0<.05)return;const uc=(u0+u1)/2,ul=u1-u0,bx=along?x+uc:cx,bz=along?cz:z+uc,sx=along?ul:WALL_T,sz=along?WALL_T:ul;
      if(y0>0)mBox(trimMat,sx,y1-y0,sz,bx,(y0+y1)/2,bz,-4);else mBox(gfm,sx,y1-y0,sz,bx,(y0+y1)/2,bz,4,FH);BLD.push({x0:bx-sx/2,x1:bx+sx/2,z0:bz-sz/2,z1:bz+sz/2,y0,h:y1});};
    seg(-len/2,off-DOOR_W/2,0,FH);seg(off+DOOR_W/2,len/2,0,FH);seg(off-DOOR_W/2,off+DOOR_W/2,DOOR_H,FH);
    doors.push({nx,nz,x:along?x+off:x+nx*w/2,z:along?z+nz*d/2:z+off,len});});
  // inside: tiled floor, ceiling lights, some furniture and crates
  mBox(floorMat,w-WALL_T*2,.04,d-WALL_T*2,x,.03,z,-2.4);
  const nl=Math.max(1,Math.round(w/8))*Math.max(1,Math.round(d/8));for(let i=0;i<Math.min(nl,6);i++)mBox(panelMat,1.8,.06,.7,x+sr(-w/3,w/3),FH-.14,z+sr(-d/3,d/3));
  furnish(x,z,w,d,K.furn);
  if(K.furn!=='mall')INTERIOR.push([x+sr(-w/4,w/4),z+sr(-d/4,d/4)]);
  const B={x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,h:h+.6,doors,kind:kind||'shop'};BLDG.push(B);const nSign=ROOFSIGN.length;dressBuilding(B,K,x,z,w,d,h);bldDetail(x,z,w,d,h,kind||'shop',ROOFSIGN.length>nSign);
  if(srnd()<.35){const ah=sr(4,10);const a=new THREE.CylinderGeometry(.08,.12,ah,6);a.translate(x,h+ah/2,z);mGeo(pipeMat,a);
    const l=new THREE.Mesh(new THREE.SphereGeometry(.35,8,6),new THREE.MeshBasicMaterial({color:0xff2a2a}));l.position.set(x,h+ah,z);world.add(l);blinkers.push([l,srnd()*6]);}
  if(srnd()<.6){const bw=sr(1.5,3),bh=sr(1,2),bd=sr(1.5,3);mBox(trimMat,bw,bh,bd,x+sr(-w/3,w/3),h+.6+bh/2,z+sr(-d/3,d/3),-4);}
}
// --- architectural detail on every building, merged into the per-material meshes so it adds no draw calls ---
// per-building numbers from a position hash, so the seeded city RNG (and the street layout) stays exactly as it was
function bHash(x,z,k){let h=Math.imul(Math.round(x*16)|0,0x27d4eb2d)^Math.imul(Math.round(z*16)|0,0x165667b1)^Math.imul((k|0)+1,0x9e3779b1);
  h=Math.imul(h^(h>>>15),0x85ebca6b);h=Math.imul(h^(h>>>13),0xc2b2ae35);return ((h^(h>>>16))>>>0)/4294967296;}
const WOODK={ramen:1,izakaya:1,sushi:1};
function bldDetail(x,z,w,d,h,kind,roofSign){const R=k=>bHash(x,z,k),top=h+.6,uh=h-FH;
  // a drainpipe down one corner
  {const cx=R(5)<.5?-1:1,cz=R(6)<.5?-1:1;mBox(pipeMat,.16,h,.16,x+cx*(w/2+.12),h/2,z+cz*(d/2-.9));for(let y=1.5;y<h;y+=3)mBox(pipeMat,.26,.1,.26,x+cx*(w/2+.12),y,z+cz*(d/2-.9));}
  if(WOODK[kind]){// tiled eaves instead of a parapet
    mBox(blackMat,w+1.6,.26,d+1.6,x,top+.13,z);mBox(blackMat,w+1.1,.3,d+1.1,x,top+.41,z);mBox(blackMat,w+.5,.22,d+.5,x,top+.67,z);mBox(blackMat,w+2,.16,d+2,x,FH+.6,z);return;}
  // cornice: two stepped ledges under the roof edge
  [[.9,.34,-.15],[.5,.24,-.5]].forEach(([o,t,y])=>{const dp=o/2+.4;[[0,-1],[0,1],[-1,0],[1,0]].forEach(([nx,nz])=>{const al=nz!==0;
    mBox(capMat,al?w+o:dp,t,al?dp:d+o-dp*2,x+nx*(w/2+o/2-dp/2),h+y,z+nz*(d/2+o/2-dp/2),-4);});});
  // parapet with a coping stone (low enough to step over)
  const pt=.3,ph=.7;[[0,-1],[0,1],[-1,0],[1,0]].forEach(([nx,nz])=>{const al=nz!==0,len=al?w+.6:d+.6-pt*2,px=x+nx*(w/2+.3-pt/2),pz=z+nz*(d/2+.3-pt/2);
    mBox(trimMat,al?len:pt,ph,al?pt:len,px,top+ph/2,pz,-4);mBox(capMat,al?len+.08:pt+.14,.1,al?pt+.14:len+.08,px,top+ph+.05,pz,-4);});
  if(kind==='office'){// dark aluminium fins on every other mullion line, and a lit crown band
    const tw=w/Math.max(1,Math.round(w/8)),td=d/Math.max(1,Math.round(d/8));
    for(let u=-w/2;u<=w/2+.01;u+=tw/2)[-1,1].forEach(sg=>mBox(finMat,.22,uh,.5,x+u,FH+uh/2,z+sg*(d/2+.25)));
    for(let u=-d/2;u<=d/2+.01;u+=td/2)[-1,1].forEach(sg=>mBox(finMat,.5,uh,.22,x+sg*(w/2+.25),FH+uh/2,z+u));
    mBox(crownMat,w+.25,.16,d+.25,x,h-1.1,z);}
  else if(uh>5)[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sz])=>mBox(trimMat,.8,uh,.8,x+sx*(w/2-.25),FH+uh/2,z+sz*(d/2-.25),-4));
  if(kind==='apartment'){// condensers hung outside the flats
    [[0,1],[0,-1],[1,0],[-1,0]].forEach(([nx,nz],fi)=>{if(R(20+fi)<.25)return;const al=nz!==0,len=al?w:d;
      for(let y=FH+1.3,f=0;y<h-2;y+=3.2,f++)for(let k=0;k<2;k++){if(R(100+fi*40+f*3+k)<.4)continue;const u=(k?.27:-.27)*len+(R(300+fi*40+f*3+k)-.5)*len*.16;
        mBox(acMat,al?.9:.36,.62,al?.36:.9,x+(al?u:nx*(w/2+.18)),y,z+(al?nz*(d/2+.18):u));mBox(pipeMat,al?.5:.08,.08,al?.08:.5,x+(al?u-.5:nx*(w/2+.05)),y+.2,z+(al?nz*(d/2+.05):u-.5));}});}
  if(h<12||w<8||d<8)return;
  // rooftop plant: a stair housing you can stand on, a row of condensers, a water tank on a steel stand, pipe runs
  const sgx=R(1)<.5?-1:1,sgz=R(2)<.5?-1:1,sw=3.4,sd=4,shh=2.8,sx=x+sgx*(w/2-3),sz=z+sgz*(d/2-3.2);
  if(!roofSign){mBox(trimMat,sw,shh,sd,sx,top+shh/2,sz,-4);mBox(capMat,sw+.4,.22,sd+.4,sx,top+shh+.11,sz,-4);mBox(blackMat,.08,2.1,1.1,sx-sgx*(sw/2+.03),top+1.05,sz);
    mBox(crownMat,.08,.12,.4,sx-sgx*(sw/2+.06),top+2.35,sz);BLD.push({x0:sx-sw/2,x1:sx+sw/2,z0:sz-sd/2,z1:sz+sd/2,y0:top,h:top+shh+.22,top:true});}
  const n=2+Math.floor(R(3)*4),az=z-sgz*(d/2-1.7);for(let i=0;i<n;i++){const ax=x+(i-(n-1)/2)*1.5;if(Math.abs(ax-x)>w/2-1.2)continue;mBox(acMat,1.2,1,.85,ax,top+.64,az);mBox(railMat,1.4,.12,1.05,ax,top+.07,az);}
  if(R(4)<.6&&w>9&&d>9&&!roofSign){const tx=x-sgx*(w/2-2.4),tz=sz,tm=tankMats[Math.floor(R(9)*3)];
    [[-.75,-.75],[.75,-.75],[-.75,.75],[.75,.75]].forEach(([a,b])=>mBox(railMat,.12,1.3,.12,tx+a,top+.65,tz+b));mBox(railMat,2.2,.1,2.2,tx,top+1.35,tz);
    const cy=new THREE.CylinderGeometry(1.02,1.02,2,18);cy.translate(tx,top+2.4,tz);mGeo(tm,cy);const lid=new THREE.ConeGeometry(1.06,.4,18);lid.translate(tx,top+3.6,tz);mGeo(tm,lid);
    [-.5,.5].forEach(o=>mBox(finMat,2.08,.06,.06,tx,top+2.4+o,tz+1.02));}
  {const px=x+(R(8)-.5)*w*.4,len=d*.6;mBox(pipeMat,.2,.2,len,px,top+.32,z);[-.4,0,.4].forEach(o=>mBox(railMat,.4,.22,.12,px,top+.11,z+o*len));}}
// background towers: a cornice, setback tiers and spires on the tall ones, plant boxes on the roof
function skyDetail(x,z,w,d,h,bm){const R=k=>bHash(x,z,k);let top=h+.6;mBox(capMat,w+.8,.45,d+.8,x,h-.25,z,-4);
  if(h>55&&R(1)<.75){const k=.6+R(2)*.22,h2=Math.max(8,h*(.15+R(3)*.2)),w2=w*k,d2=d*k;mBox(bm,w2,h2,d2,x,top+h2/2,z,8,12);top+=h2;
    mBox(roofMat,w2+.5,.5,d2+.5,x,top+.25,z,-6);mBox(capMat,w2+.7,.4,d2+.7,x,top-.2,z,-4);top+=.5;
    if(R(4)<.45){const sh=h*(.1+R(5)*.12);mBox(finMat,.45,sh,.45,x,top+sh/2,z);mBox(crownMat,.55,.55,.55,x,top+sh,z);}}
  const n=1+Math.floor(R(6)*3);for(let i=0;i<n;i++){const bw=2+R(10+i)*3,bd=2+R(20+i)*3,bh=1.2+R(30+i)*2.2;mBox(trimMat,bw,bh,bd,x+(R(40+i)-.5)*w*.5,top+bh/2,z+(R(50+i)-.5)*d*.5,-4);}}
// a small shrine: torii gates on the paths, a wooden hall with a climbable roof, stone lanterns
function shrine(cx,cz){const wood=woodFac;
  const torii=(x,z,rot)=>{const c=Math.cos(rot),sn=Math.sin(rot);[-1.8,1.8].forEach(o=>{const px=x+o*c,pz=z-o*sn;mBox(toriiMat,.42,5.2,.42,px,2.6,pz);solids.push({x:px,z:pz,r:.35});mBox(blackMat,.52,.5,.52,px,.25,pz);});
    const lw=rot?.5:5.4,ld=rot?5.4:.5;mBox(toriiMat,rot?.45:5.4,.38,rot?5.4:.45,x,4.3,z);mBox(blackMat,rot?.6:6.4,.3,rot?6.4:.6,x,5.25,z);mBox(toriiMat,rot?.7:6.2,.25,rot?6.2:.7,x,5.0,z);};
  torii(cx,cz+15,0);torii(cx,cz-15,0);torii(cx+15,cz,Math.PI/2);
  const hw=8,hd=6,hh=3.6;mBox(wood,hw,hh,hd,cx,hh/2+.6,cz,8,4);mBox(plazaMat,hw+1.4,.6,hd+1.4,cx,.3,cz);
  BLD.push({x0:cx-hw/2-.7,x1:cx+hw/2+.7,z0:cz-hd/2-.7,z1:cz+hd/2+.7,h:.6,top:true});BLD.push({x0:cx-hw/2,x1:cx+hw/2,z0:cz-hd/2,z1:cz+hd/2,h:hh+1.6,top:true});
  mBox(blackMat,hw+2.2,.4,hd+2.4,cx,hh+.8,cz);mBox(blackMat,hw+1,.6,hd*.6,cx,hh+1.3,cz);mBox(toriiMat,hw*.5,.5,.1,cx,hh-.2,cz+hd/2+.06);
  [[-4,11],[4,11],[-4,-11],[4,-11]].forEach(([ox,oz])=>{const x=cx+ox,z=cz+oz;mBox(plazaMat,.7,1.6,.7,x,.8,z);mBox(plazaMat,1.1,.3,1.1,x,1.75,z);LANTERNS.push([x,1.45,z]);solids.push({x,z,r:.5});});}
const PLAZAS=[[-24,24],[24,-24],[-72,-72],[72,72],[-120,120],[120,-120],[-216,-120],[216,120],[-312,24],[312,-24],[-120,-312],[120,312],[-264,264],[264,-264],[24,216],[-24,-216],[168,-312],[-168,312]],
  MALLS=[[72,-24],[-72,72],[216,-216],[-216,216],[-312,-168],[312,168]],SHRINES=[[-120,120],[120,-120],[-264,264],[264,-264]];
const STN=ctStoneTex(),plazaMat=new THREE.MeshStandardMaterial({map:STN.map,normalMap:STN.normal,roughness:.8});
const leafMats=[0x2f5a34,0x3a6a3a,0x24482a].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.75}));
const leafGeo=(()=>{const g=new THREE.IcosahedronGeometry(1,2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const v=new V3(p.getX(i),p.getY(i),p.getZ(i));v.multiplyScalar(1+(Math.sin(v.x*7)*Math.cos(v.y*6)*Math.sin(v.z*8))*.12);p.setXYZ(i,v.x,v.y,v.z);}g.computeVertexNormals();return g;})();
const trunkMat=new THREE.MeshStandardMaterial({color:0x4a3626,roughness:.9});
const holoMats=[],PZ_HOLOS=[],PZ_HOLO=[addMat(0x7fe3ff,.7,.55),addMat(0x7fe3ff,.55,.45)];PZ_HOLO[0].wireframe=true;
onEv('frame',dt=>{const t=game.time;PZ_HOLO[0].opacity=.5+Math.sin(t*3.1)*.06;for(const h of PZ_HOLOS){h.rotation.y+=dt*.45;h.children[1].rotation.z+=dt*.8;h.children[0].rotation.x=Math.sin(t*.5)*.3;}});
BLOCKS.forEach(cx=>BLOCKS.forEach(cz=>{
  if(PLAZAS.some(p=>p[0]===cx&&p[1]===cz)){
    [[-8,-8],[8,-8],[-8,8],[8,8]].forEach(([ox,oz])=>{const x=cx+ox,z=cz+oz;
      mBox(plazaMat,3.4,.8,3.4,x,.4,z);const tr=new THREE.CylinderGeometry(.18,.25,2.4,6);tr.translate(x,1.9,z);mGeo(trunkMat,tr);
      [[0,3.9,0,1.5],[.7,3.5,.3,1.05],[-.6,3.6,-.4,1.1],[.1,4.6,-.2,1.0],[-.2,3.3,.7,.95]].forEach(([dx,dy,dz,r],k)=>{const lf=leafGeo.clone();lf.scale(r,r,r);lf.rotateX(k);lf.rotateY(k*2);lf.translate(x+dx,dy,z+dz);mGeo(leafMats[k%3],lf);});
      solids.push({x,z,r:2,tree:true});});
    if(SHRINES.some(p=>p[0]===cx&&p[1]===cz)){shrine(cx,cz);return;}
    if(cx===-24&&cz===24)return;   // the station plaza: open paving in front of the SURGE LINE stairs (station.js adds its sign pylon)
    const ped=new THREE.Mesh(new THREE.CylinderGeometry(2.6,2.9,1.1,6),plazaMat);ped.position.set(cx,.55,cz);ped.castShadow=ped.receiveShadow=true;world.add(ped);
    // a slowly turning wireframe globe with a ring, instead of the old solid glowing cone (it read as a white pyramid at night)
    const holo=new THREE.Group();holo.position.set(cx,3.2,cz);world.add(holo);
    holo.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.15,1),PZ_HOLO[0]));const ring=new THREE.Mesh(new THREE.TorusGeometry(1.55,.035,6,48),PZ_HOLO[1]);ring.rotation.x=Math.PI/2.4;holo.add(ring);
    const base=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.2,.06,24),PZ_HOLO[1]);base.position.y=-2.03;holo.add(base);PZ_HOLOS.push(holo);
    solids.push({x:cx,z:cz,r:3});
    return;}
  const kh=k=>{const r=BKIND[k].h;return sr(r[0],r[1]);};
  if(CLUBS.some(m=>m[0]===cx&&m[1]===cz)){clubBuilding(cx,cz);return;}
  if(MALLS.some(m=>m[0]===cx&&m[1]===cz)){mallBuilding(cx,cz);return;}
  if(srnd()<.36){const BK4=['office','office','apartment','dept'],k=BK4[Math.floor(srnd()*4)];const w=sr(18,26),d=sr(18,26);building(cx+sr(-2,2),cz+sr(-2,2),w,d,kh(k),true,k);}
  else{[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([qx,qz])=>{if(srnd()<.22)return;const k=SMALL_KINDS[Math.floor(srnd()*SMALL_KINDS.length)];const s=k==='pencil'?sr(8,9.5):sr(9,12),s2=sr(9,12);building(cx+qx*7.6,cz+qz*7.6,s,s2,kh(k),true,k);});}
}));
// distant skyline (no collision)
MG_FAR=true;{const G=Math.ceil((BOUND+150)/26);for(let gx=-G;gx<=G;gx++)for(let gz=-G;gz<=G;gz++){const x=gx*26,z=gz*26,m=Math.max(Math.abs(x),Math.abs(z));if(m<BOUND+28||m>BOUND+150)continue;if(Math.abs(x)<10||Math.abs(z)<10)continue;
  if(srnd()<.25)continue;building(x+sr(-3,3),z+sr(-3,3),sr(14,20),sr(14,20),sr(30,120)*(m>BOUND+90?1.25:1),false);}}MG_FAR=false;

mergeCity();
// gantries + boundary
function gantry(x,z,rot){
  const g=new THREE.Group();const steel=new THREE.MeshStandardMaterial({color:0x3a3d45,metalness:.7,roughness:.4});
  [-8.5,8.5].forEach(px=>{const p=new THREE.Mesh(new THREE.BoxGeometry(.8,14,.8),steel);p.position.set(px,7,0);p.castShadow=true;g.add(p);});
  const beam=new THREE.Mesh(new THREE.BoxGeometry(18,1.2,1),steel);beam.position.y=13.6;g.add(beam);
  const t=textTex([['HERO TRIALS',110,70,'#7fe3ff'],['SECTOR 7 · BATTLE ZONE',50,150,'#ffcf6b']],1024,200,'#7fe3ff','rgba(5,15,30,.55)');
  const sm=new THREE.MeshBasicMaterial({map:t,transparent:true,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false});sm.color.setScalar(1.6);holoMats.push(sm);
  const s=new THREE.Mesh(new THREE.PlaneGeometry(16,3.2),sm);s.position.y=10.8;g.add(s);
  g.position.set(x,0,z);g.rotation.y=rot;world.add(g);
  const c=Math.cos(rot),sn=Math.sin(rot);[-8.5,8.5].forEach(px=>solids.push({x:x+px*c,z:z-px*sn,r:.6}));
}
{const G=BOUND-6;gantry(0,G,Math.PI);gantry(0,-G,0);gantry(G,0,-Math.PI/2);gantry(-G,0,Math.PI/2);}
const [hc,hg]=cv(256,64);
for(let x=0;x<256;x+=16){hg.fillStyle='rgba(120,220,255,.35)';hg.fillRect(x,0,2,64);}for(let y=0;y<64;y+=16){hg.fillStyle='rgba(120,220,255,.35)';hg.fillRect(0,y,256,2);}
{const gr=hg.createLinearGradient(0,64,0,0);gr.addColorStop(0,'rgba(120,220,255,.5)');gr.addColorStop(1,'rgba(120,220,255,0)');hg.fillStyle=gr;hg.fillRect(0,0,256,64);}
const holoT=tex(hc);holoT.wrapS=THREE.RepeatWrapping;holoT.repeat.set(48,1);
const walls=[];
[[0,BOUND+1,0],[0,-BOUND-1,0],[BOUND+1,0,Math.PI/2],[-BOUND-1,0,Math.PI/2]].forEach(([x,z,r])=>{
  const m=new THREE.Mesh(new THREE.PlaneGeometry((BOUND+1)*2,6),new THREE.MeshBasicMaterial({map:holoT,transparent:true,opacity:.3,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
  m.position.set(x,3,z);m.rotation.y=r;world.add(m);walls.push(m);});

// lamps
const lampMat=new THREE.MeshStandardMaterial({color:0x2c2e34,metalness:.6,roughness:.45});
const bulbMat=new THREE.MeshStandardMaterial({color:0xfff2d0,emissive:0xffd9a0,emissiveIntensity:5});
const lampCone=new THREE.ConeGeometry(2.2,6.6,32,1,true),lampConeMat=new THREE.MeshBasicMaterial({color:0xffd9a0,transparent:true,opacity:.045,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:true});
const lampPool=new THREE.CircleGeometry(2.6,32),lampPoolMat=new THREE.MeshBasicMaterial({color:0xffc890,transparent:true,opacity:.12,blending:THREE.AdditiveBlending,depthWrite:false});
const lampPole=new THREE.CylinderGeometry(.09,.14,7,16),lampArm=new THREE.BoxGeometry(.12,.12,1.8),lampHead=new THREE.BoxGeometry(.5,.18,.8),lampBulb=new THREE.BoxGeometry(.4,.05,.6);
const LAMPS=[];INNER.forEach(a=>BLOCKS.forEach(t=>{LAMPS.push([a+8.3,t,-Math.PI/2],[t,a+8.3,Math.PI]);}));LAMPS.forEach(([x,z])=>solids.push({x,z,r:.35}));

/* ---- breakable props ---- */
const props=[];
const CRT=ctCrateTex(),crateMat=new THREE.MeshStandardMaterial({map:CRT.map,normalMap:CRT.normal,roughnessMap:CRT.orm,metalnessMap:CRT.orm,roughness:1,metalness:1});
const BRT=ctBarrierTex(),barMat=new THREE.MeshStandardMaterial({map:BRT.map,normalMap:BRT.normal,roughness:.7});
const coneMat=new THREE.MeshStandardMaterial({color:0xff5a10,roughness:.6});
const carCols=[0xc23b2e,0x2e6bc2,0xe8e8e8,0x1e1e22,0xd9a520,0x2e8a5a];
const carGeo={body:new THREE.BoxGeometry(4,.75,1.8),cab:new THREE.BoxGeometry(2.1,.65,1.6),wheel:new THREE.CylinderGeometry(.36,.36,.26,14),light:new THREE.BoxGeometry(.05,.15,.35)};
const glassMat=new THREE.MeshStandardMaterial({color:0x111a22,metalness:.9,roughness:.1}),wheelMat=new THREE.MeshStandardMaterial({color:0x111111,roughness:.8});
const hlMat=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xfff0c0,emissiveIntensity:4}),tlMat=new THREE.MeshStandardMaterial({color:0xff2020,emissive:0xff1010,emissiveIntensity:3});
const paintMats=carCols.map(c=>new THREE.MeshPhysicalMaterial({color:c,metalness:.55,roughness:.35,clearcoat:1,clearcoatRoughness:.08}));
function makeCar(){const g=new THREE.Group();
  const body=new THREE.Mesh(carGeo.body,paintMats[Math.floor(srnd()*paintMats.length)]);body.position.y=.65;g.add(body);
  const cab=new THREE.Mesh(carGeo.cab,glassMat);cab.position.set(-.2,1.33,0);g.add(cab);
  [[1.3,.9],[1.3,-.9],[-1.3,.9],[-1.3,-.9]].forEach(([x,z])=>{const w=new THREE.Mesh(carGeo.wheel,wheelMat);w.rotation.x=Math.PI/2;w.position.set(x,.36,z);g.add(w);});
  [.6,-.6].forEach(z=>{const a=new THREE.Mesh(carGeo.light,hlMat);a.position.set(2.01,.75,z);g.add(a);const b=new THREE.Mesh(carGeo.light,tlMat);b.position.set(-2.01,.75,z);g.add(b);});return g;}
const crateGeo=new THREE.BoxGeometry(1.3,1.3,1.3),barGeo=new THREE.BoxGeometry(2.6,.95,.6),coneGeo=new THREE.ConeGeometry(.28,.75,12);
function addProp(kind,x,z,rot){
  if(insideBld(x,z,kind==='car'?2:1.2))return;let g=new THREE.Group(),r;
  if(kind==='crate'){const m=new THREE.Mesh(crateGeo,crateMat);m.position.y=.65;g.add(m);r=.85;}
  else if(kind==='barrier'){const m=new THREE.Mesh(barGeo,barMat);m.position.y=.48;g.add(m);r=1.1;}
  else if(kind==='cone'){const m=new THREE.Mesh(coneGeo,coneMat);m.position.y=.38;g.add(m);r=.3;}
  else{g=makeCar();r=1.8;}
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  g.position.set(x,0,z);g.rotation.y=rot||0;world.add(g);props.push({g,kind,x,z,r,broken:false,i:props.length});
}
INNER.forEach(a=>BLOCKS.forEach(t=>{
  if(srnd()<.55)addProp('car',t+sr(-8,8),a+(srnd()<.5?-3.6:3.6),srnd()<.5?0:Math.PI);
  if(srnd()<.55)addProp('car',a+(srnd()<.5?-3.6:3.6),t+sr(-8,8),srnd()<.5?Math.PI/2:-Math.PI/2);
}));
for(let i=0;i<Math.round(70*BLOCKS.length*BLOCKS.length/64);i++){const cx=BLOCKS[Math.floor(srnd()*BLOCKS.length)],cz=BLOCKS[Math.floor(srnd()*BLOCKS.length)];const x=cx+sr(-16,16),z=cz+sr(-16,16);
  const k=srnd();if(k<.5){addProp('crate',x,z,sr(0,3));if(srnd()<.6)addProp('crate',x+1.5,z+sr(-.4,.4),sr(0,3));}else if(k<.8)addProp('barrier',x,z,sr(0,3));else{addProp('cone',x,z);addProp('cone',x+.9,z+.7);}}
INTERIOR.forEach(([x,z])=>{if(srnd()<.7){addProp('crate',x,z,sr(0,3));if(srnd()<.5)addProp('crate',x+1.5,z+sr(-.4,.4),sr(0,3));}});
INNER.forEach(a=>INNER.forEach(b=>{if(srnd()<.5){addProp('barrier',a+sr(-4,4),b+9.5,0);}if(srnd()<.5){addProp('cone',a+9.5,b+sr(-4,4));addProp('cone',a+9.5,b+sr(-4,4));}}));
function resetProps(){props.forEach(p=>{p.broken=false;p.g.visible=true;});}
// props far from the camera aren't drawn (the city has hundreds of them now)
let _pcT=0;onEv('frame',dt=>{if((_pcT-=dt)>0)return;_pcT=.25;const c=camera.position;for(const p of props){const v=!p.broken&&Math.abs(p.x-c.x)<170&&Math.abs(p.z-c.z)<170;if(p.g.visible!==v)p.g.visible=v;}});

/* ---- zone wall ---- */
const zoneMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
  uniforms:{t:{value:0}},
  vertexShader:'varying vec2 vUv;varying vec3 vW;void main(){vUv=uv;vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
  fragmentShader:`uniform float t;varying vec2 vUv;varying vec3 vW;
  void main(){float h=vUv.y;float band=smoothstep(.0,.08,h)*(1.-smoothstep(.2,1.,h));
  float stripes=.5+.5*sin(vUv.x*900.+t*3.+h*40.);float grid=step(.92,fract(vUv.x*240.))+step(.9,fract(h*30.-t*.6));
  float fade=clamp(1.-length(vW.xz-cameraPosition.xz)/260.,.25,1.);vec3 c=mix(vec3(.55,.2,1.),vec3(.3,.8,1.),stripes*.5)*(.22+grid*.45)*band*1.1*fade;
  c+=vec3(.8,.4,1.)*smoothstep(.03,0.,h)*2.;gl_FragColor=vec4(c,1.);}`});
const zoneMesh=new THREE.Mesh(new THREE.CylinderGeometry(1,1,70,128,1,true),zoneMat);zoneMesh.position.y=35;scene.add(zoneMesh);
const zoneNext=new THREE.Mesh(new THREE.RingGeometry(.995,1,128),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.55,depthWrite:false,side:THREE.DoubleSide}));
zoneNext.rotation.x=-Math.PI/2;zoneNext.position.y=.15;scene.add(zoneNext);

/* ---- orbs ---- */
const orbGeo=new THREE.IcosahedronGeometry(.45,1),orbRing=new THREE.TorusGeometry(.75,.05,6,32);
const orbMats={hp:new THREE.MeshStandardMaterial({color:0x3dff8a,emissive:0x3dff8a,emissiveIntensity:2.2,roughness:.3}),surge:new THREE.MeshStandardMaterial({color:0xffd23f,emissive:0xffb020,emissiveIntensity:2.4,roughness:.3})};
function makeOrbMesh(type){const g=new THREE.Group();const s=new THREE.Mesh(orbGeo,orbMats[type]);g.add(s);const r=new THREE.Mesh(orbRing,orbMats[type]);r.rotation.x=Math.PI/2;g.add(r);scene.add(g);return g;}

/* ---- minimap static layer ---- */
const MM=380,MMB=1800,MS=MMB/(MAPH*2);const mmBase=document.createElement('canvas');mmBase.width=mmBase.height=MMB;
{const g=mmBase.getContext('2d');g.fillStyle='#2b2d33';g.fillRect(0,0,MMB,MMB);g.fillStyle='#1c1d22';
  ROADS.forEach(a=>{g.fillRect(0,(a+MAPH-RW/2)*MS,MMB,RW*MS);g.fillRect((a+MAPH-RW/2)*MS,0,RW*MS,MMB);});
  g.fillStyle='#55596a';BLDG.forEach(b=>g.fillRect((b.x0+MAPH)*MS,(b.z0+MAPH)*MS,(b.x1-b.x0)*MS,(b.z1-b.z0)*MS));g.fillStyle='#8a8ea0';BLDG.forEach(b=>b.doors.forEach(o=>g.fillRect((o.x+MAPH)*MS-2,(o.z+MAPH)*MS-2,4,4)));
  g.fillStyle='#2f5a34';PLAZAS.forEach(([x,z])=>{g.beginPath();g.arc((x+MAPH)*MS,(z+MAPH)*MS,4*MS,0,7);g.fill();});
  g.strokeStyle='rgba(127,227,255,.6)';g.lineWidth=2;g.strokeRect((MAPH-BOUND)*MS,(MAPH-BOUND)*MS,BOUND*2*MS,BOUND*2*MS);}

/* ---- city dressing (instanced so hundreds of pieces cost only a few draw calls) ---- */
const _m4=new THREE.Matrix4(),_qq=new THREE.Quaternion(),_ss=new V3(),_pp=new V3(),_eu=new THREE.Euler();const _cc=new THREE.Color();
function inst(geo,mat,list,shadow,colors){if(!list.length)return null;const im=new THREE.InstancedMesh(geo,mat,list.length);
  list.forEach((t,i)=>{_pp.set(t[0],t[1],t[2]);_eu.set(0,t[6]||0,0);_qq.setFromEuler(_eu);_ss.set(t[3],t[4],t[5]);_m4.compose(_pp,_qq,_ss);im.setMatrixAt(i,_m4);if(colors)im.setColorAt(i,_cc.setHex(colors[i]));});
  im.castShadow=!!shadow;im.receiveShadow=true;im.frustumCulled=false;world.add(im);return im;}
function atlasMat(map,cols,rows,bright){const m=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:true,side:THREE.DoubleSide});m.color.setScalar(bright||1);
  m.onBeforeCompile=sh=>{sh.vertexShader='attribute vec2 aOff;\n'+sh.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n#ifdef USE_UV\n\tvUv=vUv*vec2('+(1/cols).toFixed(5)+','+(1/rows).toFixed(5)+')+aOff;\n#endif');};
  m.customProgramCacheKey=()=>'atlas'+cols+'x'+rows;return m;}
function atlasInst(map,cols,rows,bright,list,pick){if(!list.length)return;const g=new THREE.PlaneGeometry(1,1);const off=new Float32Array(list.length*2);
  list.forEach((t,i)=>{const v=pick[i];off[i*2]=(v%cols)/cols;off[i*2+1]=1-(Math.floor(v/cols)+1)/rows;});g.setAttribute('aOff',new THREE.InstancedBufferAttribute(off,2));
  const im=new THREE.InstancedMesh(g,atlasMat(map,cols,rows,bright),list.length);
  list.forEach((t,i)=>{_pp.set(t[0],t[1],t[2]);_eu.set(0,t[6]||0,0);_qq.setFromEuler(_eu);_ss.set(t[3],t[4],1);_m4.compose(_pp,_qq,_ss);im.setMatrixAt(i,_m4);});im.frustumCulled=false;world.add(im);}
// neon sign atlas (original shop names)
const SIGNS=['ラーメン RAMEN','寿司 SUSHI','カラオケ KARAOKE','24H MART','薬局 DRUG','本屋 BOOKS','居酒屋 IZAKAYA','GAME CENTER','珈琲 CAFE','うどん UDON','焼肉 BBQ','パチンコ PACHINKO','SKY MALL','電器 TECH','花屋 FLOWERS','銭湯 BATH','百貨店 DEPT. STORE','HERO CORP','NEO BANK','MUSUTAFU NEWS','PLUS ULTRA GYM','ホテル HOTEL','歯科 DENTAL','美容室 SALON'];
const SIGNC=['#ff5aa8','#5af0ff','#7dff8a','#ffd25a','#ff7a3a','#ff4a5a','#c58bff','#9ae0ff'];
const [sc4,sg4]=cv(1024,384);sg4.fillStyle='#0a0a12';sg4.fillRect(0,0,1024,384);
SIGNS.forEach((n,i)=>{const x=(i%4)*256,y=Math.floor(i/4)*64;const col=SIGNC[i%SIGNC.length];sg4.fillStyle='#120e18';sg4.fillRect(x+4,y+4,248,56);
  sg4.strokeStyle=col;sg4.lineWidth=3;sg4.shadowColor=col;sg4.shadowBlur=12;sg4.strokeRect(x+8,y+8,240,48);sg4.font="bold 28px 'Bebas Neue', "+JPF;sg4.textAlign='center';sg4.textBaseline='middle';sg4.fillStyle=col;sg4.fillText(n,x+128,y+33,226);sg4.shadowBlur=0;});
const signTex=tex(sc4);
// vertical signs (kanban) and rooftop billboards
const VS_TXT=['ラーメン','カラオケ','居酒屋','パチンコ','ゲーム','ホテル','焼肉','珈琲','薬局','本屋','寿司','うどん','歯科','美容室','占い','麻雀'];
const [vc4,vg4]=cv(1024,1024);vg4.fillStyle='#0a0a12';vg4.fillRect(0,0,1024,1024);
VS_TXT.forEach((t,i)=>{const x=(i%8)*128,y=Math.floor(i/8)*512,col=SIGNC[(i*3)%SIGNC.length],bg=['#c4102a','#1a2a6a','#f4f0e6','#101018'][i%4];
  vg4.fillStyle=bg;vg4.fillRect(x+6,y+6,116,500);vg4.strokeStyle=col;vg4.lineWidth=5;vg4.shadowColor=col;vg4.shadowBlur=14;vg4.strokeRect(x+12,y+12,104,488);
  vg4.font="bold 76px "+JPF;vg4.textAlign='center';vg4.textBaseline='middle';vg4.fillStyle=bg==='#f4f0e6'?'#c4102a':'#ffffff';const ch=[...t],step=Math.min(110,470/ch.length);
  ch.forEach((c,k)=>vg4.fillText(c,x+64,y+30+step*(k+.5)));vg4.shadowBlur=0;});
const vsignTex=tex(vc4);
const RB_TXT=[['SURGE CITY','#ffd23f'],['ヒーロー NEWS','#5af0ff'],['NEO TOKYO 7','#ff5aa8'],['HERO TRIALS','#7dff8a']];
const [rc4,rg4]=cv(1024,256);rg4.fillStyle='#0a0a12';rg4.fillRect(0,0,1024,256);
RB_TXT.forEach(([t,col],i)=>{const x=(i%2)*512,y=Math.floor(i/2)*128;rg4.fillStyle='#14101e';rg4.fillRect(x+4,y+4,504,120);rg4.strokeStyle=col;rg4.lineWidth=6;rg4.shadowColor=col;rg4.shadowBlur=18;rg4.strokeRect(x+12,y+12,488,104);
  rg4.font="bold 64px 'Bebas Neue', "+JPF;rg4.textAlign='center';rg4.textBaseline='middle';rg4.fillStyle=col;rg4.fillText(t,x+256,y+66,460);rg4.shadowBlur=0;});
const roofTex=tex(rc4);
// lit shop-window atlas
const [wc4,wg4]=cv(512,512);
for(let i=0;i<4;i++){const x=(i%2)*256,y=Math.floor(i/2)*256;const gr=wg4.createLinearGradient(x,y,x,y+256);gr.addColorStop(0,['#ffd9a0','#bfe6ff','#ffc0d8','#d8ffd0'][i]);gr.addColorStop(1,'#3a2a1a');wg4.fillStyle=gr;wg4.fillRect(x,y,256,256);
  wg4.fillStyle='rgba(30,20,10,.55)';for(let k=0;k<3;k++)wg4.fillRect(x+10,y+70+k*60,236,8);for(let k=0;k<14;k++){wg4.fillStyle=`rgba(${rand(40,120)|0},${rand(30,90)|0},${rand(20,80)|0},.8)`;wg4.fillRect(x+rand(14,230),y+40+Math.floor(rand(0,3))*60,rand(8,22),rand(16,28));}
  wg4.fillStyle='#1a1c22';wg4.fillRect(x,y,256,10);wg4.fillRect(x,y+246,256,10);wg4.fillRect(x,y,10,256);wg4.fillRect(x+246,y,10,256);wg4.fillRect(x+124,y,8,256);
  wg4.fillStyle='rgba(255,255,255,.12)';wg4.beginPath();wg4.moveTo(x+30,y+10);wg4.lineTo(x+90,y+10);wg4.lineTo(x+40,y+246);wg4.lineTo(x+10,y+246);wg4.fill();}
const shopTex=tex(wc4);
{
  const ledges=[],plinths=[],signs=[],signPick=[],wins=[],winPick=[],awn=[],awnCol=[];
  const AWN=[0xb83a3a,0x2a6ab8,0x2a8a5a,0xd8a030,0x6a3aa8,0x303038];
  BLDG.forEach(b=>{const w=b.x1-b.x0,d=b.z1-b.z0,cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2;
    for(let y=12;y<b.h-5;y+=12)ledges.push([cx,y,cz,w+.42,.3,d+.42]);
    // a shop sign and an awning over each door
    b.doors.forEach(o=>{if(o.len<8||srnd()>(b.kind==='mall'||b.kind==='konbini'?1:.75))return;const rot=o.nx?(o.nx>0?Math.PI/2:-Math.PI/2):(o.nz>0?0:Math.PI);const px=o.x+o.nx*.3,pz=o.z+o.nz*.3,ww=Math.min(o.len-2,DOOR_W+2.4);
      signs.push([px+o.nx*.1,4.35,pz+o.nz*.1,ww*.8,.8,1,rot]);const SR=(BKIND[b.kind]||BKIND.shop).sign;signPick.push(SR[0]+Math.floor(srnd()*(SR[1]-SR[0]+1)));
      awn.push([px+o.nx*.6,3.55,pz+o.nz*.6,o.nz!==0?DOOR_W+1:1.15,.12,o.nz!==0?1.15:DOOR_W+1,0]);awnCol.push(AWN[Math.floor(srnd()*AWN.length)]);});});
  const conc=new THREE.MeshStandardMaterial({color:0x5c5e66,roughness:.8,metalness:.1});
  inst(new THREE.BoxGeometry(1,1,1),conc,ledges,true);inst(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:0x3a3c44,roughness:.7}),plinths,false);
  atlasInst(shopTex,2,2,1.15,wins,winPick);atlasInst(signTex,4,6,1.7,signs,signPick);
  // vertical signs stick out from the wall so you can read them down the street
  atlasInst(vsignTex,8,2,1.6,VSIGN.map(v=>[v[0],v[1],v[2],v[3],v[4],1,v[6]+Math.PI/2]),VSIGN.map(()=>Math.floor(srnd()*16)));
  atlasInst(roofTex,2,2,1.8,ROOFSIGN,ROOFSIGN.map(()=>Math.floor(srnd()*4)));
  {const legs=[];ROOFSIGN.forEach(r=>{const c=Math.cos(r[6]),sn=Math.sin(r[6]);[-1,1].forEach(k=>legs.push([r[0]+k*r[3]*.4*c,r[1]-2.6,r[2]-k*r[3]*.4*sn,.2,2.2,.2]));});
    inst(new THREE.BoxGeometry(1,1,1),railMat,legs,true);}
  // red paper lanterns
  // street lamps: six instanced parts for every lamp in the city
  {const at=(d,y)=>LAMPS.map(([x,z,r])=>[x+d*Math.sin(r),y,z+d*Math.cos(r),1,1,1,r]);
    inst(lampPole,lampMat,at(0,3.5),true);inst(lampArm,lampMat,at(.8,6.9),false);inst(lampHead,lampMat,at(1.6,6.85),true);inst(lampBulb,bulbMat,at(1.6,6.74),false);
    inst(lampCone,lampConeMat,at(1.6,3.4),false);const pg=lampPool.clone();pg.rotateX(-Math.PI/2);inst(pg,lampPoolMat,at(1.6,.06),false);}
  inst(new THREE.SphereGeometry(.32,14,10),lanternMat,LANTERNS.map(l=>[l[0],l[1],l[2],1,1.35,1]),false);
  // vending machines on the sidewalks
  {const body=[],bodyCol=[],front=[];BLOCKS.forEach(cx=>BLOCKS.forEach(cz=>{for(let k=0;k<2;k++){if(srnd()<.35)continue;const nx=[1,-1,0,0][Math.floor(srnd()*4)],nz=nx?0:(srnd()<.5?1:-1);
      const along=sr(-13,13),x=cx+nx*15.4+(nz?along:0),z=cz+nz*15.4+(nx?along:0);if(insideBld(x,z,.9))continue;
      const rot=nx?(nx>0?Math.PI/2:-Math.PI/2):(nz>0?0:Math.PI);body.push([x,.95,z,nz?1.1:.8,1.9,nz?.8:1.1]);bodyCol.push([0xe8e8ee,0xc4202a,0x2a5ad8,0x1a8a4a][Math.floor(srnd()*4)]);
      front.push([x+nx*.41,1.2,z+nz*.41,nz?.9:.04,1.1,nz?.04:.9]);solids.push({x,z,r:.6});}}));
    inst(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.4,metalness:.2}),body,true,bodyCol);inst(new THREE.BoxGeometry(1,1,1),machineMat,front,false);}
  // utility poles and the tangle of wires over the side streets
  {const poles=[],P=[];INNER.forEach(a=>{for(let t=-BOUND+6;t<BOUND-6;t+=16){if(ROADS.some(r=>Math.abs(t-r)<9))continue;const x=a-8.9,z=t;if(insideBld(x,z,.5))continue;poles.push([x,4.6,z,1,1,1]);P.push([x,z]);solids.push({x,z,r:.3});}});
    inst(new THREE.CylinderGeometry(.13,.17,9.2,10),new THREE.MeshStandardMaterial({map:CPT.map,normalMap:CPT.normal,roughness:.9,color:0x9a9a94}),poles,true);
    inst(new THREE.BoxGeometry(1.6,.12,.12),blackMat,poles.map(p=>[p[0],8.6,p[2],1,1,1]),false);
    const pts=[];for(let i=0;i+1<P.length;i++){const [x0,z0]=P[i],[x1,z1]=P[i+1];if(x0!==x1||Math.abs(z1-z0)>17)continue;
      for(const [o,h] of [[-.6,8.6],[.6,8.6],[0,8.1]])for(let k=0;k<6;k++){const u0=k/6,u1=(k+1)/6,s0=Math.sin(u0*Math.PI)*.6,s1=Math.sin(u1*Math.PI)*.6;pts.push(x0+o,h-s0,lerp(z0,z1,u0),x0+o,h-s1,lerp(z0,z1,u1));}}
    const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));world.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0x111114})));}
  inst(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.6}),awn,true,awnCol);
  // curbs along every block edge
  // (granite kerbs: two pre-sized geometries so the stone texture keeps its scale along the 34 m runs)
  {const cx2=[],cz2=[];BLOCKS.forEach(cx=>BLOCKS.forEach(cz=>{cz2.push([cx+17,.08,cz,1,1,1],[cx-17,.08,cz,1,1,1]);cx2.push([cx,.08,cz+17,1,1,1],[cx,.08,cz-17,1,1,1]);}));
    const km=new THREE.MeshStandardMaterial({map:CPT.map,normalMap:CPT.normal,roughnessMap:CPT.orm,roughness:1,color:0xd8d8d4});
    const gx=new THREE.BoxGeometry(34.4,.16,.36);boxUVW(gx,1.5);const gz=new THREE.BoxGeometry(.36,.16,34.4);boxUVW(gz,1.5);inst(gx,km,cx2,false);inst(gz,km,cz2,false);}
  // bins, hydrants, benches on the sidewalks
  const bins=[],hyd=[],seats=[],backs=[];
  BLOCKS.forEach(cx=>BLOCKS.forEach(cz=>{[[1,0],[-1,0],[0,1],[0,-1]].forEach(([nx,nz])=>{
    const along=sr(-12,12),x=cx+nx*15.6+(nz?along:0),z=cz+nz*15.6+(nx?along:0);if(insideBld(x,z,.8))return;
    const r=srnd();if(r<.4)bins.push([x,.45,z,1,1,1]);else if(r<.65)hyd.push([x,.3,z,1,1,1]);
    else{const rot=nx?(nx>0?-Math.PI/2:Math.PI/2):(nz>0?Math.PI:0);seats.push([x,.45,z,1,1,1,rot]);backs.push([x-nx*.22,.75,z-nz*.22,1,1,1,rot]);}});}));
  inst(new THREE.CylinderGeometry(.28,.24,.9,20),new THREE.MeshStandardMaterial({color:0x1e3a2a,roughness:.5,metalness:.4}),bins,true);
  inst(new THREE.CylinderGeometry(.13,.16,.6,16),new THREE.MeshPhysicalMaterial({color:0xc8201a,roughness:.35,clearcoat:.8}),hyd,true);
  inst(new THREE.BoxGeometry(1.8,.08,.5),new THREE.MeshStandardMaterial({color:0x6a4a2a,roughness:.7}),seats,true);
  inst(new THREE.BoxGeometry(1.8,.45,.07),new THREE.MeshStandardMaterial({color:0x6a4a2a,roughness:.7}),backs,true);
  // traffic lights at the inner intersections
  const poles=[],arms=[],boxes=[],lamps=[],lampCol=[];
  INNER.forEach(a=>INNER.forEach(b=>{if(a===0&&b===0)return;[[1,1],[-1,-1]].forEach(([sx,sz],k)=>{const x=a+sx*8.4,z=b+sz*8.4;if(insideBld(x,z,.5))return;
    poles.push([x,2.6,z,1,1,1]);const rot=k?Math.PI:0;arms.push([x-sx*1.6,5.1,z,3.2,.14,.14]);
    const hx=x-sx*3,hz=z;boxes.push([hx,4.6,hz,.36,1,.32]);const lit=srnd()<.5?0:2;
    for(let q=0;q<3;q++){lamps.push([hx,4.95-q*.32,hz+sz*.17,1,1,1]);lampCol.push(q===lit?(q===0?0xff3020:0x30ff70):0x1a1a1a);}
    solids.push({x,z,r:.3});});}));
  const dk=new THREE.MeshStandardMaterial({color:0x22242a,metalness:.6,roughness:.4});
  inst(new THREE.CylinderGeometry(.09,.12,5.2,12),dk,poles,true);inst(new THREE.BoxGeometry(1,1,1),dk,arms,true);inst(new THREE.BoxGeometry(1,1,1),dk,boxes,true);
  const lm=new THREE.MeshBasicMaterial({color:0xffffff});lm.color.setScalar(2.2);inst(new THREE.SphereGeometry(.1,12,10),lm,lamps,false,lampCol);
  // manhole covers
  const mh=[];for(let i=0;i<26;i++){const a=INNER[Math.floor(srnd()*INNER.length)],t=sr(-BOUND+2,BOUND-2),lane=srnd()<.5?-3.5:3.5;if(srnd()<.5)mh.push([t,.04,a+lane,1,1,1]);else mh.push([a+lane,.04,t,1,1,1]);}
  inst(new THREE.CylinderGeometry(.55,.55,.04,28),new THREE.MeshStandardMaterial({color:0x2a2a2e,metalness:.7,roughness:.45}),mh,false);
}
// everything the city added to the scene, so practice mode can swap it for the training ground
const CITY=scene.children.filter(o=>!PRE_WORLD.has(o));
;
