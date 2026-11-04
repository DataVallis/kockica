import { initConsent } from '../../src/index';

describe('initConsent (jsdom)', () => {
  it('sets denied Consent Mode defaults before anything else and renders the banner', async () => {
    document.documentElement.lang = 'sl';
    const api = initConsent({
      siteId: 'test',
      controller: { name: 'Test d.o.o.' },
      policyUrl: '/piskotki',
      services: ['ga4', 'metaPixel'],
    });

    const dataLayer = (window as unknown as { dataLayer: IArguments[] }).dataLayer;
    const first = Array.from(dataLayer[0] ?? []);
    expect(first[0]).toBe('consent');
    expect(first[1]).toBe('default');
    expect(first[2]).toMatchObject({ ad_storage: 'denied', ad_user_data: 'denied', analytics_storage: 'denied' });

    await vi.waitFor(() => expect(document.querySelector('#cc-main .cm')).not.toBeNull());
    const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('#cc-main .cm__btn')).map((b) =>
      b.textContent?.trim(),
    );
    expect(buttons).toEqual(expect.arrayContaining(['Sprejmi vse', 'Zavrni vse', 'Nastavitve']));
    expect(api.acceptedCategory('analytics')).toBe(false);
    expect(api.acceptedCategory('necessary')).toBe(true);
    expect(api.getState()).toBeNull();
  });

  it('returns the same instance on a second call', () => {
    const a = initConsent({ siteId: 'x', controller: { name: 'X' }, policyUrl: '/p' });
    const b = initConsent({ siteId: 'y', controller: { name: 'Y' }, policyUrl: '/p' });
    expect(a).toBe(b);
  });
});
