import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Alert} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useTranslation } from 'react-i18next';

import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';
import { Transaction } from '../types';
import { formatCurrency, formatRelativeTime, generateMockTransaction } from '../utils';
import { useData, useMerchant } from '../contexts';
import { useTheme } from '../contexts/ThemeContext';

type HomeScreenNavigationProp = StackNavigationProp<any>;

const QuickActionButton = ({
  icon,
  label,
  onPress,
  color = COLORS.primary
}: {
  icon: any;
  label: string;
  onPress: () => void;
  color?: string;
}) => (
  <TouchableOpacity style={styles.quickActionButton} onPress={onPress}>
    <View style={[styles.quickActionIcon, { backgroundColor: color + '20' }]}>
      <Ionicons name={icon} size={24} color={color} />
    </View>
    <Text style={styles.quickActionLabel}>{label}</Text>
  </TouchableOpacity>
);

const TransactionItem = ({ transaction }: { transaction: Transaction }) => {
  const navigation = useNavigation<HomeScreenNavigationProp>();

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
          case 'fees':
            return 'school';
          case 'uniform':
            return 'shirt';
          case 'transport':
            return 'bus';
          case 'lunch':
            return 'restaurant';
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

  return (
    <TouchableOpacity
      style={styles.transactionItem}
      onPress={() => navigation.navigate('TransactionDetail', { transaction })}
    >
      <View style={[styles.transactionIcon, { backgroundColor: getTransactionColor(transaction.type) + '20' }]}>
        <Ionicons
          name={getTransactionIcon(transaction.type, transaction.category) as any}
          size={20}
          color={getTransactionColor(transaction.type)}
        />
      </View>
      <View style={styles.transactionDetails}>
        <Text style={styles.transactionDescription}>{transaction.description}</Text>
        <Text style={styles.transactionTime}>{formatRelativeTime(transaction.timestamp)}</Text>
      </View>
      <Text style={[
        styles.transactionAmount,
        { color: getTransactionColor(transaction.type) }
      ]}>
        {transaction.type === 'receive' || transaction.type === 'topup' ? '+' : '-'}
        {formatCurrency(transaction.amount)}
      </Text>
    </TouchableOpacity>
  );
};

