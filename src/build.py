"""Builds the static site: wraps each page body in src/pages with the shared
head, header and footer, and expands {{GEAR:teeth}} / {{ICON:name}} tokens.
Run:  python src/build.py      -> writes ../site/*.html
"""
import math, re, pathlib

ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT.parent / "site"

SITE = {
    "email": "info@sspengineering.com",
    "phone": "+91 98765 43210",          # TODO: confirm real number with client
    "phone_href": "+919876543210",
}

NAV = [("index.html", "Home"), ("about.html", "About"), ("services.html", "Services"),
       ("industries.html", "Industries"), ("clients.html", "Clients"), ("contact.html", "Contact")]


def gear(teeth=12, r_out=100, r_in=84, r_hole=30, cls="", attrs=""):
    """Gear outline path as inline SVG (viewBox -110..110)."""
    pts = []
    step = 2 * math.pi / teeth
    for i in range(teeth):
        a = i * step
        for frac, r in ((0.0, r_in), (0.12, r_out), (0.38, r_out), (0.5, r_in)):
            ang = a + frac * step
            pts.append((r * math.cos(ang), r * math.sin(ang)))
        pts.append((r_in * math.cos(a + step), r_in * math.sin(a + step)))
    d = "M" + " L".join(f"{x:.2f} {y:.2f}" for x, y in pts) + " Z"
    hole = f"M {r_hole} 0 A {r_hole} {r_hole} 0 1 0 {-r_hole} 0 A {r_hole} {r_hole} 0 1 0 {r_hole} 0 Z"
    return (f'<svg class="{cls}" {attrs} viewBox="-110 -110 220 220" aria-hidden="true">'
            f'<path fill="currentColor" fill-rule="evenodd" d="{d} {hole}"/></svg>')


ICONS = {
    "arrow": '<svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 12L12 2M12 2H4M12 2v8" stroke="currentColor" stroke-width="1.8"/></svg>',
    "arrow-r": '<svg width="18" height="12" viewBox="0 0 18 12" fill="none"><path d="M0 6h16M11 1l5 5-5 5" stroke="currentColor" stroke-width="1.8"/></svg>',
    "pin": '<svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M12 22s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12z" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="10" r="2.6" stroke="currentColor" stroke-width="1.8"/></svg>',
    "shield": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5l8-3z" stroke="currentColor" stroke-width="1.8"/><path d="M8.5 12l2.5 2.5 4.5-5" stroke="currentColor" stroke-width="1.8"/></svg>',
    "check": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><rect x="3" y="3" width="18" height="18" rx="4" stroke="currentColor" stroke-width="1.8"/><path d="M7.5 12.5l3 3 6-7" stroke="currentColor" stroke-width="1.8"/></svg>',
    "bolt": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    "mail": '<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" stroke-width="1.8"/><path d="M4 7l8 6 8-6" stroke="currentColor" stroke-width="1.8"/></svg>',
    "phone": '<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M5 3h4l2 5-2.5 1.5a11 11 0 006 6L16 13l5 2v4a2 2 0 01-2 2A16 16 0 013 5a2 2 0 012-2z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    "globe": '<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" stroke="currentColor" stroke-width="1.8"/></svg>',
    "hard-hat": '<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M3 17h18v2H3zM5 17v-3a7 7 0 0114 0v3M10 7V5h4v2" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    # industries
    "oil": '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M14 58h36M22 58l10-44 10 44M26 40h12M24 48h16M28 26h8"/><path d="M32 14V6M26 8l6-4 6 4"/></svg>',
    "petro": '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><rect x="8" y="24" width="14" height="34" rx="3"/><rect x="28" y="12" width="12" height="46" rx="3"/><path d="M46 58V34h10v24M22 34h6M40 40h6M4 58h56M34 12V6"/></svg>',
    "power": '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M10 58c4-14 4-30 0-44h18c-4 14-4 30 0 44M36 58c3-10 3-22 0-32h16c-3 10-3 22 0 32M4 58h56"/><path d="M18 8c-2-2 2-4 0-6M44 20c-2-2 2-4 0-6"/></svg>',
    "renew": '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><circle cx="32" cy="22" r="3"/><path d="M32 25v35M26 60h12M32 19L30 4M34.5 23.5L48 31M29.5 23.5L16 31"/></svg>',
    "mfg": '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M6 58V28l14 8v-8l14 8v-8l14 8V10h10v48z"/><path d="M14 48h6M28 48h6M42 48h6"/></svg>',
    "infra": '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M4 40h56M8 40c6-16 18-24 24-24s18 8 24 24M14 40v18M50 40v18M32 16v42M22 26v14M42 26v14"/></svg>',
}

