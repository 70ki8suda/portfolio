import { defineMessages } from '../i18n/messages';

// `ja` keeps the site's existing wording exactly; only English is new.
export const shellMessages = defineMessages({
  ja: {
    skip: 'Skip to content',
    home: (site: string) => `${site} — home`,
    mainNav: 'Main navigation',
    contact: 'Contact',
    footerNote: 'Made of code. Open to possibility.',
    backTop: 'Back to top',
    adminLogin: '管理者ログイン',
    notFoundTitle: 'Page not found.',
    notFoundBody: 'There is nothing at this address.',
    notFoundLabel: 'Not found',
    browseBlog: 'Browse the blog',
    goHome: 'Go home',
    languageNav: '言語',
  },
  en: {
    skip: 'Skip to content',
    home: (site: string) => `${site} — home`,
    mainNav: 'Main navigation',
    contact: 'Contact',
    footerNote: 'Made of code. Open to possibility.',
    backTop: 'Back to top',
    adminLogin: 'Admin login',
    notFoundTitle: 'Page not found.',
    notFoundBody: 'There is nothing at this address.',
    notFoundLabel: 'Not found',
    browseBlog: 'Browse KNo(w)des',
    goHome: 'Go home',
    languageNav: 'Language',
  },
});
