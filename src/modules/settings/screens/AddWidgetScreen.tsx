import {
  BatteryCharging,
  Bell,
  Droplets,
  Footprints,
  LayoutGrid,
  Settings2,
  Sparkles,
} from 'lucide-react-native';
import React, { useCallback, useState } from 'react';
import { Linking, Platform, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useFocusEffect, useNavigation } from '@react-navigation/native';

import { GradientButton } from '../../../components/common/GradientButton';
import { IconChip } from '../../../components/themed/IconChip';
import { ThemedCard } from '../../../components/themed/ThemedCard';
import { ThemedHeader } from '../../../components/themed/ThemedHeader';
import { ThemedListRow } from '../../../components/themed/ThemedListRow';
import { ThemedScreen } from '../../../components/themed/ThemedScreen';
import { ThemedSection } from '../../../components/themed/ThemedSection';
import { ThemedStatusBar } from '../../../components/themed/ThemedStatusBar';
import {
  hasNotificationPermission,
  isBackgroundStepTrackingEnabled,
  startBackgroundStepTracking,
} from '../../../services/stepService';
import { makeStyles } from '../../../theme/makeStyles';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { radii, typeScale } from '../../../theme/tokens';
import { appAlert } from '../../../utils/feedback';

type TrackingStatus = 'checking' | 'on' | 'off' | 'unsupported';

const KEEP_ALIVE_TIPS = [
  'Keep notifications allowed for WellSync.',
  "Don't stop the service from the notification shade or force-stop the app.",
  'Set battery usage to "Unrestricted": Settings → Apps → WellSync → Battery.',
  'On some phones (Xiaomi, Oppo, Vivo, OnePlus), also allow Autostart / background activity.',
];

