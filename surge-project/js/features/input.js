/* ======================== INPUT ======================== */
/* Controller and touch controls. Both feed "virtual keys" into the same keys/pressed tables the keyboard uses, so
   every move works the same way. Gamepad layout (Xbox names; PlayStation in brackets):
     L-stick move · R-stick camera (smooth curve, aim slows near a target) · L3 ultimate · R3 lock-on
     A [✕] jump · B [○] dash (hold: sprint) · X [□] light · Y [△] heavy (hold: charge)
     LT [L2] AIM (hold, over-the-shoulder camera) · RT [R2] special (1) · RB [R1] alt special (2) · LB [L1] block
     LB + RB ultimate (Q; hold back on the stick or be in the air for the alt ult)
     D-pad ↑ move 3 · → move 4 · ↓ switch mode (5) · ← rescue / revive / lift (R) · View [Share] ping · Menu [Options] pause
   In menus: D-pad / left stick moves between buttons and fighters, A picks, B goes back, LB/RB flip the filter tabs,
   Menu starts the match from fighter select. Rumble on big hits. In cutscenes A advances. */
const VIN={held:new Set()};
function vDown(code){if(!keys[code])pressed.add(code);keys[code]=true;VIN.held.add(code);}
function vUp(code){if(VIN.held.has(code)){keys[code]=false;VIN.held.delete(code);}}
const PAD_MAP={0:'Space',1:'ShiftLeft',2:'KeyJ',3:'KeyK',4:'KeyF',7:'Digit1',12:'Digit3',15:'Digit4',14:'KeyR',13:'Digit5',10:'KeyQ',8:'KeyG'};
const PAD={on:false,prev:[],lx:0,ly:0,rx:0,ry:0,lt:false,rbCode:null,nav:{el:null,rep:0,dir:null},vib:null};
addEventListener('gamepadconnected',()=>{PAD.on=true;try{announceSmall('CONTROLLER CONNECTED');}catch(e){}});
function padDz(v){return Math.abs(v)<.16?0:(v-Math.sign(v)*.16)/.84;}
// look curve: fine control near the centre, fast turns at full tilt
function padCurve(v){const a=Math.abs(v);return Math.sign(v)*(a*.35+a*a*a*.65)*(a>.97?1.25:1);}
function padRumble(ms,weak,strong){try{const gp=[...navigator.getGamepads()].find(g=>g&&g.connected);const A=gp&&gp.vibrationActuator;if(A&&A.playEffect)A.playEffect('dual-rumble',{duration:ms,weakMagnitude:weak,strongMagnitude:strong});}catch(e){}}
onEv('input',dt=>{const gp=navigator.getGamepads?[...navigator.getGamepads()].find(g=>g&&g.connected):null;if(!gp){PAD.lx=PAD.ly=PAD.rx=PAD.ry=0;PAD.lt=false;return;}PAD.on=true;
  const b=gp.buttons.map(x=>x.pressed||x.value>.5),pv=PAD.prev,menu=!inMatch()||paused;
  PAD.lx=padDz(gp.axes[0]||0);PAD.ly=padDz(gp.axes[1]||0);PAD.rx=padDz(gp.axes[2]||0);PAD.ry=padDz(gp.axes[3]||0);
  if(menu){padMenu(b,pv,dt);for(const i in PAD_MAP)if(!b[i]&&pv[i])vUp(PAD_MAP[i]);if(PAD.rbCode&&!b[5]){vUp(PAD.rbCode);PAD.rbCode=null;}PAD.prev=b;PAD.lt=false;return;}
  for(const i in PAD_MAP){const c=PAD_MAP[i];if(b[i]&&!pv[i])vDown(c);else if(!b[i]&&pv[i])vUp(c);}
  // View: HEMLOCK switches arrows with it (everyone else pings)
  if(b[8]&&!pv[8]&&ME&&typeof isHem==='function'&&isHem(ME)){vUp('KeyG');pressed.delete('KeyG');dispatchEvent(new KeyboardEvent('keydown',{code:'KeyX',key:'x'}));}
  // RB: alt special, or the ultimate when LB is held with it
  if(b[5]&&!pv[5]){PAD.rbCode=b[4]?'KeyQ':'Digit2';if(PAD.rbCode==='KeyQ'){vUp('KeyF');}vDown(PAD.rbCode);}else if(!b[5]&&pv[5]&&PAD.rbCode){vUp(PAD.rbCode);PAD.rbCode=null;}
  if(b[4]&&!pv[4]&&b[5]&&PAD.rbCode==='Digit2'){vDown('KeyQ');setTimeout(()=>vUp('KeyQ'),80);}
  // LT: hold to aim (the classic camera has no aim, so it's a second block button there)
  const ltOn=(gp.buttons[6]&&(gp.buttons[6].pressed||gp.buttons[6].value>.35))||false;
  if(typeof shoulderCam==='function'&&shoulderCam())PAD.lt=ltOn;else{PAD.lt=false;if(ltOn&&!pv[6])vDown('KeyF');else if(!ltOn&&pv[6])vUp('KeyF');}
  b[6]=ltOn;
  if(b[9]&&!pv[9])dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape'}));
  if(b[0]&&!pv[0]&&typeof CUT!=='undefined'&&CUT)cutNext();
  PAD.prev=b;
  if(PAD.rx||PAD.ry){let s=(typeof aimSens==='function'?aimSens():1)*(SET.sens/50);
    if(typeof AIM!=='undefined'&&AIM&&AIM.on&&AIM.tgt&&!AIM.tgt.dead)s*=.55;   // aim assist: slow down over a target
    camYaw-=padCurve(PAD.rx)*3.1*dt*s;camPitch=clamp(camPitch+padCurve(PAD.ry)*1.9*dt*s*(SET.invertY?-1:1),typeof camPitchMin==='function'?camPitchMin():-.25,1.1);lastMouseT=game.time;}});
