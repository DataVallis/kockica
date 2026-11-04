import { readFileSync } from 'node:fs';
import { bindPreferenceLinks, CUBES_SVG, mountRevisitButton, unmountRevisitButton } from '../../src/revisit';

describe('revisit button', () => {
  afterEach(() => unmountRevisitButton());

  it('uses the official Data Vallis cubes mark, single colour (same paths as assets/datavallis-icon-black.svg)', () => {
    const asset = readFileSync('assets/datavallis-icon-black.svg', 'utf8');
    const assetPaths = asset.match(/ d="[^"]+"/g) ?? [];
    expect(assetPaths.length).toBe(15);
    for (const d of assetPaths) expect(CUBES_SVG).toContain(d);
    // Discreet: no brand colours, the icon follows the button's text colour.
    for (const colour of ['#1db682', '#84d860', '#feef2f', '#000000']) expect(CUBES_SVG).not.toContain(colour);
    expect(CUBES_SVG.match(/fill="currentColor"/g)).toHaveLength(15);
  });

  it('is decorative inside a labelled button', () => {
    const button = mountRevisitButton('Nastavitve piškotkov', () => {});
    expect(button.getAttribute('aria-label')).toBe('Nastavitve piškotkov');
    expect(button.type).toBe('button');
    expect(button.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('mounts only once and calls the handler on click', () => {
    const onClick = vi.fn();
    const a = mountRevisitButton('A', onClick);
    const b = mountRevisitButton('B', onClick);
    expect(a).toBe(b);
    expect(document.querySelectorAll('#kockica-revisit')).toHaveLength(1);
    expect(b.getAttribute('aria-label')).toBe('B');
    b.click();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('opens the preferences from any element with data-kockica-preferences, also ones added later', () => {
    const open = vi.fn();
    bindPreferenceLinks(open);
    bindPreferenceLinks(open); // second call must not add a second listener
    document.body.innerHTML = '<footer><a href="#" data-kockica-preferences><span>Nastavitve piškotkov</span></a></footer>';
    (document.querySelector('span') as HTMLElement).click();
    expect(open).toHaveBeenCalledTimes(1);
    const late = document.createElement('button');
    late.setAttribute('data-kockica-preferences', '');
    document.body.appendChild(late);
    late.click();
    expect(open).toHaveBeenCalledTimes(2);
    document.body.click();
    expect(open).toHaveBeenCalledTimes(2);
  });
});
