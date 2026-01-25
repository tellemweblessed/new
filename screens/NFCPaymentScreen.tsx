import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  Dimensions,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { formatCurrency } from '../utils';
import { nfcService } from '../services/nfcService';
import { useSettings } from '../contexts/SettingsContext';
import { AppDialog } from '../components/common';
import { useTranslation } from 'react-i18next';

let LocalAuthentication: any = null;
try {
  LocalAuthentication = require('expo-local-authentication');
} catch (e) {
  LocalAuthentication = {};
}

const { width } = Dimensions.get('window');

const NFCScanAnimation = ({ isScanning }: { isScanning: boolean }) => {
  const { t } = useTranslation();
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const isWeb = Platform.OS === 'web';
    if (isScanning) {
      // Pulse animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 1000,
            useNativeDriver: !isWeb,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: !isWeb,
          }),
        ])
      ).start();

      // Rotation animation
      Animated.loop(
        Animated.timing(rotateAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: !isWeb,
        })
      ).start();
    } else {
      pulseAnim.setValue(1);
      rotateAnim.setValue(0);
    }
  }, [isScanning, pulseAnim, rotateAnim]);

  const rotate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={styles.scanContainer}>
      <View style={styles.scanRingWrapper}>
        <Animated.View
          style={[
            styles.scanRing,
            {
              transform: [{ scale: pulseAnim }],
            },
          ]}
        >
          <Animated.View
            style={[
              styles.scanRing,
              styles.scanRingInner,
              {
                transform: [{ rotate }],
              },
            ]}
          />
        </Animated.View>

        <View style={styles.nfcIcon}>
          <Ionicons name="wifi" size={60} color={COLORS.primary} />
        </View>
      </View>

      <View style={styles.scanIndicator}>
        <Ionicons
          name={isScanning ? "radio-button-on" : "radio-button-off"}
          size={20}
          color={isScanning ? COLORS.success : COLORS.gray400}
        />
        <Text style={[
          styles.scanText,
          { color: isScanning ? COLORS.success : COLORS.gray400 }
        ]}>
          {isScanning ? t('nfcP2p.scanStatus.scanning') : t('nfcP2p.scanStatus.ready')}
        </Text>
      </View>
    </View>
  );
};

