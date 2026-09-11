// Шапка и мобильное меню управляются только site-chrome.js.

// Доступный FAQ accordion.
function initFaqAccordions() {
    document.querySelectorAll('.faq-item').forEach((item, index) => {
        let question = item.querySelector('.faq-question');
        const answer = item.querySelector('.faq-answer');
        if (!question || !answer) return;

        if (question.tagName !== 'BUTTON') {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = question.className;
            button.innerHTML = question.innerHTML;
            question.replaceWith(button);
            question = button;
        }

        const answerId = answer.id || `faq-answer-${index + 1}`;
        answer.id = answerId;
        question.setAttribute('aria-controls', answerId);
        question.setAttribute('aria-expanded', item.classList.contains('active') ? 'true' : 'false');

        question.addEventListener('click', () => {
            const willOpen = !item.classList.contains('active');
            item.parentElement.querySelectorAll('.faq-item').forEach((faq) => {
                faq.classList.remove('active');
                const control = faq.querySelector('.faq-question');
                if (control) control.setAttribute('aria-expanded', 'false');
            });
            item.classList.toggle('active', willOpen);
            question.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        });
    });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initFaqAccordions);
} else {
    initFaqAccordions();
}

function initBrandToggle() {
    const toggle = document.getElementById('toggleMoreBrands');
    const grid = document.getElementById('brandsGrid');
    if (!toggle || !grid) return;
    toggle.addEventListener('click', () => {
        const expanded = toggle.getAttribute('aria-expanded') === 'true';
        toggle.setAttribute('aria-expanded', expanded ? 'false' : 'true');
        grid.classList.toggle('show-all-brands', !expanded);
        toggle.textContent = expanded ? 'Показать другие бренды' : 'Скрыть дополнительные бренды';
    });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBrandToggle);
} else {
    initBrandToggle();
}

// Reveal animations on scroll
const revealElements = document.querySelectorAll('.reveal');

const revealOnScroll = () => {
    revealElements.forEach(el => {
        const elementTop = el.getBoundingClientRect().top;
        const windowHeight = window.innerHeight;

        if (elementTop < windowHeight - 100) {
            el.classList.add('active');
        }
    });
};

window.addEventListener('scroll', revealOnScroll);
window.addEventListener('load', revealOnScroll);

// Smooth scroll for local anchors, including CTA links mounted later by site-chrome.js.
document.addEventListener('click', (event) => {
    const anchor = event.target.closest('a[href*="#"]');
    if (!anchor) return;

    let url;
    try {
        url = new URL(anchor.href, window.location.href);
    } catch (error) {
        return;
    }
    if (url.origin !== window.location.origin || !url.hash) return;

    const target = document.querySelector(url.hash);
    if (!target) return;

    event.preventDefault();
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.history.replaceState(null, '', url.hash);

    if (url.hash === '#repair-flow') {
        target.classList.remove('cta-target-active');
        window.requestAnimationFrame(() => target.classList.add('cta-target-active'));
        window.setTimeout(() => target.classList.remove('cta-target-active'), 1200);
        window.setTimeout(() => {
            const firstChoice = target.querySelector('.flow-panel:not([hidden]) .flow-card');
            if (firstChoice) firstChoice.focus({ preventScroll: true });
        }, 350);
    }
});

// Header scroll effect
let lastScroll = 0;
const header = document.getElementById('header');

window.addEventListener('scroll', () => {
    const currentScroll = window.pageYOffset;
    if (header) {
        header.style.boxShadow = currentScroll > 100
            ? '0 4px 20px rgba(0,0,0,0.08)'
            : '0 1px 3px rgba(0,0,0,0.05)';
    }
    lastScroll = currentScroll;
});

// Review filters (basic client-side filtering)
function filterReviews() {
    const cityFilter = document.getElementById('reviewCityFilter');
    const serviceFilter = document.getElementById('reviewServiceFilter');
    const cards = document.querySelectorAll('.review-card');

    const cityValue = cityFilter ? cityFilter.value.toLowerCase() : '';
    const serviceValue = serviceFilter ? serviceFilter.value.toLowerCase() : '';

    cards.forEach(card => {
        const city = (card.dataset.city || '').toLowerCase();
        const service = (card.dataset.service || '').toLowerCase();

        const cityMatch = !cityValue || city.includes(cityValue);
        const serviceMatch = !serviceValue || service.includes(serviceValue);

        card.style.display = cityMatch && serviceMatch ? '' : 'none';
    });
}

if (document.getElementById('reviewCityFilter')) {
    document.getElementById('reviewCityFilter').addEventListener('change', filterReviews);
}
if (document.getElementById('reviewServiceFilter')) {
    document.getElementById('reviewServiceFilter').addEventListener('change', filterReviews);
}

// Catalog quick search redirect
function quickSearch(event) {
    event.preventDefault();
    const problem = document.getElementById('quickProblem');
    const brand = document.getElementById('quickBrand');
    const city = document.getElementById('quickCity');

    const p = problem ? problem.value : '';
    const b = brand ? brand.value : '';
    const c = city ? city.value : '';

    // Build query string
    const params = new URLSearchParams();
    if (p) params.set('problem', p);
    if (b) params.set('brand', b);
    if (c) params.set('city', c);

    // For now open services page with query
    const url = params.toString() ? `services/?${params.toString()}` : 'services/';
    window.location.href = url;
}

const quickForm = document.getElementById('quickSearchForm');
if (quickForm) {
    quickForm.addEventListener('submit', quickSearch);
}

