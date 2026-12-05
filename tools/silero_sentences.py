# Озвучка предложений (чтение, аудиокниги, аудирование, диалоги, вопросы) голосом Silero
# и сборка js/content.js из content/*.json
# Запуск: <python с torch> tools/silero_sentences.py <папка сайта> <путь к v3_1_ru.pt>
import io, os, sys, json, hashlib, subprocess, wave
import torch
sys.stdout.reconfigure(encoding='utf-8')
site, model_path = sys.argv[1], sys.argv[2]
c = json.load(io.open(os.path.join(site, 'content', 'content.json'), encoding='utf8'))
cur = json.load(io.open(os.path.join(site, 'content', 'curriculum.json'), encoding='utf8'))
io.open(os.path.join(site, 'js', 'content.js'), 'w', encoding='utf8').write(
    '// Создано автоматически из content/*.json\nconst CONTENT = ' + json.dumps(c, ensure_ascii=False) +
    ';\nconst CURRICULUM = ' + json.dumps(cur, ensure_ascii=False) + ';\n')

jobs = {}  # ключ (текст в нижнем регистре) -> (текст для синтеза, голос)
def add(t, voice='xenia', say=None):
    if t: jobs.setdefault(t.lower(), (say or t, voice))
def add_qs(qs):
    for q in qs:
        if q.get('t') == 'gap':
            add(q['q'].replace('___', q['a'][q['c']])); continue
        add(q.get('s')); add(q.get('q'))
        for it in q.get('items', []): add(it)
for group in ('reading', 'books'):
    for x in c[group]:
        for l in x['lines']: add(l)
        add_qs(x['questions'])
add_qs(c['instructions']); add_qs(c['sentences'])
for d in c['dialogs']:
    for l in d['lines']: add(l['t'], 'aidar' if l['v'] == 'm' else 'xenia', l.get('say'))
    add_qs(d['questions'])
for g in c.get('grammar', []): add_qs(g['items'])
for t in ('Верно', 'Неверно', 'Какую букву ты слышишь?', 'Какое слово ты слышишь?'): add(t)
x = c.get('extra', {})
for s in x.get('examples', {}).values(): add(s)
for w, d in x.get('riddles', []): add(d)
for pair in x.get('antonyms', []) + x.get('synonyms', []):
    for w in pair: add(w)
for plan in x.get('retell', {}).values():
    for e, t, k in plan: add(t)
for v in x.get('closedVowels', []):
    for k in x.get('closedCons', []): add((v + k).lower())
for w, e in x.get('closedWords', []): add(w)
for t in x.get('copy', []): add(t)
for st in x.get('compose', []):
    for fr, opts in st['frames']:
        if opts:
            for o in opts: add(fr.replace('___', o))
        else: add(fr)
for pic in x.get('coloring', []):
    for pid, name, task, col in pic['parts']: add(name); add(task)
for col in x.get('colors', {}): add(col)

out = os.path.join(site, 'audio', 'sentences'); os.makedirs(out, exist_ok=True)
imp = torch.package.PackageImporter(model_path)
model = imp.load_pickle('tts_models', 'model'); model.to(torch.device('cpu'))
SR = 48000
index = {}
for key, (text, voice) in jobs.items():
    name = hashlib.md5((voice + '|' + text).encode('utf8')).hexdigest()[:12] + '.mp3'
    index[key] = 'audio/sentences/' + name
    dst = os.path.join(out, name)
    if os.path.exists(dst): continue
    ssml = '<speak><prosody rate="slow">' + text.replace('«', '').replace('»', '').replace('&', 'и') + '</prosody></speak>'
    audio = model.apply_tts(ssml_text=ssml, speaker=voice, sample_rate=SR, put_accent=True, put_yo=True)
    pcm = (audio.clamp(-1, 1) * 32767).short().numpy().tobytes()
    tmp = dst[:-4] + '.wav'
    with wave.open(tmp, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af',
                    'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,apad=pad_dur=0.15,loudnorm=I=-16',
                    '-ac', '1', '-ar', '44100', '-b:a', '64k', dst], check=True)
    os.remove(tmp)
io.open(os.path.join(out, 'index.json'), 'w', encoding='utf8').write(json.dumps(index, ensure_ascii=False, indent=0))
print(len(index), 'sentences')
