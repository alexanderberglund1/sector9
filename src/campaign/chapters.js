// Campaign "Containment Breach": chapter list and mission scripts.
import { ch2 } from './ch2.js';
import { ch3 } from './ch3.js';
//
// A chapter is a list of steps run in order by Mission (mission.js). Step fields:
//   obj        objective text shown in the HUD
//   type       'reach' | 'interact' | 'survive' | 'kill' | 'clear' | 'talk' | 'hold' | 'escort'
//   zone/at/r  reach: a zone key, or a point [x, z] with radius r
//   points     interact: [{ at: [x, y, z], label, kind, face, zone, msg }] — all must be used; hold = seconds of holding F
//              kind = model (keycard/fuse/drive/note/panel/console); zone = search point (waypoint shows the room only)
//   open       door ids that open when the step completes (openStart: when it starts)
//   verb       interact prompt verb ("RESTART", "TAKE")
//   time       survive: seconds
//   spawn      kill: [[type, x, z], ...] — every spawned target must die
//   horde      { mix: {type: weight}, total, rate: [min, max] s, cap, minD, mods: {hpMul, speedMul, dmgMul} }
//   radio      lines played when the step starts: [speaker, text]
//   done       lines played when the step completes
//   checkpoint save a checkpoint when the step starts (retry resumes here)
//   pause      seconds to wait after completion before the next step starts
//   power      zone power when the step starts: { zoneKey: 'normal' | 'dark' | 'red' | 'flicker' | 'off' }
//              (powerDone: when it completes; on a point: when it is used; chapter.power: at the start)
//              mains fixtures die, battery units (emergency, flood, beacon) stay, standby fittings
//              come on; 'red' also strobes the emergency lights. Restored on checkpoint resume.
//   hold       { type: 'hold', at: [x, z], r, time, contest, drain, label, sub } — stay inside the
//              circle for `time` seconds; contest: zombies inside pause it; drain: progress lost per
//              second spent outside
//   escort     { type: 'escort', npc: id, npcAt: [x, z], path: [[x, z], ...] | to: [x, z], r } — the
//              survivor (chapter.npcs[id]: { name, variant, hp, look, barks: { hurt, low, wait } })
//              leads along the path while you stay within its lead distance, or follows you to `to`.
//              Zombies go for it when it is the closer target; its death fails the mission.
//              npc on any other step keeps it with you (following); npcLeave sends it away

//   f          storey of at/zone/to/points on stacked maps (0 = lowest); npcAt and spawn take it as their last entry
//   beds       [{ zone, n }]: Patients lie down in that room's free beds; wake: zone key — they all get up when the step completes
//   call       kill/hold: { mix, n } — what every scream of a shrieker brings running; shriek: { at } — a scream when the step completes
//   lines      [[seconds, speaker, text]] — said that far into the step
//   cut        { type: 'cut', time, fade, to: [x, z, f], yaw, clear, powerCut, color, shake } — the picture goes black (or to color) and you are somewhere else; as the last step it stays black
//   sound      a sound when the step starts
//   speed      m/s of the moving tunnel from this step on (maps with level.ride)
//   saves      interact: every point used is kept by its own checkpoint (jobs far apart, any order); burst on a point: { mix, n } come at once
//   npcTo      [x, z, f] where the survivor stands now; npcStay: stays there; npcDrive: yaw — hands on the controls, looking that way; npcSafe: the infected leave them alone
//   heli       { land: [x, z], y, from | landed } — the helicopter; type 'ride' flies you out in it (time, shells)

// their voices: tools/voice (cast in refs.py, recorded by record.py into public/voice)
export const SPEAKERS = {
  VALE: { name: 'DR. INES VALE', color: '#7fd6ff' },
  OKOYE: { name: 'CPT. MARA OKOYE', color: '#ffc46b' },
  PA: { name: 'FACILITY P.A.', color: '#c8c8c0' },
  REYES: { name: 'SGT. ELI REYES', color: '#a6dd8a' },
  HOLLIS: { name: 'TESS HOLLIS', color: '#8fe0d0' },
  PILOT: { name: 'DUSTOFF TWO', color: '#c9d3a0' },
  HARKER: { name: 'COL. A. HARKER', color: '#e0705c' },
};

const GEN_A = [8.45, 1.05, 36.5], GEN_B = [8.45, 1.05, 47.0], BREAKER = [16.45, 1.25, 50.1];

