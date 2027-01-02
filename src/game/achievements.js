// The service record: achievements, the lifetime counts behind them, and the gun finishes they give (weapons/finishes.js).
// Rewards are looks only. Everything counts live, in survival and in the campaign, and what a player had already done
// before this existed counts too: chapters, intel, class levels and lifetime kills are read from the older saves.
import { CLASS_ORDER, levelOf, MAX_LEVEL } from './perks.js';
import { WEAPONS } from '../weapons/weapons.js';
import { FIT } from '../weapons/attach.js';
import { CHAPTERS, DIFFICULTY } from '../campaign/chapters.js';
import { MAP_INFO } from '../maps/index.js';

const KEY = 'sector9.record.v1', DIFFS = Object.keys(DIFFICULTY);
/** got: { id: when }, n: counts, ch: { chapter: hardest difficulty finished, 1.. }, intel, win: { map: true }, looks: { gun: finish }, fresh: ids not looked at yet */
const blank = () => ({ got: {}, n: {}, ch: {}, intel: {}, win: {}, looks: {}, fresh: [], seeded: false });
export const record = blank();

const PLAYABLE = CHAPTERS.filter((c) => !c.planned), INTEL = PLAYABLE.flatMap((c) => (c.pickups || []).filter((p) => p.kind === 'intel').map((p) => p.id));
const n = (k) => record.n[k] || 0, chapters = (d = 1) => PLAYABLE.filter((c) => (record.ch[c.id] || 0) >= d).length;
const best = () => Math.max(...CLASS_ORDER.map(levelOf));

/** val() against goal; finish: the look it unlocks */
export const ACHIEVEMENTS = [
  ...PLAYABLE.map((c) => ({ id: c.id, group: 'CAMPAIGN', name: c.title, desc: `Finish Chapter ${c.num}.`, goal: 1, val: () => +!!record.ch[c.id], finish: { ch0: 'field', ch1: 'woodland', ch2: 'winter', ch3: 'city', ch4: 'harbor' }[c.id] })),
  { id: 'intel', group: 'CAMPAIGN', name: 'THE WHOLE STORY', desc: 'Find every piece of intel in the campaign so far.', goal: INTEL.length, val: () => INTEL.filter((i) => record.intel[i]).length, finish: 'tiger' },
  { id: 'hard1', group: 'CAMPAIGN', name: 'THE HARD WAY', desc: 'Finish any chapter on Hardened or Nightmare.', goal: 1, val: () => Math.min(1, chapters(2)), finish: 'hazard' },
  { id: 'hardall', group: 'CAMPAIGN', name: 'NO WAY BACK', desc: 'Finish every chapter on Hardened or Nightmare.', goal: PLAYABLE.length, val: () => chapters(2), finish: 'zero' },
  { id: 'wave5', group: 'SURVIVAL', name: 'STILL STANDING', desc: 'Clear wave 5.', goal: 5, val: () => n('wave'), finish: 'sand' },
  { id: 'win', group: 'SURVIVAL', name: 'FACILITY SECURED', desc: 'Clear all ten waves and put down Subject Zero.', goal: 1, val: () => Math.min(1, n('wins')) },
  { id: 'maps', group: 'SURVIVAL', name: 'EVERY CORNER', desc: 'Win a standard run on every map.', goal: MAP_INFO.length, val: () => MAP_INFO.filter((m) => record.win[m.id]).length, finish: 'hardened' },
  { id: 'wave15', group: 'SURVIVAL', name: 'NO RELIEF COMING', desc: 'Clear wave 15 in Endless.', goal: 15, val: () => n('endless') },
  { id: 'clean', group: 'SKILL', name: 'UNTOUCHED', desc: 'Clear wave 5 or later without taking any damage.', goal: 1, val: () => n('clean'), finish: 'nickel' },
  { id: 'streak', group: 'SKILL', name: 'STEADY HANDS', desc: 'Ten kills in a row, every one a headshot.', goal: 10, val: () => n('streak') },
  { id: 'blast', group: 'SKILL', name: 'STAND CLEAR', desc: 'Kill five infected with one explosion.', goal: 5, val: () => n('blast') },
  { id: 'sidearm', group: 'SKILL', name: 'SIDEARM ONLY', desc: 'Clear wave 3 or later with nothing but the SP-9.', goal: 1, val: () => n('sidearm') },
  { id: 'close', group: 'SKILL', name: 'TOO CLOSE', desc: 'Clear a wave with less than 10 health left.', goal: 1, val: () => n('close') },
  { id: 'kills1', group: 'SERVICE', name: 'THINNING THE HERD', desc: 'Kill 1,000 infected.', goal: 1000, val: () => n('kills') },
  { id: 'kills2', group: 'SERVICE', name: 'CITY CLEANER', desc: 'Kill 10,000 infected.', goal: 10000, val: () => n('kills') },
  { id: 'heads', group: 'SERVICE', name: 'ABOVE THE NECK', desc: 'Kill 1,000 infected with headshots.', goal: 1000, val: () => n('heads') },
  { id: 'limbs', group: 'SERVICE', name: 'TAKEN APART', desc: 'Take off 250 limbs.', goal: 250, val: () => n('limbs') },
  { id: 'dressed', group: 'SERVICE', name: 'FULLY DRESSED', desc: 'Own every upgrade for one gun in a single run.', goal: 1, val: () => n('dressed') },
  { id: 'lv6', group: 'SERVICE', name: 'SPECIALIST', desc: 'Reach level 6 with any class.', goal: 6, val: best },
  { id: 'cross', group: 'SERVICE', name: 'CROSS-TRAINED', desc: 'Reach level 3 with every class.', goal: CLASS_ORDER.length, val: () => CLASS_ORDER.filter((c) => levelOf(c) >= 3).length },
  { id: 'lv15', group: 'SERVICE', name: 'VETERAN', desc: `Reach level ${MAX_LEVEL} with any class.`, goal: MAX_LEVEL, val: best },
];
/** the achievement that gives finish f */
export const sourceOf = (f) => ACHIEVEMENTS.find((a) => a.finish === f) || null;
export const hasFinish = (f) => f === 'factory' || !!record.got[sourceOf(f)?.id];
export const progressOf = (a) => Math.min(a.goal, a.val());
/** finishes in use, without any that are not earned (an edited save code) */
export const looks = () => Object.fromEntries(Object.entries(record.looks).filter(([k, f]) => WEAPONS[k] && f !== 'factory' && hasFinish(f)));

