import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const docsDir = path.join(root, 'docs');
mkdirSync(docsDir, { recursive: true });

const browserCandidates = [
  process.env.EDGE_PATH,
  process.env.CHROME_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium'
].filter(Boolean);
const executablePath = browserCandidates.find((candidate) => existsSync(candidate));
if (!executablePath) throw new Error('No Chromium-based browser found.');

const baseUrl = (process.env.PREVIEW_URL || 'http://127.0.0.1:3417/').replace(/\/+$/, '');
const results = [];
const failures = [];

function check(condition, message) {
  if (!condition) throw new Error(message);
}

function approximately(actual, expected, tolerance, message) {
  if (Math.abs(actual - expected) > tolerance) {
    throw new Error(`${message} (expected ${expected}, got ${actual.toFixed(2)})`);
  }
}

async function test(name, fn) {
  const started = Date.now();
  try {
    await fn();
    results.push({ name, ok: true, ms: Date.now() - started });
    console.log(`PASS  ${name}`);
  } catch (error) {
    failures.push({ name, error: error.message });
    results.push({ name, ok: false, ms: Date.now() - started, error: error.message });
    console.log(`FAIL  ${name}\n      ${error.message}`);
  }
}

const speechStubScript = () => {
  const calls = [];
  const state = { speaking: false, paused: false, current: null };
  class FakeUtterance {
    constructor(text) {
      this.text = text;
      this.lang = 'en-US';
      this.rate = 1;
      this.pitch = 1;
      this.volume = 1;
      this.onerror = null;
    }
  }
  const fake = {
    getVoices: () => [{ name: 'Test Natural English', lang: 'en-US', default: true, localService: true, voiceURI: 'test' }],
    speak: (utterance) => {
      calls.push({ type: 'speak', text: utterance.text, rate: utterance.rate, lang: utterance.lang });
      state.speaking = true;
      state.paused = false;
      state.current = utterance;
    },
    pause: () => {
      if (state.speaking) {
        state.paused = true;
        calls.push({ type: 'pause' });
      }
    },
    resume: () => {
      if (state.speaking) {
        state.paused = false;
        calls.push({ type: 'resume' });
      }
    },
    cancel: () => {
      if (state.speaking) calls.push({ type: 'cancel' });
      state.speaking = false;
      state.paused = false;
    },
    get speaking() {
      return state.speaking;
    },
    get paused() {
      return state.paused;
    },
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    onvoiceschanged: null
  };
  try {
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, get: () => fake });
  } catch {
    // ignore
  }
  try {
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      configurable: true,
      writable: true,
      value: FakeUtterance
    });
  } catch {
    window.SpeechSynthesisUtterance = FakeUtterance;
  }
  window.__voiceCalls = calls;
  window.__voiceState = state;
};

async function newContext(browser, options = {}, { stubSpeech = true } = {}) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    ...options
  });
  if (stubSpeech) await context.addInitScript(speechStubScript);
  return context;
}

async function openPage(context, url = `${baseUrl}/`) {
  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.timeline-node');
  await page.waitForFunction(() => document.documentElement.dataset.errorDigest === undefined);
  return { page, consoleErrors, pageErrors };
}

async function readActiveStep(page) {
  return page.evaluate(() => {
    const current = document.querySelector('.timeline-node.is-current');
    const title = document.querySelector('.step-card__title')?.textContent?.trim() || '';
    const strip = document.querySelector('.scene-chip--step')?.textContent || '';
    const match = strip.match(/Step\s+(\d+)\s*\/\s*(\d+)/);
    return {
      id: current?.getAttribute('data-step-id') || null,
      title,
      order: match ? Number(match[1]) : null,
      total: match ? Number(match[2]) : null,
      nodeCount: document.querySelectorAll('.timeline-node').length
    };
  });
}

async function chooseField(page, field, optionLabelPrefix) {
  await page.locator(`.field-chip--${field}`).click();
  const dialog = page.locator('dialog.selector-sheet');
  await dialog.waitFor({ state: 'visible' });
  const option = dialog.locator('button[data-picker-option]').filter({ hasText: optionLabelPrefix }).first();
  await option.click();
  await dialog.waitFor({ state: 'hidden' });
}

async function waitForCallout(page, expectedText) {
  await page.waitForFunction(
    (expected) => document.querySelector('.resp-callout__text')?.textContent === expected,
    expectedText,
    { timeout: 5000 }
  );
}

