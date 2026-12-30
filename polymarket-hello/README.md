# hello @polymarket

Два ролика 1920×1080, 60 fps, H.264 + AAC:

- `out/polymarket-wake.mp4`: персонаж просыпается в темноте и становится логотипом (10,5 с)
- `out/polymarket-market.mp4`: вопрос, Yes, No и цена складываются в логотип (12,5 с)

Идея и раскадровка: [STORYBOARD.md](STORYBOARD.md).

## Что где
| Файл | Что внутри |
|---|---|
| `src/wake.js`, `src/market.js` | сценарий ролика: тайминги (`E`), камера, свет, тексты |
| `src/engine.js` | рендер: субкадры (motion blur, DOF), отражения, свечение |
| `audio.py` | музыка и звуки, синтезированы с нуля |
| `geometry.py` | геометрия из официального SVG (polymarket.com/brand) |

## Пересобрать
```bash
npm i && pip install numpy scipy shapely
node render.mjs market frames-market          # все кадры
node render.mjs market test --w 640 --n 4 --times 2.5,4.5   # быстрый тест
python3 audio.py market market.wav
./encode.sh market frames-market market.wav
```
Живое превью: `npx serve .`, затем `index.html?film=wake` или `?film=market`.
Если двигаете события в `E`, поправьте те же секунды в `audio.py`.
