import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent


def listar(carpeta, extensiones):
    base = RAIZ / 'recursos' / carpeta
    if not base.is_dir():
        return []
    return sorted(f'recursos/{carpeta}/{f.name}' for f in base.iterdir() if f.suffix.lower() in extensiones)


manifiesto = {
    'version': 1,
    'prendas': listar('prendas', {'.webp', '.png', '.jpg'}),
    'atelier': listar('atelier', {'.webp', '.png', '.jpg'}),
    'videos': listar('videos', {'.mp4', '.webp'}),
}
(RAIZ / 'recursos' / 'manifiesto.json').write_text(json.dumps(manifiesto, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(f"Manifiesto: {len(manifiesto['prendas'])} fotos, {len(manifiesto['atelier'])} del Atelier, {len(manifiesto['videos'])} archivos de video")
