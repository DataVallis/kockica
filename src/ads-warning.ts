/**
 * Kockica is not a Google-certified CMP and does not implement IAB TCF. Google requires one for personalised ads
 * (AdSense, Ad Manager, AdMob) in the EEA, UK and Switzerland. When a page loads those ad scripts, tell the developer
 * in the console once — the banner itself still works.
 */

const AD_SCRIPTS = [/\/\/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/i, /\/\/securepubads\.g\.doubleclick\.net\/tag\/js\/gpt\.js/i];

export const ADS_WARNING =
  '[Kockica] This page loads Google AdSense / Ad Manager. Kockica is not a Google-certified CMP and does not implement ' +
  'IAB TCF, so Google serves only non-personalised or limited ads to visitors in the EEA, UK and Switzerland. ' +
  'Use a Google-certified TCF CMP on pages that need personalised ads.';

/** The src of the first Google ad-serving script on the page, or null. */
export function findAdsWithoutTcf(doc: Document): string | null {
  for (const script of Array.from(doc.querySelectorAll('script[src]'))) {
    const src = script.getAttribute('src') ?? '';
    if (AD_SCRIPTS.some((re) => re.test(src))) return src;
  }
  return null;
}

let warned = false;

/** Warn once per page view. */
export function warnIfAdsWithoutTcf(doc: Document = document): void {
  if (warned || typeof console === 'undefined') return;
  if (findAdsWithoutTcf(doc)) {
    warned = true;
    console.warn(ADS_WARNING);
  }
}
