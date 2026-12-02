import * as stylex from '@stylexjs/stylex';
import { Link } from '@tanstack/react-router';
import { PageShell } from './PageShell';
import { blog } from '../styles/blog.stylex';
import { shared } from '../styles/shared.stylex';
import { useMessages } from '../i18n/messages';
import { shellMessages } from './shell.messages';

export function NotFoundPage() {
  const t = useMessages(shellMessages);
  return (
    <PageShell>
      <NotFoundMessage title={t.notFoundTitle} body={t.notFoundBody} />
    </PageShell>
  );
}

/** Also used inside the blog layout when a post slug does not exist or is a draft. */
export function NotFoundMessage({ title, body }: { title: string; body: string }) {
  const t = useMessages(shellMessages);
  return (
    <div {...stylex.props(blog.grid)}>
      <p {...stylex.props(shared.label, blog.sideLabel)}><span {...stylex.props(shared.amber)}>404</span> / {t.notFoundLabel}</p>
      <div>
        <h1 {...stylex.props(blog.pageTitle)}>{title}</h1>
        <p {...stylex.props(blog.intro)}>{body}</p>
        <div {...stylex.props(blog.actions)}>
          <Link to="/knowdes" {...stylex.props(shared.textLink)}>{t.browseBlog} <span aria-hidden="true">→</span></Link>
          <Link to="/" {...stylex.props(shared.textLink)}>{t.goHome} <span aria-hidden="true">→</span></Link>
        </div>
      </div>
    </div>
  );
}
