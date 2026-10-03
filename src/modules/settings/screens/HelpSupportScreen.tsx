import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CircleHelp, LifeBuoy, Mail } from 'lucide-react-native';
import React from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';

import { GradientButton } from '../../../components/common/GradientButton';
import { IconChip } from '../../../components/themed/IconChip';
import { ThemedCard } from '../../../components/themed/ThemedCard';
import { ThemedHeader } from '../../../components/themed/ThemedHeader';
import { ThemedScreen } from '../../../components/themed/ThemedScreen';
import { ThemedStatusBar } from '../../../components/themed/ThemedStatusBar';
import { AppRootStackParamList } from '../../../navigation/types';
import { makeStyles } from '../../../theme/makeStyles';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { typeScale } from '../../../theme/tokens';
import { appAlert } from '../../../utils/feedback';

type Props = NativeStackScreenProps<AppRootStackParamList, 'HelpSupport'>;

const FAQS = [
  {
    question: 'How does WellSync calculate my daily calories?',
    answer:
      'Calories are estimated from your activity, steps, and profile data to give a daily burn overview.',
  },
  {
    question: 'Why are my steps not updating?',
    answer:
      'Make sure motion permissions are enabled and run Google Sync from Settings to pull latest fitness data.',
  },
  {
    question: 'Can I edit or delete logged water entries?',
    answer:
      'Yes, you can manage water logs from the Water section and changes are reflected in your daily total.',
  },
  {
    question: 'Is my health data secure?',
    answer:
      'Your account uses Firebase authentication and your app data is stored in your secure user profile.',
  },
];

export function HelpSupportScreen({ navigation }: Props) {
  const { t } = useAppTheme();
  const styles = useStyles();

  const openContactSupport = async () => {
    const mailto = 'mailto:wellsynctrack@gmail.com?subject=WellSync%20Support';
    try {
      const canOpen = await Linking.canOpenURL(mailto);
      if (!canOpen) {
        appAlert('Contact Support', 'No email app is available on this device.', undefined, {
          variant: 'info',
        });
        return;
      }
      await Linking.openURL(mailto);
    } catch {
      appAlert('Contact Support', 'Unable to open email app right now.', undefined, {
        variant: 'error',
      });
    }
  };

  return (
    <>
      <ThemedStatusBar />
      <ThemedScreen backdrop>
        <ThemedHeader title="Help & Support" onBack={() => navigation.goBack()} />

        <ScrollView contentContainerStyle={styles.content}>
          <ThemedCard index={1} variant="hero">
            <View style={styles.heroRow}>
              <IconChip Icon={LifeBuoy} variant="gradient" size={48} radius={16} />
              <View style={styles.heroCopy}>
                <Text style={styles.heroTitle}>How can we help?</Text>
                <Text style={styles.heroSubtitle}>
                  Quick answers to common questions, or reach our team directly.
                </Text>
              </View>
            </View>
          </ThemedCard>

          <Text style={styles.sectionTitle}>FAQ</Text>
          <ThemedCard index={2} style={styles.faqCard}>
            {FAQS.map((item, i) => (
              <View key={item.question}>
                {i > 0 ? <View style={styles.separator} /> : null}
                <View style={styles.faqItem}>
                  <View style={styles.questionRow}>
                    <IconChip Icon={CircleHelp} color={t.purple} size={28} radius={9} />
                    <Text style={styles.question}>{item.question}</Text>
                  </View>
                  <Text style={styles.answer}>{item.answer}</Text>
                </View>
              </View>
            ))}
          </ThemedCard>
        </ScrollView>

        <GradientButton
          title="Contact Support"
          leftSlot={<Mail size={18} color={t.onAccent} />}
          onPress={() => {
            openContactSupport().catch(() => {});
          }}
        />
      </ThemedScreen>
    </>
  );
}

const useStyles = makeStyles(t => ({
  content: {
    paddingBottom: 8,
    gap: 14,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  heroCopy: {
    flex: 1,
    gap: 4,
  },
  heroTitle: {
    ...typeScale.title2,
    color: t.text,
  },
  heroSubtitle: {
    ...typeScale.footnote,
    fontWeight: '400',
    color: t.textSecondary,
    lineHeight: 19,
  },
  sectionTitle: {
    ...typeScale.overline,
    color: t.textSecondary,
    paddingHorizontal: 4,
    marginTop: 4,
    marginBottom: -6,
  },
  faqCard: {
    padding: 0,
    gap: 0,
    overflow: 'hidden',
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: t.separator,
    marginLeft: 58,
  },
  faqItem: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 6,
  },
  questionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  question: {
    ...typeScale.body,
    fontWeight: '600',
    color: t.text,
    flex: 1,
  },
  answer: {
    ...typeScale.footnote,
    fontWeight: '400',
    lineHeight: 20,
    color: t.textSecondary,
    marginLeft: 42,
  },
}));
