document.addEventListener('DOMContentLoaded', () => {
    // Static HTML and links remain usable if the dictionary cannot load.
    if (typeof TRANSLATIONS === 'undefined' || !TRANSLATIONS.en) return;

    // --- i18n Logic ---

    // Locale codes browsers report that have no dictionary of their own.
    // Without these, zh-CN/zh-TW/zh-HK/zh-SG never reach the zh-Hans/zh-Hant
    // dictionaries that do exist, and fall all the way back to English.
    const LANG_ALIASES = {
        'zh': 'zh-Hans',
        'zh-CN': 'zh-Hans',
        'zh-SG': 'zh-Hans',
        'zh-HK': 'zh-Hant',
        'zh-TW': 'zh-Hant',
        'no': 'nb',
        'nn': 'nb',
        // Latin American Spanish. es itself is European Spanish (vídeo,
        // Política de privacidad), so region tags that resolveLanguage would
        // otherwise truncate to es are routed to es-MX instead.
        'es-419': 'es-MX',
        'es-AR': 'es-MX',
        'es-BO': 'es-MX',
        'es-CL': 'es-MX',
        'es-CO': 'es-MX',
        'es-CR': 'es-MX',
        'es-CU': 'es-MX',
        'es-DO': 'es-MX',
        'es-EC': 'es-MX',
        'es-GT': 'es-MX',
        'es-HN': 'es-MX',
        'es-NI': 'es-MX',
        'es-PA': 'es-MX',
        'es-PE': 'es-MX',
        'es-PR': 'es-MX',
        'es-PY': 'es-MX',
        'es-SV': 'es-MX',
        'es-US': 'es-MX',
        'es-UY': 'es-MX',
        'es-VE': 'es-MX',
        'pt-PT': 'pt'
    };

    // Case-insensitive index of everything resolvable, built once after
    // translations.js has finished generating its stubs. A real dictionary
    // always wins over an alias, so adding e.g. a "zh" dictionary later
    // silently takes precedence rather than being shadowed by the alias.
    const LOCALE_LOOKUP = Object.create(null);
    Object.keys(TRANSLATIONS).forEach(key => {
        LOCALE_LOOKUP[key.toLowerCase()] = key;
    });
    Object.keys(LANG_ALIASES).forEach(alias => {
        const key = alias.toLowerCase();
        const target = LANG_ALIASES[alias];
        if (TRANSLATIONS[target] && !LOCALE_LOOKUP[key]) LOCALE_LOOKUP[key] = target;
    });

    // Resolve a BCP-47 tag to a key that exists in TRANSLATIONS: try the whole
    // tag, then drop one subtag at a time. This reaches zh-Hans from
    // zh-Hans-CN and en from en-NZ, where splitting on the first hyphen would
    // land on the non-existent "zh" / lose the region entirely.
    const resolveLanguage = (tag) => {
        if (!tag) return null;
        const parts = String(tag).toLowerCase().split('-');
        while (parts.length) {
            const hit = LOCALE_LOOKUP[parts.join('-')];
            if (hit) return hit;
            parts.pop();
        }
        return null;
    };

    const getLanguage = () => {
        const params = new URLSearchParams(window.location.search);
        // ?lang= goes through the same resolver, so ?lang=zh-CN is testable.
        const fromQuery = resolveLanguage(params.get('lang'));
        if (fromQuery) return fromQuery;

        return resolveLanguage(navigator.language || navigator.userLanguage) || 'en';
    };

    const applyTranslations = (lang) => {
        const t = TRANSLATIONS[lang] || TRANSLATIONS['en'];
        
        // Translate regular textual elements
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            // Missing strings fall back to English, matching the static HTML.
            const translation = t[key] || TRANSLATIONS['en'][key];
            if (translation) {
                el.textContent = translation;
            }
        });

        // Set Document Title and Meta Description.
        // Regional dictionaries may omit these keys; English remains the
        // fallback for the page metadata as well as the visible text.
        const pageTitle = t['page_title'] || TRANSLATIONS['en']['page_title'];
        if (pageTitle) document.title = pageTitle;
        const descriptionMeta = document.querySelector('meta[name="description"]');
        const description = t['meta_description'] || TRANSLATIONS['en']['meta_description'];
        if (descriptionMeta && description) {
            descriptionMeta.setAttribute('content', description);
        }

        // RTL Support (ar = Arabic, he = Hebrew, ur = Urdu)
        const isRTL = ['ar', 'he', 'ur'].includes(lang.split('-')[0]);
        document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
        document.documentElement.lang = lang;

    };

    const applyReleaseDates = (lang) => {
        // Match the regions named in the selector; other keys are Intl locales.
        const locale = {en: 'en-US', pt: 'pt-PT'}[lang] || lang;
        let formatter;
        try {
            if (typeof Intl !== 'undefined' && typeof Intl.DateTimeFormat === 'function'
                && Intl.DateTimeFormat.supportedLocalesOf([locale]).length) {
                formatter = new Intl.DateTimeFormat(locale, {
                    year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'UTC'
                });
            }
        }
        catch (_) { /* ISO dates remain readable without locale support. */ }

        document.querySelectorAll('.version-info time[datetime]').forEach(element => {
            const isoDate = element.getAttribute('datetime');
            element.textContent = isoDate;
            element.dir = 'ltr';
            try {
                if (formatter) {
                    // These are calendar dates, not instants in the visitor's zone.
                    element.textContent = formatter.format(new Date(`${isoDate}T00:00:00Z`));
                    element.dir = 'auto';
                }
            }
            catch (_) { /* Keep this date's ISO fallback if formatting fails. */ }
        });
    };

    // Select a storefront that supports the page language. Country codes and
    // language codes differ (for example no / nb and in / or).
    // The web language is a preference; Apple controls native Store behavior.
    const APP_STORE_COUNTRIES = {
        'ar': 'sa',
        'bn': 'in',
        'ca': 'es',
        'cs': 'cz',
        'da': 'dk',
        'de': 'de',
        'el': 'gr',
        'en': 'us',
        'en-AU': 'au',
        'en-CA': 'ca',
        'en-GB': 'gb',
        'es': 'es',
        'es-MX': 'mx',
        'fi': 'fi',
        'fr': 'fr',
        'fr-CA': 'ca',
        'gu': 'in',
        'he': 'il',
        'hi': 'in',
        'hr': 'hr',
        'hu': 'hu',
        'id': 'id',
        'it': 'it',
        'ja': 'jp',
        'kn': 'in',
        'ko': 'kr',
        'ml': 'in',
        'mr': 'in',
        'ms': 'my',
        'nb': 'no',
        'nl': 'nl',
        'or': 'in',
        'pa': 'in',
        'pl': 'pl',
        'pt': 'pt',
        'pt-BR': 'br',
        'ro': 'ro',
        'ru': 'ru',
        'sk': 'sk',
        'sl': 'si',
        'sv': 'se',
        'ta': 'in',
        'te': 'in',
        'th': 'th',
        'tr': 'tr',
        'uk': 'ua',
        'ur': 'pk',
        'vi': 'vn',
        'zh-Hans': 'cn',
        'zh-Hant': 'tw'
    };
    const APP_STORE_IDS = {
        videncobox: '6756685145',
        packetloss: '6749448167'
    };
    // PacketLoss fastlane/metadata contains 39 localized product descriptions.
    // Store chrome can render more languages than the app metadata supports.
    const PACKETLOSS_STORE_LANGUAGES = new Set([
        'ar', 'ca', 'cs', 'da', 'de', 'el', 'en', 'en-AU', 'en-CA', 'en-GB',
        'es', 'es-MX', 'fi', 'fr', 'fr-CA', 'he', 'hi', 'hr', 'hu', 'id',
        'it', 'ja', 'ko', 'ms', 'nl', 'nb', 'pl', 'pt', 'pt-BR', 'ro',
        'ru', 'sk', 'sv', 'th', 'tr', 'uk', 'vi', 'zh-Hans', 'zh-Hant'
    ]);
    const applyStoreLinks = (lang) => {
        document.querySelectorAll('[data-app-store]').forEach(link => {
            const appId = APP_STORE_IDS[link.dataset.appStore];
            if (!appId) return;
            const usesEnglish = link.dataset.appStore === 'packetloss' && !PACKETLOSS_STORE_LANGUAGES.has(lang);
            const storeLang = usesEnglish ? 'en' : lang;
            const country = APP_STORE_COUNTRIES[storeLang];
            if (!country) return;
            const url = new URL(`https://apps.apple.com/${country}/app/id${appId}`);
            url.searchParams.set('l', storeLang);
            link.href = url.href;

            // Tell visitors when the destination product description is English.
            const languageNote = link.querySelector('[data-store-language]');
            if (languageNote) {
                let englishName = 'English';
                if (usesEnglish && typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function') {
                    try {
                        if (Intl.DisplayNames.supportedLocalesOf([lang]).length) {
                            englishName = new Intl.DisplayNames([lang], {type: 'language', fallback: 'none'}).of('en') || 'English';
                        }
                    }
                    catch (_) { /* Keep the English autonym on older browsers. */ }
                }
                languageNote.textContent = usesEnglish ? ` (${englishName})` : '';
                languageNote.lang = englishName === 'English' ? 'en' : lang;
                languageNote.hidden = !usesEnglish;
            }
        });
    };

    // Explicit English names and autonyms make the alphabetical order clear
    // without depending on Intl.DisplayNames locale coverage.
    const LANGUAGE_NAMES = {
        "ar": {"english": "Arabic", "native": "العربية"},
        "bn": {"english": "Bengali", "native": "বাংলা"},
        "ca": {"english": "Catalan", "native": "Català"},
        "cs": {"english": "Czech", "native": "Čeština"},
        "da": {"english": "Danish", "native": "Dansk"},
        "de": {"english": "German", "native": "Deutsch"},
        "el": {"english": "Greek", "native": "Ελληνικά"},
        "en": {"english": "English (United States)", "native": ""},
        "en-AU": {"english": "English (Australia)", "native": ""},
        "en-CA": {"english": "English (Canada)", "native": ""},
        "en-GB": {"english": "English (United Kingdom)", "native": ""},
        "es": {"english": "Spanish, Spain", "native": "Español"},
        "es-MX": {"english": "Spanish, Mexico", "native": "Español"},
        "fi": {"english": "Finnish", "native": "Suomi"},
        "fr": {"english": "French, France", "native": "Français"},
        "fr-CA": {"english": "French, Canada", "native": "Français"},
        "gu": {"english": "Gujarati", "native": "ગુજરાતી"},
        "he": {"english": "Hebrew", "native": "עברית"},
        "hi": {"english": "Hindi", "native": "हिन्दी"},
        "hr": {"english": "Croatian", "native": "Hrvatski"},
        "hu": {"english": "Hungarian", "native": "Magyar"},
        "id": {"english": "Indonesian", "native": "Bahasa Indonesia"},
        "it": {"english": "Italian", "native": "Italiano"},
        "ja": {"english": "Japanese", "native": "日本語"},
        "kn": {"english": "Kannada", "native": "ಕನ್ನಡ"},
        "ko": {"english": "Korean", "native": "한국어"},
        "ml": {"english": "Malayalam", "native": "മലയാളം"},
        "mr": {"english": "Marathi", "native": "मराठी"},
        "ms": {"english": "Malay", "native": "Bahasa Melayu"},
        "nb": {"english": "Norwegian Bokmål", "native": "Norsk bokmål"},
        "nl": {"english": "Dutch", "native": "Nederlands"},
        "or": {"english": "Odia", "native": "ଓଡ଼ିଆ"},
        "pa": {"english": "Punjabi", "native": "ਪੰਜਾਬੀ"},
        "pl": {"english": "Polish", "native": "Polski"},
        "pt": {"english": "Portuguese, Portugal", "native": "Português"},
        "pt-BR": {"english": "Portuguese, Brazil", "native": "Português"},
        "ro": {"english": "Romanian", "native": "Română"},
        "ru": {"english": "Russian", "native": "Русский"},
        "sk": {"english": "Slovak", "native": "Slovenčina"},
        "sl": {"english": "Slovenian", "native": "Slovenščina"},
        "sv": {"english": "Swedish", "native": "Svenska"},
        "ta": {"english": "Tamil", "native": "தமிழ்"},
        "te": {"english": "Telugu", "native": "తెలుగు"},
        "th": {"english": "Thai", "native": "ไทย"},
        "tr": {"english": "Turkish", "native": "Türkçe"},
        "uk": {"english": "Ukrainian", "native": "Українська"},
        "ur": {"english": "Urdu", "native": "اردو"},
        "vi": {"english": "Vietnamese", "native": "Tiếng Việt"},
        "zh-Hans": {"english": "Chinese, Simplified", "native": "简体中文"},
        "zh-Hant": {"english": "Chinese, Traditional", "native": "繁體中文"}
    };
    const languageSelect = document.getElementById('language-select');
    const languageSwitcher = document.querySelector('.language-switcher');
    const applyLanguage = (lang) => {
        applyTranslations(lang);
        applyStoreLinks(lang);
        applyReleaseDates(lang);
        if (languageSelect) languageSelect.value = lang;
    };

    // Keep the last complete render so a failed update cannot mix languages.
    // Restoration uses saved DOM values, without running the dictionary again.
    const captureState = () => ({
        texts: Array.from(document.querySelectorAll('[data-i18n]'), element => ({element, text: element.textContent})),
        dates: Array.from(document.querySelectorAll('.version-info time[datetime]'), element => ({element, text: element.textContent, dir: element.dir})),
        title: document.title,
        description: document.querySelector('meta[name="description"]')?.getAttribute('content'),
        lang: document.documentElement.lang,
        dir: document.documentElement.dir,
        links: Array.from(document.querySelectorAll('[data-app-store]'), element => {
            const note = element.querySelector('[data-store-language]');
            return {element, href: element.getAttribute('href'), note,
                noteText: note?.textContent, noteLang: note?.lang, noteHidden: note?.hidden};
        }),
        selection: languageSelect?.value,
        url: window.location.href,
        historyState: window.history.state
    });
    const restoreState = (state, restoreURL = true) => {
        state.texts.forEach(({element, text}) => { element.textContent = text; });
        state.dates.forEach(({element, text, dir}) => { element.textContent = text; element.dir = dir; });
        document.title = state.title;
        const descriptionMeta = document.querySelector('meta[name="description"]');
        if (descriptionMeta && state.description !== undefined) descriptionMeta.setAttribute('content', state.description);
        document.documentElement.lang = state.lang;
        document.documentElement.dir = state.dir;
        state.links.forEach(({element, href, note, noteText, noteLang, noteHidden}) => {
            element.setAttribute('href', href);
            if (note) {
                note.textContent = noteText;
                note.lang = noteLang;
                note.hidden = noteHidden;
            }
        });
        if (languageSelect) languageSelect.value = state.selection;
        if (restoreURL && window.location.href !== state.url) {
            window.history.replaceState(state.historyState, '', state.url);
        }
    };
    const hideLanguageSwitcher = () => {
        if (languageSelect) languageSelect.disabled = true;
        if (languageSwitcher) languageSwitcher.hidden = true;
    };
    const recoverState = (state, restoreURL = true) => {
        try { restoreState(state, restoreURL); }
        catch (_) { hideLanguageSwitcher(); }
    };

    let initialState;
    let currentState;
    try {
        initialState = captureState();
        if (languageSelect && languageSwitcher) {
            Object.entries(LANGUAGE_NAMES)
                .sort(([, a], [, b]) => a.english.localeCompare(b.english, 'en'))
                .forEach(([locale, name]) => {
                    if (!TRANSLATIONS[locale]) return;
                    const option = document.createElement('option');
                    option.value = locale;
                    option.textContent = name.native ? `${name.english} (${name.native})` : name.english;
                    option.lang = 'en';
                    option.dir = 'ltr';
                    languageSelect.appendChild(option);
                });
        }
        applyLanguage(getLanguage());
        currentState = captureState();
    }
    catch (_) {
        if (initialState) recoverState(initialState, false);
        hideLanguageSwitcher();
        return;
    }

    // Expose the control only after the dictionary and initial render succeed.
    if (languageSelect && languageSwitcher) {
        languageSelect.addEventListener('change', () => {
            // The native select has already changed; keep its last successful
            // value while preserving any intervening query/hash navigation.
            const previousState = {...currentState, url: window.location.href, historyState: window.history.state};
            try {
                const lang = resolveLanguage(languageSelect.value) || 'en';
                applyLanguage(lang);
                const url = new URL(window.location.href);
                url.searchParams.set('lang', lang);
                window.history.replaceState(window.history.state, '', url.href);
                currentState = captureState();
            }
            catch (_) { recoverState(previousState); }
        });
        languageSelect.disabled = false;
        languageSwitcher.hidden = false;
    }

    // Back/forward within this document can restore a different lang query.
    window.addEventListener('popstate', () => {
        try {
            applyLanguage(getLanguage());
            currentState = captureState();
        }
        catch (_) { recoverState(currentState); }
    });
});
