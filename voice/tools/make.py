"""Record the lines in voice/*.json with Kokoro's Emma voice, as voice/emma/*.mp3. Only new lines are made.

KOKORO is a folder outside the repo, with model/model.onnx and model/bf_emma.bin from
https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX. It needs: pip install kokoro-onnx soundfile

    python voice/tools/make.py KOKORO           make what is missing
    python voice/tools/make.py KOKORO "Hooray!" make these lines again

A recording is saved on devices for good, so if you make one again, also rename the emma folder here, in
tracing/js/voice.js and in each game's sw.js, or devices will keep the old one.
"""
import json, os, re, sys, time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

VOICE = Path(__file__).resolve().parents[1]
OUT = VOICE / 'emma'
WHOLE, PIECE = 0.9, 1.1  # speeds: short pieces to be joined come out slower than a whole sentence
# Lines that would come out wrong, and the sounds to use instead.
SOUNDS = {
    'Start at A': 'stˈɑːt at ˈeɪ',
    'Brrr!': 'bɹˈɜː!',
    'Hooray!': 'hʊɹˈeɪ!',
    'pinata': 'pɪnjˈɑːtə',
}

def file_of(line):
    """tracing/js/voice.js names them the same way."""
    name = line.lower().replace('é', 'e').replace("'", '')
    for mark, instead in {'.': '_s', ',': '_c', '!': '_x', '?': '_q', ' ': '-'}.items():
        name = name.replace(mark, instead)
    return OUT / f'{name}.mp3'

def is_piece(line):
    return bool(re.search(r',$| wants$|^(and|with) |^\d+ .*\w$', line))

def start(folder, threads):
    global kokoro, style
    import numpy as np, onnxruntime as rt
    from kokoro_onnx import Kokoro
    options = rt.SessionOptions()
    options.intra_op_num_threads = threads
    session = rt.InferenceSession(str(folder / 'model/model.onnx'), options, providers=['CPUExecutionProvider'])
    style = np.fromfile(folder / 'model/bf_emma.bin', np.float32).reshape(-1, 1, 256)
    bank = folder / f'model/emma-{os.getpid()}.npz'
    np.savez(bank, emma=style)
    kokoro = Kokoro.from_session(session, str(bank))
    kokoro.voices.close()
    bank.unlink()

def make(line):
    import numpy as np, soundfile as sf
    sounds = SOUNDS.get(line)
    audio, rate = kokoro.create(sounds or line, style, PIECE if is_piece(line) else WHOLE, 'en-gb', is_phonemes=bool(sounds))
    loud = audio[np.abs(audio) > 0.02]
    audio = audio * min(0.13 / np.sqrt(np.mean(loud ** 2)), 0.95 / np.abs(audio).max())
    sf.write(file_of(line), audio, rate, format='MP3', bitrate_mode='CONSTANT', compression_level=0.72)
    return len(audio) / rate

if __name__ == '__main__':
    folder, again = Path(sys.argv[1]), sys.argv[2:]
    lines = list(dict.fromkeys(line for path in sorted(VOICE.glob('*.json')) for line in json.loads(path.read_text(encoding='utf-8'))))
    OUT.mkdir(exist_ok=True)
    names = {}
    for line in lines:
        names.setdefault(file_of(line), []).append(line)
    for path, same in names.items():
        if len({line.lower() for line in same}) > 1:
            sys.exit(f'{same} would share {path.name}')
    todo = again or [same[0] for path, same in names.items() if not path.exists()]
    most = int(os.environ.get('MOST', len(todo)))
    began, length = time.time(), 0
    workers = max(1, (os.cpu_count() or 4) // 2)  # one for each real core
    with ProcessPoolExecutor(workers, initializer=start, initargs=(folder, 1)) as pool:
        for i, seconds in enumerate(pool.map(make, todo[:most], chunksize=4), 1):
            length += seconds
            if i % 200 == 0:
                print(f'{i} of {len(todo)} in {time.time() - began:.0f}s', flush=True)
    for path in OUT.glob('*.mp3'):
        if path not in names:
            print('no longer needed:', path.name)
    size = sum(path.stat().st_size for path in OUT.glob('*.mp3'))
    print(f'made {min(most, len(todo))} lasting {length:.0f}s in {time.time() - began:.0f}s; {len(list(OUT.glob("*.mp3")))} files, {size / 1e6:.1f} MB')
