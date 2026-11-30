/* ======================== COMBATRULES ======================== */
/* COMBAT RULES
   1. HEAL LOCK — taking damage stops all healing for 10 s (every new hit restarts it at 10 s; it never stacks past 10).
      Damage-reduction effects that work by refunding part of a hit (Vitality skill, Awakening, Absorb) still apply.
   2. COMBO LOCK — while you're being comboed (a landed hit in the last 0.6 s, or in hit-stun) you can't attack back.
      The only way out is EVASIVE: the BREAK (dash with a full BREAK bar), which now gives 1 s of invulnerability.
   3. LEAPS — any move where the fighter launches themselves into the air plays 1.6× faster.
   4. SEPARATE COOLDOWNS — light and heavy attacks (in fighter.js) and the normal and back-special each keep their own cooldown;
      the two extra moves were already separate.
   Block rules (combat.js): blocking stops all damage except guard breakers, ultimate moves and heavy attacks. */
const HEAL_LOCK=10,COMBO_WIN=.6,LEAP_SPD=1.6;
const HEAL={def:null,free:0};
function healLocked(f){return !!f&&game.time-(f._hurtAt==null?-99:f._hurtAt)<HEAL_LOCK&&!f.dead;}
function healLeft(f){return Math.max(0,HEAL_LOCK-(game.time-(f._hurtAt==null?-99:f._hurtAt)));}
Object.defineProperty(Fighter.prototype,'hp',{configurable:true,
  get(){return this._hp;},
  set(v){const o=this._hp;
    if(o===undefined||!(o>0)||this.dead||this.downed||HEAL.free||NET.role==='client'||(game.practice&&typeof PR!=='undefined'&&PR.god)){this._hp=v;return;}
    if(v<o-1e-6){if(game.phase==='fight'||inMatch())this._hurtAt=game.time;}
    else if(v>o&&HEAL.def!==this&&healLocked(this)){v=o;}
    this._hp=v;}});
const _crReset=Fighter.prototype.reset;Fighter.prototype.reset=function(){HEAL.free++;try{this._hurtAt=null;this._comboAt=-99;this._spc={n:0,alt:0};return _crReset.apply(this,arguments);}finally{HEAL.free--;}};
if(typeof revived==='function'){const _crRev=revived;revived=function(f){HEAL.free++;try{return _crRev.apply(this,arguments);}finally{HEAL.free--;if(f)f._hurtAt=null;}};}
const _crHit=applyHit;applyHit=function(att,def,o){const p=HEAL.def;HEAL.def=def;try{return _crHit.apply(this,arguments);}finally{HEAL.def=p;}};
onEv('hit',(a,d,dmg)=>{if(d&&dmg>0&&a!==d)d._comboAt=game.time;});

// special cooldowns kept per variant: 'n' (special) and 'alt' (back + special)
function crSpVar(f){try{return ((inDir(f)==='b'||f.bufSB>0)&&(SPECVAR[f.curSpecial()]||{}).alt)?'alt':'n';}catch(e){return 'n';}}
Object.defineProperty(Fighter.prototype,'specCD',{configurable:true,
  get(){const s=this._spc;return s?s[crSpVar(this)]:0;},
  set(v){const s=this._spc||(this._spc={n:0,alt:0});v=+v||0;
    if(this._inSS){s[this.specVar==='alt'?'alt':'n']=v;return;}
    const cur=s[crSpVar(this)];
    if(v>=cur){s.n=Math.max(s.n,v);s.alt=Math.max(s.alt,v);}          // penalties (erase, snare…) hit both
    else{const d=cur-v;s.n=Math.max(0,s.n-d);s.alt=Math.max(0,s.alt-d);}}}); // speed-ups help both
const _crSS=Fighter.prototype.startSpecial;Fighter.prototype.startSpecial=function(){this._inSS=1;try{return _crSS.apply(this,arguments);}finally{this._inSS=0;}};

// combo lock + faster leaps, applied around each fighter update
const CR_ATK=['light','heavy','special','ult','x1','x2','spB','ultB'];
function comboLocked(f){if(f.dead||f.downed)return false;if(BRK_STATES.indexOf(f.state)>=0)return true;return game.time-(f._comboAt==null?-99:f._comboAt)<COMBO_WIN&&f.state!=='dash';}
const _crUpd=Fighter.prototype.update;Fighter.prototype.update=function(dt){
  if(game.phase==='fight'&&comboLocked(this)){const I=this.intent;if(I)CR_ATK.forEach(k=>{I[k]=false;});this.bufL=this.bufH=this.bufS=0;this.bufX=0;this.bufSB=0;}
  // LEAPS: a move that sends the fighter into the sky (and back down) plays 1.6x faster from wind-up to landing.
  // Known leaping moves (and every slam-type move) are fast from the first frame; any other move that launches its user is learned the first time it happens.
  const st=this.state,own=st==='special'||st==='ult'||st==='attack';
  if(!own){this._leap=false;this._mk=null;}
  else{const mk=crMoveKey(this);if(mk!==this._mk||this.stateT<(this._lst||0)){this._mk=mk;this._leap=LEAPK.has(mk)||crSlamMove(this);}this._lst=this.stateT;}
  const k=this._leap?LEAP_SPD:1,y0=this.pos.y;
  const r=_crUpd.call(this,dt*k);
  if(own&&this._mk&&!this._leap&&dt>0&&!this.dead&&this.state===st&&((this.pos.y-y0)/(dt*k)>4.5||this.vel.y>6)&&!this.onGround){this._leap=true;LEAPK.add(this._mk);}
  return r;};
function crMoveKey(f){const h=f.hero,st=f.state;
  if(st==='ult')return h.id+'|u:'+h.ult+':'+(f.ultAlt?'B':'');
  if(st==='special')return h.id+'|'+(f.xmOn?'x:'+(f.xmA&&f.xmA.name):'s:'+h.special+':'+(f.specVar||'n'));
  return h.id+'|a:'+f.moveName;}
function crSlamMove(f){if(f.state!=='special')return false;if(f.xmOn)return !!(f.xmA&&f.xmA.form==='slam');
  const C=f.hero.cab;if(f.hero.special==='cab'&&C){const A=f.specVar==='alt'?(C.spAlt||C.sp):C.sp;return !!(A&&A.form==='slam');}return false;}
// moves found to rise and slam down (scan of every fighter)
const LEAPK=new Set();
[['gale','spB'],['nitro','spB'],['titan','ultB'],['quill','ult'],['quill','ultB'],['quake','ult'],['recoil','ultB'],['crimson','ult'],['cushion','ultB'],['hopstar','sp'],['hopstar','spB'],['hopstar','ultB'],['headliner','ult'],['titan','ult']]
  .forEach(([id,sl])=>{const h=HEROES.find(x=>x.id===id);if(!h)return;
    LEAPK.add(h.id+'|'+(sl[0]==='s'?'s:'+h.special+':'+(sl==='spB'?'alt':'n'):'u:'+h.ult+':'+(sl==='ultB'?'B':'')));
    if(sl==='sp')LEAPK.add(h.id+'|s:'+h.special+':chg');});

// HUD: show when your healing is locked
setInterval(()=>{const b=$('meH');if(!b||!ME)return;const L=inMatch()&&healLocked(ME)&&ME.hp<100;b.classList.toggle('nohl',L);
  let t=$('healLk');if(!t){t=document.createElement('span');t.id='healLk';const P=b.parentNode;if(getComputedStyle(P).position==='static')P.style.position='relative';P.appendChild(t);}t.style.display=L?'block':'none';if(L)t.textContent='NO HEAL '+Math.ceil(healLeft(ME))+'s';},200);
;

