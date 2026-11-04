const BUTTON_ID = 'kockica-revisit';

/**
 * Data Vallis cubes mark, single colour (assets/datavallis-icon-black.svg with fill="currentColor"),
 * inlined so the CDN build needs no extra request. It takes the button's text colour, so it blends into any site.
 */
export const CUBES_SVG =
  '<svg viewBox="0 0 79.44 55.88" aria-hidden="true" focusable="false">' +
  '<path d="M10.651,7.911H1.48A1.482,1.482,0,0,0,0,9.391v9.173a1.482,1.482,0,0,0,1.48,1.478h9.171a1.481,1.481,0,0,0,1.48-1.478V9.391a1.481,1.481,0,0,0-1.48-1.48" transform="translate(0 6.593)" fill="currentColor"/>' +
  '<path d="M31.73,8.643H40.9a.747.747,0,0,1,.746.748v9.173a.747.747,0,0,1-.746.746H31.73a.747.747,0,0,1-.746-.746V9.391a.747.747,0,0,1,.746-.748M40.9,7.911H31.73a1.481,1.481,0,0,0-1.478,1.48v9.173a1.48,1.48,0,0,0,1.478,1.478H40.9a1.48,1.48,0,0,0,1.478-1.478V9.391A1.481,1.481,0,0,0,40.9,7.911" transform="translate(25.214 6.593)" fill="currentColor"/>' +
  '<path d="M10.651,27.283H1.48a.746.746,0,0,1-.746-.744V17.364a.747.747,0,0,1,.746-.748h9.171a.748.748,0,0,1,.748.748v9.175a.747.747,0,0,1-.748.744m0-11.4H1.48A1.481,1.481,0,0,0,0,17.364v9.175a1.48,1.48,0,0,0,1.48,1.474h9.171a1.479,1.479,0,0,0,1.48-1.474V17.364a1.48,1.48,0,0,0-1.48-1.478" transform="translate(0 13.24)" fill="currentColor"/>' +
  '<path d="M18.961,17.364v9.175a.748.748,0,0,1-.746.744H9.044a.746.746,0,0,1-.748-.744V17.364a.746.746,0,0,1,.748-.748h9.171a.748.748,0,0,1,.746.748m-.746-1.478H9.044a1.48,1.48,0,0,0-1.48,1.478v9.175a1.479,1.479,0,0,0,1.48,1.474h9.171a1.48,1.48,0,0,0,1.478-1.474V17.364a1.48,1.48,0,0,0-1.478-1.478" transform="translate(6.304 13.24)" fill="currentColor"/>' +
  '<path d="M33.339,15.886H24.168a1.481,1.481,0,0,0-1.48,1.478v9.175a1.48,1.48,0,0,0,1.48,1.476h9.171a1.482,1.482,0,0,0,1.48-1.476V17.364a1.482,1.482,0,0,0-1.48-1.478" transform="translate(18.91 13.24)" fill="currentColor"/>' +
  '<path d="M40.9,15.886H31.73a1.479,1.479,0,0,0-1.478,1.478v9.175a1.479,1.479,0,0,0,1.478,1.476H40.9a1.479,1.479,0,0,0,1.478-1.476V17.364A1.479,1.479,0,0,0,40.9,15.886" transform="translate(25.214 13.24)" fill="currentColor"/>' +
  '<path d="M47.363,0H38.19a1.481,1.481,0,0,0-1.478,1.48v9.171a1.48,1.48,0,0,0,1.478,1.478h9.173a1.482,1.482,0,0,0,1.48-1.478V1.48A1.482,1.482,0,0,0,47.363,0" transform="translate(30.598 -0.001)" fill="currentColor"/>' +
  '<path d="M10.651,35.259H1.48a.747.747,0,0,1-.746-.748V25.339a.747.747,0,0,1,.746-.748h9.171a.748.748,0,0,1,.748.748v9.173a.748.748,0,0,1-.748.748m0-11.4H1.48A1.482,1.482,0,0,0,0,25.339v9.173a1.481,1.481,0,0,0,1.48,1.478h9.171a1.48,1.48,0,0,0,1.48-1.478V25.339a1.481,1.481,0,0,0-1.48-1.48" transform="translate(0 19.885)" fill="currentColor"/>' +
  '<path d="M18.215,23.859H9.044a1.481,1.481,0,0,0-1.48,1.48v9.173a1.48,1.48,0,0,0,1.48,1.478h9.171a1.48,1.48,0,0,0,1.478-1.478V25.339a1.482,1.482,0,0,0-1.478-1.48" transform="translate(6.304 19.885)" fill="currentColor"/>' +
  '<path d="M26.523,25.339v9.173a.747.747,0,0,1-.746.748H16.606a.748.748,0,0,1-.748-.748V25.339a.748.748,0,0,1,.748-.748h9.171a.747.747,0,0,1,.746.748m-.746-1.48H16.606a1.481,1.481,0,0,0-1.48,1.48v9.173a1.48,1.48,0,0,0,1.48,1.478h9.171a1.481,1.481,0,0,0,1.48-1.478V25.339a1.482,1.482,0,0,0-1.48-1.48" transform="translate(12.607 19.885)" fill="currentColor"/>' +
  '<path d="M23.421,34.51V25.337a.746.746,0,0,1,.748-.748h9.169a.747.747,0,0,1,.746.748V34.51a.747.747,0,0,1-.746.748H24.169a.746.746,0,0,1-.748-.748m.748,1.48h9.169a1.484,1.484,0,0,0,1.481-1.48V25.337a1.482,1.482,0,0,0-1.481-1.478H24.169a1.482,1.482,0,0,0-1.481,1.478V34.51a1.484,1.484,0,0,0,1.481,1.48" transform="translate(18.91 19.885)" fill="currentColor"/>' +
  '<path d="M31.73,24.591H40.9a.747.747,0,0,1,.746.748v9.173a.747.747,0,0,1-.746.748H31.73a.747.747,0,0,1-.746-.748V25.339a.747.747,0,0,1,.746-.748m9.173-.732H31.73a1.481,1.481,0,0,0-1.478,1.48v9.173a1.479,1.479,0,0,0,1.478,1.478H40.9a1.479,1.479,0,0,0,1.478-1.478V25.339a1.481,1.481,0,0,0-1.478-1.48" transform="translate(25.214 19.885)" fill="currentColor"/>' +
  '<path d="M8.829,16.924H1.566a.528.528,0,0,0-.526.528v7.264a.528.528,0,0,0,.526.528H8.829a.528.528,0,0,0,.528-.528V17.452a.528.528,0,0,0-.528-.528" transform="translate(0.867 14.105)" fill="currentColor"/>' +
  '<path d="M23.953,24.9H16.692a.526.526,0,0,0-.526.526v7.264a.527.527,0,0,0,.526.528h7.261a.528.528,0,0,0,.528-.528V25.425a.528.528,0,0,0-.528-.526" transform="translate(13.474 20.752)" fill="currentColor"/>' +
  '<path d="M.288,0H8.03a.288.288,0,0,1,.288.288V8.03a.287.287,0,0,1-.287.287H.288A.288.288,0,0,1,0,8.029V.288A.288.288,0,0,1,.288,0Z" transform="translate(57.37 45.651)" fill="currentColor"/>' +
  '</svg>';