export function AddWidgetScreen() {
  const { t } = useAppTheme();
  const styles = useStyles();
  const navigation = useNavigation();
  const [status, setStatus] = useState<TrackingStatus>('checking');
  const [enabling, setEnabling] = useState(false);

  const refreshStatus = useCallback(async () => {
    if (Platform.OS !== 'android') {
      setStatus('unsupported');
      return;
    }
    try {
      const [running, permitted] = await Promise.all([
        isBackgroundStepTrackingEnabled(),
        hasNotificationPermission(),
      ]);
      setStatus(running && permitted ? 'on' : 'off');
    } catch {
      setStatus('off');
    }
  }, []);

  // Re-check on focus so returning from system settings updates the status.
  useFocusEffect(
    useCallback(() => {
      refreshStatus().catch(() => {});
    }, [refreshStatus]),
  );

  const handleEnable = useCallback(async () => {
    if (enabling) {
      return;
    }
    setEnabling(true);
    try {
      const started = await startBackgroundStepTracking();
      if (!started) {
        appAlert(
          'Step notification',
          'WellSync needs notification and physical activity permission to show the step notification. You can allow them in system settings.',
          undefined,
          { variant: 'warning' },
        );
      }
    } catch {
      appAlert(
        'Step notification',
        'Could not turn on the step notification. Please try again.',
        undefined,
        { variant: 'error' },
      );
    } finally {
      setEnabling(false);
      refreshStatus().catch(() => {});
    }
  }, [enabling, refreshStatus]);

  const openSystemSettings = useCallback(() => {
    Linking.openSettings().catch(() =>
      appAlert('Settings', 'Could not open system settings on this device.', undefined, {
        variant: 'error',
      }),
    );
  }, []);

  const statusLabel =
    status === 'on'
      ? 'On'
      : status === 'off'
        ? 'Off'
        : status === 'unsupported'
          ? 'Android only'
          : 'Checking…';
  const statusColor = status === 'on' ? t.success : status === 'off' ? t.warning : t.textTertiary;

  return (
    <>
      <ThemedStatusBar />
      <ThemedScreen backdrop>
        <ThemedHeader title="Home widget" onBack={() => navigation.goBack()} />

        <ThemedCard index={1} variant="hero">
          <View style={styles.topRow}>
            <IconChip Icon={LayoutGrid} variant="gradient" size={52} radius={16} />
            <View style={styles.pill}>
              <Sparkles size={13} color={t.primaryText} />
              <Text style={styles.pillText}>Coming soon</Text>
            </View>
          </View>
          <View style={styles.copy}>
            <Text style={styles.title}>Home-screen widget is on the way</Text>
            <Text style={styles.body}>
              We're building a WellSync widget that shows your steps and water at a glance.
              It isn't available yet, so you won't find it in your phone's widget list for
              now. We'll let you know in an update when it's ready.
            </Text>
          </View>
        </ThemedCard>

        <ThemedCard index={2}>
          <Text style={styles.previewLabel}>Preview (sample, not your data)</Text>
          <View style={styles.previewRow}>
            <View style={[styles.previewTile, { backgroundColor: t.tint.steps }]}>
              <IconChip Icon={Footprints} color={t.rings.steps.colors[0]} size={30} radius={10} />
              <Text style={styles.previewTitle}>Steps</Text>
              <View style={[styles.previewBar, { backgroundColor: t.rings.steps.trackColor }]}>
                <LinearGradient
                  colors={t.rings.steps.colors}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.previewFill, styles.fillSteps]}
                />
              </View>
            </View>
            <View style={[styles.previewTile, { backgroundColor: t.tint.water }]}>
              <IconChip Icon={Droplets} color={t.rings.water.colors[0]} size={30} radius={10} />
              <Text style={styles.previewTitle}>Water</Text>
              <View style={[styles.previewBar, { backgroundColor: t.rings.water.trackColor }]}>
                <LinearGradient
                  colors={t.rings.water.colors}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.previewFill, styles.fillWater]}
                />
              </View>
            </View>
          </View>
        </ThemedCard>

        <ThemedSection
          title="Available today"
          index={3}
          footer="The step notification shows today's steps and goal progress without opening the app.">
          <ThemedListRow
            Icon={Bell}
            label="Step notification"
            sublabel="Always-on steps in your notification shade"
            trailing={
              <Text style={[styles.status, { color: statusColor }]}>{statusLabel}</Text>
            }
          />
          <ThemedListRow
            Icon={Settings2}
            label="App notification settings"
            sublabel="Allow notifications for WellSync"
            onPress={openSystemSettings}
          />
        </ThemedSection>

        {status === 'off' ? (
          <GradientButton
            title="Turn on step notification"
            loading={enabling}
            disabled={enabling}
            onPress={handleEnable}
            accessibilityLabel="Turn on step notification"
          />
        ) : null}

        <ThemedCard index={4}>
          <View style={styles.tipsHeader}>
            <IconChip Icon={BatteryCharging} color={t.success} size={32} radius={10} />
            <Text style={styles.tipsTitle}>Keep the step notification running</Text>
          </View>
          <View style={styles.tips}>
            {KEEP_ALIVE_TIPS.map((tip, i) => (
              <View key={tip} style={styles.tipRow}>
                <Text style={styles.tipIndex}>{i + 1}</Text>
                <Text style={styles.tipText}>{tip}</Text>
              </View>
            ))}
          </View>
        </ThemedCard>
      </ThemedScreen>
    </>
  );
}

const useStyles = makeStyles(t => ({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
    backgroundColor: t.primarySoft,
  },
  pillText: {
    ...typeScale.caption,
    fontWeight: '700',
    color: t.primaryText,
  },
  copy: {
    gap: 6,
  },
  title: {
    ...typeScale.title2,
    color: t.text,
  },
  body: {
    ...typeScale.body,
    lineHeight: 22,
    color: t.textSecondary,
  },
  previewLabel: {
    ...typeScale.overline,
    color: t.textSecondary,
  },
  previewRow: {
    flexDirection: 'row',
    gap: 12,
  },
  previewTile: {
    flex: 1,
    borderRadius: radii.lg,
    padding: 14,
    gap: 10,
  },
  previewTitle: {
    ...typeScale.callout,
    fontWeight: '700',
    color: t.text,
  },
  previewBar: {
    height: 8,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  previewFill: {
    height: '100%',
    borderRadius: radii.pill,
  },
  fillSteps: {
    width: '64%',
  },
  fillWater: {
    width: '46%',
  },
  status: {
    ...typeScale.callout,
    fontWeight: '700',
  },
  tipsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tipsTitle: {
    ...typeScale.callout,
    fontWeight: '700',
    color: t.text,
    flex: 1,
  },
  tips: {
    gap: 10,
  },
  tipRow: {
    flexDirection: 'row',
    gap: 10,
  },
  tipIndex: {
    ...typeScale.caption,
    fontWeight: '700',
    color: t.primaryText,
    width: 18,
    textAlign: 'center',
    lineHeight: 20,
  },
  tipText: {
    ...typeScale.body,
    lineHeight: 20,
    color: t.textSecondary,
    flex: 1,
  },
}));