/* ======================== FORMS ======================== */
/* MODES — every fighter has a second mode, like Marrow's DREAD form. This replaces the old Awakening system.
   Press 5 (rebindable as SWITCH MODE · gamepad D-pad down · touch MODE) to switch between BASE and the mode, any time
   you're free to act (1.5 s between switches). A mode swaps:
     special (1), back-special (2), both extra moves (3, 4), the ultimate (Q) · Q+back keeps the base alt ultimate
     the punch/kick combo and heavy (except weapon fighters, who keep their weapon combos)
     the look (recolored body + an aura) and stats (damage / speed / damage taken)
   Passives tied to the fighter stay. Switching goes through the host online, so everyone sees the same mode.
   Moves are built with the ability engine (abilities.js): [name, form, style, shape, effects, extras]. */
const FA=(n,form,style,shape,fx,x)=>[n,form,style,shape,fx||[],x||{}];
const FORMS={
 cinder:{n:'INFERNO',d:'white-hot flames',c:0xfff0c0,a:0xff3a10,s:[1.15,1,1.1],k:'jR jL jR sk|cm|fire',
   sp:FA('SOLAR LANCE','beam','fire','flame',['burn']),alt:FA('CINDERFALL','rain','fire','flame',['burn']),x:[FA('NOVA PULSE','burst','fire','flame',['burn','push']),FA('COMET RUSH','dash','fire','flame',['burn'])],u:FA('SUNCORE','zone','fire','flame',['burn','pull'],{power:1.3})},
 riptide:{n:'TIDAL',d:'the deep ocean answers',c:0x0a4aff,a:0x6af0ff,s:[1.1,1.05,1],k:'bk el bk ax|sk|water',
   sp:FA('TSUNAMI EDGE','wave','water','crescent',['push']),alt:FA('RIP CURRENT','orbit','water','bubble',['slow']),x:[FA('UNDERTOW','grab','water','bubble',['pull']),FA('TIDE SHARDS','volley','water','shard',[])],u:FA('MONSOON','rain','water','bubble',['slow','push'],{power:1.3})},
 gale:{n:'TEMPEST',d:'a living storm',c:0x8af0ff,a:0xffffff,s:[1.05,1.2,1.05],k:'hk hk lk sk|dk|wind',
   sp:FA('GALE FANS','volley','wind','crescent',['push']),alt:FA('SLIPSTREAM','blink','wind','tornado',[],{self:['haste']}),x:[FA('DOWNBURST','bolt','wind','tornado',['push','pierce'],{size:2.2,speed:15,range:22}),FA('SKY DROP','slam','wind','tornado',['launch'])],u:FA('EYE OF THE STORM','zone','wind','tornado',['pull','float'],{power:1.3})},
 nitro:{n:'OVERDRIVE',d:'sweat pushed to the limit',c:0xffb020,a:0xff2a00,s:[1.25,1.05,1.15],k:'pa jR jL sm|ds|blast',
   sp:FA('AP CANNON','bolt','explosion','bomb',['explode']),alt:FA('CRATER DIVE','slam','explosion','bomb',['explode','launch']),x:[FA('FLASH BANG','burst','explosion','star',['stun']),FA('ROCKET STEP','dash','explosion','bomb',['explode'])],u:FA('HOWITZER LINE','beam','explosion','bomb',['explode','launch'],{power:1.35})},
 titan:{n:'PEAK FORM',d:'one last blaze of power',c:0xfff2a0,a:0x3a8aff,s:[1.3,1,1.1],k:'jR jL jR jL sm|sm|impact',
   sp:FA('TYPHOON PUNCH','cone','wind','fist',['push'],{range:15,size:1.5,power:1.2}),alt:FA('METEOR DROP','slam','earth','fist',['launch']),x:[FA('BREAKTHROUGH','dash','wind','fist',['push']),FA('PRESSURE WAVE','wave','wind','fist',['push'])],u:FA('FINAL SURGE','burst','wind','fist',['launch','push'],{power:1.5})},
 volta:{n:'OVERLOAD',d:'more voltage than she can hold',c:0xfff23a,a:0x6ad8ff,s:[1.15,1.1,1.1],k:'jR jL jR jL up|dk|spark',
   sp:FA('ARC LANCE','bolt','lightning','lightning',['chain']),alt:FA('STORM CAGE','zone','lightning','lightning',['stun']),x:[FA('FLASHSTEP','blink','lightning','lightning',[],{self:['haste']}),FA('THUNDERCLAP','rain','lightning','lightning',['stun'])],u:FA('GIGAVOLT','beam','lightning','lightning',['chain','stun'],{power:1.3})},
 umbra:{n:'FERAL ECLIPSE',d:'the beast takes the wheel',c:0x2a0a4a,a:0xff3a6a,s:[1.2,1.1,1.1],
   sp:FA('NIGHT MAW','grab','shadow','hand',['pull']),alt:FA('BAT HALO','orbit','shadow','bat',['slow']),x:[FA('PREDATOR LUNGE','dash','shadow','bat',[]),FA('HOWL','burst','shadow','bat',['slow','push'],{size:1.3})],u:FA('THE PACK','summon','shadow','bat',['mark'],{power:1.3})},
 drift:{n:'FREEFALL',d:'gravity is optional',c:0xd88aff,a:0xfff0ff,s:[1.05,1.1,1],k:'pa pa bk up|ds|void',
   sp:FA('DEBRIS BARRAGE','volley','void','boulder',['float']),alt:FA('NULL FIELD','zone','void','orb',['float','slow']),x:[FA('TETHER','grab','void','ring',['float']),FA('METEOR','slam','earth','boulder',['launch'])],u:FA('COMET SHOWER','rain','void','boulder',['float'],{power:1.3})},
 bastion:{n:'BULWARK',d:'harder than steel, slower than ever',c:0xff2a2a,a:0xffd0a0,s:[1.05,.88,.65],k:'el el sm|sm|metal',
   sp:FA('IRON WALL','shield','metal','shard',[]),alt:FA('RAMPART CHARGE','dash','metal','fist',['push']),x:[FA('AVALANCHE DROP','slam','earth','boulder',['launch']),FA('SPLINTER BURST','burst','metal','shard',['push'])],u:FA('CRIMSON FORTRESS','burst','metal','shard',['launch','stun'],{power:1.4})},
 quill:{n:'SKYBLADE',d:'every feather a blade',c:0xff3a2a,a:0xffd08a,s:[1.05,1.2,1.05],k:'bk el bk el sk|dk|feather',
   sp:FA('FEATHER STORM','volley','crystal','feather',['pierce']),alt:FA('WINGSHIFT','blink','wind','feather',[],{self:['haste']}),x:[FA('BLADE HALO','orbit','crystal','feather',[]),FA('SWOOP','dash','wind','feather',['launch'])],u:FA('RED DOWNPOUR','rain','crystal','feather',['pierce'],{power:1.3})},
 void:{n:'EVENT HORIZON',d:'nothing escapes',c:0x1a0a3a,a:0x8ac4ff,s:[1.1,1,1.05],k:'pa bk pa cm|cm|void',
   sp:FA('SINGULARITY','zone','void','eye',['pull']),alt:FA('PHASE OUT','blink','void','ring',[],{self:['shield']}),x:[FA('GRAVITY HOOK','grab','void','ring',['pull']),FA('NULL RING','bolt','void','ring',['slow'])],u:FA('COLLAPSE POINT','burst','void','eye',['pull','launch'],{power:1.35})},
 ronin:{n:'KENSEI',d:'the blade and the spirit as one',c:0xffffff,a:0x6affd8,s:[1.15,1.05,1.05],
   sp:FA('MOON CUT','wave','blade','crescent',['pierce']),alt:FA('IAI DASH','dash','blade','sword',[]),x:[FA('THOUSAND CUTS','dash','blade','sword',['mark','pierce']),FA('SWORD FOREST','pillar','blade','sword',['launch'])],u:FA('BLADE TEMPEST','rain','blade','sword',['pierce'],{power:1.3})},
 quake:{n:'TECTONIC',d:'the ground itself fights',c:0xff7a2a,a:0x5a3a1a,s:[1.2,.92,.85],k:'el sm el ds|ds|earth',
   sp:FA('FAULT SPIRES','pillar','earth','spike',['launch']),alt:FA('LANDSLIDE','wave','earth','boulder',['push']),x:[FA('EPICENTER','slam','earth','boulder',['stun']),FA('ROCK BARRAGE','volley','earth','boulder',[])],u:FA('MAGNITUDE TEN','burst','earth','boulder',['launch','stun'],{power:1.4})},
 entropy:{n:'CATASTROPHE',d:'everything crumbles',c:0x5a5560,a:0xff2a3a,s:[1.2,1,1.1],k:'pa bk el cm|ds|decay',
   sp:FA('CRUMBLE','cone','poison','hand',['drain'],{range:14}),alt:FA('RUIN SPIRES','pillar','poison','spike',['launch']),x:[FA('TOUCH OF RUIN','grab','poison','hand',['pull','drain']),FA('DUST FIELD','zone','poison','skull',['slow','drain'])],u:FA('ENDTIMES','burst','poison','skull',['drain','launch'],{power:1.4})},
 sovereign:{n:'ARSENAL',d:'every stolen power at once',c:0x1a1a2a,a:0xff3a3a,s:[1.25,.95,1],k:'pa pa bk up|sm|spirit',
   sp:FA('STOLEN CANNON','volley','void','orb',['explode']),alt:FA('RAPTURE GRIP','grab','spirit','hand',['pull','stun']),x:[FA('COMPOUND SHOCK','rain','lightning','lightning',['chain','stun'],{count:8}),FA('IRON SPIRES','pillar','metal','spike',['launch'])],u:FA('APEX RAY','beam','void','eye',['explode','pierce'],{power:1.4})},
 strobe:{n:'ACCELERANT',d:'faster than the frame rate',c:0x3fe0c5,a:0xffffff,s:[.95,1.3,1],k:'jR jL jR jL jR jL|dk|time',
   sp:FA('AFTERIMAGE','dash','time','star',[]),alt:FA('REWIND','blink','time','star',[],{self:['heal']}),x:[FA('FRAME SHARDS','volley','time','shard',['slow']),FA('STOP FIELD','zone','time','star',['stun'])],u:FA('STOPPED SECOND','burst','time','star',['stun'],{power:1.3})},
 pyre:{n:'HELLBLOOM',d:'flames hot enough to burn himself',c:0x3a8aff,a:0xd8f0ff,s:[1.3,1,1.2],k:'jR el jR sk|cm|bluefire',
   sp:FA('AZURE LANCE','beam','fire','flame',['burn'],{colors:[0x3a8aff,0xd8f0ff]}),alt:FA('PYRE RING','zone','fire','flame',['burn'],{colors:[0x3a8aff,0xd8f0ff]}),
   x:[FA('BLUE BREATH','cone','fire','flame',['burn'],{colors:[0x3a8aff,0xd8f0ff],range:14,size:1.3,dur:1.2}),FA('FLAME PILLARS','pillar','fire','flame',['burn','launch'],{colors:[0x3a8aff,0xd8f0ff]})],u:FA('SUPERNOVA','burst','fire','flame',['burn','launch'],{power:1.4,colors:[0x3a8aff,0xffffff]})},
 warp:{n:'RIFTWALKER',d:'space folds around him',c:0x4a1a7a,a:0xffd23f,s:[1.05,1.1,1],k:'pa dk pa ax|ds|void',
   sp:FA('RIFT STEP','blink','void','ring',[]),alt:FA('PORTAL SNATCH','grab','void','ring',['pull']),x:[FA('GATE BARRAGE','volley','void','ring',[]),FA('MIST MAZE','zone','void','ring',['slow'])],u:FA('GATE TURRETS','summon','void','eye',['mark'],{power:1.3})},
 hex:{n:'BLACK SEAL',d:'every sigil at full strength',c:0x1a3a1a,a:0x5aff8a,s:[1.1,1,1.05],k:'pa bk pa bk ax|cm|curse',
   sp:FA('SIGIL CARDS','volley','shadow','card',['mark']),alt:FA('HEX CIRCLE','zone','shadow','eye',['slow','mark']),x:[FA('BINDING SEAL','grab','shadow','card',['stun']),FA('CURSE PILLARS','pillar','shadow','eye',['launch'])],u:FA('GRAND CURSE','rain','shadow','card',['mark','drain'],{power:1.3})},
 scathe:{n:'WRAITH',d:'you never see the blade',c:0x2a0a0a,a:0xff3a2a,s:[1.15,1.15,1.1],
   sp:FA('GHOST CUT','dash','blade','blade',['pierce']),alt:FA('VANISH','blink','shadow','blade',[],{self:['haste']}),x:[FA('RIBBON CUTS','zone','blade','blade',['mark']),FA('KNIFE HALO','orbit','blade','knife',[])],u:FA('RED HARVEST','rain','blade','knife',['pierce'],{power:1.3})},
 solstice:{n:'EQUINOX',d:'ice and fire at full blast',c:0xffffff,a:0xff5a1f,s:[1.15,1,1.05],k:'jR el bk sk|up|icefire',
   sp:FA('GLACIER LINE','wave','ice','snowflake',['freeze']),alt:FA('FURNACE BEAM','beam','fire','flame',['burn']),x:[FA('ICE SPIRES','pillar','ice','spike',['freeze','launch']),FA('FLASHFIRE','cone','fire','flame',['burn'],{range:15,size:1.5,dur:1.2})],u:FA('SOLSTICE BREAK','burst','ice','snowflake',['freeze','burn'],{power:1.4})},
 piston:{n:'REDLINE',d:'engines past their limit',c:0xff3a1a,a:0xffd23f,s:[1.1,1.3,1.1],
   sp:FA('REDLINE KICK','dash','metal','star',['push']),alt:FA('PISTON DROP','slam','metal','star',['launch']),x:[FA('EXHAUST BLAST','cone','fire','flame',['push','burn']),FA('GEAR SHIFT','blink','wind','star',[],{self:['haste']})],u:FA('TOP GEAR','dash','metal','star',['launch'],{power:1.5})},
 snare:{n:'CAPTURE',d:'nobody gets away',c:0x2a2a2a,a:0xffd23f,s:[1.05,1.1,.95],k:'lk hk lk ax|dk|light',
   sp:FA('BINDING CLOTH','grab','metal','ring',['pull','stun']),alt:FA('GLARE','zone','light','eye',['slow']),x:[FA('WEIGHTED SCARF','bolt','metal','ring',['stun']),FA('TAKEDOWN','slam','metal','ring',['stun'])],u:FA('NULL GAZE','beam','light','eye',['stun','slow'],{power:1.3,size:.8,dur:2.4})},
 marble:{n:'SHOWSTOPPER',d:'the whole stage is his',c:0xffd23f,a:0x3a1a6a,s:[1.05,1.05,1],k:'pa pa bk cm|cm|crystal',
   sp:FA('MARBLE VOLLEY','volley','crystal','orb',['stun']),alt:FA('PALM TRAP','grab','crystal','orb',['pull','stun']),x:[FA('VANISHING ACT','blink','crystal','star',[]),FA('GRAND FINALE','rain','crystal','orb',['stun'])],u:FA('BIG TOP','zone','crystal','star',['stun','pull'],{power:1.3})},
 legion:{n:'MULTIPLY',d:'there are more of him',c:0x3a3a3a,a:0xfff0d8,s:[1.05,1.05,1.05],k:'jR jL jR jL sm|ds|teal',
   sp:FA('DOUBLE TROUBLE','summon','spirit','fist',[]),alt:FA('CROWD RUSH','dash','spirit','fist',['push']),x:[FA('FIST BARRAGE','volley','spirit','fist',[]),FA('ESCORT RING','orbit','spirit','fist',[])],u:FA('ARMY OF ME','summon','spirit','fist',['push'],{power:1.4,count:3})},
 recoil:{n:'SNIPER NEST',d:'patience, then one shot',c:0x2a3a2a,a:0xffd23f,s:[1.15,.9,1.05],
   sp:FA('RAILSHOT','beam','metal','bullet',['pierce']),alt:FA('SPREAD SHOT','volley','metal','bullet',[]),x:[FA('MORTAR','rain','explosion','bomb',['explode']),FA('RECOIL HOP','blink','wind','bullet',[],{self:['haste']})],u:FA('ONE SHOT','bolt','explosion','bullet',['pierce','explode'],{power:1.5,size:2})},
 crimson:{n:'SANGUINE',d:'the thirst takes over',c:0xc4102a,a:0xffb0c0,s:[1.1,1.15,1.1],k:'el bk el bk sk|dk|blood',
   sp:FA('NEEDLE RUSH','dash','blood','knife',['lifesteal']),alt:FA('MIMIC STEP','blink','blood','heart',[],{self:['haste']}),x:[FA('NEEDLE FAN','volley','blood','knife',['lifesteal']),FA('EMBRACE','grab','blood','heart',['drain'])],u:FA('CRIMSON KISS','grab','blood','heart',['drain','stun'],{power:1.4})},
 sawback:{n:'RAZOR BLOOM',d:'blades from every pore',c:0xd8d8e0,a:0xff3a3a,s:[1.15,1,.95],k:'el el bk sm|sm|blade',
   sp:FA('BLADE GARDEN','pillar','blade','spike',['launch']),alt:FA('SHRAPNEL FAN','volley','blade','shard',['pierce'],{count:7}),x:[FA('SPINNING SAWS','orbit','blade','chakram',[]),FA('RAZOR CHARGE','dash','blade','blade',['pierce'])],u:FA('THOUSAND BLADES','burst','blade','blade',['pierce','launch'],{power:1.4})},
 resect:{n:'SURGEON',d:'the battlefield is the operating table',c:0x3a2a1a,a:0xffd8a0,s:[1.1,1,1],k:'pa el pa cm|cm|redcrackle',
   sp:FA('REBUILD SPIKES','pillar','earth','spike',['launch']),alt:FA('DISSECT','grab','earth','hand',['stun']),x:[FA('FLOOR REWRITE','wave','earth','spike',['launch']),FA('SPIKE CROWN','burst','earth','spike',['launch'],{size:1.3})],u:FA('OPERATING THEATER','zone','earth','spike',['launch','stun'],{power:1.35})},
 cushion:{n:'BURN MODE',d:'stored energy, all at once — lean and fast',c:0xffd23f,a:0xff7a1a,s:[1.3,1.15,1.15],k:'jR jR jL jR sm|sm|impact',
   sp:FA('STORED SHOT','bolt','earth','fist',['push'],{power:1.3}),alt:FA('BELLY DROP','slam','earth','fist',['launch']),x:[FA('SHOCKWAVE','burst','earth','ring',['push']),FA('LEAN RUSH','dash','earth','fist',['push'])],u:FA('FULL RELEASE','beam','earth','fist',['launch','push'],{power:1.45})},
 corrosa:{n:'ACID RUSH',d:'skating on her own acid',c:0x9aff3a,a:0xff6ad8,s:[1.05,1.2,1.05],k:'hk lk hk sk ax|dk|acid',
   sp:FA('ACID SURF','wave','poison','bubble',['poison']),alt:FA('ACID GLOBS','volley','poison','bubble',['poison'],{count:5}),x:[FA('ACID RAIN','rain','poison','bubble',['poison']),FA('CORROSION POOL','zone','poison','bubble',['slow','poison'])],u:FA('MELTDOWN','burst','poison','bubble',['poison','launch'],{power:1.35})},
 verdict:{n:'PURGE',d:'judgment without mercy',c:0x2a0a0a,a:0xff2a2a,s:[1.2,1.1,1.1],k:'el bk el bk el sk|dk|blood',
   sp:FA('EXECUTIONER DASH','dash','blade','knife',['pierce']),alt:FA('JUDGMENT KNIVES','volley','blade','knife',['mark']),x:[FA('TASTE OF GUILT','grab','blood','knife',['stun']),FA('SHADOW STEP','blink','shadow','knife',[],{self:['haste']})],u:FA('FINAL VERDICT','dash','blade','knife',['stun','pierce'],{power:1.45})},
 decree:{n:'FULL AUTHORITY',d:'the law, unrestrained',c:0xffffff,a:0x3a6aff,s:[1.15,1,1],k:'pa jR pa jR cm|cm|gold',
   sp:FA('STAR DECREE','bolt','light','star',['stun','explode'],{size:2.2,speed:30}),alt:FA('EDICT SHIELD','shield','light','star',[]),x:[FA('STARFALL','rain','light','star',[]),FA('SUMMONS','grab','light','star',['pull'])],u:FA('ORBITAL LAW','beam','light','star',['stun','launch'],{power:1.4})},
 skitter:{n:'STREET LEGEND',d:'the fastest thing on the street',c:0x2aff6a,a:0xffffff,s:[1.05,1.3,1],k:'lk lk lk hk sk|dk|wind',
   sp:FA('SKID BLITZ','dash','wind','star',['push']),alt:FA('FLICK SHOT','bolt','wind','star',['stun']),x:[FA('ROOF HOP','blink','wind','star',[],{self:['haste']}),FA('PEBBLE STORM','volley','earth','star',[])],u:FA('MIDNIGHT RUN','dash','wind','star',['launch'],{power:1.35})},
 oldguard:{n:'LAST STAND',d:'too stubborn to fall',c:0xd8b080,a:0xffffff,s:[1.25,.95,.85],k:'jR jL jR el up|sm|impact',
   sp:FA('IRON KNUCKLE','dash','metal','fist',['push']),alt:FA('GUARD UP','shield','metal','fist',[]),x:[FA('HAYMAKER DROP','slam','earth','fist',['launch']),FA('KNUCKLE STORM','cone','metal','fist',['push'],{range:10,dur:1})],u:FA('ONE MORE ROUND','burst','metal','fist',['launch','stun'],{power:1.45})},
 hopstar:{n:'ENCORE STAGE',d:'the crowd is on its feet',c:0xff6ad8,a:0x6af0ff,s:[1.05,1.15,1],k:'hk lk hk ax|ds|sound',
   sp:FA('STAGE DIVE','slam','sound','note',['stun']),alt:FA('HIGH NOTE','burst','sound','note',['stun'],{size:1.3}),x:[FA('MELODY SHOTS','volley','sound','note',[]),FA('BACKFLIP','blink','sound','note',[],{self:['haste']})],u:FA('FINALE','zone','sound','note',['stun'],{power:1.3})},
 headliner:{n:'SHOWTIME',d:'cameras rolling, maximum might',c:0xffd23f,a:0xff3a6a,s:[1.15,1.1,1],k:'jR jL jR up|dk|gold',
   sp:FA('STAR DIVE','dash','light','star',['launch']),alt:FA('AUTOGRAPH SHOT','bolt','light','star',['mark']),x:[FA('TOUCHDOWN','slam','light','star',['launch']),FA('SPOTLIGHT RING','orbit','light','star',[])],u:FA('PRIME TIME BEAM','beam','light','star',['launch'],{power:1.4})},
 heir:{n:'FULL POWER',d:'past one hundred percent',c:0x2aff6a,a:0xff3a3a,s:[1.25,1.15,1.15],k:'hk lk hk sk ax|up|ofa',
   sp:FA('FLICK CANNON','bolt','wind','ring',['push'],{size:1.6,speed:40}),alt:FA('SHOOT DIVE','slam','wind','ring',['launch']),
   x:[FA('WHIP NET','grab','shadow','hand',['pull','stun']),FA('GEARSHIFT RUSH','dash','lightning','lightning',['launch'])],u:FA('HUNDRED PERCENT','burst','wind','fist',['launch','push'],{power:1.5,size:1.6})},
 chimera:{n:'FESTER',d:'the rot spreads',c:0x4a5a1a,a:0xd8f03a,s:[1.15,1,1.05],k:'el bk el bk sm|sm|acid',
   // FESTER's real moves are custom (MAGGOT SWARM, RIB CAGE, GUT ROPE, PUTRID BLOAT, MASS GRAVE) — see the end of chimera.js
   sp:FA('MAGGOT SWARM','bolt','poison','orb',['slow']),alt:FA('RIB CAGE','burst','metal','spike',['stun']),
   x:[FA('GUT ROPE','grab','blood','ring',['pull']),FA('PUTRID BLOAT','burst','poison','orb',['push','slow'])],u:FA('MASS GRAVE','pillar','blood','spike',['launch'],{count:6,power:1.4})},
 hollow:{n:'ECLIPSE',d:'the shadow swallows the frame',c:0x0a0810,a:0xd08aff,s:[1.1,1.12,1.05],
   sp:FA('VOID LUNGE','dash','void','blade',['pull','mark']),alt:FA('HUSH FIELD','zone','shadow','orb',['slow','drain'],{range:14}),
   x:[FA('GRAVE MARK','bolt','void','skull',['mark','stun']),FA('SHADE STEP','blink','shadow','bat',['lifesteal'])],u:FA('BLACK SUN','burst','void','orb',['pull','explode'],{size:1.6,power:1.35})},
 hemlock:{n:'BLOOD MOON',d:'the hunt turns red',c:0x3a0a0a,a:0xff3a2a,s:[1.12,1.08,1.05],
   // keeps his bow (J / K) and X arrows; the specials become a moonlit hunter's kit
   sp:FA('BLOODLINE VOLLEY','volley','blood','arrow',['pierce'],{count:6,speed:58,range:30}),alt:FA('SNARE LINE','grab','metal','ring',['pull','stun']),
   x:[FA('PREDATOR\'S MARK','beam','blood','eye',['mark','slow'],{range:30}),FA('HAMSTRING','dash','blade','knife',['slow'])],u:FA('RED MOON RAIN','rain','blood','arrow',['pierce','slow'],{count:12,power:1.35})},
 torrent:{n:'FULL THROTTLE',d:'no holding back',c:0xffffff,a:0x2a8aff,s:[1.2,.95,1.1],k:'pa jR jR jL cm|cm|spirit',
   sp:FA('TORRENT BEAM','beam','spirit','orb',['push','launch'],{size:2.1,range:34,dur:1.5,power:1.25}),alt:FA('GATLING FINGERS','volley','spirit','bullet',['pierce'],{count:12,speed:56,power:1}),
   x:[FA('SHOCK OUTPUT','burst','lightning','ring',['stun']),FA('GROUND BLAST','pillar','spirit','orb',['launch'],{count:4})],u:FA('OVERLOAD CANNON','beam','spirit','orb',['launch','explode'],{size:2.6,range:40,dur:3.4,power:1.6})},
 zanshin:{n:'RESONANCE',d:'the spirit inside, unleashed',c:0x0a0a0a,a:0xff2a2a,s:[1.2,1.1,1.1],k:'el bk el bk ds|cm|spirit',
   sp:FA('BLACK CRESCENT','wave','spirit','crescent',['pierce'],{colors:[0x0a0a0a,0xff2a2a]}),alt:FA('INSTANT STEP','dash','spirit','sword',[]),
   x:[FA('SPIRIT ROAR','burst','spirit','ring',['stun','push'],{size:1.4}),FA('CRESCENT FLURRY','volley','spirit','crescent',[],{colors:[0x0a0a0a,0xff2a2a]})],u:FA('SOUL CANNON','beam','spirit','crescent',['launch','pierce'],{power:1.4,colors:[0x1a0a0a,0xff2a2a]})}};

