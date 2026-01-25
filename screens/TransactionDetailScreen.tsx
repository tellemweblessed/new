import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useTranslation } from 'react-i18next';

import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';
import { Transaction, RootStackParamList } from '../types';
import { formatCurrency, formatDateTime, formatRelativeTime } from '../utils';

type TransactionDetailScreenRouteProp = RouteProp<RootStackParamList, 'TransactionDetail'>;
type TransactionDetailScreenNavigationProp = StackNavigationProp<RootStackParamList, 'TransactionDetail'>;

interface Props {
  route: TransactionDetailScreenRouteProp;
  navigation: TransactionDetailScreenNavigationProp;
}

export default function TransactionDetailScreen({ route, navigation }: Props) {
  const { transaction } = route.params;
  const { t } = useTranslation();

  const getTransactionIcon = (type: string, category: string) => {
    switch (type) {
      case 'receive':
        return 'arrow-down-circle';
      case 'send':
        return 'arrow-up-circle';
      case 'topup':
        return 'add-circle';
      default:
        switch (category) {
          case 'food':
            return 'restaurant';
          case 'transport':
            return 'car';
          case 'shopping':
            return 'bag';
          case 'entertainment':
            return 'film';
          case 'bills':
            return 'receipt';
          default:
            return 'cash';
        }
    }
  };

  const getTransactionColor = (type: string) => {
    switch (type) {
      case 'receive':
      case 'topup':
        return COLORS.success;
      case 'send':
        return COLORS.error;
      default:
        return COLORS.primary;
    }
  };

  const handleViewReceipt = () => {
    Alert.alert('Receipt', 'Receipt functionality would open here');
  };

  const handleReportIssue = () => {
    Alert.alert('Report Issue', 'Issue reporting would open here');
  };

  const handleRepeatTransaction = () => {
    if (transaction.type === 'send') {
      navigation.navigate('Send');
    } else {
      Alert.alert('Repeat', 'This transaction type cannot be repeated');
    }
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Transaction Header */}
      <View style={styles.header}>
        <View style={[styles.transactionIcon, { backgroundColor: getTransactionColor(transaction.type) + '20' }]}>
          <Ionicons
            name={getTransactionIcon(transaction.type, transaction.category) as any}
            size={48}
            color={getTransactionColor(transaction.type)}
          />
        </View>
        <Text style={styles.transactionAmount}>
          {transaction.type === 'receive' || transaction.type === 'topup' ? '+' : '-'}
          {formatCurrency(transaction.amount)}
        </Text>
        <Text style={styles.transactionDescription}>{transaction.description}</Text>
        <View style={[styles.statusBadge, { backgroundColor: getTransactionColor(transaction.type) + '20' }]}>
          <Text style={[styles.statusText, { color: getTransactionColor(transaction.type) }]}>
            {transaction.status.charAt(0).toUpperCase() + transaction.status.slice(1)}
          </Text>
        </View>
      </View>

      {/* Transaction Details */}
      <View style={styles.detailsSection}>
        <Text style={styles.sectionTitle}>Transaction Details</Text>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Transaction ID</Text>
          <Text style={styles.detailValue}>{transaction.id}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Date & Time</Text>
          <Text style={styles.detailValue}>{formatDateTime(transaction.timestamp)}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Type</Text>
          <Text style={styles.detailValue}>
            {transaction.type.charAt(0).toUpperCase() + transaction.type.slice(1)}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Category</Text>
          <Text style={styles.detailValue}>
            {transaction.category.charAt(0).toUpperCase() + transaction.category.slice(1)}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Payment Method</Text>
          <Text style={styles.detailValue}>
            {transaction.paymentMethod.charAt(0).toUpperCase() + transaction.paymentMethod.slice(1)}
          </Text>
        </View>

        {transaction.recipient && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>
              {transaction.type === 'send' ? 'Recipient' : 'Sender'}
            </Text>
            <Text style={styles.detailValue}>{transaction.recipient}</Text>
          </View>
        )}
      </View>

      {/* Receipt Section */}
      <View style={styles.receiptSection}>
        <TouchableOpacity style={styles.receiptButton} onPress={handleViewReceipt}>
          <Ionicons name="document-text" size={24} color={COLORS.primary} />
          <View style={styles.receiptInfo}>
            <Text style={styles.receiptTitle}>View Receipt</Text>
            <Text style={styles.receiptSubtitle}>Download or share transaction receipt</Text>
          </View>
          <Ionicons name="chevron-forward" size={24} color={COLORS.gray400} />
        </TouchableOpacity>
      </View>

      {/* Actions */}
      <View style={styles.actionsSection}>
        <TouchableOpacity style={styles.actionButton} onPress={handleRepeatTransaction}>
          <Ionicons name="repeat" size={20} color={COLORS.primary} />
          <Text style={styles.actionButtonText}>Repeat Transaction</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton} onPress={handleReportIssue}>
          <Ionicons name="flag" size={20} color={COLORS.error} />
          <Text style={[styles.actionButtonText, { color: COLORS.error }]}>Report Issue</Text>
        </TouchableOpacity>
      </View>

      {/* Security Note */}
      <View style={styles.securityNote}>
        <Ionicons name="shield-checkmark" size={16} color={COLORS.success} />
        <Text style={styles.securityText}>
          This transaction is secured and verified on the blockchain
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background},
  header: {
    alignItems: 'center',
    padding: SPACING.xl,
    backgroundColor: COLORS.white,
    ...SHADOWS.sm},
  transactionIcon: {
    width: 80,
    height: 80,
    borderRadius: BORDER_RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md},
  transactionAmount: {
    fontSize: FONT_SIZES.xxxl,
    fontWeight: 'bold',
    color: COLORS.gray900,
    marginBottom: SPACING.sm},
  transactionDescription: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.gray600,
    textAlign: 'center',
    marginBottom: SPACING.md},
  statusBadge: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full},
  statusText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '500'},
  detailsSection: {
    backgroundColor: COLORS.white,
    margin: SPACING.lg,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm},
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.gray900,
    marginBottom: SPACING.lg},
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray100},
  detailLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray600,
    flex: 1},
  detailValue: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray900,
    fontWeight: '500',
    flex: 1,
    textAlign: 'right'},
  receiptSection: {
    backgroundColor: COLORS.white,
    marginHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm},
  receiptButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.lg},
  receiptInfo: {
    flex: 1,
    marginLeft: SPACING.md},
  receiptTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
    color: COLORS.gray900,
    marginBottom: SPACING.xs},
  receiptSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600},
  actionsSection: {
    margin: SPACING.lg},
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.sm,
    ...SHADOWS.sm},
  actionButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.primary,
    marginLeft: SPACING.md,
    fontWeight: '500'},
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl},
  securityText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600,
    marginLeft: SPACING.sm,
    textAlign: 'center'}});


