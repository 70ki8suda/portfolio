import { useEffect, useState } from 'react';

/**
 * Whether the visitor is the signed-in owner, asked of the server after hydration. The server-rendered page never
 * contains owner-only links, so shared caches and the SSR HTML stay the same for everyone.
 */
export function useOwner(): boolean {
  const [owner, setOwner] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/auth/admin/status', { cache: 'no-store', credentials: 'same-origin', signal: controller.signal })
      .then(r => (r.ok ? r.json() : null))
      .then((data: { admin?: unknown } | null) => setOwner(data?.admin === true))
      .catch(() => {});
    return () => controller.abort();
  }, []);
  return owner;
}
