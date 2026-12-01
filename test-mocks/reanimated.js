// react-native-reanimated nei test: finto minimo (la libreria carica i moduli nativi e non parte
// in Node). Le animazioni arrivano subito al valore finale. Lo collega jest.config.js (anche
// «react-native-reanimated/mock», vedi reanimated-mock.js).
// Se l'app usa altro della libreria, aggiungerlo qui.
const { useState } = require('react');
const { Image, ScrollView, Text, View } = require('react-native');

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

const layoutAnimation = {};
for (const method of ['duration', 'delay', 'springify']) layoutAnimation[method] = () => layoutAnimation;

const toValue = (value) => value;

module.exports = {
  __esModule: true,
  default: { View, Text, ScrollView, Image, createAnimatedComponent: (component) => component },
  useSharedValue: (initial) => useState(() => sharedValue(initial))[0],
  useAnimatedStyle: (style) => style(),
  useReducedMotion: () => false,
  withSpring: toValue,
  withTiming: toValue,
  withSequence: (...values) => values[values.length - 1],
  FadeIn: layoutAnimation,
  FadeOut: layoutAnimation,
};
