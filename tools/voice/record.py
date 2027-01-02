# Records the campaign's spoken lines with Chatterbox (Resemble AI, MIT) in the voices made by refs.py.
#   python record.py <lines.json> <refs folder> <work folder> <public/voice> [filter]
# Each line gets up to TAKES takes. A speech recogniser writes down what it hears, and the take with the fewest wrong
# words, the most natural pace and the voice closest to the speaker's sample is kept, trimmed, levelled and written as mp3.
# The file name is a hash of speaker and text (the same one mission.js computes): change a line and only that one is new.
import sys, json, re, os, difflib, warnings; warnings.filterwarnings('ignore')
import numpy as np, torch, soundfile as sf, librosa, pyloudnorm
from chatterbox.tts import ChatterboxTTS
from transformers import pipeline
lines, refs, work, out = json.load(open(sys.argv[1], encoding='utf8')), *sys.argv[2:5]; only = sys.argv[5] if len(sys.argv) > 5 else ''
TAKES, SR = 6, 24000
os.makedirs(work, exist_ok=True); os.makedirs(out, exist_ok=True)

def key(who, text):
    h = 5381
    for c in (who + '|' + text): h = (h * 33 + ord(c)) & 0xffffffff
    return f'{who.lower()}_{h:08x}'
# exaggeration, cfg weight (lower = freer and slower), temperature
STYLE = {'VALE': (.50, .45, .75), 'OKOYE': (.48, .5, .7), 'PA': (.22, .6, .5), 'REYES': (.60, .45, .8), 'HOLLIS': (.62, .42, .8), 'PILOT': (.50, .5, .7), 'HARKER': (.36, .5, .65), 'RUNA': (.50, .45, .75)}
def style(who, text):
    e, c, t = STYLE[who]; n = text.count('!')
    if n and who != 'PA': e = min(.95, e + .14 + .06 * n); c = max(.3, c - .1)
    return e, c, t
SAY = [('Dr.', 'Doctor'), ('St. Aldric', 'Saint Aldric'), ('Oh-nine-one-seven', 'Oh, nine, one, seven'), ('Subject 09', 'Subject Oh Nine'), ('Sector 9', 'Sector Nine'), ('Route 9', 'Route Nine'), ('P.A.', 'P A'), ('Quik-Stop', 'Quick Stop'), ('...', '. '), (' — ', ', '), ('—', ', '), ('’', "'")]
def spoken(t):
    for a, b in SAY: t = t.replace(a, b)
    t = re.sub(r'^[ .,]+', '', re.sub(r'\s+', ' ', t)); t = re.sub(r'([!?])[ ]*[.,]', r'\1', t); return t[0].upper() + t[1:]
NUM = {'9': 'nine', '09': 'oh nine', '42': 'forty two', '90': 'ninety', '30': 'thirty', '70': 'seventy', '60': 'sixty', '50': 'fifty', '19': 'nineteen', '0917': 'oh nine one seven', '917': 'nine one seven', '2': 'two', '3': 'three', 'dr': 'doctor', 'st': 'saint', 'sgt': 'sergeant', 'ok': 'okay', 'im': 'im'}
# names a recogniser cannot know are not held against a take
NAMES = {'okoye', 'rook', 'reyes', 'halvard', 'aldric', 'hollis', 'dustoff', 'harker', 'vale', 'marsh', 'hale', 'shriekers', 'tess', 'runa', 'kittiwake', 'mara', 'jonas', 'aronsen', 'eli'}
def words(t): return [x for w in re.sub(r"[^a-z0-9 ]", ' ', t.lower().replace("'", '').replace('-', ' ')).split() for x in NUM.get(w, w).split()]
def wrong(want, got):
    a, b = words(want), words(got); m = difflib.SequenceMatcher(None, a, b, autojunk=False); bad = 0
    for op, i0, i1, j0, j1 in m.get_opcodes():
        if op == 'equal' or ''.join(a[i0:i1]) == ''.join(b[j0:j1]): continue
        n = sum(w not in NAMES for w in a[i0:i1]); names = (i1 - i0) - n; bad += max(n, (j1 - j0) - 2 * names, 0)
    return bad
def trim(a):
    e = librosa.feature.rms(y=a, frame_length=1024, hop_length=256)[0]; on = np.where(e > max(e.max() * .02, .0016))[0]
    if not len(on): return a
    a = a[max(0, on[0] * 256 - 1200):on[-1] * 256 + 3600].copy(); n = min(len(a) // 2, 240); a[:n] *= np.linspace(0, 1, n); m = min(len(a) // 2, 1800); a[-m:] *= np.linspace(1, 0, m); return a

tts = ChatterboxTTS.from_pretrained(device='cuda'); asr = pipeline('automatic-speech-recognition', 'openai/whisper-small.en', device=0, torch_dtype=torch.float16)
def who_is(a): return tts.ve.embeds_from_wavs([librosa.resample(a, orig_sr=SR, target_sr=16000)], sample_rate=16000)[0]
ref = {}
meter, index = pyloudnorm.Meter(SR), {}
ip = os.path.join(out, 'index.json')
if os.path.exists(ip): index = json.load(open(ip))
keep, log = set(key(l['who'], l['text']) for l in lines), []
for l in lines:
    who, text = l['who'], l['text']; k = key(who, text)
    if only and not re.search(only, who + '|' + text) or not only and k in index and os.path.exists(f'{out}/{k}.mp3'): continue
    if who not in ref: ref[who] = who_is(librosa.load(f'{refs}/{who}.wav', sr=SR)[0])
    say, (e, c, t) = spoken(text), style(who, text); best = None; n = len(words(say))
    for take in range(TAKES):
        torch.manual_seed(take * 101 + int(k[-6:], 16) % 9973)
        a = trim(tts.generate(say, audio_prompt_path=f'{refs}/{who}.wav', exaggeration=e, cfg_weight=c, temperature=t).squeeze(0).cpu().numpy()); d = len(a) / SR
        got = asr({'raw': librosa.resample(a, orig_sr=SR, target_sr=16000), 'sampling_rate': 16000})['text']
        bad, sim, pace = wrong(say, got), float(np.dot(ref[who], who_is(a))), d / (n * .36 + .5)
        score = bad * 1.0 + max(0, .80 - sim) * 5 + max(0, abs(np.log(pace)) - .3) * 2
        if best is None or score < best[0]: best = (score, a, got, bad, sim, d, take)
        if take >= 1 and best[0] < .08: break
    score, a, got, bad, sim, d, take = best
    b = a if len(a) > SR * .45 else np.pad(a, (0, int(SR * .45) - len(a)))
    a = a * 10 ** ((-17 - meter.integrated_loudness(b)) / 20); p = np.abs(a).max()
    if p > .92: a = np.tanh(a / p * 1.4) / np.tanh(1.4) * .92
    sf.write(f'{out}/{k}.mp3', a, SR, format='MP3', subtype='MPEG_LAYER_III', compression_level=.72); index[k] = round(d, 2)
    json.dump(index, open(ip, 'w'))
    row = f'{score:5.2f} bad {bad} sim {sim:.2f} {d:4.1f}s take {take} {k} | {text} | {got.strip()}'; log.append(row); print(row, flush=True)
if not only:
    for k in [k for k in index if k not in keep]: index.pop(k); os.path.exists(f'{out}/{k}.mp3') and os.remove(f'{out}/{k}.mp3')
json.dump(dict(sorted(index.items())), open(ip, 'w'), separators=(',', ':')); print('lines', len(index), 'seconds', round(sum(index.values())))