HEAD = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:type" content="website">
<meta name="theme-color" content="#009100">
<link rel="icon" href="assets/img/favicon.png">
<script>document.documentElement.classList.add('js')</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&family=IBM+Plex+Mono:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="css/style.css">
</head>
<body>
<div class="preloader" aria-hidden="true">
  <div class="preloader__inner">
    <img class="preloader__logo" src="assets/img/logo-original.jpg" alt="" width="569" height="220">
    <div class="preloader__bar"><span></span></div>
    <div class="preloader__txt">Calibrating <span data-pct>0</span>%</div>
  </div>
</div>
"""


def header(active):
    links = "".join(
        f'<li><a href="{h}"{" aria-current=\"page\"" if h == active else ""}>{t}</a></li>' for h, t in NAV)
    mlinks = "".join(f'<li><a href="{h}">{t}</a></li>' for h, t in NAV)
    return f"""<header class="site-header">
  <div class="wrap">
    <nav class="nav" aria-label="Main">
      <a class="brand" href="index.html"><img src="assets/img/logo-original.jpg" alt="SSP Engineering Services" width="569" height="220"></a>
      <ul class="nav__links">{links}</ul>
      <a class="btn btn-green nav__cta" href="contact.html">Get a quote <span class="arr">{{{{ICON:arrow}}}}</span></a>
      <button class="nav__toggle" aria-label="Menu" aria-expanded="false"><span></span><span></span><span></span></button>
    </nav>
  </div>
</header>
<div class="mobile-menu">
  <ul>{mlinks}</ul>
  <div><p class="mono" style="color:#93a39a">{SITE['email']}<br>{SITE['phone']}</p></div>
</div>
<main>
"""


FOOTER = f"""</main>
<footer class="site-footer">
  <div class="wrap">
    <div class="footer__top">
      <div>
        <a class="footer__logo" href="index.html"><img src="assets/img/logo-original.jpg" alt="SSP Engineering Services" width="569" height="220"></a>
        <p class="footer__blurb">Engineering, inspection, manpower and training support for critical industrial projects across Pondicherry, Cuddalore, Chennai and beyond.</p>
      </div>
      <div>
        <h4>Company</h4>
        <ul><li><a href="about.html">About SSP</a></li><li><a href="industries.html">Industries</a></li><li><a href="clients.html">Clients &amp; sites</a></li><li><a href="contact.html">Contact</a></li></ul>
      </div>
      <div>
        <h4>Services</h4>
        <ul><li><a href="services.html#inspection">Inspection &amp; Testing</a></li><li><a href="services.html#consultancy">Engineering Consultancy</a></li><li><a href="services.html#manpower">Technical Manpower</a></li><li><a href="services.html#training">Corporate Training</a></li></ul>
      </div>
      <div>
        <h4>Talk to us</h4>
        <ul>
          <li><a href="mailto:{SITE['email']}">{SITE['email']}</a></li>
          <li><a href="tel:{SITE['phone_href']}">{SITE['phone']}</a></li>
          <li>India · UAE · Global projects</li>
        </ul>
      </div>
    </div>
    <div class="footer__big" aria-hidden="true">SSP ENGINEERING</div>
    <div class="footer__bottom">
      <span>© <span data-year>2026</span> SSP Engineering Services. All rights reserved.</span>
      <span>Safety · Quality · Performance</span>
    </div>
  </div>
</footer>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/ScrollTrigger.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/SplitText.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/lenis@1.3.4/dist/lenis.min.js"></script>
<script src="js/main.js"></script>
<script>document.querySelectorAll('[data-year]').forEach(e=>e.textContent=new Date().getFullYear())</script>
</body>
</html>
"""


def expand(html):
    html = html.replace("{{CTA}}", (ROOT / "partials_cta.html").read_text(encoding="utf-8"))
    html = html.replace("{{SITES}}", (ROOT / "partials_sites.html").read_text(encoding="utf-8"))
    def g(m):
        parts = m.group(1).split(":")
        teeth = int(parts[0]); cls = parts[1] if len(parts) > 1 else ""; attrs = parts[2] if len(parts) > 2 else ""
        return gear(teeth, cls=cls, attrs=attrs)
    html = re.sub(r"\{\{GEAR:([^}]*)\}\}", g, html)
    html = re.sub(r"\{\{ICON:([\w-]+)\}\}", lambda m: ICONS[m.group(1)], html)
    for k, v in SITE.items():
        html = html.replace("{{" + k + "}}", v)
    return html


def build():
    for page in sorted((ROOT / "pages").glob("*.html")):
        src = page.read_text(encoding="utf-8")
        meta, body = src.split("\n---\n", 1)
        m = dict(line.split(":", 1) for line in meta.strip().splitlines())
        m = {k.strip(): v.strip() for k, v in m.items()}
        html = HEAD.format(title=m["title"], desc=m["desc"]) + header(page.name) + body + FOOTER
        (OUT / page.name).write_text(expand(html), encoding="utf-8")
        print("built", page.name)


if __name__ == "__main__":
    build()
