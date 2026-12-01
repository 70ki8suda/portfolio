import * as stylex from '@stylexjs/stylex';

const styles = stylex.create({
  link: { fontFamily: 'inherit', fontSize: 12, letterSpacing: '0.04em', color: 'inherit', opacity: { default: 0.62, ':hover': 1, ':focus-visible': 1 }, textDecoration: 'underline', textUnderlineOffset: 3 },
});

/**
 * Starts the owner's GitHub login and comes back to the page it was pressed on. A plain link, so it
 * works without scripts; the server decides who the owner is and where a login may return to.
 */
export function AdminLogin() {
  return <a href="/auth/admin/login" rel="nofollow" lang="ja" data-admin-login {...stylex.props(styles.link)}
    onClick={event => { event.currentTarget.href = `/auth/admin/login?next=${encodeURIComponent(window.location.pathname)}`; }}>管理者ログイン</a>;
}
