// Il testo dell'app. Rispetta il ridimensionamento del sistema: non dare altezze fisse ai
// contenitori di testo e non spegnere allowFontScaling.
import { Text, type TextProps, type TextStyle } from 'react-native';

import { colors, type, type ColorName, type TextVariant } from '@/theme';

export interface AppTextProps extends TextProps {
  variant?: TextVariant;
  color?: ColorName;
  align?: TextStyle['textAlign'];
}

export function AppText({ variant = 'body', color = 'ombra', align, style, ...rest }: AppTextProps) {
  return <Text {...rest} style={[type[variant], { color: colors[color], textAlign: align }, style]} />;
}
