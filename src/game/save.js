// Save data: lifetime profile stats, a run checkpoint taken at every wave break,
// and a portable "save code" (base64 JSON) to move progress between browsers.
// Everything lives in localStorage; every access is guarded because storage can
// be unavailable (private mode, sandboxed frames).
import { progress as classProgress, saveProgress as saveClasses, loadProgress as loadClasses } from './perks.js';
import { settings, saveSettings } from '../core/settings.js';

const K_PROFILE = 'sector9.profile.v1';
const K_RUN = 'sector9.run.v1';
const K_CLASSES = 'sector9.classes.v1';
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
// { done: {chapterId: {time, kills, diff}}, difficulty, checkpoint: {chapter, step, diff, snap, savedAt} | null }
export const campaign = { done: {}, difficulty: 'standard', checkpoint: null, intel: {} };
export function loadCampaign() {
  const c = read(K_CAMPAIGN);
  campaign.done = c?.done || {}; campaign.difficulty = c?.difficulty || 'standard'; campaign.checkpoint = c?.checkpoint || null; campaign.intel = c?.intel || {};
  return campaign;
}
export const saveCampaign = () => write(K_CAMPAIGN, campaign);

// ------------------------------------------------------------------ portable save code
export function exportCode() {
  saveClasses();
  const data = { v: SAVE_VERSION, profile, classes: classProgress, run: loadRun(), campaign, settings: { ...settings } };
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
  if (data.campaign) write(K_CAMPAIGN, data.campaign);
  if (data.settings) { Object.assign(settings, data.settings); saveSettings(); }
  loadProfile(); loadClasses(); loadCampaign();
  return null;
}
