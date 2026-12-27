import type { RemoteMediaKind } from './remoteMediaUrl.ts';

// Object URLs are opaque. Only the editor that created one knows its media type.
const previews = new Map<string, RemoteMediaKind>();

export function createLocalMedia(file: File): string {
  if (!/^(?:image\/(?:png|jpeg|gif|webp|avif|apng)|video\/(?:mp4|webm))$/.test(file.type)) {
    throw new Error('不支持这种图片或视频格式。');
  }
  const url = URL.createObjectURL(file);
  previews.set(url, file.type.startsWith('video/') ? 'video' : 'image');
  return url;
}

export function localMediaKind(url: string): RemoteMediaKind | undefined {
  return previews.get(url);
}

export function isLocalMedia(url: string): boolean {
  return previews.has(url);
}

export function releaseLocalMedia(url: string): void {
  if (previews.delete(url)) URL.revokeObjectURL(url);
}
