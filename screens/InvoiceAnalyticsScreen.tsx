import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Dimensions} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';
import { InvoiceStats } from '../types';
import { invoiceService } from '../services/invoiceService';
import { useAuth } from '../contexts/AuthContext';

const { width } = Dimensions.get('window');

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: any;
  color: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
}

const StatCard: React.FC<StatCardProps> = ({ title, value, subtitle, icon, color, trend }) => (
  <View style={[styles.statCard, { borderLeftColor: color, borderLeftWidth: 4 }]}>
    <View style={styles.statHeader}>
      <View style={[styles.statIcon, { backgroundColor: color + '20' }]}>
        <Ionicons name={icon} size={24} color={color} />
      </View>
      {trend && (
        <View style={[styles.trendBadge, trend.isPositive ? styles.trendPositive : styles.trendNegative]}>
          <Ionicons
            name={trend.isPositive ? 'trending-up' : 'trending-down'}
            size={12}
            color={trend.isPositive ? COLORS.success : COLORS.error}
          />
          <Text style={[styles.trendText, trend.isPositive ? styles.trendTextPositive : styles.trendTextNegative]}>
            {Math.abs(trend.value)}%
          </Text>
        </View>
      )}
    </View>
    <View style={styles.statContent}>
      <Text style={styles.statValue}>{typeof value === 'number' ? value.toLocaleString() : value}</Text>
      <Text style={styles.statTitle}>{title}</Text>
      {subtitle && <Text style={styles.statSubtitle}>{subtitle}</Text>}
    </View>
  </View>
);

