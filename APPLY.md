# Патч: читаемые кнопки в тёмной теме

Живой код сайта — репозиторий `remphone-russia`. Этот репозиторий `remphone` в него не пушит, поэтому фикс лежит патчем.

Файл: `remphone-russia-button-contrast.patch`

## Что ломалось

На телефоне в тёмной теме (iOS/Android «тёмный вид») нижние кнопки были почти чёрные, текст не читался:

- в меню: телефон, Telegram, WhatsApp — тёмно-синий текст на тёмном `--surface-muted`
- «Оставить заявку» — тёмно-синий текст на красном (проигрыш специфичности `.header .nav a`)
- в липкой панели: «3D Калькулятор» — тот же тёмный текст на тёмном фоне

## Как применить в remphone-russia

```bash
git checkout -b cursor/fix-dark-buttons-243f
git am remphone-russia-button-contrast.patch
```

После выкладки сбросить кеш CSS: в остальных HTML, где ещё старый `styles.css?v=…`, поставить `v=btn-contrast1` (в `index.html` уже есть).
