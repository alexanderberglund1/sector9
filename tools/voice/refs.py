# One synthetic voice sample per speaker, spoken by Kokoro (open model, Apache 2.0). Chatterbox takes the voice from it.
# Nobody real is imitated. Run in an environment with kokoro-onnx and soundfile: python refs.py <kokoro.onnx> <voices.bin> <out folder>
import sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
CAST = {   # voices blended by weight, language, speed, pitch (1 = as is; lower = deeper and slower)
    'VALE': ({'bf_emma': .7, 'bf_isabella': .3}, 'en-gb', 1.0, 1.0, "I have been awake for two days now, and I am still reading the same pages. I know what it says. I wrote most of it myself. If you can hear me, stay close to the wall, keep your light low, and please, be careful. I do not want to lose anybody else tonight."),
    'OKOYE': ({'af_sarah': 1.}, 'en-us', 1.03, .95, "Listen up. We hold this line until I say otherwise. Two teams on the bridge, one on the gate, and nobody fires without my word. I have seen what happens when people get nervous. Stay sharp, watch your sectors, and we will all walk out of here."),
    'PA': ({'af_nicole': .15, 'af_aoede': .85}, 'en-us', .92, .98, "Attention, please. This is an automated message. All personnel are to proceed to the nearest marked exit. Do not use the elevators. Do not return for personal items. Please remain calm, and wait for further instructions."),
    'REYES': ({'am_fenrir': .6, 'am_michael': .4}, 'en-us', 1.06, 1.0, "Yeah, I hear you. Look, I have been stuck in here since two in the morning with a busted leg and half a bottle of water, so forgive me if I am not at my best. You get that door open and I will carry my own weight. That is a promise."),
    'HOLLIS': ({'af_heart': .75, 'af_bella': .25}, 'en-us', 1.0, 1.03, "I checked on them every hour, the whole night. Some of them held my hand. I kept telling them somebody would come, and I think I stopped believing it myself. I am all right. I am just tired. Tell me where to go, and I will be right behind you."),
    'PILOT': ({'bm_daniel': 1.}, 'en-gb', 1.08, 1.0, "Copy that, we are two miles out and coming in low. Wind is out of the west, visibility is poor, and there is smoke all over the river. I can give you one pass. Mark your position, keep your heads down, and be ready to move."),
    'HARKER': ({'am_onyx': .8, 'am_adam': .2}, 'en-us', .94, .94, "I have read the report, and I have made my decision. This was never about one building or one town. In six hours there will be nothing left to contain. You have your orders, and you will carry them out. History can judge me when there is somebody left to write it."),
    'RUNA': ({'bf_alice': .6, 'af_kore': .4}, 'en-gb', .98, .93, "I have run this harbor for nineteen years, in weather a good deal worse than this. You keep your hands off the rail, you keep your feet wide, and you do what I say the first time. I have lost a brother and a barge this month. I am not losing anybody else."),
}
if __name__ == '__main__':
    K = Kokoro(sys.argv[1], sys.argv[2])
    for who, (mix, lang, speed, pitch, text) in CAST.items():
        style = sum(K.get_voice_style(v) * w for v, w in mix.items())
        a, sr = K.create(text, voice=style.astype(np.float32), speed=speed / pitch, lang=lang)
        if pitch != 1: n = int(len(a) / pitch); a = np.interp(np.arange(n) * pitch, np.arange(len(a)), a)
        a = a / np.abs(a).max() * .8; sf.write(f'{sys.argv[3]}/{who}.wav', a, sr); print(who, round(len(a) / sr, 1), 's')
