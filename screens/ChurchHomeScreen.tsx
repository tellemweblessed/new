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
          case 'donation':
            return 'heart';
          case 'tithe':
            return 'gift';
          case 'offering':
            return 'hand-left';
          case 'event':
            return 'calendar';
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

export default function ChurchHomeScreen() {
  const navigation = useNavigation<HomeScreenNavigationProp>();
  const { balance, transactions, isLoadingTransactions } = useData();
  const { hasFeature, getLimit } = useMerchant();

  const handleQuickAction = (action: string) => {
    switch (action) {
      case 'donate':
        Alert.alert('Give', 'Select donation type', [
          { text: 'Tithe', onPress: () => navigation.navigate('Send') },
          { text: 'Offering', onPress: () => navigation.navigate('Send') },
          { text: 'Special Gift', onPress: () => navigation.navigate('Send') },
          { text: 'Cancel', style: 'cancel' }
        ]);
        break;
      case 'receive':
        Alert.alert('Receive Donations', 'Generate QR code for donations');
        break;
      case 'events':
        Alert.alert('Church Events', 'View upcoming events and registrations');
        break;
      case 'reports':
        Alert.alert('Donor Reports', 'View giving history and tax receipts');
        break;
    }
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Church Header */}
      <LinearGradient
        colors={[COLORS.primary, COLORS.secondary]}
        style={styles.churchHeader}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.churchIcon}>
          <Ionicons name="home" size={40} color={COLORS.white} />
        </View>
        <Text style={styles.churchTitle}>Welcome to Church</Text>
        <Text style={styles.churchSubtitle}>Blessed and highly favored</Text>
      </LinearGradient>

      {/* Balance Card */}
      <LinearGradient
        colors={[COLORS.white, COLORS.gray50]}
        style={styles.balanceCard}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.balanceHeader}>
          <Text style={styles.balanceLabel}>Church Funds</Text>
          <TouchableOpacity>
            <Ionicons name="eye-outline" size={24} color={COLORS.gray600} />
          </TouchableOpacity>
        </View>
        <Text style={styles.balanceAmount}>{formatCurrency(balance)}</Text>
        <View style={styles.balanceActions}>
          <TouchableOpacity
            style={styles.balanceAction}
            onPress={() => handleQuickAction('receive')}
          >
            <Ionicons name="qr-code" size={20} color={COLORS.primary} />
            <Text style={styles.balanceActionText}>Receive</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.balanceAction}
            onPress={() => handleQuickAction('donate')}
          >
            <Ionicons name="heart" size={20} color={COLORS.secondary} />
            <Text style={styles.balanceActionText}>Give</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Church Quick Actions */}
      <View style={styles.quickActionsSection}>
        <Text style={styles.sectionTitle}>Ministry Actions</Text>
        <View style={styles.quickActionsGrid}>
          <QuickActionButton
            icon="heart"
            label="Give Tithe"
            onPress={() => handleQuickAction('donate')}
            color={COLORS.secondary}
          />
          <QuickActionButton
            icon="qr-code"
            label="Receive Gifts"
            onPress={() => handleQuickAction('receive')}
          />
          <QuickActionButton
            icon="calendar"
            label="Events"
            onPress={() => handleQuickAction('events')}
            color={COLORS.success}
          />
          <QuickActionButton
            icon="document-text"
            label="Reports"
            onPress={() => handleQuickAction('reports')}
            color={COLORS.warning}
          />
          <QuickActionButton
            icon="receipt"
            label="Invoices"
            onPress={() => navigation.navigate('InvoiceList')}
            color={COLORS.primary}
          />
        </View>
      </View>

      {/* Recent Donations */}
      <View style={styles.transactionsSection}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Gifts</Text>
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
            <Ionicons name="heart-outline" size={48} color={COLORS.gray400} />
            <Text style={styles.emptyStateText}>No donations yet</Text>
            <Text style={styles.emptyStateSubtext}>Gifts and offerings will appear here</Text>
          </View>
        )}
      </View>

      {/* Church Verse */}
      <View style={styles.verseCard}>
        <Ionicons name="book" size={24} color={COLORS.primary} />
        <Text style={styles.verseText}>
          "Give, and it will be given to you. A good measure, pressed down, shaken together and running over, will be poured into your lap."
        </Text>
        <Text style={styles.verseReference}>- Luke 6:38</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background},
  churchHeader: {
    padding: SPACING.xl,
    alignItems: 'center',
    borderBottomLeftRadius: BORDER_RADIUS.xl,
    borderBottomRightRadius: BORDER_RADIUS.xl,
    marginBottom: SPACING.lg,
    ...SHADOWS.lg},
  churchIcon: {
    marginBottom: SPACING.sm},
  churchTitle: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.white,
    marginBottom: SPACING.xs},
  churchSubtitle: {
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
  verseCard: {
    backgroundColor: COLORS.white,
    margin: SPACING.lg,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    ...SHADOWS.sm},
  verseText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray700,
    textAlign: 'center',
    lineHeight: 22,
    marginTop: SPACING.sm,
    marginBottom: SPACING.sm,
    fontStyle: 'italic'},
  verseReference: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    fontWeight: '500'}});


