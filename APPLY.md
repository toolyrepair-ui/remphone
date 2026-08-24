# Патч: читаемые кнопки в тёмной теме

Живой код сайта — репозиторий `remphone-russia`. Этот репозиторий `remphone` в него не пушит, поэтому фикс лежит патчем.

Файл: `remphone-russia-button-contrast.patch`

## Что ломалось

На телефоне в тёмной теме (iOS/Android «тёмный вид») нижние кнопки были почти чёрные, текст не читался:

- в меню: телефон, Telegram, WhatsApp — тёмно-синий текст на тёмном `--surface-muted`
- «Оставить заявку» — тёмно-синий текст на красном (проигрыш специфичности `.header .nav a`)
- в липкой панели: «3D Калькулятор» — тот же тёмный текст на тёмном фоне

## Деплой на rem-phone.ru

Выкладка идёт только из `remphone-russia`: push в `main` запускает `Deploy to reg.ru` (FTP на REG.RU).  
Из репозитория `remphone` пуша в `remphone-russia` нет — этот агент сайт сам не выкладывает.

Патч проверен на текущем `main` (`ef4d902`, 24.08.2026).

На машине, где есть push в `remphone-russia`:

```bash
cd remphone-russia
git checkout main
git pull origin main
git checkout -b cursor/fix-dark-buttons-243f
git am /path/to/remphone-russia-button-contrast.patch
git push -u origin cursor/fix-dark-buttons-243f
# после ревью:
git checkout main && git merge --ff-only cursor/fix-dark-buttons-243f && git push origin main
```

Либо открыть Cloud Agent **в репозитории remphone-russia** и дать ему этот патч — у того агента будет право пушить, и FTP-деплой стартует сам.

После выкладки сбросить кеш CSS: в остальных HTML, где ещё старый `styles.css?v=…`, поставить `v=btn-contrast1` (в `index.html` патч уже ставит).