// rumble: getting hit hard, landing a heavy, ultimates, KOs
onEv('hit',(att,def,dmg,o)=>{if(!PAD.on||!ME)return;if(def===ME)padRumble(o&&o.heavy?260:120,.5,o&&o.heavy?.8:.35);else if(att===ME&&o&&o.heavy)padRumble(90,.3,.45);});
onEv('kill',(def,att)=>{if(PAD.on&&ME&&(att===ME||def===ME))padRumble(def===ME?500:220,.6,1);});

/* ---- controller in menus: move between buttons / fighters, A = pick, B = back ---- */
const PADNAV_SEL='button,.btn,.chip,.tile,.filters span,.tabs .tb,.mvbtn,.mini,.tbx,input,select,.card,.sitem,.shItem,[data-nav],.lp .kick';
function padNavList(){const scr=[...document.querySelectorAll('.screen.on')].pop()||document.body;
  return [...scr.querySelectorAll(PADNAV_SEL)].filter(e=>{if(e.disabled||e.offsetParent===null)return false;const r=e.getBoundingClientRect();return r.width>4&&r.height>4&&r.bottom>0&&r.top<innerHeight&&getComputedStyle(e).visibility!=='hidden';});}
function padScrollTo(e){let p=e.parentElement;while(p&&p!==document.body){const cs=getComputedStyle(p);if(/(auto|scroll)/.test(cs.overflowY)&&p.scrollHeight>p.clientHeight+2){const r=e.getBoundingClientRect(),q=p.getBoundingClientRect();if(r.top<q.top+6)p.scrollTop-=q.top+6-r.top;else if(r.bottom>q.bottom-6)p.scrollTop+=r.bottom-(q.bottom-6);return;}p=p.parentElement;}}
function padFocus(e){const N=PAD.nav;if(N.el)N.el.classList.remove('padfocus');N.el=e;if(!e)return;e.classList.add('padfocus');try{padScrollTo(e);}catch(_){}
  if(e.classList.contains('tile')&&e.onmouseenter)e.onmouseenter();AU.scale=.35;AU.tone('triangle',880,990,.03,.04);AU.scale=1;}
