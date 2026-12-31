# How this site should look and read

The underscore in the folder name keeps this file off the published site, as with `legal/_template`.
The policies and terms in `/legal/` have their own small stylesheet, which shares the neutrals and link blue
below. Their index, `/legal/`, uses the site's.

## What it is for

People arrive to find out what an app is and to install it. Store reviewers arrive for a policy. The apps
bring the colour and the character; the site around them stays quiet.

## Order of things

- **Home** is the list of apps. The first two are visible without scrolling on a 14-inch laptop.
- **An app page** always runs: name and store badges, screenshots, features, the app's own list (cities,
  occasions, places), video, policies. Screenshots start on the first screen.
- One thing leads on each page. One filled button at most; store badges are the main action where an app is out.
- A fact is given once on a page. No closing "Get the app" box that repeats the top.

## Values

All of them are custom properties at the top of `assets/site.css`.

- **Colour** follows the visitor's light or dark setting. Flat backgrounds: no gradients, glows or tinted panels.
- **Accent**: one per app, set by `data-theme` on `<body>`, for links, focus, the selected tab and the
  filled button. The light and dark values differ so that text keeps 4.5:1. Never on a heading.
- **Type**: the system font. 14, 16, 20, 28, 40 px. Weight 600 for headings and names only. Selection never
  changes weight.
- **Space**: 4, 8, 16, 24, 40, 64 px. Space separates; a line is used only between apps on Home and above the footer.
- **Corners**: `--r` for pictures and controls. Icons keep the shape the stores give them.
- **Motion**: none, apart from the browser's own scrolling.

## Words

- Say what the app does. No slogans, no "X, not Y", no heading that needs its paragraph to make sense.
- Section headings are plain: Screenshots, Features, Cities, Trailer.
- Buttons and links name the result: "View NiosPDF", "Copy address".
- Costs, ads and purchases are stated beside the install badges, never hidden.
- British spelling, sentence case. Two facts are two sentences, not joined by a dot or a bar.
- Store badges are official artwork: never recoloured, cropped or resized out of shape.

## Pictures

- Real screens, flat and upright. NiosPDF for Windows uses clean captures from the NiosPDF repository
  (`store/wpf/raw`), at 1600 and 800 px wide (`name.webp`, `name-sm.webp`). Replace them when the app's look changes.
- The first Windows picture has a light and a dark version.

## Addresses never change

Page paths and these anchors are linked from shipped apps and store listings: `/#niospdf`, `/#trafficindia`,
`/#picjodo`, `/#notificationdomino`, everything in `/legal/`, and `/app-ads.txt`. A device tab has its own
address too, such as `/niospdf/#panel-iphone`; without one, the page opens on the visitor's own device.

## Where this comes from

Weighed against ten sets of web design rules (no-slop-design, Taste Skill, Hallmark, Design Anti-Slop, affectUI,
No Slop UI, UI UX Pro Max, Emil Kowalski's, Impeccable, Anthropic's frontend-design). None is installed: they
overlap, and they disagree about how much a page should perform. The restrained side is taken here. The layouts
owe most to sindresorhus.com/apps (a list you can read at once) and obsidian.md (name, action, real screen).
