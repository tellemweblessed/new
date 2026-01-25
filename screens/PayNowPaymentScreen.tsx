import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
  ActivityIndicator,
  Linking} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { config } from '../config';
import { useTheme } from '../contexts/ThemeContext';
import { COLORS, TEXT_STYLES, SPACING, BORDER_RADIUS } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';
import { RootStackParamList } from '../types';

type PayNowPaymentScreenNavigationProp = StackNavigationProp<RootStackParamList, 'PayNowPayment'>;

const PayNowPaymentScreen: React.FC = () => {
  const navigation = useNavigation<PayNowPaymentScreenNavigationProp>();
  const { t } = useTranslation();
  const { user } = useAuth();
  const { colors, isDark } = useTheme();

  const [isLoading, setIsLoading] = useState(false);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [transaction, setTransaction] = useState<any>(null);

  const calculateFee = (amount: number) => {
    return Math.round((amount * 0.035) * 100) / 100; // 3.5% fee
  };

  const handlePayment = async () => {
    const paymentAmount = parseFloat(amount);
    if (!paymentAmount || paymentAmount <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    if (paymentAmount < 1000) {
      Alert.alert('Error', 'Minimum payment amount is $1,000');
      return;
    }

    if (paymentAmount > 5000000) {
      Alert.alert('Error', 'Maximum payment amount is $5,000,000');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`${config.API_BASE_URL}/paynow/payment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user?.token}`},
        body: JSON.stringify({
          amount: paymentAmount,
          description: description.trim() || undefined,
          invoice_number: invoiceNumber.trim() || undefined})});

      const data = await response.json();

      if (response.ok) {
        setTransaction(data.data.transaction);
        Alert.alert(
          'Payment Initiated',
          `Payment of $${paymentAmount.toLocaleString()} has been initiated. Complete the payment on PayNow.`,
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Complete Payment',
              onPress: () => {
                // In a real app, this would redirect to PayNow
                // For demo purposes, we'll simulate completion
                pollTransaction(data.data.transaction.id);
              }
            }
          ]
        );
      } else {
        Alert.alert('Error', data.error || 'Failed to initiate payment');
      }
    } catch (error) {
      console.error('Error initiating payment:', error);
      Alert.alert('Error', 'Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const pollTransaction = async (transactionId: number) => {
    try {
      const response = await fetch(`${config.API_BASE_URL}/paynow/transaction/${transactionId}/poll`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${user?.token}`}});

      const data = await response.json();

      if (response.ok) {
        if (data.data.transaction.status === 'completed') {
          Alert.alert('Success', 'Payment completed successfully!');
          navigation.goBack();
        } else {
          Alert.alert('Payment Status', `Payment status: ${data.data.transaction.status}`);
        }
      }
    } catch (error) {
      console.error('Error polling transaction:', error);
    }
  };

  const formatCurrency = (value: string) => {
    // Remove all non-numeric characters except decimal point
    const numericValue = value.replace(/[^0-9.]/g, '');

    // Ensure only one decimal point
    const parts = numericValue.split('.');
    if (parts.length > 2) {
      return parts[0] + '.' + parts.slice(1).join('');
    }

    return numericValue;
  };

  const fee = amount ? calculateFee(parseFloat(amount) || 0) : 0;
  const netAmount = amount ? (parseFloat(amount) || 0) - fee : 0;

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>PayNow Payment</Text>
      </View>

      <View style={[styles.formCard, { backgroundColor: colors.card }]}>
        <Text style={[styles.formTitle, { color: colors.text }]}>Initiate Payment</Text>
        <Text style={[styles.formSubtitle, { color: colors.textSecondary }]}>
          Create a new payment transaction with PayNow
        </Text>

        <View style={styles.inputContainer}>
          <Text style={[styles.inputLabel, { color: colors.text }]}>Amount (ZWL) *</Text>
          <TextInput
            style={[styles.amountInput, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
            value={amount}
            onChangeText={(text) => setAmount(formatCurrency(text))}
            placeholder="0.00"
            placeholderTextColor={colors.textSecondary}
            keyboardType="numeric"
          />
          {amount && (
            <View style={styles.feeBreakdown}>
              <View style={styles.feeRow}>
                <Text style={[styles.feeLabel, { color: colors.textSecondary }]}>Transaction Fee (3.5%):</Text>
                <Text style={[styles.feeValue, { color: COLORS.warning }]}>-${fee.toFixed(2)}</Text>
              </View>
              <View style={styles.feeRow}>
                <Text style={[styles.feeLabel, { color: colors.textSecondary }]}>You Receive:</Text>
                <Text style={[styles.feeValue, { color: COLORS.success }]}>${netAmount.toFixed(2)}</Text>
              </View>
            </View>
          )}
        </View>

        <View style={styles.inputContainer}>
          <Text style={[styles.inputLabel, { color: colors.text }]}>Description</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
            value={description}
            onChangeText={setDescription}
            placeholder="Payment description (optional)"
            placeholderTextColor={colors.textSecondary}
            multiline
            numberOfLines={3}
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={[styles.inputLabel, { color: colors.text }]}>Invoice Number</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
            value={invoiceNumber}
            onChangeText={setInvoiceNumber}
            placeholder="INV-001 (optional)"
            placeholderTextColor={colors.textSecondary}
          />
        </View>

        <TouchableOpacity
          style={[
            styles.payButton,
            { backgroundColor: COLORS.primary },
            (!amount || isLoading) && { opacity: 0.6 }
          ]}
          onPress={handlePayment}
          disabled={!amount || isLoading}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color={COLORS.white} />
          ) : (
            <>
              <Ionicons name="card" size={20} color={COLORS.white} />
              <Text style={styles.payButtonText}>Initiate Payment</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {transaction && (
        <View style={[styles.transactionCard, { backgroundColor: colors.card }]}>
          <View style={styles.transactionHeader}>
            <Ionicons name="receipt" size={24} color={COLORS.primary} />
            <Text style={[styles.transactionTitle, { color: colors.text }]}>Transaction Details</Text>
          </View>

          <View style={styles.transactionDetails}>
            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Transaction ID:</Text>
              <Text style={[styles.detailValue, { color: colors.text }]}>{transaction.request_id}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Amount:</Text>
              <Text style={[styles.detailValue, { color: colors.text }]}>${transaction.amount?.toLocaleString()}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Status:</Text>
              <Text style={[
                styles.detailValue,
                {
                  color: transaction.status === 'completed' ? COLORS.success :
                         transaction.status === 'pending' ? COLORS.warning :
                         transaction.status === 'failed' ? COLORS.error : colors.text
                }
              ]}>
                {transaction.status === 'pending' ? 'Awaiting Payment' :
                 transaction.status === 'awaiting_customer' ? 'Awaiting Customer' :
                 transaction.status === 'completed' ? 'Completed' :
                 transaction.status === 'failed' ? 'Failed' : transaction.status}
              </Text>
            </View>
          </View>

          {transaction.poll_url && (
            <TouchableOpacity
              style={[styles.pollButton, { backgroundColor: COLORS.secondary }]}
              onPress={() => pollTransaction(transaction.id)}
            >
              <Ionicons name="refresh" size={20} color={COLORS.white} />
              <Text style={styles.pollButtonText}>Check Status</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      <View style={[styles.infoCard, { backgroundColor: colors.card }]}>
        <Ionicons name="information-circle" size={24} color={COLORS.info} />
        <View style={styles.infoContent}>
          <Text style={[styles.infoTitle, { color: colors.text }]}>Payment Information</Text>
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            • Minimum payment: $1,000{'\n'}
            • Maximum payment: $5,000,000{'\n'}
            • Transaction fee: 3.5%{'\n'}
            • Payments are processed securely through PayNow
          </Text>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = {
  container: {
    flex: 1},
  header: {
    flexDirection: 'row' as const,
    alignItems: 'center',
    padding: SPACING.lg,
    paddingTop: SPACING.xl},
  backButton: {
    marginRight: SPACING.md},
  headerTitle: {
    ...TEXT_STYLES.h2},
  formCard: {
    margin: SPACING.lg,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3},
  formTitle: {
    ...TEXT_STYLES.h3,
    marginBottom: SPACING.xs},
  formSubtitle: {
    ...TEXT_STYLES.body2,
    marginBottom: SPACING.lg},
  inputContainer: {
    marginBottom: SPACING.lg},
  inputLabel: {
    ...TEXT_STYLES.body2,
    marginBottom: SPACING.xs,
    fontWeight: '500'},
  amountInput: {
    borderWidth: 1,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center' as const},
  input: {
    borderWidth: 1,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: 16,
    minHeight: 50},
  feeBreakdown: {
    marginTop: SPACING.sm,
    padding: SPACING.sm,
    backgroundColor: COLORS.gray50,
    borderRadius: BORDER_RADIUS.sm},
  feeRow: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: SPACING.xs / 2},
  feeLabel: {
    ...TEXT_STYLES.caption},
  feeValue: {
    ...TEXT_STYLES.body2,
    fontWeight: '600'},
  payButton: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.md,
    marginTop: SPACING.md},
  payButtonText: {
    ...TEXT_STYLES.button,
    color: COLORS.white,
    marginLeft: SPACING.sm},
  transactionCard: {
    margin: SPACING.lg,
    marginTop: 0,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3},
  transactionHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center',
    marginBottom: SPACING.lg},
  transactionTitle: {
    ...TEXT_STYLES.h4,
    marginLeft: SPACING.sm},
  transactionDetails: {
    marginBottom: SPACING.lg},
  detailRow: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.xs},
  detailLabel: {
    ...TEXT_STYLES.body2,
    color: COLORS.textSecondary},
  detailValue: {
    ...TEXT_STYLES.body2,
    fontWeight: '500'},
  pollButton: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md},
  pollButtonText: {
    ...TEXT_STYLES.button,
    color: COLORS.white,
    marginLeft: SPACING.sm},
  infoCard: {
    flexDirection: 'row' as const,
    margin: SPACING.lg,
    marginTop: 0,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'flex-start' as const},
  infoContent: {
    flex: 1,
    marginLeft: SPACING.md},
  infoTitle: {
    ...TEXT_STYLES.body2,
    fontWeight: '600',
    marginBottom: SPACING.xs},
  infoText: {
    ...TEXT_STYLES.caption,
    lineHeight: 18}};

export default PayNowPaymentScreen;


