// La regola del biglietto (DESIGN.md): dentro una frase è monospazio solo la cifra, cioè il
// prezzo o la data; le parole restano in Karla.
import type { ReactNode } from 'react';
import { Text } from 'react-native';

import { fonts } from '@/theme';
import { AppText, type AppTextProps } from '@/ui';

export interface TicketTextProps extends Omit<AppTextProps, 'children'> {
  text: string;
  /** I pezzi della frase che sono prezzi o date, già formattati. */
  figures: string[];
}

export function splitFigures(text: string, figures: string[]): { value: string; figure: boolean }[] {
  const parts: { value: string; figure: boolean }[] = [];
  let rest = text;
  while (rest) {
    let at = -1;
    let found = '';
    for (const figure of figures) {
      const index = figure ? rest.indexOf(figure) : -1;
      if (index >= 0 && (at < 0 || index < at)) {
        at = index;
        found = figure;
      }
    }
    if (at < 0) break;
    if (at > 0) parts.push({ value: rest.slice(0, at), figure: false });
    parts.push({ value: found, figure: true });
    rest = rest.slice(at + found.length);
  }
  if (rest) parts.push({ value: rest, figure: false });
  return parts;
}

export function TicketText({ text, figures, ...rest }: TicketTextProps) {
  const content: ReactNode = splitFigures(text, figures).map((part, index) =>
    part.figure ? (
      <Text key={index} style={{ fontFamily: fonts.mono, fontVariant: ['tabular-nums'] }}>
        {part.value}
      </Text>
    ) : (
      part.value
    )
  );
  return <AppText {...rest}>{content}</AppText>;
}
