import type * as PlayerModule from '@/features/member-content/components/circle-video-player';

import { requireOptionalNativeModule } from 'expo';
import * as React from 'react';

import { CircleMediaFrame } from '@/features/member-content/components/circle-media-frame';

/**
 * Loaded on first use and only when this binary has the native module: a static
 * import would crash older binaries at startup (same as `login-media.tsx`).
 */
let cachedPlayer: typeof PlayerModule.CircleVideoPlayer | null | undefined;
function loadPlayer() {
  if (cachedPlayer === undefined) {
    try {
      cachedPlayer = requireOptionalNativeModule('ExpoVideo')
        ? (require('./circle-video-player') as typeof PlayerModule).CircleVideoPlayer
        : null;
    }
    catch {
      cachedPlayer = null;
    }
  }
  return cachedPlayer;
}

function escapeHtmlAttr(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

type CircleVideoProps = PlayerModule.CircleVideoPlayerProps & { onOpenUrl?: (url: string) => void };

/** An uploaded video: the native player, or the sandboxed web view where the binary has none. */
export function CircleVideo({ uri, ratio, duration, onOpenUrl }: CircleVideoProps) {
  const player = loadPlayer();
  return player
    ? React.createElement(player, { uri, ratio, duration })
    : (
        <CircleMediaFrame
          fragment={`<video src="${escapeHtmlAttr(uri)}" controls playsinline preload="metadata"></video>`}
          testID="circle-file-webview"
          onOpenUrl={onOpenUrl}
        />
      );
}
