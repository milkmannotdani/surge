/* BALANCE PASS — tuned from 1,892 bot-vs-bot duels (every fighter against every other, both spawn sides, PRO-level
   AI, arena rules). Before this pass HEMLOCK won 96% of his duels, SNARE 91%, ENTROPY 85%, SOLSTICE 72% and a group
   of others 65–68%. pow scales all of a fighter's damage; specCD is the special's cooldown in seconds.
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
  scathe:{pow:1.06}};
(function(){for(const h of HEROES){const b=BALANCE[h.id];if(b)Object.assign(h,b);}})();
