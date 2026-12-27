# Sector 9: Roadmap

Play: https://alexanderberglund1.github.io/sector9/ (every push to `main` deploys automatically)

## Where we are (v0.3)

- **Survival mode** on one map, the Sector 9 industrial facility: 10 waves plus a boss, or endless.
- **5 weapons**: pistol, SMG, shotgun, assault rifle and marksman rifle. Each has ADS, recoil patterns, reload animations, casings and tracers. Also grenades and melee.
- **5 zombie types** plus a boss. They use flow-field pathfinding, hit reactions and gore.
- **6 classes** with XP, 15 levels and talent picks.
- **Movement**: sprint, crouch, jump, lean (Q/E) and a stim (H).
- **Saving**:
  - Class XP and talents save automatically.
  - Lifetime stats are tracked: runs, wins, kills, best wave.
  - The current run checkpoints after every cleared wave. **Save & Quit** in the pause menu, then **Continue** in the main menu.
  - **Save codes** (Settings → Save data) move a profile to another browser or PC.

## The graphics bar (applies to EVERY map)

Each campaign map has to look exactly as good as the Sector 9 facility. A map is not done until it uses the whole pipeline:

- **HDR, tone mapping and exposure**: HDR render with ACES tone mapping and eye adaptation.
- **PBR materials**: albedo, normal, roughness and metal, with wear, rust, cracks, stains and decals. No obvious texture repetition.
- **Baked global illumination**: an SH GI volume baked per map and shipped as `public/gi/<map>.json`. Real-time lights for the flashlight, muzzle flash, explosions and flickering lights.
- **Reflections**: SSR plus reflection probes. Wet floors and puddles reflect lights.
- **Shadows and occlusion**: SSAO, contact shadows and soft shadows.
- **Atmosphere**: volumetric light, fog and dust, bloom.
- **Story and detail**: blood, debris and environmental storytelling in every room.
- **Performance**: the Low/Medium/High/Ultra presets still apply and hold 60 fps on High.

To get there, every map is built from the same modules as the first one: geobuilder, the materials and texgen, lights, props, decals and the GI bake. New maps add new *content*, not a new renderer.

## Next: Campaign mode

### 1. Engine work (do first)
- [ ] **Map module system.** Split the hard-coded `level.js` / `layout.js` into `src/maps/<id>/` folders. Each holds a layout, zones, lights, props, spawns, player start and a GI key. The survival map becomes `maps/sector9`.
- [ ] **Map loader.** Tear down and rebuild the scene, nav flow field, GI volume and audio ambience without reloading the page.
- [ ] **GI bake script** per map (`node tools/bake-gi.mjs <map>`), with the output committed.
- [ ] **Objective system.** Objective types: reach area, hold area for N seconds, activate N switches, escort, survive a timed horde, kill the boss. The HUD shows an objective tracker and a waypoint marker.
- [ ] **Scripted spawns and triggers.** Trigger volumes start hordes, doors, lights and dialogue.
- [ ] **Radio and dialogue system.** Subtitled lines with voice placeholders, plus radio static audio. Lines are queued and can be skipped.
- [ ] **Campaign saves.** Chapter progress, the loadout carried between chapters, and 3 save slots. `save.js` is already versioned for this.
- [ ] **Chapter select menu** with locked and unlocked chapters, a briefing screen and a difficulty setting.

### 2. Story: "Containment Breach"

You play **Rook**, a contractor on the night security team at the Halvard Biotech complex. Over the radio you hear **Dr. Ines Vale**, a lead researcher who is stuck on the lower levels, and later **Captain Mara Okoye** of the quarantine force. The infection is the **Halvard strain**. It started with an experiment called **Subject Zero**.

| # | Chapter | Map | Gameplay | Story beat |
|---|---------|-----|----------|------------|
| 0 | **Lights Out** | Sector 9 facility (existing map, reworked) | Tutorial, restore power, hold the generator room | The outbreak starts during your shift. Vale contacts you. |
| 1 | **Quarantine Line** | Small town outside the complex at night: streets, gas station, houses | Reach the checkpoint, defend it while a convoy arrives | The army seals the town. Okoye agrees to get you out *if* you bring back Vale's research. |
| 2 | **St. Aldric Hospital** | Hospital: wards, operating rooms, morgue, flooded basement | Find Vale's notes, escort survivors, first screamer pack | The first patients were Halvard employees. Someone covered it up. |
| 3 | **Under the City** | Maintenance tunnels and a subway station: tight corridors, a train tunnel | Get a train moving, then survive the ride | Vale reveals Subject Zero was a volunteer: her brother. |
| 4 | **Saltwater** | Harbor and container yard in rain and fog (wet-floor showcase) | Open-area horde fights, signal the boat, defend the dock | Okoye's unit is overrun. The boat will only wait 10 minutes. |
| 5 | **Origin** | Halvard deep lab under the harbor: cryo rooms, a reactor | Final assault, boss fight against **Subject Zero** | Choose to destroy the lab or save the data. The two endings set up a sequel. |

Each chapter is about 15–25 minutes long and mixes exploration, objectives and 2–4 big horde fights. Survival mode stays and gets every new map as a wave arena.

### 3. Content per chapter
- New props and materials for each setting: hospital tile, asphalt, wet steel, subway tiles.
- One new zombie variant per chapter: hospital "patient" crawlers, armored riot zombies in town, swimmer zombies at the harbor.
- A new weapon every other chapter: revolver, LMG, crossbow.

## Polish backlog
- **Better weapon and hand models**: rounder shapes and more detail, so they look less blocky.
- **More human zombies**: face detail, clothing variety, better death animations.
- **Audio**: recorded and processed foley in place of the synth placeholders where it matters.
- **Gamepad support** and key rebinding.
- **Accessibility**: FOV slider (exists), subtitle size, colorblind-friendly hit markers.
- Loading times: cache compiled shaders, show a progress bar for shader warm-up.

## Not now
- Multiplayer. The site is static on GitHub Pages, so online co-op needs a server. Revisit after the campaign.