/* ---------- combos for each mode (built like uniqatk.js) ---------- */
(function(){for(const id in FORMS){const F=FORMS[id];if(!F.k)continue;const [c,h,fx]=F.k.split('|');const key='f_'+id;UATK[key]={c,h,fx};
  const toks=c.split(' '),raw=toks.reduce((s,t)=>s+TPL[t].dmg,0),k=15/raw*(toks.length>3?1.08:1),sp=toks.length>=6?1.4:1;
  toks.forEach((t,i)=>{const M=Object.assign({},TPL[t]);M.st/=sp;M.ac/=sp;M.rc/=sp;M.dmg=+(M.dmg*k).toFixed(1);const last=i===toks.length-1;
    if(last){M.launch=true;M.heavy=true;M.kb=Math.max(M.kb,9);M.up=Math.max(M.up,5);}else{delete M.launch;if(t!=='ax')delete M.heavy;delete M.shock;M.kb=Math.min(M.kb,4);M.up=Math.min(M.up,2);}
    if(!last)M.next='u_'+key+'_'+(i+1);MOVES['u_'+key+'_'+i]=M;});
  const H=Object.assign({},TPL[h]);H.st=Math.max(.24,H.st);H.rc=Math.max(.36,H.rc);H.dmg=+Math.max(11,H.dmg).toFixed(1);H.launch=true;H.heavy=true;H.kb=Math.max(H.kb,10);H.vfx=2;MOVES['u_'+key+'_H']=H;}})();