export default function InvoiceAnalyticsScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();

  const [stats, setStats] = useState<InvoiceStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState<'7d' | '30d' | '90d'>('30d');

  useEffect(() => {
    loadStats();
  }, [selectedPeriod]);

  const loadStats = async () => {
    if (!user?.id) return;

    setLoading(true);
    try {
      // Calculate date based on selected period
      const endDate = new Date();
      const startDate = new Date();

      switch (selectedPeriod) {
        case '7d':
          startDate.setDate(endDate.getDate() - 7);
          break;
        case '30d':
          startDate.setDate(endDate.getDate() - 30);
          break;
        case '90d':
          startDate.setDate(endDate.getDate() - 90);
          break;
      }

      // For demo purposes, we'll get all stats and filter client-side
      // In production, you'd modify the backend to accept date ranges
      const allStats = await invoiceService.getStats(user.id);

      // Filter stats for the selected period
      const filteredStats = allStats.filter(stat => {
        const statDate = new Date(stat.date);
        return statDate >= startDate && statDate <= endDate;
      });

      setStats(filteredStats);
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateAggregates = () => {
    const total = stats.reduce((acc, stat) => ({
      total_invoices: acc.total_invoices + stat.total_invoices,
      total_amount: acc.total_amount + stat.total_amount,
      paid_amount: acc.paid_amount + stat.paid_amount,
      outstanding_amount: acc.outstanding_amount + stat.outstanding_amount,
      unique_customers: Math.max(acc.unique_customers, stat.unique_customers),
      average_invoice_value: acc.average_invoice_value + (stat.average_invoice_value * stat.total_invoices)}), {
      total_invoices: 0,
      total_amount: 0,
      paid_amount: 0,
      outstanding_amount: 0,
      unique_customers: 0,
      average_invoice_value: 0});

    // Calculate weighted average for invoice value
    if (total.total_invoices > 0) {
      total.average_invoice_value = total.average_invoice_value / total.total_invoices;
    }

    return total;
  };

  const aggregates = calculateAggregates();
  const collectionRate = aggregates.total_amount > 0
    ? ((aggregates.paid_amount / aggregates.total_amount) * 100).toFixed(1)
    : '0.0';

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading analytics...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={[COLORS.primary, COLORS.primary + 'E6']}
        style={styles.headerGradient}
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color={COLORS.white} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Invoice Analytics</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Period Selector */}
        <View style={styles.periodSelector}>
          {[
            { key: '7d', label: '7 Days' },
            { key: '30d', label: '30 Days' },
            { key: '90d', label: '90 Days' },
          ].map((period) => (
            <TouchableOpacity
              key={period.key}
              style={[
                styles.periodButton,
                selectedPeriod === period.key && styles.periodButtonActive,
              ]}
              onPress={() => setSelectedPeriod(period.key as any)}
            >
              <Text
                style={[
                  styles.periodButtonText,
                  selectedPeriod === period.key && styles.periodButtonTextActive,
                ]}
              >
                {period.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Summary Cards */}
        <View style={styles.statsGrid}>
          <StatCard
            title="Total Invoices"
            value={aggregates.total_invoices}
            subtitle={`${selectedPeriod} period`}
            icon="document-text"
            color={COLORS.primary}
          />

          <StatCard
            title="Total Amount"
            value={invoiceService.formatCurrency(aggregates.total_amount)}
            subtitle="Invoiced"
            icon="cash"
            color={COLORS.success}
          />

          <StatCard
            title="Paid Amount"
            value={invoiceService.formatCurrency(aggregates.paid_amount)}
            subtitle={`${collectionRate}% collected`}
            icon="checkmark-circle"
            color={COLORS.info}
          />

          <StatCard
            title="Outstanding"
            value={invoiceService.formatCurrency(aggregates.outstanding_amount)}
            subtitle="Awaiting payment"
            icon="time"
            color={aggregates.outstanding_amount > 0 ? COLORS.warning : COLORS.success}
          />

          <StatCard
            title="Unique Customers"
            value={aggregates.unique_customers}
            subtitle="Active clients"
            icon="people"
            color={COLORS.secondary}
          />

          <StatCard
            title="Avg Invoice Value"
            value={invoiceService.formatCurrency(aggregates.average_invoice_value)}
            subtitle="Per invoice"
            icon="calculator"
            color={COLORS.warning}
          />
        </View>

        {/* Detailed Breakdown */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Payment Status Breakdown</Text>

          <View style={styles.breakdownCard}>
            <View style={styles.breakdownRow}>
              <View style={styles.breakdownLabel}>
                <View style={[styles.statusDot, { backgroundColor: COLORS.success }]} />
                <Text style={styles.breakdownText}>Paid</Text>
              </View>
              <Text style={styles.breakdownValue}>
                {invoiceService.formatCurrency(aggregates.paid_amount)}
              </Text>
            </View>

            <View style={styles.breakdownRow}>
              <View style={styles.breakdownLabel}>
                <View style={[styles.statusDot, { backgroundColor: COLORS.warning }]} />
                <Text style={styles.breakdownText}>Outstanding</Text>
              </View>
              <Text style={styles.breakdownValue}>
                {invoiceService.formatCurrency(aggregates.outstanding_amount)}
              </Text>
            </View>

            <View style={[styles.breakdownRow, styles.breakdownTotal]}>
              <Text style={styles.breakdownTotalText}>Total Invoiced</Text>
              <Text style={styles.breakdownTotalValue}>
                {invoiceService.formatCurrency(aggregates.total_amount)}
              </Text>
            </View>
          </View>
        </View>

        {/* Insights */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Insights</Text>

          <View style={styles.insightsContainer}>
            {aggregates.total_invoices === 0 ? (
              <View style={styles.insightCard}>
                <Ionicons name="bulb-outline" size={24} color={COLORS.primary} />
                <Text style={styles.insightText}>
                  Start creating invoices to see your analytics and insights here.
                </Text>
              </View>
            ) : (
              <>
                <View style={styles.insightCard}>
                  <Ionicons name="trending-up" size={24} color={COLORS.success} />
                  <Text style={styles.insightText}>
                    Your collection rate is {collectionRate}%. {parseFloat(collectionRate) >= 90 ? 'Excellent performance!' : 'Consider following up on outstanding payments.'}
                  </Text>
                </View>

                <View style={styles.insightCard}>
                  <Ionicons name="people" size={24} color={COLORS.info} />
                  <Text style={styles.insightText}>
                    You've served {aggregates.unique_customers} unique customers in this period.
                  </Text>
                </View>

                {aggregates.average_invoice_value > 0 && (
                  <View style={styles.insightCard}>
                    <Ionicons name="stats-chart" size={24} color={COLORS.warning} />
                    <Text style={styles.insightText}>
                      Average invoice value: {invoiceService.formatCurrency(aggregates.average_invoice_value)}
                    </Text>
                  </View>
                )}
              </>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background},
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'},
  loadingText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray600},
  headerGradient: {
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.lg},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.md},
  backButton: {
    padding: SPACING.sm},
  headerTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.white},
  periodSelector: {
    flexDirection: 'row',
    backgroundColor: COLORS.white + '20',
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.sm,
    marginHorizontal: SPACING.lg,
    gap: SPACING.sm},
  periodButton: {
    flex: 1,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center'},
  periodButtonActive: {
    backgroundColor: COLORS.white},
  periodButtonText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.white,
    fontWeight: '500'},
  periodButtonTextActive: {
    color: COLORS.primary},
  content: {
    flex: 1,
    padding: SPACING.lg},
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
    marginBottom: SPACING.xl},
  statCard: {
    width: (width - SPACING.lg * 2 - SPACING.md) / 2,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.sm},
  statHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm},
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center'},
  trendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm,
    gap: SPACING.xs},
  trendPositive: {
    backgroundColor: COLORS.success + '20'},
  trendNegative: {
    backgroundColor: COLORS.error + '20'},
  trendText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600'},
  trendTextPositive: {
    color: COLORS.success},
  trendTextNegative: {
    color: COLORS.error},
  statContent: {
    flex: 1},
  statValue: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.gray900,
    marginBottom: SPACING.xs},
  statTitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600,
    fontWeight: '500'},
  statSubtitle: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.gray500,
    marginTop: SPACING.xs},
  section: {
    marginBottom: SPACING.xl},
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.gray900,
    marginBottom: SPACING.md},
  breakdownCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.sm},
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm},
  breakdownLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm},
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4},
  breakdownText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray700},
  breakdownValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.gray900},
  breakdownTotal: {
    borderTopWidth: 1,
    borderTopColor: COLORS.gray200,
    paddingTop: SPACING.md,
    marginTop: SPACING.sm},
  breakdownTotalText: {
    fontSize: FONT_SIZES.md,
    fontWeight: 'bold',
    color: COLORS.gray900},
  breakdownTotalValue: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.primary},
  insightsContainer: {
    gap: SPACING.md},
  insightCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.md,
    ...SHADOWS.sm},
  insightText: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    color: COLORS.gray700,
    lineHeight: 22}});


