"""Measure contrast on the rendered app and check the focus indicator."""
import os

from playwright.sync_api import sync_playwright

BASE = os.environ["VERIFY_BASE"]
SHOTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "shots")
os.makedirs(SHOTS, exist_ok=True)

CONTRAST_JS = """() => {
  const parse = (c) => c.match(/[\\d.]+/g).slice(0,3).map(Number);
  const lum = ([r,g,b]) => {
    const f = (v) => { v/=255; return v<=0.03928 ? v/12.92 : ((v+0.055)/1.055)**2.4; };
    return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b);
  };
  const ratio = (a,b) => {
    const [x,y] = [lum(parse(a)), lum(parse(b))].sort((m,n)=>n-m);
    return (x+0.05)/(y+0.05);
  };
  const cs = getComputedStyle(document.documentElement);
  const canvas = getComputedStyle(document.body).backgroundColor;
  const tok = (n) => cs.getPropertyValue(n).trim();
  const hex2rgb = (h) => {
    h = h.replace('#','');
    return `rgb(${parseInt(h.slice(0,2),16)}, ${parseInt(h.slice(2,4),16)}, ${parseInt(h.slice(4,6),16)})`;
  };
  const out = { tokens: {}, dots: [] };
  for (const n of ['--muted','--faint','--line','--line-strong','--ink']) {
    out.tokens[n] = { value: tok(n), ratio: +ratio(hex2rgb(tok(n)), canvas).toFixed(2) };
  }
  // Every project dot actually painted in the list.
  document.querySelectorAll('a[href^="/projects/"] svg').forEach((el) => {
    const c = getComputedStyle(el).color;
    out.dots.push(+ratio(c, canvas).toFixed(2));
  });
  return out;
}"""

with sync_playwright() as pw:
    b = pw.chromium.launch()
    page = b.new_page(viewport={"width": 1280, "height": 900})
    page.goto(BASE, wait_until="networkidle")
    page.wait_for_timeout(1200)

    data = page.evaluate(CONTRAST_JS)
    print("Tokens vs canvas:")
    floors = {"--muted": 4.5, "--faint": 4.5, "--line-strong": 3.0, "--ink": 4.5}
    fails = 0
    for name, info in data["tokens"].items():
        floor = floors.get(name)
        verdict = "" if floor is None else (" OK" if info["ratio"] >= floor else " FAIL")
        if floor and info["ratio"] < floor:
            fails += 1
        print(f"  {name:<14} {info['value']:<9} {info['ratio']:>6}:1{verdict}")

    print(f"\nProject marks ({len(data['dots'])}), floor 3.0:1:")
    print(f"  min {min(data['dots'])}:1  max {max(data['dots'])}:1")
    if min(data["dots"]) < 3.0:
        fails += 1
        print("  FAIL — a mark falls below 3:1")
    else:
        print("  OK — all marks clear 3:1")

    # Focus indicator: tab to the first control and confirm a real outline.
    page.keyboard.press("Tab")
    page.wait_for_timeout(300)
    focus = page.evaluate("""() => {
      const el = document.activeElement;
      const cs = getComputedStyle(el);
      return { tag: el.tagName, outlineWidth: cs.outlineWidth, outlineStyle: cs.outlineStyle };
    }""")
    ok = focus["outlineStyle"] != "none" and float(focus["outlineWidth"].replace("px", "")) >= 2
    print(f"\nFocus indicator on <{focus['tag']}>: {focus['outlineWidth']} "
          f"{focus['outlineStyle']} -> {'OK' if ok else 'FAIL'}")
    if not ok:
        fails += 1
    page.screenshot(path=f"{SHOTS}/60-a11y-directory.png")
    b.close()

print(f"\n{'ALL CHECKS PASS' if fails == 0 else f'{fails} FAILURES'}")
