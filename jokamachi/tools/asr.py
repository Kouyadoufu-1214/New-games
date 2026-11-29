# Sliding-window Whisper transcription of the song (6 s windows, 2 s hop) to locate the lyric lines in time
import sys, json, numpy as np, wave, sherpa_onnx
B = '/tmp/claude-0/-home-user-New-games/e10e8c9b-88e9-5bdd-8465-a555008c7672/scratchpad/'
M = B + 'models/sherpa-onnx-whisper-small/'
rec = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=M + 'small-encoder.int8.onnx', decoder=M + 'small-decoder.int8.onnx', tokens=M + 'small-tokens.txt',
                                                 language='ja', task='transcribe', num_threads=4)
w = wave.open(B + 'music/song16.wav'); sr = w.getframerate(); a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
t0, t1 = float(sys.argv[1]), float(sys.argv[2]); win, hop = float(sys.argv[3]), float(sys.argv[4])
out = []
t = t0
while t < t1:
    seg = a[int(t * sr):int((t + win) * sr)]
    s = rec.create_stream(); s.accept_waveform(sr, seg); rec.decode_stream(s)
    txt = s.result.text.strip(); out.append([round(t, 1), txt]); print(f'{t:6.1f} {txt}', flush=True)
    t += hop
json.dump(out, open(B + f'music/asr_{int(t0)}_{int(t1)}.json', 'w'), ensure_ascii=False)
