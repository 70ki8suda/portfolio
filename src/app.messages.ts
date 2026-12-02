import { defineMessages } from './i18n/messages';

// Most of the homepage chrome is English in both languages today, so `ja` repeats it. Only the card-deck entries
// and the language-neutral art headings differ.
export const appMessages = defineMessages({
  ja: {
    skip: 'Skip to content',
    backToTop: '70ki8suda — back to top',
    mainNav: 'Main navigation',
    contact: 'Contact',
    heroLabel: 'Interactive hydroponic landscape',
    artworkCaption: 'A living future — interactive artwork',
    artworkInstructions: 'Move over the picture to stir the water and bend the grass. Drag it, or use the arrow keys while it has focus, to turn the camera; Home or a double-click returns it.',
    lifeDeckLabel: 'カードデッキ',
    lifeDeckTitle: '庭と網と輪と息',
    dreamDeckLabel: '夢と行動基準',
    dreamDeckTitle: 'わが家から',
    contactArt: '結縁',
    contactSub: ' / Contact',
    contactSr: ' — find 70ki8suda on GitHub (opens in a new tab)',
    contactBody: 'Find me on X (Twitter) and GitHub.',
    footerNote: 'Made of code. Open to possibility.',
    backTop: 'Back to top',
  },
  en: {
    skip: 'Skip to content',
    backToTop: '70ki8suda — back to top',
    mainNav: 'Main navigation',
    contact: 'Contact',
    heroLabel: 'Interactive hydroponic landscape',
    artworkCaption: 'A living future — interactive artwork',
    artworkInstructions: 'Move over the picture to stir the water and bend the grass. Drag it, or use the arrow keys while it has focus, to turn the camera; Home or a double-click returns it.',
    lifeDeckLabel: 'Card deck',
    lifeDeckTitle: 'Garden, Net, Ring, Breath',
    dreamDeckLabel: 'Dreams and principles for action',
    dreamDeckTitle: 'From Our Home',
    contactArt: '結縁',
    contactSub: ' / Contact',
    contactSr: ' — find 70ki8suda on GitHub (opens in a new tab)',
    contactBody: 'Find me on X (Twitter) and GitHub.',
    footerNote: 'Made of code. Open to possibility.',
    backTop: 'Back to top',
  },
});
