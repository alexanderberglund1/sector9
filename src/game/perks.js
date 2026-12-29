// Classes ("specialisations"): each levels up 0..15 from XP earned with its own
// weapons, grants scaling passive bonuses, a starting loadout, shop discounts on
// its gear and a choice between two talents at levels 5, 10 and 15.
// Progress is stored per browser in localStorage.

export const MAX_LEVEL = 15;
export const TIERS = [5, 10, 15];
export const xpToNext = (l) => 250 + l * l * 60;
export function levelFromXp(xp) {
  let l = 0, need = xpToNext(0);
  while (l < MAX_LEVEL && xp >= need) { xp -= need; l++; need = xpToNext(l); }
  return { level: l, into: xp, need: l >= MAX_LEVEL ? 0 : need };
}

/** weapon -> class that earns XP from it */
export const WEAPON_CLASS = { smg: 'breacher', rifle: 'vanguard', shotgun: 'enforcer', sniper: 'marksman', pistol: 'marksman', revolver: 'marksman', grenade: 'demolisher' };

const pct = (x) => `${Math.round(x * 100)}%`;

export const CLASSES = {
  breacher: {
    rating: { damage: 3, survival: 4, range: 2, crowd: 3 }, blurb: 'Moves through tight rooms fast and stays standing when a corridor fills up.',
    name: 'BREACHER', role: 'Close-quarters SMG specialist', color: '#4fa3ff', weapons: ['smg'], start: ['smg'],
    icon: 'M4 14h11l3-3h2v4h-2l-1 2H9l-1 3H5l1-3H4z',
    passive: (l) => ({ dmg: 0.02 * l, mag: 0.05 * l, swap: 0.03 * l, resist: 0.05 + 0.01 * l }),
    describe: (p) => [`SMG damage +${pct(p.dmg)}`, `SMG magazine +${pct(p.mag)}`, `Weapon swap speed +${pct(p.swap)}`, `Damage resistance ${pct(p.resist)}`],
    talents: [
      [{ id: 'plating', name: 'Heavy Plating', desc: 'Start every wave with at least 50 armor.' }, { id: 'fluid', name: 'Fluid Motion', desc: 'No movement penalty while aiming or crouching.' }],
      [{ id: 'speedload', name: 'Speed Loader', desc: 'SMG reloads 35% faster.' }, { id: 'sidearm', name: 'Sidearm Drills', desc: 'Pistol damage +60%, pistol reloads 30% faster.' }],
      [{ id: 'concuss', name: 'Concussive Rounds', desc: 'SMG hits stagger enemies twice as often.' }, { id: 'bandolier', name: 'Ammo Rig', desc: 'Carry 40% more SMG ammo.' }],
    ],
  },
  vanguard: {
    rating: { damage: 4, survival: 3, range: 4, crowd: 3 }, blurb: 'Holds the line at mid range with a rifle that stays steady under pressure.',
    name: 'VANGUARD', role: 'Assault rifle frontliner', color: '#8fd36a', weapons: ['rifle'], start: ['rifle'],
    icon: 'M2 12h14l2-2h4v3h-3l-1 2h-5l-1 3H8l1-3H2z',
    passive: (l) => ({ dmg: 0.02 * l, recoil: 0.03 * l, reload: 0.02 * l, resist: 0.01 * l }),
    describe: (p) => [`Rifle damage +${pct(p.dmg)}`, `Rifle recoil -${pct(p.recoil)}`, `Rifle reload speed +${pct(p.reload)}`, `Damage resistance ${pct(p.resist)}`],
    talents: [
      [{ id: 'steady', name: 'Steady Hands', desc: 'Rifle recoil -40%, tighter hip fire.' }, { id: 'tacreload', name: 'Tactical Reload', desc: 'Rifle reloads 30% faster.' }],
      [{ id: 'extmag', name: 'Extended Mags', desc: 'Rifle magazine +50%.' }, { id: 'hollow', name: 'Hollow Points', desc: 'Rifle damage +20%.' }],
      [{ id: 'ap', name: 'Armor Piercing', desc: 'Rifle rounds pass through 2 more bodies.' }, { id: 'pouch', name: 'Ammo Pouch', desc: 'Carry 40% more rifle ammo.' }],
    ],
  },
  enforcer: {
    rating: { damage: 4, survival: 4, range: 1, crowd: 5 }, blurb: 'Breaks rushes at the door. Every shell clears space, nothing gets through.',
    name: 'ENFORCER', role: 'Shotgun crowd breaker', color: '#ff8a3d', weapons: ['shotgun'], start: ['shotgun'],
    icon: 'M2 11h16l2-1h2v3h-4l-2 2H9l-2 4H4l2-4H2z',
    passive: (l) => ({ dmg: 0.02 * l, ammo: 0.04 * l, resist: 0.02 * l, pen: Math.floor(l / 5) }),
    describe: (p) => [`Shotgun damage +${pct(p.dmg)}`, `Shotgun ammo +${pct(p.ammo)}`, `Damage resistance ${pct(p.resist)}`, `Pellet penetration +${p.pen}`],
    talents: [
      [{ id: 'choke', name: 'Tight Choke', desc: 'Shotgun spread -35%.' }, { id: 'buck', name: 'Heavy Buck', desc: '+3 pellets per shell.' }],
      [{ id: 'quickfeed', name: 'Quick Feed', desc: 'Load shells 40% faster, pump 25% faster.' }, { id: 'stopping', name: 'Stopping Power', desc: 'Shotgun knockback and stagger doubled.' }],
      [{ id: 'fortified', name: 'Fortified', desc: 'Maximum armor +50.' }, { id: 'grenadier', name: 'Grenadier', desc: 'Carry 2 more grenades.' }],
    ],
  },
  marksman: {
    rating: { damage: 5, survival: 2, range: 5, crowd: 1 }, blurb: 'Picks targets apart from a distance. One clean shot, one less problem.',
    name: 'MARKSMAN', role: 'Precision rifle and handgun expert', color: '#e8d25a', weapons: ['sniper', 'revolver', 'pistol'], start: ['sniper'],
    icon: 'M12 3v4M12 17v4M3 12h4M17 12h4M12 8a4 4 0 110 8 4 4 0 010-8z',
    passive: (l) => ({ head: 0.03 * l, dmg: 0.02 * l, bolt: 0.02 * l, sway: 0.04 * l }),
    describe: (p) => [`Headshot damage +${pct(p.head)}`, `Marksman rifle & handgun damage +${pct(p.dmg)}`, `Bolt / reload speed +${pct(p.bolt)}`, `Aim sway -${pct(p.sway)}`],
    talents: [
      [{ id: 'quickbolt', name: 'Quick Bolt', desc: 'Bolt cycling 35% faster.' }, { id: 'breath', name: 'Controlled Breathing', desc: 'Near-perfect accuracy while aiming.' }],
      [{ id: 'deadeye', name: 'Deadeye', desc: 'Headshot damage +30%.' }, { id: 'gunslinger', name: 'Gunslinger', desc: 'Pistol and revolver fire 40% faster, pistol magazine +50%.' }],
      [{ id: 'overpen', name: 'Overpenetration', desc: 'Rounds pass through 3 more bodies.' }, { id: 'focus', name: 'Focus', desc: 'Headshot kills can trigger slow motion.' }],
    ],
  },
  surgeon: {
    rating: { damage: 2, survival: 5, range: 3, crowd: 2 }, blurb: 'Keeps the team alive long after it should be over. Earns XP from every hit and heal.',
    name: 'FIELD SURGEON', role: 'Sustain and survival', color: '#5ee0c0', weapons: [], start: ['smg'],
    icon: 'M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z',
    passive: (l) => ({ hp: 3 * l, stim: 0.06 * l, recharge: 0.04 * l, speed: 0.01 * l }),
    describe: (p) => [`Max health +${p.hp}`, `Stim healing +${pct(p.stim)}`, `Stim recharge +${pct(p.recharge)}`, `Move speed +${pct(p.speed)}`],
    xpNote: 'Earns XP by healing and from all damage dealt.',
    talents: [
      [{ id: 'combatstim', name: 'Combat Stims', desc: 'Stims also give +25% speed and 40% damage resistance for 5s.' }, { id: 'regen', name: 'Regeneration', desc: 'Regenerate 1.5 health per second.' }],
      [{ id: 'plates', name: 'Trauma Plates', desc: 'Armor absorbs 80% of damage instead of 60%.' }, { id: 'secondwind', name: 'Second Wind', desc: 'Once per wave, a lethal hit leaves you at 1 HP.' }],
      [{ id: 'pharmacy', name: 'Field Pharmacy', desc: 'Stims recharge twice as fast.' }, { id: 'vital', name: 'Vital Reserves', desc: 'Max health +40.' }],
    ],
  },
  demolisher: {
    rating: { damage: 5, survival: 2, range: 3, crowd: 5 }, blurb: 'Turns choke points into craters. Area denial for when the horde arrives at once.',
    name: 'DEMOLISHER', role: 'Explosives and area denial', color: '#ff5a4a', weapons: ['grenade'], start: [],
    icon: 'M12 6a7 7 0 107 7M15 3l3 3M17 2l1 2',
    passive: (l) => ({ ndmg: 0.05 * l, radius: 0.02 * l, nades: Math.floor(l / 3), eresist: 0.25 + 0.03 * l }),
    describe: (p) => [`Grenade damage +${pct(p.ndmg)}`, `Blast radius +${pct(p.radius)}`, `Extra grenades +${p.nades}`, `Explosive resistance ${pct(p.eresist)}`],
    xpNote: 'Starts with 2 extra grenades; resupplies 1 grenade every 30 s.',
    talents: [
      [{ id: 'shrapnel', name: 'Shrapnel', desc: 'Blast radius +40%.' }, { id: 'impact', name: 'Impact Fuse', desc: 'Grenades explode on contact.' }],
      [{ id: 'satchel', name: 'Satchel', desc: 'Carry 3 more grenades.' }, { id: 'resupply', name: 'Resupply', desc: 'Resupply every 15 s instead of 30 s.' }],
      [{ id: 'cluster', name: 'Cluster Charges', desc: 'Grenades scatter 3 bomblets.' }, { id: 'shield', name: 'Blast Shielding', desc: 'Immune to your own explosions.' }],
    ],
  },
};
export const CLASS_ORDER = ['breacher', 'vanguard', 'enforcer', 'marksman', 'surgeon', 'demolisher'];

