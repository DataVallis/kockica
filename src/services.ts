import type * as CC from 'vanilla-cookieconsent';
import type { OptionalCategory, ServiceKey } from './types';

export interface ServicePreset {
  category: OptionalCategory;
  label: string;
  /** Cookies this service sets; erased when the visitor rejects or withdraws. */
  cookies: CC.CookieItem[];
  onAccept?: () => void;
  onReject?: () => void;
}

type AnyFn = (...args: unknown[]) => void;
const call = (name: string, ...args: unknown[]): void => {
  const fn = (window as unknown as Record<string, unknown>)[name];
  if (typeof fn === 'function') (fn as AnyFn)(...args);
};

/**
 * Presets for common third-party services.
 * Scripts themselves are blocked with `type="text/plain" data-category="…"` (see README);
 * Google tags are controlled through Consent Mode v2 instead of being blocked.
 */
export const SERVICE_PRESETS: Record<ServiceKey, ServicePreset> = {
  ga4: {
    category: 'analytics',
    label: 'Google Analytics 4',
    cookies: [{ name: /^_ga/ }, { name: '_gid' }],
  },
  gtm: {
    category: 'analytics',
    label: 'Google Tag Manager',
    cookies: [],
  },
  googleAds: {
    category: 'marketing',
    label: 'Google Ads',
    cookies: [{ name: /^_gcl/ }],
  },
  metaPixel: {
    category: 'marketing',
    label: 'Meta Pixel',
    cookies: [{ name: '_fbp' }, { name: '_fbc' }],
    onAccept: () => call('fbq', 'consent', 'grant'),
    onReject: () => call('fbq', 'consent', 'revoke'),
  },
  hotjar: {
    category: 'analytics',
    label: 'Hotjar',
    cookies: [{ name: /^_hj/ }],
  },
  clarity: {
    category: 'analytics',
    label: 'Microsoft Clarity',
    cookies: [{ name: '_clck' }, { name: '_clsk' }],
    onAccept: () => call('clarity', 'consent', true),
    onReject: () => call('clarity', 'consent', false),
  },
  youtube: {
    category: 'marketing',
    label: 'YouTube',
    cookies: [],
  },
  googleMaps: {
    category: 'functional',
    label: 'Google Maps',
    cookies: [],
  },
};

export function isServiceKey(value: string): value is ServiceKey {
  return Object.prototype.hasOwnProperty.call(SERVICE_PRESETS, value);
}
