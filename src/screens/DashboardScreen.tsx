import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { ScreenContainer } from '../components/ScreenContainer';
import { APP_CONFIG } from '../constants/app';
import { COLORS, FONT_SIZE, RADIUS, SPACING } from '../constants/theme';
import type { DatabaseState } from '../types/database';

interface DashboardScreenProps {
  readonly databaseState: DatabaseState;
}

const PLANNED_MODULES = [
  {
    title: 'Workout Logging',
    description: 'Create, edit, filter, and review workouts backed by SQLite.',
  },
  {
    title: 'Daily Activity Tracking',
    description: 'Manual daily entry for steps, distance, calories, and active minutes.',
  },
  {
    title: 'Progress & Insights',
    description: 'Date-range summaries and visual trend charts built from real saved data.',
  },
] as const;

export function DashboardScreen({ databaseState }: DashboardScreenProps) {
  const schemaLabel =
    databaseState.schemaVersion !== null ? `v${databaseState.schemaVersion}` : 'Pending';

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>{APP_CONFIG.milestone}</Text>
          <Text style={styles.title}>{APP_CONFIG.name}</Text>
          <Text style={styles.subtitle}>
            Local persistence, typed repositories, and navigation shell are ready for upcoming
            feature milestones.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>System Foundation</Text>
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>SQLite Engine</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {databaseState.status === 'ready' ? 'Ready' : databaseState.status}
              </Text>
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Schema Version</Text>
            <Text style={styles.statusValue}>{schemaLabel}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Sensor Integration</Text>
            <Text style={styles.statusValue}>Not implemented</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Planned Modules</Text>
          {PLANNED_MODULES.map((moduleItem) => (
            <View key={moduleItem.title} style={styles.moduleCard}>
              <Text style={styles.moduleTitle}>{moduleItem.title}</Text>
              <Text style={styles.moduleDescription}>{moduleItem.description}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    gap: SPACING.lg,
    paddingBottom: SPACING.xl,
  },
  header: {
    gap: SPACING.xs,
  },
  eyebrow: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '600',
    color: COLORS.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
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
    marginBottom: SPACING.xs,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.xs,
  },
  statusLabel: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
  },
  statusValue: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
  badge: {
    backgroundColor: COLORS.successSurface,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
  },
  badgeText: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '600',
    color: COLORS.success,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  section: {
    gap: SPACING.sm,
  },
  sectionTitle: {
    fontSize: FONT_SIZE.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  moduleCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    gap: SPACING.xs,
  },
  moduleTitle: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
  moduleDescription: {
    fontSize: FONT_SIZE.xs,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
});
