# Патч: SEO / CLS / вес картинок (ответ на разбор DeepSeek)

Живой сайт: `https://rem-phone.ru/`  
Исходники продакшена живут в **remphone-russia**. Этот репозиторий кладёт готовые файлы для FTP.

## Что DeepSeek угадал по HTML, и что уже есть на сервере

Проверено запросами к продy и Lighthouse (mobile-like, Chrome headless) **11.09.2026**:

| Рекомендация DeepSeek | Факт на проде |
| --- | --- |
| Добавить `robots.txt` и `sitemap.xml` | Уже есть. `robots.txt` валиден, в нём `Sitemap: https://rem-phone.ru/sitemap.xml`. 60 URL в карте, все отдают 200. Lighthouse **SEO 100**. |
| Страницы брендов не 404 | `/brands/iphone.html`, `samsung.html`, `xiaomi.html` — 200. |
| HSTS / CSP / X-Frame-Options | Уже на nginx: HSTS `max-age=31536000; includeSubDomains`, CSP, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`. Lighthouse: CSP и HSTS — pass. |
| `font-display: swap` | Уже во всех `@font-face` в `assets/fonts/fonts.css`. Lighthouse: «All text remains visible during webfont loads». |
| Cache-Control для CSS/JS | Уже `max-age=3888000` (~45 дней) + ETag. HTML — ETag без долгого cache, это правильно. |
| OG-картинка гигантская | `og-image.jpg` уже **1200×630**, 50 КБ. |
| Cookie-баннер даёт CLS | Баннер `position: fixed`, layout не двигает. Реальный CLS **0.137** — шапка и замена города в H1. |
| Минификация CSS/JS | Gzip уже сжимает `styles.css` 126 КБ → 20 КБ. Минификация дала бы ещё ~5 КБ CSS и ~4 КБ JS. Без сборщика минифицировать единственный исходник не стоит. |

Lighthouse на живой главной до патча: **Performance 91 / Accessibility 100 / Best-practices 79 / SEO 100**.  
LCP 2.6 с, CLS 0.137, TBT 120 мс.

Гео «Москва» в сторонних каталогах **не из разметки сайта**: Schema.org уже `Хабаровск` + `areaServed` три города ДФО. Каталоги (Яндекс.Бизнес / Google Business / 2GIS) правятся в кабинетах, не в HTML.

## Что реально правит этот патч

1. **CLS шапки.** `#site-header` был пустым, `site-chrome.js` вставлял header после загрузки — hero уезжал вниз. Зарезервирована высота 72px / 68px.
2. **CLS заголовка.** `script.js` переписывал H1 даже на тот же город и после IP-гео. Теперь H1 не трогаем из `ipwho.is`; DOM не переписывается, если предлог уже тот же. Для возвратных визиторов город ставится синхронным скриптом до отрисовки.
3. **Шрифты без водопада.** Убран `@import` `fonts.css` из `styles.css` (на всех 60 страницах sitemap шрифты и так подключены `<link>`).
4. **Иконки поломок.** Были 800×800 (~360 КБ на 9 файлов) при показе 32–76 px. Пережаты в 192×192, суммарно ~30 КБ.
5. **Подсказки поисковикам.** `<link rel="sitemap">`, `og:image:width/height`, координаты Хабаровска в Schema.org.
6. **Preconnect** на `ipwho.is` (Lighthouse: ~300 мс).
7. **Сброс кеша** `styles.css?v=seo1`, `script.js?v=seo1`, иконки `?v=m3`.

Внутренние страницы всё ещё ссылаются на `styles.css?v=qa1` или `cro1`. Старый CSS с `@import` продолжит работать из кеша до 45 дней. Чтобы сразу отдать CSS без `@import`, замените `styles.css?v=*` → `styles.css?v=seo1` на остальных HTML в remphone-russia.

## Как выложить

Файлы в `site/`:

- `index.html`, `styles.css`, `script.js`
- `robots.txt`, `sitemap.xml` (копии с прода, sitemap `lastmod` главной обновлён)
- `assets/problems/real/*.webp`

Варианты:

1. Cloud Agent в **remphone-russia**: скопировать эти файлы в корень сайта и запушить в `main` (FTP-workflow `Deploy to reg.ru`).
2. FTP:

```bash
export FTP_SERVER=... FTP_USERNAME=... FTP_PASSWORD=... FTP_PATH=...
./deploy-ftp.sh
```
