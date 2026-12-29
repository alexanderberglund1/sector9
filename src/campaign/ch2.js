// Chapter 2: St. Aldric Hospital. Ambulance bay → admitting → the atrium pack → wards → records →
// down the service stair into the flooded basement → mortuary → up to the roof and the helicopter.
// Storeys: f 0 basement (y -4.65), 1 ground (0), 2 wards (4.65), 3 roof (9.3).
const F0 = -4.65, F2 = 4.65, F3 = 9.3;
const all = (mode, ...keys) => Object.fromEntries(keys.map((k) => [k, mode]));
const GROUND = ['erWait', 'er', 'corrG', 'admin', 'coreG', 'flightG', 'lobbyN', 'atrium', 'stairA'];
const WARDS = ['coreW', 'flightW', 'wardCorr', 'wardA', 'wardB', 'records', 'or', 'gallery', 'landing'];
const BASEMENT = ['coreB', 'flightB', 'tunnel', 'plant', 'morgue'];

export const PAD = [25.2, 32.0];   // centre of the helipad

export const ch2 = {
  id: 'ch2',
  num: 2,
  title: 'ST. ALDRIC HOSPITAL',
  map: 'staldric',
  location: 'St. Aldric General · 05:10',
  briefing: 'The first patients came in three weeks ago, and every one of them worked for Halvard. Vale sent her notes to a doctor here before the phones went dead. Find them, and find out who covered it up. Colonel Harker burns the district at six.',
  start: [10.5, 0, 48.5],
  startYaw: 0,
  startLoadout: { owned: { pistol: true, smg: true }, ammo: { smg: { mag: 32, res: 160 } } },
  models: ['heli'],
  power: { pad: 'dark', ...all('dark', ...BASEMENT) },
  doors: {
    records: { cells: [6, 26, 7, 26], f: 2 },        // after-hours shutters: the records wing
    recordsOR: { cells: [13, 32, 13, 33], f: 2 },
    mortW: { cells: [30, 35, 30, 36], f: 0 },        // the mortuary's electric doors
    mortN: { cells: [40, 26, 41, 26], f: 0 },
  },
  npcs: {
    hollis: {
      name: 'TESS HOLLIS', variant: 'nurse', hp: 280, rifle: false, model: 'nurse',
      look: { skin: [0.5, 0.35, 0.28], shirt: [0.05, 0.2, 0.21], pants: [0.05, 0.2, 0.21], shoe: [0.55, 0.55, 0.53], cloth: 6, sleeve: 0.45, age: 0.2 },
      barks: {
        hurt: [['HOLLIS', 'Ah! Get it off me!'], ['HOLLIS', 'It\'s got my arm!'], ['HOLLIS', 'Behind me, behind me!']],
        low: [['HOLLIS', 'I can\'t... I can\'t take much more of this.'], ['HOLLIS', 'I\'m losing blood. I know how much. Please hurry.']],
        wait: [['HOLLIS', 'Wait! Don\'t leave me down here!'], ['HOLLIS', 'I\'m coming, I\'m coming. Slow down.']],
      },
      deathLine: [['OKOYE', 'We lost her. She was the last one alive in that building, Rook.']],
    },
  },
  pickups: [
    { id: 'c2_er', kind: 'cache', at: [33.45, 0, 33.9], f: 1, face: [-1, 0], label: 'SUPPLY CACHE' },
    { id: 'c2_admin', kind: 'cache', at: [14.6, 0, 13.6], f: 1, face: [0, 1], label: 'SUPPLY CACHE' },
    { id: 'c2_wardb', kind: 'cache', at: [56.4, F2, 14.4], f: 2, face: [-1, 0], label: 'SUPPLY CACHE' },
    { id: 'c2_or', kind: 'cache', at: [33.3, F2, 33.0], f: 2, face: [-1, 0], label: 'SUPPLY CACHE' },
    { id: 'c2_plant', kind: 'cache', at: [20.9, F0 + 0.75, 46.5], f: 0, face: [0, -1], label: 'SUPPLY CACHE' },
    { id: 'c2_roof', kind: 'cache', at: [4.6, F3, 29.6], f: 3, face: [1, 0], label: 'SUPPLY CACHE' },
    { id: 'g2_revolver', kind: 'guncase', at: [40.0, F2 + 0.75, 28.0], f: 2, face: [0, 1], label: '.44 REVOLVER', weapon: 'revolver', elseCache: true },
    { id: 'i2_triage', kind: 'intel', at: [11.35, 1.1, 36.0], f: 1, label: 'TRIAGE SHEET', title: 'EMERGENCY — TRIAGE, FIRST SATURDAY',
      text: '17:20 — Male, 34, fever 40.6. Halvard badge. Says he got a flu booster at work.\n18:05 — Female, 29, fever 41.0. Halvard badge.\n18:40 — Two more. Same badge, same story.\n19:15 — Dr. Marsh came down in person and took all the charts. "Influenza. Nobody calls the county."\n21:00 — Out of beds. I have stopped asking where they work.' },
    { id: 'i2_wardb', kind: 'intel', at: [38.2, F2 + 0.8, 14.9], f: 2, label: 'NIGHT REPORT', title: 'WARD B — NIGHT REPORT',
      text: 'Bed 6 tore through his restraints at 02:10. His pulse stopped at 01:35. I wrote both times down twice, because nobody is going to believe me.\nBed 8 has not blinked since supper.\nAdministration says isolate and wait for Halvard\'s team. They welded nothing, they only locked it. We are on the wrong side of the door.\nIf you read this: do not shoot them in the chest. It makes no difference to them.\n— L. Aldana, RN' },
    { id: 'i2_or', kind: 'intel', at: [22.6, F2 + 0.9, 29.4], f: 2, label: 'THEATRE LOG', title: 'THEATRE 2 — OPERATING LOG',
      text: 'Procedure: exploratory, patient 0041, Halvard staff.\nTissue is warm at an ambient of 19 degrees, eleven hours after death.\nThe heart is not beating. Something else is moving the blood.\n23:52 — Patient opened his eyes on the table. Dr. Osei is dead. We closed the doors.\nMarsh watched all of it through the window, and he took notes.' },
    { id: 'i2_marsh', kind: 'intel', at: [9.6, F2 + 0.76, 39.5], f: 2, label: 'MARSH\'S LETTER', title: 'TO WHOEVER COMES',
      text: 'My name is Edwin Marsh. I ran the staff booster program at Halvard.\nIt was never a flu shot. It was the strain itself, weakened, to see who would carry it. I signed the admissions as influenza so that nobody would ask.\nThe one it came from was a volunteer. He was brave, and he was already dying, and his sister let us try. Ask her.\nI have put everything on this board. I am sorry. I took the booster too.' },
    { id: 'i2_ledger', kind: 'intel', at: [45.4, F0 + 0.92, 40.6], f: 0, label: 'MORTUARY LEDGER', title: 'MORTUARY — LEDGER, LAST PAGE',
      text: 'Received: 61. Released: 0. Present at the 06:00 count: 48.\nI counted again. 48.\nDrawer 3 was open from the inside.\nThe porters will not come down any more. I have put the big cylinder rack against the tunnel door.\n40. I can hear the other ones in the corridor.' },
    { id: 'i2_roof', kind: 'intel', at: [6.6, F3 + 1.0, 28.0], f: 3, label: 'PAGE FROM A CHART', title: 'ON THE BACK OF A CHART',
      text: 'We painted it big so they would see it from the air.\nTwo helicopters came over. The second one had a loudspeaker. It told us to go back inside.\n51 of us. Then 47. We crossed it out and wrote 42.\nThe fever cases asked to be put by the parapet. They held hands.\nIf somebody finds this: Tess Hollis stayed downstairs with the ones who couldn\'t walk. Please look for her.' },
  ],
  steps: [
    {
      obj: 'GET INTO THE EMERGENCY DEPARTMENT', type: 'reach', zone: 'er', checkpoint: true,
      beds: [{ zone: 'er', n: 1 }],
      radio: [
        ['OKOYE', 'This is as close as my driver will go, Rook. The ambulance bay is right in front of you.'],
        ['OKOYE', 'Every positive kit in town traces back to this building. Harker burns the district at six. You have fifty minutes.'],
        ['VALE', 'Three weeks ago I sent my notes to a doctor at St. Aldric. If they still exist, they\'re in the records wing. Second floor.'],
      ],
      horde: { mix: { walker: 1 }, total: 4, rate: [4, 7], cap: 3, minD: 14 },
    },
    {
      obj: 'CHECK THE ADMISSIONS COMPUTER', type: 'interact', hold: 1.6, verb: 'READ', checkpoint: true,
      points: [{ at: [27.1, 1.0, 15.3], f: 1, face: [0, -1], zone: 'admin', label: 'ADMISSIONS LOG', msg: 'ADMISSIONS LOG — SENT TO OKOYE' }],
      radio: [['OKOYE', 'Start with admitting, across the corridor. I want to know who came through that door first.']],
      horde: { mix: { walker: 4, crawler: 1 }, total: 9, rate: [3, 5], cap: 6, minD: 13 },
      done: [
        ['OKOYE', 'I\'m reading it now. Nineteen patients in the first week. Every single one on a Halvard badge.'],
        ['VALE', 'And booked as influenza. All of them signed in by the same physician. Marsh.'],
        ['OKOYE', 'Your Marsh? From Sector 9?'],
        ['VALE', 'He ran the staff boosters. Find my notes, Rook. Take the main stair, through the lobby.'],
      ],
    },
    {
      obj: 'CROSS THE LOBBY TO THE MAIN STAIR', type: 'reach', at: [47.5, 36.2], f: 1, r: 4.2, label: 'MAIN STAIR',
      horde: { mix: { walker: 3, patient: 1 }, total: 5, rate: [3, 6], cap: 4, minD: 14 },
      shriek: { at: [54.5, 1, 45.0], t: 0 },
      done: [
        ['OKOYE', 'What in God\'s name was that?'],
        ['VALE', 'Shriekers. They don\'t hunt. They call the ones that do.'],
      ],
    },
    {
      obj: 'KILL THE SHRIEKERS', type: 'kill', checkpoint: true,
      spawn: [['screamer', 45.5, 46.6, 1], ['screamer', 54.8, 45.2, 1], ['screamer', 49.6, 32.4, 2]],
      call: { mix: { runner: 3, walker: 2, patient: 1 }, n: 4 },
      power: { atrium: 'flicker', lobbyN: 'flicker', gallery: 'flicker' },
      powerDone: { atrium: 'normal', lobbyN: 'normal', gallery: 'normal' },
      radio: [['VALE', 'Take the shriekers first. Every time one screams, more will come.']],
      horde: { mix: { walker: 3, runner: 1 }, total: 10, rate: [2.5, 5], cap: 8, minD: 12 },
      done: [['OKOYE', 'Quiet again. Keep moving, up the stair.']],
      pause: 1.5,
    },
    {
      obj: 'CLIMB TO THE WARD CORRIDOR', type: 'reach', zone: 'wardCorr', checkpoint: true,
      beds: [{ zone: 'wardA', n: 4 }, { zone: 'wardB', n: 2 }],
      horde: { mix: { walker: 3, crawler: 1 }, total: 5, rate: [3, 6], cap: 4, minD: 13 },
      done: [['VALE', 'Records is at the west end, but it\'s shut after hours. The night nurse in Ward A carried the key.']],
    },
    {
      obj: 'FIND THE RECORDS KEY IN WARD A', type: 'interact', hold: 1.2, verb: 'TAKE',
      points: [{ kind: 'keycard', at: [16.6, F2 + 0.97, 14.9], f: 2, zone: 'wardA', label: 'RECORDS KEY' }],
      radio: [['OKOYE', 'Go easy in there. That ward was supposed to be evacuated.']],
      horde: { mix: { walker: 3, patient: 2 }, total: 6, rate: [4, 7], cap: 4, minD: 13 },
      wake: 'wardA',
      powerDone: { wardA: 'red' },
      done: [['VALE', 'Rook. The beds. Get away from the beds!']],
      pause: 0.6,
    },
    {
      obj: 'FIGHT YOUR WAY TO RECORDS', type: 'reach', zone: 'records', checkpoint: true,
      openStart: ['records'],
      power: { wardA: 'red', wardCorr: 'flicker' },
      horde: { mix: { patient: 4, walker: 3, runner: 1.5 }, total: 18, rate: [1.4, 3], cap: 10, minD: 11 },
      done: [['VALE', 'This is it. There should be a desk at the back.']],
    },
    {
      obj: 'TAKE VALE\'S NOTES', type: 'interact', hold: 2, verb: 'TAKE', checkpoint: true,
      points: [{ kind: 'drive', at: [5.0, F2 + 0.8, 40.15], f: 2, label: 'VALE\'S NOTES', msg: 'VALE\'S NOTES — RECOVERED' }],
      horde: { mix: { walker: 3, patient: 1 }, total: 5, rate: [4, 7], cap: 4, minD: 11 },
      open: ['recordsOR'],
      powerDone: all('dark', ...WARDS, ...GROUND),
      done: [
        ['VALE', 'That\'s my handwriting. And the board... Marsh came back here. He pinned up all of it.'],
        ['OKOYE', 'What am I looking at, Doctor?'],
        ['VALE', 'There was never any flu. The booster was the strain. Halvard gave it to its own people to see who would carry it.'],
        ['PA', 'Mains failure. Emergency generator: no response. Please remain where you are.'],
      ],
      pause: 1.5,
    },
    {
      obj: 'TAKE THE SERVICE STAIR TO THE BASEMENT', type: 'reach', at: [2.0, 23.6], f: 0, r: 2.4, label: 'SERVICE STAIR B', checkpoint: true,
      radio: [
        ['HOLLIS', 'Hello? There\'s a light on the ward phone, so somebody\'s up there. Please pick up.'],
        ['HOLLIS', 'I\'m Tess Hollis, I\'m a nurse. I\'m locked in the mortuary. The doors are electric, and the water keeps rising.'],
        ['OKOYE', 'The emergency generator is in the plant room on that same floor. Start it and her doors will open. Service stair, west end.'],
      ],
      horde: { mix: { patient: 2, walker: 2, crawler: 1 }, total: 9, rate: [3, 6], cap: 5, minD: 11 },
      done: [['HOLLIS', 'Watch the water. They lie down in it. You won\'t see them until they move.']],
    },
    {
      obj: 'RESTART THE EMERGENCY GENERATOR', type: 'interact', hold: 2.4, verb: 'OPEN', checkpoint: true,
      points: [
        { kind: 'panel', at: [24.55, F0 + 1.35, 46.95], f: 0, face: [0, -1], verb: 'OPEN', label: 'FUEL VALVE', msg: 'FUEL LINE — OPEN' },
        { kind: 'console', at: [29.62, F0 + 1.35, 40.4], f: 0, face: [-1, 0], verb: 'RESET', label: 'BREAKERS', msg: 'BREAKERS — RESET' },
        { at: [20.75, F0 + 1.6, 36.71], f: 0, face: [0, 1], verb: 'CRANK', label: 'GENERATOR', msg: 'GENERATOR — TURNING OVER' },
      ],
      radio: [['OKOYE', 'Fuel, breakers, then the starter. It\'ll make a racket.']],
      horde: { mix: { crawler: 3, walker: 2, patient: 1 }, total: 14, rate: [2.5, 5], cap: 7, minD: 10 },
    },
    {
      obj: 'HOLD THE PLANT ROOM UNTIL THE POWER IS BACK', type: 'survive', time: 55,
      power: { plant: 'flicker' },
      radio: [['HOLLIS', 'I can hear it! I can hear the engine. So can they.']],
      horde: { mix: { crawler: 3, walker: 3, runner: 1.5, patient: 1 }, total: Infinity, rate: [0.9, 2], cap: 13, minD: 9, mods: { hpMul: 1.05, speedMul: 1.03 } },
      open: ['mortW', 'mortN'],
      powerDone: all('normal', ...BASEMENT, 'corrG', 'coreG', 'flightG', 'coreW', 'flightW', 'coreR'),
      done: [['HOLLIS', 'The lights are on. The doors are moving. Please tell me that\'s you.']],
      pause: 1.5,
    },
    {
      obj: 'FIND NURSE HOLLIS IN THE MORTUARY', type: 'reach', at: [46.6, 37.6], f: 0, r: 3.0, label: 'TESS HOLLIS', npc: 'hollis', npcAt: [47.2, 37.8, 0],
      horde: { mix: { crawler: 2, walker: 2 }, total: 5, rate: [3, 6], cap: 4, minD: 12 },
      done: [
        ['HOLLIS', 'You\'re real. Oh, thank God.'],
        ['HOLLIS', 'Forty-two people went up to the roof. I stayed with the ones who couldn\'t walk.'],
        ['OKOYE', 'Rook, I have one helicopter that still takes my orders. Bring her up to the roof.'],
      ],
    },
    {
      obj: 'GET HOLLIS UP TO THE ROOF', type: 'escort', npc: 'hollis', to: [16.6, 18.2], f: 3, r: 3.4, label: 'ROOF', checkpoint: true,
      beds: [{ zone: 'wardA', n: 2 }],
      horde: { mix: { walker: 4, patient: 2, crawler: 1, runner: 1 }, total: 20, rate: [2, 4], cap: 8, minD: 12 },
      lines: [
        [7, 'HOLLIS', 'Dr. Marsh came back at the end. He sat in records for two days and never took his coat off.'],
        [20, 'HOLLIS', 'He said he had signed their death certificates before he gave them the shot.'],
        [33, 'HOLLIS', 'He said the first one was a volunteer. That it was somebody\'s brother.'],
        [41, 'OKOYE', 'Vale? You still with us?'],
        [46, 'VALE', '...Just get to the roof, Rook.'],
      ],
    },
    {
      obj: 'LIGHT UP THE HELIPAD', type: 'interact', hold: 1.8, verb: 'START', npc: 'hollis', checkpoint: true,
      points: [
        { kind: 'console', at: [34.2, F3 + 0.95, 24.85], f: 3, face: [0, 1], verb: 'START', label: 'FLOODLIGHT', msg: 'FLOODLIGHT — ON' },
        { at: [35.53, F3 + 1.18, 36.6], f: 3, face: [-1, 0], verb: 'SWITCH ON', label: 'LANDING LIGHTS', msg: 'LANDING LIGHTS — ON', power: { pad: 'normal' } },
      ],
      radio: [['PILOT', 'St. Aldric, this is Dustoff Two. I can\'t put down on a roof I can\'t see. Give me some light.']],
      horde: { mix: { walker: 3, patient: 1, runner: 1 }, total: 8, rate: [3, 5], cap: 6, minD: 12 },
    },
    {
      obj: 'HOLD THE HELIPAD UNTIL THE HELICOPTER LANDS', type: 'hold', at: PAD, f: 3, r: 7, time: 95, contest: false, drain: 0.4, label: 'HELIPAD', sub: 'STAY ON THE HELIPAD', npc: 'hollis', checkpoint: true, npcHp: 0.5,
      call: { mix: { runner: 2, walker: 2 }, n: 3 },
      radio: [['PILOT', 'I see your light. Ninety seconds. Everything on that street sees it too.']],
      lines: [
        [36, 'HOLLIS', 'They\'re coming up the stair! All of them!'],
        [62, 'PILOT', 'Thirty seconds. I have you in the searchlight. Keep the middle of the pad clear.'],
      ],
      horde: { mix: { walker: 4, runner: 2, patient: 2, screamer: 0.5, brute: 0.3 }, total: Infinity, rate: [0.7, 1.6], cap: 16, minD: 10, mods: { hpMul: 1.08, speedMul: 1.05, dmgMul: 1.05 } },
      heli: { land: PAD, y: F3, from: 0.55 },        // flies in during the last part of the hold
      done: [['PILOT', 'Skids are down. Move, move!']],
      pause: 1,
    },
    {
      obj: 'GET ON THE HELICOPTER', type: 'reach', at: [22.6, 32.0], f: 3, r: 2.4, label: 'HELICOPTER', npc: 'hollis',
      heli: { land: PAD, y: F3, landed: true },
      horde: { mix: { walker: 2, runner: 3 }, total: 12, rate: [0.8, 1.5], cap: 10, minD: 10 },
      done: [['PILOT', 'Two aboard, lifting.']],
    },
    {
      obj: 'HOLD ON', type: 'ride', npc: 'hollis', time: 25,
      heli: { land: PAD, y: F3, landed: true }, look: [32, F3 + 2, 28],
      lines: [
        [4.5, 'HARKER', 'All stations, this is Harker. The timetable has moved. Fire mission, St. Aldric and everything around it.'],
        [12.5, 'OKOYE', 'Colonel, I have people in the air over that grid! Abort! Abort!'],
        [18.5, 'PILOT', 'We\'re not going to clear it. Brace. Brace!'],
      ],
      shells: [[14.2, 44, F3 + 0.4, 14], [15.6, 12, F3 + 0.4, 22], [16.9, 52, F3 + 0.6, 40], [17.6, 30, F3 + 0.4, 30], [19.4, 8, 1, 46], [20.6, 24, F3 + 0.4, 12], [21.4, 60, 4, 30], [22.9, 0, 0, 0, [-5, -5, -3]]],
    },
  ],
};
