// Schermata di prova (siciliahost://dev/hub): il menu a riquadri con dati inventati. Nessun link
// dell'app porta qui. Serve anche da esempio d'uso di <Hub>.
import { StyleSheet } from 'react-native';

import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Hub } from '@/ui/hub/Hub';
import { previewLines } from '@/ui/hub/hubLogic';
import { AppText } from '@/ui/Text';

const paragraph = (text: string) => (
  <Card>
    <AppText>{text}</AppText>
  </Card>
);

export default function HubProbeScreen() {
  return (
    <Hub
      testID="route:dev/hub"
      title="Casa di prova con un nome abbastanza lungo da andare su due righe"
      header={
        <Card framed>
          <AppText variant="headline">Casa di prova</AppText>
          <AppText color="ombra70">Dati inventati · 4 ospiti · 2 camere</AppText>
        </Card>
      }
      footer={<Button label="Prenota" />}
      sections={[
        {
          key: 'wifi',
          title: 'Wi-Fi',
          icon: 'wifi',
          preview: { lines: previewLines(['Rete: Casa-di-prova', 'Tocca per la password']) },
          content: () => paragraph('Rete: Casa-di-prova'),
        },
        {
          key: 'arrivo',
          title: 'Arrivo',
          icon: 'key',
          preview: { lines: previewLines(['Check-in dalle 15:00', 'Cassetta delle chiavi']), alert: 'Avvisa l’host dell’orario' },
          content: () => paragraph('Check-in dalle 15:00, check-out entro le 10:00.'),
        },
        {
          key: 'regole',
          title: 'Regole della casa',
          icon: 'rules',
          preview: { lines: previewLines(['Non si fuma', 'Silenzio dopo le 23:00']) },
          content: () => (
            <>
              {Array.from({ length: 12 }, (_, i) => (
                <AppText key={i} style={styles.line}>{`Regola di prova numero ${i + 1}`}</AppText>
              ))}
            </>
          ),
        },
        {
          key: 'posizione',
          title: 'Posizione',
          icon: 'pin',
          preview: { lines: previewLines(['Via di Prova 1, Palermo']) },
          content: () => paragraph('Via di Prova 1, Palermo (indirizzo inventato).'),
        },
        { key: 'vuota', title: 'Sezione senza dati', icon: 'info', preview: { lines: [] }, visible: false, content: () => null },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  line: { paddingVertical: 8 },
});
