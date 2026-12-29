// Chapter 3: Under the City. The wreck of Dustoff Two → down the crater into the service tunnels →
// Hollis in the ticket office → the train's three needs, in any order (driver's key, traction power,
// river gate) → hold the platform → blackout → fight through the moving train under the river.
// Storeys: f 0 tracks (y -9.3; the platform and the train's floor are 1.05 higher), 1 service tunnels
// and ticket hall (-4.65), 2 street (0). The ride happens in the train's second copy, 12 m south.
const F0 = -9.3, F1 = -4.65, P0 = F0 + 1.05;
const all = (mode, ...keys) => Object.fromEntries(keys.map((k) => [k, mode]));
const PLATFORM = ['platA', 'platB', 'platC', 'platD', 'platE', 'platF', 'platG', 'platH', 'platI', 'platJ', 'platK', 'platL', 'platM', 'platN', 'stairW', 'stairE',
  'trk1a', 'trk1b', 'trk1c', 'trk1d', 'trk2a', 'trk2e', 'gapA', 'gapB', 'gapC', 'gapD', 'carA', 'carB', 'carC', 'carD'];
const RZ = 50.5;                                   // the ride: middle of the aisle
const OFFICE = [17.0, 41.0, 1], AT_TRAIN = [82.2, 39.2, 0], CAB = [84.75, 49.95, 0];

