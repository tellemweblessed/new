import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';
import { TopupGateway } from '../types';
import { formatCurrency } from '../utils';
import { config } from '../config';

type TabName = 'zimbabwe' | 'international' | 'global';

const GatewayButton = ({
  gateway,
  onPress,
  selected
}: {
  gateway: TopupGateway;
  onPress: () => void;
  selected: boolean;
}) => {
  const getGatewayIcon = (type: string) => {
    switch (type) {
      case 'ecocash':
        return 'phone-portrait-outline';
      case 'zipit':
        return 'send-outline';
      case 'zimswitch':
        return 'swap-horizontal-outline';
      case 'innbucks':
        return 'wallet-outline';
      case 'paynow':
        return 'flash-outline';
      case 'worldremit':
        return 'earth-outline';
      case 'mukuru':
        return 'send-outline';
      case 'western_union':
        return 'globe-outline';
      case 'moneygram':
        return 'cash-outline';
      case 'wise':
        return 'swap-horizontal-outline';
      case 'remitly':
        return 'airplane-outline';
      case 'stripe':
        return 'card-outline';
      case 'paypal':
        return 'logo-paypal';
      case 'bank_transfer':
        return 'business-outline';
      case 'mpesa':
        return 'phone-portrait-outline';
      case 'agent':
        return 'location-outline';
      default:
        return 'cash-outline';
    }
  };

  const getGatewayColor = (type: string) => {
    switch (type) {
      case 'ecocash':
        return '#10b981';
      case 'zipit':
        return '#f59e0b';
      case 'zimswitch':
        return '#0ea5e9';
      case 'innbucks':
        return '#8b5cf6';
      case 'paynow':
        return '#f59e0b';
      case 'worldremit':
        return '#2563eb';
      case 'mukuru':
        return '#dc2626';
      case 'western_union':
        return '#7c3aed';
      case 'moneygram':
        return '#059669';
      case 'wise':
        return '#0ea5e9';
      case 'remitly':
        return '#1f2937';
      case 'stripe':
        return '#635bff';
      case 'paypal':
        return '#003087';
      case 'bank_transfer':
        return '#1e40af';
      case 'mpesa':
        return '#00a85c';
      case 'agent':
        return '#ff6b35';
      default:
        return COLORS.primary;
    }
  };

  const getGatewayDescription = (type: string) => {
    switch (type) {
      case 'ecocash':
        return 'Mobile money via EcoCash';
      case 'zipit':
        return 'Quick money transfer';
      case 'zimswitch':
        return 'Local bank payments';
      case 'innbucks':
        return 'Digital wallet';
      case 'paynow':
        return 'Online banking';
      case 'worldremit':
        return 'International remittance';
      case 'mukuru':
        return 'Money transfer service';
      case 'western_union':
        return 'Worldwide money transfer';
      case 'moneygram':
        return 'Money transfer service';
      case 'wise':
        return 'Low-cost international transfers';
      case 'remitly':
        return 'Send money abroad';
      case 'stripe':
        return 'Credit/Debit Card';
      case 'paypal':
        return 'PayPal account';
      case 'bank_transfer':
        return 'Direct bank transfer';
      case 'mpesa':
        return 'M-Pesa mobile money';
      case 'agent':
        return 'Pay cash at agent locations';
      default:
        return '';
    }
  };

  return (
    <TouchableOpacity
      style={[styles.gatewayButton, selected && styles.gatewayButtonSelected]}
      onPress={onPress}
    >
      <View style={[styles.gatewayIcon, { backgroundColor: getGatewayColor(gateway.type) + '20' }]}>
        <Ionicons
          name={getGatewayIcon(gateway.type) as any}
          size={24}
          color={getGatewayColor(gateway.type)}
        />
      </View>
      <View style={styles.gatewayInfo}>
        <Text style={styles.gatewayName}>{gateway.name}</Text>
        <Text style={styles.gatewayDescription}>{getGatewayDescription(gateway.type)}</Text>
        <Text style={styles.gatewayFee}>
          Fee: {gateway.fee === 0 ? 'Free' : `$${gateway.fee.toFixed(2)}`}
        </Text>
      </View>
      <View style={styles.gatewayLimits}>
        <Text style={styles.gatewayLimit}>
          ${gateway.minAmount} - ${gateway.maxAmount}
        </Text>
      </View>
      {selected && (
        <View style={styles.checkmark}>
          <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />
        </View>
      )}
    </TouchableOpacity>
  );
};