export default function NFCPaymentScreen() {
  const { t } = useTranslation();
  const { settings } = useSettings();
  const [isScanning, setIsScanning] = useState(false);
  const [amount, setAmount] = useState('25.00');
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'scanning' | 'success' | 'failed'>('idle');
  const [nfcAvailable, setNfcAvailable] = useState<boolean | null>(null);
  const [currentTransfer, setCurrentTransfer] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [dialog, setDialog] = useState<{
    visible: boolean;
    title: string;
    message?: string;
    icon?: string;
    primaryText: string;
    onPrimary: () => void;
    secondaryText?: string;
    onSecondary?: () => void;
  } | null>(null);

  useEffect(() => {
    // Check NFC availability on component mount
    checkNFCAvailability();
  }, []);

  const checkNFCAvailability = async () => {
    const available = await nfcService.isNFCAvailable();
    setNfcAvailable(available);
  };

  const handleInitiateTransfer = async () => {
    if (settings?.nfcPaymentsEnabled === false) {
      setDialog({
        visible: true,
        icon: 'warning-outline',
        title: t('nfcP2p.dialogs.nfcDisabledTitle'),
        message: t('nfcP2p.dialogs.nfcDisabledMessage'),
        primaryText: t('common.ok'),
        onPrimary: () => setDialog(null),
      });
      return;
    }

    // Check if user is verified before allowing transactions
    const verificationPending = await AsyncStorage.getItem('verificationPending');
    if (verificationPending === 'true') {
      setDialog({
        visible: true,
        icon: 'time-outline',
        title: t('nfcP2p.dialogs.verificationPendingTitle'),
        message: t('nfcP2p.dialogs.verificationPendingMessage'),
        primaryText: t('common.ok'),
        onPrimary: () => setDialog(null),
      });
      return;
    }

    const parsedAmount = parseFloat(amount);
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      setDialog({
        visible: true,
        icon: 'alert-circle-outline',
        title: t('nfcP2p.dialogs.invalidAmountTitle'),
        message: t('nfcP2p.dialogs.invalidAmountMessage'),
        primaryText: t('common.ok'),
        onPrimary: () => setDialog(null),
      });
      return;
    }

    if (typeof settings?.nfcMaxAmount === 'number' && parsedAmount > settings.nfcMaxAmount) {
      setDialog({
        visible: true,
        icon: 'warning-outline',
        title: t('nfcP2p.dialogs.amountLimitTitle'),
        message: t('nfcP2p.dialogs.amountLimitMessage', { limit: settings.nfcMaxAmount }),
        primaryText: t('common.ok'),
        onPrimary: () => setDialog(null),
      });
      return;
    }

    if (settings?.nfcRequireBiometric) {
      try {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();
        if (!hasHardware || !isEnrolled) {
          setDialog({
            visible: true,
            icon: 'finger-print-outline',
            title: t('nfcP2p.dialogs.biometricUnavailableTitle'),
            message: t('nfcP2p.dialogs.biometricUnavailableMessage'),
            primaryText: t('common.ok'),
            onPrimary: () => setDialog(null),
          });
          return;
        }

        const auth = await LocalAuthentication.authenticateAsync({
          promptMessage: t('nfcP2p.biometric.prompt'),
          cancelLabel: t('common.cancel'),
        });
        if (!auth.success) {
          return;
        }
      } catch {
        setDialog({
          visible: true,
          icon: 'alert-circle-outline',
          title: t('nfcP2p.dialogs.biometricErrorTitle'),
          message: t('nfcP2p.dialogs.biometricErrorMessage'),
          primaryText: t('common.ok'),
          onPrimary: () => setDialog(null),
        });
        return;
      }
    }

    if (!nfcAvailable) {
      setDialog({
        visible: true,
        icon: 'warning-outline',
        title: t('nfcP2p.dialogs.nfcUnavailableTitle'),
        message: t('nfcP2p.dialogs.nfcUnavailableMessage'),
        primaryText: t('common.ok'),
        onPrimary: () => setDialog(null),
      });
      return;
    }

    setIsLoading(true);
    try {
      // Enable NFC if needed
      const enabled = await nfcService.enableNFC();
      if (!enabled) {
        setDialog({
          visible: true,
          icon: 'alert-circle-outline',
          title: t('nfcP2p.dialogs.nfcErrorTitle'),
          message: t('nfcP2p.dialogs.nfcErrorMessage'),
          primaryText: t('common.ok'),
          onPrimary: () => setDialog(null),
        });
        setIsLoading(false);
        return;
      }

      // Initiate transfer with NFC backend
      const result = await nfcService.initiateTransfer({
        receiverId: 'user-2', // In real app, this would be selected from contacts
        amount: parsedAmount,
        currency: 'USD',
        notes: 'NFC P2P Transfer'
      });

      if (result.success && result.transfer) {
        setCurrentTransfer(result.transfer);
        setPaymentStatus('scanning');
        setIsScanning(true);

        // Start NFC scanning to write the token
        const writeSuccess = await nfcService.writeNFCToken(result.transfer.nfc_token);

        if (writeSuccess) {
          setDialog({
            visible: true,
            icon: 'checkmark-circle-outline',
            title: t('nfcP2p.dialogs.transferInitiatedTitle'),
            message: t('nfcP2p.dialogs.transferInitiatedMessage', { amount: formatCurrency(parseFloat(amount)) }),
            primaryText: t('common.ok'),
            onPrimary: () => setDialog(null),
          });
        } else {
          setDialog({
            visible: true,
            icon: 'alert-circle-outline',
            title: t('nfcP2p.dialogs.writeTokenErrorTitle'),
            message: t('nfcP2p.dialogs.writeTokenErrorMessage'),
            primaryText: t('common.ok'),
            onPrimary: () => setDialog(null),
          });
          setPaymentStatus('idle');
          setIsScanning(false);
        }
      } else {
        setDialog({
          visible: true,
          icon: 'alert-circle-outline',
          title: t('nfcP2p.dialogs.transferFailedTitle'),
          message: result.message || t('nfcP2p.dialogs.transferFailedMessage'),
          primaryText: t('common.ok'),
          onPrimary: () => setDialog(null),
        });
      }
    } catch (error) {
      console.error('Transfer initiation error:', error);
      setDialog({
        visible: true,
        icon: 'alert-circle-outline',
        title: t('common.error'),
        message: t('nfcP2p.dialogs.initiateErrorMessage'),
        primaryText: t('common.ok'),
        onPrimary: () => setDialog(null),
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartScan = async () => {
    if (!nfcAvailable) {
      setDialog({
        visible: true,
        icon: 'warning-outline',
        title: t('nfcP2p.dialogs.nfcUnavailableTitle'),
        message: t('nfcP2p.dialogs.nfcUnavailableMessage'),
        primaryText: t('common.ok'),
        onPrimary: () => setDialog(null),
      });
      return;
    }

    setIsScanning(true);
    setPaymentStatus('scanning');

    try {
      // Start NFC scanning to read token
      const nfcToken = await nfcService.startNFCScan();

      if (nfcToken) {
        // Discover transfer using the scanned token
        const result = await nfcService.discoverTransfer({ nfcToken });

        if (result.success && result.transfer) {
          setCurrentTransfer(result.transfer);

          const senderName = result.transfer.sender?.name || t('nfcP2p.unknownSender');
          setDialog({
            visible: true,
            icon: 'wallet-outline',
            title: t('nfcP2p.dialogs.transferDiscoveredTitle'),
            message: t('nfcP2p.dialogs.transferDiscoveredMessage', {
              sender: senderName,
              amount: formatCurrency(result.transfer.amount),
            }),
            primaryText: t('common.confirm'),
            onPrimary: () => {
              setDialog(null);
              handleConfirmTransfer('receiver');
            },
            secondaryText: t('common.cancel'),
            onSecondary: () => {
              setDialog(null);
              handleCancel();
            },
          });
        } else {
          setDialog({
            visible: true,
            icon: 'alert-circle-outline',
            title: t('nfcP2p.dialogs.transferNotFoundTitle'),
            message: result.message || t('nfcP2p.dialogs.transferNotFoundMessage'),
            primaryText: t('common.ok'),
            onPrimary: () => setDialog(null),
          });
          setPaymentStatus('failed');
        }
      } else {
        setDialog({
          visible: true,
          icon: 'alert-circle-outline',
          title: t('nfcP2p.dialogs.scanFailedTitle'),
          message: t('nfcP2p.dialogs.scanFailedMessage'),
          primaryText: t('common.ok'),
          onPrimary: () => setDialog(null),
        });
        setPaymentStatus('failed');
      }
    } catch (error) {
      console.error('NFC scan error:', error);
      setDialog({
        visible: true,
        icon: 'alert-circle-outline',
        title: t('nfcP2p.dialogs.scanErrorTitle'),
        message: t('nfcP2p.dialogs.scanErrorMessage'),
        primaryText: t('common.ok'),
        onPrimary: () => setDialog(null),
      });
      setPaymentStatus('failed');
    } finally {
      setIsScanning(false);
    }
  };

  const handleConfirmTransfer = async (role: 'sender' | 'receiver') => {
    if (!currentTransfer) return;

    setIsLoading(true);
    try {
      const result = await nfcService.confirmTransfer({
        transferId: currentTransfer.id,
        role
      });

      if (result.success) {
        setPaymentStatus('success');

        const successMessage = role === 'sender'
          ? t('nfcP2p.dialogs.senderConfirmedMessage')
          : t('nfcP2p.dialogs.transferCompletedMessage', { amount: formatCurrency(result.wallets?.receiver_balance || 0) });

        setDialog({
          visible: true,
          icon: 'checkmark-circle-outline',
          title: t('common.success'),
          message: successMessage,
          primaryText: t('common.ok'),
          onPrimary: () => {
            setDialog(null);
            resetState();
          },
        });
      } else {
        setDialog({
          visible: true,
          icon: 'alert-circle-outline',
          title: t('nfcP2p.dialogs.confirmationFailedTitle'),
          message: result.message || t('nfcP2p.dialogs.confirmationFailedMessage'),
          primaryText: t('common.ok'),
          onPrimary: () => setDialog(null),
        });
        setPaymentStatus('failed');
      }
    } catch (error) {
      console.error('Transfer confirmation error:', error);
      setDialog({
        visible: true,
        icon: 'alert-circle-outline',
        title: t('common.error'),
        message: t('nfcP2p.dialogs.confirmErrorMessage'),
        primaryText: t('common.ok'),
        onPrimary: () => setDialog(null),
      });
      setPaymentStatus('failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    setIsScanning(false);
    setPaymentStatus('idle');
    setCurrentTransfer(null);
    nfcService.stopNFCScan();
  };

  const resetState = () => {
    setIsScanning(false);
    setPaymentStatus('idle');
    setCurrentTransfer(null);
  };

  const quickAmounts = ['10.00', '25.00', '50.00', '100.00'];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>{t('nfcP2p.title')}</Text>
          <Text style={styles.subtitle}>
            {nfcAvailable === false ? t('nfcP2p.subtitleUnavailable') : t('nfcP2p.subtitle')}
          </Text>
          {nfcAvailable === false && (
            <Text style={styles.errorText}>{t('nfcP2p.deviceNotSupported')}</Text>
          )}
        </View>

        {/* Amount Selection */}
        <View style={styles.amountSection}>
          <Text style={styles.sectionLabel}>{t('nfcP2p.paymentAmount')}</Text>
          <View style={styles.amountGrid}>
            {quickAmounts.map((amt) => (
              <TouchableOpacity
                key={amt}
                style={[
                  styles.amountButton,
                  amount === amt && styles.amountButtonSelected
                ]}
                onPress={() => setAmount(amt)}
                disabled={isScanning}
              >
                <Text style={[
                  styles.amountText,
                  amount === amt && styles.amountTextSelected
                ]}>
                  ${amt}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* NFC Scan Area */}
        <View style={styles.scanSection}>
          <NFCScanAnimation isScanning={isScanning} />

          <Text style={styles.instructionText}>
            {paymentStatus === 'idle' && !currentTransfer && t('nfcP2p.instructions.idleSender')}
            {paymentStatus === 'idle' && currentTransfer && t('nfcP2p.instructions.idleReceiver')}
            {paymentStatus === 'scanning' && !currentTransfer && t('nfcP2p.instructions.writingToken')}
            {paymentStatus === 'scanning' && currentTransfer && t('nfcP2p.instructions.scanningToken')}
            {paymentStatus === 'success' && t('nfcP2p.instructions.success')}
            {paymentStatus === 'failed' && t('nfcP2p.instructions.failed')}
          </Text>

          {currentTransfer && (
            <View style={styles.transferInfo}>
              <Text style={styles.transferAmount}>
                {formatCurrency(currentTransfer.amount)}
              </Text>
              <Text style={styles.transferDetail}>
                {t('nfcP2p.from')}: {currentTransfer.sender?.name || t('nfcP2p.unknownSender')}
              </Text>
              <Text style={styles.transferDetail}>
                {t('nfcP2p.to')}: {currentTransfer.receiver?.name || t('nfcP2p.unknownReceiver')}
              </Text>
            </View>
          )}
        </View>

        {/* Payment Methods */}
        <View style={styles.methodsSection}>
          <Text style={styles.sectionLabel}>{t('nfcP2p.compatibleDevices')}</Text>
          <View style={styles.methodsGrid}>
            <View style={styles.methodItem}>
              <Ionicons name="phone-portrait" size={32} color={COLORS.primary} />
              <Text style={styles.methodText}>{t('nfcP2p.devices.phones')}</Text>
            </View>
            <View style={styles.methodItem}>
              <Ionicons name="hardware-chip" size={32} color={COLORS.secondary} />
              <Text style={styles.methodText}>{t('nfcP2p.devices.tags')}</Text>
            </View>
            <View style={styles.methodItem}>
              <Ionicons name="watch" size={32} color={COLORS.success} />
              <Text style={styles.methodText}>{t('nfcP2p.devices.wristbands')}</Text>
            </View>
            <View style={styles.methodItem}>
              <Ionicons name="card" size={32} color={COLORS.warning} />
              <Text style={styles.methodText}>{t('nfcP2p.devices.cards')}</Text>
            </View>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsSection}>
          {paymentStatus === 'idle' && !currentTransfer && nfcAvailable && (
            <TouchableOpacity
              style={[styles.primaryButton, isLoading && styles.buttonDisabled]}
              onPress={handleInitiateTransfer}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <Ionicons name="send" size={24} color={COLORS.white} />
              )}
              <Text style={styles.primaryButtonText}>
                {isLoading ? t('nfcP2p.buttons.initiating') : t('nfcP2p.buttons.sendViaNfc')}
              </Text>
            </TouchableOpacity>
          )}

          {paymentStatus === 'idle' && !currentTransfer && nfcAvailable && (
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={handleStartScan}
            >
              <Ionicons name="scan" size={24} color={COLORS.white} />
              <Text style={styles.secondaryButtonText}>{t('nfcP2p.buttons.scanForTransfer')}</Text>
            </TouchableOpacity>
          )}

          {currentTransfer && paymentStatus === 'idle' && (
            <View style={styles.confirmationButtons}>
              <TouchableOpacity
                style={[styles.confirmButton, styles.confirmButtonYes]}
                onPress={() => handleConfirmTransfer('receiver')}
                disabled={isLoading}
              >
                <Ionicons name="checkmark" size={20} color={COLORS.white} />
                <Text style={styles.confirmButtonText}>{t('nfcP2p.buttons.acceptTransfer')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.confirmButton, styles.confirmButtonNo]}
                onPress={handleCancel}
              >
                <Ionicons name="close" size={20} color={COLORS.white} />
                <Text style={styles.confirmButtonText}>{t('nfcP2p.buttons.decline')}</Text>
              </TouchableOpacity>
            </View>
          )}

          {(isScanning || paymentStatus === 'scanning') && (
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={handleCancel}
            >
              <Text style={styles.secondaryButtonText}>{t('common.cancel')}</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.tertiaryButton}
            onPress={() => {
              setDialog({
                visible: true,
                icon: 'information-circle-outline',
                title: t('nfcP2p.howItWorksTitle'),
                message: t('nfcP2p.howItWorksMessage'),
                primaryText: t('common.ok'),
                onPrimary: () => setDialog(null),
              });
            }}
          >
            <Text style={styles.tertiaryButtonText}>{t('nfcP2p.howItWorksButton')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <AppDialog
        visible={!!dialog?.visible}
        title={dialog?.title || ''}
        message={dialog?.message}
        icon={dialog?.icon}
        presentation="sheet"
        primaryText={dialog?.primaryText || t('common.ok')}
        onPrimary={dialog?.onPrimary || (() => setDialog(null))}
        secondaryText={dialog?.secondaryText}
        onSecondary={dialog?.onSecondary}
        onClose={() => setDialog(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingBottom: SPACING.xxl,
  },
  header: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xl,
    alignItems: 'center',
  },
  title: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.gray900,
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray600,
  },
  errorText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.error,
    marginTop: SPACING.sm,
    textAlign: 'center',
  },
  amountSection: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.xl,
  },
  sectionLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
    color: COLORS.gray700,
    marginBottom: SPACING.md,
    textAlign: 'center',
  },
  amountGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  amountButton: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 2,
    borderColor: COLORS.gray200,
    flexBasis: '48%',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  amountButtonSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + '10',
  },
  amountText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
    color: COLORS.gray700,
  },
  amountTextSelected: {
    color: COLORS.primary,
  },
  scanSection: {
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.xl,
  },
  scanContainer: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  scanRingWrapper: {
    width: 150,
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  scanRing: {
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 3,
    borderColor: COLORS.primary + '30',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanRingInner: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
  },
  nfcIcon: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.md,
  },
  scanText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
    marginLeft: SPACING.sm,
  },
  instructionText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray600,
    textAlign: 'center',
    lineHeight: 22,
    marginTop: SPACING.lg,
  },
  transferInfo: {
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    marginTop: SPACING.lg,
    alignItems: 'center',
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  transferAmount: {
    fontSize: FONT_SIZES.xxxl,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: SPACING.sm,
  },
  transferDetail: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray600,
    marginBottom: SPACING.xs,
  },
  methodsSection: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.xl,
  },
  methodsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  methodItem: {
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    paddingVertical: SPACING.lg,
    flexBasis: '48%',
    marginBottom: SPACING.sm,
  },
  methodText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600,
    marginTop: SPACING.sm,
    textAlign: 'center',
  },
  actionsSection: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl,
  },
  confirmationButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  confirmButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    marginHorizontal: SPACING.xs,
  },
  confirmButtonYes: {
    backgroundColor: COLORS.success,
  },
  confirmButtonNo: {
    backgroundColor: COLORS.error,
  },
  confirmButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: 'bold',
    color: COLORS.white,
    marginLeft: SPACING.sm,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  primaryButtonText: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.white,
    marginLeft: SPACING.sm,
  },
  secondaryButton: {
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
  },
  cancelButton: {
    backgroundColor: COLORS.gray700,
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
  },
  secondaryButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
    color: COLORS.white,
  },
  tertiaryButton: {
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  tertiaryButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.primary,
    fontWeight: '500',
  },
});
