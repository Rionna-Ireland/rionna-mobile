import type { Horse } from '@/features/stables/types';

import { useRouter } from 'expo-router';
import * as React from 'react';
import { ScrollView } from 'react-native';

import { Card, EmptyState, MonoLabel, MotionPressable, Text } from '@/components/ui';
import { HorsePhotoSource } from '@/features/hero-transition/horse-photo-source';
import { heroSourceKey } from '@/features/hero-transition/types';
import { useOpenHorse } from '@/features/hero-transition/use-open-horse';
import { heroPhotoUri, portraitPhotoUri } from '@/features/stables/lib/photo-uris';
import { translate } from '@/lib/i18n';
import { EntranceItem, useFirstLoadEntrance } from '@/lib/motion';

export const PORTRAIT = { width: 112, height: 140, radius: 12 };

/**
 * A followed horse's portrait. With a photo it's a hero-transition source
 * (S14-05): it expands into the detail hero. Without one it's the navy
 * pattern with initials, and the detail opens with the default push.
 */
function HorsePortrait({ horse }: { horse: Horse }) {
  const url = horse.photos[0]?.url;
  return (
    <HorsePhotoSource
      sourceKey={heroSourceKey('home', horse.id)}
      horseId={horse.id}
      horseName={horse.name}
      uri={url ? portraitPhotoUri(url) : null}
      heroUri={url ? heroPhotoUri(url) : null}
      radius={PORTRAIT.radius}
      style={{ width: PORTRAIT.width, height: PORTRAIT.height }}
    />
  );
}

type MyHorsesCardProps = { horses: Horse[] | undefined; isLoading: boolean; entranceIndex: number };

/** S13-03 §5: white card with a row of followed-horse portraits (S18-11). */
export function MyHorsesCard({ horses, isLoading, entranceIndex }: MyHorsesCardProps) {
  const router = useRouter();
  const openHorse = useOpenHorse();

  // Don't flash the empty state before the first fetch settles.
  const settled = !(!horses && isLoading);
  // Fades up once the first fetch settles (S14-02 §6).
  const entering = useFirstLoadEntrance(settled)(entranceIndex);
  if (!settled)
    return null;

  if (!horses || horses.length === 0) {
    return (
      <EntranceItem entering={entering}>
        <EmptyState
          testID="home-my-horses-empty"
          kicker={translate('home.myHorses.kicker')}
          title={translate('home.myHorses.emptyTitle')}
          actionLabel={translate('home.myHorses.emptyAction')}
          onAction={() => router.push('/stables')}
        />
      </EntranceItem>
    );
  }

  return (
    <EntranceItem entering={entering}>
      <Card testID="home-my-horses" className="gap-2.5">
        <MonoLabel>{translate('home.myHorses.kicker')}</MonoLabel>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 10, paddingHorizontal: 16 }}
          // Portraits run to the card's edges.
          style={{ marginHorizontal: -16 }}
        >
          {horses.map(horse => (
            <MotionPressable
              key={horse.id}
              testID={`home-horse-${horse.id}`}
              accessibilityRole="button"
              accessibilityLabel={horse.name}
              onPress={() => openHorse(horse.id, heroSourceKey('home', horse.id))}
            >
              <HorsePortrait horse={horse} />
              <Text variant="body-sm" numberOfLines={1} style={{ width: PORTRAIT.width, marginTop: 6 }}>{horse.name}</Text>
            </MotionPressable>
          ))}
        </ScrollView>
      </Card>
    </EntranceItem>
  );
}