/* ---------- the mode version of a fighter ---------- */
const fmAbil=(m,F)=>sanitizeAbil(Object.assign({name:m[0],form:m[1],style:m[2],shape:m[3],fx:m[4],colors:[F.c,F.a]},m[5]||{}));
function modeKey(base){return base&&HEROES.some(h=>h.id===base.id)?KIT(base,'elem'):null;}
function modeHero(base){if(base._mode)return base._mode;const id=modeKey(base),F=FORMS[id];if(!F)return null;
  const sp=fmAbil(F.sp,F),spAlt=fmAbil(F.alt,F),ult=fmAbil(F.u,F);
  const H=Object.assign({},base,{as:Object.assign({},base.as||{},{elem:KIT(base,'elem'),alt:KIT(base,'alt'),wpn:F.k?'f_'+id:KIT(base,'wpn')}),
    special:'cab',cab:{sp,spAlt,ult,ultAlt:base.cab&&base.cab.ultAlt},ult:'cab',spName:sp.name,ultName:ult.name,specCD:cabSpecTime(sp),
    color:F.a,accent:F.c,css:'#'+F.a.toString(16).padStart(6,'0'),pow:(base.pow||1)*F.s[0],spd:(base.spd||1)*F.s[1],
    _xm:F.x.map(m=>fmAbil(m,F)),_fbase:base,_form:F});
  base._mode=H;return H;}
