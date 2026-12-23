// La pagina di un piatto: foto, la carta del piatto (cos'è, quando, avvertenze, fonte), i mercati
// dove le fonti dicono di trovarlo. Niente che i dati non dicano.
import { useLocalSearchParams, useRouter } from 'expo-router';

import { useLanguage } from '@/i18n';
import { AppText, EmptyState, PhotoGallery } from '@/ui';

import { galleryPhotos } from '../../catalog/gallery';
import { GuideShell } from '../../components/GuideShell';
import { GuideSection } from '../../components/GuideWorld';
import { PlaceLink } from '../../components/PlaceLink';
import { SourceNote } from '../../components/SourceNote';
import { pickText } from '../../localized';
import { useGuideActions } from '../../useGuideActions';
import { useGuideT } from '../../useT';

import { DISH_BY_ID, MARKETS } from './data';
import { DishCard } from './DishCard';
import { CurrentDish } from './DishLink';
import { DISH_MEDIA } from './dishMedia';

export function DishScreen({ id: fixedId }: { id?: string }) {
  const params = useLocalSearchParams<{ id?: string }>();
  const id = fixedId ?? (typeof params.id === 'string' ? params.id : undefined);
  const a = useGuideT('worlds.cibo');
  const router = useRouter();
  const { language } = useLanguage();
  const { openLink } = useGuideActions();
  const dish = id && Object.hasOwn(DISH_BY_ID, id) ? DISH_BY_ID[id] : undefined;

  if (!dish) {
    return (
      <GuideShell testID="route:guida/piatto/[id]" sourcesNote={false}>
        <EmptyState title={a('detail.notFound')} body={a('detail.notFoundBody')} actionLabel={a('detail.back')} onAction={() => router.replace('/guida/cibo')} />
      </GuideShell>
    );
  }

  const media = DISH_MEDIA[dish.id];
  const photos = galleryPhotos(media?.photos ?? []);
  const markets = MARKETS.filter((market) => market.dishes.includes(dish.id));

  return (
    <CurrentDish.Provider value={dish.id}>
      <GuideShell testID="route:guida/piatto/[id]" sourcesNote={false}>
        {photos.length > 0 ? <PhotoGallery key={dish.id} photos={photos} name={dish.name} onOpenLink={openLink} testID="dish-gallery" /> : null}
        <DishCard dish={dish} description={media ? pickText(media.summary, language) : undefined} />
        {media ? <SourceNote source={media.source} verifiedAt={media.verifiedAt} testID="dish-media-source" /> : null}
        <AppText variant="small" color="ombra70" testID="dish-disclaimer">
          {a('dishes.disclaimer')}
        </AppText>
        {markets.length > 0 ? (
          <GuideSection title={a('detail.whereTitle')} testID="dish-markets">
            {markets.map((market) => (
              <PlaceLink key={market.id} id={market.id} />
            ))}
          </GuideSection>
        ) : null}
      </GuideShell>
    </CurrentDish.Provider>
  );
}
