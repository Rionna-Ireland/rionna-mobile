import type { HydratedNode } from '@/features/member-content/tiptap/hydrate';

import { nonEmptyString } from '@/features/member-content/lib/content-format';

/** Frame used until a photo or video's own shape is known, and for every single photo in the feed. */
export const DEFAULT_RATIO = 4 / 3;
/** Tallest and widest frames: a phone portrait or a panorama is cropped to these, never letterboxed. */
const MIN_RATIO = 4 / 5;
const MAX_RATIO = 2;

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' ? value as Record<string, unknown> : null;
}

export function imageNodeUri(node: HydratedNode): string | null {
  return nonEmptyString(node.attrs?.url) ?? nonEmptyString(node.attrs?.src);
}

/** Every image uri in the doc, in reading order (the lightbox pages through them). */
export function collectImageUris(node: HydratedNode | null, out: string[] = []): string[] {
  if (!node)
    return out;
  if (node.type === 'image') {
    const uri = imageNodeUri(node);
    if (uri)
      out.push(uri);
  }
  node.content?.forEach(child => collectImageUris(child, out));
  return out;
}

export function clampRatio(ratio: number): number {
  return Math.min(MAX_RATIO, Math.max(MIN_RATIO, ratio));
}

/** Active Storage `metadata` ({ width, height, duration }), which Circle puts on the node or on its resolved attachment. */
export function mediaMetadata(node: HydratedNode): { ratio: number | null; duration: number | null } {
  const metadata = record((node as { metadata?: unknown }).metadata)
    ?? record(node.attrs?.metadata)
    ?? record(record(node.attrs?._resolved)?.metadata);
  const width = Number(metadata?.width);
  const height = Number(metadata?.height);
  const duration = Number(metadata?.duration);
  return {
    ratio: width > 0 && height > 0 ? width / height : null,
    duration: duration > 0 ? duration : null,
  };
}

// shortcut: grows by one number per photo seen until the app restarts, cap it if the feed ever becomes endless.
const learned = new Map<string, number>();

/** Remembers a loaded photo's shape, so opening its post from the feed frames it right first time. */
export function learnRatio(uri: string, ratio: number) {
  learned.set(uri, ratio);
}

export function learnedRatio(uri: string): number | null {
  return learned.get(uri) ?? null;
}
