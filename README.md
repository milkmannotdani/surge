# SURGE: Battle Royale — project layout

The game is now split into small files by topic. `index.html` loads them in order,
so there's no build step: edit a file, refresh the page.

```
index.html            page markup (menus, HUD, screens) + the list of scripts, in load order
css/style.css         all styling
js/
  engine/
    core.js           renderer, camera, post-processing (incl. the anime cutscene shader), audio (SND), input, helpers
    citytex.js        city textures drawn on canvases at load (2x on HIGH): sidewalk pavers, asphalt with cracks/patches/tyre tracks,
                      worn road paint, window walls (panel/brick/ribbon/tall), every building-kind facade, storefronts, floors, roofs,
                      precast concrete, props. Each comes with a normal map and a roughness/metalness map (glass glossy, concrete matte)
    mall.js           the two malls: two floors round a skylit atrium, moving escalators (RAMPS), ~15 stocked shops with lit signs,
                      an upstairs food court (stalls, menu boards, tables). Also RAMPS/rampY: sloped floors floorAt understands
    club.js           NEON SIREN (strip club / nightclub, non-explicit) on the block across from the station: T stage with three
                      poles, mirror wall + sequin curtain, runway + podium, club chairs, bar with a lit back bar, booths, DJ booth,
                      cashier, marquee + red carpet + big neon sign outside. clubBuilding() is called by world.js; CLUB_INFO holds
                      the spots (poles, seats, stools, booths, bar, DJ, door, walk rects) for js/features/nightclub.js
    world.js          the city (BOUND=378: 16x16 blocks, roads every 48 m, 18 plazas, 6 malls, 4 shrines): roads, buildings + interiors,
                      colliders, street props. Merged geometry is split into 192 m chunks (frustum + distance culling), solids have a
                      grid (solidsNear), lamps are instanced, props far from the camera are hidden. floorAt uses ugBase (station) + RAMPS. bldDetail() adds cornices, parapets, corner piers,
                      office fins + crown lights, hung AC units, drainpipes, rooftop stair housings (standable), condensers and water
                      tanks; skyDetail() gives background towers setbacks, spires and roof plant (all merged per material)
    fx.js             particles, rings, flashes, lights
  fighters/
    roster.js         HEROES — every fighter's stats, colors, special, ult, description
    rig.js            buildRig — how a fighter's 3D body is built
    moves.js          POSES (animation poses) and MOVES (basic attacks)
    fighter.js        Fighter class: movement, physics, climbing, blocking, states
    combat.js         hits/damage (DMG_SCALE), SPECIALS (special moves)
    elements.js       element powers
    variants.js       move variants (SPECVAR), alt ults (ALTULT), power hits (PFX)
    abilities.js      ability engine used by created fighters
    gear.js           weapons and gear
    mha.js            Solstice, Piston, Snare, Marble, Legion, Recoil; extra moves (XMOVES); death ults
    zanshin.js        Zanshin: crescent waves, flash step, Final Release (sword swap)
    projshape.js      projectile looks per fighter (PROJ_SIG) and per extra move (PROJ_MOVE)
    uniqatk.js        unique light combo + heavy per fighter (UATK, built from TPL move templates; UATK_KEEP keeps old chains)
    torrent.js        TORRENT (inspired by Ryu Ishigori, Jujutsu Kaisen — Gege Akutami): huge steerable output beams, finger guns
    heir.js           HEIR (inspired by Izuku Midoriya / Deku): Blackwhip, Gearshift, Fa Jin, Smokescreen, LEGACY STRIKE one-hit ult with director camera
    hunter.js         HEMLOCK (original villain, a backwoods trapper): recurve bow (J quick arrows, hold K charged; slower reload between shots since the balance pass), X switches
                      GAS / EXPLOSIVE / BARBED arrows, 1 GRAPPLE (zip to whatever you aim at; hold = REEL), 2 BEAR TRAP (no cooldown, carries 5 — a trap comes back once it springs; rooted +
                      bleeding, 2 SPACE skill checks to escape, wide zone, frees you after 4.5 s regardless), 3 TRACKER'S SENSE (25 s hunt mode: grey world, enemies glow red through walls, red footprints, faster; kills add time), 4 GUT
                      KNIFE (hemorrhage; sometimes rips out a chunk and eats it to heal), Q THE LAST HUNT / ARROW STORM. Own poses
                      (draw, full draw, loose, reach for the quiver, zip, stab, rip, eat, scan, howl), drawn bowstring + nocked arrow
    hollow.js         HOLLOW (villain; kit inspired by Revenant from Apex Legends, original look: black-chrome frame, violet
                      visor slit, tattered shroud, dagger). 1 SHADOW POUNCE (hold = charged), 2 SILENCE (cloud erases powers 6 s),
                      3 DEATH TOTEM (touch = shadow for 25 s; a shadow that dies returns to the totem with 50 HP), 4 SILENT BLADE
                      (executes <= 25 HP), Q FORGED SHADOWS (75 regenerating shield) / NIGHTFALL; passive STALKER (higher jumps)
    chimera.js        ROTTEN CHIMERA (original, a stitched corpse — no armor; javelin needs an arm, bile needs a head; ult form is a snail-like meat pile with limbs, mouths and eyes that leaves a red trail; FESTER mode: MAGGOT SWARM/CORPSE GAS, RIB CAGE, GUT ROPE, PUTRID BLOAT, MASS GRAVE; AMALGAMATION moves: ENGULF, BONE ERUPTION, BLOOD TORRENT, HUNDRED HANDS; O next to a Marrow = DEVOUR → MARROW CHIMERA or DREAD CHIMERA fusion; KOs near him always drop heads): starts as a rolling torso, grafts torn limbs/heads (10 each), ARM JAVELIN pins, SPLIT counter limb-pile trap, BILE, ABSORPTION, permanent AMALGAMATION ult form (half-speed meter), LIMB STORM
    movefx.js         real rock/ice for ground moves (waves, pillars, slams, bursts) and full-size styled cone attacks (flame torrents, slash storms, fist flurries…)
    customvoice.js    CUSTOM SOUNDS: player-added voice clips per fighter (ult/kill/hurt/win/theme) and music (menu/battle/boss/victory), IndexedDB only; SET.ultSfx gates built-in ult sounds
    clips.js          CLIPS: F8 record, F9 instant replay (two staggered MediaRecorders), auto KO/win highlights, gallery with trim/download/share (IndexedDB)
    secret.js         SECRET: press every letter A–Z on the title screen to unlock everything and max out every fighter
    combatrules.js    10 s heal lock after damage, combo lock (only the BREAK escapes, 1 s invuln), 1.6x leap/slam moves (whole move), per-variant special cooldowns
    forms.js          MODES (replaces Awakening): every fighter's second mode on 5 — new specials, extra moves, ultimate, combo, look and stats (FORMS table)
    beams.js          steerable beams (turn with aim, slow walk) and BEAM CLASHES (mash to push, winner overpowers)
    power.js          stronger specials/ults/heavies (more damage + knockback) and area destruction on big hits (craters, smashed props, cracked walls)
    motion.js         fluid movement: lean into speed, bank into turns, smoother pose blending and camera
    cinema.js         CINEMATIC MOVES: no move text pop-ups in fights; freeze-frames, camera punch-in, impact flash, ult letterbox, slow-mo
    sigs.js           SIGNATURES: each inspired fighter's constant signature look, inspiration-matched extra moves (Glacier Wall, Unpack, Curved Shot, Acid Shot), directed ult cinematics
    anim.js           spring-smoothed joint blending (fighter.js applyPose) + ultimate animations by what each ult does (punch, beam, slam, barrage, aoe, sky, ground, slash, rush, shot, roar, command)
    arenaping.js      ARENA PING: G reveals every enemy for 5 s (markers through walls, edge arrows, distance), 10 s cooldown
    costumes.js       COSTUMES (fighter-select ARMOR OFF): every fighter in an outfit of their own (face + clothes themed to who they are / their inspiration, nothing copied)
    armor2.js         ARMOR 2 (the default look): the original armored suits rebuilt with more detail — true colours, panel-lined plates, segmented chest/abs, layered pauldrons, gauntlets, knee guards, sculpted helmets
    marrowflesh.js    MARROW: flesh blades toggle (stay out until pressed again), FLESH TETHER is a real muscle tendril with bone hooks, meaty whip with bone spurs + claw tip, meat/bone blades
    dreadproj.js      DREAD projectiles: combo fear wisps, heavy nightmare orb, FEAR BLAST wraith fan, PANIC BURST ring, NIGHTMARE GRASP shadow hand, ABSOLUTE DREAD wraiths
    gore.js           HEAVY GORE on KOs (Settings toggle): blood bursts + mist, big pools, splatter, a limb on every KO, 2-3 + head on big finishers, explosive ult kills blow the body apart into chunks, pulsing stumps, heavy hits bleed
    bloodfx.js        REALISTIC BLOOD: glossy 3D droplets that stretch and splat, painted splatter/smear/drip textures, all red blood bursts become droplets, liquid-blood stream for Marrow BLOOD ARROW and Chimera BLOOD TORRENT
    goretex.js        GORE TEXTURES: painted meat (fibres, fat), bone (pores, cracks), gut (veins) and dead-skin surfaces with bump maps; raw stumps with bone ends on torn limbs and bodies
    projfx.js         PROJECTILE FX: ribbon trails, glow halos, muzzle flashes and impacts on every projectile
    anim2.js          ANIMATION 2: breathing + weight shift, head tracking, run counter-rotation, attack wind-up/snap/follow-through, directional hit recoil, landing absorb, jump tuck, dash stretch
    dread.js          Marrow's DREAD form (press 5): fear-energy moveset, TERROR status, own look
    hyper.js          hyper armor: ults, charged/heavy specials, slam moves and heavy attacks can't be interrupted (HYPER_SP)
    ultopen.js        themed ultimate openings per fighter (UO table)
    fx2.js            signature VFX hooked onto inspired fighters' moves (glaciers, engine flames, red eyes, mud, tracers…)
    faithful.js       signature traits that make inspired fighters fight like their inspirations (TRAIT_DESC)
    vigilantes.js     Old Guard, Hopstar, Headliner (vig:true in roster.js = VIGILANTES tab)
    skitter.js        Skitter: surface-glide slides, wall slides, skim shot, Street Surge
    decree.js         Decree: spoken orders via speech recognition, named targets and IF-laws (ORDERS / PUNISH tables)
    mha2.js           Crimson, Sawback, Resect, Cushion, Corrosa, Verdict, Decree, Skitter, Old Guard, Hopstar, Headliner, Zanshin (another worked example of adding fighters)
    looks.js          costume layer for every fighter: chest emblem, belt, bracers, boots, shoulders, collar, signature item (LOOKS)
    humans.js         ARMOR OFF mode: each fighter's face and hair under the suit (HUMAN table)
  creator/
    custom.js         roster helpers (heroAt, selEntry, rosterHero…); the fighter creator itself was removed
  game/
    shop.js           points + shop
    ai.js             bots (ULT_RANGE, SPECIAL_AI)
    game.js           match flow, controls (MOVE_SLOTS, ULT_KEYS), camera, HUD
    rules.js          game mode rules (BATTLE ROYALE, ARENA, OVERDRIVE, BOSS RAID, PATROL); isArena() covers ARENA + OVERDRIVE
    net.js            online play (PeerJS)
    ui.js             menus, screens, main loop
    practice.js       practice mode
  story/
    story.js          mission engine (storyStart / storyTick / storyEnd) used by missions.js; story mode itself was removed
  features/           add-ons that plug in through event hooks (see below)
    music.js          procedural soundtrack: THEMES (menu/story/dark/battle/boss/exam) + stings
    teamup.js         team-up combos when partners ult together (TU_NAMES for named combos)
    destruct.js       craters, wall cracks, extra breakable street furniture
    civilians.js      civilians to rescue, objective panel, compass arrow
    missions.js       MISSIONS screen: Rescue + Hero License Exam
    progress.js       fighter levels/XP and unlockable costumes (UNLOCKS)
    input.js          gamepad + touch controls. CONTROLLER (Xbox / PlayStation names):
                        A/✕ jump · B/○ dash · X/□ light · Y/△ heavy · RT/R2 special · RB/R1 alt special
                        LB/L1 block · LB+RB or L3 ultimate · LT/L2 hold = aim (classic camera: block)
                        D-pad: ← mode  ↑ 3rd special  → 4th  ↓ rescue/5th · R3 lock-on · View ping (Hemlock: arrows)
                        Menu pause. Look uses a response curve + SENSITIVITY / INVERT Y; light aim assist while
                        aiming; rumble on hits and KOs. In menus the D-pad/stick moves a yellow focus box,
                        A picks, B goes back, LB/RB flip tabs/filters, Start = DROP IN, Y = move list
    cinematic.js      orchestral sound + original score (CTHEMES: chords + melody per theme; OR = the instruments)
    killcam.js        kill cam, spectate cycling (◀ ▶), match recap
    achieve.js        achievements (ACH), ranked tiers (TIERS), fighter mastery (MLV) + Progress tabs
    access.js         colorblind modes, bigger text, reduce flashing
    tutorial.js       interactive tutorial (TUTL_STEPS)
    antiteam.js       Truce Meter: online solo matches — 3 teaming strikes = destroyed + all saved progress erased (PROGRESS_KEYS)
    stability.js      crash guards, GPU memory cleanup between matches, graphics-reset message (errors in window.__errs)
    surge.js          SURGE EVENTS: 20-second map-wide twists (SURGE_EV table). Random events are OFF (SURGE_RANDOM=false)
    credits.js        CREDITS screen + small My Hero Academia nods (INSPIRED notes, tips, Plus Ultra call-out)
    settings.js       settings menu (SET_DEF / SET_ROWS), game modes menu, shift lock, Tab lock-on, controller button icons
    netx.js           netSay(): send add-on events to everyone in an online match
    raid.js           BOSS RAID rules + the Giga Nomu villain attack event (RAID_BOSSES)
    worldlife.js      time of day + weather, throwable cars
    station.js        SURGE LINE: underground station under the z=48 road (stairs from the (-24,24) plaza, two platforms), the tunnel,
                      and the bullet train (walk inside / ride the roof / get hit on the tracks; shared phase synced by the host).
                      Also: the street slab blocks hits between levels, camera stays under ceilings, bots use stairs + escalators,
                      sloped-floor snapping and escalator carry, gndY() for projectiles that used to assume y=0
    patrol.js         PATROL rules: free-roam the city as a hero; villain attacks break out at random sites (crossings, plazas,
                      shrines, malls, the station) with a timer, minimap ring + arrow; clear them for points and HERO RANK. A pool
                      of 8 sleeping villain fighters is added to the roster (matchPrep); heroes respawn; online the host runs it
    npcs.js           civilians: street walkers, mall shoppers, station commuters (rounded vertex-coloured people, walk/idle/flee/
                      cower/down/dead poses). They only run from VILLAINS. Villains can attack and kill them (down = badly hurt, a
                      villain hitting someone who's down or overkilling them kills them: blood pool, heavy blows can tear a limb off;
                      bots hunt people when no hero is near and finish off the downed). Heroes SAVE them by hitting / KO-ing the
                      villain attacking them (+8/+12 each) or carry knocked-out people (hold R, +5); heroes' stray hits never kill
    nightclub.js      NEON SIREN people + show: performers in full stage costumes working the poles (circle, spin, climb, floor
                      dance, runway strut), patrons (sit/cheer/clap/drink/toss cash), bartender, DJ, bouncer — all civilians, so
                      they scatter from villains and go back to it after; moving spotlights, light pools, mirror ball; a 124 BPM
                      club track (muffled outside, loud inside; match music dips). Minimap ♪. A PATROL site
    social.js         emotes (EMOTES), victory poses (VPOSES), quick chat, pings, voice lines
    keybinds.js       key rebinding (KB_ACTIONS)
    fixes.js          glitch fixes across systems: no dashing/flying/lunging through walls (the stretch moved each frame is swept
                      against static walls), never pop up through the street from the station
    aimcam.js         OVER-THE-SHOULDER camera for every fighter + AIM on RIGHT CLICK (closer, zoomed, slower look, slower move,
                      faces the crosshair). Shots/swings go where the crosshair points (aimCast ray-casts walls/floors/fighters;
                      aimDir()). Left click / J light, K heavy. Settings > CAMERA VIEW: CLASSIC brings back the centred camera
    selectanim.js     FIGHTER SELECT showcase engine: picking a fighter plays a short routine on the pedestal (poses,
                      root moves/spins, facing, bursts, screen shake). Fighters without a routine of their own get
                      their light combo, heavy, signature special and win pose
    selectsig.js      the hand-made SELECT ROUTINES (SA_ROUT). Every inspired fighter's routine is built from that
                      inspiration's mannerisms (e.g. CRIMSON's giddy hunched pose, CUSHION's belly pat and sumo stomp,
                      HEADLINER's flex and finger guns, SNARE's tired slouch and yawn). Set-pieces: ROTTEN CHIMERA starts
                      as a torso and his arms and legs fly in and graft on; HEMLOCK shoots an arrow into the camera
                      (the lens cracks), walks up and pulls it out; MARROW is a pile of meat chunks that crawl together
                      into his body; CINDER / RIPTIDE / GALE / QUAKE perform fire / water / air / earth bending forms.
                      A step is [pose, secs, fx] or {p, d, fx, fxc, on, tk, mv, spin, face}; effects helpers are sg*()
    overdrive.js      OVERDRIVE mode: arena rules with every cooldown off (specials, alt specials, extra moves, dash, climb,
                      attack lockouts, any per-hero …CD timer) and the ultimate always charged
    emotes2.js        15 more emotes plus 6 TAUNTS (finish one untouched for +8 ult charge), a free SIGNATURE emote (your
                      fighter's own select-screen pose), a paged B wheel (B = next page, then quick chat), bots emote after KOs
    skinacc.js        SKIN ACCESSORIES: every shop skin adds its own themed accessories (crowns, halos, wings, tails, tendrils,
                      orbiting orbs/shards/stars, flame crests, top hats, skull masks...) on top of its colours; ACC_SKIN maps
                      each fighter's two skins, ACC_U the universal ones; the shop lists them next to the skin name.
                      Shared skins other than Gilded / Obsidian / Chrome are per-fighter: colours blend with the fighter's own and
                      the accessories are a unique combination per fighter from that skin's ACC_POOL
    perf.js           performance: dynamic resolution (drops/raises render scale from the measured frame rate, then bloom
                      and shadow size as a last resort), post-processing follows the render scale, whole-fighter culling
                      (off-screen / past the fog) and small-detail distance culling via render layers (raycasts unaffected)
    voice.js          voice chat for online rooms (PeerJS audio calls)
    meta.js           PROGRESS screen: challenges (CH_POOL), season pass (SEASON), skills (SKILLS)
  fighters/balance.js BALANCE table (pow = damage dealt, take = damage received, specCD) from bot round-robins: the top tier
                      nerfed, the bottom tier buffed; loaded after every kit
  main.js             starts the game (always loaded last)
tools/bundle.py       optional: packs everything back into one HTML file
```

