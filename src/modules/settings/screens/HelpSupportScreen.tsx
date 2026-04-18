import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ChevronLeft, CircleHelp, Mail } from 'lucide-react-native';
import React from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Screen } from '../../../components/common/Screen';
import { AppRootStackParamList } from '../../../navigation/types';
import { theme } from '../../../theme';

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
  const openContactSupport = async () => {
    const mailto = 'mailto:support-dummy@wellsync.app?subject=WellSync%20Support';
    try {
      const canOpen = await Linking.canOpenURL(mailto);
      if (!canOpen) {
        Alert.alert('Contact Support', 'No email app is available on this device.');
        return;
      }
      await Linking.openURL(mailto);
    } catch {
      Alert.alert('Contact Support', 'Unable to open email app right now.');
    }
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
          <ChevronLeft color={theme.palette.text} size={22} />
        </Pressable>
        <Text style={styles.heading}>Help & Support</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>FAQ</Text>
          {FAQS.map(item => (
            <View key={item.question} style={styles.faqItem}>
              <View style={styles.questionRow}>
                <CircleHelp size={15} color="#818CF8" />
                <Text style={styles.question}>{item.question}</Text>
              </View>
              <Text style={styles.answer}>{item.answer}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <Pressable style={({ pressed }) => [styles.contactButton, pressed && styles.contactButtonPressed]} onPress={() => {
        openContactSupport().catch(() => {});
      }}>
        <Mail size={16} color="#FFFFFF" />
        <Text style={styles.contactButtonText}>Contact Support</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backButton: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: {
    color: theme.palette.text,
    fontSize: 28,
    fontWeight: '800',
  },
  content: {
    paddingBottom: 8,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.palette.border,
    backgroundColor: theme.palette.surface,
    padding: 16,
    gap: 12,
  },
  sectionTitle: {
    color: theme.palette.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  faqItem: {
    borderRadius: 14,
    backgroundColor: theme.palette.surfaceMuted,
    padding: 12,
    gap: 8,
  },
  questionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  question: {
    flex: 1,
    color: theme.palette.text,
    fontSize: 14,
    fontWeight: '700',
  },
  answer: {
    color: theme.palette.textMuted,
    fontSize: 13,
    lineHeight: 20,
  },
  contactButton: {
    minHeight: 46,
    borderRadius: 14,
    backgroundColor: theme.palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  contactButtonPressed: {
    opacity: 0.9,
  },
  contactButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
