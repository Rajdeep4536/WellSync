import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  LayoutChangeEvent,
  Pressable,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

import { AuthStatusBar } from '../../components/auth/AuthStatusBar';
import { makeAuthStyles } from '../../components/auth/authTheme';
import { SafeScreen } from '../../components/common/SafeScreen';

export const HAS_SEEN_ONBOARDING_KEY = 'hasSeenOnboarding';

type Slide = {
  key: string;
  icon: string;
  title: string;
  subtitle: string;
};

const SLIDES: Slide[] = [
  {
    key: 'track-health',
    icon: '👟',
    title: 'Track Your\nHealth',
    subtitle: 'Monitor your steps, activity, and\ndaily progress in one place',
  },
  {
    key: 'stay-hydrated',
    icon: '💧',
    title: 'Stay Hydrated',
    subtitle: 'Get smart reminders to drink water\nand stay healthy',
  },
  {
    key: 'achieve-goals',
    icon: '🎯',
    title: 'Achieve Your\nGoals',
    subtitle: 'Build streaks and stay consistent\nevery day',
  },
];

type Props = {
  onDone: () => void;
};

export function OnboardingScreen({ onDone }: Props) {
  const { width } = useWindowDimensions();
  const styles = useStyles();
  const uiScale = Math.max(0.92, Math.min(width / 390, 1));
  const listRef = useRef<FlatList<Slide>>(null);
  const [saving, setSaving] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [cardWidth, setCardWidth] = useState(Math.max(280, width - 28));
  const pageWidth = cardWidth;

  const completeOnboarding = useCallback(async () => {
    if (saving) {
      return;
    }

    setSaving(true);
    try {
      await AsyncStorage.setItem(HAS_SEEN_ONBOARDING_KEY, 'true');
      onDone();
    } finally {
      setSaving(false);
    }
  }, [onDone, saving]);

  useEffect(() => {
    setActiveIndex(0);
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, []);

  const goNext = useCallback(() => {
    if (activeIndex >= SLIDES.length - 1) {
      completeOnboarding().catch(() => {});
      return;
    }
    listRef.current?.scrollToIndex({ index: activeIndex + 1, animated: true });
  }, [activeIndex, completeOnboarding]);

  const onMomentumScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const nextIndex = Math.round(event.nativeEvent.contentOffset.x / pageWidth);
      if (Number.isFinite(nextIndex)) {
        setActiveIndex(Math.max(0, Math.min(SLIDES.length - 1, nextIndex)));
      }
    },
    [pageWidth],
  );

  const getItemLayout = useCallback(
    (_: ArrayLike<Slide> | null | undefined, index: number) => ({
      length: pageWidth,
      offset: pageWidth * index,
      index,
    }),
    [pageWidth],
  );

  const dynamicStyles = useMemo(
    () => ({
      icon: {
        fontSize: 84 * uiScale,
        lineHeight: 92 * uiScale,
        marginBottom: 20 * uiScale,
      },
      title: {
        fontSize: 36 * uiScale,
        lineHeight: 44 * uiScale,
      },
      subtitle: {
        marginTop: 14 * uiScale,
        fontSize: 18 * uiScale,
        lineHeight: 28 * uiScale,
      },
      button: {
        minHeight: 56,
        borderRadius: 18,
      },
      buttonLabel: {
        fontSize: 16 * uiScale,
        lineHeight: 22 * uiScale,
      },
    }),
    [uiScale],
  );

  const renderItem = useCallback(
    ({ item }: { item: Slide }) => (
      <View style={[styles.slide, { width: pageWidth }]}>
        <View style={styles.contentWrap}>
          <Text style={[styles.icon, dynamicStyles.icon]}>{item.icon}</Text>
          <Text style={[styles.title, dynamicStyles.title]}>{item.title}</Text>
          <Text style={[styles.subtitle, dynamicStyles.subtitle]}>{item.subtitle}</Text>
        </View>
      </View>
    ),
    [
      dynamicStyles.icon,
      dynamicStyles.subtitle,
      dynamicStyles.title,
      pageWidth,
      styles,
    ],
  );

  const onCardLayout = useCallback((event: LayoutChangeEvent) => {
    const measuredWidth = Math.round(event.nativeEvent.layout.width);
    if (measuredWidth > 0 && measuredWidth !== cardWidth) {
      setCardWidth(measuredWidth);
    }
  }, [cardWidth]);

  const ctaTitle = useMemo(
    () => (activeIndex === SLIDES.length - 1 ? 'Get Started' : 'Next'),
    [activeIndex],
  );

  return (
    <SafeScreen style={styles.container}>
      <AuthStatusBar />
      <View style={styles.card} onLayout={onCardLayout}>
        <FlatList
          ref={listRef}
          data={SLIDES}
          keyExtractor={item => item.key}
          horizontal
          pagingEnabled
          renderItem={renderItem}
          getItemLayout={getItemLayout}
          style={styles.carousel}
          showsHorizontalScrollIndicator={false}
          bounces={false}
          overScrollMode="never"
          onMomentumScrollEnd={onMomentumScrollEnd}
        />
        <View style={styles.bottomWrap}>
          <View style={styles.dotsRow}>
            {SLIDES.map((slide, idx) => (
              <View
                key={slide.key}
                style={[styles.dot, idx === activeIndex && styles.dotActive]}
              />
            ))}
          </View>
          <View style={styles.actions}>
            <Pressable
              style={styles.buttonBase}
              disabled={saving}
              onPress={completeOnboarding}
            >
              <View style={[styles.skipButton, dynamicStyles.button]}>
                <Text style={[styles.skipLabel, dynamicStyles.buttonLabel]}>Skip</Text>
              </View>
            </Pressable>
            <Pressable style={styles.buttonBase} disabled={saving} onPress={goNext}>
              <LinearGradient
                colors={['#FF3D5A', '#F22408']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.nextButton, dynamicStyles.button]}
              >
                <Text style={[styles.nextLabel, dynamicStyles.buttonLabel]}>
                  {saving ? '...' : ctaTitle}
                </Text>
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      </View>
    </SafeScreen>
  );
}

