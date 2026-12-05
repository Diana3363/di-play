# Генерация озвучки букв, слогов и недостающих слов через Silero (локально)
import io, os, re, sys, json, subprocess, wave
import torch
sys.stdout.reconfigure(encoding='utf-8')
site, model_path = sys.argv[1], sys.argv[2]
src = io.open(os.path.join(site, 'js', 'data.js'), encoding='utf8').read()

LETTER_NAMES = {
 'а': 'а', 'б': 'бэ', 'в': 'вэ', 'г': 'гэ', 'д': 'дэ', 'е': 'е', 'ё': 'ё', 'ж': 'жэ', 'з': 'зэ', 'и': 'и',
 'й': 'и кр+аткое', 'к': 'ка', 'л': 'эль', 'м': 'эм', 'н': 'эн', 'о': 'о', 'п': 'пэ', 'р': 'эр', 'с': 'эс',
 'т': 'тэ', 'у': 'у', 'ф': 'эф', 'х': 'ха', 'ц': 'цэ', 'ч': 'че', 'ш': 'ша', 'щ': 'ща', 'ы': 'ы', 'э': 'э',
 'ю': 'ю', 'я': 'я', 'твёрдый знак': 'твёрдый знак', 'мягкий знак': 'м+ягкий знак',
}
STRESS = {'йогурт': 'й+огурт', 'эскимо': 'эским+о', 'рука': 'рук+а', 'нога': 'ног+а', 'коза': 'коз+а',
          'сова': 'сов+а', 'луна': 'лун+а', 'мама': 'м+ама', 'папа': 'п+апа', 'рыба': 'р+ыба', 'лиса': 'лис+а',
          'утка': '+утка', 'корова': 'кор+ова', 'собака': 'соб+ака'}

cons = re.findall(r"'([А-Я])'", re.search(r'SYLL_CONS = \[(.*?)\]', src).group(1))
vows = re.findall(r"'([А-Я])'", re.search(r'SYLL_VOWELS = \[(.*?)\]', src).group(1))
sylls = {(c + v).lower() for c in cons for v in vows if not (v == 'Ы' and c in 'КГХЖШЧЩ')}
sw = re.findall(r"\{ s: \[([^\]]*)\]", src)
sw_parts = [re.findall(r"'([а-я]+)'", x) for x in sw]
for parts in sw_parts: sylls.update(parts)
words = set(re.findall(r"w: '([а-яё]+)'", src)) | {''.join(p) for p in sw_parts}
have = {f[:-4] for f in os.listdir(os.path.join(site, 'audio', 'words')) if f.endswith('.mp3')}
missing = sorted(words - have)

jobs = []  # (папка, ключ, текст)
for k, t in LETTER_NAMES.items(): jobs.append(('letters', k, t))
for s in sorted(sylls): jobs.append(('syllables', s, s))
if 'nowords' not in sys.argv:
  [jobs.append(('tts-words', w, STRESS.get(w, w))) for w in missing]

imp = torch.package.PackageImporter(model_path)
model = imp.load_pickle('tts_models', 'model')
model.to(torch.device('cpu'))
SR = 48000
for folder, key, text in jobs:
    d = os.path.join(site, 'audio', folder); os.makedirs(d, exist_ok=True)
    dst = os.path.join(d, key + '.mp3')
    if os.path.exists(dst): continue
    audio = model.apply_tts(text=text + '.', speaker='xenia', sample_rate=SR, put_accent=True, put_yo=True)
    pcm = (audio.clamp(-1, 1) * 32767).short().numpy().tobytes()
    tmp = dst[:-4] + '.wav'
    with wave.open(tmp, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af',
                    'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,apad=pad_dur=0.1,loudnorm=I=-16',
                    '-ac', '1', '-ar', '44100', '-b:a', '64k', dst], check=True)
    os.remove(tmp)
print('letters', len(LETTER_NAMES), 'syllables', len(sylls), 'missing words:', ', '.join(missing))
