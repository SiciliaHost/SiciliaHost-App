// Il posto della Guida di Palermo nella home: titolo nelle 4 lingue, niente titolo senza figli.
import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { DiscoverSection } from '@/features/explore/components/DiscoverSection';
import { I18nProvider } from '@/i18n';

const renderIn = (tag: string, children?: React.ReactNode) =>
  render(
    <I18nProvider deviceTags={[tag]}>
      <DiscoverSection>{children}</DiscoverSection>
    </I18nProvider>
  );

describe('DiscoverSection', () => {
  it.each([
    ['it', 'Scopri Palermo'],
    ['en', 'Discover Palermo'],
    ['fr', 'Découvrir Palerme'],
    ['pl', 'Odkryj Palermo'],
  ])('titolo in %s sopra i figli', async (tag, title) => {
    await renderIn(tag, <Text>pulsanti</Text>);
    expect(screen.getByRole('header', { name: title })).toBeOnTheScreen();
    expect(screen.getByText('pulsanti')).toBeOnTheScreen();
  });

  it('senza figli non disegna nulla', async () => {
    await renderIn('it');
    expect(screen.queryByTestId('home-discover')).toBeNull();
    expect(screen.queryByText('Scopri Palermo')).toBeNull();
  });
});