function baseHero(f){return f.hero._fbase||f.hero._bone||f.hero;}
function hasMode(f){if(!f||!f.hero)return false;const b=baseHero(f),k=modeKey(b);return k==='marrow'||!!FORMS[k];}
function inMode(f){return !!(f&&f.hero&&(f.hero._fbase||f.hero._bone));}
function modeName(f){const b=baseHero(f),k=modeKey(b);return k==='marrow'?'DREAD':FORMS[k]?FORMS[k].n:'';}
const FM_NO=['ult','special','grabbed','held','frozen','stun','bstun','framed'];
function canMode(f){return hasMode(f)&&!f.dead&&!f.downed&&FM_NO.indexOf(f.state)<0&&BRK_STATES.indexOf(f.state)<0&&!(f._formCD>game.time);}
function setMode(f,on){if(!f||inMode(f)===!!on)return;const b=baseHero(f);
  if(modeKey(b)==='marrow'){setForm(f,on);}
  else{const H=on?modeHero(b):b;if(!H)return;const F=FORMS[modeKey(b)];f.hero=H;f._formCD=game.time+1.5;f.stolen=null;f.stolenT=0;
    f.take=(f.take||1)*(on?F.s[2]:1/F.s[2]);modeSkin(f,on?F:null);
    const c=f.chest(new V3());
    if(on){ring(new V3(f.pos.x,f.pos.y+.2,f.pos.z),F.a,5,.45,true,2.6);ring(c,F.c,3.4,.35,false,2.6);burst(ADD,c,50,{colors:[F.c,F.a,0xffffff],speed:8,up:3,life:.7,size:.35,size1:0,bright:2.6});flashLight(c,F.a,10);}
    else burst(ADD,c,24,{colors:[b.color,b.accent],speed:6,life:.4,size:.25,size1:0,bright:2.2});
    xSnd(f.pos,()=>{AU.whoosh(true);if(on)AU.boom&&AU.boom(false);});
    if(f===ME){announceSmall(on?F.n+' MODE — '+F.d.toUpperCase():'BASE MODE');if(typeof buildSlots==='function')buildSlots();}}
  if(f===ME&&on)emitEv('modeMe',f);}