const useStyles = makeAuthStyles(a => ({
  container: {
    flex: 1,
    backgroundColor: a.onboardBg,
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 8,
  },
  card: {
    flex: 1,
    borderWidth: 1,
    borderColor: a.onboardCardBorder,
    borderRadius: 20,
    backgroundColor: a.onboardCard,
    overflow: 'hidden',
    ...(a.onboardCardShadow ?? {}),
  },
  carousel: {
    flex: 1,
  },
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingTop: 8,
  },
  contentWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    maxWidth: 300,
  },
  icon: {
    fontSize: 86,
    lineHeight: 96,
    marginBottom: 18,
  },
  title: {
    color: a.onboardTitle,
    fontSize: 58,
    lineHeight: 64,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  subtitle: {
    marginTop: 16,
    color: a.onboardSubtitle,
    fontSize: 18,
    lineHeight: 27,
    textAlign: 'center',
    maxWidth: 270,
  },
  bottomWrap: {
    paddingHorizontal: 22,
    paddingBottom: 18,
    gap: 16,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  dot: {
    width: 11,
    height: 11,
    borderRadius: 5.5,
    backgroundColor: a.onboardDot,
  },
  dotActive: {
    backgroundColor: a.onboardDotActive,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  buttonBase: {
    flex: 1,
  },
  skipButton: {
    minHeight: 80,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: a.onboardSkipBorder,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: a.onboardSkipBg,
  },
  nextButton: {
    minHeight: 80,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipLabel: {
    color: a.onboardSkipText,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '600',
  },
  nextLabel: {
    color: '#FFFFFF',
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '600',
  },
}));
