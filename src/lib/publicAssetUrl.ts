export function joinPublicAssetUrl(base: string, path: string): string {
  if (/^(?:[a-z]+:)?\/\//i.test(path) || path.startsWith('data:') || path.startsWith('blob:')) {
    return path;
  }

  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${path.replace(/^\/+/, '')}`;
}

export function publicAssetUrl(path: string): string {
  return joinPublicAssetUrl(import.meta.env.BASE_URL, path);
}
