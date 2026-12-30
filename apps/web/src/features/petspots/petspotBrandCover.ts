import type { Petspot } from '@tamansatwa/shared';

const FONTS_HREF =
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

export function ensureBrandFontsLoaded(): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById('ts-namelix-fonts')) return;
  const link = document.createElement('link');
  link.id = 'ts-namelix-fonts';
  link.rel = 'stylesheet';
  link.href = FONTS_HREF;
  document.head.appendChild(link);
}

interface BrandPalette {
  id: string;
  bg: string;
  c1: string;
  c2: string;
}

const PALETTES: BrandPalette[] = [
  { id: 'obsidian-gold', bg: 'linear-gradient(140deg, #1a1d24 0%, #101217 100%)', c1: '#cbb289', c2: '#ffffff' },
  { id: 'pitch-amber', bg: 'linear-gradient(145deg, #141418 0%, #09090c 100%)', c1: '#d4af37', c2: '#f3d87d' },
  { id: 'emerald-fresh', bg: 'linear-gradient(135deg, #27c270 0%, #1a9b56 100%)', c1: '#ffffff', c2: '#0a331d' },
  { id: 'amber-sun', bg: 'linear-gradient(135deg, #fbbf24 0%, #ea9a08 100%)', c1: '#ffffff', c2: '#1a1a1a' },
  { id: 'sage-mist', bg: 'linear-gradient(135deg, #dce1d8 0%, #c8cfc3 100%)', c1: '#1c241d', c2: '#0f7a43' },
  { id: 'midnight-indigo', bg: 'linear-gradient(140deg, #24193a 0%, #150f24 100%)', c1: '#c4b5fd', c2: '#f5f3ff' },
  { id: 'slate-sky', bg: 'linear-gradient(135deg, #3a464e 0%, #263036 100%)', c1: '#e2e8f0', c2: '#86efac' },
  { id: 'espresso-bronze', bg: 'linear-gradient(140deg, #2a2010 0%, #171108 100%)', c1: '#fbbf24', c2: '#fde68a' },
  { id: 'azure-breeze', bg: 'linear-gradient(135deg, #9bd0dd 0%, #7cbcc9 100%)', c1: '#ffffff', c2: '#0f3640' },
  { id: 'ivory-ink', bg: 'linear-gradient(135deg, #f1eee7 0%, #e4dfd4 100%)', c1: '#18181b', c2: '#15803d' },
  { id: 'forest-jade', bg: 'linear-gradient(135deg, #163a2a 0%, #0d261b 100%)', c1: '#4ade80', c2: '#ffffff' },
  { id: 'crimson-velvet', bg: 'linear-gradient(135deg, #3d141d 0%, #240a10 100%)', c1: '#fda4af', c2: '#ffffff' },
  { id: 'ocean-cobalt', bg: 'linear-gradient(135deg, #172b4d 0%, #0e1c36 100%)', c1: '#60a5fa', c2: '#f8fafc' },
  { id: 'graphite-silver', bg: 'linear-gradient(135deg, #26292e 0%, #181a1d 100%)', c1: '#f3f4f6', c2: '#34d399' }
];

const TYPO_FONTS = [
  "'Outfit', sans-serif",
  "'Playfair Display', serif",
  "'Bebas Neue', sans-serif",
  "'Fredoka', sans-serif",
  "'Cormorant Garamond', serif",
  "'Unbounded', sans-serif",
  "'Pacifico', cursive",
  "'Space Grotesk', sans-serif",
  "'Cinzel', serif",
  "'Righteous', sans-serif",
  "'Josefin Sans', sans-serif",
  "'Syne', sans-serif",
  "'Abril Fatface', serif",
  "'Bree Serif', serif",
  "'Oswald', sans-serif",
  "'Quicksand', sans-serif"
];