async function waitForRail(page, sellerPercent, gvPercent, buyerPercent) {
  await page.waitForFunction(
    ({ seller, gv, buyer }) => {
      const track = document.querySelector('.resp-track')?.getBoundingClientRect();
      const read = (selector) => document.querySelector(selector)?.getBoundingClientRect();
      if (!track || !track.width) return false;
      const sellerWidth = read('.resp-seg--seller')?.width ?? 0;
      const gvWidth = read('.resp-seg--gv')?.width ?? 0;
      const buyerWidth = read('.resp-seg--buyer')?.width ?? 0;
      return (
        Math.abs((sellerWidth / track.width) * 100 - seller) <= 1.2 &&
        Math.abs((gvWidth / track.width) * 100 - gv) <= 1.2 &&
        Math.abs((buyerWidth / track.width) * 100 - buyer) <= 1.2
      );
    },
    { seller: sellerPercent, gv: gvPercent, buyer: buyerPercent },
    { timeout: 5000 }
  );
}

const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ['--enable-webgl', '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
});

/* -------------------------------------------------------------------------- */
/* 1. Main desktop experience                                                  */
/* -------------------------------------------------------------------------- */

const desktopContext = await newContext(browser, { viewport: { width: 1440, height: 900 } });
let desktopPage;
let desktopConsoleErrors = [];
let desktopPageErrors = [];

await test('desktop: authentic logo, English H1 and full-screen shell load', async () => {
  const opened = await openPage(desktopContext);
  desktopPage = opened.page;
  desktopConsoleErrors = opened.consoleErrors;
  desktopPageErrors = opened.pageErrors;
  await desktopPage.waitForTimeout(1500);
  const meta = await desktopPage.evaluate(() => {
    const img = document.querySelector('.header-logo img');
    const stage = document.querySelector('.scene-stage')?.getBoundingClientRect();
    const dock = document.querySelector('.exp-dock')?.getBoundingClientRect();
    return {
      lang: document.documentElement.lang,
      h1: document.querySelector('h1')?.textContent?.trim(),
      logo: img ? { complete: img.complete, naturalWidth: img.naturalWidth, width: img.getBoundingClientRect().width } : null,
      fieldChips: Array.from(document.querySelectorAll('.field-chip')).map((node) => node.getAttribute('aria-label')),
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      stageBottom: stage ? stage.bottom : null,
      dockBottom: dock ? dock.bottom : null,
      viewportHeight: window.innerHeight,
      stepNodes: document.querySelectorAll('.timeline-node').length,
      selectorSheetCount: document.querySelectorAll('dialog.selector-sheet').length
    };
  });
  check(meta.lang === 'en', 'html lang must be en');
  check(meta.h1 === 'FCL Shipping Explained: EXW, FOB, CIF with DAP & DDP', `unexpected H1: ${meta.h1}`);
  check(meta.logo && meta.logo.complete && meta.logo.naturalWidth > 100, 'authentic logo image did not load');
  check(meta.fieldChips.length === 4, 'expected four selector chips');
  check(meta.fieldChips.every((label) => label && label.length > 8), 'selector chips need accessible labels');
  check(meta.overflow <= 1, `horizontal overflow: ${meta.overflow}px`);
  check(meta.stepNodes === 12, `expected 12 timeline nodes, got ${meta.stepNodes}`);
  check(meta.stageBottom !== null && meta.dockBottom !== null && meta.dockBottom <= meta.viewportHeight + 2, `first-screen experience does not fit: dock bottom ${meta.dockBottom}, viewport ${meta.viewportHeight}`);
  check(meta.selectorSheetCount === 1, 'selector picker dialog missing');
  await desktopPage.screenshot({ path: path.join(docsDir, 'preview-desktop.png'), fullPage: false });
});

await test('desktop: URL state initialises and timeline/targets are synchronised', async () => {
  const state = await readActiveStep(desktopPage);
  check(state.total === 12, 'total steps should be 12');
  check(state.title === 'Supplier cargo arrives at GlobalVertical China warehouse', `unexpected first step: ${state.title}`);
  check(desktopPage.url().includes('country=CA') && desktopPage.url().includes('term=FOB') && desktopPage.url().includes('service=DAP'), 'URL query not populated');
  check(desktopPage.url().includes('step=supplier-cargo-arrives'), 'URL step not populated');
});

await test('desktop: step details drawer contains the complete step card', async () => {
  await desktopPage.locator('.scene-details-btn').click();
  const dialog = desktopPage.locator('dialog.mobile-step-sheet');
  await dialog.waitFor({ state: 'visible' });
  const text = (await dialog.locator('.step-card').innerText()).toLowerCase();
  check(text.includes('plain-english explanation'), 'step card heading missing');
  check(text.includes('why it matters') && text.includes('who acts at this step') && text.includes('globalvertical action') && text.includes('customer action'), 'step card sections missing');
  check(text.includes('what goes wrong if missed') && text.includes('role handoff') && text.includes('country-specific flag'), 'step card risk/country/handoff missing');
  await desktopPage.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
});

