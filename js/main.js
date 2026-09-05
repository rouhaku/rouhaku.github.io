document.addEventListener('DOMContentLoaded', () => {
    // Static HTML and links remain usable if the dictionary cannot load.
    if (typeof TRANSLATIONS === 'undefined') return;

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
    const LOCALE_LOOKUP = {};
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
            // Fallback chain: Selected Lang -> English -> Japanese (final safety)
            const translation = t[key] || TRANSLATIONS['en'][key] || TRANSLATIONS['ja'][key];
            if (translation) {
                el.textContent = translation;
            }
        });

        // Set Document Title and Meta Description.
        // Same fallback chain as the elements above: without it, a locale that
        // omits one of these keys keeps the Japanese text written into
        // index.html. en-AU/en-CA/en-GB carry no page_title, and only en and ja
        // carry a meta_description.
        const pageTitle = t['page_title'] || TRANSLATIONS['en']['page_title'] || TRANSLATIONS['ja']['page_title'];
        if (pageTitle) document.title = pageTitle;
        const descriptionMeta = document.querySelector('meta[name="description"]');
        const description = t['meta_description'] || TRANSLATIONS['en']['meta_description'] || TRANSLATIONS['ja']['meta_description'];
        if (descriptionMeta && description) {
            descriptionMeta.setAttribute('content', description);
        }

        // RTL Support (ar = Arabic, he = Hebrew, ur = Urdu)
        const isRTL = ['ar', 'he', 'ur'].includes(lang.split('-')[0]);
        document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
        document.documentElement.lang = lang;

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

    const currentLang = getLanguage();
    applyTranslations(currentLang);
    applyStoreLinks(currentLang);
});
