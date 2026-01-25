import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  FlatList} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS, TEXT_STYLES } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';
import { formatCurrency, formatPhoneNumber } from '../utils';
import { ussdTokenService } from '../services/ussdTokenService';
import { crossServiceRouting } from '../services/crossServiceRouting';
import { offlineTransferService } from '../services/offlineTransferService';
import { receiptService } from '../services/receiptService';
import { useAuth } from '../contexts/AuthContext';
import NetInfo from '@react-native-community/netinfo';

interface Contact {
  id: string;
  name: string;
  phone: string;
  avatar?: string;
  isRecent: boolean;
}

const ContactItem = ({
  contact,
  onPress,
  selected
}: {
  contact: Contact;
  onPress: () => void;
  selected: boolean;
}) => (
  <TouchableOpacity
    style={[styles.contactItem, selected && styles.contactItemSelected]}
    onPress={onPress}
  >
    <View style={[styles.contactAvatar, selected && styles.contactAvatarSelected]}>
      <Text style={[styles.contactInitial, selected && styles.contactInitialSelected]}>
        {contact.name.charAt(0).toUpperCase()}
      </Text>
    </View>
    <View style={styles.contactInfo}>
      <Text style={[styles.contactName, selected && styles.contactNameSelected]}>
        {contact.name}
      </Text>
      <Text style={[styles.contactPhone, selected && styles.contactPhoneSelected]}>
        {formatPhoneNumber(contact.phone)}
      </Text>
    </View>
    {selected && (
      <Ionicons name="checkmark-circle" size={24} color={COLORS.primary} />
    )}
  </TouchableOpacity>
);

type TransferType = 'wallet' | 'ussd_token' | 'cross_service';

