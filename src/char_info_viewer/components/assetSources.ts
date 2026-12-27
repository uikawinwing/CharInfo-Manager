// Standalone Lab imports are data URLs. Only mirror built-in, pinned jsDelivr assets.
export function assetSources(url: string): string[] {
  const primary = 'https://testingcf.jsdelivr.net/';
  if (!url.startsWith(primary)) return [url];
  return [url, url.replace(primary, 'https://cdn.jsdelivr.net/'), url.replace(primary, 'https://fastly.jsdelivr.net/')];
}