export const ch3 = {
  id: 'ch3',
  num: 3,
  title: 'UNDER THE CITY',
  map: 'metro',
  location: 'Harbour Street, Line 4 · 07:55',
  briefing: 'Dustoff Two never cleared the blast. The bridges are gone and the streets belong to the dead. The only way across the river is the old subway line, if you can get a train moving.',
  start: [32.4, 0, 12.4],
  startYaw: Math.PI / 2,
  avoid: [[15.5, 42.5, 1, 1]],                     // Hollis sits there
  power: all('dark', ...PLATFORM),
  npcs: {
    hollis: {
      name: 'TESS HOLLIS', variant: 'nurse', hp: 320, rifle: false, model: 'nurse', yaw: 1.2,
      look: { skin: [0.5, 0.35, 0.28], shirt: [0.05, 0.2, 0.21], pants: [0.05, 0.2, 0.21], shoe: [0.55, 0.55, 0.53], cloth: 6, sleeve: 0.45, age: 0.2 },
      barks: {
        hurt: [['HOLLIS', 'Ah! Get it off me!'], ['HOLLIS', 'It\'s got my arm!'], ['HOLLIS', 'They\'re in the cab! Rook!']],
        low: [['HOLLIS', 'I can\'t... I can\'t take much more of this.'], ['HOLLIS', 'I can\'t hold the handle and hold the door!']],
      },
      deathLine: [['OKOYE', 'The train has stopped. Rook? Tess? Somebody answer me.']],
    },
  },
  pickups: [
    { id: 'c3_wreck', kind: 'cache', at: [30.4, 0, 14.6], f: 2, face: [0, -1], label: 'SUPPLY CACHE' },
    { id: 'c3_store', kind: 'cache', at: [8.4, F1, 34.0], f: 1, face: [-1, 0], label: 'SUPPLY CACHE' },
    { id: 'c3_switch', kind: 'cache', at: [46.3, F1, 14.6], f: 1, face: [-1, 0], label: 'SUPPLY CACHE' },
    { id: 'c3_crew', kind: 'cache', at: [28.4, F0, 34.9], f: 0, face: [-1, 0], label: 'SUPPLY CACHE' },
    { id: 'c3_batt', kind: 'cache', at: [98.0, F1, 43.2], f: 1, face: [0, -1], label: 'SUPPLY CACHE' },
    { id: 'c3_sub', kind: 'cache', at: [110.3, F1, 24.6], f: 1, face: [-1, 0], label: 'SUPPLY CACHE' },
    { id: 'c3_plat2', kind: 'cache', at: [71.6, P0, 29.5], f: 0, face: [0, 1], label: 'SUPPLY CACHE' },
    { id: 'c3_plat', kind: 'cache', at: [81.4, P0, 34.6], f: 0, face: [0, -1], label: 'SUPPLY CACHE' },
    { id: 'c3_tail', kind: 'cache', at: [38.5, P0, 51.45], f: 0, face: [0, -1], label: 'SUPPLY CACHE' },
    { id: 'c3_ride', kind: 'cache', at: [83.4, P0, 51.2], f: 0, face: [-1, 0], label: 'SUPPLY CACHE' },
    { id: 'i3_works', kind: 'intel', at: [7.4, F1 + 0.92, 37.1], f: 1, label: 'WORKS LOG', title: 'NIGHT WORKS — FOREMAN\'S LOG',
      text: '23:30 — Gang of nine down at the crossover, rail grinding, possession until 05:00.\n01:15 — Pawel says there are people walking in tunnel 1. No lamps. Told him to stop drinking.\n01:40 — Control tells us to stay below. Something at the hospital, police on every corner. We are safer down here than anybody.\n02:20 — Pawel is back. He has been bitten by one of the people with no lamps.\nI am writing this at the bench with the door shut. They still have their helmets on. They still have their lamps on. I can see them come and go under the door.' },
    { id: 'i3_crew', kind: 'intel', at: [26.0, F0 + 0.77, 32.55], f: 0, label: 'DRIVER\'S NOTE', title: 'LEFT ON THE CREW ROOM TABLE',
      text: 'Last service cancelled 00:52. They want the train kept on platform 2 "in case of an evacuation".\nNobody evacuated. I sat in the cab for two hours with the doors open and the lights on, and I watched people wait. They were very polite about it.\nThen the ones on the stairs stopped being polite.\nKey is on the table. If you can drive, drive. Do not wait for a signal.\n— J. Aronsen, Line 4' },
    { id: 'i3_hall', kind: 'intel', at: [17.9, F1 + 1.0, 38.45], f: 1, label: 'NOTICE', title: 'NOTICE TO PASSENGERS — DRAFT',
      text: 'Harbour Street station is closed for your safety.\nPlease do not go back up to the street.\nPlease do not open the shutter.\nIf somebody in your party has a fever, please tell a member of staff.\n(In pen, underneath:) We told a member of staff. She cried and gave us a blanket.' },
    { id: 'i3_gate', kind: 'intel', at: [99.2, F0 + 0.8, 32.75], f: 0, label: 'CONTROL ROOM LOG', title: 'RIVER GATE — CONTROL LOG',
      text: '03:05 — Halvard Biotech asks for the river gate to be shut. They say it is about water. The river is lower than it has been all year.\n03:12 — Asked them again. A man called Harker came on the line. He said nobody crosses to the harbor side, by any road, and that the gate is a road.\n03:15 — Gate shut.\n03:40 — Knocking on the other side of it. Eleven metres of water over that tunnel and somebody is knocking.' },
  ],
  steps: [
    {
      obj: 'FIND A WAY OFF THE STREET', type: 'reach', zone: 'servW', label: 'DOWN THE CRATER', checkpoint: true,
      radio: [
        ['OKOYE', 'Dustoff Two, come in. Dustoff Two. Rook, if you can hear this, give me anything. A click. Anything.'],
        ['HOLLIS', 'He can hear you. The pilot can\'t. The pilot didn\'t make it.'],
        ['HOLLIS', 'Rook, it\'s Tess. You wouldn\'t wake up, and I couldn\'t lift you. There\'s a subway station under the hole in the road. I\'m inside.'],
        ['OKOYE', 'The bridges are gone and that street is filling up. Follow her down, Rook. Now.'],
      ],
      horde: { mix: { walker: 4, runner: 1 }, total: 8, rate: [3, 6], cap: 4, minD: 13 },
    },
    {
      obj: 'FIND HOLLIS IN THE TICKET OFFICE', type: 'reach', at: [18.4, 40.7], f: 1, r: 1.9, label: 'TICKET OFFICE', checkpoint: true,
      npc: 'hollis', npcTo: OFFICE, npcStay: true, npcSafe: true,
      radio: [
        ['HOLLIS', 'I\'m in the ticket office. It has a light and a door that shuts. That\'s all I want from today.'],
        ['VALE', 'Be careful in those tunnels. A night crew was working down there, and they wear helmets. Your first shot to the head will only take the helmet off.'],
      ],
      horde: { mix: { lineman: 3, walker: 3 }, total: 10, rate: [3, 5.5], cap: 5, minD: 12 },
      done: [
        ['HOLLIS', 'You\'re walking. Good. Don\'t tell me what hurts, I can see what hurts.'],
        ['HOLLIS', 'There\'s a train at the platform. My father drove this line for twenty-two years. I know how to start one.'],
        ['OKOYE', 'Line 4 goes under the river and comes up at Pier 9. It\'s the only way across I have left to give you.'],
        ['HOLLIS', 'It needs three things. A driver\'s key, power on the live rail, and the river gate open. Or it\'s a very short trip.'],
      ],
    },
    {
      obj: 'GET THE TRAIN READY', type: 'interact', hold: 1.8, checkpoint: true, saves: true,
      npc: 'hollis', npcTo: OFFICE, npcStay: true, npcSafe: true,
      points: [
        { kind: 'keycard', at: [25.0, F0 + 0.77, 32.35], f: 0, zone: 'crew', verb: 'TAKE', label: 'DRIVER\'S KEY', msg: 'DRIVER\'S KEY — ACQUIRED',
          radio: [['HOLLIS', 'That\'s the one. Dad kept his on a bootlace, so nobody could borrow it.']], burst: { mix: { lineman: 3, walker: 2 }, n: 5 } },
        { kind: 'console', at: [101.4, F1 + 1.35, 26.64], f: 1, face: [0, -1], zone: 'sub', verb: 'CLOSE', label: 'TRACTION BREAKER', msg: 'TRACTION POWER — ON',
          power: all('normal', ...PLATFORM),
          radio: [['PA', 'Traction current is on. For your safety, stay behind the yellow line.'], ['HOLLIS', 'The platform just lit up. Oh, look at her. Every light in the train is on.']], burst: { mix: { walker: 3, runner: 2 }, n: 5 } },
        { kind: 'console', at: [101.4, F0 + 0.63, 32.76], f: 0, face: [0, 1], zone: 'ctrlB', event: 'gate', verb: 'OPEN', label: 'RIVER GATE', msg: 'RIVER GATE — OPENING',
          radio: [['PA', 'Warning. River gate opening. Keep clear of the tunnel.'], ['HOLLIS', 'I heard that from up here. So did everything else, Rook.']], burst: { mix: { lineman: 2, walker: 3 }, n: 5 } },
      ],
      radio: [['HOLLIS', 'Do them in any order you like. I\'ll stay on the radio.']],
      lines: [
        [32, 'OKOYE', 'Doctor, Marsh wrote that the first one was a volunteer. That his sister let him do it. Whose sister?'],
        [42, 'VALE', 'Not now, Captain.'],
        [45, 'OKOYE', 'Then when?'],
      ],
      horde: { mix: { lineman: 3, walker: 4, crawler: 1, runner: 0.6 }, total: 34, rate: [3.5, 6.5], cap: 7, minD: 13 },
      done: [['HOLLIS', 'That\'s all three. I\'m going down to the train. Please be there when I am.']],
    },
    {
      obj: 'MEET HOLLIS AT THE TRAIN', type: 'interact', hold: 1.6, verb: 'TURN', checkpoint: true,
      npc: 'hollis', npcTo: AT_TRAIN, npcStay: true, npcSafe: true,
      points: [{ kind: 'console', at: [85.4, P0 + 1.0, 38.3], f: 0, r: 2.3, face: [-1, 0], label: 'DRIVER\'S KEY', msg: 'COMPRESSOR — RUNNING' }],
      horde: { mix: { lineman: 2, walker: 3, runner: 1 }, total: 9, rate: [3, 5], cap: 6, minD: 13 },
      done: [
        ['HOLLIS', 'Hear that? That\'s air. The brakes won\'t let go until the tank is full. A minute and a half.'],
        ['PA', 'The train at platform two is not in service. Please do not board.'],
        ['HOLLIS', 'Keep them off the train, Rook. I\'ll watch the needle.'],
      ],
    },
    {
      obj: 'HOLD THE PLATFORM', type: 'hold', at: [77.0, 33.0], f: 0, y: P0, r: 6.5, time: 90, contest: false, drain: 0.4, label: 'PLATFORM', sub: 'STAY ON THE PLATFORM', checkpoint: true,
      npc: 'hollis', npcTo: AT_TRAIN, npcStay: true, npcSafe: true,
      lines: [
        [18, 'HOLLIS', 'They\'re on the stairs! Both stairs!'],
        [46, 'OKOYE', 'Everything under that district is walking towards you. Let them come. You only need a minute.'],
        [70, 'HOLLIS', 'Nearly full! Twenty seconds!'],
      ],
      horde: { mix: { walker: 4, lineman: 2, runner: 1.6, brute: 0.3 }, total: Infinity, rate: [0.95, 1.9], cap: 13, minD: 11, mods: { hpMul: 1.05, speedMul: 1.04 } },
      done: [['HOLLIS', 'That\'s it! Brakes are off! Get in, get in!']],
      pause: 0.6,
    },
    {
      obj: 'GET ON THE TRAIN', type: 'reach', at: [77.5, 38.5], f: 0, r: 1.7, label: 'TRAIN',
      npc: 'hollis', npcTo: AT_TRAIN, npcStay: true, npcSafe: true,
      horde: { mix: { walker: 2, runner: 3 }, total: 12, rate: [0.8, 1.5], cap: 12, minD: 10 },
      done: [['HOLLIS', 'Doors closing. Hold on to something.']],
    },
    {
      obj: 'HOLD ON', type: 'cut', time: 9.5, fade: 0.12, to: [79.5, RZ, 0], yaw: Math.PI / 2, clear: true, sound: 'clunk', speed: 14,
      npc: 'hollis', npcTo: AT_TRAIN, npcStay: true, npcSafe: true,
      powerCut: { ...all('dark', ...PLATFORM), rideCar: 'dark' },
      lines: [
        [1.0, 'PA', 'Power failure. Harbour Street. Please remain on the platform.'],
        [4.6, 'HOLLIS', 'It\'s all right. It\'s all right! That was the station going out, not us. We\'re rolling.'],
      ],
    },
    {
      obj: 'CLEAR THE TRAIN', type: 'kill', checkpoint: true, speed: 17,
      npc: 'hollis', npcTo: CAB, npcStay: true, npcDrive: Math.PI / 2, npcSafe: true,
      power: { rideCar: 'flicker' },
      spawn: [['walker', 66.4, RZ + 0.3, 0], ['lineman', 63.0, RZ - 0.4, 0], ['walker', 59.6, RZ + 0.5, 0], ['runner', 55.8, RZ, 0], ['walker', 49.0, RZ - 0.4, 0], ['lineman', 45.6, RZ + 0.4, 0], ['walker', 42.2, RZ, 0], ['lineman', 39.0, RZ - 0.3, 0]],
      radio: [['HOLLIS', 'Rook? We\'re not the only ones who got on.']],
      powerDone: { rideCar: 'normal' },
      done: [['HOLLIS', 'Is that all of them? Tell me that\'s all of them.']],
      pause: 1.5,
    },
    {
      obj: 'CATCH YOUR BREATH', type: 'talk', checkpoint: true,
      npc: 'hollis', npcTo: CAB, npcStay: true, npcDrive: Math.PI / 2, npcSafe: true,
      radio: [
        ['OKOYE', 'There\'s an antenna cable down the whole tunnel, so I still have you. Doctor Vale is with me. She has something to say.'],
        ['VALE', 'Marsh left a letter in that hospital. He wrote that the first one was a volunteer, and that his sister let them try.'],
        ['VALE', 'His name is Daniel. He\'s my brother.'],
        ['VALE', 'He had six months to live. I told him the strain could rebuild whatever the illness took. And it did. It just never stopped.'],
        ['OKOYE', 'Subject Zero. You knew who he was this whole time.'],
        ['VALE', 'I signed the form, Captain. He\'s still down there, under the harbor. When he moves, all of them move.'],
        ['HOLLIS', 'I\'m sorry. I am so sorry. But we\'re slowing down, and it isn\'t me.'],
      ],
    },
    {
      obj: 'RELEASE THE BRAKE IN THE LAST CAR', type: 'interact', hold: 2.6, verb: 'RELEASE', checkpoint: true, speed: 4,
      npc: 'hollis', npcTo: CAB, npcStay: true, npcDrive: Math.PI / 2, npcSafe: true,
      points: [{ kind: 'panel', at: [35.3, P0 + 1.35, 49.45], f: 0, face: [1, 0], label: 'BRAKE VALVE', msg: 'BRAKE — RELEASED', burst: { mix: { walker: 3, lineman: 2, runner: 2 }, n: 6, at: [[25.5, RZ, 0], [24, RZ - 0.6, 0], [22.5, RZ + 0.6, 0], [21, RZ, 0]] } }],
      radio: [['HOLLIS', 'A brake is stuck, right at the back. There\'s a valve on the wall in the last car. Dad used to kick it.']],
      power: { rideCar: 'flicker' },
      done: [['HOLLIS', 'That\'s got it, she\'s pulling! Rook, what is that behind us?']],
      pause: 0.8,
    },
    {
      obj: 'KEEP THEM AWAY FROM THE CAB', type: 'hold', at: [77.0, RZ], f: 0, y: P0, r: 7, time: 75, contest: false, label: 'DRIVER\'S CAB', sub: 'STAY WITH HOLLIS', checkpoint: true, speed: 17,
      npc: 'hollis', npcTo: CAB, npcStay: true, npcDrive: Math.PI / 2,
      radio: [['HOLLIS', 'They climbed on while we were slow! I can\'t leave the handle. If I let go of it, we stop.']],
      lines: [
        [30, 'HOLLIS', 'It\'s called a dead man\'s handle. That\'s really what it\'s called. Don\'t you dare laugh.'],
        [56, 'HOLLIS', 'I can see daylight! Rook, I can see it!'],
      ],
      power: { rideCar: 'normal' }, guard: { at: [83.7, RZ], r: 1.7 },
      horde: { mix: { walker: 4, runner: 2.6, lineman: 2, crawler: 0.8 }, total: Infinity, rate: [1.0, 2.1], cap: 12, minD: 12, mods: { hpMul: 1.05, speedMul: 1.05 } },
      done: [['HOLLIS', 'Get down! I know how to start one. I never said I knew how to stop one!']],
      pause: 1.5,
    },
    {
      obj: 'BRACE', type: 'cut', time: 17, fade: 3.2, color: '#c9d0d2', shake: 1.1, sound: 'brakes', clear: true, speed: 0,   // out of the tunnel into the morning
      npc: 'hollis', npcTo: CAB, npcStay: true, npcDrive: Math.PI / 2, npcSafe: true,
      lines: [
        [4.5, 'OKOYE', 'Rook, listen to me. Harker knows somebody has been helping you. When you come up at Pier 9, do not call me.'],
        [11.5, 'HOLLIS', 'Rook? I can smell the sea. We\'re across.'],
      ],
    },
  ],
};