export default function SendScreen() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [amount, setAmount] = useState('');
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [note, setNote] = useState('');
  const [transferType, setTransferType] = useState<TransferType>('wallet');
  const [fromService, setFromService] = useState('ecocash');
  const [toService, setToService] = useState('innbucks');
  const [isOnline, setIsOnline] = useState(true);
  const [queuedTransfers, setQueuedTransfers] = useState(0);

  useEffect(() => {
    // Monitor network status
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsOnline(state.isConnected ?? false);
    });

    // Monitor queued transfers
    const updateQueuedCount = async () => {
      const stats = await offlineTransferService.getTransferStats();
      setQueuedTransfers(stats.pending);
    };

    updateQueuedCount();
    const interval = setInterval(updateQueuedCount, 5000); // Update every 5 seconds

    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, []);

  const [contacts] = useState<Contact[]>([
    { id: '1', name: 'Alice Johnson', phone: '+1234567890', isRecent: true },
    { id: '2', name: 'Bob Smith', phone: '+1234567891', isRecent: true },
    { id: '3', name: 'Charlie Brown', phone: '+1234567892', isRecent: false },
    { id: '4', name: 'Diana Wilson', phone: '+1234567893', isRecent: false },
    { id: '5', name: 'Edward Davis', phone: '+1234567894', isRecent: false },
    { id: '6', name: 'Fiona Garcia', phone: '+1234567895', isRecent: true },
  ]);

  const recentContacts = contacts.filter(contact => contact.isRecent);
  const allContacts = contacts;

  const handleSend = async () => {
    // Check if user is verified before allowing transactions
    const verificationPending = await AsyncStorage.getItem('verificationPending');
    if (verificationPending === 'true') {
      Alert.alert(
        'Verification Pending',
        'Your KYC verification is pending. You will be able to send money once your account is verified. This usually takes 1-3 business days.',
        [{ text: 'OK' }]
      );
      return;
    }

    const numAmount = parseFloat(amount);
    if (!numAmount || numAmount <= 0) {
      Alert.alert(t('common.error'), t('sendMoney.invalidAmount'));
      return;
    }

    if (numAmount > 10000) {
      Alert.alert(t('common.error'), t('sendMoney.amountExceeded'));
      return;
    }

    try {
      switch (transferType) {
        case 'wallet':
          await handleWalletTransfer(numAmount);
          break;
        case 'ussd_token':
          await handleUSSDTokenTransfer(numAmount);
          break;
        case 'cross_service':
          await handleCrossServiceTransfer(numAmount);
          break;
      }
    } catch (error) {
      Alert.alert(t('common.error'), t('sendMoney.transferFailed'));
    }
  };

  const handleWalletTransfer = async (numAmount: number) => {
    if (!selectedContact) {
      Alert.alert(t('common.error'), t('sendMoney.selectRecipient'));
      return;
    }

    // Check if offline - queue for later
    if (!offlineTransferService.isDeviceOnline()) {
      const transferId = await offlineTransferService.queueOfflineTransfer({
        fromUserId: user?.id || 'user123',
        toUserId: selectedContact.id,
        amount: numAmount,
        description: note,
        gatewayType: 'wallet',
        transferType: 'wallet'});

      Alert.alert(
        t('sendMoney.transferQueued'),
        t('sendMoney.queuedMessage', { id: transferId.substring(0, 8) })
      );
      return;
    }

    // Online transfer
    Alert.alert(
      t('sendMoney.confirmSend'),
      t('sendMoney.confirmMessage', { amount: formatCurrency(numAmount), recipient: selectedContact.name }),
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Send',
          onPress: () => {
            Alert.alert(
              t('common.success'),
              t('sendMoney.moneyTransferred'),
              [
                { text: t('sendMoney.viewReceipt'), onPress: () => {
                  // Generate mock transaction for receipt
                  const mockTransaction: Transaction = {
                    id: `tx_${Date.now()}`,
                    type: 'send',
                    amount: numAmount,
                    description: note || 'Money transfer',
                    timestamp: Date.now(),
                    fromUser: user?.name || 'You',
                    toUser: selectedContact.name,
                    status: 'completed'};
                  navigation.navigate('TransferReceipt', { transaction: mockTransaction });
                }},
                { text: 'OK', onPress: () => {
                  setAmount('');
                  setSelectedContact(null);
                  setNote('');
                }}
              ]
            );
          }
        }
      ]
    );
  };

  const handleUSSDTokenTransfer = async (numAmount: number) => {
    const recipientPhone = selectedContact?.phone || phoneNumber;

    if (!recipientPhone) {
      Alert.alert(t('common.error'), t('sendMoney.selectContact'));
      return;
    }

    if (!user) {
      Alert.alert(t('common.error'), t('sendMoney.userNotAuthenticated'));
      return;
    }

    // Create USSD token
    const token = await ussdTokenService.createUSSDToken(
      user.id,
      user.name || 'User',
      numAmount,
      note || 'Money transfer',
      recipientPhone
    );

    Alert.alert(
      t('sendMoney.ussdTokenCreated'),
      t('sendMoney.ussdTokenMessage', { code: token.code, phone: recipientPhone }),
      [
        {
          text: 'OK',
          onPress: () => {
            setAmount('');
            setSelectedContact(null);
            setPhoneNumber('');
            setNote('');
          }
        }
      ]
    );
  };

  const handleCrossServiceTransfer = async (numAmount: number) => {
    if (!selectedContact) {
      Alert.alert(t('common.error'), t('sendMoney.selectRecipient'));
      return;
    }

    // Check if route exists
    if (!crossServiceRouting.isCrossTransferSupported(fromService, toService)) {
      Alert.alert(t('common.error'), t('sendMoney.crossTransferNotSupported', { from: crossServiceRouting.getServiceDisplayName(fromService), to: crossServiceRouting.getServiceDisplayName(toService) }));
      return;
    }

    // Calculate fees
    const feeCalculation = crossServiceRouting.calculateTransferFee(fromService, toService, numAmount);

    Alert.alert(
      t('sendMoney.confirmCrossTransfer'),
      t('sendMoney.crossTransferMessage', { amount: formatCurrency(numAmount), from: crossServiceRouting.getServiceDisplayName(fromService), to: crossServiceRouting.getServiceDisplayName(toService), fee: formatCurrency(feeCalculation.fee), total: formatCurrency(feeCalculation.total) }),
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Send',
          onPress: async () => {
            // Simulate cross-service transfer
            const result = await crossServiceRouting.simulateCrossTransfer(
              fromService,
              toService,
              numAmount,
              selectedContact.id
            );

            if (result.success) {
              Alert.alert(
                t('common.success'),
                t('sendMoney.crossTransferSuccess', { id: result.transactionId })
              );
              setAmount('');
              setSelectedContact(null);
              setNote('');
            } else {
              Alert.alert(t('common.error'), t('sendMoney.crossTransferFailed'));
            }
          }
        }
      ]
    );
  };

  const handleScanQR = () => {
    Alert.alert('Scan QR', 'This would open the QR scanner');
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Status Indicator */}
      <View style={styles.statusContainer}>
        <View style={[styles.statusIndicator, isOnline ? styles.onlineIndicator : styles.offlineIndicator]}>
          <Ionicons
            name={isOnline ? "wifi" : "cloud-offline"}
            size={16}
            color={isOnline ? COLORS.success : COLORS.error}
          />
          <Text style={[styles.statusText, isOnline ? styles.onlineText : styles.offlineText]}>
            {isOnline ? 'Online' : 'Offline Mode'}
          </Text>
        </View>
        {queuedTransfers > 0 && (
          <View style={styles.queuedIndicator}>
            <Ionicons name="time-outline" size={16} color={COLORS.warning} />
            <Text style={styles.queuedText}>
              {queuedTransfers} queued
            </Text>
          </View>
        )}
      </View>

      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.title, TEXT_STYLES.bold]}>Send Money</Text>
        <Text style={styles.subtitle}>Wallet transfers, USSD tokens, cross-service payments</Text>
        <View style={styles.advancedFeatures}>
          <View style={styles.featureTag}>
            <Ionicons name="wallet-outline" size={12} color={COLORS.primary} />
            <Text style={styles.featureTagText}>Wallet</Text>
          </View>
          <View style={styles.featureTag}>
            <Ionicons name="phone-portrait-outline" size={12} color={COLORS.primary} />
            <Text style={styles.featureTagText}>USSD</Text>
          </View>
          <View style={styles.featureTag}>
            <Ionicons name="swap-horizontal-outline" size={12} color={COLORS.primary} />
            <Text style={styles.featureTagText}>Cross-Service</Text>
          </View>
        </View>
      </View>

      {/* Amount Input */}
      <View style={styles.amountSection}>
        <Text style={styles.sectionLabel}>Amount</Text>
        <View style={styles.amountInputContainer}>
          <Text style={styles.currencySymbol}>$</Text>
          <TextInput
            style={styles.amountInput}
            value={amount}
            onChangeText={setAmount}
            placeholder="0.00"
            keyboardType="decimal-pad"
            maxLength={10}
          />
        </View>
      </View>

      {/* Quick Amounts */}
      <View style={styles.quickAmounts}>
        {[25, 50, 100, 200].map((quickAmount) => (
          <TouchableOpacity
            key={quickAmount}
            style={styles.quickAmountButton}
            onPress={() => setAmount(quickAmount.toString())}
          >
            <Text style={styles.quickAmountText}>${quickAmount}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Transfer Type Selection */}
      <View style={styles.transferTypeSection}>
        <Text style={[styles.sectionLabel, TEXT_STYLES.semibold]}>Transfer Type</Text>
        <View style={styles.transferTypeGrid}>
          <TouchableOpacity
            style={[styles.transferTypeButton, transferType === 'wallet' && styles.transferTypeButtonSelected]}
            onPress={() => setTransferType('wallet')}
          >
            <Ionicons name="wallet-outline" size={20} color={transferType === 'wallet' ? COLORS.white : COLORS.primary} />
            <Text style={[styles.transferTypeText, transferType === 'wallet' && styles.transferTypeTextSelected]}>
              Wallet Transfer
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.transferTypeButton, transferType === 'ussd_token' && styles.transferTypeButtonSelected]}
            onPress={() => setTransferType('ussd_token')}
          >
            <Ionicons name="phone-portrait-outline" size={20} color={transferType === 'ussd_token' ? COLORS.white : COLORS.primary} />
            <Text style={[styles.transferTypeText, transferType === 'ussd_token' && styles.transferTypeTextSelected]}>
              USSD Token
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.transferTypeButton, transferType === 'cross_service' && styles.transferTypeButtonSelected]}
            onPress={() => setTransferType('cross_service')}
          >
            <Ionicons name="swap-horizontal-outline" size={20} color={transferType === 'cross_service' ? COLORS.white : COLORS.primary} />
            <Text style={[styles.transferTypeText, transferType === 'cross_service' && styles.transferTypeTextSelected]}>
              Cross-Service
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Cross-Service Selection */}
      {transferType === 'cross_service' && (
        <View style={styles.crossServiceSection}>
          <Text style={[styles.sectionLabel, TEXT_STYLES.medium]}>Transfer Route</Text>
          <View style={styles.serviceSelectors}>
            <View style={styles.serviceSelector}>
              <Text style={styles.serviceLabel}>From</Text>
              <TouchableOpacity style={styles.serviceButton}>
                <Text style={styles.serviceButtonText}>
                  {crossServiceRouting.getServiceDisplayName(fromService)}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.swapIcon}>
              <Ionicons name="arrow-forward" size={20} color={COLORS.primary} />
            </View>

            <View style={styles.serviceSelector}>
              <Text style={styles.serviceLabel}>To</Text>
              <TouchableOpacity style={styles.serviceButton}>
                <Text style={styles.serviceButtonText}>
                  {crossServiceRouting.getServiceDisplayName(toService)}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* Recipient Selection */}
      <View style={styles.recipientSection}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionLabel}>Recipient</Text>
          <TouchableOpacity onPress={handleScanQR}>
            <Ionicons name="qr-code" size={24} color={COLORS.primary} />
          </TouchableOpacity>
        </View>

        {selectedContact ? (
          <ContactItem
            contact={selectedContact}
            onPress={() => setSelectedContact(null)}
            selected={true}
          />
        ) : (
          <>
            {/* Recent Contacts */}
            {recentContacts.length > 0 && (
              <View style={styles.contactsGroup}>
                <Text style={styles.groupTitle}>Recent</Text>
                {recentContacts.map((contact) => (
                  <ContactItem
                    key={contact.id}
                    contact={contact}
                    onPress={() => setSelectedContact(contact)}
                    selected={false}
                  />
                ))}
              </View>
            )}

            {/* All Contacts */}
            <View style={styles.contactsGroup}>
              <Text style={styles.groupTitle}>All Contacts</Text>
              {allContacts.map((contact) => (
                <ContactItem
                  key={contact.id}
                  contact={contact}
                  onPress={() => setSelectedContact(contact)}
                  selected={false}
                />
              ))}
            </View>
          </>
        )}
      </View>

      {/* Note Input */}
      <View style={styles.noteSection}>
        <Text style={styles.sectionLabel}>Note (Optional)</Text>
        <TextInput
          style={styles.noteInput}
          value={note}
          onChangeText={setNote}
          placeholder="Add a note..."
          multiline
          maxLength={100}
        />
      </View>

      {/* Send Button */}
      <TouchableOpacity
        style={[
          styles.sendButton,
          (!selectedContact || !amount) && styles.sendButtonDisabled
        ]}
        onPress={handleSend}
        disabled={!selectedContact || !amount}
      >
        <Text style={[
          styles.sendButtonText,
          (!selectedContact || !amount) && styles.sendButtonTextDisabled
        ]}>
          Send Money
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background},
  statusContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    ...SHADOWS.sm},
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm},
  onlineIndicator: {
    backgroundColor: COLORS.success + '20'},
  offlineIndicator: {
    backgroundColor: COLORS.error + '20'},
  statusText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '500',
    marginLeft: SPACING.xs},
  onlineText: {
    color: COLORS.success},
  offlineText: {
    color: COLORS.error},
  queuedIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.warning + '20',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm},
  queuedText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.warning,
    fontWeight: '500',
    marginLeft: SPACING.xs},
  header: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xl},
  title: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.gray900,
    marginBottom: SPACING.sm},
  subtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray600},
  advancedFeatures: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: SPACING.sm},
  featureTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary + '15',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm,
    marginHorizontal: SPACING.xs},
  featureTagText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    fontWeight: '500',
    marginLeft: SPACING.xs / 2},
  amountSection: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.lg},
  sectionLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
    color: COLORS.gray700,
    marginBottom: SPACING.sm},
  amountInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    ...SHADOWS.sm},
  currencySymbol: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginRight: SPACING.sm},
  amountInput: {
    flex: 1,
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.gray900},
  quickAmounts: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.xl},
  quickAmountButton: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    ...SHADOWS.sm},
  quickAmountText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
    color: COLORS.primary},
  recipientSection: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.xl},
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md},
  contactsGroup: {
    marginBottom: SPACING.lg},
  groupTitle: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.gray500,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: SPACING.sm},
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.sm,
    ...SHADOWS.sm},
  contactItemSelected: {
    backgroundColor: COLORS.primary + '10',
    borderColor: COLORS.primary,
    borderWidth: 1},
  contactAvatar: {
    width: 50,
    height: 50,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.gray200,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md},
  contactAvatarSelected: {
    backgroundColor: COLORS.primary},
  contactInitial: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.gray600},
  contactInitialSelected: {
    color: COLORS.white},
  contactInfo: {
    flex: 1},
  contactName: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
    color: COLORS.gray900,
    marginBottom: SPACING.xs},
  contactNameSelected: {
    color: COLORS.primary},
  contactPhone: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600},
  contactPhoneSelected: {
    color: COLORS.primary},
  noteSection: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.xl},
  noteInput: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: FONT_SIZES.md,
    color: COLORS.gray900,
    minHeight: 80,
    textAlignVertical: 'top',
    ...SHADOWS.sm},
  sendButton: {
    backgroundColor: COLORS.primary,
    marginHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    marginBottom: SPACING.xl,
    ...SHADOWS.md},
  sendButtonDisabled: {
    backgroundColor: COLORS.gray300},
  sendButtonText: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.white},
  sendButtonTextDisabled: {
    color: COLORS.gray500},
  transferTypeSection: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.xl},
  transferTypeGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.md},
  transferTypeButton: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginHorizontal: SPACING.xs,
    ...SHADOWS.sm},
  transferTypeButtonSelected: {
    backgroundColor: COLORS.primary},
  transferTypeText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    marginTop: SPACING.xs,
    textAlign: 'center'},
  transferTypeTextSelected: {
    color: COLORS.white},
  crossServiceSection: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.xl},
  serviceSelectors: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.md},
  serviceSelector: {
    flex: 1,
    alignItems: 'center'},
  serviceLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600,
    marginBottom: SPACING.sm},
  serviceButton: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    minWidth: 100,
    alignItems: 'center',
    ...SHADOWS.sm},
  serviceButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
    color: COLORS.gray900},
  swapIcon: {
    marginHorizontal: SPACING.md,
    padding: SPACING.sm,
    backgroundColor: COLORS.primary + '20',
    borderRadius: BORDER_RADIUS.full}});


