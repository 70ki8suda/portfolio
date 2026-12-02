import { createFileRoute } from '@tanstack/react-router';
import App from '../App';
import { siteDescription, siteTitle } from '../site';
import { localeHead } from '../i18n/head';

export const Route = createFileRoute('/')({
  // Title and description are English in both languages; the page differs in its chrome and links.
  head: ({ match }) => {
    const alternates = localeHead('/', match.context.locale);
    return {
      links: alternates.links,
      meta: [
        { title: siteTitle },
        { name: 'description', content: siteDescription },
        ...alternates.meta,
      ],
    };
  },
  component: App,
});
