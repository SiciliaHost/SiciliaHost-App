// Una pagina del visore: due dita ingrandiscono (fino a 4×), a foto ingrandita un dito la sposta.
// Tornata alla misura giusta, il dito torna a sfogliare. `withTiming` si ferma da solo con «riduci
// movimento». Serve un GestureHandlerRootView dentro il Modal (lo mette il visore).
import { useState } from 'react';
import { StyleSheet, View, type ImageURISource } from 'react-native';
import { GestureDetector, usePanGesture, usePinchGesture, useSimultaneousGestures } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { RetryImage } from './RetryImage';

export const MAX_ZOOM = 4;

const clamp = (value: number, limit: number) => {
  'worklet';
  return Math.min(Math.max(value, -limit), limit);
};

export interface ZoomablePhotoProps {
  source: ImageURISource;
  name: string;
  accessibilityLabel: string;
  width: number;
  height: number;
  /** `true` finché la foto è ingrandita (o due dita la toccano): l'elenco non deve scorrere. */
  onZoomChange: (zoomed: boolean) => void;
}

export function ZoomablePhoto({ source, name, accessibilityLabel, width, height, onZoomChange }: ZoomablePhotoProps) {
  const [zoomed, setZoomed] = useState(false);
  const scale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);

  const lock = (value: boolean) => {
    setZoomed(value);
    onZoomChange(value);
  };
  const move = (dx: number, dy: number, at: number) => {
    'worklet';
    x.set(clamp(x.get() + dx, (width * (at - 1)) / 2));
    y.set(clamp(y.get() + dy, (height * (at - 1)) / 2));
  };

  const pinch = usePinchGesture({
    onTouchesDown: (event) => {
      'worklet';
      // Già al secondo dito, prima che l'elenco si prenda il gesto.
      if (event.numberOfTouches > 1) runOnJS(onZoomChange)(true);
    },
    onUpdate: (event) => {
      'worklet';
      const next = Math.min(Math.max(scale.get() * event.scaleChange, 1), MAX_ZOOM);
      scale.set(next);
      move(0, 0, next);
    },
    onFinalize: () => {
      'worklet';
      const stays = scale.get() > 1.05;
      if (!stays) {
        scale.set(withTiming(1));
        x.set(withTiming(0));
        y.set(withTiming(0));
      }
      runOnJS(lock)(stays);
    },
  });
  const pan = usePanGesture({
    enabled: zoomed,
    averageTouches: true,
    onUpdate: (event) => {
      'worklet';
      move(event.changeX, event.changeY, scale.get());
    },
  });
  const gesture = useSimultaneousGestures(pinch, pan);
  const animated = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: scale.get() }] }));

  return (
    <GestureDetector gesture={gesture}>
      <View collapsable={false} style={[styles.page, { width, height }]}>
        <Animated.View style={animated}>
          <RetryImage source={source} name={name} accessibilityLabel={accessibilityLabel} resizeMode="contain" dark style={{ width, height }} />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({ page: { overflow: 'hidden' } });