const ch0 = {
  id: 'ch0',
  num: 0,
  title: 'LIGHTS OUT',
  map: 'sector9',
  location: 'Halvard Biotech — Sector 9, sublevel 2 · 02:14',
  briefing: 'Night shift. Twenty minutes ago the containment alarms in Lab B went off and the radio went quiet. The facility is in lockdown and the blast doors are running on dying backup power. Somebody down here is still alive — and she knows your name.',
  start: [24.5, 0, 27.5],
  // lockdown shutters (doorway cells from the map)
  doors: {
    gen: { cells: [7, 29, 8, 29] },          // corridor -> generator hall
    lockers: { cells: [17, 46, 17, 47] },    // lockers -> generator hall
    vaultHall: { cells: [63, 29, 64, 29] },  // corridor -> specimen vault
    vaultLab: { cells: [57, 42, 57, 43] },   // lab B -> specimen vault
  },
  // optional: supply caches (ammo, armor, a grenade) and intel documents
  pickups: [
    { id: 'c_corridor', kind: 'cache', at: [15.2, 0, 26.5], face: [0, 1], label: 'SUPPLY CACHE' },
    { id: 'c_bay', kind: 'cache', at: [27.85, 0, 16.4], face: [-1, 0], label: 'SUPPLY CACHE' },
    { id: 'c_lockers', kind: 'cache', at: [28.6, 0, 45.8], face: [-1, 0], label: 'SUPPLY CACHE' },
    { id: 'c_pump', kind: 'cache', at: [66.4, 0, 20.6], face: [0, -1], label: 'SUPPLY CACHE' },
    { id: 'c_vault', kind: 'cache', at: [66.6, 0, 30.9], face: [0, 1], label: 'SUPPLY CACHE' },
    { id: 'i_shiftlog', kind: 'intel', at: [21.55, 0.765, 33.25], label: 'SHIFT LOG', title: 'NIGHT SECURITY — SHIFT LOG',
      text: '23:10 — Third courier this week. Sealed crate to Lab B, no manifest, signed off by Dr. Marsh personally.\n00:40 — Lab B requested we disable the camera in Vault corridor "for maintenance". Denied. Marsh went over my head.\n01:52 — Screaming on the intercom from sublevel 2. Told to ignore it, "a sedation reaction". Rook is on rounds. I\'m going down there myself.\n— R. Delgado' },
    { id: 'i_ticket', kind: 'intel', at: [10.5, 0.955, 51.95], label: 'MAINTENANCE TICKET', title: 'MAINTENANCE TICKET #4471',
      text: 'Lab B draws 340% of rated load between 01:00 and 04:00, every night for six weeks. Breaker 3 trips weekly.\nRequested an explanation. Was told the load is "cryogenic". Cryo doesn\'t pull current like that. Something in there is being kept awake, not asleep.\nTicket closed by: J. MARSH — "Not a maintenance issue."' },
    { id: 'i_letter', kind: 'intel', at: [24.6, 0.455, 47.2], label: 'PERSONAL LETTER', title: 'A LETTER, NEVER SENT',
      text: 'Kitty —\nDaddy\'s doing double shifts again. The money\'s good. They gave us all a "booster" today, said it was for the flu going round the labs. My arm is hot where they jabbed it and I\'m hungry all the time.\nI\'ll be home Sunday. Save me some of your birthday cake. A big piece.\nLove you to the moon,\nDad (T. Hale, Logistics)' },
    { id: 'i_manifest', kind: 'intel', at: [44.2, 0.16, 6.4], label: 'SHIPPING MANIFEST', title: 'HALVARD FREIGHT — MANIFEST 09/C',
      text: 'ORIGIN: HALVARD DEEP SITE (HARBOR)\nDESTINATION: SECTOR 9 / LAB B\nCONTENTS: (1) cryo vessel, Class IV biohazard. Subject designation: 09.\nHANDLING: Do not open. Do not sedate below 2 mg. Do not allow the subject to hear voices it recognizes.\nRECEIVED BY: J. Marsh' },
    { id: 'i_memo', kind: 'intel', at: [41.6, 0.925, 43.1], label: 'INTERNAL MEMO', title: 'HALVARD INTERNAL — EYES ONLY',
      text: 'RE: Subject 09 / Dr. I. Vale\nDr. Vale is not to be informed of the donor\'s identity under any circumstances. Her work on the antiviral is too valuable and her reaction would be unpredictable.\nShould 09 show signs of recognition — vocalizing names, fixating on staff — move it to Origin immediately.\n— Board of Directors' },
  ],
  steps: [
    {
      obj: 'GET TO THE GENERATOR HALL', type: 'reach', at: [8, 27.4], r: 2.2, checkpoint: true,
      radio: [
        ['PA', 'Containment failure, Lab B. Facility lockdown in effect. All personnel shelter in place.'],
        ['VALE', 'Is anyone on this channel? This is Dr. Vale, Lab B. The specimen doors failed and the backup power is dying.'],
        ['VALE', 'You — security, on the corridor camera. Rook, isn\'t it? The generator hall is at the west end of this corridor. Please hurry.'],
      ],
      horde: { mix: { walker: 1 }, total: 4, rate: [4, 7], cap: 3, minD: 16 },
      done: [['VALE', 'The lockdown sealed it. Security keeps an override keycard — try the Security Office, it\'s just down the corridor.']],
    },
    {
      obj: 'FIND THE LOCKDOWN OVERRIDE KEYCARD', type: 'interact', hold: 0.8, verb: 'TAKE',
      points: [{ kind: 'keycard', at: [25.95, 0.765, 33.25], zone: 'office', label: 'OVERRIDE KEYCARD' }],
      horde: { mix: { walker: 3, crawler: 1 }, total: 4, rate: [5, 9], cap: 3, minD: 14 },
    },
    {
      obj: 'OPEN THE GENERATOR HALL', type: 'interact', hold: 1.2, verb: 'SWIPE KEYCARD AT',
      points: [{ kind: 'panel', at: [9.55, 1.35, 28.97], face: [0, -1], label: 'LOCKDOWN PANEL', msg: 'LOCKDOWN OVERRIDDEN' }],
      open: ['gen', 'lockers'],
      done: [['PA', 'Lockdown override accepted. Sector 9 west doors released.']],
    },
    {
      obj: 'RESTART GENERATOR A AND THE MAIN BREAKER', type: 'interact', hold: 2.5, verb: 'RESTART', checkpoint: true,
      points: [
        { at: GEN_A, face: [1, 0], label: 'GENERATOR A' },
        { at: BREAKER, face: [-1, 0], label: 'MAIN BREAKER', msg: 'MAIN BREAKER — CLOSED' },
      ],
      radio: [['VALE', 'Generator A, then the main breaker on the east wall. They\'ll be loud — everything on this level will hear it.']],
      horde: { mix: { walker: 3, crawler: 1 }, total: Infinity, rate: [3, 6], cap: 6, minD: 12 },
    },
    {
      obj: 'RESTART GENERATOR B', type: 'interact', hold: 2.5, verb: 'RESTART',
      points: [{ at: GEN_B, face: [1, 0], label: 'GENERATOR B', msg: 'GENERATOR B — FUSES BLOWN', fail: true, power: { generator: 'red' } }],
      horde: { mix: { walker: 3, crawler: 1 }, total: Infinity, rate: [3, 6], cap: 6, minD: 12 },
      done: [
        ['PA', 'Power fault, generator hall. Emergency lighting active.'],
        ['VALE', 'B won\'t turn over? The surge must have cooked its fuses — and tripped the whole hall.'],
        ['VALE', 'Maintenance keeps spares — one fuse cabinet in the storage hall, one in the pump room. North side, back through the corridor.'],
      ],
    },
    {
      obj: 'FIND REPLACEMENT FUSES', type: 'interact', hold: 1.4, verb: 'TAKE FUSE FROM', checkpoint: true,
      points: [
        { kind: 'fuse', at: [58.0, 1.45, 14.6], face: [-1, 0], zone: 'storage', label: 'FUSE CABINET', msg: 'FUSE ACQUIRED' },
        { kind: 'fuse', at: [71.0, 1.45, 9.5], face: [-1, 0], zone: 'pump', label: 'FUSE CABINET', msg: 'FUSE ACQUIRED' },
      ],
      radio: [['VALE', 'Storage hall and pump room. Watch the racks — I saw them moving between the aisles on camera.']],
      horde: { mix: { walker: 3, crawler: 1, runner: 1 }, total: 16, rate: [2.5, 5], cap: 7, minD: 13 },
    },
    {
      obj: 'INSTALL THE FUSES IN GENERATOR B', type: 'interact', hold: 3, verb: 'INSTALL FUSES IN',
      points: [{ at: GEN_B, face: [1, 0], label: 'GENERATOR B', msg: 'GENERATOR B — ONLINE', power: { generator: 'normal' } }],
      radio: [['VALE', 'Good. Get them into Generator B and we can charge the blast doors. Mind the dark in there.']],
      horde: { mix: { walker: 3, runner: 1 }, total: 8, rate: [3, 6], cap: 6, minD: 12 },
    },
    {
      obj: 'HOLD OUT WHILE THE BLAST DOORS CHARGE', type: 'survive', time: 90,
      radio: [
        ['PA', 'Full power restored. Blast door capacitors charging.'],
        ['VALE', 'Ninety seconds, Rook. The generators are screaming — they\'re all coming to the noise. Hold on!'],
      ],
      horde: { mix: { walker: 4, crawler: 1, runner: 2 }, total: Infinity, rate: [0.8, 2.0], cap: 15, minD: 11, mods: { hpMul: 1.05, speedMul: 1.04, dmgMul: 1.05 } },
      done: [
        ['PA', 'Blast doors sealed. Lab B isolated.'],
        ['VALE', 'They\'re holding. I owe you my life. Catch your breath — there\'s a supply cache in the corridor.'],
      ],
      pause: 3,
    },
    {
      obj: 'GET INTO LAB B', type: 'reach', zone: 'lab', checkpoint: true,
      radio: [
        ['VALE', 'One more thing. My research drive is in the Specimen Vault, beside Subject 09\'s tank. Everything we know about this strain is on it.'],
        ['VALE', 'The vault\'s corridor door is locked down for good. There\'s a service door from Lab B — coded. Marsh kept the code in his notebook. He was... careless like that.'],
      ],
      horde: { mix: { walker: 3, screamer: 1, crawler: 1 }, total: 6, rate: [5, 9], cap: 4, minD: 14 },
    },
    {
      obj: 'SEARCH LAB B FOR MARSH\'S NOTEBOOK', type: 'interact', hold: 1, verb: 'READ',
      points: [{ kind: 'note', at: [38.4, 0.925, 33.92], zone: 'lab', label: 'MARSH\'S NOTEBOOK', msg: 'VAULT CODE: 0 - 9 - 1 - 7' }],
      horde: { mix: { walker: 3, screamer: 1 }, total: 6, rate: [4, 8], cap: 4, minD: 12 },
      done: [['VALE', 'Oh-nine-one-seven. Of course. The day they brought it in. The panel is by the vault service door, east side of the lab.']],
    },
    {
      obj: 'UNLOCK THE VAULT SERVICE DOOR', type: 'interact', hold: 1.6, verb: 'ENTER CODE AT',
      points: [{ kind: 'panel', at: [57.0, 1.35, 41.35], face: [-1, 0], label: 'VAULT ACCESS PANEL', msg: 'ACCESS GRANTED' }],
      open: ['vaultLab'],
    },
    {
      obj: 'RECOVER DR. VALE\'S RESEARCH DRIVE', type: 'interact', hold: 1.5, verb: 'TAKE',
      points: [{ kind: 'drive', at: [64.5, 0.56, 42.25], label: 'RESEARCH DRIVE' }],
      radio: [['VALE', 'The tank is open? No... Subject 09 was sedated. It was sedated.']],
      horde: { mix: { crawler: 2, walker: 1 }, total: 4, rate: [3, 6], cap: 3, minD: 10 },
      open: ['vaultHall'],
      done: [
        ['PA', 'Warning. Vault corridor seal breached.'],
        ['VALE', 'Rook — something is tearing through the vault\'s corridor door. Something big.'],
      ],
    },
    {
      obj: 'KILL THE HEAVY SPECIMEN', type: 'kill', checkpoint: true,
      spawn: [['brute', 63.5, 27.5]],
      horde: { mix: { walker: 3, runner: 1 }, total: 10, rate: [2, 4], cap: 8, minD: 12 },
      done: [['VALE', 'It\'s down. God. That was Hale from logistics — I recognized his badge. He had a little girl.']],
      pause: 2,
    },
    {
      obj: 'ESCAPE THROUGH THE LOADING DOCK', type: 'reach', at: [12.8, 2.4], r: 2.6,
      radio: [
        ['VALE', 'The north dock door is jammed half open. Get out — the army is setting up a quarantine line outside.'],
        ['VALE', 'Find me topside. I\'ll send you a meeting point.'],
      ],
      horde: { mix: { walker: 2, runner: 3, crawler: 1 }, total: 24, rate: [0.8, 2], cap: 12, minD: 10, mods: { hpMul: 1.1, speedMul: 1.06, dmgMul: 1.1 } },
      done: [['OKOYE', 'Movement at the Sector 9 dock. Hold fire — hold fire! Survivor, hands where I can see them.']],
    },
  ],
};

