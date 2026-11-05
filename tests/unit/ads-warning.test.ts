import { ADS_WARNING, findAdsWithoutTcf } from '../../src/ads-warning';

describe('warning when Google ads need a certified TCF CMP', () => {
  beforeEach(() => {
    document.head.innerHTML = '';
    document.body.innerHTML = '';
  });

  it.each([
    'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1',
    'https://securepubads.g.doubleclick.net/tag/js/gpt.js',
  ])('finds %s', (src) => {
    const s = document.createElement('script');
    s.setAttribute('src', src);
    document.head.appendChild(s);
    expect(findAdsWithoutTcf(document)).toBe(src);
  });

  it('stays quiet without ad scripts (Google Analytics and Ads conversion tags are fine)', () => {
    document.head.innerHTML =
      '<script src="https://www.googletagmanager.com/gtag/js?id=G-1"></script><script src="https://www.googletagmanager.com/gtag/js?id=AW-1"></script>';
    expect(findAdsWithoutTcf(document)).toBeNull();
  });

  it('says what to do', () => {
    expect(ADS_WARNING).toMatch(/not a Google-certified CMP/);
    expect(ADS_WARNING).toMatch(/IAB TCF/);
    expect(ADS_WARNING).toMatch(/EEA, UK and Switzerland/);
  });
});
