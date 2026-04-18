import { StyleSheet } from 'react-native';

import { theme } from '../../theme';

export const authScreenStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.palette.background,
  },
  authScrollContent: {
    flexGrow: 1,
    justifyContent: 'flex-start',
    paddingBottom: theme.spacing.xl,
  },
  authBlock: {
    gap: theme.spacing.md,
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
    paddingTop: 12,
    paddingBottom: 20,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
  },
  heroBlock: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.xl,
  },
  logo: {
    width: 84,
    height: 84,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: theme.palette.primary,
    shadowOpacity: 0.3,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  centeredLogo: {
    alignSelf: 'center',
    width: 84,
    height: 84,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: theme.palette.primary,
    shadowOpacity: 0.3,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  welcomeEmoji: {
    fontSize: 58,
  },
  logoText: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
  },
  title: {
    color: theme.palette.text,
    fontSize: 32,
    lineHeight: 36,
    fontWeight: '700',
    textAlign: 'center',
  },
  screenTitle: {
    color: theme.palette.text,
    fontSize: 28,
    lineHeight: 32,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    color: theme.palette.textMuted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: theme.spacing.xs,
  },
  card: {
    gap: theme.spacing.md,
  },
  inputGroup: {
    gap: theme.spacing.sm,
  },
  label: {
    color: theme.palette.textMuted,
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  input: {
    minHeight: 48,
    borderRadius: 16,
    backgroundColor: theme.palette.surfaceMuted,
    color: theme.palette.text,
    paddingHorizontal: 14,
    fontSize: 14,
  },
  helper: {
    color: theme.palette.textMuted,
    fontSize: 11,
    lineHeight: 18,
  },
  helperCentered: {
    color: theme.palette.textMuted,
    fontSize: 11,
    lineHeight: 18,
    textAlign: 'center',
  },
  error: {
    color: '#F28B9A',
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
  },
  footerText: {
    color: theme.palette.textMuted,
    fontSize: 13,
    textAlign: 'center',
  },
  footerButton: {
    alignSelf: 'center',
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  footerLink: {
    color: theme.palette.primary,
    fontWeight: '700',
  },
  bottomStack: {
    gap: theme.spacing.sm,
    paddingBottom: theme.spacing.sm,
    marginTop: 'auto',
  },
  infoPanel: {
    borderRadius: 16,
    padding: 14,
  },
  infoBadge: {
    alignSelf: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(249, 65, 68, 0.12)',
    marginTop: theme.spacing.sm,
  },
  infoBadgeText: {
    color: theme.palette.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  twoColRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  flexOne: {
    flex: 1,
  },
});
