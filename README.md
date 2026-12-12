# SSP Engineering Services — website (Version 2: 3D Valve)

This is the 3D valve version. On the homepage a 3D industrial valve comes apart as you scroll, and each part is linked to one SSP service.

Static site, ready to upload to any host (cPanel, Netlify, Vercel, etc.).
Upload the contents of the `site/` folder. On Vercel, `vercel.json` already serves `site/` with no build step.

## Pages
- `index.html` Home
- `about.html` About
- `services.html` Services, covering Inspection, Consultancy, Manpower and Training
- `industries.html` Industries
- `clients.html` Clients and working sites
- `contact.html` Contact and enquiry form

## Editing
The pages are generated. Edit the files in `src/pages/` and the shared header, footer, CTA and sites
in `src/build.py`, `src/partials_*.html`. Then run:

    python src/build.py

Styles are in `site/css/style.css` and animation code is in `site/js/main.js`.
The animations use GSAP, ScrollTrigger, SplitText and Lenis, loaded from a CDN.
The homepage 3D valve section is in `site/js/valve.js` and uses Three.js from a CDN. As you scroll, the valve comes apart,
each part is linked to one service, and then it reassembles while an inspection ring passes over it.
On reduced-motion devices it shows a still view of the valve taken apart, with the four services listed.

## Motion
- If a visitor's device has "reduce motion" turned on (Windows: *Settings → Accessibility → Visual effects → Animation effects* off),
  the site shows a calm static version. This is deliberate, for accessibility.
- To demo the full animation on such a machine, open any page with `?motion=on` (for example `index.html?motion=on`).
  `?motion=off` turns the override off again.

## Confirm with the client before launch
- **Phone number**: `+91 98765 43210` comes from the old site and looks like a placeholder. Change it in `SITE` in `src/build.py`.
- **Email**: `info@sspengineering.com` comes from the old site. Confirm that it receives mail.
- **Office address, working hours, social links and map**: none of these were in the brief or on the old site.
- **Stats**: "300+ engineering experts" comes from the old site. The 9+ clients and 3 active sites come from the brief.
- **Contact form**: it opens the visitor's email app with the enquiry filled in, so no server is needed.
  To receive submissions directly, connect a form service such as Formspree or a PHP mailer.
- **Photos**: the photos are taken from the old site. Replace them with real site photos when available.