export default function SchoolHomeScreen() {
  const navigation = useNavigation<HomeScreenNavigationProp>();
  const { balance, transactions, isLoadingTransactions } = useData();
  const { hasFeature, getLimit } = useMerchant();

  const handleQuickAction = (action: string) => {
    switch (action) {
      case 'fees':
        Alert.alert('School Fees', 'Select fee type', [
          { text: 'Tuition', onPress: () => navigation.navigate('Send') },
          { text: 'Registration', onPress: () => navigation.navigate('Send') },
          { text: 'Exam Fees', onPress: () => navigation.navigate('Send') },
          { text: 'Cancel', style: 'cancel' }
        ]);
        break;
      case 'uniform':
        Alert.alert('Uniform Purchase', 'School uniform and supplies');
        break;
      case 'transport':
        Alert.alert('Transport Fees', 'School bus and transport payments');
        break;
      case 'lunch':
        Alert.alert('Lunch Program', 'School meal payments');
        break;
    }
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* School Header */}
      <LinearGradient
        colors={[COLORS.success, COLORS.primary]}
        style={styles.schoolHeader}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.schoolIcon}>
          <Ionicons name="school" size={40} color={COLORS.white} />
        </View>
        <Text style={styles.schoolTitle}>School Wallet</Text>
        <Text style={styles.schoolSubtitle}>Education made simple</Text>
      </LinearGradient>

      {/* Balance Card */}
      <LinearGradient
        colors={[COLORS.white, COLORS.gray50]}
        style={styles.balanceCard}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.balanceHeader}>
          <Text style={styles.balanceLabel}>Account Balance</Text>
          <TouchableOpacity>
            <Ionicons name="eye-outline" size={24} color={COLORS.gray600} />
          </TouchableOpacity>
        </View>
        <Text style={styles.balanceAmount}>{formatCurrency(balance)}</Text>
        <View style={styles.balanceActions}>
          <TouchableOpacity
            style={styles.balanceAction}
            onPress={() => Alert.alert('Receive', 'Generate QR for payments')}
          >
            <Ionicons name="qr-code" size={20} color={COLORS.primary} />
            <Text style={styles.balanceActionText}>Receive</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.balanceAction}
            onPress={() => handleQuickAction('fees')}
          >
            <Ionicons name="card" size={20} color={COLORS.success} />
            <Text style={styles.balanceActionText}>Pay Fees</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* School Quick Actions */}
      <View style={styles.quickActionsSection}>
        <Text style={styles.sectionTitle}>School Services</Text>
        <View style={styles.quickActionsGrid}>
          <QuickActionButton
            icon="school"
            label="School Fees"
            onPress={() => handleQuickAction('fees')}
            color={COLORS.primary}
          />
          <QuickActionButton
            icon="shirt"
            label="Uniform"
            onPress={() => handleQuickAction('uniform')}
            color={COLORS.secondary}
          />
          <QuickActionButton
            icon="bus"
            label="Transport"
            onPress={() => handleQuickAction('transport')}
            color={COLORS.success}
          />
          <QuickActionButton
            icon="restaurant"
            label="Lunch"
            onPress={() => handleQuickAction('lunch')}
            color={COLORS.warning}
          />
          <QuickActionButton
            icon="receipt"
            label="Invoices"
            onPress={() => navigation.navigate('InvoiceList')}
            color={COLORS.info}
          />
        </View>
      </View>

      {/* Recent Payments */}
      <View style={styles.transactionsSection}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Payments</Text>
          <TouchableOpacity>
            <Text style={styles.viewAllText}>View All</Text>
          </TouchableOpacity>
        </View>
        {transactions.length > 0 ? (
          <FlatList
            data={transactions.slice(0, 5)}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <TransactionItem transaction={item} />}
            showsVerticalScrollIndicator={false}
            scrollEnabled={false}
          />
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="school-outline" size={48} color={COLORS.gray400} />
            <Text style={styles.emptyStateText}>No payments yet</Text>
            <Text style={styles.emptyStateSubtext}>School fees and purchases will appear here</Text>
          </View>
        )}
      </View>

      {/* Educational Quote */}
      <View style={styles.quoteCard}>
        <Ionicons name="book" size={24} color={COLORS.primary} />
        <Text style={styles.quoteText}>
          "Education is the most powerful weapon which you can use to change the world."
        </Text>
        <Text style={styles.quoteAuthor}>- Nelson Mandela</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background},
  schoolHeader: {
    padding: SPACING.xl,
    alignItems: 'center',
    borderBottomLeftRadius: BORDER_RADIUS.xl,
    borderBottomRightRadius: BORDER_RADIUS.xl,
    marginBottom: SPACING.lg,
    ...SHADOWS.lg},
  schoolIcon: {
    marginBottom: SPACING.sm},
  schoolTitle: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.white,
    marginBottom: SPACING.xs},
  schoolSubtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.white,
    opacity: 0.9},
  balanceCard: {
    margin: SPACING.lg,
    padding: SPACING.xl,
    borderRadius: BORDER_RADIUS.xl,
    ...SHADOWS.md},
  balanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm},
  balanceLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray600},
  balanceAmount: {
    fontSize: FONT_SIZES.xxxl,
    fontWeight: 'bold',
    color: COLORS.gray900,
    marginBottom: SPACING.xl},
  balanceActions: {
    flexDirection: 'row',
    justifyContent: 'space-around'},
  balanceAction: {
    alignItems: 'center'},
  balanceActionText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    marginTop: SPACING.xs},
  quickActionsSection: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.xl},
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.gray900,
    marginBottom: SPACING.lg},
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between'},
  quickActionButton: {
    width: '48%',
    alignItems: 'center',
    marginBottom: SPACING.md},
  quickActionIcon: {
    width: 60,
    height: 60,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm},
  quickActionLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray700,
    textAlign: 'center'},
  transactionsSection: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.xl},
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.lg},
  viewAllText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.primary,
    fontWeight: '500'},
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.sm,
    ...SHADOWS.sm},
  transactionIcon: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md},
  transactionDetails: {
    flex: 1},
  transactionDescription: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
    color: COLORS.gray900,
    marginBottom: SPACING.xs},
  transactionTime: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray500},
  transactionAmount: {
    fontSize: FONT_SIZES.md,
    fontWeight: 'bold'},
  emptyState: {
    alignItems: 'center',
    padding: SPACING.xl},
  emptyStateText: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.gray600,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs},
  emptyStateSubtext: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray500,
    textAlign: 'center'},
  quoteCard: {
    backgroundColor: COLORS.white,
    margin: SPACING.lg,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    ...SHADOWS.sm},
  quoteText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray700,
    textAlign: 'center',
    lineHeight: 22,
    marginTop: SPACING.sm,
    marginBottom: SPACING.sm,
    fontStyle: 'italic'},
  quoteAuthor: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    fontWeight: '500'}});


