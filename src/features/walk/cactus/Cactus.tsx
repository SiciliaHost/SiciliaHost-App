// La mascotte della guida a piedi. Sono immagini ferme animate con Reanimated: un respiro leggero,
// un saltello a ogni cambio di posa (con dissolvenza), salti all'arrivo, dondolio quando si è persa
// la strada. Con «riduci movimento» non si muove nulla. È decorativa: ciò che dice è già a schermo.
import { useEffect, useRef } from 'react';
import { Image, StyleSheet } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { CACTUS_IMAGES, type CactusPose } from './images';

export interface CactusProps {
  pose: CactusPose;
  /** Lato del riquadro, in punti. */
  size: number;
  /** La posa «guide» indica a destra: specchiata indica a sinistra. */
  mirrored?: boolean;
  testID?: string;
}

export function Cactus({ pose, size, mirrored = false, testID }: CactusProps) {
  const still = useReducedMotion();
  const breath = useSharedValue(0); // 0…1, sempre
  const hop = useSharedValue(0); // saltello al cambio di posa, in frazioni del lato
  const jump = useSharedValue(0); // salti di «arrived», in frazioni del lato
  const sway = useSharedValue(0); // dondolio di «lost», -1…1
  const shown = useRef(pose);

  useEffect(() => {
    if (still) return;
    breath.set(withRepeat(withTiming(1, { duration: 1900, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => {
      cancelAnimation(breath);
      breath.set(0);
    };
  }, [still, breath]);

  useEffect(() => {
    const changed = shown.current !== pose;
    shown.current = pose;
    if (still || !changed) return;
    hop.set(withSequence(withTiming(-0.07, { duration: 140 }), withSpring(0, { damping: 9, stiffness: 220 })));
    return () => {
      cancelAnimation(hop);
      hop.set(0);
    };
  }, [pose, still, hop]);

  useEffect(() => {
    if (still) return;
    if (pose === 'arrived') {
      jump.set(
        withRepeat(
          withSequence(
            withTiming(-0.08, { duration: 220, easing: Easing.out(Easing.quad) }),
            withTiming(0, { duration: 220, easing: Easing.in(Easing.quad) }),
            withDelay(500, withTiming(0, { duration: 1 })),
          ),
          -1,
        ),
      );
    } else if (pose === 'lost') {
      sway.set(
        withSequence(
          withTiming(-1, { duration: 500 }),
          withRepeat(withTiming(1, { duration: 1000, easing: Easing.inOut(Easing.sin) }), -1, true),
        ),
      );
    }
    return () => {
      cancelAnimation(jump);
      cancelAnimation(sway);
      jump.set(0);
      sway.set(0);
    };
  }, [pose, still, jump, sway]);

  const moving = useAnimatedStyle(() => ({
    transform: [
      { translateY: (hop.get() + jump.get()) * size },
      { rotate: `${sway.get() * 4}deg` },
      { scaleY: 1 + breath.get() * 0.018 },
    ],
  }));

  return (
    <Animated.View
      testID={testID}
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.box, { width: size, height: size }, moving]}
    >
      <Animated.View
        key={pose}
        entering={still ? undefined : FadeIn.duration(220)}
        exiting={still ? undefined : FadeOut.duration(160)}
        style={StyleSheet.absoluteFill}
      >
        <Image
          testID={testID ? `${testID}-${pose}` : undefined}
          source={CACTUS_IMAGES[pose]}
          style={[{ width: size, height: size }, mirrored && styles.mirrored]}
          resizeMode="contain"
          fadeDuration={0}
        />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Il perno di respiro e dondolio è alla base del personaggio, non al centro.
  box: { transformOrigin: '50% 90%' },
  mirrored: { transform: [{ scaleX: -1 }] },
});
