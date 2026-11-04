# Product spec — Kockica (cookie consent by Data Vallis)

## Who it is for
- **Site owners** (Data Vallis clients: hotels, tourism, small businesses) who must comply with GDPR / ePrivacy / ZEKom-2.
- **Data Vallis** (installer): one consistent banner on every client site, a reference and a recurring service (consent log, maintenance).
- **Visitors:** a clear, honest choice that is easy to change.

## Visitor flows
1. **First visit.** Banner (first layer): title, purposes, controller, link to the policy, buttons *Accept all*, *Reject all*, *Settings*. Nothing optional runs. Gated iframes show a placeholder.
2. **Accept all / Reject all.** Choice stored in the `kockica_consent` cookie for 182 days; Consent Mode updated; one log record.
3. **Settings.** Second layer: intro, *Necessary* (always on, locked), one toggle per offered category with its services, *More information* with policy link and controller. Buttons *Accept all*, *Reject all*, *Save choice*. All toggles start off.
4. **Change / withdraw.** A small single-colour cubes button (bottom left or right), or any `[data-kockica-preferences]` link on the site, opens the second layer. Rejecting a category erases the cookies of its services and unloads its iframes.
5. **Iframe placeholder.** "Allow and show" accepts that one category (logged as `custom`).
6. **Revision.** When the site bumps `revision`, everyone is asked again.

## Exact rules
| Rule | Value |
| --- | --- |
| Consent cookie | `kockica_consent`, SameSite=Lax, first-party |
| Lifetime | 182 days default, 1–395 allowed |
| Categories | necessary (locked) · functional · analytics · marketing |
| Category shown when | a configured service uses it, or it is listed in `categories` |
| Consent Mode signals | functional → functionality_storage, personalization_storage · analytics → analytics_storage · marketing → ad_storage, ad_user_data, ad_personalization · security_storage always granted |
| Log `action` | `accept_all` = every offered optional category · `reject_all` = none · `custom` = some |
| Built-in languages | 22: en, sl, de, hr, it, fr, es, pt, nl, da, pl, cs, sk, hu, bg, uk, ru, el, sq, sv, fi, nb (`no`/`nn` → `nb`) — English bundled, the rest loaded per page (ADR-023); other languages via `translations` (fallback English) |
| Branding | "Omogoča Kockica · Data Vallis" credit, nofollow, can be turned off |
| Revisit button | 36 px, single colour, translucent; can be turned off when the site has a footer link |

## Out of scope for 0.1
Cookie scanner, dashboard, hosted log service, IAB TCF, geo-targeting, US opt-out templates, cookie tables per service.
