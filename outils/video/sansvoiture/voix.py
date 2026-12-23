"""Coupe les trois voix off des vidéos « sans voiture » (plan.md) en morceaux, un par ligne écrite à l'écran.
    python outils/video/sansvoiture/voix.py
Les voix : Flora, la voix habituelle (Gemini TTS, « Sulafat » en mode rapide : la mémoire voix-videos.md), une prise par vidéo dans
videos/carte/SansVoiture/voix/<video>.wav ; les instants viennent de leur transcription mot à mot (faster-whisper) et des silences.
Chaque morceau commence sur son premier son ; Nachi et Shimonada sont un peu accélérées (rubberband, la même hauteur) pour tenir
dans 20 secondes. Écrit public/sfx/sv-<video>-<n>.wav et affiche la durée de chaque morceau.
"""
import subprocess
import sys
from pathlib import Path

import soundfile as sf

RACINE = Path(__file__).resolve().parents[3]
VOIX, SFX = RACINE / 'videos/carte/SansVoiture/voix', RACINE / 'videos/carte/calendrier/public/sfx'
sys.path.insert(0, str(RACINE / 'outils/video'))
from decouper_voix import creux  # noqa: E402

# (la vitesse, [(début, fin) de chaque morceau]) ; un instant entre ~ : pas de silence là, le creux du son le plus proche
MORCEAUX = {
    'ine': (1.0, [(.25, 2.27), (2.38, 5.05), (5.36, 6.59), (6.63, 7.62), (7.65, '8.86'), ('8.86', 10.95), (11.0, 12.08), (12.14, '13.24'),
                  ('13.24', 15.0), (15.06, 16.59), (16.67, 18.6)]),
    'nachi': (1.12, [(.26, 2.64), (2.91, 4.99), (5.22, 6.97), (7.09, 7.97), (8.06, 9.29), (9.52, 11.65), (11.89, '14.80'), ('14.80', 16.64),
                     (16.79, 18.38), (18.63, 20.42), (20.66, 21.91)]),
    'shimonada': (1.06, [(.26, 2.22), (2.44, 6.09), (6.14, '8.2'), (8.4, 9.54), (9.76, 12.06), (12.3, 14.12), (14.32, '15.65'), ('15.65', 18.11),
                         (18.29, 18.84)]),
}


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    for video, (vitesse, morceaux) in MORCEAUX.items():
        x, sr = sf.read(VOIX / f'{video}.wav', always_2d=True)
        mono, durees = x.mean(axis=1), []
        place = lambda t: creux(mono, sr, float(t), 0.12) if isinstance(t, str) else t  # noqa: E731
        for i, (a, b) in enumerate(morceaux, 1):
            a, b = place(a), place(b)
            f = SFX / f'sv-{video}-{i}.wav'
            filtre = f'atrim={a:.4f}:{b:.4f},asetpts=PTS-STARTPTS' + (f',rubberband=tempo={vitesse}:pitchq=quality' if vitesse != 1 else '')
            d = (b - a) / vitesse
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(VOIX / f'{video}.wav'), '-af',
                            f'{filtre},afade=t=in:d=0.008,afade=t=out:st={d - .012:.4f}:d=0.012', '-ar', '48000', str(f)], check=True)
            durees.append(round(sf.info(f).duration, 2))
        print(video, durees)


if __name__ == '__main__':
    main()
