import { existsSync } from 'node:fs';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(root, 'public');
const brandDir = path.join(publicDir, 'brand');
const iconsDir = path.join(publicDir, 'icons');
await mkdir(iconsDir, { recursive: true });

const markPath = path.join(brandDir, 'globalvertical-mark.png');
const officialFaviconPath = path.join(brandDir, 'site-favicon.ico');
const logoPath = path.join(brandDir, 'globalvertical-logo.png');

async function writeIcon(size, markSize, fileName) {
  const mark = await sharp(markPath).resize(markSize, markSize, { fit: 'contain', background: '#FFFFFF' }).png().toBuffer();
  await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: '#FFFFFF'
    }
  })
    .composite([{ input: mark, gravity: 'center' }])
    .png()
    .toFile(path.join(publicDir, fileName));
}

await writeIcon(192, 164, 'icons/icon-192.png');
await writeIcon(512, 400, 'icons/icon-512.png');
await writeIcon(180, 148, 'apple-touch-icon.png');
await copyFile(officialFaviconPath, path.join(publicDir, 'favicon.ico'));

const manifest = {
  name: 'GlobalVertical FCL Shipping Guide',
  short_name: 'GV FCL Guide',
  description:
    'An interactive FCL responsibility walkthrough from China to Canada, the United States and Australia.',
  start_url: './',
  scope: './',
  display: 'standalone',
  orientation: 'any',
  background_color: '#FBFAF6',
  theme_color: '#0B2238',
  lang: 'en',
  dir: 'ltr',
  categories: ['business', 'education', 'productivity'],
  icons: [
    { src: './icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: './icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
  ]
};
await writeFile(path.join(publicDir, 'manifest.webmanifest'), `${JSON.stringify(manifest, null, 2)}\n`);

async function renderOgWithBrowser() {
  const candidates = [
    process.env.EDGE_PATH,
    process.env.CHROME_PATH,
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ].filter(Boolean);
  const executablePath = candidates.find((candidate) => existsSync(candidate));
  if (!executablePath) return false;

  let browser;
  try {
    const { chromium } = await import('playwright-core');
    browser = await chromium.launch({
      executablePath,
      headless: true,
      args: ['--disable-gpu', '--hide-scrollbars', '--force-color-profile=srgb']
    });
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
    await page.goto(pathToFileURL(path.join(root, 'scripts', 'og-template.html')).href, { waitUntil: 'load' });
    await page.evaluate(async () => {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
    });
    await page.waitForTimeout(250);
    await page.screenshot({
      path: path.join(publicDir, 'og-image.png'),
      type: 'png',
      clip: { x: 0, y: 0, width: 1200, height: 630 }
    });
    return true;
  } catch {
    return false;
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
}

const renderedOg = await renderOgWithBrowser();

if (!renderedOg) {
  const logoData = (await readFile(logoPath)).toString('base64');
  const fallbackSvg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#FCFBF7"/><stop offset="0.58" stop-color="#F4F8F4"/><stop offset="1" stop-color="#EDF6F2"/>
      </linearGradient>
      <linearGradient id="card" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#071A2A"/><stop offset="0.5" stop-color="#0B2238"/><stop offset="1" stop-color="#103C55"/>
      </linearGradient>
    </defs>
    <rect width="1200" height="630" fill="url(#bg)"/>
    <image x="62" y="48" width="196" height="72" href="data:image/png;base64,${logoData}"/>
    <text x="62" y="206" fill="#0A6F63" font-family="Arial, sans-serif" font-size="15" font-weight="700" letter-spacing="3">FCL RESPONSIBILITY SIMULATOR</text>
    <text x="60" y="310" fill="#071A2A" font-family="Arial, sans-serif" font-size="82" font-weight="800">FCL Shipping Explained</text>
    <text x="62" y="388" fill="#0B2238" font-family="Arial, sans-serif" font-size="42" font-weight="800">EXW · FOB · CIF with DAP &amp; DDP</text>
    <text x="62" y="458" fill="#3C5367" font-family="Arial, sans-serif" font-size="22">One container. Every handoff. An interactive FCL guide to Canada, the U.S. and Australia.</text>
    <text x="62" y="558" fill="#536578" font-family="Arial, sans-serif" font-size="17" font-weight="700">global-vertical.com</text>
    <rect x="744" y="42" width="404" height="546" rx="34" fill="url(#card)"/>
    <text x="776" y="102" fill="#8DE1D4" font-family="Arial, sans-serif" font-size="12" font-weight="700" letter-spacing="2">ONE CONTAINER · THREE DESTINATIONS</text>
    <text x="776" y="156" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="36" font-weight="800">Every handoff,</text>
    <text x="776" y="200" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="36" font-weight="800">in plain English.</text>
    <text x="776" y="274" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="25" font-weight="800">Canada</text>
    <text x="776" y="301" fill="#A9C1CF" font-family="Arial, sans-serif" font-size="16">CARM authorization before arrival</text>
    <text x="776" y="364" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="25" font-weight="800">United States</text>
    <text x="776" y="391" fill="#A9C1CF" font-family="Arial, sans-serif" font-size="16">ISF 10+2, 24 hours before loading</text>
    <text x="776" y="454" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="25" font-weight="800">Australia</text>
    <text x="776" y="481" fill="#A9C1CF" font-family="Arial, sans-serif" font-size="16">DAFF biosecurity after customs release</text>
    <text x="776" y="550" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="13" font-weight="700" letter-spacing="1">EXW · FOB · CIF × DAP &amp; DDP</text>
  </svg>`;
  await sharp(Buffer.from(fallbackSvg)).png().toFile(path.join(publicDir, 'og-image.png'));
}

console.log('Generated icons from the official mark, copied the official favicon, wrote the manifest and rendered the og-image.');
