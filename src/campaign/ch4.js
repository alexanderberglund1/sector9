// Chapter 4: Saltwater. Out of the wrecked train into the rain → the overrun checkpoint (Reyes, the L-60) →
// over the container yard with Hollis → Okoye in the harbor office → power and crane key, in any order →
// the stillness → lift the box that shuts the pier → the flare: ten minutes → storm chain → bring them both to
// the pier → hold it until the tug is alongside → out under Harker's guns, to the door under the breakwater.
// One storey with relief (see maps/pier9): heights come from the map, so steps need no floor.
const OFFICE = 3.0;
const ROOM = [118.6, 77.4, 0, 1.2];                           // Hollis, beside the captain's chair
const SEAT = { okoye: [119.3, OFFICE - 0.44, 79.4, -1.85] };   // by the window to the sea, turned to the door
const INSIDE = { npc: 'okoye', npcTo: [119.3, 79.4], npcStay: true, npcSafe: true, with: { hollis: ROOM }, seats: SEAT };

export const ch4 = {
  id: 'ch4',
  num: 4,
  title: 'SALTWATER',
  map: 'pier9',
  location: 'Pier 9 container yard · 11:20',
  briefing: 'The train is off its rails and the sea is just above you. Okoye told you not to call her. Nobody has answered from her post at Pier 9 since ten o\'clock.',
  start: [30.5, -3.1, 12.5],
  startYaw: Math.PI / 2 * 3,
  guns: ['l60'], models: ['flaregun'],
  power: { harbor: 'dark' },
  clock: {
    label: 'KITTIWAKE WAITS', fail: 'THE KITTIWAKE HAS TURNED BACK', failLines: [['RUNA', 'It\'s noon. I can\'t wait any longer. I\'m sorry. I\'m so sorry.']],
    lines: [
      [300, 'RUNA', 'Five minutes. I\'m holding her behind the wreck, where he can\'t see me.'],
      [120, 'RUNA', 'Two minutes! If nobody is on that pier, I have to turn her around.'],
      [45, 'OKOYE', 'Rook, that clock is real. Move!'],
    ],
  },
  bodies: [{ variant: 'captain', at: [59.0, 0, 21.72], yaw: 0.12, look: { skin: [0.34, 0.27, 0.24], shirt: [0.15, 0.165, 0.11], pants: [0.14, 0.155, 0.11], shoe: [0.05, 0.045, 0.04], cloth: 3, age: 0.3, blood: 0.85 } }],
  npcs: {
    hollis: {
      name: 'TESS HOLLIS', variant: 'nurse', hp: 340, rifle: false, model: 'nurse', yaw: -1.5,
      look: { skin: [0.5, 0.35, 0.28], shirt: [0.05, 0.2, 0.21], pants: [0.05, 0.2, 0.21], shoe: [0.55, 0.55, 0.53], cloth: 6, sleeve: 0.45, age: 0.2 },
      barks: {
        hurt: [['HOLLIS', 'Ah! Get it off me!'], ['HOLLIS', 'It\'s got my arm!'], ['HOLLIS', 'Rook! Behind me!']],
        low: [['HOLLIS', 'I can\'t... I can\'t take much more of this.'], ['HOLLIS', 'I\'m bleeding. I know what that means. Hurry.']],
        wait: [['HOLLIS', 'Don\'t leave me standing out here!']],
      },
      deathLine: [['OKOYE', 'Who was that on the radio just now? Rook? Who was that?']],
    },
    okoye: {
      name: 'CPT. OKOYE', variant: 'captain', hp: 460, rifle: false, wounded: 0.75, walk: 1.5, jog: 3.1, voice: 1.2, yaw: 0.35, armed: { dmg: 46, every: 1.35, range: 13 },
      look: { skin: [0.3, 0.19, 0.14], shirt: [0.16, 0.17, 0.12], pants: [0.15, 0.16, 0.12], shoe: [0.05, 0.045, 0.04], cloth: 3, age: 0.25 },
      barks: {
        hurt: [['OKOYE', 'Get off! Get off me!'], ['OKOYE', 'I\'m hit! I\'m still up!'], ['OKOYE', 'On my left! My left!']],
        low: [['OKOYE', 'I\'m going down, Rook. I need you here.'], ['OKOYE', 'I can\'t feel my leg.']],
        wait: [['OKOYE', 'I can\'t go that fast. Come back here.']],
      },
      deathLine: [['HOLLIS', 'No. No, no, no. Captain? Rook... she\'s gone.']],
    },
  },
  pickups: [
    { id: 'c4_term', kind: 'cache', at: [12.2, -3.1, 17.4], face: [0, -1], label: 'SUPPLY CACHE' },
    { id: 'c4_gate', kind: 'cache', at: [46.6, 0, 18.3], face: [0, 1], label: 'SUPPLY CACHE' },
    { id: 'c4_siding', kind: 'cache', at: [30.4, 0, 31.2], face: [0, 1], label: 'SUPPLY CACHE' },
    { id: 'c4_rowa', kind: 'cache', at: [71.6, 0, 38.0], face: [1, 0], label: 'SUPPLY CACHE' },
    { id: 'c4_top', kind: 'cache', at: [78.8, 2.6, 48.2], face: [0, -1], label: 'SUPPLY CACHE' },
    { id: 'c4_sub', kind: 'cache', at: [16.6, 0, 53.9], face: [0, -1], label: 'SUPPLY CACHE' },
    { id: 'c4_work', kind: 'cache', at: [137.2, 0, 33.0], face: [0, 1], label: 'SUPPLY CACHE' },
    { id: 'c4_office', kind: 'cache', at: [126.6, OFFICE, 72.6], face: [0, 1], label: 'SUPPLY CACHE' },
    { id: 'c4_crane', kind: 'cache', at: [84.9, 5.2, 70.9], face: [-1, 0], label: 'SUPPLY CACHE' },
    { id: 'c4_apron', kind: 'cache', at: [70.2, 0, 87.6], face: [1, 0], label: 'SUPPLY CACHE' },
    { id: 'c4_mole', kind: 'cache', at: [18.6, 0, 115.0], face: [1, 0], label: 'SUPPLY CACHE' },
    { id: 'c4_pier', kind: 'cache', at: [104.6, 0, 110.8], face: [-1, 0], label: 'SUPPLY CACHE' },
    { id: 'c4_head', kind: 'cache', at: [109.6, 0, 129.0], face: [-1, 0], label: 'SUPPLY CACHE' },
    { id: 'i4_noon', kind: 'intel', at: [45.9, 1.0, 17.0], label: 'ORDER', title: 'COL. HARKER — ORDER FOR PIER 9',
      text: 'To all units, harbor side.\n1. Dr. Vale is to be brought to me alive and able to speak. Nobody else at Pier 9 matters to me.\n2. The crane is to put one container across the pier. Take the key with you. (It was left in the workshop. Find out who.)\n3. At 12:00 the north battery opens fire on everything that floats, whoever is on it.\n4. Captain Okoye has been relieved. If she does not accept this, relieve her.' },
    { id: 'i4_last', kind: 'intel', at: [119.5, OFFICE + 0.76, 80.45], label: 'LAST ORDER', title: 'CPT. OKOYE — TO MY UNIT',
      text: '10:20 — You are released from this post.\nYou held a gate for eleven hours with four magazines each, and you let through every person who could stand up and say their name. I have the list. It is a good list.\nThere is no transport. There is no second position. Go in pairs, go inland, and do not stop for a voice that calls you from the water.\nSergeant Reyes has asked to stay. I have ordered him not to. He says the radio is very bad today.\n— Okoye' },
    { id: 'i4_lights', kind: 'intel', at: [122.0, OFFICE + 0.77, 75.1], label: 'HARBOR LOG', title: 'HARBOR MASTER — NIGHT LOG',
      text: 'Tue. 02:10 — Lights under the water again, off the breakwater. Green. They go on one after the other, like a street.\nTue. 02:25 — Rang Halvard. They say it is maintenance. I asked of what. They asked for my full name.\nThu. 01:50 — Two divers went down to clear a screw. One came up. He would not take his mask off.\nFri. 03:30 — No lights tonight. All the gulls have left the breakwater.' },
    { id: 'i4_hum', kind: 'intel', at: [128.0, 0.98, 37.1], label: 'DOCK WORKER\'S NOTE', title: 'FOUND IN A LOCKER, CRANE WORKSHOP',
      text: 'Whoever gets my shift:\nThe gray boxes with no name on them go straight from the truck to the barge. Do not set them down. Do not stand on them. Do not put your ear to them, I know you will want to.\nThey hum. It is not a motor. Pavo says it is the same four notes, over and over, and that his little girl has started to sing them, and she has never been here.\nAsk for a transfer.' },
    { id: 'i4_tow', kind: 'intel', at: [15.0, 0.02, 123.2], label: 'TOWING LOG', title: 'TUG KITTIWAKE — TOWING LOG',
      text: '3 Aug. — Halvard, 1 barge, sealed. Pier 9 to breakwater. Cash.\n19 Aug. — Halvard, 1 barge, sealed. Same. They open the door from inside and I let go the line. I am not to look.\n2 Sept. — Halvard, 2 barges. Jonas says I should ask. Jonas drives a train, nobody pays him not to ask.\n30 Sept. — Halvard, 1 barge. It knocked. All the way out it knocked.\n1 Oct. — New winch paid for. I am not proud of it.\n— R. Aronsen' },
  ],
  steps: [
    {
      obj: 'GET OUT OF THE STATION', type: 'reach', at: [44.5, 12.5], r: 2.8, label: 'DAYLIGHT', checkpoint: true,
      npc: 'hollis', npcAt: [28.2, 11.4],
      radio: [
        ['HOLLIS', 'Rook. Rook! Can you hear me? Good. Then get up.'],
        ['HOLLIS', 'I did say I couldn\'t stop one.'],
        ['HOLLIS', 'The captain told us not to call her. Fine. We don\'t call her. We just go and find her.'],
      ],
      horde: { mix: { walker: 1 }, total: 4, rate: [4, 7], cap: 3, minD: 13 },
      done: [['HOLLIS', 'Rain. I never thought I\'d be this glad to see rain.']],
    },
    {
      obj: 'SEARCH THE CHECKPOINT', type: 'interact', hold: 1.1, npcFollow: true, checkpoint: true, saves: true,
      npc: 'hollis',
      points: [
        { kind: 'recorder', at: [59.62, 0.02, 22.35], face: [0.2, 1], verb: 'PLAY', label: 'FIELD RECORDER', msg: 'LAST RECORDING',
          radio: [
            ['HOLLIS', 'His name tag says Reyes. Oh. You knew him.'],
            ['REYES', 'Sergeant Eli Reyes, Checkpoint Four. It\'s ten past ten.'],
            ['REYES', 'Colonel Harker came for the doctor. The captain said no, so he shot her. Then he took the doctor, and the fuel, and most of our ammunition.'],
            ['REYES', 'I got the captain as far as the harbor office. And then they started walking up out of the water. I don\'t know how many. They just keep coming up.'],
            ['REYES', 'Rook, if it\'s you who finds this: the machine gun still works. Look after her for me.'],
          ] },
        { kind: 'lmg', at: [60.3, 1.0, 21.05], face: [0, -1], r: 2.1, weapon: 'l60', verb: 'TAKE', label: 'REYES\'S MACHINE GUN', msg: 'L-60 — ACQUIRED',
          radio: [['HOLLIS', 'Can you even carry that? All right. Good. Because I can hear them.']] },
      ],
      radio: [['HOLLIS', 'That\'s an army truck. It\'s still burning. Where are all the soldiers?']],
      horde: { mix: { walker: 3, runner: 0.6 }, total: 9, rate: [4, 7], cap: 4, minD: 14 },
    },
    {
      obj: 'HOLD THE CHECKPOINT', type: 'clear', checkpoint: true,
      npc: 'hollis',
      lines: [[3, 'HOLLIS', 'They\'re coming down the road! All of them!']],
      horde: { mix: { walker: 5, runner: 2, crawler: 0.6, riot: 0.6 }, total: 26, rate: [0.5, 1.3], cap: 13, minD: 12 },
      done: [['HOLLIS', 'He stayed here so that she could get away. Let\'s make sure she did.']],
      pause: 1.2,
    },
    {
      obj: 'FIND A WAY THROUGH THE YARD', type: 'reach', at: [86.0, 42.5], r: 2.4, label: 'ARMY RAMP', checkpoint: true,
      npc: 'hollis', npcHp: 0.6,
      radio: [
        ['HOLLIS', 'The harbor office is on the far side of the yard. I can see one window with a light in it.'],
        ['HOLLIS', 'They\'ve shut the lane with containers. But the army built a ramp, look. They went over the top.'],
      ],
      horde: { mix: { walker: 4, runner: 1.4, crawler: 0.8 }, total: 15, rate: [2.4, 4.6], cap: 7, minD: 13 },
    },
    {
      obj: 'CROSS OVER THE CONTAINERS', type: 'reach', at: [63.0, 51.5], r: 1.9, label: 'STAIR DOWN',
      npc: 'hollis',
      lines: [[6, 'HOLLIS', 'Don\'t look down. I\'m saying that to me, not to you.']],
      horde: { mix: { walker: 4, runner: 1.4 }, total: 12, rate: [2, 4], cap: 7, minD: 12 },
    },
    {
      obj: 'GET HOLLIS TO THE HARBOR OFFICE', type: 'escort', npc: 'hollis', npcHp: 0.4, to: [113.0, 76.0], r: 2.6, label: 'HARBOR OFFICE', checkpoint: true,
      horde: { mix: { walker: 4, runner: 1.6, crawler: 0.6, drowned: 1 }, total: 22, rate: [1.7, 3.4], cap: 9, minD: 13 },
      lines: [[12, 'HOLLIS', 'Somebody wrote on that container. They walk out of the water. I really hoped he made that part up.']],
      done: [
        ['HOLLIS', 'Captain Okoye? My name is Tess, I\'m a nurse! Please open the door!'],
        ['OKOYE', 'It\'s open. It\'s been open for an hour. I can\'t get up to lock it.'],
      ],
    },
    {
      obj: 'GO INSIDE', type: 'reach', at: [117.6, 76.2], r: 1.9, label: 'HARBOR OFFICE', ...INSIDE, pause: 0.3,
    },
    {
      obj: 'TALK TO CAPTAIN OKOYE', type: 'talk', checkpoint: true, ...INSIDE,
      radio: [
        ['OKOYE', 'Rook. You look terrible. Sit down. No, don\'t. There isn\'t time.'],
        ['HOLLIS', 'Gunshot, left side. It went straight through. Keep your hand exactly where it was, Captain.'],
        ['OKOYE', 'Harker came at ten, with two trucks. He wanted Vale. I said no, and he shot me like he was signing for a parcel.'],
        ['OKOYE', 'Her brother knows her voice. Harker thinks that if she talks, Daniel will listen. And if Daniel listens, all of them will do what Harker wants.'],
        ['OKOYE', 'He\'s taken her down there. Under the harbor. I don\'t know the way in, but I know who does.'],
      ],
    },
    {
      obj: 'GET THE CRANE WORKING', type: 'interact', hold: 1.8, checkpoint: true, saves: true, ...INSIDE,
      points: [
        { kind: 'console', at: [14.72, 1.35, 50.0], face: [0, 1], zone: 'switchroom', verb: 'CLOSE', label: 'MAIN BREAKER', msg: 'HARBOR POWER — ON', power: { harbor: 'normal' },
          radio: [['PA', 'Pier Nine. Main lighting is on. Please keep clear of moving cranes.'], ['OKOYE', 'There it is. I can see the whole yard now. I can see what\'s in it, too.']], burst: { mix: { walker: 3, runner: 2 }, n: 6 } },
        { kind: 'keycard', at: [143.0, 0.965, 32.62], zone: 'workshop', verb: 'TAKE', label: 'CRANE KEY', msg: 'CRANE KEY — ACQUIRED',
          radio: [['OKOYE', 'You have the key? Then somebody down there disobeyed Harker. I hope he got a long way from here.']], burst: { mix: { walker: 3, runner: 1, riot: 1 }, n: 6 } },
      ],
      radio: [
        ['OKOYE', 'There\'s a tug out past the breakwater with her lights off. The Kittiwake. Her skipper will come for a red flare from the end of the pier, and for nothing else.'],
        ['HOLLIS', 'And the pier is shut. They\'ve put a container across it.'],
        ['OKOYE', 'The crane will lift it. But it needs power, from the substation in the west, and a key. The workshop is right across the court. Any order you like.'],
      ],
      lines: [
        [46, 'HARKER', 'Attention, Pier Nine. This is Colonel Harker. At noon the harbor is closed. Anything that floats after that will be sunk.'],
        [57, 'OKOYE', 'He means it. He has two guns on the north shore.'],
        [84, 'HOLLIS', 'She\'s asleep. No, she isn\'t. She says she can see you from the window.'],
      ],
      horde: { mix: { walker: 4, runner: 1.5, drowned: 1.6, lineman: 0.5, crawler: 0.6 }, total: 36, rate: [2.8, 5.2], cap: 8, minD: 13 },
      done: [['OKOYE', 'Power and a key. The crane\'s controls are on top of row D. Take the stairs at the east end.']],
    },
    {
      obj: 'GET TO THE CRANE CONTROL', type: 'reach', at: [97.0, 74.5], r: 2.6, label: 'ROW D, EAST STAIRS', checkpoint: true, ...INSIDE,
      horde: { mix: { walker: 4, runner: 1, drowned: 1 }, total: 14, rate: [1.0, 2.2], cap: 9, minD: 12 },
      pause: 0.2,
    },
    {
      obj: 'SURVIVE', type: 'clear', checkpoint: true, ...INSIDE,
      still: { time: 5.6, yaw: 0, n: 10, minD: 9, obj: 'THEY HAVE STOPPED', at: [[92, 84], [88, 89], [99, 86], [104, 84], [108, 91], [84, 82], [78, 87], [102, 93], [95, 94], [112, 66], [100, 62], [106, 58], [90, 62], [112, 88], [98, 98], [74, 82]] },
      lines: [[1.4, 'HOLLIS', 'Rook... they\'ve stopped.'], [6.0, 'OKOYE', 'They\'re running. Rook, all of them are running!']],
      horde: { mix: { walker: 4, runner: 3, drowned: 1.4, brute: 0.35 }, total: 22, rate: [0.5, 1.2], cap: 14, minD: 11, mods: { speedMul: 1.06 } },
      done: [
        ['OKOYE', 'I\'ve watched them all morning. They have never done that.'],
        ['HOLLIS', 'They were all looking at the same place. Out there. Under the water.'],
      ],
      pause: 1.5,
    },
    {
      obj: 'START THE CRANE', type: 'interact', hold: 1.6, verb: 'TURN', checkpoint: true, ...INSIDE,
      points: [{ kind: 'console', at: [78.0, 6.2, 70.62], r: 2.1, face: [0, -1], label: 'CRANE KEY', msg: 'CRANE — RUNNING', event: 'crane' }],
      horde: { mix: { walker: 3, runner: 1 }, total: 8, rate: [2, 4], cap: 6, minD: 12 },
    },
    {
      obj: 'STAY AT THE CONTROLS', type: 'hold', at: [78.2, 69.3], y: 5.2, r: 4.2, time: 38, contest: false, drain: 0.25, label: 'CRANE CONTROL', sub: 'THE CRANE STOPS WITHOUT YOU', checkpoint: true, ...INSIDE,
      lines: [[3, 'OKOYE', 'It\'s moving. Stay at the desk, it stops when you let go.'], [14, 'HOLLIS', 'They\'re climbing. Rook, they\'re climbing up the containers!']],
      horde: { mix: { walker: 5, runner: 2.4, crawler: 0.5 }, total: Infinity, rate: [1.3, 2.4], cap: 9, minD: 11 },
      done: [['OKOYE', 'That\'s it, the pier is open. There\'s a distress box at the very end, by the beacon. Go!']],
    },
    {
      obj: 'SIGNAL THE KITTIWAKE', type: 'interact', hold: 0.8, verb: 'FIRE', wait: 4.6, checkpoint: true, ...INSIDE,
      points: [{ kind: 'flare', at: [99.2, 1.0, 133.4], face: [0, -1], label: 'FLARE PISTOL', msg: 'RED FLARE', event: 'flare' }],
      horde: { mix: { walker: 3, runner: 1.5, drowned: 3 }, total: 18, rate: [1.6, 3.2], cap: 9, minD: 12, sea: { max: 30 } },
      done: [
        ['RUNA', 'Red flare on Pier Nine. I see you. Who is that? It isn\'t Mara. I\'ve listened to her all morning, and Mara can\'t stand up.'],
        ['HOLLIS', 'It\'s Rook. And a nurse. We came under the river, on your brother\'s train. The note was signed Aronsen.'],
        ['RUNA', 'Jonas. Is he with you?'],
        ['HOLLIS', 'No. He left us the key. He kept the doors open for people as long as he could.'],
        ['RUNA', 'That sounds like him.'],
        ['RUNA', 'At noon they start shooting. That gives us ten minutes. And the storm chain is up across the harbor. Get it down, or I can\'t come in.'],
      ],
      pause: 1.5,
    },
    {
      obj: 'LOWER THE STORM CHAIN', type: 'interact', hold: 3, verb: 'RELEASE', checkpoint: true, clock: 600, clockMin: 600, ...INSIDE,
      points: [{ kind: 'console', at: [21.42, 1.05, 129.0], r: 2, face: [-1, 0], label: 'CHAIN WINCH', msg: 'STORM CHAIN — DOWN', event: 'chain' }],
      lines: [
        [34, 'OKOYE', 'The winch is at the end of the west mole. Keep to the middle. The edges are where they come up.'],
        [62, 'HARKER', 'Captain Okoye. I know you can hear me. Send me your soldier, and I\'ll send you a doctor.'],
        [70, 'OKOYE', 'I had a doctor.'],
      ],
      horde: { mix: { walker: 3, runner: 2, drowned: 3, riot: 0.5 }, total: 30, rate: [1.8, 3.4], cap: 10, minD: 12, sea: { max: 30 } },
      done: [['RUNA', 'The chain is going down! I\'m coming around the wreck. Bring your people to the pier.']],
    },
    {
      obj: 'GO BACK FOR OKOYE AND HOLLIS', type: 'reach', at: [113.0, 76.0], r: 2.2, label: 'HARBOR OFFICE', checkpoint: true, clockMin: 300, ...INSIDE,
      horde: { mix: { walker: 4, runner: 2, drowned: 1.5 }, total: 20, rate: [1.9, 3.6], cap: 9, minD: 12 },
      done: [['HOLLIS', 'She can walk. She says she can also shoot. She can\'t do both for long.']],
    },
    {
      obj: 'BRING THEM TO THE PIER', type: 'escort', npc: 'okoye', npcTo: [116.4, 76.0], with: { hollis: [117.6, 76.9, 0] }, follow: true, to: [100.5, 107.0], r: 3.4, label: 'PIER 9', checkpoint: true, clockMin: 210,
      radio: [['HOLLIS', 'Lean on me. No, really lean.'], ['OKOYE', 'I walked onto this pier with forty people. I\'m not being carried off it.']],
      horde: { mix: { walker: 4, runner: 2, drowned: 1.6 }, total: 26, rate: [1.5, 3.0], cap: 9, minD: 13 },
    },
    {
      obj: 'HOLD THE PIER', type: 'hold', at: [100.8, 109.5], r: 9.5, time: 108, contest: false, drain: 0.3, label: 'PIER 9', sub: 'THE KITTIWAKE IS ON HER WAY', checkpoint: true, clock: null,
      npc: 'okoye', npcStay: true, npcHp: 0.6, with: { hollis: null },
      acts: [[60, 'tug']],
      lines: [
        [3, 'OKOYE', 'This is it. Nobody gets on this pier.'],
        [26, 'RUNA', 'I\'m past the wreck. Two minutes. What is all that in the water?'],
        [40, 'HOLLIS', 'They\'re coming up the sides! Both sides!'],
        [66, 'RUNA', 'I can see your lights. Keep them off my deck!'],
        [94, 'OKOYE', 'There she is! Hold on! Just hold on!'],
      ],
      horde: { mix: { walker: 4, runner: 2.4, drowned: 3.4, riot: 0.6, brute: 0.4 }, total: Infinity, rate: [0.7, 1.5], cap: 16, minD: 11, mods: { hpMul: 1.05, speedMul: 1.05 }, sea: { max: 26 } },
      done: [['RUNA', 'I\'m not tying up! Jump!']],
      pause: 0.4,
    },
    {
      obj: 'GET ABOARD', type: 'reach', at: [97.0, 114.5], r: 1.9, label: 'KITTIWAKE',
      npc: 'okoye', npcStay: true, npcSafe: true, with: { hollis: null },
      horde: { mix: { walker: 2, runner: 3, drowned: 2 }, total: 14, rate: [0.7, 1.4], cap: 14, minD: 10 },
      pause: 0.2,
    },
    {
      obj: 'GET OUT OF THE HARBOR', type: 'ride', boat: true, time: 92, npc: 'okoye', npcSafe: true, with: { hollis: null },
      seat: [-1.0, 1.24, -8.6], yaw: -0.9,
      crew: { okoye: [2.95, 1.24 - 0.44, -7.6, -Math.PI / 2, 1], hollis: [2.5, 1.24, -6.3, -2.4] },
      walk: [[62.5, -1.0, -8.6], [64.6, -2.95, -5.4], [71.2, -2.95, 5.2], [73.2, -1.75, 7.3]],   // forward along the side deck to the bow, where the door comes out of the rain
      way: [[82, 130], [64, 139], [42, 151], [18, 166], [-4, 183], [-20, 198], [-27, 209]],
      look: [[0, 100, 6, 112], [11, 101, 12, 88], [26, 60, 4, 128], [36, 66, 6, 192], [55.5, 2.8, 1.9, -7.4, 1], [62.5, -30, 3, 218]],
      shells: [
        [7.2, 78, -1.4, 122, { sea: 1 }], [8.9, 101, 0.5, 120], [11.0, 101, 13, 92], [13.1, 66, -1.4, 127, { sea: 1 }], [15.4, 84, 3, 70], [18.0, 20, 1, 128], [20.6, 50, -1.4, 136, { sea: 1 }], [23.2, 104, 1, 131], [25.9, 40, -1.4, 142, { sea: 1 }], [29.5, 58, -1.4, 150, { sea: 1 }],
      ],
      lines: [
        [2.6, 'RUNA', 'Everybody down! Hold on to something that isn\'t each other!'],
        [9.5, 'HOLLIS', 'He said noon! It isn\'t noon!'],
        [13.5, 'RUNA', 'Then his watch is fast.'],
        [19, 'OKOYE', 'He\'s shelling the harbor mouth. Runa, there\'s no way out to sea.'],
        [26, 'RUNA', 'There\'s another way. I hoped nobody would ever ask me about it.'],
        [32, 'RUNA', 'All summer I towed barges for Halvard. Sealed ones, at night, always to the same place. I never asked what was in them.'],
        [42, 'HOLLIS', 'And what was in them?'],
        [45, 'RUNA', 'They hummed.'],
        [49, 'RUNA', 'There\'s a door under the breakwater. That\'s where your doctor went. That\'s where all of it went.'],
        [58, 'OKOYE', 'I\'m no use to you on stairs, Rook. Tess stays with me. It has to be you.'],
        [67, 'VALE', 'Rook? If you can hear this, don\'t come down. Please, don\'t come down here.'],
        [75, 'VALE', 'He knows you\'re here. He\'s been asking for you.'],
      ],
    },
  ],
};