// recolor: bright parts → accent glow, mid → mode color, dark → deep tint (originals restored on switching back)
function modeSkin(f,F){f.rig.root.traverse(o=>{if(!o.isMesh||!o.material||!o.material.color||o.userData.noTint)return;
  if(F){if(!o.userData.fmOrig){o.userData.fmOrig=o.material;o.material=o.material.clone();}const c=o.userData.fmOrig.color.clone().convertLinearToSRGB(),l=(c.r+c.g+c.b)/3;
    const mid=new THREE.Color(F.c).convertSRGBToLinear(),acc=new THREE.Color(F.a).convertSRGBToLinear();
    if(l>.6)o.material.color.copy(acc);else if(l>.3)o.material.color.copy(mid);else o.material.color.copy(mid).multiplyScalar(.25);
    if(o.material.emissive){o.material.emissive.copy(l>.6?acc:mid);o.material.emissiveIntensity=l>.6?.9:.15;}}
  else if(o.userData.fmOrig){o.material.dispose();o.material=o.userData.fmOrig;o.userData.fmOrig=null;}});}

/* ---------- switching: the SWITCH MODE action (5) — processed by the host from each fighter's intent ---------- */
function modeReq(f){if(NET.role==='client')return;if(!hasMode(f))return;if(!canMode(f)){f._fmQ=game.time+1.2;return;}f._fmQ=0;const on=!inMode(f);setMode(f,on);if(NET.role==='host')netEvent({k:'fmode',id:f.id,on:on?1:0});}
onEv('net:fmode',e=>{const f=FS.find(q=>q.id===e.id);if(f)setMode(f,!!e.on);});
let FM_PREV=false;onEv('intent',()=>{if(!ME)return;const d=pressed.has('Digit5');if(d&&!FM_PREV){ME.intent.awk=true;netPressAcc|=1024;}FM_PREV=d;});
onEv('tick',dt=>{for(const f of FS){
  if(f.intent&&f.intent.awk){f.intent.awk=false;modeReq(f);}else if(f._fmQ&&f._fmQ>game.time&&canMode(f))modeReq(f);
  if(f.isBot&&NET.role!=='client'&&hasMode(f)&&!f.dead&&Math.random()<dt*.05&&canMode(f))modeReq(f);
  // mode aura
  const F=f.hero._form;if(F&&!f.dead&&Math.random()<.5&&nearCam(f.pos,40)){const col=Math.random()<.5?F.a:F.c;
    burst(ADD,TMP2.set(f.pos.x+rand(-.45,.45),f.pos.y+rand(.1,2),f.pos.z+rand(-.45,.45)),1,{colors:[col,0xffffff],speed:.8,up:3,life:.4,size:.25,size1:0,bright:2,rad:.25});}}
  const ch=$('modeChip');if(ch){const on=ME&&inMatch()&&hasMode(ME)&&!ME.dead;ch.style.display=on?'block':'none';
    if(on){const m=inMode(ME),k=typeof KB_NAMES!=='undefined'&&typeof kbLabel==='function'?kbLabel('awk'):'5';ch.innerHTML=`<kbd>${k}</kbd> ${m?'MODE: <b>'+modeName(ME)+'</b>':'MODE: BASE'}${ME._formCD>game.time?' <i>…</i>':''}`;ch.style.setProperty('--c',ME.hero.css);}}});
onEv('matchEnd',()=>FS.forEach(f=>{if(f.hero&&f.hero._fbase){f.take=(f.take||1)/f.hero._form.s[2];f.hero=f.hero._fbase;try{modeSkin(f,null);}catch(e){}}}));
(function(){if(!$('modeChip')){const d=document.createElement('div');d.id='modeChip';document.body.appendChild(d);}})();
;

/* ======================== BEAMS ======================== */
/* BEAMS — every beam can be steered, and beams that meet head-on CLASH.
   STEERING: while firing a beam you turn it with the mouse/camera (bots track their target) and can walk slowly.
     Special beams turn at 2.6 rad/s, ultimate beams at 1.8 rad/s.
   CLASH: when two enemies' beams meet, both stop where they collide and a struggle begins. A blazing ball of energy
     sits at the meeting point and slides toward whoever is losing. MASH light / heavy / special / jump to push.
     Beam power matters too (ultimate beams and Torrent push harder). Push it all the way (or be ahead after 5 s) and your
     beam blasts through: the loser takes a big hit and is thrown back; the winner's beam carries on.
   The host decides the struggle online; clients send their mashes and show the host's clash. */
const BEAM_TURN=2.6,BEAM_TURN_U=1.8,BEAM_WALK=2.4,CLASH_T=5;
const CLASH=new Map();   // key 'idA|idB' -> clash
function activeBeams(){const L=[];
  for(const w of CABW){if(w.type!=='beam'||!w.mesh||!w.mesh.parent)continue;const f=w.f;if(!f||f.dead||f.state!==w.st||f.stateT<w.from)continue;
    const d=new V3(0,0,1).applyQuaternion(w.mesh.quaternion);
    L.push({f,o:w.mesh.position,d,L:w.mesh.scale.z,r:Math.max(.4,w.mesh.scale.x),ult:f.state==='ult',pw:(w.A.power||1)*(f.state==='ult'?2:1)*(heroIs(f,'torrent')?1.35:1),kind:'cab',w});}
  for(const f of FS){if(f.dead||f.state!=='ult'||!f.beamDir||!f.rig.beam||!f.rig.beam.group.visible)continue;
    L.push({f,o:f.chest(new V3()).addScaledVector(f.beamDir,.7),d:f.beamDir,L:f.beamLen||48,r:1.1,ult:true,pw:2.4,kind:'ba'});}
  return L;}
function beamOf(B,f){return B.find(b=>b.f===f);}
function inClash(f){for(const c of CLASH.values())if(c.a===f||c.b===f)return c;return null;}
function angTo(a,b){let d=b-a;while(d>Math.PI)d-=6.2832;while(d<-Math.PI)d+=6.2832;return d;}

/* ---------- steering ---------- */
onEv('tick',dt=>{if(!inMatch())return;const B=activeBeams();
  for(const b of B){const f=b.f;if(inClash(f))continue;
    let want=f.face;if(f.isBot){const T=tgtOf(f,45);if(T)want=Math.atan2(T.pos.x-f.pos.x,T.pos.z-f.pos.z);}else if(f.intent)want=f.intent.aim;
    const mx=(b.ult?BEAM_TURN_U:BEAM_TURN)*dt,da=angTo(f.face,want);f.face+=Math.max(-mx,Math.min(mx,da));
    if(b.kind==='ba'){f.beamDir=f.fwd();f.beamLen=clearLen(f.pos,f.beamDir,48,f.chest(TMP2).y);}
    // slow walk while beaming
    const I=f.intent;if(I&&!f.isBot&&(I.wx||I.wz)&&f.onGround){const nx=f.pos.x+I.wx*BEAM_WALK*dt,nz=f.pos.z+I.wz*BEAM_WALK*dt;
      if(Math.abs(nx)<BOUND&&Math.abs(nz)<BOUND&&!insideBld(nx,nz,.4,f.pos.y+1)){f.pos.x=nx;f.pos.z=nz;}}}});

