// Il contenuto delle sezioni «da leggere» della scheda casa (ognuna si apre a tutta pagina dal
// menu). Porta dei pannelli di site/src/components/property.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { PropertyDetail, PublicService } from '@/api';
import { useLanguage } from '@/i18n';
import { localizedText } from '@/site/localizedText';
import { groupServices } from '@/site/services';
import { colors, radius, spacing } from '@/theme';
import { AppText, Button, Card, MapView } from '@/ui';

import { languageNames, quickFacts, ruleGroups, sleepingPlan, type HouseIconName, type Message } from '../house';
import { useT, type Translate } from '../i18n';
import { SectionTitle } from './Controls';
import { Drawing, serviceDrawing, type DrawingName } from './Drawing';

const say = (t: Translate, message: Message) => t(message.key, message.values);

/** Una voce con il disegno in un cerchio: regole, dintorni. */
function Row({ drawing, children }: { drawing: DrawingName; children: ReactNode }) {
  return (
    <View style={styles.row}>
      <View style={styles.circle}>
        <Drawing name={drawing} size={20} />
      </View>
      <View style={styles.rowText}>{children}</View>
    </View>
  );
}

export function QuickFactsRow({ property }: { property: PropertyDetail }) {
  const t = useT('propertyPage.facts');
  const facts = quickFacts(property);
  if (facts.length === 0) return null;
  return (
    <View style={styles.facts} accessibilityLabel={t('label')}>
      {facts.map((fact) => (
        <View key={fact.icon} style={styles.fact}>
          <Drawing name={fact.icon} size={20} />
          <AppText variant="small">{say(t, fact.message)}</AppText>
        </View>
      ))}
    </View>
  );
}

export function OverviewPanel({ property }: { property: PropertyDetail }) {
  const { language } = useLanguage();
  const t = useT('propertyPage');
  return (
    <>
      <QuickFactsRow property={property} />
      <AppText>{localizedText(property.description, language)}</AppText>
      {property.cin ? (
        <AppText variant="small" color="ombra45" selectable>
          {t('cinLabel', { cin: property.cin })}
        </AppText>
      ) : null}
    </>
  );
}

export function SleepingPanel({ property }: { property: PropertyDetail }) {
  const t = useT('propertyPage.sleeping');
  const plan = sleepingPlan(property);
  return (
    <>
      {plan.summary.length > 0 ? <AppText>{plan.summary.map((message) => say(t, message)).join(' · ')}</AppText> : null}
      {plan.rooms.map((room, i) => (
        <Card key={i}>
          <View style={styles.beds}>
            {room.beds.flatMap((bed) =>
              Array.from({ length: Math.min(bed.count, 4) }, (_, k) => <Drawing key={`${bed.type}-${k}`} name={bed.type} size={32} />)
            )}
          </View>
          <AppText variant="cardTitle">{say(t, room.name)}</AppText>
          <AppText variant="small" color="ombra70">
            {room.beds.map((bed) => t(`bed.${bed.type}`, { count: bed.count })).join(', ')}
          </AppText>
        </Card>
      ))}
      {plan.cribs > 0 ? (
        <Row drawing="crib">
          <AppText variant="bodyStrong">{t('optionalTitle')}</AppText>
          <AppText variant="small" color="ombra70">
            {t('optionalCrib')}
          </AppText>
        </Row>
      ) : null}
    </>
  );
}

export function useServiceName(): (service: PublicService) => string {
  const { language } = useLanguage();
  const t = useT('services');
  return (service) => (service.key === 'custom' && service.name ? localizedText(service.name, language) : t(service.key));
}

export function ServicesPanel({ property }: { property: PropertyDetail }) {
  const { language } = useLanguage();
  const t = useT('propertyPage');
  const categories = useT('serviceCategories');
  const amenities = useT('amenities');
  const name = useServiceName();

  if (!property.services?.length) {
    return (
      <SectionTitle title={t('amenitiesTitle')}>
        {property.amenities.map((amenity) => (
          <View key={amenity} style={styles.service}>
            <Drawing name={amenity} />
            <AppText style={styles.rowText}>{amenities(amenity)}</AppText>
          </View>
        ))}
      </SectionTitle>
    );
  }

  return (
    <>
      {groupServices(property.services).map((group) => (
        <SectionTitle key={group.category} title={categories(group.category)}>
          {group.items.map((service, i) => (
            <View key={`${service.key}-${i}`} style={styles.service}>
              <Drawing name={serviceDrawing(service.key, service.category)} />
              <View style={styles.rowText}>
                <AppText>{service.paid ? `${name(service)} · ${t('paid')}` : name(service)}</AppText>
                {service.note ? (
                  <AppText variant="small" color="ombra70">
                    {localizedText(service.note, language)}
                  </AppText>
                ) : null}
              </View>
            </View>
          ))}
        </SectionTitle>
      ))}
    </>
  );
}

