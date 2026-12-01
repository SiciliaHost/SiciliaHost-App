// «Vetro e profondità», al tocco: la superficie rientra con una molla, torna, e dà un'aptica
// leggera. Con «riduci movimento» non si muove. Base di Button, Card toccabile e HubTile.
import { useState } from 'react';
import { Pressable, type GestureResponderEvent, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { tapHaptic } from './haptics';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export const PRESS_SPRING = { damping: 15, stiffness: 320, mass: 0.6 } as const;

export interface PressableScaleProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  /** Stile aggiunto mentre è premuto. */
  pressedStyle?: StyleProp<ViewStyle>;
  scaleTo?: number;
  haptic?: boolean;
}

export function PressableScale({ style, pressedStyle, scaleTo = 0.96, haptic = true, onPress, onPressIn, onPressOut, ...rest }: PressableScaleProps) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const [pressed, setPressed] = useState(false);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  const press = (event: GestureResponderEvent) => {
    if (haptic) tapHaptic();
    onPress?.(event);
  };

  return (
    <AnimatedPressable
      {...rest}
      onPress={onPress ? press : undefined}
      onPressIn={(event) => {
        setPressed(true);
        if (!reduceMotion) scale.set(withSpring(scaleTo, PRESS_SPRING));
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        setPressed(false);
        if (!reduceMotion) scale.set(withSpring(1, PRESS_SPRING));
        onPressOut?.(event);
      }}
      style={[style, pressed && pressedStyle, animated]}
    />
  );
}
