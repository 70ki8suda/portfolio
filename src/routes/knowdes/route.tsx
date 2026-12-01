import { createFileRoute, Outlet, useRouterState } from '@tanstack/react-router';
import { PageShell } from '../../components/PageShell';

export const Route = createFileRoute('/knowdes')({
  component: BlogLayout,
});

function BlogLayout() {
  const layout = useRouterState({ select: state => {
    const isIndex = /^\/knowdes\/?$/.test(state.location.pathname);
    const params = new URLSearchParams(state.location.searchStr);
    const immersive = isIndex && params.get('view') === 'graph' && params.get('media') !== 'music';
    return { isIndex, immersive };
  } });
  return (
    <PageShell section="blog" immersive={layout.immersive} compactTop={layout.isIndex && !layout.immersive}>
      <Outlet />
    </PageShell>
  );
}
