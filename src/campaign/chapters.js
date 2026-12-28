// Campaign "Containment Breach": chapter list and mission scripts.
//
// A chapter is a list of steps run in order by Mission (mission.js). Step fields:
//   obj        objective text shown in the HUD
//   type       'reach' | 'interact' | 'survive' | 'kill' | 'clear' | 'talk'
//   zone/at/r  reach: a zone key, or a point [x, z] with radius r
//   points     interact: [{ at: [x, y, z], label }] — all must be used; hold = seconds of holding F
//   verb       interact prompt verb ("RESTART", "TAKE")
//   time       survive: seconds
//   spawn      kill: [[type, x, z], ...] — every spawned target must die
//   horde      { mix: {type: weight}, total, rate: [min, max] s, cap, minD, mods: {hpMul, speedMul, dmgMul} }
//   radio      lines played when the step starts: [speaker, text]
//   done       lines played when the step completes
//   checkpoint save a checkpoint when the step starts (retry resumes here)
//   safe       supply terminal (B) usable during this step once no zombies are alive
//   pause      seconds to wait after completion before the next step starts

export const SPEAKERS = {
  VALE: { name: 'DR. INES VALE', color: '#7fd6ff' },
  OKOYE: { name: 'CPT. MARA OKOYE', color: '#ffc46b' },
  PA: { name: 'FACILITY P.A.', color: '#c8c8c0' },
};

const ch0 = {
  id: 'ch0',
  num: 0,
  title: 'LIGHTS OUT',
  map: 'sector9',
  location: 'Halvard Biotech — Sector 9, sublevel 2 · 02:14',
  briefing: 'Night shift. Twenty minutes ago the containment alarms in Lab B went off and the radio went quiet. The blast doors are running on dying backup power. Somebody down here is still alive — and she knows your name.',
  start: [24.5, 0, 27.5],
  steps: [
    {
      obj: 'REACH THE GENERATOR HALL', type: 'reach', zone: 'generator', checkpoint: true,
      radio: [
        ['PA', 'Containment failure, Lab B. All personnel shelter in place. Containment failure, Lab B.'],
        ['VALE', 'Is anyone on this channel? This is Dr. Vale, Lab B. The specimen doors failed and the backup power is dying.'],
        ['VALE', 'You — security, on the corridor camera. Rook, isn\'t it? Get to the generator hall, west end of the corridor. Please hurry.'],
      ],
      horde: { mix: { walker: 1 }, total: 5, rate: [3, 6], cap: 4, minD: 16 },
    },
    {
      obj: 'RESTART THE GENERATORS', type: 'interact', hold: 2.5, verb: 'RESTART',
      points: [
        { at: [8.45, 1.05, 36.5], label: 'GENERATOR A' },
        { at: [8.45, 1.05, 47.0], label: 'GENERATOR B' },
        { at: [16.45, 1.25, 50.1], label: 'MAIN BREAKER' },
      ],
      radio: [
        ['VALE', 'Two generator consoles and the main breaker. Bring all three online.'],
        ['VALE', 'They\'ll be loud. Everything on this level is going to hear it.'],
      ],
      horde: { mix: { walker: 3, crawler: 1 }, total: Infinity, rate: [2.5, 5], cap: 7, minD: 12 },
    },
    {
      obj: 'HOLD OUT WHILE POWER STABILIZES', type: 'survive', time: 75,
      radio: [
        ['PA', 'Primary power restored. Blast door capacitors charging.'],
        ['VALE', 'It\'s working! Ninety seconds to charge the doors — hold on, Rook, they\'re coming to the noise!'],
      ],
      horde: { mix: { walker: 4, crawler: 1, runner: 2 }, total: Infinity, rate: [0.8, 2.2], cap: 14, minD: 11, mods: { hpMul: 1.05, speedMul: 1.04, dmgMul: 1.05 } },
      done: [
        ['PA', 'Blast doors sealed. Lab B isolated.'],
        ['VALE', 'Doors are holding. I owe you my life. Take a breath — there\'s a supply terminal in the corridor.'],
      ],
      pause: 3,
    },
    {
      obj: 'GET TO THE SPECIMEN VAULT', type: 'reach', zone: 'vault', checkpoint: true, safe: true,
      radio: [
        ['VALE', 'One more thing. My research drive is in the Specimen Vault, next to Subject 09\'s tank.'],
        ['VALE', 'Everything we know about this strain is on it. If it burns with this place, so does any chance of a cure.'],
      ],
      horde: { mix: { walker: 3, screamer: 1, crawler: 1 }, total: 9, rate: [4, 8], cap: 5, minD: 14 },
    },
    {
      obj: 'RECOVER DR. VALE\'S RESEARCH DRIVE', type: 'interact', hold: 1.5, verb: 'TAKE',
      points: [{ at: [64.5, 0.56, 42.25], label: 'RESEARCH DRIVE' }],
      radio: [['VALE', 'The tank is open? No... Subject 09 was sedated. It was sedated.']],
      done: [
        ['VALE', 'You have it? Good. Rook — something big is moving through Lab B. Toward you.'],
      ],
    },
    {
      obj: 'KILL THE HEAVY SPECIMEN', type: 'kill',
      spawn: [['brute', 45.5, 48.5]],
      horde: { mix: { walker: 3, runner: 1 }, total: 10, rate: [2, 4], cap: 8, minD: 12 },
      done: [['VALE', 'It\'s down. God. That was Hale from logistics — I recognized his badge.']],
      pause: 2,
    },
    {
      obj: 'ESCAPE THROUGH THE LOADING DOCK', type: 'reach', at: [12.8, 2.4], r: 2.6, checkpoint: true, safe: true,
      radio: [
        ['VALE', 'The north dock door is jammed half open. Get out — the army is setting up a quarantine line outside.'],
        ['VALE', 'Find me topside. I\'m sending you a meeting point.'],
      ],
      horde: { mix: { walker: 2, runner: 3, crawler: 1 }, total: 22, rate: [0.8, 2], cap: 12, minD: 10, mods: { hpMul: 1.1, speedMul: 1.06, dmgMul: 1.1 } },
      done: [
        ['OKOYE', 'Movement at the Sector 9 dock. Hold fire — hold fire! Survivor, hands where I can see them.'],
      ],
    },
  ],
};

