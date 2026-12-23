import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ScreenContainer } from '../components/ScreenContainer';
import { APP_CONFIG } from '../constants/app';
import { COLORS, FONT_SIZE, RADIUS, SPACING } from '../constants/theme';
import type { SettingsStackParamList } from '../navigation/types';

type SettingsScreenProps = NativeStackScreenProps<SettingsStackParamList, 'SettingsHome'>;

export function SettingsScreen({ navigation }: SettingsScreenProps) {
  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Settings</Text>
          <Text style={styles.subtitle}>
            Application information, fitness goal management, and local storage details.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Preferences</Text>
          <Pressable
            style={({ pressed }) => [styles.actionRow, pressed && styles.rowPressed]}
            onPress={() => navigation.navigate('Goals')}
            accessibilityRole="button"
            accessibilityLabel="Manage Fitness Goals"
            accessibilityHint="Opens fitness goals configuration and live progress"
            testID="settings-manage-goals-button"
          >
            <View style={styles.actionLeft}>
              <Ionicons name="trophy-outline" size={20} color={COLORS.primary} />
              <View style={styles.actionText}>
                <Text style={styles.actionTitle}>Manage Fitness Goals</Text>
                <Text style={styles.actionSubtitle}>
                  Daily steps, active minutes, and weekly workouts
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </Pressable>
        </View>

        <View style={styles.card} testID="settings-app-info-card">
          <Text style={styles.cardTitle}>Application Information</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>App Name</Text>
            <Text style={styles.infoValue}>{APP_CONFIG.name}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Version</Text>
            <Text style={styles.infoValue} testID="settings-app-version">
              {APP_CONFIG.version}
            </Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Database Schema</Text>
            <Text style={styles.infoValue}>v{APP_CONFIG.schemaVersion}</Text>
          </View>
        </View>

        <View style={styles.card} testID="settings-privacy-card">
          <Text style={styles.cardTitle}>Data & Privacy</Text>
          <Text style={styles.bodyText}>
            All workouts, daily activity entries, and fitness goals are stored exclusively on this
            device in a local SQLite database ({APP_CONFIG.databaseName}).
          </Text>
          <Text style={styles.bodyText}>
            This application does not require an account, does not transmit data to any cloud
            server, and does not include third-party tracking.
          </Text>
        </View>

        <View style={styles.card} testID="settings-limitations-card">
          <Text style={styles.cardTitle}>Manual Entry Limitations</Text>
          <Text style={styles.bodyText}>
            All activity metrics (steps, distance, calories burned, and active minutes) are entered
            manually. Automatic step counting, background sensors, Google Fit, Health Connect, and
            Apple Health are not connected in this version.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>About</Text>
          <Text style={styles.bodyText}>
            CodeAlpha Fitness Tracker is an offline-first mobile app built with React Native, Expo,
            TypeScript, and Expo SQLite for tracking workouts, daily physical activity, progress
            analytics, and personal goals.
          </Text>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    gap: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  header: {
    gap: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  title: {
    fontSize: FONT_SIZE.xxl,
    fontWeight: '700',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: FONT_SIZE.sm,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  cardTitle: {
    fontSize: FONT_SIZE.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 2,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    minHeight: 48,
    paddingVertical: SPACING.xs,
  },
  rowPressed: {
    opacity: 0.75,
  },
  actionLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  actionText: {
    flex: 1,
    gap: 2,
  },
  actionTitle: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
  actionSubtitle: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textSecondary,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.xs,
  },
  infoLabel: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
  },
  infoValue: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  bodyText: {
    fontSize: FONT_SIZE.sm,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
});
