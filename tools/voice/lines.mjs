// every spoken line in the campaign, from the chapter data itself. node tools/voice/lines.mjs <out.json>
import fs from 'node:fs';
const { SPEAKERS, CHAPTERS, ...rest } = await import('../../src/campaign/chapters.js');
const seen = new Map(), walk = (o, p) => { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) for (let i = 0; i + 1 < o.length; i++) if (typeof o[i] === 'string' && SPEAKERS[o[i]] && typeof o[i + 1] === 'string') { const k = o[i] + '|' + o[i + 1]; if (!seen.has(k)) seen.set(k, { who: o[i], text: o[i + 1], at: p }); } for (const [k, v] of Object.entries(o)) walk(v, p + '.' + k); };
walk({ CHAPTERS, ...rest }, ''); fs.writeFileSync(process.argv[2], JSON.stringify([...seen.values()], null, 1));
