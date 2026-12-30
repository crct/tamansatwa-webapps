/**
 * TAMANSATWA — Namelix-inspired Deterministic Brand Wordmark Cover
 * 16 curated typography families + 14 minimalist subtle-gradient palettes
 * for PetSpots that do not yet have an uploaded real photo.
 */
(function (global) {
    'use strict';

    var FONTS_HREF =
        'https://fonts.googleapis.com/css2?' +
        'family=Abril+Fatface&' +
        'family=Anton&' +
        'family=Bebas+Neue&' +
        'family=Bree+Serif&' +
        'family=Cinzel:wght@500;700&' +
        'family=Cormorant+Garamond:ital,wght@0,500;0,700;1,600&' +
        'family=Fredoka:wght@500;700&' +
        'family=Josefin+Sans:wght@300;600;700&' +
        'family=Lobster&' +
        'family=Oswald:wght@500;700&' +
        'family=Outfit:wght@400;700;800&' +
        'family=Pacifico&' +
        'family=Playfair+Display:ital,wght@0,600;0,700;1,600&' +
        'family=Quicksand:wght@600;700&' +
        'family=Righteous&' +
        'family=Space+Grotesk:wght@400;700&' +
        'family=Syne:wght@700;800&' +
        'family=Unbounded:wght@500;700&' +
        'display=swap';

    function ensureBrandFontsLoaded() {
        if (typeof document === 'undefined') return;
        if (document.getElementById('ts-namelix-fonts')) return;
        var link = document.createElement('link');
        link.id = 'ts-namelix-fonts';
        link.rel = 'stylesheet';
        link.href = FONTS_HREF;
        document.head.appendChild(link);
    }

    // 14 minimalist palettes with subtle linear gradients
    var PALETTES = [
        { id: 'obsidian-gold', bg: 'linear-gradient(140deg, #1a1d24 0%, #101217 100%)', solid: '#15171c', c1: '#cbb289', c2: '#ffffff', tone: 'dark' },
        { id: 'pitch-amber', bg: 'linear-gradient(145deg, #141418 0%, #09090c 100%)', solid: '#0c0c0f', c1: '#d4af37', c2: '#f3d87d', tone: 'dark' },
        { id: 'emerald-fresh', bg: 'linear-gradient(135deg, #27c270 0%, #1a9b56 100%)', solid: '#22b567', c1: '#ffffff', c2: '#0a331d', tone: 'vibrant' },
        { id: 'forest-slate', bg: 'linear-gradient(140deg, #2d3e38 0%, #1d2925 100%)', solid: '#25342f', c1: '#f2f7f4', c2: '#86efac', tone: 'dark' },
        { id: 'marigold-warm', bg: 'linear-gradient(135deg, #f8bc26 0%, #e49c0c 100%)', solid: '#f0ae18', c1: '#fffef8', c2: '#2d1f04', tone: 'vibrant' },
        { id: 'espresso-gold', bg: 'linear-gradient(140deg, #32240c 0%, #1d1404 100%)', solid: '#271c07', c1: '#f3ba32', c2: '#c98e2c', tone: 'dark' },
        { id: 'indigo-violet', bg: 'linear-gradient(140deg, #301f4d 0%, #1c1030 100%)', solid: '#25173d', c1: '#b2a4d8', c2: '#ffffff', tone: 'dark' },
        { id: 'sand-editorial', bg: 'linear-gradient(140deg, #ede8de 0%, #dcd4c5 100%)', solid: '#e6e0d4', c1: '#171614', c2: '#5c5548', tone: 'light' },
        { id: 'sky-breeze', bg: 'linear-gradient(135deg, #95cdd6 0%, #72b1bc 100%)', solid: '#86c1cb', c1: '#ffffff', c2: '#13373e', tone: 'light' },
        { id: 'sage-stone', bg: 'linear-gradient(140deg, #dfe2d8 0%, #c9cec0 100%)', solid: '#d6d9cd', c1: '#2b2622', c2: '#1d6f46', tone: 'light' },
        { id: 'charcoal-clean', bg: 'linear-gradient(145deg, #34373d 0%, #222428 100%)', solid: '#2b2d31', c1: '#ffffff', c2: '#a4abb8', tone: 'dark' },
        { id: 'ivory-teal', bg: 'linear-gradient(140deg, #f8fafb 0%, #e9eef2 100%)', solid: '#f3f5f7', c1: '#35799e', c2: '#2eb872', tone: 'light' },
        { id: 'midnight-mint', bg: 'linear-gradient(140deg, #13312c 0%, #091a17 100%)', solid: '#0e2420', c1: '#34d399', c2: '#ecfdf5', tone: 'dark' },
        { id: 'terracotta-warm', bg: 'linear-gradient(140deg, #9b4332 0%, #732d20 100%)', solid: '#8a392a', c1: '#fdf2e9', c2: '#fcd34d', tone: 'dark' }
    ];

    // 16 distinct font families (18 expressive brand styles)
    var TYPO_STYLES = [
        { id: 'outfit-dual', font: "'Outfit', sans-serif", w1: 400, w2: 800, transform: 'none', italic: false, tracking: '-0.02em', mode: 'inline-or-stack' },
        { id: 'playfair-classic', font: "'Playfair Display', Georgia, serif", w1: 600, w2: 700, transform: 'none', italic: false, tracking: '0.01em', mode: 'stack' },
        { id: 'playfair-italic', font: "'Playfair Display', Georgia, serif", w1: 600, w2: 700, transform: 'none', italic: true, tracking: '0.01em', mode: 'inline-or-stack' },
        { id: 'cinzel-luxury', font: "'Cinzel', Georgia, serif", w1: 500, w2: 700, transform: 'uppercase', italic: false, tracking: '0.09em', mode: 'stack' },
        { id: 'abril-iconic', font: "'Abril Fatface', Georgia, serif", w1: 400, w2: 400, transform: 'none', italic: false, tracking: '0.01em', mode: 'stack' },
        { id: 'cormorant-boutique', font: "'Cormorant Garamond', Georgia, serif", w1: 500, w2: 700, transform: 'none', italic: true, tracking: '0.02em', mode: 'stack' },
        { id: 'fredoka-playful', font: "'Fredoka', sans-serif", w1: 500, w2: 700, transform: 'none', italic: false, tracking: '0em', mode: 'inline-or-stack' },
        { id: 'pacifico-script', font: "'Pacifico', cursive", w1: 400, w2: 400, transform: 'none', italic: false, tracking: '0.01em', mode: 'stack', scale: 0.92 },
        { id: 'lobster-retro', font: "'Lobster', cursive", w1: 400, w2: 400, transform: 'none', italic: false, tracking: '0.01em', mode: 'stack', scale: 0.96 },
        { id: 'bebas-poster', font: "'Bebas Neue', sans-serif", w1: 400, w2: 400, transform: 'uppercase', italic: false, tracking: '0.08em', mode: 'stack', scale: 1.15 },
        { id: 'anton-impact', font: "'Anton', sans-serif", w1: 400, w2: 400, transform: 'uppercase', italic: false, tracking: '0.03em', mode: 'stack', scale: 1.04 },
        { id: 'oswald-condensed', font: "'Oswald', sans-serif", w1: 500, w2: 700, transform: 'uppercase', italic: false, tracking: '0.06em', mode: 'stack' },
        { id: 'unbounded-wide', font: "'Unbounded', sans-serif", w1: 500, w2: 700, transform: 'none', italic: false, tracking: '-0.02em', mode: 'stack', scale: 0.84 },
        { id: 'righteous-retro', font: "'Righteous', sans-serif", w1: 400, w2: 400, transform: 'none', italic: false, tracking: '0.02em', mode: 'inline-or-stack', scale: 0.95 },
        { id: 'josefin-minimal', font: "'Josefin Sans', sans-serif", w1: 300, w2: 700, transform: 'uppercase', italic: false, tracking: '0.14em', mode: 'stack', scale: 0.88 },
        { id: 'space-sleek', font: "'Space Grotesk', sans-serif", w1: 400, w2: 700, transform: 'none', italic: false, tracking: '-0.03em', mode: 'inline-or-stack' },
        { id: 'quicksand-soft', font: "'Quicksand', sans-serif", w1: 600, w2: 700, transform: 'lowercase', italic: false, tracking: '0.01em', mode: 'inline-or-stack' },
        { id: 'bree-warm', font: "'Bree Serif', Georgia, serif", w1: 400, w2: 400, transform: 'none', italic: false, tracking: '0em', mode: 'inline-or-stack' },
        { id: 'syne-bold', font: "'Syne', sans-serif", w1: 700, w2: 800, transform: 'uppercase', italic: false, tracking: '0.02em', mode: 'stack', scale: 0.88 }
    ];

    function escapeHtml(text) {
        return String(text || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function hashString(str) {
        var h = 2166136261;
        var s = String(str || 'petspot');
        for (var i = 0; i < s.length; i++) {
            h ^= s.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return h >>> 0;
    }

    function needsBrandCover(imageUrl, item) {
        var url = String(imageUrl || '').trim();
        if (!url) return true;
        var lower = url.toLowerCase();
        if (
            lower.indexOf('/v1/uploads/') === 0 ||
            lower.indexOf('/uploads/') === 0 ||
            lower.indexOf('http://') === 0 ||
            lower.indexOf('https://') === 0 ||
            lower.indexOf('data:') === 0
        ) {
            return false;
        }
        var nameLower = String((item && (item.title || item.name)) || '').toLowerCase();
        var rawId = String((item && (item.rawId || item.id)) || '').toLowerCase();
        // Dedicated non-placeholder brand/spot photos
        var uniqueSpotAssets = [
            'images/petspot-salon.png',
            'images/petspot-salon-3.png',
            'images/petspot-park-2.png',
            'images/petspot-park-3.png',
            'images/petspot-cafe-2.png',
            'images/petspot-cafe-3.png'
        ];
        if (rawId.indexOf('esri_') !== 0 && uniqueSpotAssets.indexOf(lower) !== -1) {
            return false;
        }
        if (lower.indexOf('petkingdom') !== -1 && nameLower.indexOf('pet kingdom') !== -1) {
            return false;
        }
        if (lower.indexOf('pawfect') !== -1 && (nameLower.indexOf('pawfect & lovely') !== -1 || nameLower.indexOf('pawfect and lovely') !== -1)) {
            return false;
        }
        if (
            lower.indexOf('images/petspot-') !== -1 ||
            lower.indexOf('images/petkingdom') !== -1 ||
            lower.indexOf('images/pawfect') !== -1 ||
            lower.indexOf('placeholder') !== -1
        ) {
            return true;
        }
        return false;
    }

    function cleanWordmarkName(rawName) {
        var s = String(rawName || 'Pet Spot').trim();
        var noParen = s.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
        if (noParen.length >= 3) s = noParen;
        if (s.length > 26 && s.indexOf(' - ') !== -1) {
            s = s.split(' - ')[0].trim();
        }
        return s;
    }

    function splitWordmarkParts(cleanName) {
        var words = cleanName.split(/\s+/).filter(Boolean);
        if (words.length <= 1) {
            var w = words[0] || 'PetSpot';
            if (w.length >= 6) {
                var mid = Math.ceil(w.length / 2);
                return { part1: w.slice(0, mid), part2: w.slice(mid), stacked: false };
            }
            return { part1: w, part2: '', stacked: false };
        }
        if (words.length === 2) {
            var combinedLen = words[0].length + words[1].length;
            return {
                part1: words[0],
                part2: words[1],
                stacked: combinedLen > 11
            };
        }
        var trimmed = words.slice(0, 4);
        var splitAt = Math.ceil(trimmed.length / 2);
        return {
            part1: trimmed.slice(0, splitAt).join(' '),
            part2: trimmed.slice(splitAt).join(' '),
            stacked: true
        };
    }

    function getMonogram(rawName) {
        var words = cleanWordmarkName(rawName).replace(/[^a-zA-Z0-9\s]/g, '').split(/\s+/).filter(Boolean);
        if (!words.length) return 'PS';
        if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
        return (words[0].charAt(0) + words[1].charAt(0)).toUpperCase();
    }

    function getBrandStyle(item) {
        var key = String(
            (item && (item.slug || item.id || item.title || item.name)) || 'petspot'
        );
        var h1 = hashString(key);
        var h2 = hashString(key + '::font-v2');
        var palette = PALETTES[h1 % PALETTES.length];
        var typo = TYPO_STYLES[h2 % TYPO_STYLES.length];
        return { palette: palette, typo: typo };
    }

    function pickSizeClass(part1, part2, stacked) {
        var maxLine = stacked
            ? Math.max(part1.length, part2.length)
            : (part1.length + (part2 ? part2.length + 1 : 0));
        if (maxLine <= 7) return 'ts-bc-xl';
        if (maxLine <= 11) return 'ts-bc-lg';
        if (maxLine <= 16) return 'ts-bc-md';
        return 'ts-bc-sm';
    }

    var ORIGAMI_ICONS = {
        bird:
            '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<polygon points="6,52 14,44 26,48 48,38 56,28 50,26 42,32 32,14 20,8 22,24 18,40"/>' +
            '<polyline points="20,8 30,22 22,24 38,34 48,38"/>' +
            '<polyline points="22,24 14,44 26,48 38,34"/>' +
            '<polyline points="50,26 59,29 56,28"/>' +
            '</svg>',
        crane:
            '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<polygon points="8,54 20,38 14,10 26,30 34,26 40,12 46,16 42,20 40,30 56,30 42,36 42,40 28,44"/>' +
            '<polyline points="20,38 30,36 40,38"/>' +
            '<polyline points="26,30 30,36 38,30"/>' +
            '<polyline points="40,12 40,30"/>' +
            '<polyline points="8,54 30,36"/>' +
            '</svg>',
        rabbit:
            '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<polygon points="18,48 22,40 30,32 28,8 34,24 38,8 38,26 46,32 46,38 38,38 40,54 22,50"/>' +
            '<polyline points="30,32 38,26"/>' +
            '<polyline points="22,40 38,54"/>' +
            '<polyline points="30,32 40,54"/>' +
            '<polyline points="18,48 16,44 21,44"/>' +
            '<line x1="37" y1="30" x2="39" y2="30"/><line x1="38" y1="29" x2="38" y2="31"/>' +
            '</svg>',
        dog:
            '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<polygon points="12,18 28,24 36,24 52,18 46,32 50,42 32,54 14,42 18,32"/>' +
            '<polyline points="12,18 22,30 28,24"/>' +
            '<polyline points="52,18 42,30 36,24"/>' +
            '<polygon points="22,30 32,26 42,30 38,40 26,40"/>' +
            '<polyline points="26,40 32,54 38,40"/>' +
            '<line x1="32" y1="40" x2="32" y2="54"/>' +
            '<path d="M26 33 Q28 31 30 33"/><path d="M34 33 Q36 31 38 33"/>' +
            '</svg>',
        fox:
            '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<polygon points="18,16 26,22 32,12 36,24 36,54 16,54 14,38 22,30"/>' +
            '<polyline points="18,16 20,28 28,36 36,24"/>' +
            '<polyline points="20,28 32,26 36,24"/>' +
            '<polyline points="22,30 36,54"/>' +
            '<polyline points="14,38 28,54"/>' +
            '<polygon points="26,33 30,33 28,36"/>' +
            '<path d="M23 26 Q25 25 26 26"/><path d="M30 25 Q32 24 33 25"/>' +
            '</svg>',
        fish:
            '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<polygon points="12,10 34,20 48,32 34,44 12,54 24,42 18,32 24,22"/>' +
            '<polyline points="12,10 28,22 34,20"/>' +
            '<polyline points="12,54 28,42 34,44"/>' +
            '<polyline points="24,22 32,32 24,42"/>' +
            '<polygon points="18,32 12,26 15,32 12,38"/>' +
            '<path d="M39 28 Q41 26 42 28"/>' +
            '</svg>',
        butterfly:
            '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<polygon points="8,16 30,26 30,36 16,52 12,34"/>' +
            '<polygon points="56,16 34,26 34,36 48,52 52,34"/>' +
            '<polyline points="8,16 18,34 30,26"/>' +
            '<polyline points="56,16 46,34 34,26"/>' +
            '<polyline points="18,34 16,52"/>' +
            '<polyline points="46,34 48,52"/>' +
            '<rect x="30" y="22" width="4" height="22" rx="2"/>' +
            '<polyline points="27,16 31,22 33,22 37,16"/>' +
            '</svg>',
        squirrel:
            '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<polygon points="16,24 22,12 28,18 32,24 26,32 36,42 46,16 56,14 48,52 22,52 22,38 14,28"/>' +
            '<polyline points="26,32 22,38 36,52"/>' +
            '<polyline points="36,42 48,52"/>' +
            '<polyline points="46,16 42,52"/>' +
            '<line x1="21" y1="22" x2="23" y2="22"/><line x1="22" y1="21" x2="22" y2="23"/>' +
            '</svg>',
        frog:
            '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<polygon points="32,10 42,26 38,42 32,38 26,42 22,26"/>' +
            '<line x1="32" y1="10" x2="32" y2="38"/>' +
            '<polyline points="22,26 14,26 14,20"/>' +
            '<polyline points="42,26 50,26 50,20"/>' +
            '<polyline points="26,42 14,48 18,54 12,56"/>' +
            '<polyline points="38,42 50,48 46,54 52,56"/>' +
            '</svg>',
        penguin:
            '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<polygon points="20,16 36,16 36,28 52,50 32,46 24,52 18,36"/>' +
            '<polyline points="20,16 32,24 36,16"/>' +
            '<polyline points="32,24 22,48"/>' +
            '<polyline points="36,28 32,46"/>' +
            '</svg>',
        elephant:
            '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<polygon points="8,36 16,28 24,18 38,16 52,24 54,48 34,48 32,38 26,48 20,48 22,32 14,38"/>' +
            '<polyline points="24,18 32,34 44,28 38,16"/>' +
            '<polyline points="32,34 44,48"/>' +
            '<polyline points="54,42 58,45 54,45"/>' +
            '</svg>'
    };

    function pickOrigamiKey(item) {
        var name = String((item && (item.title || item.name)) || '').toLowerCase();
        var sub = String((item && (item.sub || item.type || item.spot_type)) || '').toLowerCase();
        var key = String((item && (item.slug || item.id)) || name);

        if (/\b(burung|kicau|bird|avian|parrot|lovebird|murai|kenari|cockatiel|parkit|merpati)\b/.test(name)) return 'bird';
        if (/\b(ikan|fish|koi|cupang|arwana|aquarium|aquascape|betta|guppy|discus|reef|laut)\b/.test(name)) return 'fish';
        if (/\b(kucing|cat|cats|meow|kitten|kitty|persia|neko|meong)\b/.test(name)) return 'fox';
        if (/\b(anjing|dog|dogs|puppy|puppies|woof|guguk|bark|paws|paw)\b/.test(name)) return 'dog';
        if (/\b(kelinci|rabbit|bunny|hare)\b/.test(name)) return 'rabbit';
        if (/\b(hamster|tupai|glider|marmut|squirrel|chinchilla)\b/.test(name)) return 'squirrel';
        if (/\b(kura|turtle|tortoise|reptil|reptile|gecko|iguana|ular|python|katak|frog)\b/.test(name)) return 'frog';
        if (sub.indexOf('cafe') !== -1 || /\b(cafe|coffee|kopi|tea|bistro|resto)\b/.test(name)) return 'butterfly';
        if (sub.indexOf('park') !== -1 || sub.indexOf('komunitas') !== -1 || /\b(park|taman|playground|outdoor)\b/.test(name)) return 'crane';
        if (sub.indexOf('care') !== -1 || sub.indexOf('grooming') !== -1 || /\b(grooming|salon|spa|wash|bath)\b/.test(name)) return 'penguin';
        if (sub.indexOf('klinik') !== -1 || sub.indexOf('vet') !== -1 || sub.indexOf('rumah') !== -1 || /\b(klinik|vet|dokter|clinic|hospital)\b/.test(name)) {
            return (hashString(key) % 2 === 0) ? 'fox' : 'dog';
        }
        var pool = ['dog', 'fox', 'bird', 'fish', 'rabbit', 'squirrel', 'crane', 'butterfly', 'elephant'];
        return pool[hashString(key + '::origami-v2') % pool.length];
    }

    function renderCoverHtml(item, opts) {
        ensureBrandFontsLoaded();
        opts = opts || {};
        var variant = opts.variant || 'card';
        var name = String((item && (item.title || item.name)) || 'Pet Spot');
        var style = getBrandStyle(item);
        var clean = cleanWordmarkName(name);
        var parts = splitWordmarkParts(clean);
        var stacked = parts.stacked || (style.typo.mode === 'stack' && Boolean(parts.part2));
        var sizeClass = pickSizeClass(parts.part1, parts.part2, stacked);
        var origamiKey = pickOrigamiKey(item);
        var origamiSvg = ORIGAMI_ICONS[origamiKey] || ORIGAMI_ICONS.dog;

        var scaleStyle = style.typo.scale && style.typo.scale !== 1
            ? 'transform:scale(' + style.typo.scale + ');'
            : '';

        var wordmarkStyle =
            'font-family:' + style.typo.font + ';' +
            'text-transform:' + style.typo.transform + ';' +
            'letter-spacing:' + style.typo.tracking + ';' +
            (style.typo.italic ? 'font-style:italic;' : '') +
            scaleStyle;

        var part1Html = '<span class="ts-bc-p1" style="color:' + style.palette.c1 + ';font-weight:' + style.typo.w1 + ';">' + escapeHtml(parts.part1) + '</span>';
        var part2Html = parts.part2
            ? (stacked ? '<br>' : (clean.indexOf(' ') !== -1 ? ' ' : '')) +
              '<span class="ts-bc-p2" style="color:' + style.palette.c2 + ';font-weight:' + style.typo.w2 + ';">' + escapeHtml(parts.part2) + '</span>'
            : '';

        return (
            '<div class="ts-brand-cover ts-brand-cover--' + variant + ' ts-bc-tone-' + style.palette.tone + '" ' +
            'style="background:' + style.palette.bg + ';" ' +
            'role="img" aria-label="' + escapeHtml(name) + '">' +
                '<div class="ts-brand-origami" style="color:' + style.palette.c1 + ';">' +
                    origamiSvg +
                '</div>' +
                '<div class="ts-brand-wordmark ' + sizeClass + '" style="' + wordmarkStyle + '">' +
                    part1Html + part2Html +
                '</div>' +
            '</div>'
        );
    }

    function renderAvatarHtml(item) {
        ensureBrandFontsLoaded();
        var name = String((item && (item.title || item.name)) || 'Pet Spot');
        var style = getBrandStyle(item);
        var mono = getMonogram(name);
        return (
            '<div class="ps-title-logo ts-brand-avatar" ' +
            'style="background:' + style.palette.bg + ';color:' + style.palette.c1 + ';font-family:' + style.typo.font + ';" ' +
            'aria-label="' + escapeHtml(name) + '">' +
                '<span>' + escapeHtml(mono) + '</span>' +
            '</div>'
        );
    }

    ensureBrandFontsLoaded();

    global.TSPetspotBrand = {
        needsBrandCover: needsBrandCover,
        getBrandStyle: getBrandStyle,
        renderCoverHtml: renderCoverHtml,
        renderAvatarHtml: renderAvatarHtml
    };
})(window);
