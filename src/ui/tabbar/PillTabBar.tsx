// La barra a schede, con la struttura di SiciliaNavBar dell'app host: pillola di vetro che
// galleggia, solo icone, la voce attiva si allarga con la sua etichetta e UN indicatore scivola
// da una voce all'altra con una molla. Colori del sito: indicatore Ombra (la scheda attiva non è
// un invito all'azione, quindi mai corallo).
import { BlurView } from 'expo-blur';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Platform, Pressable, StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { colors, radius, shadow } from '@/theme';

import { selectionHaptic } from '../haptics';
import { AppText } from '../Text';
import { PILL_FOCUSED_PADDING, PILL_ITEM, PILL_LABEL_MARGIN, PILL_LABEL_MAX_SCALE, PILL_LABEL_SIZE, pillLayout } from './pillLayout';
import { tabBarBottomOffset, useTabBarState } from './TabBarInset';

const SLIDE_SPRING = { damping: 18, stiffness: 210, mass: 0.8 } as const;

export function tabAccessibilityLabel(title: string, badge?: number | string): string {
  return badge === undefined || badge === '' || badge === 0 ? title : `${title}, ${badge}`;
}

// La sfocatura c'è solo su iOS (su Android chiederebbe di avvolgere il contenuto di ogni scheda)
// e si spegne con «riduci trasparenza»: altrove la superficie è quasi opaca.
function useBlurAllowed(): boolean {
  const [reduceTransparency, setReduceTransparency] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    let active = true;
    AccessibilityInfo.isReduceTransparencyEnabled()
      .then((value) => active && setReduceTransparency(value))
      .catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setReduceTransparency);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);
  return Platform.OS === 'ios' && !reduceTransparency;
}

interface ItemProps {
  title: string;
  badge?: number | string;
  focused: boolean;
  /** La voce attiva mostra l'etichetta (su un telefono stretto resta solo l'icona). */
  showLabel: boolean;
  icon: ReactNode;
  onPress: () => void;
  onLongPress: () => void;
  onLayout: (event: LayoutChangeEvent) => void;
  testID?: string;
}

function TabItem({ title, badge, focused, showLabel, icon, onPress, onLongPress, onLayout, testID }: ItemProps) {
  const reduceMotion = useReducedMotion();
  const bounce = useSharedValue(1);
  const wasFocused = useRef(focused);

  // Piccolo rimbalzo dell'icona quando la voce DIVENTA attiva (non al primo disegno).
  useEffect(() => {
    if (focused && !wasFocused.current && !reduceMotion) {
      bounce.set(withSequence(withTiming(1.18, { duration: 110 }), withSpring(1, { damping: 9, stiffness: 260 })));
    }
    wasFocused.current = focused;
  }, [focused, reduceMotion, bounce]);

  const bounceStyle = useAnimatedStyle(() => ({ transform: [{ scale: bounce.get() }] }));
  const hasBadge = badge !== undefined && badge !== '' && badge !== 0;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="tab"
      accessibilityLabel={tabAccessibilityLabel(title, badge)}
      accessibilityState={{ selected: focused }}
      onPress={onPress}
      onLongPress={onLongPress}
      onLayout={onLayout}
      style={[styles.item, focused && showLabel ? styles.itemFocused : styles.itemIdle]}
    >
      <Animated.View style={bounceStyle}>
        {icon}
        {hasBadge ? (
          <View style={styles.badge}>
            <AppText variant="caption" maxFontSizeMultiplier={1.4}>
              {badge}
            </AppText>
          </View>
        ) : null}
      </Animated.View>
      {focused && showLabel ? (
        <Animated.View entering={reduceMotion ? undefined : FadeIn.duration(160)} style={styles.labelBox}>
          {/* Con i caratteri grandi si accorcia con l'ellissi invece di spingere via le altre voci. */}
          <AppText variant="caption" color="calce" numberOfLines={1} ellipsizeMode="tail" maxFontSizeMultiplier={PILL_LABEL_MAX_SCALE} style={styles.label}>
            {title}
          </AppText>
        </Animated.View>
      ) : null}
    </Pressable>
  );
}

