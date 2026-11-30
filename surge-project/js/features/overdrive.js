/* OVERDRIVE — a game mode: arena rules (no storm, respawn after 3 s, first to 25 kills, 8-minute clock) with every
   cooldown switched off. Specials and back-specials, the extra moves (3/4/5), dashes, air-dashes, wall-climb,
   attack lockouts and hero-specific timers all read as ready every frame, and the ultimate meter is always full.
   Everything else (damage, guard breaks, stuns, combo rules) is untouched. Chosen in the TYPE row as OVERDRIVE. */
const OD_ZERO=['dashCD','atkCDL','atkCDH','climbCD'];
function odClear(f){if(f.dead)return;
  if(f._spc){f._spc.n=0;f._spc.alt=0;}
  if(f.xcd){f.xcd[0]=0;f.xcd[1]=0;}
  for(const k of OD_ZERO)if(f[k])f[k]=0;
  // any other per-hero cooldown kept on the fighter as a number named …CD / …Cd
  if(!f._odKeys||f._odKeysT<game.time){f._odKeysT=game.time+2;f._odKeys=Object.keys(f).filter(k=>/(CD|Cd)$/.test(k)&&typeof f[k]==='number'&&OD_ZERO.indexOf(k)<0);}
  for(const k of f._odKeys)if(f[k]>0)f[k]=0;
  if(f.state!=='ult')f.meter=100;}
const _odUpd=Fighter.prototype.update;
Fighter.prototype.update=function(dt){const on=isOverdrive()&&inMatch();if(on)odClear(this);const r=_odUpd.apply(this,arguments);if(on)odClear(this);return r;};
onEv('matchStart',()=>{if(!isOverdrive())return;setTimeout(()=>{if(inMatch()&&isOverdrive())announceSmall('⚡ OVERDRIVE — NO COOLDOWNS. EVERYTHING IS ALWAYS READY');},3800);});