// ---------------------------------------------------------------- chapter 1: Marrow Creek
const TANKER = [152.2, 2.5, 120.5];   // blast centre: the top of the barrel (its centre is at y 1.35)
const ch1 = {
  id: 'ch1',
  num: 1,
  title: 'QUARANTINE LINE',
  map: 'marrow',
  location: 'Marrow Creek township · 03:40',
  briefing: 'You crawled out of Sector 9 through the storm culvert with Vale\'s research drive. The army has sealed Marrow Creek around the complex, and Captain Okoye\'s line on Route 9 shoots anyone who walks up to it unscreened. Her screening team went into town three hours ago and never came back.',
  start: [22.5, 0, 5.0],
  startYaw: Math.PI,
  power: { police: 'dark', armory: 'dark' },
  doors: {
    armory: { cells: [111, 105, 111, 106] },                       // station armory, sealed by the lockdown
    gate: { cells: [123, 139, 134, 139], style: 'gate', slide: 1 }, // the checkpoint gate on Route 9
  },
  npcs: {
    reyes: {
      name: 'SGT. REYES', variant: 'soldier', hp: 300, wounded: 0.55,
      look: { skin: [0.3, 0.2, 0.14], shirt: [0.12, 0.13, 0.085], pants: [0.12, 0.13, 0.085], gear: [0.085, 0.09, 0.065], cloth: 5, camo: true, gloves: true, hood: true },
      barks: {
        hurt: [['REYES', 'Gah — they got my arm!'], ['REYES', 'I\'m hit! Keep them off me!'], ['REYES', 'Contact, on me!']],
        low: [['REYES', 'I can\'t take another one of those, Rook!'], ['REYES', 'I\'m bleeding out here!']],
        wait: [['REYES', 'Rook! Don\'t leave me out here!'], ['REYES', 'Slow down — I can\'t run on this leg.']],
      },
      deathLine: [['OKOYE', 'Reyes is down. Without those kits nobody crosses, Rook. Nobody.']],
    },
  },
  pickups: [
    { id: 'c1_elm', kind: 'cache', at: [34.4, 0, 54.3], face: [-1, 0], label: 'SUPPLY CACHE' },
    { id: 'c1_market', kind: 'cache', at: [39.35, 0, 68.1], face: [-1, 0], label: 'SUPPLY CACHE' },
    { id: 'c1_diner', kind: 'cache', at: [86.35, 0, 68.6], face: [-1, 0], label: 'SUPPLY CACHE' },
    { id: 'c1_armory', kind: 'cache', at: [115.9, 0, 104.7], face: [-1, 0], label: 'SUPPLY CACHE' },
    { id: 'c1_gas', kind: 'cache', at: [168.0, 0, 108.45], face: [0, -1], label: 'SUPPLY CACHE' },
    { id: 'c1_church', kind: 'cache', at: [170.3, 0, 49.6], face: [-1, 0], label: 'SUPPLY CACHE' },
    { id: 'i1_notice', kind: 'intel', at: [30.1, 0.99, 74.35], label: 'HEALTH NOTICE', title: 'COUNTY HEALTH DEPARTMENT — NOTICE',
      text: 'Residents of Marrow Creek: a seasonal influenza is circulating among Halvard Biosciences staff and their families.\nIf you develop a fever, DO NOT go to St. Aldric General. Stay home. A county nurse will visit.\nHalvard has kindly offered free booster shots at the Grange Hall, Thursday and Friday, 6 to 9 pm.\nThank you for your patience.' },
    { id: 'i1_diary', kind: 'intel', at: [81.5, 0.765, 60.45], label: 'DIARY', title: 'A KITCHEN-TABLE DIARY',
      text: 'Tue. — Mark took the Halvard booster at the Grange. Said the whole loading crew did.\nWed. — His fever broke 104. The nurse never came. Phone lines are "busy".\nThu. — He stopped talking around noon. He just watches the window. He hasn\'t blinked in an hour, I counted.\nThu. night — I locked the bedroom door. I can hear him breathing against it.' },
    { id: 'i1_dispatch', kind: 'intel', at: [102.6, 0.99, 100.55], label: 'DISPATCH LOG', title: 'MCPD DISPATCH — NIGHT LOG',
      text: '21:12 — County riot unit (14 officers) arrives. Chief Brandt deploys them on Main to hold the crowd off Route 9.\n22:40 — Crowd breaks through on Main. Officers report "they don\'t stop when you hit them".\n23:55 — Army roadblock at the Route 9 bridge. No one in or out. Officer Kim\'s family turned back at gunpoint.\n01:30 — Halvard security asked us to keep people away from the culvert. Why the culvert?\n02:05 — Lost contact with the riot unit. Locking down the station.' },
    { id: 'i1_order', kind: 'intel', at: [80.6, 0.99, 70.6], label: 'MILITARY ORDER', title: 'ORDER 4 — CONTAINMENT, MARROW CREEK',
      text: 'EFFECTIVE IMMEDIATELY. The township of Marrow Creek is a Class IV containment zone.\nNo civilian may cross the line. Persons approaching the line are to be warned once.\nScreening of essential personnel by field kit only. Positive results are not to be transported.\nThe zone will be sterilized at 06:00 if containment cannot be assured.\n— Col. A. Harker, for the Joint Task Force' },
    { id: 'i1_rx', kind: 'intel', at: [92.0, 1.33, 69.35], label: 'PRESCRIPTION LOG', title: 'MARROW PHARMACY — DISPENSARY LOG',
      text: '41 fever-reducer scripts in four days. Every one of them on a Halvard staff plan.\nDr. Marsh (Halvard) phoned: "Don\'t fill antivirals for these patients, they interfere with the trial." What trial?\nFriday: three of them came back for refills. They didn\'t ask for anything. They just stood at the counter.\nI\'m closing early.' },
    { id: 'i1_sermon', kind: 'intel', at: [167.25, 1.12, 41.2], label: 'SERMON NOTES', title: 'NOTES FOR SUNDAY — FR. DOYLE',
      text: 'The town came to the church tonight. Forty people, maybe more. We barred the doors at midnight.\nSome of the ones who came in had the fever.\nI keep telling them help is coming from the line on Route 9. The soldiers wave us back.\nLord, forgive me — I\'ve started counting who is still breathing.' },
  ],
  steps: [
    {
      obj: 'GET OUT OF THE STORM CULVERT', type: 'reach', at: [22.5, 21.0], r: 2.6, checkpoint: true,
      radio: [
        ['OKOYE', 'Survivor from the Sector 9 dock, this is Captain Okoye. My team never reached you — the dock fell first.'],
        ['OKOYE', 'If you\'re on this channel you came out through the storm culvert. Smart. Keep moving south, into town.'],
        ['VALE', 'Rook, it\'s Vale. I\'m still sealed in Lab B. The research drive is the only thing that matters now. Get it to her.'],
      ],
      horde: { mix: { walker: 1 }, total: 3, rate: [5, 8], cap: 2, minD: 18 },
    },
    {
      obj: 'HEAD SOUTH DOWN ELM STREET', type: 'reach', at: [48.0, 48.0], r: 4.5, label: 'ELM & BIRCH',
      radio: [['OKOYE', 'My line is on Route 9 at the south edge of town. Follow Elm Street down to Main.']],
      horde: { mix: { walker: 3, crawler: 1 }, total: 10, rate: [3, 6], cap: 6, minD: 16 },
      done: [
        ['OKOYE', 'Listen carefully. Nobody crosses my line without a field screening. Orders.'],
        ['OKOYE', 'My screening team went into the police station on Main three hours ago. Sergeant Reyes and the kits. They stopped answering at two.'],
        ['VALE', 'Then find them, Rook. Please.'],
      ],
    },
    {
      obj: 'GET TO THE MARROW CREEK POLICE STATION', type: 'reach', zone: 'police', checkpoint: true,
      radio: [
        ['OKOYE', 'The station is on the south side of Main Street. Be advised: the county sent a riot unit into Main on the first night.'],
        ['OKOYE', 'They\'re still out there. They still have their shields. Don\'t trade rounds with the shields — flank them, or take the legs.'],
      ],
      horde: { mix: { walker: 4, runner: 1, riot: 1.4 }, total: 18, rate: [2, 4.5], cap: 9, minD: 15 },
    },
    {
      obj: 'FIND SERGEANT REYES', type: 'reach', at: [110.2, 105.5], r: 1.9, label: 'ARMORY',
      radio: [['OKOYE', 'Reyes? Reyes, do you copy? ... Nothing. Search the station.']],
      horde: { mix: { walker: 2, crawler: 1 }, total: 4, rate: [5, 8], cap: 3, minD: 12 },
      done: [
        ['REYES', 'Hey — hey! Someone\'s out there? Don\'t open fire, I\'m in the armory!'],
        ['REYES', 'Lockdown sealed this door when the power went. My team\'s gone, my leg\'s chewed up, and the kits are in here with me.'],
        ['REYES', 'There\'s a backup generator in the alley out back. Get it running and I can open this door from the inside.'],
      ],
    },
    {
      obj: 'RESTART THE STATION GENERATOR', type: 'interact', hold: 3, verb: 'START', checkpoint: true,
      points: [{ at: [101.25, 0.85, 111.31], face: [0, 1], label: 'BACKUP GENERATOR', msg: 'GENERATOR — RUNNING', power: { police: 'normal', armory: 'normal' } }],
      radio: [['REYES', 'Back door, then left. Pull the choke and hold the starter — it takes a few tries. And it\'s loud.']],
      horde: { mix: { walker: 3, crawler: 1, runner: 1 }, total: 8, rate: [3, 6], cap: 6, minD: 13 },
    },
    {
      obj: 'HOLD OUT WHILE REYES OPENS THE ARMORY', type: 'survive', time: 60,
      radio: [
        ['REYES', 'Power\'s up! The lock has to cycle — sixty seconds. Every one of them in town heard that engine.'],
        ['OKOYE', 'Rook, hold that station. I need Reyes and those kits.'],
      ],
      horde: { mix: { walker: 4, runner: 2, crawler: 1, riot: 1 }, total: Infinity, rate: [0.9, 2.1], cap: 14, minD: 12, mods: { hpMul: 1.05, speedMul: 1.03 } },
      open: ['armory'],
      done: [['REYES', 'Door\'s open! Get in here — grab the yellow case, that\'s the kits.']],
      pause: 2,
    },
    {
      obj: 'TAKE THE SCREENING KITS', type: 'interact', hold: 1.2, verb: 'TAKE', npc: 'reyes', npcAt: [114.6, 106.8],
      points: [{ kind: 'case', at: [113.0, 1.31, 105.0], face: [1, 0], label: 'SCREENING KITS' }],
      done: [
        ['REYES', 'That\'s all of them. Okoye won\'t open the gate with half the town on our heels, though.'],
        ['REYES', 'There\'s a fuel tanker parked at the Quik-Stop by Route 9. You thinking what I\'m thinking?'],
      ],
    },
    {
      obj: 'GET REYES TO THE QUIK-STOP', type: 'escort', npc: 'reyes', to: [146.0, 115.5], r: 3.2, label: 'QUIK-STOP', checkpoint: true,
      radio: [['REYES', 'East along Main, then the gas station. I\'ll keep up. Mostly.']],
      horde: { mix: { walker: 4, runner: 1, riot: 1 }, total: 16, rate: [2, 4], cap: 9, minD: 14 },
    },
    {
      obj: 'OPEN THE TANKER\'S VALVES', type: 'interact', hold: 2.2, verb: 'OPEN', npc: 'reyes',
      points: [
        { kind: 'panel', at: [157.6, 0.85, 119.95], face: [1, 0], label: 'DISCHARGE VALVE', msg: 'VALVE OPEN — FUEL SPILLING' },
        { kind: 'panel', at: [157.6, 0.85, 121.05], face: [1, 0], label: 'DISCHARGE VALVE', msg: 'VALVE OPEN — FUEL SPILLING' },
      ],
      radio: [['REYES', 'Rear of the trailer, both discharge valves. Let it run onto the forecourt.']],
      horde: { mix: { walker: 3, runner: 1 }, total: 8, rate: [3, 5], cap: 7, minD: 14 },
      spill: { at: [159.2, 120.5], r: 3.2 },
      done: [['REYES', 'Now get back. Way back. Then put one round into that puddle.']],
    },
    {
      obj: 'SHOOT THE FUEL FROM A SAFE DISTANCE', type: 'shoot', target: { at: [159.2, 0.05, 120.5], r: 3.0 }, label: 'FUEL SPILL', npc: 'reyes',
      radio: [['OKOYE', 'I\'ve got eyes on the forecourt. Whatever you\'re doing, do it now — there\'s a crowd coming up Route 9.']],
      horde: { mix: { walker: 5, runner: 2 }, total: Infinity, rate: [0.8, 1.6], cap: 14, minD: 10 },
      blast: { at: TANKER, R: 16, k: 2.6, mark: 'tanker', fire: [
        { at: [TANKER[0], 2.45, TANKER[2]], area: [4.6, 0.7], i: 340, range: 36 },   // the split barrel
        { at: [159.2, 0.05, 120.5], area: [2.6, 2.4], rate: 1.2 },                 // the spill on the forecourt
        { at: [148.0, 2.2, 120.5], area: [1.0, 0.9], rate: 0.5 },                  // the cab
      ] },
      done: [
        ['OKOYE', 'Holy — that lit up half the town. They\'re turning toward the fire. Good. Get to my gate, now!'],
      ],
      pause: 2.5,
    },
    {
      obj: 'GET TO THE CHECKPOINT GATE', type: 'reach', at: [129.0, 134.5], r: 3.5, label: 'CHECKPOINT 4', npc: 'reyes', checkpoint: true,
      radio: [['REYES', 'Down Route 9. Stay off the cars — they\'re hiding behind them.']],
      horde: { mix: { walker: 3, runner: 1, crawler: 1 }, total: 10, rate: [2.5, 5], cap: 8, minD: 14 },
    },
    {
      obj: 'HOLD THE GATE WHILE IT OPENS', type: 'hold', at: [129.0, 134.0], r: 4.5, time: 70, contest: true, drain: 0.6, label: 'GATE', sub: 'HOLD THE AREA IN FRONT OF THE GATE', npc: 'reyes',
      radio: [
        ['OKOYE', 'Screening kits confirmed on my scope. The gate is a heavy slider and the generator is cold — seventy seconds.'],
        ['OKOYE', 'Towers, light them up! Anything that isn\'t Rook or Reyes is a target!'],
      ],
      horde: { mix: { walker: 4, runner: 2, crawler: 1, riot: 1.2, brute: 0.25 }, total: Infinity, rate: [0.7, 1.6], cap: 16, minD: 11, mods: { hpMul: 1.08, speedMul: 1.05, dmgMul: 1.05 } },
      openStart: [],
      done: [['OKOYE', 'Gate\'s rolling! Move, move, move!']],
      open: ['gate'],
      pause: 1,
    },
    {
      obj: 'GET THROUGH THE GATE', type: 'reach', at: [129.0, 144.0], r: 3.0, label: 'THROUGH THE GATE', npc: 'reyes',
      horde: { mix: { walker: 2, runner: 3 }, total: 12, rate: [0.8, 1.5], cap: 10, minD: 9 },
      done: [
        ['OKOYE', 'Hands where I can see them. Medic — kits, now. Screen them both.'],
        ['REYES', 'Captain... the kits we ran on the station staff. Every Halvard employee who took the booster came back positive.'],
        ['OKOYE', 'Then the hospital is next. St. Aldric took the first patients three weeks ago. And Harker wants this town sterilized by six.'],
      ],
    },
  ],
};

const planned = (num, id, title, location, briefing) => ({ id, num, title, map: null, location, briefing, steps: [], planned: true });

export const CHAPTERS = [
  ch0,
  ch1,
  ch2,
  ch3,
  planned(4, 'ch4', 'SALTWATER', 'Pier 9 container yard · 11:20', 'A boat is waiting at the harbor. It will not wait long. Okoye\'s unit has gone quiet.'),
  planned(5, 'ch5', 'ORIGIN', 'Halvard deep lab · ??:??', 'Beneath the harbor lies the lab where the strain was born — and the first infected, Subject Zero.'),
];

export const chapterById = (id) => CHAPTERS.find((c) => c.id === id) || null;

export const DIFFICULTY = {
  standard:  { label: 'STANDARD',  hpMul: 1.0, dmgMul: 1.0, speedMul: 1.0, note: 'The intended experience.' },
  hardened:  { label: 'HARDENED',  hpMul: 1.25, dmgMul: 1.3, speedMul: 1.05, note: 'Tougher, angrier infected.' },
  nightmare: { label: 'NIGHTMARE', hpMul: 1.6, dmgMul: 1.7, speedMul: 1.1, note: 'For veterans with good aim.' },
};