export const ORIGAMI_ICONS: Record<string, string> = {
  bird:
    '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<polygon points="6,52 14,44 26,48 48,38 56,28 50,26 42,32 32,14 20,8 22,24 18,40"/>' +
    '<polyline points="20,8 30,22 22,24 38,34 48,38"/>' +
    '<polyline points="22,24 14,44 26,48 38,34"/>' +
    '<polyline points="50,26 59,29 56,28"/>' +
    '</svg>',
  crane:
    '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<polygon points="8,54 20,38 14,10 26,30 34,26 40,12 46,16 42,20 40,30 56,30 42,36 42,40 28,44"/>' +
    '<polyline points="20,38 30,36 40,38"/>' +
    '<polyline points="26,30 30,36 38,30"/>' +
    '<polyline points="40,12 40,30"/>' +
    '<polyline points="8,54 30,36"/>' +
    '</svg>',
  rabbit:
    '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<polygon points="18,48 22,40 30,32 28,8 34,24 38,8 38,26 46,32 46,38 38,38 40,54 22,50"/>' +
    '<polyline points="30,32 38,26"/>' +
    '<polyline points="22,40 38,54"/>' +
    '<polyline points="30,32 40,54"/>' +
    '<polyline points="18,48 16,44 21,44"/>' +
    '<line x1="37" y1="30" x2="39" y2="30"/><line x1="38" y1="29" x2="38" y2="31"/>' +
    '</svg>',
  dog:
    '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<polygon points="12,18 28,24 36,24 52,18 46,32 50,42 32,54 14,42 18,32"/>' +
    '<polyline points="12,18 22,30 28,24"/>' +
    '<polyline points="52,18 42,30 36,24"/>' +
    '<polygon points="22,30 32,26 42,30 38,40 26,40"/>' +
    '<polyline points="26,40 32,54 38,40"/>' +
    '<line x1="32" y1="40" x2="32" y2="54"/>' +
    '<path d="M26 33 Q28 31 30 33"/><path d="M34 33 Q36 31 38 33"/>' +
    '</svg>',
  fox:
    '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<polygon points="18,16 26,22 32,12 36,24 36,54 16,54 14,38 22,30"/>' +
    '<polyline points="18,16 20,28 28,36 36,24"/>' +
    '<polyline points="20,28 32,26 36,24"/>' +
    '<polyline points="22,30 36,54"/>' +
    '<polyline points="14,38 28,54"/>' +
    '<polygon points="26,33 30,33 28,36"/>' +
    '<path d="M23 26 Q25 25 26 26"/><path d="M30 25 Q32 24 33 25"/>' +
    '</svg>',
  fish:
    '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<polygon points="12,10 34,20 48,32 34,44 12,54 24,42 18,32 24,22"/>' +
    '<polyline points="12,10 28,22 34,20"/>' +
    '<polyline points="12,54 28,42 34,44"/>' +
    '<polyline points="24,22 32,32 24,42"/>' +
    '<polygon points="18,32 12,26 15,32 12,38"/>' +
    '<path d="M39 28 Q41 26 42 28"/>' +
    '</svg>',
  butterfly:
    '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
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
    '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<polygon points="16,24 22,12 28,18 32,24 26,32 36,42 46,16 56,14 48,52 22,52 22,38 14,28"/>' +
    '<polyline points="26,32 22,38 36,52"/>' +
    '<polyline points="36,42 48,52"/>' +
    '<polyline points="46,16 42,52"/>' +
    '<line x1="21" y1="22" x2="23" y2="22"/><line x1="22" y1="21" x2="22" y2="23"/>' +
    '</svg>',
  frog:
    '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<polygon points="32,10 42,26 38,42 32,38 26,42 22,26"/>' +
    '<line x1="32" y1="10" x2="32" y2="38"/>' +
    '<polyline points="22,26 14,26 14,20"/>' +
    '<polyline points="42,26 50,26 50,20"/>' +
    '<polyline points="26,42 14,48 18,54 12,56"/>' +
    '<polyline points="38,42 50,48 46,54 52,56"/>' +
    '</svg>',
  penguin:
    '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<polygon points="20,16 36,16 36,28 52,50 32,46 24,52 18,36"/>' +
    '<polyline points="20,16 32,24 36,16"/>' +
    '<polyline points="32,24 22,48"/>' +
    '<polyline points="36,28 32,46"/>' +
    '</svg>',
  elephant:
    '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<polygon points="8,36 16,28 24,18 38,16 52,24 54,48 34,48 32,38 26,48 20,48 22,32 14,38"/>' +
    '<polyline points="24,18 32,34 44,28 38,16"/>' +
    '<polyline points="32,34 44,48"/>' +
    '<polyline points="54,42 58,45 54,45"/>' +
    '</svg>'
};

