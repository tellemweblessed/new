import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Share,
  Alert} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'react-native';
import { useTranslation } from 'react-i18next';

import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS, TEXT_STYLES } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';
import { Transaction } from '../types';
import { formatCurrency } from '../utils';
import { receiptService, TransferReceipt } from '../services/receiptService';

interface TransferReceiptScreenProps {
  route: {
    params: {
      transaction: Transaction;
    };
  };
  navigation: any;
}

export default function TransferReceiptScreen({ route, navigation }: TransferReceiptScreenProps) {
  const { transaction } = route.params;
  const { t } = useTranslation();
  const [receipt, setReceipt] = useState<TransferReceipt | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadReceipt();
  }, []);

  const loadReceipt = async () => {
    try {
      const receiptData = await receiptService.createTransferReceipt(transaction);
      setReceipt(receiptData);
    } catch (error) {
      console.error('Error loading receipt:', error);
      Alert.alert('Error', 'Failed to generate receipt');
    } finally {
      setLoading(false);
    }
  };

  const shareReceipt = async () => {
    if (!receipt) return;

    try {
      const message = `Transfer Receipt\nAmount: ${formatCurrency(receipt.amount)}\nFrom: ${receipt.fromUser}\nTo: ${receipt.toUser}\nDate: ${new Date(receipt.timestamp).toLocaleString()}\nVerification Code: ${receipt.verificationCode}`;

      await Share.share({
        message});
    } catch (error) {
      console.error('Error sharing receipt:', error);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Generating receipt...</Text>
      </View>
    );
  }

  if (!receipt) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle" size={48} color={COLORS.error} />
        <Text style={styles.errorText}>Failed to generate receipt</Text>
        <TouchableOpacity style={styles.retryButton} onPress={loadReceipt}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.gray900} />
        </TouchableOpacity>
        <Text style={[styles.title, TEXT_STYLES.bold]}>Transfer Receipt</Text>
        <TouchableOpacity style={styles.shareButton} onPress={shareReceipt}>
          <Ionicons name="share-outline" size={24} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {/* Receipt Card */}
      <View style={styles.receiptCard}>
        {/* Status Badge */}
        <View style={styles.statusBadge}>
          <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
          <Text style={styles.statusText}>Verified Transfer</Text>
        </View>

        {/* Amount */}
        <View style={styles.amountSection}>
          <Text style={styles.amountLabel}>Amount</Text>
          <Text style={[styles.amount, TEXT_STYLES.bold]}>{formatCurrency(receipt.amount)}</Text>
        </View>

        {/* Transaction Details */}
        <View style={styles.detailsSection}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>From</Text>
            <Text style={[styles.detailValue, TEXT_STYLES.medium]}>{receipt.fromUser}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>To</Text>
            <Text style={[styles.detailValue, TEXT_STYLES.medium]}>{receipt.toUser}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Date & Time</Text>
            <Text style={styles.detailValue}>
              {new Date(receipt.timestamp).toLocaleString()}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Transaction ID</Text>
            <Text style={styles.detailValue}>{receipt.transactionId}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Verification Code</Text>
            <Text style={[styles.detailValue, TEXT_STYLES.bold, { color: COLORS.primary }]}>
              {receipt.verificationCode}
            </Text>
          </View>
        </View>

        {/* QR Code */}
        <View style={styles.qrSection}>
          <Text style={[styles.qrLabel, TEXT_STYLES.medium]}>Receipt QR Code</Text>
          <Text style={styles.qrDescription}>
            Scan this QR code to verify the transaction
          </Text>

          <View style={styles.qrCodeContainer}>
            {receipt.qrCode ? (
              <Image
                source={{ uri: receipt.qrCode }}
                style={styles.qrCode}
                resizeMode="contain"
              />
            ) : (
              <View style={styles.qrPlaceholder}>
                <Ionicons name="qr-code" size={48} color={COLORS.gray400} />
                <Text style={styles.qrPlaceholderText}>QR Code</Text>
              </View>
            )}
          </View>

          <Text style={styles.expiryText}>
            Valid until: {new Date(receipt.expiresAt).toLocaleDateString()}
          </Text>
        </View>
      </View>

      {/* Instructions */}
      <View style={styles.instructionsCard}>
        <Text style={[styles.instructionsTitle, TEXT_STYLES.semibold]}>How to Use This Receipt</Text>

        <View style={styles.instructionItem}>
          <Ionicons name="scan-circle" size={20} color={COLORS.primary} />
          <Text style={styles.instructionText}>
            Scan the QR code to verify transaction details
          </Text>
        </View>

        <View style={styles.instructionItem}>
          <Ionicons name="share-outline" size={20} color={COLORS.primary} />
          <Text style={styles.instructionText}>
            Share with recipient or keep for your records
          </Text>
        </View>

        <View style={styles.instructionItem}>
          <Ionicons name="time-outline" size={20} color={COLORS.primary} />
          <Text style={styles.instructionText}>
            Valid for 30 days from transaction date
          </Text>
        </View>
      </View>

      {/* Security Note */}
      <View style={styles.securityNote}>
        <Ionicons name="shield-checkmark" size={20} color={COLORS.success} />
        <Text style={styles.securityText}>
          This receipt is cryptographically secured and tamper-proof
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background},
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background},
  loadingText: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.gray600},
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    padding: SPACING.xl},
  errorText: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.error,
    marginTop: SPACING.md,
    marginBottom: SPACING.xl,
    textAlign: 'center'},
  retryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md},
  retryButtonText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.md,
    fontWeight: '500'},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.lg,
    paddingTop: SPACING.xl},
  backButton: {
    padding: SPACING.sm},
  title: {
    fontSize: FONT_SIZES.xl,
    color: COLORS.gray900},
  shareButton: {
    padding: SPACING.sm},
  receiptCard: {
    backgroundColor: COLORS.white,
    margin: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.xl,
    ...SHADOWS.lg},
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: COLORS.success + '20',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    marginBottom: SPACING.xl},
  statusText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.success,
    fontWeight: '500',
    marginLeft: SPACING.xs},
  amountSection: {
    alignItems: 'center',
    marginBottom: SPACING.xl},
  amountLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray600,
    marginBottom: SPACING.sm},
  amount: {
    fontSize: FONT_SIZES.xxxl,
    color: COLORS.gray900},
  detailsSection: {
    marginBottom: SPACING.xl},
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray200},
  detailLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray600},
  detailValue: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray900,
    textAlign: 'right',
    flex: 1,
    marginLeft: SPACING.md},
  qrSection: {
    alignItems: 'center',
    paddingTop: SPACING.xl,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray200},
  qrLabel: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.gray900,
    marginBottom: SPACING.sm},
  qrDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600,
    textAlign: 'center',
    marginBottom: SPACING.lg},
  qrCodeContainer: {
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.md,
    ...SHADOWS.md,
    marginBottom: SPACING.md},
  qrCode: {
    width: 150,
    height: 150},
  qrPlaceholder: {
    width: 150,
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.gray100,
    borderRadius: BORDER_RADIUS.md},
  qrPlaceholderText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray500,
    marginTop: SPACING.sm},
  expiryText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray500,
    textAlign: 'center'},
  instructionsCard: {
    backgroundColor: COLORS.white,
    margin: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.xl,
    ...SHADOWS.md},
  instructionsTitle: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.gray900,
    marginBottom: SPACING.lg},
  instructionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: SPACING.md},
  instructionText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray700,
    marginLeft: SPACING.sm,
    flex: 1,
    lineHeight: 22},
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