## Important rules

- **Load order matters.** All files share one global scope, and a file can only use
  things from files listed *above* it in `index.html` when it first loads (inside
  functions, anything goes). New files go just above `js/main.js`.
- **Names are shared across files.** Before adding a new top-level `const`/`function`,
  search the project to make sure the name isn't already used.
- **Keep the city seeded.** World generation uses `srnd()`/`sr()`, not `Math.random`,
  so online players get the same map.

## Event hooks (the easy way to add features)

Instead of editing core files, a new file can listen for game events:

```js
onEv('kill', (victim, attacker) => { /* ... */ });
```

Events: `frame(dt)` every frame · `input(dt)` before controls are read · `intent(dt)` after ·
`tick(dt)` every game step in a match · `hit(att, def, dmg, opts)` · `kill(def, att)` · `ult(fighter)` ·
`matchStart()` · `matchEnd()` · `win(winner)` · `missionEnd(win, mission)` · `net:<kind>(event)` for custom online events
(send them from the host with `netEvent({k:'kind', ...})`). Every file in `features/` is built this way.

## Common additions

**New fighter** — add an entry to `HEROES` in `fighters/roster.js` (copy a similar one;
`special` and `ult` pick its moves). Give it special-move code in `SPECIALS`
(`fighters/combat.js`) or reuse an existing one, and tell bots how to use it in
`SPECIAL_AI` / `ULT_RANGE` (`game/ai.js`). `fighters/mha.js` is a complete worked example
of adding six fighters with their own moves, ults, sounds and body parts.

**New extra move (keys 3/4)** — add to `XMOVES` in `fighters/mha.js`.

**New mission type** — build a mission object and pass it to `storyStart(S)`. Besides the story fields
(`player`/`playerIdx`, `enemies`, `allies`, `diff`, `goal`) it can have `setup(x,z)`, `tick(dt)` (return true/false to
win/lose), `custom:true` (don't auto-win when enemies die), `hud()`, `end(win)`, `done(win)` and `music`.
`features/missions.js` has two full examples.


**New cutscene effect / SFX** — `cineFx` and `AN_SFX` in `story/story.js`.

**Styling** — `css/style.css`.

## Running and hosting

- Upload the whole folder to GitHub Pages (or any web host) and open `index.html`.
- Locally: run `python3 -m http.server` in this folder and open http://localhost:8000.
- One-file version: `python3 tools/bundle.py` writes `surge.html`.
