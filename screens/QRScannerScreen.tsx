import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Image,
  Alert} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import QRCode from 'react-native-qrcode-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS, TEXT_STYLES } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';
import { formatCurrency } from '../utils';

const { width } = Dimensions.get('window');

const RecentQRItem = ({
  title,
  amount,
  time,
  scanned}: {
  title: string;
  amount: number;
  time: string;
  scanned: boolean;
}) => (
  <View style={recentQRStyles.item}>
    <View style={recentQRStyles.iconContainer}>
      <Ionicons name={scanned ? 'qr-code' : 'qr-code-outline'} size={24} color={COLORS.primary} />
    </View>
    <View style={recentQRStyles.details}>
      <Text style={recentQRStyles.title}>{title}</Text>
      <Text style={recentQRStyles.time}>{time}</Text>
    </View>
    <Text style={recentQRStyles.amount}>{formatCurrency(amount)}</Text>
  </View>
);

export default function QRScannerScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const [mode, setMode] = useState('show'); // 'show' or 'scan'
  const [amount] = useState(125.50);
  const [walletId] = useState('WAL-4829-3142');
  const [qrValue, setQrValue] = useState('');

  const generateQRCodeValue = async () => {
    // Check if user is verified before allowing transactions
    const verificationPending = await AsyncStorage.getItem('verificationPending');
    if (verificationPending === 'true') {
      Alert.alert(
        'Verification Pending',
        'Your KYC verification is pending. You will be able to generate QR codes once your account is verified. This usually takes 1-3 business days.',
        [{ text: 'OK' }]
      );
      return;
    }

    // In a real app, this would generate a secure, unique QR code value
    // based on the amount, walletId, and other transaction details.
    // For this mock, we'll use a simple concatenation.
    const value = `PAYMENT|${walletId}|${amount.toFixed(2)}`;
    setQrValue(value);
  };

  useEffect(() => {
    generateQRCodeValue();
  }, [amount, walletId]);

  const recentPayments = [
    { id: '1', title: 'Downtown Market', amount: 42.50, time: '1 hour ago', scanned: true },
    { id: '2', title: 'Coffee House', amount: 12.00, time: '3 hours ago', scanned: false },
  ];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>QR Code Payment</Text>
        <Text style={styles.headerSubtitle}>Pay or receive with QR code</Text>
      </View>

      {/* Mode Toggle */}
      <View style={styles.modeToggleContainer}>
        <TouchableOpacity
          style={[styles.modeButton, mode === 'show' && styles.modeButtonActive]}
          onPress={() => setMode('show')}
        >
          <Ionicons name="qr-code" size={24} color={mode === 'show' ? COLORS.white : COLORS.primary} />
          <Text style={[styles.modeButtonText, mode === 'show' && styles.modeButtonTextActive]}>Show QR</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.modeButton, mode === 'scan' && styles.modeButtonActive]}
          onPress={() => setMode('scan')}
        >
          <Ionicons name="scan" size={24} color={mode === 'scan' ? COLORS.white : COLORS.gray600} />
          <Text style={[styles.modeButtonText, mode === 'scan' && styles.modeButtonTextActive]}>Scan QR</Text>
        </TouchableOpacity>
      </View>

      {mode === 'show' ? (
        <>
          {/* Show QR Code */}
          <View style={styles.qrDisplayContainer}>
            <Text style={styles.scanInstruction}>Scan this code to pay</Text>
            <View style={styles.qrCodeBox}>
              {qrValue ? (
                <QRCode
                  value={qrValue}
                  size={width * 0.6}
                  color={COLORS.gray900}
                  backgroundColor={COLORS.white}
                />
              ) : (
                <Text>Loading QR Code...</Text>
              )}
            </View>
            <View style={styles.amountCard}>
              <Text style={styles.amountLabel}>Amount</Text>
              <Text style={styles.amountValue}>{formatCurrency(amount)}</Text>
            </View>
          </View>

          {/* Wallet Info */}
          <View style={styles.walletInfoContainer}>
            <View style={styles.walletInfoItem}>
              <Text style={styles.walletInfoLabel}>Wallet ID</Text>
              <Text style={styles.walletInfoValue}>{walletId}</Text>
            </View>
            <View style={styles.walletInfoItem}>
              <Text style={styles.walletInfoLabel}>Valid For</Text>
              <Text style={styles.walletInfoValue}>5 minutes</Text>
            </View>
          </View>

          {/* Recent QR Payments */}
          <View style={recentQRStyles.container}>
            <Text style={recentQRStyles.header}>Recent QR Payments</Text>
            {recentPayments.map(item => (
              <RecentQRItem key={item.id} {...item} />
            ))}
          </View>
        </>
      ) : (
        <>
          {/* Scan QR Code */}
          <View style={styles.scannerContainer}>
            <View style={styles.scannerFrame}>
              <View style={[styles.scannerCorner, styles.topLeft]} />
              <View style={[styles.scannerCorner, styles.topRight]} />
              <View style={[styles.scannerCorner, styles.bottomLeft]} />
              <View style={[styles.scannerCorner, styles.bottomRight]} />
              <View style={styles.scanningOverlay}>
                <Ionicons name="scan" size={64} color={COLORS.primary} />
                <Text style={styles.scanningText}>Scanning...</Text>
              </View>
            </View>
          </View>
          <View style={styles.instructions}>
            <Text style={styles.instructionText}>
              Position QR code within the frame...
            </Text>
          </View>
        </>
      )}
    </View>
  );
}

