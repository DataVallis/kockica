import { applyIframes } from '../../src/iframes';

const texts = {
  notice: (title: string) => `Needs consent to ${title}`,
  button: 'Allow and show',
  categoryTitle: (c: string) => (c === 'marketing' ? 'Advertising cookies' : c),
};

function setup(): HTMLIFrameElement {
  document.body.innerHTML =
    '<iframe id="v" data-kockica-category="marketing" data-src="https://www.youtube-nocookie.com/embed/abc"></iframe>';
  return document.getElementById('v') as HTMLIFrameElement;
}

describe('consent-gated iframes', () => {
  it('keeps the iframe empty and shows a placeholder without consent', () => {
    const frame = setup();
    applyIframes(['necessary'], texts, () => {});
    expect(frame.hasAttribute('src')).toBe(false);
    expect(frame.hidden).toBe(true);
    const box = document.querySelector('.kockica-iframe-placeholder');
    expect(box?.textContent).toContain('Needs consent to Advertising cookies');
  });

  it('does not add a second placeholder when applied again', () => {
    setup();
    applyIframes(['necessary'], texts, () => {});
    applyIframes(['necessary'], texts, () => {});
    expect(document.querySelectorAll('.kockica-iframe-placeholder')).toHaveLength(1);
  });

  it('asks to allow the iframe category when the placeholder button is clicked', () => {
    setup();
    const allow = vi.fn();
    applyIframes(['necessary'], texts, allow);
    (document.querySelector('.kockica-iframe-placeholder button') as HTMLButtonElement).click();
    expect(allow).toHaveBeenCalledWith('marketing');
  });

  it('loads the iframe and removes the placeholder once the category is accepted', () => {
    const frame = setup();
    applyIframes(['necessary'], texts, () => {});
    applyIframes(['necessary', 'marketing'], texts, () => {});
    expect(frame.getAttribute('src')).toBe('https://www.youtube-nocookie.com/embed/abc');
    expect(frame.hidden).toBe(false);
    expect(document.querySelector('.kockica-iframe-placeholder')).toBeNull();
  });

  it('unloads the iframe again when consent is withdrawn', () => {
    const frame = setup();
    applyIframes(['necessary', 'marketing'], texts, () => {});
    applyIframes(['necessary'], texts, () => {});
    expect(frame.hasAttribute('src')).toBe(false);
    expect(document.querySelector('.kockica-iframe-placeholder')).not.toBeNull();
  });

  it('escapes placeholder text', () => {
    setup();
    applyIframes(['necessary'], { ...texts, button: '<b>x</b>' }, () => {});
    expect(document.querySelector('.kockica-iframe-placeholder button')?.innerHTML).toBe('&lt;b&gt;x&lt;/b&gt;');
  });
});