/* ---------- clash detection (host / offline) ---------- */
// closest points between two segments (in 3D)
function segClose(p1,d1,L1,p2,d2,L2){const r=new V3().subVectors(p1,p2),a=L1*L1,e=L2*L2,b=L1*L2*d1.dot(d2),c=L1*d1.dot(r),f=L2*d2.dot(r);
  const den=a*e-b*b;let s=den>1e-6?clamp((b*f-c*e)/den,0,1):0,t=(b*s+f)/e;if(t<0){t=0;s=clamp(-c/a,0,1);}else if(t>1){t=1;s=clamp((b-c)/a,0,1);}
  const q1=p1.clone().addScaledVector(d1,L1*s),q2=p2.clone().addScaledVector(d2,L2*t);return {dist:q1.distanceTo(q2),s,t,q1,q2};}
onEv('tick',dt=>{if(!inMatch()||NET.role==='client')return;const B=activeBeams();
  for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const A=B[i],C=B[j];if(A.f===C.f||ally(A.f,C.f)||inClash(A.f)||inClash(C.f))continue;
    if(A.d.dot(C.d)>-.25)continue;const k=segClose(A.o,A.d,A.L,C.o,C.d,C.L);if(k.dist>A.r+C.r+1.1)continue;
    const span=A.o.distanceTo(C.o)||1,u=clamp(A.o.distanceTo(k.q1.clone().lerp(k.q2,.5))/span,.15,.85);
    clashStart(A.f,C.f,u);}});
function clashStart(a,b,u){const c={a,b,u,t:0,ma:0,mb:0,fx:null,sync:0};CLASH.set(a.id+'|'+b.id,c);
  if(NET.role==='host')netEvent({k:'bclash',s:'start',a:a.id,b:b.id,u});
  [a,b].forEach(f=>{if(f===ME){announce('BEAM CLASH!',f.hero.css);}});
  feed(`<b style="--c:${a.hero.css}">${esc(a.name)}</b> and <b style="--c:${b.hero.css}">${esc(b.name)}</b> BEAM CLASH!`);}
onEv('net:bclash',e=>{const a=FS.find(f=>f.id===e.a),b=FS.find(f=>f.id===e.b);if(!a||!b)return;const key=a.id+'|'+b.id;
  if(e.s==='start'){if(!CLASH.has(key))CLASH.set(key,{a,b,u:e.u,t:0,ma:0,mb:0,fx:null});}
  else if(e.s==='upd'){const c=CLASH.get(key);if(c)c.u=e.u;}
  else if(e.s==='end'){const c=CLASH.get(key);if(c)clashEnd(c,e.w===a.id?a:e.w===b.id?b:null,true);}});

/* ---------- the struggle ---------- */
const CLASH_KEYS=['KeyJ','KeyK','Digit1','Space','KeyL'];
addEventListener('keydown',e=>{if(e.repeat||!ME||!inMatch())return;const k=typeof mapKey==='function'?mapKey(e.code):e.code;if(CLASH_KEYS.indexOf(k)<0)return;const c=inClash(ME);if(!c)return;
  if(NET.role==='client')netSay({k:'bmash',id:ME.id});else{if(c.a===ME)c.ma++;else c.mb++;}c.pop=1;});
onEv('x:bmash',e=>{if(NET.role!=='host')return;const f=FS.find(q=>q.id===e.id);const c=f&&inClash(f);if(!c)return;if(c.a===f)c.ma++;else c.mb++;});
onEv('tick',dt=>{if(!CLASH.size)return;const B=activeBeams();
  for(const c of [...CLASH.values()]){c.t+=dt;const ba=beamOf(B,c.a),bb=beamOf(B,c.b);
    if(!ba||!bb||c.a.dead||c.b.dead){clashEnd(c,null);continue;}
    // hold both beams in place (their timers pause), face each other
    if(!c.hold)c.hold=new Map([[c.a,c.a.stateT],[c.b,c.b.stateT]]);
    if(!c.wt)c.wt=new Map([[ba,ba.w&&ba.w.t],[bb,bb.w&&bb.w.t]]);[ba,bb].forEach(b=>{if(b.w){const k=[...c.wt.keys()].find(x=>x.w===b.w);if(k&&c.wt.get(k)!=null)b.w.t=c.wt.get(k);}});
    [c.a,c.b].forEach(f=>{const h=c.hold.get(f);if(h!=null)f.stateT=h;if(f.state==='ult'&&f.uEnd<99)f.uEnd=Math.max(f.uEnd,f.stateT+.4);});
    c.a.face=Math.atan2(c.b.pos.x-c.a.pos.x,c.b.pos.z-c.a.pos.z);c.b.face=Math.atan2(c.a.pos.x-c.b.pos.x,c.a.pos.z-c.b.pos.z);
    if(NET.role!=='client'){
      if(c.a.isBot&&Math.random()<dt*rand(4,8))c.ma++;if(c.b.isBot&&Math.random()<dt*rand(4,8))c.mb++;
      c.ra=(c.ra||0)*Math.exp(-dt*1.6)+c.ma;c.rb=(c.rb||0)*Math.exp(-dt*1.6)+c.mb;c.ma=c.mb=0;
      const pa=ba.pw*(1+c.ra*.13),pb=bb.pw*(1+c.rb*.13);c.u=clamp(c.u+(pa-pb)/(pa+pb)*dt*.9,0,1);
      if(NET.role==='host'&&(c.sync-=dt)<=0){c.sync=.12;netEvent({k:'bclash',s:'upd',a:c.a.id,b:c.b.id,u:+c.u.toFixed(3)});}
      if(c.u>=.97)clashEnd(c,c.a);else if(c.u<=.03)clashEnd(c,c.b);else if(c.t>CLASH_T)clashEnd(c,c.u>=.5?c.a:c.b);}
    if(CLASH.has(c.a.id+'|'+c.b.id))clashDraw(c,ba,bb,dt);}});
function clashPoint(c,ba,bb){const oa=ba.o,ob=bb.o;return oa.clone().lerp(ob,c.u);}
function clashDraw(c,ba,bb,dt){const P=clashPoint(c,ba,bb);
  // cut both beams at the meeting point
  [[ba,P],[bb,P]].forEach(([b,p])=>{const L=Math.max(.3,b.o.distanceTo(p));if(b.kind==='cab'){b.w.mesh.scale.z=L;}else{b.f.beamLen=L;}});
  if(!c.fx){const g=new THREE.Group();const core=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.95,depthWrite:false}));
    const ga=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),new THREE.MeshBasicMaterial({color:c.a.hero.color,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false}));
    const gb=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),new THREE.MeshBasicMaterial({color:c.b.hero.color,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false}));
    g.add(core,ga,gb);scene.add(g);c.fx={g,core,ga,gb,sn:0};}
  const F=c.fx,s=1.4+Math.sin(c.t*30)*.18+Math.min(1,c.t)*.6;F.g.position.copy(P);F.core.scale.setScalar(s*.6);F.ga.scale.setScalar(s*(1.1+.25*(1-c.u)));F.gb.scale.setScalar(s*(1.1+.25*c.u));
  F.ga.position.set(-.25,0,0);F.gb.position.set(.25,0,0);F.g.rotation.y=c.a.face+Math.PI/2;
  if(nearCam(P,70)){burst(ADD,P,4,{colors:[c.a.hero.color,c.b.hero.color,0xffffff],speed:12,life:.35,size:.3,size1:0,bright:2.8});
    if(Math.random()<dt*6)ring(P,Math.random()<.5?c.a.hero.color:c.b.hero.color,2.5+Math.random()*2,.25,false,2.6);if(Math.random()<dt*3)flashLight(P,0xffffff,8);}
  if(ME&&(c.a===ME||c.b===ME||P.distanceTo(ME.pos)<30)){shake(.06,P);if((F.sn-=dt)<=0){F.sn=.18;const s0=AU.scale;AU.scale=sndAt(P);AU.zap&&AU.zap(.6);AU.hit&&AU.hit(.5);AU.scale=s0;}}
  // HUD tug-of-war for the player
  const box=$('clashP');if(box&&(c.a===ME||c.b===ME)){box.classList.add('on');const mine=c.a===ME?c.u:1-c.u;box.querySelector('i').style.width=Math.round(mine*100)+'%';
    if(c.pop){c.pop=0;box.classList.remove('pp');void box.offsetWidth;box.classList.add('pp');}}}