/* ========== Repair flow: марка → поломка → заявка ========== */
(function initRepairFlow() {
    const root = document.getElementById('repair-flow');
    if (!root) return;

    const cfg = window.REMPHONE_CONFIG || {};
    const phoneTel = cfg.phoneTel || '+79144111730';
    const phoneDisplay = cfg.phoneDisplay || '+7 914 411-17-30';
    const whatsapp = cfg.whatsapp || '79144111730';
    const telegramBot = cfg.telegramBot || 'REMPHONE_RUSSIA_Bot';
    const relayUrl = (cfg.relayUrl || '').trim();

    const state = { brand: '', problem: '', cityId: 'khabarovsk', cityName: 'Хабаровск' };
    let clientRequestId = '';
    let clientRequestSelection = '';

    function opaqueRequestId(prefix) {
        if (window.crypto && typeof window.crypto.randomUUID === 'function') {
            return prefix + '-' + window.crypto.randomUUID();
        }
        const bytes = new Uint8Array(16);
        if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
            window.crypto.getRandomValues(bytes);
            return prefix + '-' + Array.from(bytes, (value) => value.toString(16).padStart(2, '0')).join('');
        }
        return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
    }

    function logicalSelection(data) {
        return JSON.stringify([
            data.brand || '',
            data.problem || '',
            data.part_preference || '',
            data.model || '',
            data.city_id || '',
        ]);
    }

    function requestIdFor(data) {
        const selection = logicalSelection(data);
        if (!clientRequestId || clientRequestSelection !== selection) {
            clientRequestId = opaqueRequestId('site');
            clientRequestSelection = selection;
        }
        return clientRequestId;
    }

    function resetRequestId() {
        clientRequestId = '';
        clientRequestSelection = '';
    }

    const CITY_MAP = {
        khabarovsk: { name: 'Хабаровск', prep: 'в Хабаровске', href: '/khabarovsk/' },
        komsomolsk: { name: 'Комсомольск-на-Амуре', prep: 'в Комсомольске-на-Амуре', href: '/komsomolsk-na-amure/' },
        vladivostok: { name: 'Владивосток', prep: 'во Владивостоке', href: '/vladivostok/' },
    };
    const CITY_COORDS = {
        khabarovsk: { latitude: 48.4827, longitude: 135.0838 },
        komsomolsk: { latitude: 50.5503, longitude: 137.0079 },
        vladivostok: { latitude: 43.1155, longitude: 131.8855 },
    };
    const CITY_GEO_CACHE_KEY = 'remphone_geo_city_v1';
    const CITY_GEO_CACHE_TTL = 24 * 60 * 60 * 1000;
    let citySelectionLocked = false;
    const panels = {
        1: document.getElementById('stepBrand'),
        2: document.getElementById('stepProblem'),
        3: document.getElementById('stepForm'),
    };
    const steps = document.querySelectorAll('#flowProgress .flow-step');
    const brandLabel = document.getElementById('selectedBrandLabel');
    const summaryBrand = document.getElementById('summaryBrand');
    const summaryProblem = document.getElementById('summaryProblem');
    const flowBrand = document.getElementById('flowBrand');
    const flowProblem = document.getElementById('flowProblem');
    const flowPartPreference = document.getElementById('flowPartPreference');
    const form = document.getElementById('flowRepairForm');
    const success = document.getElementById('flowFormSuccess');
    const submitBtn = document.getElementById('flowSubmitBtn');
    const errorBox = document.getElementById('flowSubmitError');
    const flowCity = document.getElementById('flowCity');
    const flowCityId = document.getElementById('flowCityId');
    const flowCityName = document.getElementById('flowCityName');
    const toggleFlowCity = document.getElementById('toggleFlowCity');
    const heroTitle = document.getElementById('heroCityTitle');
    const heroLead = document.getElementById('heroCityLead');
    const heroCityName = document.getElementById('heroCityName');
    const cityPicker = document.getElementById('cityPicker');
    const toggleCityPicker = document.getElementById('toggleCityPicker');
    const nearbyBox = document.getElementById('nearbyPartners');
    const nearbyList = document.getElementById('nearbyPartnersList');
    const SUBMIT_LABEL = 'Перезвоните мне';
    const DEFAULT_WA_TEXT = 'Здравствуйте! Хочу уточнить стоимость ремонта на rem-phone.ru';

    function formatRuPhone(raw) {
        let digits = String(raw || '').replace(/\D/g, '');
        if (!digits) return '';
        if (digits[0] === '8') digits = '7' + digits.slice(1);
        if (digits[0] !== '7') digits = '7' + digits;
        digits = digits.slice(0, 11);
        let out = '+7';
        if (digits.length > 1) out += ' ' + digits.slice(1, 4);
        if (digits.length > 4) out += ' ' + digits.slice(4, 7);
        if (digits.length > 7) out += '-' + digits.slice(7, 9);
        if (digits.length > 9) out += '-' + digits.slice(9, 11);
        return out;
    }

    function shortLeadMessage(data) {
        const parts = ['Здравствуйте! Заявка с rem-phone.ru'];
        if (data && data.brand) parts.push(data.brand);
        if (data && data.problem) parts.push(data.problem);
        if (data && data.city) parts.push(data.city);
        return parts.join(' · ');
    }

    function whatsappHref(text) {
        const phone = String(whatsapp || '').replace(/\D/g, '') || '79144111730';
        return 'https://wa.me/' + phone + '?text=' + encodeURIComponent(text || DEFAULT_WA_TEXT);
    }

    function telegramHref(startPayload) {
        const bot = String(telegramBot || 'REMPHONE_RUSSIA_Bot').replace(/^@/, '');
        const start = startPayload || 'site';
        return 'https://t.me/' + bot + '?start=' + encodeURIComponent(start);
    }

    function syncMessengerLinks(data) {
        const payload = data || readFields();
        const wa = whatsappHref(shortLeadMessage(payload));
        const tg = telegramHref('site');
        const call = phoneTel ? 'tel:' + phoneTel : 'tel:+79144111730';
        [
            ['flowAltCall', call],
            ['flowAltWa', wa],
            ['flowAltTg', tg],
            ['flowFallbackCall', call],
            ['flowFallbackTg', tg],
            ['successCall', call],
            ['successWa', wa],
            ['successTg', tg],
        ].forEach(([id, href]) => {
            const el = document.getElementById(id);
            if (el) el.setAttribute('href', href);
        });
        syncPriceCompareLink();
    }

    function calculatorBrand(brand) {
        const name = String(brand || '').trim();
        if (/^iphone$/i.test(name) || /^apple$/i.test(name)) return 'Apple';
        if (/^другой$/i.test(name) || /^oneplus$/i.test(name)) return '__other__';
        return name;
    }

    function calculatorService(problem) {
        const name = String(problem || '');
        if (name === 'Разбит экран' || name === 'Замена стекла') return 'Дисплей эконом / Copy';
        if (name === 'Замена батареи') return 'АКБ';
        if (name === 'Не заряжается' || name === 'Разъём зарядки') return 'Шлейф зарядки';
        if (name === 'Ремонт камеры') return 'Задняя камера';
        if (name === 'Динамик / микрофон') return 'Слуховой динамик';
        return '';
    }

    function syncPriceCompareLink() {
        const link = document.getElementById('flowComparePrices');
        if (!link) return;
        const params = new URLSearchParams();
        const brand = calculatorBrand(state.brand || (flowBrand && flowBrand.value) || '');
        const service = calculatorService(state.problem || (flowProblem && flowProblem.value) || '');
        if (brand) params.set('brand', brand);
        if (service) params.set('service', service);
        const query = params.toString();
        link.setAttribute('href', query ? 'price-calculator.html?' + query : 'price-calculator.html');
    }

    function setFieldError(id, message) {
        const box = document.getElementById(id);
        if (!box) return;
        if (message) {
            box.hidden = false;
            box.textContent = message;
        } else {
            box.hidden = true;
            box.textContent = '';
        }
    }

    function hideFieldErrors() {
        setFieldError('flowPhoneError', '');
        setFieldError('flowConsentError', '');
        const fallback = document.getElementById('flowSubmitFallback');
        if (fallback) fallback.hidden = true;
    }

    function setCity(cityId, opts) {
        opts = opts && typeof opts === 'object' ? opts : {};
        const syncHero = opts.syncHero !== false;
        if (!CITY_MAP[cityId]) cityId = 'khabarovsk';
        if (state.cityId !== cityId) resetRequestId();
        state.cityId = cityId;
        state.cityName = CITY_MAP[cityId].name;
        if (opts.persist !== false) {
            try { sessionStorage.setItem('remphone_city_id', cityId); } catch (e) {}
        }
        if (flowCity) flowCity.value = cityId;
        if (flowCityId) flowCityId.value = cityId;
        if (flowCityName) flowCityName.textContent = CITY_MAP[cityId].name;
        document.querySelectorAll('#cityPicker .city-chip').forEach((btn) => {
            const selected = btn.dataset.cityId === cityId;
            btn.classList.toggle('is-active', selected);
            btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
        });
        if (syncHero && heroTitle) {
            const nextPrep = CITY_MAP[cityId].prep;
            const span = heroTitle.querySelector('span');
            if (!span || span.textContent !== nextPrep) {
                heroTitle.innerHTML =
                    'Ремонт телефонов <span>' +
                    nextPrep +
                    '</span> — обычно за 30–60 минут';
            }
        }
        if (syncHero && heroLead) {
            heroLead.textContent =
                'Отправьте заявку — мы отремонтируем. Диагностика бесплатно, гарантия 90 дней.';
        }
        if (heroCityName) heroCityName.textContent = CITY_MAP[cityId].name;
    }

    function radians(value) {
        return value * Math.PI / 180;
    }

    function distanceKm(from, to) {
        const earthRadiusKm = 6371;
        const latDelta = radians(to.latitude - from.latitude);
        const lonDelta = radians(to.longitude - from.longitude);
        const a =
            Math.sin(latDelta / 2) * Math.sin(latDelta / 2) +
            Math.cos(radians(from.latitude)) *
                Math.cos(radians(to.latitude)) *
                Math.sin(lonDelta / 2) *
                Math.sin(lonDelta / 2);
        return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    function cityIdFromGeo(data) {
        const normalizedCity = String(data.city || '')
            .toLowerCase()
            .replace(/ё/g, 'е')
            .replace(/[^a-zа-я0-9]+/g, '-')
            .replace(/^-|-$/g, '');
        const aliases = {
            khabarovsk: 'khabarovsk',
            'хабаровск': 'khabarovsk',
            vladivostok: 'vladivostok',
            'владивосток': 'vladivostok',
            'komsomolsk-on-amur': 'komsomolsk',
            'komsomolsk-na-amure': 'komsomolsk',
            'комсомольск-на-амуре': 'komsomolsk',
        };
        if (aliases[normalizedCity]) return aliases[normalizedCity];

        const latitude = Number(data.latitude);
        const longitude = Number(data.longitude);
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return '';

        const visitor = { latitude, longitude };
        const nearest = Object.keys(CITY_COORDS)
            .map((cityId) => ({ cityId, distance: distanceKm(visitor, CITY_COORDS[cityId]) }))
            .sort((a, b) => a.distance - b.distance)[0];
        return nearest && nearest.distance <= 80 ? nearest.cityId : '';
    }

    function cachedGeoCity() {
        try {
            const cached = JSON.parse(localStorage.getItem(CITY_GEO_CACHE_KEY) || 'null');
            if (
                cached &&
                CITY_MAP[cached.cityId] &&
                Date.now() - Number(cached.detectedAt || 0) < CITY_GEO_CACHE_TTL
            ) {
                return cached.cityId;
            }
        } catch (e) {}
        return '';
    }

    function saveGeoCity(cityId) {
        try {
            localStorage.setItem(
                CITY_GEO_CACHE_KEY,
                JSON.stringify({ cityId, detectedAt: Date.now() })
            );
        } catch (e) {}
    }

    async function detectCityFromIp() {
        if (citySelectionLocked) return;

        const cachedCityId = cachedGeoCity();
        if (cachedCityId) {
            // H1 не трогаем: поздняя подстановка города даёт CLS на span.
            setCity(cachedCityId, { syncHero: false });
            return;
        }

        const controller = typeof AbortController === 'function' ? new AbortController() : null;
        const timeoutId = controller ? window.setTimeout(() => controller.abort(), 2500) : null;
        try {
            const response = await fetch(
                'https://ipwho.is/?fields=success,country_code,city,latitude,longitude',
                {
                    cache: 'no-store',
                    credentials: 'omit',
                    referrerPolicy: 'no-referrer',
                    signal: controller ? controller.signal : undefined,
                }
            );
            if (!response.ok) return;
            const data = await response.json();
            if (citySelectionLocked || data.success === false || data.country_code !== 'RU') return;
            const detectedCityId = cityIdFromGeo(data);
            if (!detectedCityId) return;
            setCity(detectedCityId, { syncHero: false });
            saveGeoCity(detectedCityId);
        } catch (e) {
            // Если геосервис недоступен, остаётся безопасный город по умолчанию.
        } finally {
            if (timeoutId !== null) window.clearTimeout(timeoutId);
        }
    }

    function initCityFromQuery() {
        const params = new URLSearchParams(window.location.search || '');
        let cityId = (params.get('city') || params.get('city_id') || '').toLowerCase();
        if (cityId === 'komsomolsk-na-amure') cityId = 'komsomolsk';
        let source = CITY_MAP[cityId] ? 'query' : '';
        if (!CITY_MAP[cityId]) {
            try { cityId = sessionStorage.getItem('remphone_city_id') || ''; } catch (e) { cityId = ''; }
            if (CITY_MAP[cityId]) source = 'session';
        }
        if (!CITY_MAP[cityId] && document.referrer) {
            try {
                const referrerPath = new URL(document.referrer).pathname.toLowerCase();
                if (/\/vladivostok(?:\/|\.html$)/.test(referrerPath)) cityId = 'vladivostok';
                else if (
                    /\/komsomolsk-na-amure(?:\/|\.html$)/.test(referrerPath) ||
                    /\/cities\/komsomolsk\.html$/.test(referrerPath)
                ) {
                    cityId = 'komsomolsk';
                } else if (/\/khabarovsk(?:\/|\.html$)/.test(referrerPath)) {
                    cityId = 'khabarovsk';
                }
                if (CITY_MAP[cityId]) source = 'referrer';
            } catch (e) {}
        }
        citySelectionLocked = Boolean(source);
        if (!CITY_MAP[cityId]) {
            setCity('khabarovsk', { syncHero: true, persist: false });
            detectCityFromIp();
            return;
        }
        setCity(cityId, { syncHero: true });
    }

    function modelsForBrand(brand) {
        const catalog = window.REMPHONE_REPAIR_MODELS || {};
        if (brand && catalog[brand] && catalog[brand].length) {
            return catalog[brand];
        }
        return [];
    }

    function modelPlaceholderForBrand(brand) {
        const samples = {
            iPhone: 'Например, iPhone 13',
            Samsung: 'Например, Galaxy A54',
            Xiaomi: 'Например, Redmi Note 12',
            Honor: 'Например, Honor X8',
            Huawei: 'Например, P40 Lite',
            OPPO: 'Например, OPPO A78',
            Vivo: 'Например, Vivo Y36',
            OnePlus: 'Например, OnePlus Nord',
            Realme: 'Например, Realme 11',
            'Другой': 'Например, Galaxy A54 или Redmi Note 12',
        };
        return samples[brand] || 'Укажите модель телефона';
    }

    function syncModelDatalist(brand) {
        const list = document.getElementById('repair-model-list');
        const input = document.getElementById('flowModel');
        const models = modelsForBrand(brand);
        if (list) {
            list.innerHTML = models
                .map((label) => '<option value="' + String(label).replace(/"/g, '&quot;') + '">')
                .join('');
        }
        if (input) {
            input.placeholder = modelPlaceholderForBrand(brand);
            if (models.length) {
                input.setAttribute('list', 'repair-model-list');
            } else {
                input.removeAttribute('list');
            }
        }
    }

    function applyBrandModelQuery() {
        const params = new URLSearchParams(window.location.search || '');
        const brand = (params.get('brand') || '').trim();
        const model = (params.get('model') || '').trim();
        const flowModel = document.getElementById('flowModel');
        if (model && flowModel) flowModel.value = model;

        if (brand) {
            const card = document.querySelector(
                '#stepBrand .flow-card[data-brand="' + brand.replace(/"/g, '') + '"]'
            );
            if (card) {
                document.querySelectorAll('#stepBrand .flow-card').forEach((el) => {
                    el.classList.remove('is-selected', 'card-selected');
                });
                card.classList.add('is-selected', 'card-selected');
                state.brand = brand;
                if (brandLabel) brandLabel.textContent = brand;
                if (flowBrand) flowBrand.value = brand;
                if (summaryBrand) summaryBrand.textContent = brand;
            }
        }

        syncModelDatalist(state.brand);
        if (brand && (window.location.hash || '') === '#repair-flow') {
            goTo(2);
        }
    }

    initCityFromQuery();

    function setCityPickerOpen(open) {
        if (!cityPicker || !toggleCityPicker) return;
        cityPicker.hidden = !open;
        toggleCityPicker.setAttribute('aria-expanded', String(open));
        if (open) {
            const selected = cityPicker.querySelector('[aria-pressed="true"]');
            if (selected) selected.focus();
        }
    }

    function setFlowCityOpen(open) {
        if (!flowCity || !toggleFlowCity) return;
        flowCity.hidden = !open;
        toggleFlowCity.setAttribute('aria-expanded', String(open));
        if (open) flowCity.focus();
    }

    if (toggleCityPicker) {
        toggleCityPicker.addEventListener('click', () => {
            setCityPickerOpen(toggleCityPicker.getAttribute('aria-expanded') !== 'true');
        });
    }

    document.querySelectorAll('#cityPicker .city-chip').forEach((btn) => {
        btn.addEventListener('click', () => {
            citySelectionLocked = true;
            setCity(btn.dataset.cityId || 'khabarovsk');
            setCityPickerOpen(false);
            if (toggleCityPicker) toggleCityPicker.focus();
        });
    });
    if (flowCity) {
        flowCity.addEventListener('change', () => {
            citySelectionLocked = true;
            setCity(flowCity.value || 'khabarovsk');
            setFlowCityOpen(false);
            if (toggleFlowCity) toggleFlowCity.focus();
        });
    }
    if (toggleFlowCity) {
        toggleFlowCity.addEventListener('click', () => {
            setFlowCityOpen(toggleFlowCity.getAttribute('aria-expanded') !== 'true');
        });
    }
    const heroPrimaryCta = document.getElementById('heroPrimaryCta');
    if (heroPrimaryCta) {
        heroPrimaryCta.addEventListener('click', (event) => {
            event.preventDefault();
            goTo(1);
            if (history.replaceState) history.replaceState(null, '', '#stepBrand');
        });
    }
    document.addEventListener('click', (event) => {
        const link = event.target.closest('a[href="#stepBrand"]');
        if (!link || link === heroPrimaryCta) return;
        event.preventDefault();
        goTo(1);
        if (history.replaceState) history.replaceState(null, '', '#stepBrand');
    });

    function goTo(step) {
        let activePanel = null;
        Object.keys(panels).forEach((key) => {
            const panel = panels[key];
            if (!panel) return;
            const active = Number(key) === step;
            panel.hidden = !active;
            panel.classList.toggle('is-active', active);
            if (active) {
                activePanel = panel;
                panel.classList.remove('step-enter');
                void panel.offsetWidth;
                panel.classList.add('step-enter');
            }
        });
        steps.forEach((el) => {
            const n = Number(el.dataset.step);
            el.classList.toggle('is-active', n === step);
            el.classList.toggle('is-done', n < step);
        });
        if (step === 2) {
            document.dispatchEvent(
                new CustomEvent('remphone:quiz-brand', {
                    detail: {
                        brand: state.brand || (flowBrand && flowBrand.value) || '',
                        city: state.cityName || '',
                        city_id: state.cityId || '',
                    },
                })
            );
        }
        if (step === 3) {
            syncModelDatalist(state.brand || (flowBrand && flowBrand.value) || '');
            const quizDetail = {
                brand: state.brand || (flowBrand && flowBrand.value) || '',
                problem: state.problem || (flowProblem && flowProblem.value) || '',
                city: state.cityName || '',
                city_id: state.cityId || '',
            };
            syncMessengerLinks(quizDetail);
            document.dispatchEvent(
                new CustomEvent('remphone:quiz-problem', {
                    detail: quizDetail,
                })
            );
            document.documentElement.setAttribute('data-remphone-form-opened', 'true');
            document.dispatchEvent(new CustomEvent('remphone:form-open', { detail: quizDetail }));
        }
        if (activePanel) {
            const heading = activePanel.querySelector('h2');
            activePanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
            window.setTimeout(() => {
                if (!heading) return;
                if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
                heading.focus({ preventScroll: true });
            }, 220);
        }
    }

    applyBrandModelQuery();

    function readFields() {
        const params = new URLSearchParams(window.location.search || '');
        const utm = {};
        ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach((k) => {
            const v = params.get(k);
            if (v) utm[k] = v;
        });
        const cityEl = document.getElementById('flowCity');
        const cityId = (cityEl && cityEl.value) || state.cityId || 'khabarovsk';
        const cityName =
            (cityEl && cityEl.options[cityEl.selectedIndex] && cityEl.options[cityEl.selectedIndex].dataset.name) ||
            (CITY_MAP[cityId] && CITY_MAP[cityId].name) ||
            state.cityName ||
            'Хабаровск';
        return {
            brand: state.brand || (flowBrand && flowBrand.value) || '',
            problem: state.problem || (flowProblem && flowProblem.value) || '',
            part_preference: (flowPartPreference && flowPartPreference.value) || '',
            name: ((document.getElementById('flowName') || {}).value || '').trim(),
            phone: ((document.getElementById('flowPhone') || {}).value || '').trim(),
            model: ((document.getElementById('flowModel') || {}).value || '').trim(),
            city: cityName,
            city_id: cityId,
            comment: ((document.getElementById('flowComment') || {}).value || '').trim(),
            utm,
        };
    }

    function buildMessage(data) {
        const prefMap = { original: 'оригинал', analog: 'аналог' };
        const pref = prefMap[data.part_preference] || data.part_preference || '—';
        return [
            'Заявка на ремонт rem-phone.ru',
            '',
            `Имя: ${data.name || '—'}`,
            `Телефон: ${data.phone || '—'}`,
            `Марка: ${data.brand || '—'}`,
            `Модель: ${data.model || '—'}`,
            `Поломка: ${data.problem || '—'}`,
            `Деталь: ${pref}`,
            `Город: ${data.city || '—'}`,
            `Комментарий: ${data.comment || '—'}`,
        ].join('\n');
    }

    function validateForMessenger(data, requireContacts) {
        if (!data.brand || !data.problem) {
            const step = data.brand ? 2 : 1;
            showError(data.brand ? 'Выберите поломку.' : 'Выберите марку телефона.');
            goTo(step);
            window.requestAnimationFrame(() => {
                const target = document.querySelector(
                    step === 1 ? '#stepBrand .flow-card' : '#stepProblem .flow-card'
                );
                if (target) target.focus();
            });
            return false;
        }
        const phoneDigits = String(data.phone || '').replace(/\D/g, '');
        if (requireContacts && phoneDigits.length < 10) {
            setFieldError('flowPhoneError', 'Проверьте номер: нужно не менее 10 цифр.');
            const target = document.getElementById('flowPhone');
            if (target) {
                target.setAttribute('aria-invalid', 'true');
                target.focus();
            }
            return false;
        }
        const consent = document.getElementById('flowPdConsent');
        if (requireContacts && consent && !consent.checked) {
            setFieldError('flowConsentError', 'Отметьте согласие, чтобы мы могли перезвонить.');
            consent.focus();
            return false;
        }
        return true;
    }

    function renderNearbyPartners() {
        if (nearbyBox) nearbyBox.hidden = true;
        if (nearbyList) nearbyList.innerHTML = '';
    }

    function showSuccess(partners, data) {
        hideError();
        hideFieldErrors();
        syncMessengerLinks(data);
        if (form) form.hidden = true;
        const contactNow = document.getElementById('flowContactNow');
        if (contactNow) contactNow.hidden = true;
        const comparePrices = document.getElementById('flowComparePrices');
        if (comparePrices) comparePrices.hidden = true;
        if (success) {
            success.hidden = false;
            success.classList.add('show');
            success.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        renderNearbyPartners(partners || []);
        if (typeof window.REMPHONE_REACH === 'function') {
            window.REMPHONE_REACH('request-form-submit', {
                brand: (data && data.brand) || '',
                problem: (data && data.problem) || '',
                city: (data && data.city) || '',
                city_id: (data && data.city_id) || '',
            });
        }
        resetRequestId();
    }

    function showError(message) {
        if (!errorBox) {
            console.error(message);
            return;
        }
        errorBox.hidden = false;
        errorBox.textContent = message;
    }

    function hideError() {
        if (errorBox) {
            errorBox.hidden = true;
            errorBox.textContent = '';
        }
        const phone = document.getElementById('flowPhone');
        if (phone) phone.removeAttribute('aria-invalid');
        hideFieldErrors();
    }

    function isRelayConfigured() {
        if (!relayUrl) return false;
        if (/ВСТАВИТЬ|YOUR_|example\.com|localhost/i.test(relayUrl)) return false;
        return /^https?:\/\//i.test(relayUrl);
    }

    function buildLeadBody(data) {
        return {
            name: data.name,
            phone: data.phone,
            brand: data.brand,
            model: data.model || '',
            problem: data.problem,
            part_preference: data.part_preference || '',
            city: data.city || 'Хабаровск',
            city_id: data.city_id || 'khabarovsk',
            comment: data.comment || '',
            source: 'site',
            client_request_id: requestIdFor(data),
            utm: data.utm || {},
            page: typeof location !== 'undefined' ? location.pathname : '',
        };
    }

    async function sendToRelay(data) {
        const body = buildLeadBody(data);
        const relay = window.REMPHONE_SITE_REQUEST;
        if (relay && typeof relay.submitLead === 'function') {
            return relay.submitLead(body);
        }

        if (!isRelayConfigured()) {
            throw new Error('relay_not_configured');
        }

        const controller = typeof AbortController === 'function' ? new AbortController() : null;
        const timeoutId = controller
            ? window.setTimeout(() => controller.abort(), 15000)
            : null;
        let res;
        try {
            res = await fetch(relayUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify(body),
                signal: controller ? controller.signal : undefined,
            });
        } finally {
            if (timeoutId !== null) window.clearTimeout(timeoutId);
        }

        let json = {};
        try {
            json = await res.json();
        } catch (e) {
            json = {};
        }

        if (!res.ok || json.success === false || json.accepted === false) {
            throw new Error(json.message || json.error || ('HTTP ' + res.status));
        }
        return json;
    }

    async function handlePrimarySubmit(event) {
        if (event) event.preventDefault();
        hideError();

        const data = readFields();
        if (!validateForMessenger(data, true)) return;
        if (typeof window.REMPHONE_GA_EVENT === 'function') {
            window.REMPHONE_GA_EVENT('request-form-attempt');
        }

        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.setAttribute('aria-busy', 'true');
            submitBtn.textContent = 'Отправка…';
        }

        try {
            const result = await sendToRelay(data);
            showSuccess(result.partners || [], data);
        } catch (err) {
            console.error('Relay submit failed', err);
            document.dispatchEvent(
                new CustomEvent('remphone:form-error', {
                    detail: {
                        brand: data.brand || '',
                        problem: data.problem || '',
                        city: data.city || '',
                        city_id: data.city_id || '',
                    },
                })
            );
            syncMessengerLinks(data);
            showError(
                'Не удалось отправить автоматически. Позвоните или напишите в Telegram — ответим быстро.'
            );
            const fallback = document.getElementById('flowSubmitFallback');
            if (fallback) fallback.hidden = false;
        } finally {
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.removeAttribute('aria-busy');
                submitBtn.textContent = SUBMIT_LABEL;
            }
        }
    }

    function isMobileFormLayout() {
        return Boolean(window.matchMedia && window.matchMedia('(max-width: 768px)').matches);
    }

    function keyboardInsetPx() {
        const vv = window.visualViewport;
        if (vv && vv.height < window.innerHeight - 80) {
            return Math.max(0, window.innerHeight - (vv.offsetTop + vv.height));
        }
        return Math.round(window.innerHeight * 0.45);
    }

    function viewportBottomEdge() {
        const phone = document.getElementById('flowPhone');
        if (phone && document.activeElement === phone && isMobileFormLayout()) {
            return window.innerHeight - keyboardInsetPx();
        }
        const vv = window.visualViewport;
        if (vv) return vv.offsetTop + vv.height;
        return window.innerHeight;
    }

    function stickyBarOffsetPx() {
        const bar = document.getElementById('stickyMobileBar');
        if (!bar || !bar.classList.contains('is-visible')) return 0;
        const style = window.getComputedStyle(bar);
        if (style.visibility === 'hidden' || style.pointerEvents === 'none') return 0;
        return bar.getBoundingClientRect().height || 0;
    }

    function scrollSubmitAboveKeyboard() {
        if (!isMobileFormLayout()) return;
        const submit = submitBtn || document.getElementById('flowSubmitBtn');
        if (!submit) return;
        const padding = 16 + stickyBarOffsetPx();
        const maxBottom = viewportBottomEdge() - padding;
        const rect = submit.getBoundingClientRect();
        const overflow = rect.bottom - maxBottom;
        if (overflow > 0) {
            window.scrollBy({ top: overflow, left: 0, behavior: 'smooth' });
        }
    }

    function bindMobileKeyboardScroll(input) {
        if (!input) return;
        let viewportListenersBound = false;
        function onViewportChange() {
            scrollSubmitAboveKeyboard();
        }
        function unbindViewportListeners() {
            if (!viewportListenersBound || !window.visualViewport) return;
            window.visualViewport.removeEventListener('resize', onViewportChange);
            window.visualViewport.removeEventListener('scroll', onViewportChange);
            viewportListenersBound = false;
        }
        function bindViewportListeners() {
            if (viewportListenersBound || !window.visualViewport) return;
            window.visualViewport.addEventListener('resize', onViewportChange);
            window.visualViewport.addEventListener('scroll', onViewportChange);
            viewportListenersBound = true;
        }
        function scheduleScroll() {
            scrollSubmitAboveKeyboard();
            window.requestAnimationFrame(scrollSubmitAboveKeyboard);
            window.setTimeout(scrollSubmitAboveKeyboard, 120);
            window.setTimeout(scrollSubmitAboveKeyboard, 320);
        }
        input.addEventListener('focus', () => {
            scheduleScroll();
            bindViewportListeners();
        });
        input.addEventListener('blur', () => {
            window.setTimeout(() => {
                const active = document.activeElement;
                if (active && active.closest && active.closest('#flowRepairForm')) return;
                unbindViewportListeners();
            }, 200);
        });
    }

    bindMobileKeyboardScroll(document.getElementById('flowPhone'));

    const flowPhoneInput = document.getElementById('flowPhone');
    if (flowPhoneInput) {
        flowPhoneInput.addEventListener('input', () => {
            const formatted = formatRuPhone(flowPhoneInput.value);
            if (formatted !== flowPhoneInput.value) {
                flowPhoneInput.value = formatted;
            }
            setFieldError('flowPhoneError', '');
            flowPhoneInput.removeAttribute('aria-invalid');
        });
        flowPhoneInput.addEventListener('blur', () => {
            flowPhoneInput.value = formatRuPhone(flowPhoneInput.value);
        });
    }
    const flowPdConsent = document.getElementById('flowPdConsent');
    if (flowPdConsent) {
        flowPdConsent.addEventListener('change', () => setFieldError('flowConsentError', ''));
    }
    syncMessengerLinks();

    document.querySelectorAll('#stepBrand .flow-card').forEach((card) => {
        card.addEventListener('click', () => {
            document.querySelectorAll('#stepBrand .flow-card').forEach((c) => {
                c.classList.remove('is-selected', 'card-selected');
            });
            card.classList.add('is-selected', 'card-selected');
            const nextBrand = card.dataset.brand || '';
            if (state.brand !== nextBrand) resetRequestId();
            state.brand = nextBrand;
            if (brandLabel) brandLabel.textContent = state.brand;
            if (flowBrand) flowBrand.value = state.brand;
            if (summaryBrand) summaryBrand.textContent = state.brand;
            syncPriceCompareLink();
            syncModelDatalist(state.brand);
            const flowModel = document.getElementById('flowModel');
            if (flowModel) flowModel.value = '';
            setTimeout(() => goTo(2), 180);
        });
    });

    document.querySelectorAll('#stepProblem .flow-card').forEach((card) => {
        card.addEventListener('click', () => {
            document.querySelectorAll('#stepProblem .flow-card').forEach((c) => {
                c.classList.remove('is-selected', 'card-selected');
            });
            card.classList.add('is-selected', 'card-selected');
            const nextProblem = card.dataset.problem || '';
            if (state.problem !== nextProblem) resetRequestId();
            state.problem = nextProblem;
            if (flowProblem) flowProblem.value = state.problem;
            if (summaryProblem) summaryProblem.textContent = state.problem;
            syncPriceCompareLink();
            setTimeout(() => goTo(3), 180);
        });
    });

    function bindRovingRadios(grid) {
        if (!grid) return;
        grid.setAttribute('role', 'radiogroup');
        function cards() {
            return Array.prototype.filter.call(grid.querySelectorAll('.flow-card'), function (card) {
                return card.offsetParent !== null;
            });
        }
        function sync() {
            const list = cards();
            const hasSelected = list.some((card) => card.classList.contains('is-selected'));
            list.forEach((card, index) => {
                const selected = card.classList.contains('is-selected');
                card.setAttribute('role', 'radio');
                card.setAttribute('aria-checked', selected ? 'true' : 'false');
                card.tabIndex = selected || (!hasSelected && index === 0) ? 0 : -1;
            });
        }
        grid.addEventListener('keydown', (event) => {
            const list = cards();
            const index = list.indexOf(document.activeElement);
            if (index < 0) return;
            let next = index;
            if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % list.length;
            else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + list.length) % list.length;
            else if (event.key === 'Home') next = 0;
            else if (event.key === 'End') next = list.length - 1;
            else return;
            event.preventDefault();
            list[next].focus();
            sync();
        });
        grid.addEventListener('click', sync);
        sync();
    }
    bindRovingRadios(document.getElementById('brandsGrid') || document.querySelector('#stepBrand .flow-grid'));
    bindRovingRadios(document.querySelector('#stepProblem .flow-grid'));

    const backBrand = document.getElementById('backToBrand');
    if (backBrand) backBrand.addEventListener('click', () => goTo(1));

    const backProblem = document.getElementById('backToProblem');
    if (backProblem) {
        backProblem.addEventListener('click', () => {
            document.dispatchEvent(
                new CustomEvent('remphone:quiz-back', {
                    detail: {
                        from_step: 3,
                        to_step: 2,
                        brand: state.brand || (flowBrand && flowBrand.value) || '',
                        problem: state.problem || (flowProblem && flowProblem.value) || '',
                        city: state.cityName || '',
                        city_id: state.cityId || '',
                    },
                })
            );
            goTo(2);
        });
    }

    const actions = document.getElementById('flowActions');
    if (actions) {
        actions.addEventListener('click', (event) => {
            const btn = event.target.closest('[data-action]');
            if (!btn) return;

            const action = btn.dataset.action;
            const data = readFields();
            const needContacts = action !== 'call';
            if (!validateForMessenger(data, needContacts)) return;

            const text = buildMessage(data);

            if (action === 'call') {
                window.location.href = `tel:${phoneTel}`;
                return;
            }
            if (action === 'whatsapp') {
                window.open(whatsappHref(text), '_blank', 'noopener');
                return;
            }
            if (action === 'telegram') {
                window.open(telegramHref('site'), '_blank', 'noopener');
            }
        });
    }

    if (form) {
        form.addEventListener('submit', handlePrimarySubmit);
    }

    const comparePricesLink = document.getElementById('flowComparePrices');
    if (comparePricesLink) {
        comparePricesLink.addEventListener('click', () => {
            const data = readFields();
            document.dispatchEvent(
                new CustomEvent('remphone:price-models', {
                    detail: {
                        brand: data.brand || '',
                        problem: data.problem || '',
                        city: data.city || '',
                        city_id: data.city_id || '',
                        source: 'flowComparePrices',
                    },
                })
            );
        });
    }

    function isDesktopViewport() {
        return window.matchMedia('(min-width: 900px)').matches;
    }

    function copyPhoneDisplay() {
        const text = phoneDisplay;
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            return navigator.clipboard.writeText(text).catch(function () {
                fallbackCopyPhone(text);
            });
        }
        fallbackCopyPhone(text);
        return Promise.resolve();
    }

    function fallbackCopyPhone(text) {
        const input = document.createElement('input');
        input.value = text;
        input.setAttribute('readonly', '');
        input.style.position = 'fixed';
        input.style.left = '-9999px';
        document.body.appendChild(input);
        input.select();
        try {
            document.execCommand('copy');
        } catch (err) {}
        input.remove();
    }

    function showCopiedPhone(anchor) {
        let note = document.getElementById('flowCallCopied');
        if (!note) {
            note = document.createElement('p');
            note.id = 'flowCallCopied';
            note.className = 'flow-call-copied';
            note.setAttribute('role', 'status');
        }
        note.hidden = false;
        note.textContent = phoneDisplay + ' — номер скопирован, наберите с телефона';
        const host = (anchor && anchor.closest('.flow-contact-now, .form-success, .flow-cta-stack')) || root;
        if (note.parentNode !== host) host.appendChild(note);
    }

    root.addEventListener('click', function (event) {
        const link = event.target.closest('a[href^="tel:"]');
        if (!link || !root.contains(link)) return;
        if (!isDesktopViewport()) return;
        event.preventDefault();
        copyPhoneDisplay().then(function () {
            showCopiedPhone(link);
        });
    });
    [document.getElementById('flowModel'), flowPartPreference].forEach((field) => {
        if (field) field.addEventListener('change', resetRequestId);
    });

    const restart = document.getElementById('flowRestart');
    if (restart) {
        restart.addEventListener('click', () => {
            resetRequestId();
            state.brand = '';
            state.problem = '';
            document.querySelectorAll('.flow-card.is-selected, .flow-card.card-selected').forEach((c) => {
                c.classList.remove('is-selected', 'card-selected');
            });
            if (form) {
                form.reset();
                form.hidden = false;
                setCity(state.cityId, true);
            }
            const contactNow = document.getElementById('flowContactNow');
            if (contactNow) contactNow.hidden = false;
            const comparePrices = document.getElementById('flowComparePrices');
            if (comparePrices) comparePrices.hidden = false;
            const copied = document.getElementById('flowCallCopied');
            if (copied) {
                copied.hidden = true;
                copied.textContent = '';
            }
            if (success) {
                success.hidden = true;
                success.classList.remove('show');
            }
            hideError();
            if (flowBrand) flowBrand.value = '';
            if (flowProblem) flowProblem.value = '';
            if (flowPartPreference) flowPartPreference.value = '';
            syncModelDatalist('');
            goTo(1);
        });
    }

    window.REMPHONE_APPLY_DISPLAY_PREFERENCE = function (opts) {
        opts = opts || {};
        const brand = opts.brand || '';
        const preference = opts.part_preference || '';
        const problem = opts.problem || 'Разбит экран';
        resetRequestId();

        state.brand = brand;
        state.problem = problem;
        if (flowBrand) flowBrand.value = brand;
        if (flowProblem) flowProblem.value = problem;
        if (flowPartPreference) flowPartPreference.value = preference;
        if (brandLabel) brandLabel.textContent = brand;
        if (summaryBrand) summaryBrand.textContent = brand || '—';
        if (summaryProblem) summaryProblem.textContent = problem || '—';
        syncPriceCompareLink();

        document.querySelectorAll('#stepBrand .flow-card').forEach((c) => {
            const on = (c.dataset.brand || '') === brand;
            c.classList.toggle('is-selected', on);
            c.classList.toggle('card-selected', on);
        });
        document.querySelectorAll('#stepProblem .flow-card').forEach((c) => {
            const on = (c.dataset.problem || '') === problem;
            c.classList.toggle('is-selected', on);
            c.classList.toggle('card-selected', on);
        });
        syncModelDatalist(brand);

        if (form) {
            form.hidden = false;
            form.classList.remove('show');
        }
        const contactNow = document.getElementById('flowContactNow');
        if (contactNow) contactNow.hidden = false;
        const comparePrices = document.getElementById('flowComparePrices');
        if (comparePrices) comparePrices.hidden = false;
        if (success) {
            success.hidden = true;
            success.classList.remove('show');
        }
        hideError();
        goTo(3);
    };
})();

/* ——— Lightweight visual helpers ——— */
(function () {
    if (window.__REMPHONE_VISUAL__) return;
    window.__REMPHONE_VISUAL__ = true;

    function lazyBelowFoldImages() {
        document.querySelectorAll('img:not([loading])').forEach(function (img, index) {
            if (index > 1) img.loading = 'lazy';
            img.decoding = 'async';
        });
    }

    function ensureViewportFit() {
        var meta = document.querySelector('meta[name="viewport"]');
        if (!meta) return;
        var content = meta.getAttribute('content') || '';
        if (content.indexOf('viewport-fit') === -1) {
            meta.setAttribute('content', content.replace(/\s+$/, '') + ', viewport-fit=cover');
        }
    }

    ensureViewportFit();
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', lazyBelowFoldImages);
    } else {
        lazyBelowFoldImages();
    }
})();
