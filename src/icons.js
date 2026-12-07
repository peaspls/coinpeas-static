// Inline SVGs for the app shell (src/app.js) — inherit currentColor so they recolor with the theme.

export const BRAND_MARK_SVG = `
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M2 16.7c1.2-6.4 6.8-9.4 20-9.4 -1.2 6.4-6.8 9.4-20 9.4Z" fill="currentColor" opacity="0.15"/>
    <path d="M2 16.7c1.2-6.4 6.8-9.4 20-9.4 -1.2 6.4-6.8 9.4-20 9.4Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>
    <circle cx="7.6" cy="15.3" r="1.5" fill="currentColor"/>
    <circle cx="12" cy="13.6" r="1.5" fill="currentColor"/>
    <circle cx="16.4" cy="11.9" r="1.5" fill="currentColor"/>
  </svg>`;

export const THEME_ICON_LIGHT = `
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="12" r="4.5" stroke="currentColor" stroke-width="1.6"/>
    <path d="M12 2.5v2.2M12 19.3v2.2M4.2 4.2l1.55 1.55M18.25 18.25l1.55 1.55M2.5 12h2.2M19.3 12h2.2M4.2 19.8l1.55-1.55M18.25 5.75l1.55-1.55" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
  </svg>`;

export const THEME_ICON_SYSTEM = `
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <rect x="3" y="4.5" width="18" height="12" rx="1.6" stroke="currentColor" stroke-width="1.6"/>
    <path d="M8 20h8M12 16.5V20" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
  </svg>`;

export const THEME_ICON_DARK = `
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <path d="M20 14.3A8.5 8.5 0 1 1 9.7 4a7 7 0 0 0 10.3 10.3Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
  </svg>`;

export const INFO_ICON = `
  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
    <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.4"></circle>
    <line x1="8" y1="7" x2="8" y2="11.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"></line>
    <circle cx="8" cy="4.6" r="0.9" fill="currentColor"></circle>
  </svg>`;

// Decorative footer scene, standing on the crest of the footer's hill: a
// cat sitting among a tuft of grass and a sprout. Drawn in lines with a soft
// fill, like a quiet sketch.

// Plants on the ground: a tuft of grass and a sprout (.plants), the
// sprout's leaves softly filled.
const SOFT = 'fill="currentColor" fill-opacity=".15"';
const PLANTS_SOFT = "M203 107c-2-3-6-3-7-1 2 2 5 2 7 1zm0-2c2-3 6-3 7-1-2 2-5 2-7 1z";
const PLANTS_LINES = "M120 113l-3-7m5 7v-9m2 9 3-6M203 113v-8";

// The cat is drawn standing on y=57 and moved into place: its body (.fur,
// coloured by the stylesheet), then its face and legs.
const CAT_BODY =
  "M476 43.5C470 45 469 52 470.5 57H489.5C491 52 490 45 484 43.5ZM473.5 38.5C473.5 35.5 474 33 475 30.5L478.5 33C479.5 32.8 480.5 32.8 481.5 33L485 30.5C486 33 486.5 35.5 486.5 38.5 486.5 42 483.5 44.2 480 44.2 476.5 44.2 473.5 42 473.5 38.5Z";
const CAT_LINES =
  "M479 41.3q.5.6 1 0 .5.6 1 0M477 57v-3M483 57v-3M480 40.3h0M476.3 38.4q1.2-1.1 2.4 0M481.3 38.4q1.2-1.1 2.4 0";
// Its own path so it can flick now and then.
const CAT_TAIL = "M489.5 56c6 1 9-4 6-8";

export const FOOTER_SCENE_SVG = `<svg class="footer-scene" viewBox="-80 0 480 130" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">` +
  `<g class="plants"><path d="${PLANTS_SOFT}" ${SOFT}/><path d="${PLANTS_LINES}"/></g>` +
  `<g class="cat" transform="translate(-318 56)"><path class="fur" d="${CAT_BODY}"/><path d="${CAT_LINES}"/><path class="cat-tail" d="${CAT_TAIL}"/></g>` +
  `</svg>`;