const planned = (num, id, title, location, briefing) => ({ id, num, title, map: null, location, briefing, steps: [], planned: true });

export const CHAPTERS = [
  ch0,
  planned(1, 'ch1', 'QUARANTINE LINE', 'Marrow Creek township · 03:40', 'The army has sealed the town around the complex. Captain Okoye will get you through the line — if you bring her Vale\'s research and hold the checkpoint until the convoy arrives.'),
  planned(2, 'ch2', 'ST. ALDRIC HOSPITAL', 'St. Aldric General · 05:10', 'The first patients came in three weeks ago. All of them worked for Halvard. Find Vale\'s notes in the records wing before the hospital is lost.'),
  planned(3, 'ch3', 'UNDER THE CITY', 'Line 4 maintenance tunnels · 07:55', 'The streets are gone. The only way across the river is the old subway line — if you can get a train moving.'),
  planned(4, 'ch4', 'SALTWATER', 'Pier 9 container yard · 11:20', 'A boat is waiting at the harbor. It will not wait long. Okoye\'s unit has gone quiet.'),
  planned(5, 'ch5', 'ORIGIN', 'Halvard deep lab · ??:??', 'Beneath the harbor lies the lab where the strain was born — and the first infected, Subject Zero.'),
];

export const chapterById = (id) => CHAPTERS.find((c) => c.id === id) || null;

export const DIFFICULTY = {
  standard:  { label: 'STANDARD',  hpMul: 1.0, dmgMul: 1.0, speedMul: 1.0, note: 'The intended experience.' },
  hardened:  { label: 'HARDENED',  hpMul: 1.25, dmgMul: 1.3, speedMul: 1.05, note: 'Tougher, angrier infected.' },
  nightmare: { label: 'NIGHTMARE', hpMul: 1.6, dmgMul: 1.7, speedMul: 1.1, note: 'For veterans with good aim.' },
};