function hashString(str: string): number {
  let h = 2166136261;
  const s = String(str || 'petspot');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function needsBrandCover(imageUrl?: string | null, spot?: Partial<Petspot> | null): boolean {
  const url = String(imageUrl || '').trim();
  if (!url) return true;
  const lower = url.toLowerCase();
  if (
    lower.startsWith('/v1/uploads/') ||
    lower.startsWith('/uploads/') ||
    lower.startsWith('http://') ||
    lower.startsWith('https://') ||
    lower.startsWith('data:')
  ) {
    return false;
  }
  const nameLower = String(spot?.name || '').toLowerCase();
  const rawId = String(spot?.id || '').toLowerCase();
  const uniqueSpotAssets = [
    'images/petspot-salon.png',
    'images/petspot-salon-3.png',
    'images/petspot-park-2.png',
    'images/petspot-park-3.png',
    'images/petspot-cafe-2.png',
    'images/petspot-cafe-3.png'
  ];
  if (!rawId.startsWith('esri_') && uniqueSpotAssets.includes(lower)) return false;
  if (lower.includes('petkingdom') && nameLower.includes('pet kingdom')) return false;
  if (lower.includes('pawfect') && (nameLower.includes('pawfect & lovely') || nameLower.includes('pawfect and lovely'))) return false;
  if (
    lower.includes('images/petspot') ||
    lower.includes('images/petkingdom') ||
    lower.includes('images/pawfect') ||
    lower.includes('placeholder')
  ) {
    return true;
  }
  return false;
}

export function pickOrigamiKey(spot: Partial<Petspot>): string {
  const name = String(spot.name || '').toLowerCase();
  const sub = String(spot.spot_type || '').toLowerCase();
  const key = String(spot.slug || spot.id || name);

  if (/\b(burung|kicau|bird|avian|parrot|lovebird|murai|kenari|cockatiel|parkit|merpati)\b/.test(name)) return 'bird';
  if (/\b(ikan|fish|koi|cupang|arwana|aquarium|aquascape|betta|guppy|discus|reef|laut)\b/.test(name)) return 'fish';
  if (/\b(kucing|cat|cats|meow|kitten|kitty|persia|neko|meong)\b/.test(name)) return 'fox';
  if (/\b(anjing|dog|dogs|puppy|puppies|woof|guguk|bark|paws|paw)\b/.test(name)) return 'dog';
  if (/\b(kelinci|rabbit|bunny|hare)\b/.test(name)) return 'rabbit';
  if (/\b(hamster|tupai|glider|marmut|squirrel|chinchilla)\b/.test(name)) return 'squirrel';
  if (/\b(kura|turtle|tortoise|reptil|reptile|gecko|iguana|ular|python|katak|frog)\b/.test(name)) return 'frog';
  if (sub.includes('cafe') || /\b(cafe|coffee|kopi|tea|bistro|resto)\b/.test(name)) return 'butterfly';
  if (sub.includes('komunitas') || sub.includes('park') || /\b(park|taman|playground|outdoor)\b/.test(name)) return 'crane';
  if (sub.includes('grooming') || /\b(grooming|salon|spa|wash|bath)\b/.test(name)) return 'penguin';
  if (sub.includes('klinik') || /\b(klinik|vet|dokter|clinic|hospital)\b/.test(name)) {
    return hashString(key) % 2 === 0 ? 'fox' : 'dog';
  }
  const pool = ['dog', 'fox', 'bird', 'fish', 'rabbit', 'squirrel', 'crane', 'butterfly', 'elephant'];
  return pool[hashString(`${key}::origami-v2`) % pool.length] ?? 'dog';
}

export function getBrandCoverData(spot: Partial<Petspot>) {
  ensureBrandFontsLoaded();
  const key = String(spot.slug || spot.id || spot.name || 'petspot');
  const h1 = hashString(key);
  const h2 = hashString(`${key}::font-v2`);
  const palette = PALETTES[h1 % PALETTES.length] ?? { id: 'obsidian-gold', bg: 'linear-gradient(140deg, #1a1d24 0%, #101217 100%)', c1: '#cbb289', c2: '#ffffff' };
  const font = TYPO_FONTS[h2 % TYPO_FONTS.length] ?? "'Outfit', sans-serif";
  const origamiKey = pickOrigamiKey(spot);
  const origamiSvg = ORIGAMI_ICONS[origamiKey] || ORIGAMI_ICONS.dog;

  const clean = String(spot.name || 'Pet Spot').replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
  const words = clean.split(/\s+/).filter(Boolean).slice(0, 4);
  const splitAt = Math.ceil(words.length / 2);
  const part1 = words.length <= 1 ? (words[0] || 'PetSpot') : words.slice(0, splitAt).join(' ');
  const part2 = words.length <= 1 ? '' : words.slice(splitAt).join(' ');

  return {
    palette,
    font,
    origamiSvg,
    part1,
    part2
  };
}
