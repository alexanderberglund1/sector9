// Persistent user settings + per-quality rendering presets.

export const QUALITY = {
  low: {
    name: 'low', texSize: 512, shadowSize: 512, poolLights: 4, poolShadows: 0, flashShadow: 512,
    msaa: 0, ao: false, volumetric: false, volSteps: 0, reflections: false, reflScale: 0,
    bloom: true, maxZombies: 18, zombieLodBias: 1.6, aniso: 2, giLayers: 3, decals: 120, particles: 400, grass: 0, grassR: 0,
  },
  medium: {
    name: 'medium', texSize: 1024, shadowSize: 512, poolLights: 6, poolShadows: 3, flashShadow: 1024,
    msaa: 2, ao: true, volumetric: true, volSteps: 14, reflections: false, reflScale: 0,
    bloom: true, maxZombies: 26, zombieLodBias: 1.25, aniso: 4, giLayers: 4, decals: 220, particles: 900, grass: 7, grassR: 22,
  },
  high: {
    name: 'high', texSize: 1024, shadowSize: 1024, poolLights: 8, poolShadows: 5, flashShadow: 1024,
    msaa: 4, ao: true, volumetric: true, volSteps: 20, reflections: true, reflScale: 0.5,
    bloom: true, maxZombies: 34, zombieLodBias: 1.0, aniso: 8, giLayers: 4, decals: 360, particles: 1600, grass: 14, grassR: 30,
  },
  ultra: {
    name: 'ultra', texSize: 2048, shadowSize: 1024, poolLights: 10, poolShadows: 7, flashShadow: 2048,
    msaa: 4, ao: true, volumetric: true, volSteps: 28, reflections: true, reflScale: 0.75,
    bloom: true, maxZombies: 42, zombieLodBias: 0.8, aniso: 16, giLayers: 4, decals: 520, particles: 2400, grass: 16, grassR: 38,
  },
};

const DEFAULTS = {
  quality: 'high',
  resolution: 'native',
  fov: 80,
  sensitivity: 1.0,
  volume: 0.8,
  brightness: 1.0,
  showFps: false,
  gore: true,       // limbs can be shot off
  voice: true,      // recorded voices on the radio and from survivors (the older `voices` was a robot voice, off by default)
  mode: 'standard',
};

const KEY = 'sector9.settings.v1';

export const settings = { ...DEFAULTS };

export function loadSettings() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) Object.assign(settings, JSON.parse(raw));
  } catch { /* ignore */ }
  const q = new URLSearchParams(location.search).get('quality');
  if (q && QUALITY[q]) settings.quality = q;
  if (!QUALITY[settings.quality]) settings.quality = 'high';
  return settings;
}

export function saveSettings() {
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* ignore */ }
}

export function quality() { return QUALITY[settings.quality]; }

export function pixelRatio() {
  if (settings.resolution === 'native') return Math.min(window.devicePixelRatio || 1, 2);
  return parseFloat(settings.resolution) || 1;
}