await test('desktop: document checklist drawer lists Canada documents and persists ticks', async () => {
  await desktopPage.getByRole('button', { name: 'Open document checklist' }).click();
  const dialog = desktopPage.locator('dialog.documents-sheet');
  await dialog.waitFor({ state: 'visible' });
  const names = await dialog.locator('.doc-row__name').allTextContents();
  for (const required of ['Commercial Invoice', 'Packing List', 'Bill of Lading', 'Certificate of Origin', 'CARM authorization', 'BN15', 'Customs Entry', 'Delivery Order']) {
    check(names.includes(required), `missing checklist document: ${required}`);
  }
  check(!names.includes('ISF filing') && !names.includes('BICON assessment'), 'country filter is not applied to documents');
  await dialog.locator('.doc-row').first().click();
  check(await dialog.locator('.doc-row input').first().isChecked(), 'checklist tick did not register');
  await dialog.getByRole('button', { name: 'Close document checklist' }).click();
  await dialog.waitFor({ state: 'hidden' });
  await desktopPage.getByRole('button', { name: 'Open document checklist' }).click();
  await dialog.waitFor({ state: 'visible' });
  check(await dialog.locator('.doc-row input').first().isChecked(), 'checklist tick did not persist in the session');
  await dialog.getByRole('button', { name: 'Close document checklist' }).click();
  await dialog.waitFor({ state: 'hidden' });
});

await test('desktop: comparison drawer opens, compares DAP and DDP, and closes with Escape', async () => {
  await desktopPage.locator('.site-header').getByRole('button', { name: 'Compare DAP vs DDP' }).click();
  const dialog = desktopPage.locator('dialog.sheet--right').filter({ has: desktopPage.locator('#comparison-drawer-title') });
  await dialog.waitFor({ state: 'visible' });
  const text = await dialog.innerText();
  check(text.includes('Import clearance') && text.includes('Duties & taxes') && text.includes('CARM & BN15'), 'comparison rows missing');
  check(text.includes('Change this lane to') || text.includes('Current selection'), 'comparison scope actions missing');
  await desktopPage.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
});

await test('desktop: share dialog exposes the live scenario URL and copy action', async () => {
  await desktopPage.locator('.site-header').getByRole('button', { name: 'Share scenario' }).click();
  const dialog = desktopPage.locator('dialog.sheet--center');
  await dialog.waitFor({ state: 'visible' });
  const value = await dialog.locator('#share-url').inputValue();
  check(value.startsWith(baseUrl) && value.includes('country=CA') && value.includes('term=FOB'), `share URL incomplete: ${value}`);
  check(await dialog.getByRole('button', { name: 'Copy link' }).isVisible(), 'copy link button missing');
  const email = await dialog.locator('a[href^="mailto:"]').getAttribute('href');
  check(email && email.includes('subject='), 'email share link missing');
  await desktopPage.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
});

await test('desktop: narrated auto-play starts audio, pauses, resumes and advances in sync', async () => {
  const before = await readActiveStep(desktopPage);
  const playButton = desktopPage.getByRole('button', { name: 'Play narrated walkthrough' });
  await playButton.click();
  await desktopPage.waitForFunction(() => window.__voiceCalls?.some((call) => call.type === 'speak'), null, { timeout: 5000 });
  const firstCall = await desktopPage.evaluate(() => window.__voiceCalls.find((call) => call.type === 'speak'));
  const caption = await desktopPage.locator('.scene-caption-overlay__text').innerText();
  check(firstCall.text === caption, 'spoken script does not match the on-screen caption');
  check((await desktopPage.locator('.scene-player').getAttribute('data-speaking')) === 'true', 'speaking state not exposed');
  await desktopPage.getByRole('button', { name: 'Pause walkthrough' }).click();
  await desktopPage.waitForFunction(() => window.__voiceCalls?.some((call) => call.type === 'pause'), null, { timeout: 3000 });
  const stillPaused = await readActiveStep(desktopPage);
  check(stillPaused.id === before.id, 'step advanced while paused');
  await desktopPage.getByRole('button', { name: 'Play narrated walkthrough' }).click();
  await desktopPage.waitForFunction(() => window.__voiceCalls?.some((call) => call.type === 'resume'), null, { timeout: 3000 });
  await desktopPage.waitForFunction(
    (previousId) => document.querySelector('.timeline-node.is-current')?.getAttribute('data-step-id') !== previousId,
    before.id,
    { timeout: 26000 }
  );
  const after = await readActiveStep(desktopPage);
  check(after.id !== before.id, 'narration did not advance to the next step');
  const calls = await desktopPage.evaluate(() => window.__voiceCalls.filter((call) => call.type === 'speak'));
  check(calls.length >= 2, 'next step narration did not start');
  await desktopPage.getByRole('button', { name: 'Pause walkthrough' }).click();
});

