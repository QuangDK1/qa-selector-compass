import sharp from 'sharp';
import { promises as fs } from 'fs';

const sizes = [16, 32, 48, 128];

// Create SVG with a purple compass/target icon
const createSVG = (size) => `
<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#9333ea;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#6366f1;stop-opacity:1" />
    </linearGradient>
  </defs>
  <circle cx="${size/2}" cy="${size/2}" r="${size/2 - 2}" fill="url(#grad)"/>
  <circle cx="${size/2}" cy="${size/2}" r="${size/3}" fill="none" stroke="white" stroke-width="${size/16}"/>
  <circle cx="${size/2}" cy="${size/2}" r="${size/6}" fill="white"/>
  <line x1="${size/2}" y1="${size/8}" x2="${size/2}" y2="${size*3/8}" stroke="white" stroke-width="${size/16}"/>
  <line x1="${size/2}" y1="${size*5/8}" x2="${size/2}" y2="${size*7/8}" stroke="white" stroke-width="${size/16}"/>
  <line x1="${size/8}" y1="${size/2}" x2="${size*3/8}" y2="${size/2}" stroke="white" stroke-width="${size/16}"/>
  <line x1="${size*5/8}" y1="${size/2}" x2="${size*7/8}" y2="${size/2}" stroke="white" stroke-width="${size/16}"/>
</svg>
`;

async function generateIcons() {
  for (const size of sizes) {
    const svg = Buffer.from(createSVG(size));
    await sharp(svg)
      .png()
      .toFile(`public/icon${size}.png`);
    console.log(`Generated icon${size}.png`);
  }
}

generateIcons().catch(console.error);
