import type { CurrentCharity } from '@/features/paddock/types';

import { twMerge } from 'tailwind-merge';

import { Card, colors, Image, MonoLabel, MotionPressable, Text, View } from '@/components/ui';
import { CaretRightV2 } from '@/components/ui/icons/v2';
import { getInitials } from '@/components/ui/initials';
import { translate } from '@/lib/i18n';

/** Sage card of current charity partners: logo, name and description; a row links out only when a url exists. */
export function CurrentCharitiesCard({ charities, onOpen }: { charities: CurrentCharity[]; onOpen: (url: string) => void }) {
  if (charities.length === 0)
    return null;
  return (
    <Card variant="sage" testID="current-charities" className="gap-4">
      <MonoLabel>{translate('paddock.charity.current')}</MonoLabel>
      <View>
        {charities.map((c, i) => {
          const url = c.url;
          const rowClass = twMerge('min-h-11 flex-row items-center gap-3 py-3', i < charities.length - 1 && 'border-b border-ice');
          const content = (
            <>
              {c.logoUrl
                ? (
                    <Image
                      testID={`charity-logo-${i}`}
                      source={{ uri: `${c.logoUrl}?width=160&quality=80` }}
                      className="size-10 rounded-md"
                      contentFit="cover"
                      fallback={{ colourway: 'plum', initials: getInitials(c.name) }}
                    />
                  )
                : null}
              <View className="flex-1 gap-1">
                <Text variant="body-lg">{c.name}</Text>
                {c.description ? <Text variant="body-sm" className="text-ink-variant">{c.description}</Text> : null}
              </View>
              {url ? <CaretRightV2 size={20} color={colors.ink} testID={`charity-row-${i}-chevron`} /> : null}
            </>
          );
          return url
            ? (
                <MotionPressable key={`${c.name}-${i}`} size="flat" pressedOpacity={0.6} testID={`charity-row-${i}`} accessibilityRole="link" onPress={() => onOpen(url)} className={rowClass}>
                  {content}
                </MotionPressable>
              )
            : (
                <View key={`${c.name}-${i}`} testID={`charity-row-${i}`} className={rowClass}>{content}</View>
              );
        })}
      </View>
    </Card>
  );
}