function clashEnd(c,winner,fromNet){CLASH.delete(c.a.id+'|'+c.b.id);if(c.fx){scene.remove(c.fx.g);c.fx.g.children.forEach(m=>{m.geometry.dispose();m.material.dispose();});c.fx=null;}
  if(c.a===ME||c.b===ME){const box=$('clashP');if(box)box.classList.remove('on');}
  if(NET.role==='host'&&!fromNet)netEvent({k:'bclash',s:'end',a:c.a.id,b:c.b.id,w:winner?winner.id:0});
  if(!winner)return;const loser=winner===c.a?c.b:c.a,p=loser.chest(new V3());
  burst(ADD,p,90,{colors:[winner.hero.color,winner.hero.accent,0xffffff],speed:16,up:4,life:.7,size:.45,size1:0,bright:2.8});ring(new V3(loser.pos.x,loser.pos.y+.2,loser.pos.z),winner.hero.color,7,.5,true,2.6);
  flashLight(p,winner.hero.color,18);shake(.5,p);xSnd(p,()=>{AU.boom(true);});
  if(NET.role!=='client'&&!loser.dead){loser.invuln=0;const pw=heroIs(winner,'torrent')?1.2:1;applyHit(winner,loser,{dmg:24*pw,kb:18,up:11,launch:true,heavy:true,pt:p,ult:true});}
  if(winner===ME)announce('CLASH WON!',winner.hero.css);else if(loser===ME)announceSmall('OVERPOWERED!');
  feed(`<b style="--c:${winner.hero.css}">${esc(winner.name)}</b> won the beam clash!`);
  if(winner===ME&&typeof achGive==='function')achGive('clash');}
// no beam damage while clashing (the beams are stopped at the meeting point)
// is this fighter firing (or winding up) a beam?
function beamMove(f){const h=f.hero,C=h.cab;
  if(f.state==='special'){if(f.xmOn)return !!(f.xmA&&f.xmA.form==='beam');if(h.special==='cab'&&C){const A=f.specVar==='alt'?(C.spAlt||C.sp):C.sp;return !!(A&&A.form==='beam');}return false;}
  if(f.state==='ult'){if(h.ult==='bloodarrow'&&!f.ultAlt)return true;if(C){const A=f.ultAlt&&KIT(h,'alt')==='cab'?C.ultAlt:(h.ult==='cab'?C.ult:null);return !!(A&&A.form==='beam');}}return false;}
// beams do no damage while clashing; and someone winding up a beam aimed back at the shooter isn't knocked out of it,
// so their beam comes out and the two clash
const _bmLine=lineFoes;lineFoes=function(f){if(CLASH.size&&inClash(f))return [];const L=_bmLine.apply(this,arguments);
  if(!L.length)return L;return L.filter(o=>{if(!beamMove(o)||o.stateT>.9)return true;const dx=f.pos.x-o.pos.x,dz=f.pos.z-o.pos.z,l=Math.hypot(dx,dz)||1,fw=o.fwd(TMP2);
    return (fw.x*dx+fw.z*dz)/l<.55;});};
onEv('matchEnd',()=>{[...CLASH.values()].forEach(c=>clashEnd(c,null,true));});
(function(){if(!$('clashP')){const d=document.createElement('div');d.id='clashP';d.innerHTML='<b>BEAM CLASH!</b><span>MASH J · K · 1 · SPACE</span><div class="cbar"><i></i></div>';document.body.appendChild(d);}
  if(typeof ACH!=='undefined'&&!ACH.some(a=>a.id==='clash'))ACH.push({id:'clash',n:'OVERPOWERED',d:'Win a beam clash'});})();
;

/* ======================== POWER ======================== */
/* POWER — moves hit with the destructive force of the show.
   · Specials, ultimates and heavy attacks hit harder and throw people much further:
       specials ×1.2 damage, ultimates ×1.25, heavy attacks ×1.15; knockback ×1.4, launch height ×1.2
   · Big hits wreck their surroundings: the ground craters, cars, benches, signs and vending machines in the blast
     radius are destroyed, rubble flies, a dust shockwave rolls out, and walls next to the impact crack open.
   · Ultimates release a shockwave the moment they fire, smashing everything around the user.
   · Explosions are 20% bigger. */
const PW={dmgSp:1.2,dmgUlt:1.25,dmgHeavy:1.15,kb:1.4,up:1.2,lastT:0};
const _pwHit=applyHit;applyHit=function(att,def,o){
  if(o&&att&&att!==def&&!o._pw){const ult=att.state==='ult'||o.ult,sp=att.state==='special',hv=o.heavy||(att.state==='attack'&&MOVES[att.moveName]&&MOVES[att.moveName].heavy);
    if(ult||sp||hv){o=Object.assign({},o,{_pw:1});o.dmg=(o.dmg||0)*(ult?PW.dmgUlt:sp?PW.dmgSp:PW.dmgHeavy);if(o.kb)o.kb*=PW.kb;if(o.up)o.up*=PW.up;}}
  return _pwHit.call(this,att,def,o);};
// destruction around an impact point
function smashArea(p,R,big){if(NET.role!=='client')props.forEach(pp=>{if(!pp.broken&&Math.hypot(pp.x-p.x,pp.z-p.z)<R+pp.r)breakProp(pp);});
  if(!nearCam(p,90))return;const g=TMP2.set(p.x,Math.max(.2,(p.y||0)+.2),p.z).clone();
  crater(p.x,p.z,R*.6,null);dust(g,Math.min(28,Math.round(8+R*3)),1+Math.min(R,8)*.2);debris(TMP3.set(p.x,(p.y||0)+.6,p.z).clone(),Math.min(16,Math.round(4+R*1.6)),0,8+R*1.5,Math.min(.5,.25+R*.04));
  ring(TMP3.set(p.x,(p.y||0)+.15,p.z).clone(),0xd8ccb8,R*2.4,.5,true,1.2);
  // walls right next to the impact crack open
  for(let k=0;k<6;k++){const a=k/6*6.283,x=p.x+Math.cos(a)*(R*.6+.8),z=p.z+Math.sin(a)*(R*.6+.8);
    if(insideBld(x,z,0,(p.y||0)+1.2)){if(typeof wallCrack==='function')wallCrack(new V3(x-Math.cos(a)*.9,(p.y||0)+1.4,z-Math.sin(a)*.9),new V3(-Math.cos(a),0,-Math.sin(a)),Math.min(4,1.4+R*.4));
      debris(new V3(x-Math.cos(a),(p.y||0)+1.6,z-Math.sin(a)),5,0,7,.35);break;}}
  if(big)xSnd(p,()=>{AU.boom(true);AU.crash&&AU.crash();});}
onEv('hit',(att,def,dmg,o)=>{if(!def||!inMatch()||!(dmg>=13||(att&&att.state==='ult'&&dmg>=6)))return;const now=game.time;if(now-PW.lastT<.12)return;PW.lastT=now;
  const ult=att&&att.state==='ult';smashArea(def.pos.clone(),clamp(1.4+dmg*.09,2,5)*(ult?1.4:1),ult||dmg>=22);});
onEv('ult',f=>{if(f.hero&&f.hero.ult==='legacy')return;setTimeout(()=>{if(!inMatch()||f.dead)return;const p=f.pos.clone();smashArea(p,5.5,true);ring(TMP2.set(p.x,p.y+1,p.z).clone(),f.hero.color,9,.55,false,2.4);shake(.7,p);},420);});
const _pwExp=explosion;explosion=function(pos,radius){const a=[...arguments];a[1]=(radius||1)*1.2;return _pwExp.apply(this,a);};
;
