import React, { useState, useEffect } from 'react';
import { TextInput, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import QRCode from 'react-native-qrcode-svg';

import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';

export default function OfflinePaymentScreen() {
  const { t } = useTranslation();
  const AMOUNT_STORAGE_KEY = 'offline_payment_amount';

  const [amount, setAmount] = useState('');
  const [generatedCode, setGeneratedCode] = useState<{ code: string } | null>(null);

  useEffect(() => {
    const loadPersistedAmount = async () => {
      try {
        const savedAmount = await AsyncStorage.getItem(AMOUNT_STORAGE_KEY);
        if (savedAmount) {
          setAmount(savedAmount);
        }
      } catch (error) {
        // Ignore storage errors
      }
    };

    loadPersistedAmount();
  }, []);

  useEffect(() => {
    const persistAmount = async () => {
      try {
        if (!amount) {
          await AsyncStorage.removeItem(AMOUNT_STORAGE_KEY);
          return;
        }
        await AsyncStorage.setItem(AMOUNT_STORAGE_KEY, amount);
      } catch (error) {
        // Ignore storage errors
      }
    };

    persistAmount();
  }, [amount]);

  const generateCode = async () => {
    // Check if user is verified before allowing transactions
    const verificationPending = await AsyncStorage.getItem('verificationPending');
    if (verificationPending === 'true') {
      Alert.alert(
        'Verification Pending',
        'Your KYC verification is pending. You will be able to generate offline payment codes once your account is verified. This usually takes 1-3 business days.',
        [{ text: 'OK' }]
      );
      return;
    }

    const numAmount = parseFloat(amount);
    if (!numAmount || numAmount < 1) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount (minimum $1)');
      return;
    }
    // Generate mock code
    const nonce = Math.random().toString(36).substring(2, 10).toUpperCase();
    const code = `4d54115${nonce}12a4`;
    setGeneratedCode({ code });
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('offlinePayment.title')}</Text>
        <Text style={styles.headerSubtitle}>{t('offlinePayment.instructions')}</Text>
      </View>

      {/* Offline Mode Alert */}
      <View style={styles.alertContainer}>
        <View style={[styles.alertIcon, { backgroundColor: COLORS.warning + '15' }]}>
          <Ionicons name="wifi-outline" size={20} color={COLORS.warning} />
        </View>
        <View style={styles.alertContent}>
          <Text style={styles.alertTitle}>{t('offline.offlineMode')}</Text>
          <Text style={styles.alertMessage}>
            {t('offlinePayment.warningMessage')}
          </Text>
        </View>
      </View>

      {generatedCode ? (
        // After Code Generation View
        <>
          {/* QR Code Display */}
          <View style={styles.qrContainer}>
            <View style={styles.qrBox}>
              <QRCode
                value={generatedCode?.code || ''}
                size={160}
                color={COLORS.gray900}
                backgroundColor={COLORS.white}
              />
            </View>
            <Text style={styles.qrCodeText}>
              Code: {generatedCode?.code}
            </Text>
          </View>

          {/* Amount Display */}
          <LinearGradient
            colors={[COLORS.gradientStart, COLORS.gradientEnd]}
            style={styles.amountCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={styles.amountLabel}>{t('common.amount')}</Text>
            <Text style={styles.amountValue}>${parseFloat(amount).toFixed(2)}</Text>
          </LinearGradient>

          {/* Success Message */}
          <View style={styles.successContainer}>
            <View style={styles.successIcon}>
              <Ionicons name="checkmark-circle" size={20} color={COLORS.success} />
            </View>
            <Text style={styles.successText}>{t('offlinePayment.codeGenerated')}</Text>
          </View>

          {/* Valid For */}
          <View style={styles.validForContainer}>
            <Ionicons name="time-outline" size={16} color={COLORS.primary} />
            <Text style={styles.validForText}>{t('offlinePayment.validFor')}</Text>
          </View>

          {/* Security Notice */}
          <View style={styles.securityNoticeContainer}>
            <Text style={styles.securityTitle}>{t('offlinePayment.securityNotice')}</Text>
            <View style={styles.codeDisplay}>
              <Text style={styles.codeText}>{generatedCode.code}</Text>
            </View>
          </View>

          {/* Warning Message */}
          <View style={styles.warningContainer}>
            <Ionicons name="alert-circle" size={20} color={COLORS.warning} />
            <Text style={styles.warningText}>
              This payment will be verified when you reconnect to the internet. Keep this code secure and show it only to the merchant.
            </Text>
          </View>

          {/* Generate New Code Button */}
          <TouchableOpacity
            style={styles.generateNewButton}
            onPress={generateCode}
          >
            <Text style={styles.generateNewButtonText}>Generate New Code</Text>
          </TouchableOpacity>
        </>
      ) : (
        // Before Code Generation View
        <>
          {/* Custom Amount Input */}
          <View style={styles.amountInputSection}>
            <Text style={styles.amountLabel}>Enter Payment Amount</Text>
            <View style={styles.amountInputContainer}>
              <Text style={styles.currencySymbol}>$</Text>
              <TextInput
                style={styles.amountInput}
                value={amount}
                onChangeText={setAmount}
                placeholder="0.00"
                keyboardType="decimal-pad"
                maxLength={7}
              />
            </View>
          </View>

          {/* Security Information */}
          <View style={styles.infoSection}>
            <View style={styles.infoItem}>
              <View style={[styles.infoIcon, { backgroundColor: COLORS.primary + '20' }]}>
                <Ionicons name="lock-closed" size={20} color={COLORS.primary} />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoTitle}>Cryptographic Nonce</Text>
                <Text style={styles.infoText}>
                  Unique secure code prevents double-spending
                </Text>
              </View>
            </View>

            <View style={styles.infoItem}>
              <View style={[styles.infoIcon, { backgroundColor: COLORS.success + '20' }]}>
                <Ionicons name="time" size={20} color={COLORS.success} />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoTitle}>24-Hour Validity</Text>
                <Text style={styles.infoText}>
                  Payment code expires after 24 hours
                </Text>
              </View>
            </View>
          </View>

          {/* Generate Code Button */}
          <TouchableOpacity
            style={styles.generateButton}
            onPress={generateCode}
            disabled={!amount || isNaN(Number(amount)) || parseFloat(amount) < 1}
          >
            <Ionicons name="flash" size={20} color={COLORS.white} />
            <Text style={styles.generateButtonText}>Generate Offline Payment Code</Text>
          </TouchableOpacity>

          {/* Terms */}
          <View style={styles.termsSection}>
            <Text style={styles.termsText}>
              By using offline payments, you agree that this transaction may take up to 24 hours to process once connectivity is restored.
            </Text>
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  amountInputSection: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg},
  amountInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    ...SHADOWS.sm},
  currencySymbol: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.gray500,
    marginRight: 4},
  amountInput: {
    flex: 1,
    fontSize: FONT_SIZES.lg,
    color: COLORS.gray900,
    padding: 0,
    backgroundColor: 'transparent'},
  container: {
    flex: 1,
    backgroundColor: COLORS.background},
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.md},
  headerTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.gray900},
  headerSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray500,
    marginTop: SPACING.xs},
  alertContainer: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
    padding: SPACING.md,
    backgroundColor: COLORS.warning + '15',
    borderRadius: BORDER_RADIUS.lg,
    flexDirection: 'row',
    alignItems: 'center',
    borderLeftWidth: 4,
    borderLeftColor: COLORS.warning},
  alertIcon: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md},
  alertContent: {
    flex: 1},
  alertTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.gray900,
    marginBottom: SPACING.xs},
  alertMessage: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600},
  qrContainer: {
    alignItems: 'center',
    marginVertical: SPACING.xl},
  qrBox: {
    width: 180,
    height: 180,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.md},
  qrImage: {
    width: 160,
    height: 160},
  qrPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.gray100,
    borderRadius: BORDER_RADIUS.md},
  qrCodeText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: 'bold',
    color: COLORS.gray600,
    marginTop: SPACING.sm,
    textAlign: 'center'},
  qrFallbackText: {
    fontSize: FONT_SIZES.md,
    fontWeight: 'bold',
    color: COLORS.primary,
    textAlign: 'center',
    marginTop: SPACING.md,
    paddingHorizontal: SPACING.lg},
  amountCard: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
    padding: SPACING.xl,
    borderRadius: BORDER_RADIUS.xl,
    ...SHADOWS.lg},
  amountLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.white,
    opacity: 0.8,
    marginBottom: SPACING.sm},
  amountValue: {
    fontSize: FONT_SIZES.xxxl,
    fontWeight: 'bold',
    color: COLORS.white},
  successContainer: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center'},
  successIcon: {
    marginRight: SPACING.sm},
  successText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.success,
    fontWeight: '600'},
  validForContainer: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center'},
  validForText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    marginLeft: SPACING.sm,
    fontWeight: '500'},
  securityNoticeContainer: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm},
  securityTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.gray900,
    marginBottom: SPACING.md},
  codeDisplay: {
    backgroundColor: COLORS.gray50,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center'},
  codeText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: 'bold',
    color: COLORS.primary,
    fontFamily: 'monospace'},
  warningContainer: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
    padding: SPACING.md,
    backgroundColor: COLORS.warning + '15',
    borderRadius: BORDER_RADIUS.lg,
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderLeftWidth: 4,
    borderLeftColor: COLORS.warning},
  warningText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray700,
    marginLeft: SPACING.md,
    flex: 1,
    lineHeight: 20},
  infoSection: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.xl},
  infoItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.sm},
  infoIcon: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md},
  infoContent: {
    flex: 1},
  infoTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.gray900,
    marginBottom: SPACING.xs},
  infoText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600},
  generateButton: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    ...SHADOWS.md},
  generateButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.white,
    marginLeft: SPACING.sm},
  generateNewButton: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.gray200,
    alignItems: 'center',
    justifyContent: 'center'},
  generateNewButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.gray700},
  termsSection: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.xl,
    paddingHorizontal: SPACING.md},
  termsText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.gray500,
    textAlign: 'center',
    lineHeight: 20}});


