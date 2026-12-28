/**
 * Resolves public assets (videos/, images/, media_fallback/) cleanly from BOTH
 * the site root (`/`) and the `/slides/` multi-page entry, whether hosted under
 * relative `./` (local `http.server` / `vite preview`) or subpath `/gta6-agent-paper/`.
 */
export function getSiteRootPrefix(): string {
  const envBase = import.meta.env.BASE_URL || './';
  if (envBase.startsWith('/')) {
    return envBase.endsWith('/') ? envBase : `${envBase}/`;
  }
  const inSlidesSubdir =
    typeof window !== 'undefined' && /\/slides(\/|$)/.test(window.location.pathname);
  return inSlidesSubdir ? '../' : './';
}

export function resolvePublicAsset(path?: string | null): string {
  if (!path) return '';
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  const clean = path.replace(/^\/+/, '').replace(/^public\//, '');
  return `${getSiteRootPrefix()}${clean}`;
}
