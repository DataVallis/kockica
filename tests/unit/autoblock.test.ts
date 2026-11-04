import { startAutoBlocking, type AutoBlocker } from '../../src/autoblock';
import type { Tracker } from '../../src/trackers';

const tick = () => new Promise((r) => setTimeout(r, 0));

let blocker: AutoBlocker | null = null;
let accepted: string[] = ['necessary'];
const detectedNow: string[] = [];

function start(opts: { advancedGoogle?: boolean } = {}): AutoBlocker {
  blocker = startAutoBlocking({
    isAllowed: (c) => accepted.includes(c),
    shouldBlock: (t: Tracker) => !t.neverBlock && !(t.google && opts.advancedGoogle),
    onDetect: (t) => detectedNow.push(t.id),
  });
  return blocker;
}

beforeEach(() => {
  accepted = ['necessary'];
  detectedNow.length = 0;
  document.head.innerHTML = '';
  document.body.innerHTML = '';
});
afterEach(() => blocker?.stop());

describe('auto-blocking', () => {
  it('blocks a known tracker script inserted into the page and detects it', async () => {
    start();
    const s = document.createElement('script');
    s.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(s);
    await tick();
    expect(s.getAttribute('type')).toBe('text/plain');
    expect(s.getAttribute('data-kockica-blocked')).toBe('metaPixel');
    expect(blocker!.detected()).toEqual(['metaPixel']);
  });

  it('blocks at src assignment, before insertion (tag snippets)', () => {
    start();
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://static.hotjar.com/c/hotjar-1.js';
    expect(s.getAttribute('type')).toBe('text/plain');
    expect(s.isConnected).toBe(false);
  });

  it('keeps a script blocked when a snippet sets its type afterwards', () => {
    start();
    const s = document.createElement('script');
    s.src = 'https://www.clarity.ms/tag/abc';
    s.type = 'text/javascript';
    expect(s.getAttribute('type')).toBe('text/plain');
    s.setAttribute('type', 'text/javascript');
    expect(s.getAttribute('type')).toBe('text/plain');
  });

  it('blocks via setAttribute("src") too', () => {
    start();
    const s = document.createElement('script');
    s.setAttribute('src', 'https://analytics.tiktok.com/i18n/pixel/events.js');
    expect(s.getAttribute('type')).toBe('text/plain');
  });

  it('leaves unknown scripts alone', async () => {
    start();
    const s = document.createElement('script');
    s.src = 'https://example.com/app.js';
    document.head.appendChild(s);
    await tick();
    expect(s.hasAttribute('type')).toBe(false);
    expect(blocker!.detected()).toEqual([]);
  });

  it('does not block an already accepted category', async () => {
    accepted = ['necessary', 'marketing'];
    start();
    const s = document.createElement('script');
    s.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(s);
    await tick();
    expect(s.hasAttribute('type')).toBe(false);
    expect(blocker!.detected()).toEqual(['metaPixel']);
  });

  it('googleMode advanced: detects Google tags but does not block them', () => {
    start({ advancedGoogle: true });
    const s = document.createElement('script');
    s.src = 'https://www.googletagmanager.com/gtag/js?id=G-TEST';
    expect(s.hasAttribute('type')).toBe(false);
    expect(blocker!.detected()).toEqual(['ga4']);
  });

  it('googleMode basic: blocks Google Analytics, never GTM', () => {
    start({ advancedGoogle: false });
    const ga = document.createElement('script');
    ga.src = 'https://www.googletagmanager.com/gtag/js?id=G-TEST';
    const gtm = document.createElement('script');
    gtm.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-X';
    expect(ga.getAttribute('type')).toBe('text/plain');
    expect(gtm.hasAttribute('type')).toBe(false);
  });

  it('moves a tracker iframe src to data-src and tags its category', async () => {
    start();
    document.body.innerHTML = '<iframe id="v" src="https://www.youtube-nocookie.com/embed/abc"></iframe>';
    await tick();
    const f = document.getElementById('v') as HTMLIFrameElement;
    expect(f.hasAttribute('src')).toBe(false);
    expect(f.getAttribute('data-src')).toBe('https://www.youtube-nocookie.com/embed/abc');
    expect(f.getAttribute('data-kockica-category')).toBe('marketing');
  });

  it('release() re-creates blocked scripts of accepted categories only', async () => {
    start();
    const pixel = document.createElement('script');
    pixel.src = 'https://connect.facebook.net/en_US/fbevents.js';
    pixel.setAttribute('async', ''); // jsdom has no script.async property
    const hj = document.createElement('script');
    hj.src = 'https://static.hotjar.com/c/hotjar-1.js';
    document.head.append(pixel, hj);
    await tick();

    blocker!.release(['necessary', 'marketing']);
    const scripts = Array.from(document.head.querySelectorAll('script'));
    const freshPixel = scripts.find((s) => s.src.includes('facebook'));
    expect(freshPixel).not.toBe(pixel);
    expect(freshPixel?.hasAttribute('type')).toBe(false);
    expect(freshPixel?.hasAttribute('data-kockica-blocked')).toBe(false);
    expect(freshPixel?.hasAttribute('async')).toBe(true);
    expect(hj.getAttribute('type')).toBe('text/plain'); // analytics not accepted
  });

  it('release() restores the original type of a not-yet-inserted script', () => {
    start();
    const s = document.createElement('script');
    s.src = 'https://www.clarity.ms/tag/abc';
    s.type = 'module';
    blocker!.release(['necessary', 'analytics']);
    expect(s.getAttribute('type')).toBe('module');
  });

  it('stop() restores document.createElement', () => {
    const original = document.createElement;
    start();
    expect(document.createElement).not.toBe(original);
    blocker!.stop();
    blocker = null;
    expect(document.createElement).toBe(original);
  });
});
