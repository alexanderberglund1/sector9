// Save data: lifetime profile stats, a run checkpoint taken at every wave break,
// and a portable "save code" (base64 JSON) to move progress between browsers.
// Everything lives in localStorage; every access is guarded because storage can
// be unavailable (private mode, sandboxed frames).
import { progress as classProgress, saveProgress as saveClasses, loadProgress as loadClasses } from './perks.js';
import { settings, saveSettings } from '../core/settings.js';

const K_PROFILE = 'sector9.profile.v1';
const K_RUN = 'sector9.run.v1';
const K_CLASSES = 'sector9.classes.v1';
const K_RECORD = 'sector9.record.v1';   // achievements.js
const K_CAMPAIGN = 'sector9.campaign.v1';
export const SAVE_VERSION = 1;

const read = (k) => { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : null; } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const remove = (k) => { try { localStorage.removeItem(k); } catch { /* ignore */ } };

// ------------------------------------------------------------------ profile
export const profile = { runs: 0, wins: 0, kills: 0, heads: 0, playTime: 0, best: { standard: 0, endless: 0 }, bestScore: 0 };
export function loadProfile() {
  const p = read(K_PROFILE);
  if (p) { Object.assign(profile, p); profile.best = { standard: 0, endless: 0, ...(p.best || {}) }; }
  return profile;
}
export function saveProfile() { return write(K_PROFILE, profile); }

/** fold a finished run into the lifetime profile */
export function recordRun({ mode, wavesSurvived, kills, heads, time, score, win }) {
  profile.runs++; if (win) profile.wins++;
  profile.kills += kills; profile.heads += heads; profile.playTime += time;
  profile.best[mode] = Math.max(profile.best[mode] || 0, wavesSurvived);
  profile.bestScore = Math.max(profile.bestScore, score);
  saveProfile();
}

// ------------------------------------------------------------------ run checkpoint
export const loadRun = () => { const r = read(K_RUN); return r && r.v === SAVE_VERSION ? r : null; };
export const saveRun = (snap) => write(K_RUN, { ...snap, v: SAVE_VERSION, savedAt: Date.now() });
export const clearRun = () => remove(K_RUN);

// ------------------------------------------------------------------ campaign
// Three independent save slots. Each holds
// { done: {chapterId: {time, kills, diff, best}}, difficulty, intel: {id: true},
//   checkpoint: {chapter, step, taken, diff, snap, savedAt} | null,
//   carry: {chapterId: {from, owned, ammo, cur, nades, armor, cash}},   loadout handed to the next chapter
//   created, updated, playTime }
// Class XP and talents are shared by all slots (perks.js).
export const SLOTS = 3;
const K_SLOT = 'sector9.campaign.slot';
const slotKey = (i) => `${K_CAMPAIGN}.s${i}`;
const blank = () => ({ done: {}, difficulty: 'standard', checkpoint: null, intel: {}, carry: {}, created: 0, updated: 0, playTime: 0 });
const norm = (c) => ({ ...blank(), ...(c || {}), done: c?.done || {}, intel: c?.intel || {}, carry: c?.carry || {} });
const isEmpty = (c) => !c || (!Object.keys(c.done || {}).length && !c.checkpoint && !Object.keys(c.intel || {}).length);

export const campaign = blank();
export let campaignSlot = 1;

/** the pre-slot save becomes slot 1 */
function migrate() {
  const old = read(K_CAMPAIGN);
  if (!old) return;
  if (!read(slotKey(1))) write(slotKey(1), { ...norm(old), created: old.checkpoint?.savedAt || Date.now(), updated: old.checkpoint?.savedAt || Date.now() });
  remove(K_CAMPAIGN);
}

export function loadCampaign() {
  migrate();
  const s = +read(K_SLOT);
  campaignSlot = s >= 1 && s <= SLOTS ? s : 1;
  for (const k of Object.keys(campaign)) delete campaign[k];
  Object.assign(campaign, norm(read(slotKey(campaignSlot))));
  return campaign;
}
export function saveCampaign() {
  if (!campaign.created) campaign.created = Date.now();
  campaign.updated = Date.now();
  return write(slotKey(campaignSlot), campaign);
}
/** the saved state of every slot, null for one never used */
export const allSlots = () => Array.from({ length: SLOTS }, (_, i) => (i + 1 === campaignSlot ? campaign : read(slotKey(i + 1))));
export function selectSlot(i) {
  if (!(i >= 1 && i <= SLOTS)) return;
  write(K_SLOT, i); loadCampaign();
}
export function deleteSlot(i) {
  remove(slotKey(i));
  if (i === campaignSlot) loadCampaign();
}
/** per-slot summary for the slot picker: null for an empty slot */
export function slotInfo(i) {
  const c = i === campaignSlot ? campaign : read(slotKey(i));
  if (isEmpty(c)) return null;
  return { done: Object.keys(c.done || {}), checkpoint: c.checkpoint, difficulty: c.difficulty, updated: c.updated || 0, intel: Object.keys(c.intel || {}).length, playTime: c.playTime || 0 };
}

// ------------------------------------------------------------------ portable save code
export function exportCode() {
  saveClasses();
  const slots = {};
  for (let i = 1; i <= SLOTS; i++) { const c = i === campaignSlot ? campaign : read(slotKey(i)); if (!isEmpty(c)) slots[i] = c; }
  const data = { v: SAVE_VERSION, profile, classes: classProgress, run: loadRun(), record: read(K_RECORD), slots, slot: campaignSlot, settings: { ...settings } };
  const json = JSON.stringify(data);
  return 'S9-' + btoa(unescape(encodeURIComponent(json)));
}

/** returns null on success, or an error message */
export function importCode(code) {
  let data;
  try {
    const s = String(code).trim().replace(/^S9-/, '');
    data = JSON.parse(decodeURIComponent(escape(atob(s))));
  } catch { return 'That save code is not valid.'; }
  if (!data || typeof data !== 'object' || !data.classes || !data.profile) return 'That save code is not valid.';
  if ((data.v || 0) > SAVE_VERSION) return 'That save code is from a newer version of the game.';
  write(K_PROFILE, data.profile);
  write(K_CLASSES, data.classes);
  if (data.run) write(K_RUN, data.run); else remove(K_RUN);
  if (data.record && typeof data.record === 'object') write(K_RECORD, data.record); else remove(K_RECORD);   // an older code: rebuilt from what it holds
  if (data.slots && typeof data.slots === 'object') {
    for (let i = 1; i <= SLOTS; i++) { if (data.slots[i]) write(slotKey(i), norm(data.slots[i])); else remove(slotKey(i)); }
    if (data.slot) write(K_SLOT, data.slot);
  } else if (data.campaign) {   // codes from before save slots: the campaign goes into slot 1
    write(slotKey(1), norm(data.campaign)); write(K_SLOT, 1);
  }
  if (data.settings) { Object.assign(settings, data.settings); saveSettings(); }
  loadProfile(); loadClasses(); loadCampaign();
  return null;
}
