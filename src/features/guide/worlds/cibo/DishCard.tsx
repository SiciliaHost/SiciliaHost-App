// Un piatto: cosa è, quando si mangia, a cosa fare attenzione. Solo avvertenze che una fonte
// dà per quel piatto; mai «senza glutine» né «vegano».
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';
import { AppText, Card } from '@/ui';

import { SourceNote } from '../../components/SourceNote';
import { useGuideT } from '../../useT';
import { Tag } from '../musei/Tag';

import { DishLink } from './DishLink';
import type { Dish } from './types';

export interface DishCardProps {
  dish: Dish;
  /** La descrizione della scheda del piatto, se i dati ne hanno una più ricca. */
  description?: string;
}

export function DishCard({ dish, description }: DishCardProps) {
  const a = useGuideT('worlds.cibo');
  const d = useGuideT(`worlds.cibo.dish.${dish.id}`);
  const testID = `dish:${dish.id}`;
  const source = dish.sources[0];
  const tags = (list: Dish['warnings']) => list.map((warning) => <Tag key={warning} tone="warn" label={a(`dishes.warning.${warning}`)} />);

  return (
    <Card style={styles.card} testID={testID} accessible={false}>
      <View style={styles.head}>
        <DishLink id={dish.id} variant="cardTitle" />
        <AppText variant="small" color="ombra70">
          {d('gloss')}
        </AppText>
      </View>
      <AppText variant="small">{description ?? d('what')}</AppText>

      {dish.when.length > 0 ? (
        <View style={styles.tags} testID={`${testID}-when`}>
          {dish.when.map((when) => (
            <Tag key={when} tone="good" label={a(`dishes.when.${when}`)} />
          ))}
        </View>
      ) : null}

      {dish.warnings.length > 0 ? (
        <View style={styles.group} testID={`${testID}-warnings`}>
          <AppText variant="caption" color="ombra70">
            {a('dishes.contains')}
          </AppText>
          <View style={styles.tags}>{tags(dish.warnings)}</View>
        </View>
      ) : null}
      {dish.variantWarnings.length > 0 ? (
        <View style={styles.group} testID={`${testID}-variants`}>
          <AppText variant="caption" color="ombra70">
            {a('dishes.variants')}
          </AppText>
          <View style={styles.tags}>{tags(dish.variantWarnings)}</View>
        </View>
      ) : null}

      {d.has('note') ? (
        <AppText variant="small" color="ombra70" testID={`${testID}-pat`}>
          {d('note')}
        </AppText>
      ) : dish.pat ? (
        <AppText variant="small" color="ombra70" testID={`${testID}-pat`}>
          {a('dishes.pat')}
        </AppText>
      ) : null}

      <SourceNote source={source.source} verifiedAt={source.verifiedAt} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  head: { gap: 2 },
  group: { gap: spacing.xs },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
