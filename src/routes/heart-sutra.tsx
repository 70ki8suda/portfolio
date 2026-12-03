import { createFileRoute } from '@tanstack/react-router';
import { localeHead } from '../i18n/head';
import { HeartSutra } from '../heart-sutra/HeartSutra';

export const Route = createFileRoute('/heart-sutra')({
  head: ({ match }) => {
    const en = match.context.locale === 'en';
    const title = en ? 'Illuminating the Heart Sūtra — 70ki8suda' : '照見 — 般若心経を照らして読む';
    return {
      links: localeHead('/heart-sutra', match.context.locale).links,
      meta: [{ title }, { name: 'description', content: en
        ? 'A quiet, interactive reading of the complete Heart Sūtra: text, readings, ideas, interpretations, and sources.'
        : '二六二字を、照らして読む。般若心経の全節、読み、語句、思想の関係、解釈と典拠を辿る作品。' },
      ...localeHead('/heart-sutra', match.context.locale).meta],
    };
  },
  component: HeartSutra,
});
