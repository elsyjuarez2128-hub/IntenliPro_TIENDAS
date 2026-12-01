import { mkdirSync, writeFileSync } from 'node:fs';

const items = {
  headphones: ['🎧', '#2342E0'], keyboard: ['⌨️', '#2342E0'], smartwatch: ['⌚', '#2342E0'], speaker: ['🔊', '#2342E0'],
  blender: ['🥤', '#0FB5A5'], desklamp: ['💡', '#0FB5A5'], 'frying-pan': ['🍳', '#0FB5A5'], coffeemaker: ['☕', '#0FB5A5'],
  'coffee-beans': ['☕', '#F59E0B'], 'olive-oil': ['🫒', '#F59E0B'], pasta: ['🍝', '#F59E0B'], honey: ['🍯', '#F59E0B'],
  'yoga-mat': ['🧘', '#E8484F'], dumbbell: ['🏋️', '#E8484F'], 'water-bottle': ['💧', '#E8484F'], backpack: ['🎒', '#E8484F'],
};

mkdirSync('public/img', { recursive: true });

for (const [slug, [emoji, color]] of Object.entries(items)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360" viewBox="0 0 480 360">
<rect width="480" height="360" fill="${color}"/>
<circle cx="380" cy="60" r="130" fill="#fff" fill-opacity=".12"/>
<circle cx="70" cy="330" r="110" fill="#000" fill-opacity=".10"/>
<circle cx="240" cy="180" r="112" fill="#fff" fill-opacity=".22"/>
<text x="240" y="180" font-size="128" text-anchor="middle" dominant-baseline="central" font-family="'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif">${emoji}</text>
</svg>`;
  writeFileSync(`public/img/${slug}.svg`, svg, 'utf-8');
}
console.log('16 imágenes creadas en public/img');