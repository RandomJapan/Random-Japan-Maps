"""Lancer un outil du banc avec quelques cœurs du processeur seulement, pour lui et tout ce qu'il ouvre (Windows ; V4.1, 2026-12-29).
Le frein du navigateur endort les fils au lieu de les faire attendre leur tour : il ne montre pas des ouvriers qui prennent au jeu ses cœurs, ce qui faisait saccader
l'ouverture sur un Galaxy S21. Deux cœurs lents du PC (12 à 19 sur l'i5-14600KF) redonnent ses durées d'ouverture.
    python -X utf8 -u outils/balade/coeurs.py 12,13 outils/balade/jalons.py tsubosaka --passes 1 …"""
import ctypes, runpy, sys
from pathlib import Path
if len(sys.argv) < 3: sys.exit(__doc__)
k = ctypes.windll.kernel32; k.GetCurrentProcess.restype = ctypes.c_void_p; k.SetProcessAffinityMask.argtypes = [ctypes.c_void_p, ctypes.c_size_t]
if not k.SetProcessAffinityMask(k.GetCurrentProcess(), sum(1 << int(c) for c in sys.argv[1].split(','))): sys.exit('ces cœurs n’existent pas')
sys.argv = sys.argv[2:]; sys.path.insert(0, str(Path(sys.argv[0]).resolve().parent)); runpy.run_path(sys.argv[0], run_name='__main__')