const recentQRStyles = StyleSheet.create({
  container: {
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.xl,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.sm},
  header: {
    fontSize: FONT_SIZES.md,
    fontWeight: 'bold',
    color: COLORS.gray900,
    marginBottom: SPACING.lg},
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray100},
  iconContainer: {
    backgroundColor: COLORS.primary + '10',
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.sm,
    marginRight: SPACING.md},
  details: {
    flex: 1},
  title: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
    color: COLORS.gray900},
  time: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray500},
  amount: {
    fontSize: FONT_SIZES.md,
    fontWeight: 'bold',
    color: COLORS.gray900}});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingBottom: SPACING.lg},
  header: {
    padding: SPACING.lg,
    alignItems: 'center',
    marginBottom: SPACING.md},
  headerTitle: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.gray900,
    marginBottom: SPACING.sm},
  headerSubtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray600,
    textAlign: 'center'},
  modeToggleContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.gray100,
    borderRadius: BORDER_RADIUS.lg,
    marginHorizontal: SPACING.lg,
    padding: SPACING.xs,
    marginBottom: SPACING.xl},
  modeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg},
  modeButtonActive: {
    backgroundColor: COLORS.primary},
  modeButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    marginLeft: SPACING.sm,
    color: COLORS.gray600},
  modeButtonTextActive: {
    color: COLORS.white},
  qrDisplayContainer: {
    alignItems: 'center',
    marginBottom: SPACING.xl},
  scanInstruction: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray700,
    marginBottom: SPACING.lg},
  qrCodeBox: {
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    ...SHADOWS.md},
  amountCard: {
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    marginTop: SPACING.xl,
    width: width * 0.7,
    alignItems: 'center',
    ...SHADOWS.sm},
  amountLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray600,
    marginBottom: SPACING.xs},
  amountValue: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.gray900},
  walletInfoContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.xl,
    marginBottom: SPACING.xl},
  walletInfoItem: {
    alignItems: 'center'},
  walletInfoLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray500,
    marginBottom: SPACING.xs},
  walletInfoValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.gray800},
  scannerContainer: {
    alignItems: 'center',
    padding: SPACING.lg},
  scannerFrame: {
    width: width * 0.8,
    height: width * 0.8,
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.md,
    position: 'relative',
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center'},
  scannerCorner: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderWidth: 3},
  topLeft: {
    top: -2,
    left: -2,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopColor: COLORS.primary,
    borderLeftColor: COLORS.primary},
  topRight: {
    top: -2,
    right: -2,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderTopColor: COLORS.primary,
    borderRightColor: COLORS.primary},
  bottomLeft: {
    bottom: -2,
    left: -2,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderBottomColor: COLORS.primary,
    borderLeftColor: COLORS.primary},
  bottomRight: {
    bottom: -2,
    right: -2,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderBottomColor: COLORS.primary,
    borderRightColor: COLORS.primary},
  scanningOverlay: {
    alignItems: 'center'},
  scanningText: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.primary,
    marginTop: SPACING.md,
    fontWeight: '500'},
  instructions: {
    padding: SPACING.lg,
    alignItems: 'center'},
  instructionText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray700,
    textAlign: 'center',
    lineHeight: 22}});