export default function TopupScreen() {
  const [amount, setAmount] = useState('');
  const [selectedGateway, setSelectedGateway] = useState<TopupGateway & {
    requiresPhone?: boolean;
    requiresCard?: boolean;
    requiresBank?: boolean;
    requiresEmail?: boolean;
    requiresLocation?: boolean;
  } | null>(null);
  const [activeTab, setActiveTab] = useState<TabName>('zimbabwe');
  const [isLoading, setIsLoading] = useState(false);
  // Add state for all possible requirements
  const [phone, setPhone] = useState('');
  const [card, setCard] = useState('');
  const [bank, setBank] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('');

  const zimbabweGateways: TopupGateway[] = [
    {
      id: 'ecocash',
      name: 'EcoCash',
      type: 'ecocash',
      category: 'zimbabwe',
      fee: 1.0,
      minAmount: 2,
      maxAmount: 1000,
      isActive: true},
    {
      id: 'zipit',
      name: 'ZIPIT',
      type: 'zipit',
      category: 'zimbabwe',
      fee: 0.8,
      minAmount: 1,
      maxAmount: 1500,
      isActive: true},
    {
      id: 'zimswitch',
      name: 'ZimSwitch',
      type: 'zimswitch',
      category: 'zimbabwe',
      fee: 0,
      minAmount: 5,
      maxAmount: 5000,
      isActive: true},
    {
      id: 'innbucks',
      name: 'InnBucks',
      type: 'innbucks',
      category: 'zimbabwe',
      fee: 1.2,
      minAmount: 1,
      maxAmount: 800,
      isActive: true},
    {
      id: 'paynow',
      name: 'PayNow',
      type: 'paynow',
      category: 'zimbabwe',
      fee: 0.5,
      minAmount: 1,
      maxAmount: 2000,
      isActive: true},
  ];

  const internationalGateways: TopupGateway[] = [
    {
      id: 'worldremit',
      name: 'WorldRemit',
      type: 'worldremit',
      category: 'international',
      fee: 3.99,
      minAmount: 10,
      maxAmount: 2000,
      isActive: true},
    {
      id: 'mukuru',
      name: 'Mukuru',
      type: 'mukuru',
      category: 'international',
      fee: 2.5,
      minAmount: 5,
      maxAmount: 1500,
      isActive: true},
    {
      id: 'western_union',
      name: 'Western Union',
      type: 'western_union',
      category: 'international',
      fee: 4.99,
      minAmount: 10,
      maxAmount: 5000,
      isActive: true},
    {
      id: 'moneygram',
      name: 'MoneyGram',
      type: 'moneygram',
      category: 'international',
      fee: 4.5,
      minAmount: 10,
      maxAmount: 3000,
      isActive: true},
    {
      id: 'wise',
      name: 'Wise (TransferWise)',
      type: 'wise',
      category: 'international',
      fee: 2.0,
      minAmount: 1,
      maxAmount: 10000,
      isActive: true},
    {
      id: 'remitly',
      name: 'Remitly',
      type: 'remitly',
      category: 'international',
      fee: 3.5,
      minAmount: 10,
      maxAmount: 2500,
      isActive: true},
  ];

  const globalGateways: TopupGateway[] = [
    {
      id: 'stripe',
      name: 'Credit/Debit Card',
      type: 'stripe',
      category: 'global',
      fee: 0,
      minAmount: 10,
      maxAmount: 1000,
      isActive: true},
    {
      id: 'paypal',
      name: 'PayPal',
      type: 'paypal',
      category: 'global',
      fee: 2.99,
      minAmount: 5,
      maxAmount: 500,
      isActive: true},
    {
      id: 'bank_transfer',
      name: 'Bank Transfer',
      type: 'bank_transfer',
      category: 'global',
      fee: 0,
      minAmount: 50,
      maxAmount: 10000,
      isActive: true},
    {
      id: 'mpesa',
      name: 'M-Pesa',
      type: 'mpesa',
      category: 'global',
      fee: 1.5,
      minAmount: 1,
      maxAmount: 150,
      isActive: true},
    {
      id: 'agent',
      name: 'Cash at Agent',
      type: 'agent',
      category: 'global',
      fee: 0,
      minAmount: 10,
      maxAmount: 1000,
      isActive: true},
  ];

  const quickAmounts = [25, 50, 100, 200, 500];

  const validateAmount = (amt: number): boolean => {
    if (!selectedGateway) return false;
    return amt >= selectedGateway.minAmount && amt <= selectedGateway.maxAmount;
  };

  const handleTopup = async () => {
    // Check if user is verified before allowing transactions
    const verificationPending = await AsyncStorage.getItem('verificationPending');
    if (verificationPending === 'true') {
      Alert.alert(
        'Verification Pending',
        'Your KYC verification is pending. You will be able to top up your wallet once your account is verified. This usually takes 1-3 business days.',
        [{ text: 'OK' }]
      );
      return;
    }

    const numAmount = parseFloat(amount);

    if (!selectedGateway) {
      Alert.alert('Error', 'Please select a payment method');
      return;
    }

    if (!numAmount || !validateAmount(numAmount)) {
      Alert.alert(
        'Invalid Amount',
        `Amount must be between ${formatCurrency(selectedGateway.minAmount)} and ${formatCurrency(selectedGateway.maxAmount)}`
      );
      return;
    }

    // Build requirements object based on gateway
    const requirements = {};
    if (selectedGateway.requiresPhone) {
      if (!phone) {
        Alert.alert('Phone Required', 'Please enter your phone number for this payment method.');
        return;
      }
      requirements.phone = phone;
    }
    if (selectedGateway.requiresCard) {
      if (!card) {
        Alert.alert('Card Required', 'Please enter your card details for this payment method.');
        return;
      }
      requirements.card = card;
    }
    if (selectedGateway.requiresBank) {
      if (!bank) {
        Alert.alert('Bank Details Required', 'Please enter your bank details for this payment method.');
        return;
      }
      requirements.bank = bank;
    }
    if (selectedGateway.requiresEmail) {
      if (!email) {
        Alert.alert('Email Required', 'Please enter your email for this payment method.');
        return;
      }
      requirements.email = email;
    }
    if (selectedGateway.requiresLocation) {
      if (!location) {
        Alert.alert('Location Required', 'Please enter your location for this payment method.');
        return;
      }
      requirements.location = location;
    }

    if (selectedGateway.type === 'agent') {
      Alert.alert(
        'Agent Top-up',
        `Your wallet ID is: WAL123456789\n\nTake this ID to any authorized agent and pay ${formatCurrency(numAmount)} in cash. The amount will be credited to your wallet instantly.`,
        [
          { text: 'Copy ID', onPress: () => Alert.alert('Copied!', 'Wallet ID copied to clipboard') },
          { text: 'Find Agent', onPress: () => {/* Navigate to agent locator */} },
        ]
      );
      return;
    }

    // Get wallet ID and token from storage
    const walletId = await AsyncStorage.getItem('walletId');
    const token = await AsyncStorage.getItem('authToken');

    if (!walletId || !token) {
      Alert.alert('Error', 'Wallet ID or token not found. Please log in again.');
      return;
    }

    try {
      setIsLoading(true);

      // Call backend API to initiate topup
      const response = await fetch(`${config.API_BASE_URL}/wallets/topup/initiate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`},
        body: JSON.stringify({
          walletId,
          gateway: selectedGateway.type,
          amount: numAmount,
          currencyFrom: 'USD',
          currencyTo: 'USD',
          metadata: {
            requirements}})});

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Topup failed');
      }

      // Success!
      Alert.alert(
        'Success!',
        `Top-up of ${formatCurrency(numAmount)} via ${selectedGateway.name} completed!\n\nTransaction ID: ${data.data.transaction.id}`,
        [{ text: 'OK', onPress: () => {
          setAmount('');
          setSelectedGateway(null);
          setPhone('');
          setCard('');
          setBank('');
          setEmail('');
          setLocation('');
        }}]
      );
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to complete topup');
      console.error('Topup error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getTabData = () => {
    switch (activeTab) {
      case 'zimbabwe':
        return zimbabweGateways;
      case 'international':
        return internationalGateways;
      case 'global':
        return globalGateways;
    }
  };

  const tabs: { name: TabName; label: string; icon: string }[] = [
    { name: 'zimbabwe', label: 'Zimbabwe', icon: 'flag' },
    { name: 'international', label: 'International', icon: 'earth' },
    { name: 'global', label: 'Global', icon: 'globe' },
  ];

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Top Up Wallet</Text>
        <Text style={styles.subtitle}>Add money to your wallet instantly</Text>
      </View>

      {/* Current Balance */}
      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Current Balance</Text>
        <Text style={styles.balanceAmount}>$2,450.75</Text>
      </View>

      {/* Amount Input */}
      <View style={styles.amountSection}>
        <Text style={styles.sectionLabel}>Top-up Amount</Text>
        <View style={styles.amountInputContainer}>
          <Text style={styles.currencySymbol}>$</Text>
          <TextInput
            style={styles.amountInput}
            value={amount}
            onChangeText={setAmount}
            placeholder="Enter amount"
            keyboardType="decimal-pad"
            maxLength={7}
          />
        </View>

        {/* Quick Amounts */}
        <View style={styles.quickAmounts}>
          {quickAmounts.map((quickAmount) => (
            <TouchableOpacity
              key={quickAmount}
              style={styles.quickAmountButton}
              onPress={() => setAmount(quickAmount.toString())}
            >
              <Text style={styles.quickAmountText}>${quickAmount}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabsContainer}>
        {tabs.map((tab) => (
          <TouchableOpacity
            key={tab.name}
            style={[styles.tab, activeTab === tab.name && styles.tabActive]}
            onPress={() => setActiveTab(tab.name)}
          >
            <Ionicons
              name={tab.icon as any}
              size={20}
              color={activeTab === tab.name ? COLORS.primary : COLORS.gray500}
              style={styles.tabIcon}
            />
            <Text
              style={[
                styles.tabLabel,
                activeTab === tab.name && styles.tabLabelActive
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Payment Methods */}
      <View style={styles.methodsSection}>
        <Text style={styles.sectionLabel}>Choose Payment Method</Text>
        {getTabData().map((gateway) => (
          <GatewayButton
            key={gateway.id}
            gateway={gateway}
            onPress={() => setSelectedGateway({
              ...gateway,
              requiresPhone: gateway.type === 'ecocash' || gateway.type === 'zipit' || gateway.type === 'innbucks' || gateway.type === 'worldremit' || gateway.type === 'mukuru' || gateway.type === 'western_union' || gateway.type === 'moneygram',
              requiresCard: gateway.type === 'zimswitch' || gateway.type === 'stripe',
              requiresBank: gateway.type === 'paynow' || gateway.type === 'wise' || gateway.type === 'bank_transfer',
              requiresEmail: gateway.type === 'paypal',
              requiresLocation: gateway.type === 'agent'})}
            selected={selectedGateway?.id === gateway.id}
          />
        ))}
      </View>

      {/* Dynamic Payment Details Inputs */}
      {selectedGateway && (
        <View style={styles.paymentDetailsSection}>
          <Text style={styles.sectionLabel}>Payment Details</Text>
          {selectedGateway.requiresPhone && (
            <View style={styles.inputWrapper}>
              <Text style={styles.inputLabel}>Phone Number</Text>
              <TextInput
                style={styles.detailsInput}
                value={phone}
                onChangeText={setPhone}
                placeholder="+263781234567"
                keyboardType="phone-pad"
                maxLength={20}
                autoCapitalize="none"
                placeholderTextColor={COLORS.gray400}
              />
            </View>
          )}
          {selectedGateway.requiresCard && (
            <View style={styles.inputWrapper}>
              <Text style={styles.inputLabel}>Card Number</Text>
              <TextInput
                style={styles.detailsInput}
                value={card}
                onChangeText={setCard}
                placeholder="4242 4242 4242 4242"
                keyboardType="number-pad"
                maxLength={19}
                autoCapitalize="none"
                placeholderTextColor={COLORS.gray400}
              />
              <View style={styles.cardDetailsRow}>
                <View style={styles.cardDetailField}>
                  <Text style={styles.inputLabel}>Expiry (MM/YY)</Text>
                  <TextInput
                    style={styles.detailsInput}
                    placeholder="12/25"
                    keyboardType="number-pad"
                    maxLength={5}
                    placeholderTextColor={COLORS.gray400}
                  />
                </View>
                <View style={styles.cardDetailField}>
                  <Text style={styles.inputLabel}>CVV</Text>
                  <TextInput
                    style={styles.detailsInput}
                    placeholder="123"
                    keyboardType="number-pad"
                    maxLength={4}
                    secureTextEntry
                    placeholderTextColor={COLORS.gray400}
                  />
                </View>
              </View>
              <View>
                <Text style={styles.inputLabel}>Cardholder Name</Text>
                <TextInput
                  style={styles.detailsInput}
                  placeholder="John Doe"
                  keyboardType="default"
                  maxLength={64}
                  placeholderTextColor={COLORS.gray400}
                />
              </View>
            </View>
          )}
          {selectedGateway.requiresBank && (
            <View style={styles.inputWrapper}>
              <Text style={styles.inputLabel}>Bank Account</Text>
              <TextInput
                style={styles.detailsInput}
                value={bank}
                onChangeText={setBank}
                placeholder="Bank account details"
                keyboardType="default"
                maxLength={64}
                autoCapitalize="none"
                placeholderTextColor={COLORS.gray400}
              />
            </View>
          )}
          {selectedGateway.requiresEmail && (
            <View style={styles.inputWrapper}>
              <Text style={styles.inputLabel}>Email Address</Text>
              <TextInput
                style={styles.detailsInput}
                value={email}
                onChangeText={setEmail}
                placeholder="user@example.com"
                keyboardType="email-address"
                maxLength={64}
                autoCapitalize="none"
                placeholderTextColor={COLORS.gray400}
              />
            </View>
          )}
          {selectedGateway.requiresLocation && (
            <View style={styles.inputWrapper}>
              <Text style={styles.inputLabel}>Agent Location</Text>
              <TextInput
                style={styles.detailsInput}
                value={location}
                onChangeText={setLocation}
                placeholder="City or agent location"
                keyboardType="default"
                maxLength={128}
                autoCapitalize="words"
                placeholderTextColor={COLORS.gray400}
              />
            </View>
          )}
        </View>
      )}

      {/* Top-up Button */}
      <TouchableOpacity
        style={[styles.topupButton, (!selectedGateway || isLoading) && styles.topupButtonDisabled]}
        onPress={handleTopup}
        disabled={!selectedGateway || isLoading}
      >
        <LinearGradient
          colors={selectedGateway ? [COLORS.primary, COLORS.gradientEnd] : [COLORS.gray300, COLORS.gray400]}
          style={styles.topupButtonGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color={COLORS.white} />
          ) : (
            <>
              <Ionicons name="add-circle" size={24} color={COLORS.white} />
              <Text style={styles.topupButtonText}>Top Up Now</Text>
            </>
          )}
        </LinearGradient>
      </TouchableOpacity>

      {/* Footer Info */}
      <View style={styles.footerInfo}>
        <Ionicons name="information-circle-outline" size={20} color={COLORS.primary} />
        <Text style={styles.footerText}>
          Funds are usually added within minutes. Some methods may take longer depending on processing times.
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
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.md},
  title: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.gray900,
    marginBottom: SPACING.xs},
  subtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray500},
  balanceCard: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm},
  balanceLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600,
    marginBottom: SPACING.xs},
  balanceAmount: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.primary},
  amountSection: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg},
  sectionLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.gray900,
    marginBottom: SPACING.md},
  amountInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
    paddingHorizontal: SPACING.md,
    ...SHADOWS.sm},
  currencySymbol: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginRight: SPACING.sm},
  amountInput: {
    flex: 1,
    paddingVertical: SPACING.md,
    fontSize: FONT_SIZES.lg,
    color: COLORS.gray900},
  quickAmounts: {
    flexDirection: 'row',
    justifyContent: 'space-between'},
  quickAmountButton: {
    flex: 1,
    marginHorizontal: SPACING.xs,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
    ...SHADOWS.sm},
  quickAmountText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.primary},
  tabsContainer: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.sm,
    ...SHADOWS.sm},
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md},
  tabActive: {
    backgroundColor: COLORS.primary + '15'},
  tabIcon: {
    marginRight: SPACING.xs},
  tabLabel: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
    color: COLORS.gray600},
  tabLabelActive: {
    color: COLORS.primary},
  methodsSection: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg},
  paymentDetailsSection: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.sm},
  inputWrapper: {
    marginBottom: SPACING.md},
  inputLabel: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.gray900,
    marginBottom: SPACING.xs},
  detailsInput: {
    borderWidth: 1,
    borderColor: COLORS.gray300,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    color: COLORS.gray900,
    backgroundColor: COLORS.white},
  cardDetailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.md},
  cardDetailField: {
    flex: 1,
    marginHorizontal: SPACING.xs},
  gatewayButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
    borderWidth: 2,
    borderColor: 'transparent'},
  gatewayButtonSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + '05'},
  gatewayIcon: {
    width: 48,
    height: 48,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md},
  gatewayInfo: {
    flex: 1},
  gatewayName: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.gray900,
    marginBottom: SPACING.xs},
  gatewayDescription: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.gray600,
    marginBottom: SPACING.xs},
  gatewayFee: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '500',
    color: COLORS.gray500},
  gatewayLimits: {
    marginRight: SPACING.md},
  gatewayLimit: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
    color: COLORS.gray700},
  checkmark: {
    marginLeft: SPACING.sm},
  topupButton: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
    ...SHADOWS.md},
  topupButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md},
  topupButtonDisabled: {
    opacity: 0.6},
  topupButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.white,
    marginLeft: SPACING.sm},
  footerInfo: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.xl,
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.primary + '10',
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg},
  footerText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.gray700,
    marginLeft: SPACING.md,
    flex: 1,
    lineHeight: 18}});


