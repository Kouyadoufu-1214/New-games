# Separate vocals with UVR-MDX-NET-Voc_FT (n_fft 7680, hop 1024, dim_f 3072, dim_t 256) and write vocal stem + 10 ms RMS envelope.
import sys, numpy as np, onnxruntime as ort, librosa, soundfile as sf
B = '/tmp/claude-0/-home-user-New-games/e10e8c9b-88e9-5bdd-8465-a555008c7672/scratchpad/'
N_FFT, HOP, DIM_F, DIM_T = 7680, 1024, 3072, 256
CHUNK = HOP * (DIM_T - 1); TRIM = N_FFT // 2; GEN = CHUNK - 2 * TRIM; NB = N_FFT // 2 + 1
sess = ort.InferenceSession(B + 'models/voc_ft.onnx', providers=['CPUExecutionProvider'])
y, sr = librosa.load(B + 'music/song.mp3', sr=44100, mono=False)   # [2, n]
n = y.shape[1]; pad = GEN - n % GEN
mix = np.concatenate([np.zeros((2, TRIM)), y, np.zeros((2, pad)), np.zeros((2, TRIM))], 1)
win = 'hann'
out = []
for i in range(0, mix.shape[1] - CHUNK + 1, GEN):
    ch = mix[:, i:i + CHUNK]
    S = np.stack([librosa.stft(ch[c], n_fft=N_FFT, hop_length=HOP, window=win, center=True) for c in range(2)])  # [2, NB, 256]
    X = np.stack([S[0].real, S[0].imag, S[1].real, S[1].imag])[:, :DIM_F][None].astype(np.float32)
    Yp = sess.run(None, {'input': X})[0][0]
    Z = np.zeros((2, NB, DIM_T), np.complex64)
    Z[0, :DIM_F] = Yp[0] + 1j * Yp[1]; Z[1, :DIM_F] = Yp[2] + 1j * Yp[3]
    w = np.stack([librosa.istft(Z[c], hop_length=HOP, window=win, center=True, length=CHUNK) for c in range(2)])
    out.append(w[:, TRIM:-TRIM]); print(i // GEN, end=' ', flush=True)
voc = np.concatenate(out, 1)[:, :n] * 1.021
sf.write(B + 'music/vocals.wav', voc.T, sr)
mono = voc.mean(0); hop = 441
rms = librosa.feature.rms(y=mono, frame_length=1764, hop_length=hop)[0]
np.save(B + 'music/voc_rms.npy', rms)
print('\ndone', voc.shape)
