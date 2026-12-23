import type { DimensionValue } from 'react-native';
import type { HydratedNode } from '@/features/member-content/tiptap/hydrate';

import * as React from 'react';
import { View } from 'react-native';

import { MotionPressable } from '@/components/ui/pressable';
import { OpenImageContext } from '@/features/member-content/components/image-lightbox';
import { SinglePhoto } from '@/features/member-content/components/post-media';
import { nonEmptyString } from '@/features/member-content/lib/content-format';
import { imageNodeUri, learnedRatio, mediaMetadata } from '@/features/member-content/lib/media-size';
import { translate } from '@/lib/i18n';

type CircleImageBlockProps = {
  node: HydratedNode;
};

function imageWidth(value: unknown): DimensionValue {
  if (value === '50%' || value === '100%')
    return value;
  return '100%';
}

function imageAlignment(value: unknown) {
  if (value === 'left')
    return 'flex-start' as const;
  if (value === 'right')
    return 'flex-end' as const;
  return 'center' as const;
}

export function CircleImageBlock({ node }: CircleImageBlockProps) {
  const openImage = React.use(OpenImageContext);
  const uri = imageNodeUri(node);
  if (!uri)
    return null;

  const layoutStyle = {
    alignSelf: imageAlignment(node.attrs?.alignment),
    width: imageWidth(node.attrs?.width),
  };

  const image = (
    <SinglePhoto
      testID="circle-image-content"
      accessibilityLabel={nonEmptyString(node.attrs?.alt) ?? undefined}
      uri={uri}
      ratio={mediaMetadata(node).ratio ?? learnedRatio(uri)}
    />
  );

  return (
    <View testID="circle-image" style={layoutStyle}>
      {openImage
        ? (
            <MotionPressable
              testID="circle-image-open"
              accessibilityRole="imagebutton"
              accessibilityLabel={translate('community.media.openImage')}
              onPress={() => openImage(uri)}
            >
              {image}
            </MotionPressable>
          )
        : image}
    </View>
  );
}
