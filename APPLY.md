# Патч: читаемые кнопки в тёмной теме

Живой сайт `rem-phone.ru` собирается из репозитория **remphone-russia**.
Агент в `remphone` не может туда пушить (`cursor[bot]` → 403), поэтому фикс лежит патчем.

Файл: `remphone-russia-button-contrast.patch`  
Готовые файлы для FTP: `site/styles.css`, `site/index.html`  
Скрипт: `./deploy-ftp.sh` (нужны `FTP_SERVER` `FTP_USERNAME` `FTP_PASSWORD` `FTP_PATH`)

## Что чинит

Нижняя кнопка «3D Калькулятор» и кнопки телефона / Telegram / WhatsApp в меню:
тёмно-синий текст на тёмном фоне в тёмной теме телефона.

Патч:

- светлый фон + тёмно-синий текст в светлой теме;
- светлый текст на полупрозрачном фоне в тёмной теме;
- «Оставить заявку» — белый на красном;
- `styles.css?v=btn-contrast1` на всех HTML (сброс месячного кеша CSS).

## Как выложить (один из вариантов)

1. Cloud Agent **в remphone-russia**: «примени патч из remphone PR #2 и запушь в main».
2. Локально с правом push в remphone-russia:

```bash
cd remphone-russia
git pull origin main
git am remphone-russia-button-contrast.patch
git push origin HEAD:main
```

Push в `main` сам запускает FTP-workflow `Deploy to reg.ru`.