export function loadRecord(profile, slots) {
  for (const k of Object.keys(record)) delete record[k];
  let old = null; try { old = JSON.parse(localStorage.getItem(KEY)); } catch { /* unavailable or damaged */ }
  Object.assign(record, blank()); if (old && typeof old === 'object') for (const k of Object.keys(record)) if (old[k] && typeof old[k] === typeof record[k] && Array.isArray(old[k]) === Array.isArray(record[k])) record[k] = old[k];
  if (!record.seeded) {   // what was done before there was a record
    record.seeded = true; record.n.kills = profile.kills || 0; record.n.heads = profile.heads || 0; record.n.wins = profile.wins || 0;
    record.n.wave = Math.max(profile.best?.standard || 0, profile.best?.endless || 0); record.n.endless = profile.best?.endless || 0;
  }
  for (const s of slots) if (s) { for (const [c, d] of Object.entries(s.done || {})) chapterDone(c, d.diff); for (const i of Object.keys(s.intel || {})) record.intel[i] = true; }
  return record;
}
export function saveRecord() { try { localStorage.setItem(KEY, JSON.stringify(record)); return true; } catch { return false; } }

export const add = (k, by = 1) => { record.n[k] = n(k) + by; };
export const reach = (k, v) => { if (v > n(k)) record.n[k] = v; };
export function chapterDone(id, diff) { record.ch[id] = Math.max(record.ch[id] || 0, DIFFS.indexOf(diff) + 1 || 1); }

/** achievements reached since the last look: marked as earned, saved, and returned */
export function earned() {
  const out = ACHIEVEMENTS.filter((a) => !record.got[a.id] && a.val() >= a.goal);
  for (const a of out) { record.got[a.id] = Date.now(); record.fresh.push(a.id); }
  if (out.length) saveRecord();
  return out;
}

/** counts what happens in one run; made anew for every run */
export class RunRecord {
  constructor() { this.streak = 0; this.wave = null; }
  waveStart(stats) { this.wave = { dmg: stats.dmgTaken, guns: new Set() }; }
  hits(list) { reach('blast', list.filter((h) => h.killed && h.explosive && !h.zombie.dummy).length); }
  kill(weapon, head) {
    add('kills'); if (head) add('heads'); if (weapon === 'bleed') return;   // lost its last limb: the hit that did it has already counted
    this.streak = head ? this.streak + 1 : 0; reach('streak', this.streak);
    this.wave?.guns.add(weapon);
  }
  waveClear(w, mode, stats, hp) {
    const W = this.wave; this.wave = null; reach('wave', w); if (mode === 'endless') reach('endless', w);
    if (!W) return;
    if (w >= 5 && stats.dmgTaken <= W.dmg) add('clean');
    if (w >= 3 && W.guns.size === 1 && W.guns.has('pistol')) add('sidearm');
    if (hp > 0 && hp < 10) add('close');
  }
  win(map) { add('wins'); record.win[map] = true; }
  bought(gun, own) { if (FIT[gun]?.parts.length > 2 && FIT[gun].parts.every((p) => own.includes(p))) add('dressed'); }
}