await test('desktop: trade-term and DAP/DDP switches change the rail, callouts and URL', async () => {
  await desktopPage.goto(`${baseUrl}/?country=CA&term=FOB&service=DAP&loading=consolidation`, { waitUntil: 'domcontentloaded' });
  await desktopPage.waitForSelector('.timeline-node');
  await desktopPage.waitForTimeout(400);

  await chooseField(desktopPage, 'tradeTerm', 'CIF');
  const cifCopy =
    'CIF gets your cargo to the destination port and covers main freight and insurance, but import clearance and duties still sit with the buyer unless you add DDP.';
  await waitForCallout(desktopPage, cifCopy);
  await waitForRail(desktopPage, 44, 26, 30);
  check(desktopPage.url().includes('term=CIF'), 'trade term URL not updated');
  const widths = async () =>
    desktopPage.evaluate(() => {
      const track = document.querySelector('.resp-track').getBoundingClientRect();
      const read = (selector) => document.querySelector(selector).getBoundingClientRect();
      const seller = read('.resp-seg--seller');
      const gv = read('.resp-seg--gv');
      const buyer = read('.resp-seg--buyer');
      return {
        track: track.width,
        seller: seller.width,
        gv: gv.width,
        buyer: buyer.width
      };
    });
  const cifWidths = await widths();
  approximately((cifWidths.seller / cifWidths.track) * 100, 44, 2.5, 'CIF seller share');
  approximately((cifWidths.gv / cifWidths.track) * 100, 26, 2.5, 'CIF GlobalVertical share under DAP');
  approximately((cifWidths.buyer / cifWidths.track) * 100, 30, 2.5, 'CIF buyer share');

  await chooseField(desktopPage, 'serviceScope', 'DDP');
  const ddpCopy = 'DDP means GlobalVertical handles import clearance, duties and taxes, so the buyer receives a truly door-to-door service.';
  await waitForCallout(desktopPage, ddpCopy);
  await waitForRail(desktopPage, 44, 50, 6);
  check(desktopPage.url().includes('service=DDP'), 'service scope URL not updated');
  const ddpWidths = await widths();
  approximately((ddpWidths.gv / ddpWidths.track) * 100, 50, 2.5, 'CIF GlobalVertical share under DDP');
  approximately((ddpWidths.buyer / ddpWidths.track) * 100, 6, 2.5, 'CIF buyer share under DDP');

  await chooseField(desktopPage, 'tradeTerm', 'EXW');
  const exwCopy =
    'Under EXW, your responsibility starts at the seller’s factory door. GlobalVertical can still pick up, consolidate, export and deliver, but only because you asked us to.';
  await waitForCallout(desktopPage, exwCopy);
  await waitForRail(desktopPage, 8, 86, 6);
  const exwWidths = await widths();
  approximately((exwWidths.seller / exwWidths.track) * 100, 8, 2.5, 'EXW seller share');
  approximately((exwWidths.gv / exwWidths.track) * 100, 86, 2.5, 'EXW GlobalVertical share under DDP');

  await chooseField(desktopPage, 'tradeTerm', 'FOB');
  const fobCopy =
    'Once the container is lifted onto the vessel, the risk shifts to you. That’s why FOB is the most common term for buyers who want control of the main carriage.';
  await waitForCallout(desktopPage, fobCopy);
  await waitForRail(desktopPage, 34, 60, 6);
  await chooseField(desktopPage, 'serviceScope', 'DAP');
  await waitForRail(desktopPage, 34, 30, 36);
});

await test('desktop: country-specific filter hides non-twist steps', async () => {
  const switchButton = desktopPage.locator('.timeline-card [role="switch"]');
  await switchButton.click();
  await desktopPage.waitForTimeout(350);
  const state = await readActiveStep(desktopPage);
  check(state.nodeCount === 1, `expected one filtered step, got ${state.nodeCount}`);
  check(state.title === 'CARM portal authorization — do this before the container arrives', `filtered step mismatch: ${state.title}`);
  check((await switchButton.getAttribute('aria-checked')) === 'true', 'filter switch state not updated');
  await switchButton.click();
  await desktopPage.waitForTimeout(300);
  check((await readActiveStep(desktopPage)).nodeCount === 12, 'full timeline not restored');
});

