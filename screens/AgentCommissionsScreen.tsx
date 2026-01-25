import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { COLORS, SPACING, FONT_SIZES, FONT_WEIGHTS, BORDER_RADIUS } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';
import { useAuth } from '../contexts/AuthContext';
import { Card, LoadingSpinner, EmptyState } from '../components/common';

interface CommissionRecord {
  id: string;
  transactionId?: string;
  amount: number;
  commissionType: 'transaction' | 'referral' | 'bonus' | 'adjustment';
  status: 'pending' | 'paid' | 'cancelled';
  description?: string;
  paidAt?: string;
  createdAt: string;
}

const AgentCommissionsScreen: React.FC = () => {
  const navigation = useNavigation();
  const { user } = useAuth();
  const [commissions, setCommissions] = useState<CommissionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    totalEarned: 0,
    paidCommission: 0,
    pendingCommission: 0});

  useEffect(() => {
    loadCommissions();
  }, []);

  const loadCommissions = async () => {
    try {
      // Mock data for demonstration
      const mockCommissions: CommissionRecord[] = [
        {
          id: '1',
          transactionId: 'TXN-001',
          amount: 125.50,
          commissionType: 'transaction',
          status: 'paid',
          description: 'Cash deposit commission',
          paidAt: '2024-12-20T10:00:00Z',
          createdAt: '2024-12-20T08:30:00Z'},
        {
          id: '2',
          transactionId: 'TXN-002',
          amount: 89.25,
          commissionType: 'transaction',
          status: 'paid',
          description: 'Money transfer commission',
          paidAt: '2024-12-19T15:45:00Z',
          createdAt: '2024-12-19T14:20:00Z'},
        {
          id: '3',
          amount: 250.00,
          commissionType: 'referral',
          status: 'pending',
          description: 'New agent recruitment bonus',
          createdAt: '2024-12-18T09:15:00Z'},
        {
          id: '4',
          transactionId: 'TXN-003',
          amount: 67.80,
          commissionType: 'transaction',
          status: 'pending',
          description: 'Bill payment commission',
          createdAt: '2024-12-17T16:30:00Z'},
      ];

      setCommissions(mockCommissions);

      // Calculate stats
      const totalEarned = mockCommissions.reduce((sum, comm) => sum + comm.amount, 0);
      const paidCommission = mockCommissions
        .filter(comm => comm.status === 'paid')
        .reduce((sum, comm) => sum + comm.amount, 0);
      const pendingCommission = mockCommissions
        .filter(comm => comm.status === 'pending')
        .reduce((sum, comm) => sum + comm.amount, 0);

      setStats({
        totalEarned,
        paidCommission,
        pendingCommission});
    } catch (error) {
      console.error('Error loading commissions:', error);
      Alert.alert('Error', 'Failed to load commission data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadCommissions();
  };

  const getCommissionTypeIcon = (type: string) => {
    switch (type) {
      case 'transaction':
        return 'swap-horizontal';
      case 'referral':
        return 'people';
      case 'bonus':
        return 'gift';
      case 'adjustment':
        return 'calculator';
      default:
        return 'cash';
    }
  };

  const getCommissionTypeColor = (type: string) => {
    switch (type) {
      case 'transaction':
        return COLORS.success;
      case 'referral':
        return COLORS.primary;
      case 'bonus':
        return COLORS.warning;
      case 'adjustment':
        return COLORS.info;
      default:
        return COLORS.gray500;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid':
        return COLORS.success;
      case 'pending':
        return COLORS.warning;
      case 'cancelled':
        return COLORS.error;
      default:
        return COLORS.gray500;
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-ZW', {
      style: 'currency',
      currency: 'ZWL'}).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-ZW', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'});
  };

  if (loading && !refreshing) {
    return <LoadingSpinner />;
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Commissions</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Stats Cards */}
      <View style={styles.statsContainer}>
        <Card style={styles.statCard}>
          <View style={styles.statIcon}>
            <Ionicons name="cash" size={24} color={COLORS.success} />
          </View>
          <View style={styles.statContent}>
            <Text style={styles.statValue}>{formatCurrency(stats.totalEarned)}</Text>
            <Text style={styles.statLabel}>Total Earned</Text>
          </View>
        </Card>

        <Card style={styles.statCard}>
          <View style={styles.statIcon}>
            <Ionicons name="checkmark-circle" size={24} color={COLORS.primary} />
          </View>
          <View style={styles.statContent}>
            <Text style={styles.statValue}>{formatCurrency(stats.paidCommission)}</Text>
            <Text style={styles.statLabel}>Paid</Text>
          </View>
        </Card>

        <Card style={styles.statCard}>
          <View style={styles.statIcon}>
            <Ionicons name="time" size={24} color={COLORS.warning} />
          </View>
          <View style={styles.statContent}>
            <Text style={styles.statValue}>{formatCurrency(stats.pendingCommission)}</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
        </Card>
      </View>

      {/* Commission List */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Commissions</Text>

        {commissions.length === 0 ? (
          <EmptyState
            icon="cash-outline"
            title="No Commissions Yet"
            message="Your commission history will appear here once you start processing transactions."
          />
        ) : (
          commissions.map((commission) => (
            <Card key={commission.id} style={styles.commissionCard}>
              <View style={styles.commissionHeader}>
                <View style={styles.commissionType}>
                  <View
                    style={[
                      styles.typeIcon,
                      { backgroundColor: getCommissionTypeColor(commission.commissionType) + '20' }
                    ]}
                  >
                    <Ionicons
                      name={getCommissionTypeIcon(commission.commissionType)}
                      size={16}
                      color={getCommissionTypeColor(commission.commissionType)}
                    />
                  </View>
                  <View>
                    <Text style={styles.commissionAmount}>
                      {formatCurrency(commission.amount)}
                    </Text>
                    <Text style={styles.commissionTypeText}>
                      {commission.commissionType.charAt(0).toUpperCase() + commission.commissionType.slice(1)}
                    </Text>
                  </View>
                </View>

                <View style={styles.statusContainer}>
                  <Text
                    style={[
                      styles.statusText,
                      { color: getStatusColor(commission.status) }
                    ]}
                  >
                    {commission.status.charAt(0).toUpperCase() + commission.status.slice(1)}
                  </Text>
                </View>
              </View>

              {commission.description && (
                <Text style={styles.commissionDescription}>
                  {commission.description}
                </Text>
              )}

              <View style={styles.commissionFooter}>
                <Text style={styles.commissionDate}>
                  {formatDate(commission.createdAt)}
                </Text>
                {commission.transactionId && (
                  <Text style={styles.transactionId}>
                    {commission.transactionId}
                  </Text>
                )}
              </View>
            </Card>
          ))
        )}
      </View>

      {/* Bottom spacing */}
      <View style={styles.bottomSpacing} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background},
  header: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.medium,
    paddingTop: SPACING.large + 20, // Account for status bar
    paddingBottom: SPACING.medium},
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center'},
  headerTitle: {
    fontSize: FONT_SIZES.large,
    fontWeight: FONT_WEIGHTS.bold,
    color: COLORS.white,
    textAlign: 'center'},
  placeholder: {
    width: 40},
  statsContainer: {
    flexDirection: 'row',
    padding: SPACING.medium,
    gap: SPACING.small},
  statCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.medium},
  statIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.gray100,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.medium},
  statContent: {
    flex: 1},
  statValue: {
    fontSize: FONT_SIZES.large,
    fontWeight: FONT_WEIGHTS.bold,
    color: COLORS.text,
    marginBottom: 4},
  statLabel: {
    fontSize: FONT_SIZES.small,
    color: COLORS.textSecondary},
  section: {
    padding: SPACING.medium},
  sectionTitle: {
    fontSize: FONT_SIZES.medium,
    fontWeight: FONT_WEIGHTS.semibold,
    color: COLORS.text,
    marginBottom: SPACING.medium},
  commissionCard: {
    marginBottom: SPACING.small,
    padding: SPACING.medium},
  commissionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.small},
  commissionType: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1},
  typeIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.small},
  commissionAmount: {
    fontSize: FONT_SIZES.medium,
    fontWeight: FONT_WEIGHTS.semibold,
    color: COLORS.text},
  commissionTypeText: {
    fontSize: FONT_SIZES.small,
    color: COLORS.textSecondary},
  statusContainer: {
    alignItems: 'flex-end'},
  statusText: {
    fontSize: FONT_SIZES.small,
    fontWeight: FONT_WEIGHTS.medium},
  commissionDescription: {
    fontSize: FONT_SIZES.small,
    color: COLORS.textSecondary,
    marginBottom: SPACING.small},
  commissionFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'},
  commissionDate: {
    fontSize: FONT_SIZES.small,
    color: COLORS.textSecondary},
  transactionId: {
    fontSize: FONT_SIZES.small,
    color: COLORS.primary,
    fontWeight: FONT_WEIGHTS.medium},
  bottomSpacing: {
    height: SPACING.large}});

export default AgentCommissionsScreen;


