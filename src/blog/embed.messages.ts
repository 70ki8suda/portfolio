import { defineMessages } from '../i18n/messages';

// The embed's labels are English in both languages today (they carry lang="en"), so `ja` repeats them.
export const embedMessages = defineMessages({
  ja: {
    videoTitle: (title: string) => `YouTube video: ${title}`,
    source: 'Source video',
    newTab: ' (YouTube, opens in a new tab)',
    published: 'Published',
    table: 'Table',
  },
  en: {
    videoTitle: (title: string) => `YouTube video: ${title}`,
    source: 'Source video',
    newTab: ' (YouTube, opens in a new tab)',
    published: 'Published',
    table: 'Table',
  },
});