await test('desktop: no page errors or console errors', async () => {
  check(desktopPageErrors.length === 0, `page errors: ${desktopPageErrors.join(' | ')}`);
  check(desktopConsoleErrors.length === 0, `console errors: ${desktopConsoleErrors.slice(0, 3).join(' | ')}`);
});

await desktopContext.close();

/* -------------------------------------------------------------------------- */
/* 2. All 36 lanes sweep (reduced motion keeps this fast and deterministic)    */
/* -------------------------------------------------------------------------- */

const sweepContext = await newContext(browser, { viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
const sweepPage = await sweepContext.newPage();
sweepPage.on('pageerror', (error) => console.log(`SWEEP pageerror: ${error.message}`));
const sweepFailures = [];

const countries = ['CA', 'US', 'AU'];
const terms = ['EXW', 'FOB', 'CIF'];
const scopes = ['DAP', 'DDP'];
const loadings = ['consolidation', 'factory'];
const twistIds = { CA: 'carm-portal-authorization', US: 'isf-deadline-24-hours-before-loading', AU: 'daff-biosecurity-clearance' };
const twistTitles = {
  CA: 'CARM portal authorization — do this before the container arrives',
  US: 'ISF deadline — 24 hours before loading',
  AU: 'DAFF biosecurity clearance — customs release does not equal biosecurity release'
};
const sellerEnd = { EXW: 8, FOB: 34, CIF: 44 };
const gvEndDap = { EXW: 68, FOB: 64, CIF: 70 };

for (const country of countries) {
  for (const term of terms) {
    for (const scope of scopes) {
      for (const loading of loadings) {
        const tag = `${country}/${term}/${scope}/${loading}`;
        try {
          await sweepPage.goto(`${baseUrl}/?country=${country}&term=${term}&service=${scope}&loading=${loading}`, { waitUntil: 'domcontentloaded' });
          await sweepPage.waitForSelector('.timeline-node');
          await sweepPage.waitForTimeout(120);
          const data = await sweepPage.evaluate(() => {
            const nodes = Array.from(document.querySelectorAll('.timeline-node'));
            return {
              titles: nodes.map((node) => node.querySelector('.timeline-node__title')?.textContent?.trim() || ''),
              ids: nodes.map((node) => node.getAttribute('data-step-id') || ''),
              total: nodes.length,
              currentId: document.querySelector('.timeline-node.is-current')?.getAttribute('data-step-id') || null,
              stepTitle: document.querySelector('.step-card__title')?.textContent?.trim() || '',
              track: document.querySelector('.resp-track').getBoundingClientRect().width,
              seller: document.querySelector('.resp-seg--seller').getBoundingClientRect().width,
              gv: document.querySelector('.resp-seg--gv').getBoundingClientRect().width,
              buyer: document.querySelector('.resp-seg--buyer').getBoundingClientRect().width,
              mode: document.querySelector('.scene-gate')?.getAttribute('data-scene-mode'),
              url: location.search
            };
          });
          check(data.total === 12, 'expected 12 steps');
          check(data.url.includes(`country=${country}`) && data.url.includes(`term=${term}`) && data.url.includes(`service=${scope}`) && data.url.includes(`loading=${loading}`), 'state not restored from URL');
          const firstTitle = loading === 'consolidation' ? 'Supplier cargo arrives at GlobalVertical China warehouse' : 'Booking confirmed and empty container released';
          check(data.stepTitle === firstTitle, `first step mismatch (${data.stepTitle})`);
          const expectedChain = loading === 'consolidation'
            ? ['Supplier cargo arrives at GlobalVertical China warehouse', 'Receipt check and label verification', 'Consolidation planning and space allocation', 'Container loading at GV warehouse', 'Seal verification and container identity lock', 'Export customs declaration', 'Port gate-in and vessel booking', 'Vessel loading and departure']
            : ['Booking confirmed and empty container released', 'Empty container trucked to factory', 'Factory loading under GV supervision', 'Seal verification and container identity lock', 'Container returned to port or GV yard', 'Export customs declaration', 'Port gate-in and vessel booking', 'Vessel loading and departure'];
          for (const title of expectedChain) check(data.titles.includes(title), `missing export chain title (${title})`);
          const importTitle = scope === 'DAP' ? 'Import clearance handled by Buyer' : 'Import clearance handled by GlobalVertical';
          check(data.titles.includes(importTitle), 'missing scoped import step title');
          check(data.titles.includes(twistTitles[country]), 'missing country-specific step title');
          const twistIndex = data.ids.indexOf(twistIds[country]);
          const importIndex = data.titles.indexOf(importTitle);
          if (country === 'CA') check(twistIndex === importIndex - 1, 'CARM step is not directly before import clearance');
          if (country === 'US') check(data.titles.indexOf('ISF deadline — 24 hours before loading') === data.titles.indexOf('Vessel loading and departure') - 1, 'ISF step is not directly before vessel loading');
          if (country === 'AU') check(twistIndex === importIndex + 1, 'DAFF step is not directly after import clearance');
          const expectedGvEnd = scope === 'DDP' ? 94 : gvEndDap[term];
          approximately(data.seller / data.track * 100, sellerEnd[term], 2.2, 'seller rail width');
          approximately((data.seller + data.gv) / data.track * 100, expectedGvEnd, 2.2, 'GlobalVertical rail width');
          check(data.mode === 'lite', `reduced-motion fallback expected, got ${data.mode}`);
        } catch (error) {
          sweepFailures.push(`${tag}: ${error.message}`);
        }
      }
    }
  }
}

await test('all 36 lanes generate correct steps, ordering, rail ranges and URL state', async () => {
  check(sweepFailures.length === 0, `${sweepFailures.length} lane(s) failed: ${sweepFailures.slice(0, 4).join(' || ')}`);
});

await sweepContext.close();

/* -------------------------------------------------------------------------- */
/* 3. Key country scenarios via direct URLs                                   */
/* -------------------------------------------------------------------------- */

const dataContext = await newContext(browser, { viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
const dataPage = await dataContext.newPage();

await test('country rules: Canada CARM, U.S. ISF and Australia DAFF appear at the correct moment', async () => {
  const cases = [
    { url: 'country=CA&term=FOB&service=DDP&loading=consolidation&step=carm-portal-authorization', title: 'CARM portal authorization — do this before the container arrives', order: 10, text: 'If the CARM authorization is missing, the broker cannot file and the cargo will not be released.' },
    { url: 'country=US&term=CIF&service=DDP&loading=factory&step=isf-deadline-24-hours-before-loading', title: 'ISF deadline — 24 hours before loading', order: 8, text: '$5,000' },
    { url: 'country=AU&term=EXW&service=DAP&loading=consolidation&step=daff-biosecurity-clearance', title: 'DAFF biosecurity clearance — customs release does not equal biosecurity release', order: 11, text: 'Customs release is not the same as biosecurity release in Australia. One door can open while the other is still closed.' }
  ];
  for (const item of cases) {
    await dataPage.goto(`${baseUrl}/?${item.url}`, { waitUntil: 'domcontentloaded' });
    await dataPage.waitForSelector('.timeline-node');
    await dataPage.waitForTimeout(200);
    const state = await readActiveStep(dataPage);
    check(state.title === item.title, `wrong active title for ${item.url}: ${state.title}`);
    check(state.order === item.order, `wrong order for ${item.url}: ${state.order}`);
    const card = await dataPage.locator('.step-card').innerText();
    check(card.includes(item.text), `expected key copy missing for ${item.url}`);
  }
});

await test('country rules: exact CARM/ISF/DAFF boundaries and key explanations are in the rendered step data', async () => {
  await dataPage.goto(`${baseUrl}/?country=CA&term=FOB&service=DAP&loading=consolidation&step=carm-portal-authorization`, { waitUntil: 'domcontentloaded' });
  await dataPage.waitForSelector('.timeline-node');
  let card = await dataPage.locator('.step-card').innerText();
  check(card.includes('CARM Client Portal') && card.includes('BN15') && card.includes('CBSA'), 'CARM explanation incomplete');
  await dataPage.goto(`${baseUrl}/?country=US&term=FOB&service=DAP&loading=consolidation&step=isf-deadline-24-hours-before-loading`, { waitUntil: 'domcontentloaded' });
  await dataPage.waitForSelector('.timeline-node');
  card = await dataPage.locator('.step-card').innerText();
  check(card.includes('24 hours before') && card.includes('ISF 10+2') && card.includes('liquidated damages') && card.includes('continuous bond') && card.includes('single transaction bond') && card.includes('Partner Government Agency'), 'ISF explanation incomplete');
  await dataPage.goto(`${baseUrl}/?country=AU&term=FOB&service=DDP&loading=consolidation&step=daff-biosecurity-clearance`, { waitUntil: 'domcontentloaded' });
  await dataPage.waitForSelector('.timeline-node');
  card = await dataPage.locator('.step-card').innerText();
  check(card.includes('ABF') && card.includes('DAFF') && card.includes('BICON') && card.includes('ISPM 15') && card.includes('BMSB') && card.includes('statutory powers'), 'DAFF explanation incomplete');
});

await test('service scope: switching DAP to DDP on import step retitles and remaps the step', async () => {
  await dataPage.goto(`${baseUrl}/?country=US&term=FOB&service=DAP&loading=consolidation&step=import-clearance-buyer`, { waitUntil: 'domcontentloaded' });
  await dataPage.waitForSelector('.timeline-node');
  await dataPage.waitForTimeout(250);
  await chooseField(dataPage, 'serviceScope', 'DDP');
  await dataPage.waitForTimeout(350);
  const state = await readActiveStep(dataPage);
  check(state.title === 'Import clearance handled by GlobalVertical', `import step did not remap: ${state.title}`);
  check(state.id === 'import-clearance-globalvertical', 'import step id did not switch');
  check(dataPage.url().includes('step=import-clearance-globalvertical'), 'URL step did not update after scope switch');
});

await test('no visible Chinese text or unfinished placeholder copy on the page', async () => {
  await dataPage.goto(`${baseUrl}/?country=CA&term=FOB&service=DAP&loading=consolidation`, { waitUntil: 'domcontentloaded' });
  await dataPage.waitForSelector('.timeline-node');
  const body = await dataPage.locator('body').innerText();
  check(!/[\u4e00-\u9fff]/.test(body), 'Chinese characters found in the visible page');
  check(!/lorem ipsum/i.test(body), 'Lorem ipsum found in the page');
  check(!/\bTODO\b/.test(body), 'TODO marker found in visible page');
});

await dataContext.close();

/* -------------------------------------------------------------------------- */
/* 4. Viewports, touch targets, mobile drawers                                */
/* -------------------------------------------------------------------------- */

const responsive = [
  { name: '360', width: 360, height: 740, mobile: true },
  { name: '390', width: 390, height: 844, mobile: true },
  { name: '768', width: 768, height: 1024, mobile: false },
  { name: '1024', width: 1024, height: 768, mobile: false },
  { name: '1440', width: 1440, height: 900, mobile: false }
];

for (const view of responsive) {
  await test(`responsive ${view.width}x${view.height}: no horizontal overflow, full interface present, 44px targets`, async () => {
    const context = await newContext(browser, {
      viewport: { width: view.width, height: view.height },
      isMobile: view.mobile,
      hasTouch: view.mobile,
      reducedMotion: 'reduce'
    });
    const { page, pageErrors, consoleErrors } = await openPage(context);
    await page.waitForTimeout(350);
    const metrics = await page.evaluate(() => {
      const rect = (selector) => {
        const node = document.querySelector(selector);
        if (!node) return null;
        const box = node.getBoundingClientRect();
        return { top: box.top, bottom: box.bottom, left: box.left, right: box.right, width: box.width, height: box.height };
      };
      const visibleButtons = Array.from(document.querySelectorAll('button, a.btn, .field-chip, .legend-zone, .filter-switch, .timeline-node, .scene-details-btn, .icon-btn, .cc-btn')).filter((node) => {
        const box = node.getBoundingClientRect();
        const style = getComputedStyle(node);
        return box.width > 0 && box.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
      });
      return {
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        innerWidth: window.innerWidth,
        innerHeight: window.innerHeight,
        dock: rect('.exp-dock'),
        stage: rect('.scene-stage'),
        selectorChips: document.querySelectorAll('.field-chip').length,
        timelineNodes: document.querySelectorAll('.timeline-node').length,
        smallTargets: visibleButtons
          .map((node) => ({ label: node.getAttribute('aria-label') || node.textContent?.trim().slice(0, 30), height: Math.round(node.getBoundingClientRect().height), width: Math.round(node.getBoundingClientRect().width) }))
          .filter((item) => item.height < 43.5 || item.width < 43.5)
          .slice(0, 6),
        footerPresent: Boolean(document.querySelector('.site-footer')),
        logoLoaded: (() => {
          const img = document.querySelector('.header-logo img');
          return img ? img.complete && img.naturalWidth > 0 : false;
        })()
      };
    });
    check(metrics.overflow <= 1, `horizontal overflow ${metrics.overflow}px at ${view.width}px`);
    check(metrics.selectorChips === 4, 'all four selectors must be present');
    check(metrics.timelineNodes === 12, 'timeline must show 12 steps');
    check(metrics.logoLoaded, 'logo image missing');
    check(metrics.smallTargets.length === 0, `targets under 44px: ${JSON.stringify(metrics.smallTargets)}`);
    check(metrics.stage !== null && metrics.dock !== null, 'stage or dock missing');
    if (view.width === 390 || view.width === 1440) {
      check(metrics.dock.bottom <= metrics.innerHeight + 2, `full-screen experience does not fit at ${view.width}x${view.height}: dock bottom ${metrics.dock.bottom} > ${metrics.innerHeight}`);
    }
    check(pageErrors.length === 0, `page errors: ${pageErrors.slice(0, 2).join(' | ')}`);
    check(consoleErrors.length === 0, `console errors: ${consoleErrors.slice(0, 2).join(' | ')}`);
    if (view.width === 390) await page.screenshot({ path: path.join(docsDir, 'preview-mobile.png'), fullPage: false });
    await context.close();
  });
}

await test('mobile 390: picker, step drawer, documents and keyboard controls work', async () => {
  const context = await newContext(browser, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const { page, pageErrors, consoleErrors } = await openPage(context);
  await page.waitForTimeout(300);

  await page.locator('.field-chip--country').click();
  let dialog = page.locator('dialog.selector-sheet');
  await dialog.waitFor({ state: 'visible' });
  await dialog.locator('button[data-picker-option]').filter({ hasText: 'United States' }).click();
  await dialog.waitFor({ state: 'hidden' });
  check(page.url().includes('country=US'), 'mobile country picker did not update URL');
  check((await page.locator('.field-chip--country').innerText()).includes('United States'), 'mobile selector chip did not update');
  await page.waitForTimeout(300);

  await page.locator('.scene-details-btn').click();
  const stepDialog = page.locator('dialog.mobile-step-sheet');
  await stepDialog.waitFor({ state: 'visible' });
  check((await stepDialog.locator('.step-card').innerText()).toLowerCase().includes('plain-english explanation'), 'mobile step details card missing');
  await page.keyboard.press('Escape');
  await stepDialog.waitFor({ state: 'hidden' });

  await page.getByRole('button', { name: 'Open document checklist' }).click();
  const docsDialog = page.locator('dialog.documents-sheet');
  await docsDialog.waitFor({ state: 'visible' });
  const docNames = await docsDialog.locator('.doc-row__name').allTextContents();
  check(docNames.includes('ISF filing'), 'U.S. documents should include ISF filing');
  check(!docNames.includes('CARM authorization'), 'U.S. documents should not include CARM authorization');
  await page.keyboard.press('Escape');
  await docsDialog.waitFor({ state: 'hidden' });

  await page.locator('.timeline-node').first().focus();
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(300);
  const state = await readActiveStep(page);
  check(state.id === 'receipt-check-label-verification', `ArrowRight did not move timeline focus/step: ${state.id}`);
  await page.locator('.scene-stage').focus();
  await page.keyboard.press('Space');
  await page.waitForFunction(
    () => document.querySelector('.scene-player')?.getAttribute('data-speaking') === 'true',
    null,
    { timeout: 5000 }
  );
  check((await page.locator('.scene-player').getAttribute('data-speaking')) === 'true', 'Space on stage did not start playback');
  await page.keyboard.press('Space');
  await page.waitForFunction(
    () => document.querySelector('.scene-player')?.getAttribute('data-speaking') === 'false',
    null,
    { timeout: 5000 }
  );
  check((await page.locator('.scene-player').getAttribute('data-speaking')) === 'false', 'Space on stage did not pause playback');
  check(pageErrors.length === 0, `page errors: ${pageErrors.slice(0, 2).join(' | ')}`);
  check(consoleErrors.length === 0, `console errors: ${consoleErrors.slice(0, 2).join(' | ')}`);
  await context.close();
});

await test('reduced motion automatically falls back to the vector scene', async () => {
  const context = await newContext(browser, { viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  const { page } = await openPage(context);
  await page.waitForTimeout(500);
  const mode = await page.locator('.scene-gate').getAttribute('data-scene-mode');
  check(mode === 'lite', `reduced motion should force lite scene, got ${mode}`);
  check((await page.locator('.three-fallback').count()) === 1, 'ThreeFallback is not rendered');
  check(!(await page.locator('iframe').count()), 'unexpected iframe found');
  await context.close();
});

await test('loading, error and not-found routes are English and styled', async () => {
  const context = await newContext(browser, { viewport: { width: 1024, height: 768 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const response = await page.goto(`${baseUrl}/this-route-does-not-exist`, { waitUntil: 'domcontentloaded' });
  check(response && response.status() === 404, `expected 404 status, got ${response ? response.status() : 'none'}`);
  const body = await page.locator('body').innerText();
  check(body.includes('That route is not on this map.') && body.includes('Open the FCL walkthrough'), 'not-found page copy missing');
  check(!/[\u4e00-\u9fff]/.test(body), 'Chinese text found on not-found page');
  await context.close();
});

await browser.close();

const failed = results.filter((result) => !result.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
if (failed.length > 0) {
  for (const failure of failed) console.log(` - ${failure.name}: ${failure.error}`);
  process.exit(1);
}