export function PillTabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const bar = useTabBarState();
  const window = useWindowDimensions();
  const blur = useBlurAllowed();
  const reduceMotion = useReducedMotion();
  const [slots, setSlots] = useState<Record<string, { x: number; width: number }>>({});
  const x = useSharedValue(0);
  const width = useSharedValue(0);
  const placed = useRef(false);
  const focusedKey = state.routes[state.index]?.key;
  const target = focusedKey ? slots[focusedKey] : undefined;
  const targetX = target?.x;
  const targetWidth = target?.width;

  useEffect(() => {
    if (targetX === undefined || targetWidth === undefined) return;
    // La prima posizione (e «riduci movimento») si prende senza animare.
    const animate = placed.current && !reduceMotion;
    x.set(animate ? withSpring(targetX, SLIDE_SPRING) : targetX);
    width.set(animate ? withSpring(targetWidth, SLIDE_SPRING) : targetWidth);
    placed.current = true;
  }, [targetX, targetWidth, reduceMotion, x, width]);

  const titles = state.routes.map((route) => descriptors[route.key].options.title ?? route.name);
  const layout = pillLayout({
    width: window.width,
    fontScale: window.fontScale,
    count: state.routes.length,
    longestLabel: Math.max(0, ...titles.map((title) => title.length)),
  });

  const indicatorStyle = useAnimatedStyle(() => ({ width: width.get(), transform: [{ translateX: x.get() }] }));

  if (bar?.keyboardVisible) return null;

  return (
    <View style={[styles.dock, { bottom: tabBarBottomOffset(insets.bottom), left: layout.margin, right: layout.margin }]}>
      <View style={styles.shadow} onLayout={(event) => bar?.setBarHeight(event.nativeEvent.layout.height)}>
        <View style={[styles.glass, !blur && styles.solid]}>
          {blur ? <BlurView intensity={50} tint="light" style={StyleSheet.absoluteFill} /> : null}
          <View accessibilityRole="tablist" style={[styles.row, { gap: layout.gap }]}>
            <Animated.View testID="tab-indicator" pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.indicator, indicatorStyle]} />
            {state.routes.map((route, index) => {
              const { options } = descriptors[route.key];
              const focused = index === state.index;
              const title = options.title ?? route.name;
              return (
                <TabItem
                  key={route.key}
                  testID={`tab-${route.name}`}
                  title={title}
                  badge={options.tabBarBadge}
                  focused={focused}
                  showLabel={layout.showLabel}
                  icon={options.tabBarIcon?.({ focused, color: focused ? colors.calce : colors.ombra70, size: 24 }) ?? null}
                  onLayout={(event) => {
                    const { x: left, width: itemWidth } = event.nativeEvent.layout;
                    setSlots((current) =>
                      current[route.key]?.x === left && current[route.key]?.width === itemWidth
                        ? current
                        : { ...current, [route.key]: { x: left, width: itemWidth } }
                    );
                  }}
                  onPress={() => {
                    const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                    if (focused || event.defaultPrevented) return;
                    selectionHaptic();
                    navigateToTab(route.key);
                  }}
                  onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
                />
              );
            })}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Assoluta: non occupa spazio nel layout, il contenuto le scorre dietro.
  dock: { position: 'absolute', alignItems: 'center', pointerEvents: 'box-none' },
  shadow: { maxWidth: '100%', borderRadius: radius.pill, ...shadow.lift },
  glass: { borderRadius: radius.pill, overflow: 'hidden', borderWidth: 1, borderColor: colors.ombra12, backgroundColor: 'rgba(255, 253, 247, 0.62)' },
  solid: { backgroundColor: 'rgba(255, 253, 247, 0.97)' },
  row: { flexDirection: 'row', alignItems: 'center', padding: 4 },
  indicator: { position: 'absolute', left: 0, top: 4, bottom: 4, borderRadius: radius.pill, backgroundColor: colors.ombra },
  item: { minHeight: PILL_ITEM, minWidth: PILL_ITEM, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill },
  itemIdle: { flexShrink: 0, paddingHorizontal: PILL_FOCUSED_PADDING },
  itemFocused: { flexShrink: 1, paddingHorizontal: PILL_FOCUSED_PADDING },
  labelBox: { flexShrink: 1, marginLeft: PILL_LABEL_MARGIN },
  label: { fontSize: PILL_LABEL_SIZE, lineHeight: 18 },
  badge: {
    position: 'absolute',
    top: -6,
    right: -10,
    minWidth: 18,
    paddingHorizontal: 4,
    borderRadius: radius.pill,
    alignItems: 'center',
    backgroundColor: colors.sole,
  },
});