/**
 * Small, quiet floating button that reopens the preferences, so withdrawing is as easy as consenting (GDPR 7(3)).
 * Sites that do not want it set `revisitButton: false` and add a link with `data-kockica-preferences` instead.
 */
export function mountRevisitButton(label: string, onClick: () => void): HTMLButtonElement {
  const existing = document.getElementById(BUTTON_ID);
  if (existing instanceof HTMLButtonElement) {
    existing.setAttribute('aria-label', label);
    existing.title = label;
    return existing;
  }
  const button = document.createElement('button');
  button.id = BUTTON_ID;
  button.type = 'button';
  button.className = 'kockica-revisit';
  button.setAttribute('aria-label', label);
  button.title = label;
  button.innerHTML = CUBES_SVG;
  button.addEventListener('click', onClick);
  document.body.appendChild(button);
  return button;
}

export function unmountRevisitButton(): void {
  document.getElementById(BUTTON_ID)?.remove();
}

export const PREFERENCES_ATTRIBUTE = 'data-kockica-preferences';

let linksBound = false;

/**
 * Any element with `data-kockica-preferences` (e.g. a footer link "Nastavitve piškotkov") opens the preferences.
 * One delegated listener, so links added later (SPA navigation) work too.
 */
export function bindPreferenceLinks(onClick: () => void): void {
  if (linksBound) return;
  linksBound = true;
  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target.closest(`[${PREFERENCES_ATTRIBUTE}]`) : null;
    if (!target) return;
    event.preventDefault();
    onClick();
  });
}
