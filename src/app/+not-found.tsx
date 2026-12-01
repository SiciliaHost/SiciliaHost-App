import { useRouter } from 'expo-router';
import { useTranslations } from 'use-intl';

import { EmptyState } from '@/ui/StateView';
import { Header } from '@/ui/Header';
import { Screen } from '@/ui/Screen';

export default function NotFoundScreen() {
  const router = useRouter();
  const t = useTranslations('notFound' as never) as (key: string) => string;
  return (
    <Screen testID="route:+not-found" header={<Header />}>
      <EmptyState title={t('title')} body={t('body')} actionLabel={t('backHome')} onAction={() => router.replace('/')} />
    </Screen>
  );
}