export function RulesPanel({ property }: { property: PropertyDetail }) {
  const { language } = useLanguage();
  const t = useT('propertyPage.rules');
  return (
    <>
      {ruleGroups(property, language).map((group) => (
        <SectionTitle key={group.id} title={say(t, group.title)}>
          {group.items.map((rule) => (
            <Row key={rule.id} drawing={rule.icon as HouseIconName}>
              <AppText variant="bodyStrong">{say(t, rule.title)}</AppText>
              <AppText variant="small" color="ombra70">
                {rule.body.map((message) => say(t, message)).join(' · ')}
              </AppText>
              {rule.extra ? (
                <AppText variant="small" color="ombra70">
                  {rule.extra.map((message) => say(t, message)).join(' · ')}
                </AppText>
              ) : null}
              {rule.note ? (
                <AppText variant="small" color="ombra70">
                  {rule.note}
                </AppText>
              ) : null}
            </Row>
          ))}
          {group.footnote ? (
            <AppText variant="small" color="ombra70">
              {group.footnote}
            </AppText>
          ) : null}
        </SectionTitle>
      ))}
    </>
  );
}

const NEARBY_DRAWING = {
  sea: 'sea', center: 'building', supermarket: 'cart', airport: 'plane', pharmacy: 'cross', restaurant: 'fork', bus_stop: 'bus',
} as const;

export function NearbyPanel({ property }: { property: PropertyDetail }) {
  const { language } = useLanguage();
  const t = useT('propertyPage.nearby');
  return (
    <>
      {property.nearby?.map((place, i) => (
        <Row key={`${place.type}-${i}`} drawing={NEARBY_DRAWING[place.type]}>
          <AppText variant="bodyStrong">{t(`type.${place.type}`)}</AppText>
          {place.name ? (
            <AppText variant="small" color="ombra70">
              {localizedText(place.name, language)}
            </AppText>
          ) : null}
          <AppText variant="small" color="ombra70">
            {t(place.mode, { minutes: place.minutes })}
          </AppText>
        </Row>
      ))}
      {property.transportNote ? (
        <SectionTitle title={t('transportTitle')}>
          <AppText color="ombra70">{localizedText(property.transportNote, language)}</AppText>
        </SectionTitle>
      ) : null}
    </>
  );
}

export function HostSection({ property, onMessage }: { property: PropertyDetail; onMessage: () => void }) {
  const { language } = useLanguage();
  const t = useT('propertyPage.host');
  const contact = useT('propertyPage.contact');
  const host = property.host;
  // Telefono e WhatsApp non sono pubblici: si vedono in chat e nel Guest Hub, a conferma avvenuta.
  return (
    <>
      <View>
        <AppText variant="headline" accessibilityRole="header">
          {host?.name ? t('hostedBy', { name: host.name }) : t('title')}
        </AppText>
        {host?.languages?.length ? (
          <AppText variant="small" color="ombra70">
            {t('languages', { languages: languageNames(host.languages, language) })}
          </AppText>
        ) : null}
      </View>
      <AppText color="ombra70">{contact('chatIntro')}</AppText>
      <Button label={contact('title')} variant="secondary" onPress={onMessage} />
    </>
  );
}

/** Sempre e solo l'area approssimata: il punto esatto si vede nel Guest Hub, dopo la conferma. */
export function LocationPanel({ property }: { property: PropertyDetail }) {
  const t = useT('propertyPage');
  if (!property.publicArea) return null;
  return (
    <>
      <MapView mode="area" center={property.publicArea} radiusM={property.areaRadiusM} accessibilityLabel={t('mapLabel')} />
      <AppText color="ombra70">
        <AppText variant="bodyStrong">{property.zone}</AppText>
        {` · ${t('locationNote')}`}
      </AppText>
    </>
  );
}

const styles = StyleSheet.create({
  facts: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.xl, rowGap: spacing.sm },
  fact: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  circle: { width: 40, height: 40, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.verdeVelo },
  rowText: { flex: 1 },
  beds: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  service: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
});
