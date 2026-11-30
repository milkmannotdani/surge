/* PERFORMANCE — keeps the frame rate up on slower machines.
   - Dynamic resolution: the 3D view's render scale drops when frames take too long and climbs back when there's
     headroom (HIGH: 0.75–1.75× device pixels, PERFORMANCE: 0.6–1×). Checked every 1.5 s with hysteresis.
   - If it's still slow at the lowest scale, bloom switches off and shadows go to a smaller, cheaper map; both come
     back when the frame rate recovers.
   - The post-processing chain now follows the render scale (it used to stay at full size, so the PERFORMANCE
     setting barely helped). */
const PERF={ema:1/60,t:0,last:-99,cut:0,hold:0};
onEv('matchStart',()=>{PERF.hold=game.time+4;});   // shader warm-up hitches at the start of a match don't count
function perfPR(v){v=Math.round(v*100)/100;if(Math.abs(v-renderer.getPixelRatio())<.01)return;renderer.setPixelRatio(v);dispatchEvent(new Event('resize'));PERF.last=game.time;}
// keep the composer (and its bloom) at the renderer's scale whenever the window or the scale changes
addEventListener('resize',()=>{try{if(composer&&composer.setPixelRatio&&Math.abs((composer._pixelRatio||0)-renderer.getPixelRatio())>.001)composer.setPixelRatio(renderer.getPixelRatio());}catch(e){}});
try{if(composer&&composer.setPixelRatio)composer.setPixelRatio(renderer.getPixelRatio());}catch(e){}
function perfShadow(cheap){const ms=cheap?1024:(GFX.high?Math.min(4096,renderer.capabilities.maxTextureSize):2048);if(sun.shadow.mapSize.x===ms)return;
  sun.shadow.mapSize.set(ms,ms);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}
onEv('frame',rdt=>{if(document.hidden||!(rdt>0)||window.__norender||store.get('surge.autores')==='off')return;
  if(rdt>.25||game.time<PERF.hold)return;PERF.ema+=(Math.min(rdt,.1)-PERF.ema)*.06;PERF.t+=rdt;if(PERF.t<1.5)return;PERF.t=0;
  const fps=1/PERF.ema,cur=renderer.getPixelRatio(),max=Math.min(devicePixelRatio||1,GFX.high?1.75:1),min=GFX.high?.75:.6,since=game.time-PERF.last;
  if(cur>max+.01){perfPR(max);return;}
  if(fps<50&&cur>min+.01&&since>2)perfPR(Math.max(min,cur-(fps<35?.25:.12)));
  else if(fps<40&&cur<=min+.01&&since>3&&PERF.cut<2){PERF.cut++;PERF.last=game.time;if(PERF.cut===1&&bloom)bloom.enabled=false;else perfShadow(true);}
  else if(fps>58&&since>3){if(PERF.cut>0){PERF.last=game.time;if(PERF.cut===2)perfShadow(false);else if(bloom)bloom.enabled=true;PERF.cut--;}
    else if(cur<max-.01)perfPR(Math.min(max,cur+.15));}});
/* Detail culling. Small things far away cost a draw call each but cover a pixel or two, and everything past ~430 m is
   lost in the fog anyway. A mesh is skipped (moved to render layer 1, which the camera doesn't draw) when its on-screen
   size falls under a threshold or it sits beyond the fog; fighters keep their detail much further out than props.
   The check is spread over several frames, and raycasts still see everything. */
const CULL={L:[],i:0,next:0,fr:new Set(),c:new V3(),off:false};
(function(){const R=THREE.Raycaster.prototype;for(const k of ['intersectObject','intersectObjects']){const f=R[k];R[k]=function(){this.layers.enableAll();return f.apply(this,arguments);};}})();
function cullCollect(){const L=[],fr=CULL.fr;fr.clear();for(const f of FS)if(f.rig&&f.rig.root)fr.add(f.rig.root);
  const walk=(o,inF)=>{if(fr.has(o))inF=o;
    if(o.isMesh&&!o.isInstancedMesh&&(o.frustumCulled!==false||inF)&&o.geometry&&!o.isSkinnedMesh){const g=o.geometry,p=g.attributes&&g.attributes.position;
      if(p&&p.usage!==THREE.DynamicDrawUsage){if(!g.boundingSphere)g.computeBoundingSphere();const s=g.boundingSphere;if(s&&s.radius>.004&&isFinite(s.radius)){o._cF=inF||null;L.push(o);}}}
    const ch=o.children;for(let i=0;i<ch.length;i++)walk(ch[i],inF);};
  walk(scene,false);CULL.L=L;CULL.i=0;}
function cullShow(o){if(o.layers.mask!==1)o.layers.mask=1;}
function cullTick(){const L=CULL.L;if(!L.length)return;const n=Math.ceil(L.length/6),cp=camera.position,hi=GFX.high,tW=hi?.0055:.0085,tF=hi?.002:.0032,c=CULL.c;
  for(let k=0;k<n;k++){if(CULL.i>=L.length)CULL.i=0;const o=L[CULL.i++];if(!o.parent){continue;}
    if(o._cF&&o._cF._cullHide&&!CULL.off){if(o.layers.mask!==2)o.layers.mask=2;continue;}
    if(CULL.off||(o._cF&&ME&&ME.rig&&o._cF===ME.rig.root)){cullShow(o);continue;}
    const s=o.geometry.boundingSphere;if(!s){cullShow(o);continue;}c.copy(s.center).applyMatrix4(o.matrixWorld);const r=s.radius*o.matrixWorld.getMaxScaleOnAxis();
    const d=Math.max(.1,c.distanceTo(cp));const vis=d-r<430&&(r/d>(o._cF?tF:tW));const m=vis?1:2;if(o.layers.mask!==m)o.layers.mask=m;}}
/* whole fighters: rigs are drawn without three's own frustum test (their parts move too much for it), so a fighter
   on the far side of the city cost ~170 draw calls plus its shadow. A fighter outside the view (with a generous
   margin) and more than 25 m away, or anywhere past the fog, is now skipped entirely — checked every frame. */
const CULL_FR=new THREE.Frustum(),CULL_M=new THREE.Matrix4(),CULL_S=new THREE.Sphere();
function cullFighters(){camera.updateMatrixWorld();CULL_M.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);CULL_FR.setFromProjectionMatrix(CULL_M);const cp=camera.position;
  for(const f of FS){const R=f.rig&&f.rig.root;if(!R)continue;const sc=(f.hero&&f.hero.scale)||1;CULL_S.center.set(f.pos.x,f.pos.y+1.1*sc,f.pos.z);CULL_S.radius=4*sc+2;
    const d=CULL_S.center.distanceTo(cp),hide=!CULL.off&&f!==ME&&(d>440||(d>25&&!CULL_FR.intersectsSphere(CULL_S)));
    if(hide!==!!R._cullHide){R._cullHide=hide;R.traverse(o=>{if(o.isMesh||o.isLine||o.isPoints||o.isSprite)o.layers.mask=hide?2:1;});}}}
onEv('frame',()=>{if(window.__norender||!inMatch()&&!FS.length)return;if(game.time>CULL.next){CULL.next=game.time+2.5;cullCollect();}cullFighters();cullTick();});
window.__cull=v=>{CULL.off=!v;if(!v){for(const o of CULL.L)cullShow(o);for(const f of FS)if(f.rig){f.rig.root._cullHide=false;f.rig.root.traverse(o=>{o.layers.mask=1;});}}};
