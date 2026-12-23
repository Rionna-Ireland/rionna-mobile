import type { HydratedNode } from '@/features/member-content/tiptap/hydrate';

import * as React from 'react';
import { StyleSheet, Text } from 'react-native';

import colors from '@/components/ui/colors';
import { MotionPressable } from '@/components/ui/pressable';
import { CircleUnsupportedBlock } from '@/features/member-content/components/circle-unsupported-block';
import { CircleVideo } from '@/features/member-content/components/circle-video';
import { nonEmptyString, safeExternalUrl } from '@/features/member-content/lib/content-format';
import { mediaMetadata } from '@/features/member-content/lib/media-size';
import { translate } from '@/lib/i18n';

type CircleFileBlockProps = {
  node: HydratedNode;
  onOpenUrl?: (url: string) => void;
};

type ResolvedFile = {
  url?: unknown;
  download_url?: unknown;
  content_type?: unknown;
  filename?: unknown;
};

function resolvedFile(node: HydratedNode): ResolvedFile | null {
  const value = node.attrs?._resolved;
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as ResolvedFile
    : null;
}

function isVideoContent(url: string, contentType: string | null): boolean {
  if (contentType?.toLowerCase().startsWith('video/'))
    return true;
  return /\.(mov|mp4|m4v|webm|ogv)(\?|#|$)/i.test(url);
}

/**
 * Circle `file` block — since the iPhone-Safari admin fix, native video
 * uploads publish as `file` blocks (not oEmbed embeds), so the common case
 * here is a club video: play it inline.
 * Anything else renders as a link that opens externally.
 */
export function CircleFileBlock({ node, onOpenUrl }: CircleFileBlockProps) {
  const file = resolvedFile(node);
  const src = safeExternalUrl(file?.url)
    ?? safeExternalUrl(node.attrs?.url)
    ?? safeExternalUrl(file?.download_url);
  const contentType = nonEmptyString(file?.content_type)
    ?? nonEmptyString(node.attrs?.content_type)
    ?? nonEmptyString(node.attrs?.contentType);

  if (!src)
    return <CircleUnsupportedBlock type="file" />;

  if (isVideoContent(src, contentType)) {
    return <CircleVideo uri={src} {...mediaMetadata(node)} onOpenUrl={onOpenUrl} />;
  }

  const name = nonEmptyString(file?.filename)
    ?? nonEmptyString(node.attrs?.filename)
    ?? translate('community.media.downloadFile');

  return (
    <MotionPressable
      accessibilityRole="link"
      disabled={!onOpenUrl}
      dimDisabled={false}
      style={styles.fileLink}
      onPress={() => onOpenUrl?.(src)}
    >
      <Text style={styles.fileLinkText}>{name}</Text>
    </MotionPressable>
  );
}

const styles = StyleSheet.create({
  fileLink: {
    alignItems: 'center',
    backgroundColor: colors.surfaceContainer,
    borderColor: colors.outlineVariant,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center',
    minHeight: 56,
    padding: 16,
  },
  fileLinkText: {
    color: colors.primary,
    fontSize: 15,
    textDecorationLine: 'underline',
  },
});