// ------------------------------------------------------------------ persistence
const KEY = 'sector9.classes.v1';
export const progress = { selected: 'breacher', xp: {}, talents: {} };
export function loadProgress() {
  try { const raw = localStorage.getItem(KEY); if (raw) Object.assign(progress, JSON.parse(raw)); } catch { /* storage unavailable */ }
  if (!CLASSES[progress.selected]) progress.selected = 'breacher';
  for (const id of CLASS_ORDER) { progress.xp[id] ??= 0; progress.talents[id] ??= [0, 0, 0]; }
  return progress;
}
export function saveProgress() { try { localStorage.setItem(KEY, JSON.stringify(progress)); } catch { /* ignore */ } }
export const levelOf = (id) => levelFromXp(progress.xp[id] || 0).level;
export function talentOn(id, tid) {
  const C = CLASSES[id], l = levelOf(id), sel = progress.talents[id] || [0, 0, 0];
  return C.talents.some((pair, i) => l >= TIERS[i] && pair[sel[i]].id === tid);
}

/**
 * Compute every gameplay modifier for the selected class.
 * Weapon mods: dmg, mag, ammo, reload, recoil, spread, pen, pellets, rof, stagger, knock, action.
 */
export function computeMods(id = progress.selected) {
  const C = CLASSES[id], l = levelOf(id), p = C.passive(l), on = (t) => talentOn(id, t);
  const W = {};
  for (const k of ['pistol', 'smg', 'shotgun', 'rifle', 'sniper', 'revolver']) W[k] = { dmg: 1, mag: 1, ammo: 1, reload: 1, recoil: 1, spread: 1, pen: 0, pellets: 0, rof: 1, stagger: 1, knock: 1, action: 1 };
  const m = {
    id, level: l, W, head: 1, swap: 1, resist: 0, eresist: 0, maxHp: 100, maxArmor: 100, armorAbsorb: 0.6, startArmor: 25, waveArmor: 0,
    speed: 1, aimMove: 1, stimHeal: 35, stimRecharge: 1, regen: 0, combatStim: false, secondWind: false, sway: 1, focus: false,
    nadeDmg: 1, nadeRadius: 1, maxNades: 5, startNades: 2, impact: false, cluster: false, selfImmune: false, resupply: 0,
    discount: {}, extraStart: C.start,
  };
  const disc = Math.min(0.45, 0.03 * l);
  for (const w of C.weapons) m.discount[w] = disc;
  switch (id) {
    case 'breacher':
      W.smg.dmg += p.dmg; W.smg.mag += p.mag; m.swap += p.swap; m.resist = p.resist;
      if (on('plating')) m.waveArmor = 50;
      if (on('fluid')) m.aimMove = 0;
      if (on('speedload')) W.smg.reload *= 1.35;
      if (on('sidearm')) { W.pistol.dmg += 0.6; W.pistol.reload *= 1.3; }
      if (on('concuss')) W.smg.stagger = 2;
      if (on('bandolier')) W.smg.ammo += 0.4;
      break;
    case 'vanguard':
      W.rifle.dmg += p.dmg; W.rifle.recoil *= 1 - p.recoil; W.rifle.reload *= 1 + p.reload; m.resist = p.resist;
      if (on('steady')) { W.rifle.recoil *= 0.6; W.rifle.spread *= 0.75; }
      if (on('tacreload')) W.rifle.reload *= 1.3;
      if (on('extmag')) W.rifle.mag += 0.5;
      if (on('hollow')) W.rifle.dmg += 0.2;
      if (on('ap')) W.rifle.pen += 2;
      if (on('pouch')) W.rifle.ammo += 0.4;
      break;
    case 'enforcer':
      W.shotgun.dmg += p.dmg; W.shotgun.ammo += p.ammo; m.resist = p.resist; W.shotgun.pen += p.pen;
      if (on('choke')) W.shotgun.spread *= 0.65;
      if (on('buck')) W.shotgun.pellets += 3;
      if (on('quickfeed')) { W.shotgun.reload *= 1.4; W.shotgun.action *= 1.25; }
      if (on('stopping')) { W.shotgun.knock = 2; W.shotgun.stagger = 2; }
      if (on('fortified')) m.maxArmor += 50;
      if (on('grenadier')) m.maxNades += 2;
      break;
    case 'marksman':
      m.head += p.head; W.sniper.dmg += p.dmg; W.pistol.dmg += p.dmg; W.sniper.reload *= 1 + p.bolt; W.sniper.action *= 1 + p.bolt; W.pistol.reload *= 1 + p.bolt; W.revolver.dmg += p.dmg; W.revolver.reload *= 1 + p.bolt; m.sway = 1 - p.sway;
      if (on('quickbolt')) W.sniper.action *= 1.35;
      if (on('breath')) { W.sniper.spread *= 0.2; W.pistol.spread *= 0.4; W.revolver.spread *= 0.4; m.sway *= 0.3; }
      if (on('deadeye')) m.head += 0.3;
      if (on('gunslinger')) { W.pistol.rof *= 1.4; W.pistol.mag += 0.5; W.revolver.rof *= 1.4; }
      if (on('overpen')) { W.sniper.pen += 3; W.pistol.pen += 3; W.revolver.pen += 3; }
      if (on('focus')) m.focus = true;
      break;
    case 'surgeon':
      m.maxHp += p.hp; m.stimHeal *= 1 + p.stim; m.stimRecharge *= 1 + p.recharge; m.speed += p.speed; m.startArmor = 50;
      if (on('combatstim')) m.combatStim = true;
      if (on('regen')) m.regen = 1.5;
      if (on('plates')) m.armorAbsorb = 0.8;
      if (on('secondwind')) m.secondWind = true;
      if (on('pharmacy')) m.stimRecharge *= 2;
      if (on('vital')) m.maxHp += 40;
      break;
    case 'demolisher':
      m.nadeDmg += p.ndmg; m.nadeRadius += p.radius; m.maxNades += p.nades; m.eresist = p.eresist; m.startNades = 4; m.resupply = 30;
      if (on('shrapnel')) m.nadeRadius += 0.4;
      if (on('impact')) m.impact = true;
      if (on('satchel')) m.maxNades += 3;
      if (on('resupply')) m.resupply = 15;
      if (on('cluster')) m.cluster = true;
      if (on('shield')) m.selfImmune = true;
      break;
  }
  m.startNades = Math.min(m.startNades, m.maxNades);
  return m;
}