function padMove(dx,dy){const L=padNavList();if(!L.length)return;const N=PAD.nav;
  if(!N.el||!L.includes(N.el)){padFocus(L.find(e=>e.classList.contains('tile')&&e.classList.contains('sel'))||L.find(e=>e.classList.contains('sel'))||L[0]);return;}
  const r0=N.el.getBoundingClientRect(),cx=r0.left+r0.width/2,cy=r0.top+r0.height/2;let best=null,bs=1e9;
  for(const e of L){if(e===N.el)continue;const r=e.getBoundingClientRect(),ex=r.left+r.width/2,ey=r.top+r.height/2,vx=ex-cx,vy=ey-cy,along=vx*dx+vy*dy;if(along<=4)continue;
    const across=Math.abs(vx*dy-vy*dx);if(across>along*1.6+40)continue;const sc=along+across*2.2;if(sc<bs){bs=sc;best=e;}}
  if(best)padFocus(best);}
function padBack(){const scr=[...document.querySelectorAll('.screen.on')].pop();if(scr){const bk=[...scr.querySelectorAll('button,.btn,.chip')].find(e=>/^\s*(BACK|CLOSE|RESUME|CANCEL)\b/i.test(e.textContent)&&e.offsetParent!==null);if(bk){bk.click();return;}}
  dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape'}));}
function padMenu(b,pv,dt){const N=PAD.nav;let dx=0,dy=0;if(b[14]||PAD.lx<-.5)dx=-1;else if(b[15]||PAD.lx>.5)dx=1;else if(b[12]||PAD.ly<-.5)dy=-1;else if(b[13]||PAD.ly>.5)dy=1;
  const dir=dx||dy?dx+','+dy:null;if(dir){if(dir!==N.dir){N.rep=.38;padMove(dx,dy);}else{N.rep-=dt;if(N.rep<=0){N.rep=.11;padMove(dx,dy);}}}N.dir=dir;
  if(b[0]&&!pv[0]){if(typeof CUT!=='undefined'&&CUT){cutNext();return;}if(!N.el||!padNavList().includes(N.el))padMove(0,0);else{const e=N.el;if(e.tagName==='INPUT'){e.focus();}else{e.click();AU.ui&&AU.ui();}
      // the DOM may have been rebuilt (cards re-render): keep the focus on the same spot
      setTimeout(()=>{if(!document.body.contains(e)){const r=N.lastR;if(r){const L=padNavList();let bb=null,bd=1e9;for(const q of L){const k=q.getBoundingClientRect(),d=Math.hypot(k.left-r.left,k.top-r.top);if(d<bd){bd=d;bb=q;}}if(bb)padFocus(bb);}}},30);}}
  if(N.el)N.lastR=N.el.getBoundingClientRect();
  if(b[1]&&!pv[1]){if(document.activeElement&&document.activeElement.tagName==='INPUT')document.activeElement.blur();else padBack();}
  if((b[4]&&!pv[4])||(b[5]&&!pv[5])){const f=[...document.querySelectorAll('.screen.on .filters span, .screen.on .tabs .tb[data-t]')].filter(e=>e.offsetParent!==null);if(f.length){let i=f.findIndex(e=>e.classList.contains('sel'));i=(i+(b[5]?1:-1)+f.length)%f.length;f[i].click();}}
  if(b[9]&&!pv[9]){const go=$('bGo');if($('setup').classList.contains('on')&&go&&go.offsetParent!==null)go.click();else dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape'}));}
  if(b[3]&&!pv[3]&&$('setup').classList.contains('on')){const m=$('pvMvBtn');if(m)m.click();}}
(function(){const st=document.createElement('style');st.textContent='.padfocus{outline:3px solid #ffd23f!important;outline-offset:2px;box-shadow:0 0 0 6px rgba(255,210,63,.25),0 0 18px rgba(255,210,63,.55)!important;z-index:5}';document.head.appendChild(st);})();
/* ---- touch ---- */
const TOUCH={on:('ontouchstart' in window)||navigator.maxTouchPoints>0,stick:null,cam:null,mx:0,my:0};
function analogMove(x,y){if(!ME||(!x&&!y))return;const I=ME.intent,fx=Math.sin(camYaw),fz=Math.cos(camYaw),mz=-y,mx=x;I.wx=fx*mz-fz*mx;I.wz=fz*mz+fx*mx;const l=Math.hypot(I.wx,I.wz);if(l>1){I.wx/=l;I.wz/=l;}}
onEv('intent',()=>{if(PAD.lx||PAD.ly)analogMove(PAD.lx,PAD.ly);else if(TOUCH.stick)analogMove(TOUCH.mx,TOUCH.my);});
function buildTouch(){const T=$('touch');if(!T||!TOUCH.on)return;document.body.classList.add('touchdev');
  const btns=[['tAtk','ATK','KeyJ'],['tHvy','HVY','KeyK'],['tJump','JUMP','Space'],['tDash','DASH','ShiftLeft'],['tBlock','BLOCK','KeyF'],['tUlt','ULT','KeyQ'],
    ['tM1','1','Digit1'],['tM2','2','Digit2'],['tM3','3','Digit3'],['tM4','4','Digit4'],['tAwk','MODE','Digit5'],['tRes','RESCUE','KeyR'],['tAim','AIM','MouseR']];
  T.innerHTML='<div id="tStick"><i></i></div><button id="tPause">❚❚</button>'+btns.map(([id,t])=>`<button class="tb" id="${id}">${t}</button>`).join('');
  btns.forEach(([id,,code])=>{const e=$(id);e.addEventListener('touchstart',ev=>{ev.preventDefault();ev.stopPropagation();vDown(code);e.classList.add('dn');},{passive:false});
    const up=ev=>{ev.preventDefault();vUp(code);e.classList.remove('dn');};e.addEventListener('touchend',up,{passive:false});e.addEventListener('touchcancel',up,{passive:false});});
  $('tPause').addEventListener('touchstart',ev=>{ev.preventDefault();dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape'}));},{passive:false});
  const S=$('tStick'),knob=S.querySelector('i');
  T.addEventListener('touchstart',ev=>{for(const t of ev.changedTouches){if(t.target.closest('.tb')||t.target.id==='tPause')continue;
      if(t.clientX<innerWidth*.42&&!TOUCH.stick){TOUCH.stick={id:t.identifier,x:t.clientX,y:t.clientY};S.style.left=(t.clientX-60)+'px';S.style.top=(t.clientY-60)+'px';S.classList.add('on');}
      else if(!TOUCH.cam)TOUCH.cam={id:t.identifier,x:t.clientX,y:t.clientY};}ev.preventDefault();},{passive:false});
  T.addEventListener('touchmove',ev=>{for(const t of ev.changedTouches){if(TOUCH.stick&&t.identifier===TOUCH.stick.id){let dx=(t.clientX-TOUCH.stick.x)/55,dy=(t.clientY-TOUCH.stick.y)/55;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l;}TOUCH.mx=dx;TOUCH.my=dy;knob.style.transform=`translate(${dx*42}px,${dy*42}px)`;}
    else if(TOUCH.cam&&t.identifier===TOUCH.cam.id){camYaw-=(t.clientX-TOUCH.cam.x)*.007;camPitch=clamp(camPitch+(t.clientY-TOUCH.cam.y)*.005,typeof camPitchMin==='function'?camPitchMin():-.25,1.1);TOUCH.cam.x=t.clientX;TOUCH.cam.y=t.clientY;lastMouseT=game.time;}}ev.preventDefault();},{passive:false});
  const end=ev=>{for(const t of ev.changedTouches){if(TOUCH.stick&&t.identifier===TOUCH.stick.id){TOUCH.stick=null;TOUCH.mx=TOUCH.my=0;knob.style.transform='';S.classList.remove('on');}if(TOUCH.cam&&t.identifier===TOUCH.cam.id)TOUCH.cam=null;}};
  T.addEventListener('touchend',end);T.addEventListener('touchcancel',end);}
onEv('frame',()=>{const T=$('touch');if(T)T.classList.toggle('on',TOUCH.on&&inMatch()&&!paused);});
buildTouch();

/* ---- controller cheat-sheet along the bottom of the screen while you play on a pad ---- */
(function(){const d=document.createElement('div');d.id='padHint';document.body.appendChild(d);const st=document.createElement('style');
  st.textContent='#padHint{position:fixed;bottom:6px;left:50%;transform:translateX(-50%);display:none;gap:12px;flex-wrap:wrap;justify-content:center;font:700 11px/1.6 system-ui,sans-serif;letter-spacing:.08em;opacity:.7;z-index:11;width:min(1200px,96vw);pointer-events:none}#padHint span{white-space:nowrap}#padHint i{font-style:normal;display:inline-block;min-width:18px;padding:0 5px;margin-right:4px;border-radius:9px;background:rgba(255,255,255,.18);text-align:center}body.padui.inmatchpad #padHint{display:flex}body.nohint #padHint{display:none!important}';document.head.appendChild(st);
  let last='';onEv('frame',()=>{const on=typeof onPad==='function'&&onPad()&&inMatch()&&!paused;document.body.classList.toggle('inmatchpad',on);if(!on)return;
    const G=PAD_GLYPH[SET.pad]||PAD_GLYPH.xbox,k=a=>G[a]?G[a][0]:'?',L=[['L-STICK','MOVE'],['R-STICK','LOOK'],[k('jump'),'JUMP'],[k('dash'),'DASH / SPRINT'],[k('light'),'LIGHT'],[k('heavy'),'HEAVY (HOLD)'],[k('aim'),'AIM (HOLD)'],[k('m1'),'SPECIAL'],[k('m2'),'ALT SPECIAL'],[k('block'),'BLOCK'],[k('ult'),'ULTIMATE'],['L3','ULT'],['↑ →','MOVES 3/4'],['↓','MODE'],['←','RESCUE'],['R3','LOCK-ON']];
    if(ME&&typeof isHem==='function'&&isHem(ME))L.push([k('arrow'),'ARROWS']);const s=L.map(([g,t])=>`<span><i>${g}</i>${t}</span>`).join('');if(s!==last){last=s;d.innerHTML=s;}});})();
;

/* ======================== SETTINGS ======================== */
/* Settings menu, the Game Modes menu, shift lock / lock-on camera, and controller button prompts.
   Settings are saved on this device ('surge.settings'). To add a setting: add a default to SET_DEF and a row to SET_ROWS. */
const SET_DEF={gore:true,cinematic:true,cursorLock:true,music:70,sfx:85,sens:50,invertY:false,shake:100,shiftLock:false,slKey:'KeyC',hint:true,touch:'auto',pad:'xbox',dmgNums:true,voiceLines:true,voice:'ptt',vcVol:80,tod:'random',weather:'random',crowds:true,surgeEv:true,cbMode:'off',bigText:false,calm:false,decreeVoice:true,customVoice:true,ultSfx:false};
const SET=Object.assign({},SET_DEF);try{Object.assign(SET,JSON.parse(store.get('surge.settings')||'{}'));}catch(e){}
function setSave(){store.set('surge.settings',JSON.stringify(SET));}
const SL_KEYS=[['KeyC','C'],['KeyV','V'],['KeyZ','Z'],['KeyG','G'],['KeyB','B'],['CapsLock','CAPS LOCK'],['AltLeft','LEFT ALT']];
const SET_ROWS=[
  ['AUDIO'],
  ['music','MUSIC VOLUME','range',0,100],['sfx','SOUND EFFECTS VOLUME','range',0,100],['voiceLines','FIGHTER VOICE LINES','toggle'],
  ['VOICE CHAT (ONLINE ROOMS)'],
  ['voice','VOICE CHAT','choice',[['off','OFF'],['ptt','PUSH TO TALK (V)'],['open','OPEN MIC']]],['vcVol','VOICE CHAT VOLUME','range',0,100],
  ['WORLD (OFFLINE MATCHES)'],
  ['tod','TIME OF DAY','choice',[['random','RANDOM'],['dusk','DUSK'],['day','DAY'],['night','NIGHT']]],['weather','WEATHER','choice',[['random','RANDOM'],['clear','CLEAR'],['rain','RAIN'],['storm','STORM']]],
  ['crowds','CIVILIAN CROWDS','toggle'],
  ['decreeVoice','DECREE: SPOKEN ORDERS (MIC)','toggle'],
  ['CAMERA & CONTROLS'],
  ['cursorLock','LOCK CURSOR WHEN YOU CLICK INTO THE GAME','toggle'],['sens','MOUSE SENSITIVITY','range',10,150],['invertY','INVERT CAMERA Y','toggle'],['shake','SCREEN SHAKE','range',0,150],
  ['shiftLock','SHIFT LOCK ON AT START','toggle'],['slKey','SHIFT LOCK KEY','choice',SL_KEYS],
  ['pad','CONTROLLER BUTTONS','choice',[['xbox','XBOX (A B X Y)'],['ps','PLAYSTATION (✕ ○ □ △)']]],
  ['touch','TOUCH CONTROLS','choice',[['auto','AUTO'],['on','ALWAYS ON'],['off','OFF']]],
  ['INTERFACE'],
  ['hint','SHOW CONTROLS HINT IN MATCHES','toggle'],
  ['ACCESSIBILITY'],
  ['cbMode','COLORBLIND MODE','choice',[['off','OFF'],['deut','DEUTERANOPIA (RED-GREEN)'],['prot','PROTANOPIA (RED)'],['trit','TRITANOPIA (BLUE-YELLOW)']]],['bigText','BIGGER TEXT','toggle'],['calm','REDUCE FLASHING','toggle']];
function applySettings(){if(AU.ctx){if(AU.mus)AU.mus.gain.value=.2*SET.music/70;if(AU.sfx)AU.sfx.gain.value=SET.sfx/85;}
  if(typeof TOUCH!=='undefined'){const want=SET.touch==='on'||(SET.touch==='auto'&&(('ontouchstart' in window)||navigator.maxTouchPoints>0));if(want&&!TOUCH.on){TOUCH.on=true;buildTouch();}else if(!want){TOUCH.on=false;document.body.classList.remove('touchdev');}}
  document.body.classList.toggle('nohint',!SET.hint);refreshGlyphs();}
function showSettings(){showScreen('settings');const L=$('setList');L.innerHTML='';
  SET_ROWS.forEach(r=>{if(r.length===1){const h=document.createElement('div');h.className='seth';h.textContent=r[0];L.appendChild(h);return;}
    const [k,label,type,a,b]=r,row=document.createElement('div');row.className='setrow';row.innerHTML=`<span class="setl">${label}</span>`;
    if(type==='range'){const i=document.createElement('input');i.type='range';i.min=a;i.max=b;i.value=SET[k];const v=document.createElement('b');v.className='setv';v.textContent=SET[k];
      i.oninput=()=>{SET[k]=+i.value;v.textContent=i.value;setSave();applySettings();};i.onchange=()=>{if(k==='sfx'||k==='music'){AU.init();AU.ui();}};row.appendChild(i);row.appendChild(v);}
    else if(type==='toggle'){const t=document.createElement('button');t.className='chip'+(SET[k]?' on':'');t.textContent=SET[k]?'ON':'OFF';t.onclick=()=>{SET[k]=!SET[k];setSave();applySettings();AU.ui();showSettings();};row.appendChild(t);}
    else{const w=document.createElement('div');w.className='rowb';w.style.margin='0';a.forEach(([v,n])=>{const c=document.createElement('button');c.className='chip'+(SET[k]===v?' on':'');c.textContent=n;c.onclick=()=>{SET[k]=v;setSave();applySettings();AU.ui();showSettings();};w.appendChild(c);});row.appendChild(w);}
    L.appendChild(row);});}
$('bSettings').onclick=()=>{AU.init();AU.ui();showSettings();};
$('setBack').onclick=()=>{AU.ui();showScreen('title');};
$('setReset').onclick=()=>{Object.assign(SET,SET_DEF);setSave();applySettings();AU.ui();showSettings();};
$('bPlay').onclick=()=>{AU.init();AU.ui();showScreen('gmodes');};
$('bModesBack').onclick=()=>{AU.ui();showScreen('title');};
const _auInitS=AU.init;AU.init=function(){const first=!this.ctx;_auInitS.call(this);if(first)applySettings();};

/* ---- shift lock (toggle with the shift lock key) ---- */
function toggleShiftLock(force){SET.shiftLock=force!=null?force:!SET.shiftLock;setSave();
  if(SET.shiftLock){try{const r=cvs.requestPointerLock&&cvs.requestPointerLock();if(r&&r.catch)r.catch(()=>{game.plFail=true;});}catch(e){game.plFail=true;}game.plTried=true;}
  else if(document.pointerLockElement&&!SET.cursorLock)document.exitPointerLock();
  announceSmall(SET.shiftLock?'SHIFT LOCK ON':'SHIFT LOCK OFF');AU.ui();}
onEv('frame',()=>{const e=$('slIcon');if(e)e.classList.toggle('on',inMatch()&&SET.shiftLock&&!!ME);const x=$('xh');if(x&&inMatch())x.style.display=document.pointerLockElement?'block':'none';
  const cp=$('clickLock');if(cp)cp.classList.toggle('on',inMatch()&&game.phase!=='over'&&!paused&&!!ME&&!ME.dead&&(SET.cursorLock||SET.shiftLock)&&!document.pointerLockElement&&!game.plFail&&!TOUCH.on);});
// with shift lock on, your fighter faces where the camera points (unless you're locked on with Tab)
onEv('tick',dt=>{if(!ME||ME.dead||!SET.shiftLock||ME.hardLock)return;if(['idle','run','air','block'].indexOf(ME.state)<0)return;ME.face=angLerp(ME.face,camYaw,Math.min(1,14*dt));});
/* ---- lock-on (Tab / R3): locks onto the nearest enemy, then cycles; after the last one it lets go ---- */
function lockOnCycle(silent){if(!ME||ME.dead)return;const L=enemiesOf(ME).filter(o=>!o.dead&&o.pos.distanceTo(ME.pos)<32).sort((a,b)=>a.pos.distanceTo(ME.pos)-b.pos.distanceTo(ME.pos));
  if(!L.length){ME.hardLock=false;return;}
  if(!ME.hardLock||!ME.tgt||ME.tgt.dead){ME.hardLock=true;ME.tgt=L[0];}
  else{const i=L.indexOf(ME.tgt);if(i<0)ME.tgt=L[0];else if(i===L.length-1){ME.hardLock=false;if(!silent){announceSmall('LOCK-ON OFF');AU.ui();}return;}else ME.tgt=L[i+1];}
  manualTgtT=game.time;if(!silent){announceSmall('LOCKED ON: '+ME.tgt.name.toUpperCase());AU.ui();}}
onEv('matchStart',()=>{if(ME)ME.hardLock=false;if(SET.shiftLock||SET.cursorLock)game.plTried=false;});

/* ---- button prompts: keyboard keys, or controller buttons when you're playing on a gamepad ---- */
const INDEV={dev:'kb'};
const KB_NAMES={m1:'1',m2:'2',m3:'3',m4:'4',ult:'Q',awk:'5',res:'R',jump:'SPACE',dash:'SHIFT',light:'J',heavy:'K',block:'F',lock:'TAB',pause:'ESC'};
const PAD_GLYPH={xbox:{m1:['RT','tr'],m2:['RB','sh'],m3:['↑','dp'],m4:['→','dp'],ult:['LB+RB','sh'],awk:['↓','dp'],res:['←','dp'],jump:['A','fa a'],dash:['B','fa b'],light:['X','fa x'],heavy:['Y','fa y'],block:['LB','sh'],lock:['R3','st'],pause:['☰','st'],aim:['LT','tr'],arrow:['VIEW','st']},
  ps:{m1:['R2','tr'],m2:['R1','sh'],m3:['↑','dp'],m4:['→','dp'],ult:['L1+R1','sh'],awk:['↓','dp'],res:['←','dp'],jump:['✕','fa ps-x'],dash:['○','fa ps-o'],light:['□','fa ps-s'],heavy:['△','fa ps-t'],block:['L1','sh'],lock:['R3','st'],pause:['≡','st'],aim:['L2','tr'],arrow:['SHARE','st']}};
function onPad(){return INDEV.dev==='pad';}
function keyName(a){if(onPad()){const g=PAD_GLYPH[SET.pad][a];if(g)return g[0];}return KB_NAMES[a]||(typeof KB_NAMES!=='undefined'?'':'');}
function padGlyph(a,cls){if(!onPad())return '';const g=PAD_GLYPH[SET.pad][a];return `<em class="pg ${g[1]} ${cls||''}">${g[0]}</em>`;}
function keyHTML(a){if(!onPad())return `<kbd>${KB_NAMES[a]}</kbd>`;return padGlyph(a);}
function refreshGlyphs(){document.querySelectorAll('[data-a]').forEach(e=>{e.outerHTML=`<span data-a="${e.dataset.a}">${keyHTML(e.dataset.a)}</span>`;});
  document.body.classList.toggle('padui',onPad());if(typeof buildSlots==='function'&&inMatch())buildSlots();}
function setDev(d){if(INDEV.dev===d)return;INDEV.dev=d;refreshGlyphs();}
addEventListener('keydown',()=>setDev('kb'),true);addEventListener('mousedown',()=>setDev('kb'),true);
onEv('input',()=>{const gp=navigator.getGamepads?[...navigator.getGamepads()].find(g=>g&&g.connected):null;if(!gp)return;
  if(gp.buttons.some(b=>b.pressed)||gp.axes.some(v=>Math.abs(v)>.4))setDev('pad');
  const r3=!!(gp.buttons[11]&&gp.buttons[11].pressed);if(r3&&!INDEV.r3&&inMatch())lockOnCycle();INDEV.r3=r3;});
// prompts that name a button
[['tuP','TEAM-UP! PRESS ','ult'],['civHint','HOLD ','res']].forEach(([id,t,a])=>{const e=$(id);if(e)e.innerHTML=t+`<span data-a="${a}"><kbd>${KB_NAMES[a]}</kbd></span>`+(id==='tuP'?' NOW':id==='civHint'?' TO RESCUE':'');});
// tutorial lessons: show controller buttons when on a gamepad
const TUT_PAD={'MOVE':'L-STICK','JUMP':'jump','DASH':'dash','BASIC ATTACKS':'light heavy','SPECIAL MOVE':'m1','EXTRA MOVES':'m3 m4','BLOCK':'block','BREAK OUT':'dash','CLIMB':'jump','ULTIMATE':'ult','AWAKENING':'awk'};
onEv('tick',()=>{if(!onPad())return;const o=$('objP');if(!o||!o.classList.contains('on'))return;const k=o.querySelector('kbd');if(!k)return;const m=/LESSON \d+\/\d+ · ([A-Z ]+)/.exec(o.textContent);if(!m)return;
  const v=TUT_PAD[m[1].trim()];if(!v)return;const html=v.split(' ').map(a=>KB_NAMES[a]?padGlyph(a):`<b>${a}</b>`).join(' ');const sp=document.createElement('span');sp.innerHTML=html;k.replaceWith(sp);});
applySettings();
;

/* ======================== NETX ======================== */
/* Shared messages for add-on features (emotes, chat, pings, voice chat, raid effects...).
   netSay({k:'kind',...}) runs onEv('x:kind') on every player in the match (or just locally offline).
   Clients send to the host, and the host passes it on to everyone else. */
function netSay(o){o.from=NET.role==='off'?0:NET.myId;
  if(NET.role==='client'){if(NET.host)NET.host.send({t:'x',d:o});}
  else if(NET.role==='host')NET.conns.forEach(c=>c.send({t:'x',d:o}));
  emitEv('x:'+o.k,o);}
onEv('hmsg',(m,c)=>{if(m.t!=='x'||!m.d||typeof m.d.k!=='string')return;const o=m.d;o.from=c.pid;NET.conns.forEach(x=>{if(x!==c)x.send({t:'x',d:o});});emitEv('x:'+o.k,o);});
onEv('cmsg',m=>{if(m.t==='x'&&m.d&&typeof m.d.k==='string')emitEv('x:'+m.d.k,m.d);});
function byFid(id){return FS.find(f=>f.id===id)||null;}
;
