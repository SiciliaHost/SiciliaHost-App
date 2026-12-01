// react-native-reanimated nei test: finto (la libreria carica i moduli nativi e non parte in
// Node). Le animazioni arrivano subito al valore finale. Lo collega jest.config.js (anche
// «react-native-reanimated/mock», vedi reanimated-mock.js).
// È delle fondamenta: le aree non lo modificano. Ciò che non è elencato non rompe i test: ogni
// esportazione sconosciuta è una funzione che non fa nulla.
const { useState } = require('react');
const { FlatList, Image, ScrollView, Text, View } = require('react-native');

function sharedValue(initial) {
  let current = initial;
  return {
    get: () => current,
    set: (next) => {
      current = next;
    },
    get value() {
      return current;
    },
    set value(next) {
      current = next;
    },
  };
}

// Costruttori di animazioni di layout (FadeIn.duration(160).delay(20)…): ogni metodo si concatena.
const chainable = () => {
  const builder = new Proxy(function () {}, {
    get: (_target, key) => (key === 'then' || typeof key === 'symbol' ? undefined : builder),
    apply: () => builder,
  });
  return builder;
};

const toValue = (value) => value;
const noop = () => undefined;
const useSharedValue = (initial) => useState(() => sharedValue(initial))[0];

const known = {
  __esModule: true,
  default: { View, Text, ScrollView, Image, FlatList, createAnimatedComponent: (component) => component },
  useSharedValue,
  useAnimatedStyle: (style) => style(),
  useAnimatedProps: (props) => props(),
  useDerivedValue: (compute) => sharedValue(compute()),
  useAnimatedRef: () => useState(() => ({ current: null }))[0],
  useAnimatedScrollHandler: () => noop,
  useAnimatedReaction: noop,
  useReducedMotion: () => false,
  withSpring: toValue,
  withTiming: toValue,
  withDelay: (_ms, value) => value,
  withRepeat: toValue,
  withSequence: (...values) => values[values.length - 1],
  cancelAnimation: noop,
  runOnJS: (fn) => fn,
  runOnUI: (fn) => fn,
  interpolate: (_value, _input, output) => output[0],
  interpolateColor: (_value, _input, output) => output[0],
  Extrapolation: { CLAMP: 'clamp', EXTEND: 'extend', IDENTITY: 'identity' },
  Easing: chainable(),
};

for (const name of [
  'FadeIn', 'FadeOut', 'FadeInDown', 'FadeInUp', 'FadeOutDown', 'FadeOutUp', 'SlideInDown', 'SlideInUp',
  'SlideInLeft', 'SlideInRight', 'SlideOutDown', 'SlideOutLeft', 'SlideOutRight', 'ZoomIn', 'ZoomOut',
  'LinearTransition', 'Layout',
]) {
  known[name] = chainable();
}

module.exports = new Proxy(known, {
  get(target, key) {
    if (key in target || typeof key === 'symbol' || key === 'then') return target[key];
    return noop;
  },
});
