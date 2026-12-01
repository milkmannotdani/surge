/* BALANCE PASS — tuned from 1,892 bot-vs-bot duels (every fighter against every other, both spawn sides, PRO-level
   AI, arena rules). Before this pass HEMLOCK won 96% of his duels, SNARE 91%, ENTROPY 85%, SOLSTICE 72% and a group
   of others 65–68%. pow scales all of a fighter's damage; take scales the damage they receive; specCD is the special's cooldown in seconds.
   A second pass buffed the bottom tier (Hopstar, Quill, Gale, Nitro, Ronin, Bastion, Recoil, Skitter, Quake, Piston,
   Hollow, Void, Riptide, Volta, Scathe), who were winning 16–42% of their duels.
   Kit changes live with the kits and are noted next to each entry below. */
const BALANCE={
  hemlock:{pow:.8} ,                // + slower bow reload, lighter arrow stun (no more stun-lock at range), 5 traps, easier trap
                                    //   escape, softer bleed (2 stacks max) / gas / hemorrhage ticks, which also follow pow (hunter.js)
  snare:{pow:.8,specCD:5},         // + Capture Scarf: 12 m reach (was 15), 0.6 s stun + 0.7 s bind (was 1.1 + 1.2) — mha.js;
                                    //   erasure stare: 12 m / narrower, 3 s then a 3 s blink (was 16 m, 5 s / 1.6 s) — faithful.js
  entropy:{pow:.76,specCD:3.2},      // Erosion Wave launched every 2.2 s into a juggle; now 3.2 s and a lower launch
                                    // + decay: 0.8 hp/s per stack (was 1.1), stacks 0.75/1.5 per hit up to 4 (was 1/2 up to 5)
  solstice:{pow:.78,specCD:3.6},
  corrosa:{pow:.84,specCD:2.8},
  torrent:{pow:.95},
  legion:{pow:.78,specCD:11},
  pyre:{pow:.8,specCD:3},
  zanshin:{pow:1.0,specCD:2.8},
  titan:{pow:1.15},
  scathe:{pow:1.12,take:.95},
  // ---- bottom tier, buffed (take = damage they receive, 0.9 = 10% less) ----
  hopstar:{pow:1.35,take:.8,specCD:1.8},
  quill:{pow:1.2,take:.88},
  gale:{pow:1.3,take:.82,specCD:1.6},
  nitro:{pow:1.3,take:.9},
  ronin:{pow:1.35,take:.84,specCD:7},
  bastion:{pow:1.4,take:.8,specCD:7},
  recoil:{pow:1.12,take:.92},
  skitter:{pow:1.18,take:.88},
  quake:{pow:1.28,take:.92},
  piston:{pow:1.08,take:.95},
  hollow:{pow:1.03,specCD:4.5},
  void:{pow:1.2,take:.9},
  riptide:{pow:1.06,take:.95},
  volta:{pow:1.03}};
(function(){for(const h of HEROES){const b=BALANCE[h.id];if(b)Object.assign(h,b);}})();
// hero.take: a per-fighter toughness multiplier on top of everything else that scales damage taken
const _balAH=applyHit;applyHit=function(att,def,o){if(def&&def.hero&&def.hero.take&&def.hero.take!==1&&o&&o.dmg)o=Object.assign({},o,{dmg:o.dmg*def.hero.take});return _balAH.apply(this,[att,def,o].concat([].slice.call(arguments,3)));};
