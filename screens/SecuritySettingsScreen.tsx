import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Modal,
  ActivityIndicator,
  TextInput} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';

import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS, TEXT_STYLES } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';
import { useAuth } from '../contexts/AuthContext';
import { walletFreezeService } from '../services/walletFreezeService';
import { ussdService } from '../services/ussdService';
import { walletApiService } from '../services/walletApi';
import { userApi } from '../services/userApi';
import apiService from '../services/api';
import { FreezeReason } from '../types';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../contexts/ThemeContext';

const SecurityOption = ({
  icon,
  title,
  subtitle,
  onPress,
  destructive = false
}: {
  icon: any;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  destructive?: boolean;
}) => (
  <TouchableOpacity
    style={[styles.securityOption, destructive && styles.destructiveOption]}
    onPress={onPress}
    disabled={!onPress}
  >
    <View style={styles.optionLeft}>
      <View style={[styles.optionIcon, destructive && styles.destructiveIcon]}>
        <Ionicons name={icon} size={24} color={destructive ? COLORS.error : COLORS.primary} />
      </View>
      <View style={styles.optionText}>
        <Text style={[styles.optionTitle, destructive && styles.destructiveTitle]}>{title}</Text>
        {subtitle && <Text style={styles.optionSubtitle}>{subtitle}</Text>}
      </View>
    </View>
    <Ionicons name="chevron-forward" size={24} color={COLORS.gray400} />
  </TouchableOpacity>
);

export default function SecuritySettingsScreen() {
  const navigation = useNavigation();
  const { user, isWalletFrozen, freezeWallet, unfreezeWallet, checkWalletFrozenStatus } = useAuth();
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [emergencyContacts, setEmergencyContacts] = useState<string[]>([]);
  const [newContact, setNewContact] = useState('');
  const [showUnfreezeInput, setShowUnfreezeInput] = useState(false);
  const [unfreezeCode, setUnfreezeCode] = useState('');
  const [ussdCode, setUssdCode] = useState('');
  const [ussdResponse, setUssdResponse] = useState<string | null>(null);

  const [showPinModal, setShowPinModal] = useState(false);
  const [pinMode, setPinMode] = useState<'set' | 'change'>('set');
  const [pin, setPin] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [currentPin, setCurrentPin] = useState('');
  const [pinLoading, setPinLoading] = useState(false);

  useEffect(() => {
    loadEmergencyContacts();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      loadEmergencyContacts();
    }, [user?.id])
  );

  const loadEmergencyContacts = async () => {
    if (user?.id) {
      try {
        const contacts = await userApi.getEmergencyContacts();
        const numbers = contacts.map(c => c.phone_number).filter(Boolean);
        setEmergencyContacts(numbers);
        try {
          await walletFreezeService.setEmergencyContacts(user.id, numbers);
        } catch {
          // ignore
        }
        return;
      } catch {
        // fall back to local
      }

      const contacts = await walletFreezeService.getEmergencyContacts(user.id);
      setEmergencyContacts(contacts);
    }
  };

  const handleFreezeWallet = (reason: FreezeReason) => {
    Alert.alert(
      t('securitySettings.freezeWalletConfirm'),
      t('securitySettings.freezeWalletMessage', { reason: reason.replace('_', ' ') }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('securitySettings.freezeWalletConfirm'),
          style: 'destructive',
          onPress: async () => {
            try {
              await freezeWallet(reason);
              const savedCode = await AsyncStorage.getItem('wallet_unfreeze_code');
              Alert.alert(
                t('securitySettings.walletFrozenSuccess'),
                t('securitySettings.walletFrozenCode', { code: savedCode || 'N/A' }),
                [{ text: t('common.ok') }]
              );
            } catch (error: any) {
              Alert.alert(t('common.error'), error.message || t('common.error'));
            }
          }
        }
      ]
    );
  };

  const handleUnfreezeWallet = async () => {
    if (!unfreezeCode.trim()) {
      Alert.alert(t('common.error'), t('securitySettings.ussdCodeError'));
      return;
    }

    try {
      await unfreezeWallet(unfreezeCode);
      setShowUnfreezeInput(false);
      setUnfreezeCode('');
      Alert.alert(t('common.success'), t('securitySettings.walletUnfrozenSuccess'));
    } catch (error: any) {
      Alert.alert(t('common.error'), error.message || t('common.error'));
    }
  };

  const addEmergencyContact = async () => {
    if (!newContact.trim()) return;

    // Basic phone number validation
    const phoneRegex = /^\+?[\d\s\-\(\)]{10}$/;
    if (!phoneRegex.test(newContact.trim())) {
      Alert.alert(t('securitySettings.invalidPhoneNumber'), t('securitySettings.invalidPhoneNumberMessage'));
      return;
    }

    const updatedContacts = [...emergencyContacts, newContact.trim()];
    setEmergencyContacts(updatedContacts);
    setNewContact('');

    if (user?.id) {
      try {
        await userApi.updateEmergencyContacts(updatedContacts);
      } catch {
        // ignore
      }
      await walletFreezeService.setEmergencyContacts(user.id, updatedContacts);
    }

    Alert.alert(t('common.success'), t('securitySettings.emergencyContactAdded'));
  };

  const removeEmergencyContact = async (contactToRemove: string) => {
    const updatedContacts = emergencyContacts.filter(contact => contact !== contactToRemove);
    setEmergencyContacts(updatedContacts);

    if (user?.id) {
      try {
        await userApi.updateEmergencyContacts(updatedContacts);
      } catch {
        // ignore
      }
      await walletFreezeService.setEmergencyContacts(user.id, updatedContacts);
    }
  };

  const getFreezeHistory = async () => {
    if (!user?.id) return;

    try {
      try {
        const data = await walletApiService.getFreezeHistory(50, 0);
        const historyText = (data.history || []).map(item => {
          const when = new Date(item.created_at).toLocaleString();
          const action = item.action === 'freeze' ? t('securitySettings.freezeCode') : t('securitySettings.unfreezeCode');
          const reason = item.reason ? ` - ${item.reason}` : '';
          return `${action}${reason} - ${when}`;
        }).join('\n');

        Alert.alert(t('securitySettings.freezeHistory'), historyText || t('securitySettings.freezeHistoryError'));
        return;
      } catch {
        // fall back to local
      }

      const history = await walletFreezeService.getFreezeHistory(user.id);
      const historyText = history.map(freeze =>
        `${freeze.reason} - ${freeze.frozenAt.toLocaleDateString()} ${freeze.isActive ? '(Active)' : '(Unfrozen)'}`
      ).join('\n');

      Alert.alert(t('securitySettings.freezeHistory'), historyText || t('securitySettings.freezeHistoryError'));
    } catch (error) {
      Alert.alert(t('common.error'), t('securitySettings.freezeHistoryError'));
    }
  };

  const testUSSDCode = async () => {
    if (!ussdCode.trim()) {
      Alert.alert(t('common.error'), t('securitySettings.ussdCodeError'));
      return;
    }

    if (!user?.id) {
      Alert.alert(t('common.error'), t('securitySettings.userNotAuthenticated'));
      return;
    }

    try {
      const result = await ussdService.processUSSDRequest(ussdCode, user.id);
      setUssdResponse(result.message);

      // Show success/error alert
      Alert.alert(
        result.success ? t('common.success') : t('common.error'),
        result.message,
        [{ text: t('common.ok') }]
      );

      // Clear input on success
      if (result.success) {
        setUssdCode('');
      }
    } catch (error) {
      Alert.alert(t('common.error'), t('securitySettings.ussdProcessError'));
    }
  };

  const openPinModal = (mode: 'set' | 'change') => {
    setPinMode(mode);
    setPin('');
    setPinConfirm('');
    setCurrentPin('');
    setShowPinModal(true);
  };

  const closePinModal = () => {
    if (pinLoading) return;
    setShowPinModal(false);
  };

  const submitPin = async () => {
    const isDigits = (v: string) => /^[0-9]{4,8}$/.test(String(v || '').trim());

    try {
      setPinLoading(true);
      if (pinMode === 'set') {
        if (!isDigits(pin) || !isDigits(pinConfirm)) {
          Alert.alert('Invalid PIN', 'PIN must be 4 to 8 digits');
          return;
        }
        if (pin !== pinConfirm) {
          Alert.alert('PIN mismatch', 'PINs do not match');
          return;
        }

        await apiService.setTransactionPin(pin, pinConfirm);
        Alert.alert('Success', 'Transaction PIN set');
        setShowPinModal(false);
        return;
      }

      if (!isDigits(currentPin) || !isDigits(pin) || !isDigits(pinConfirm)) {
        Alert.alert('Invalid PIN', 'PIN must be 4 to 8 digits');
        return;
      }

      if (pin !== pinConfirm) {
        Alert.alert('PIN mismatch', 'New PINs do not match');
        return;
      }

      await apiService.changeTransactionPin(currentPin, pin, pinConfirm);
      Alert.alert('Success', 'Transaction PIN updated');
      setShowPinModal(false);
    } catch (error: any) {
      Alert.alert('Error', error?.message || 'Failed to update transaction PIN');
    } finally {
      setPinLoading(false);
    }
  };

  return (
    <>
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.gray900} />
        </TouchableOpacity>
        <Text style={[styles.title, TEXT_STYLES.bold]}>{t('securitySettings.title')}</Text>
      </View>

      {/* Wallet Status */}
      <View style={styles.statusCard}>
        <View style={styles.statusHeader}>
          <Ionicons
            name={isWalletFrozen ? "lock-closed" : "lock-open"}
            size={24}
            color={isWalletFrozen ? COLORS.error : COLORS.success}
          />
          <Text style={[styles.statusTitle, TEXT_STYLES.semibold]}>
            {t('securitySettings.walletStatus')}: {isWalletFrozen ? t('securitySettings.walletFrozen') : t('securitySettings.walletActive')}
          </Text>
        </View>
        {isWalletFrozen && (
          <Text style={styles.statusMessage}>
            {t('securitySettings.walletFrozenMessage')}
          </Text>
        )}
      </View>

      {/* Freeze/Unfreeze Options */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, TEXT_STYLES.semibold]}>{t('securitySettings.walletSecurity')}</Text>

        {isWalletFrozen ? (
          <View>
            <SecurityOption
              icon="lock-open"
              title={t('securitySettings.unfreezeWallet')}
              subtitle={t('securitySettings.unfreezeSubtitle')}
              onPress={() => setShowUnfreezeInput(true)}
            />

            {showUnfreezeInput && (
              <View style={styles.unfreezeContainer}>
                <Text style={styles.unfreezeLabel}>{t('securitySettings.enterUnfreezeCode')}</Text>
                <TextInput
                  style={styles.unfreezeInput}
                  value={unfreezeCode}
                  onChangeText={setUnfreezeCode}
                  placeholder="6-digit code"
                  keyboardType="numeric"
                  maxLength={6}
                  secureTextEntry
                />
                <View style={styles.unfreezeButtons}>
                  <TouchableOpacity
                    style={styles.cancelButton}
                    onPress={() => {
                      setShowUnfreezeInput(false);
                      setUnfreezeCode('');
                    }}
                  >
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.confirmButton}
                    onPress={handleUnfreezeWallet}
                  >
                    <Text style={styles.confirmButtonText}>Unfreeze</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        ) : (
          <>
            <SecurityOption
              icon="shield-checkmark"
              title={t('securitySettings.emergencyFreeze')}
              subtitle={t('securitySettings.emergencyFreezeSubtitle')}
              onPress={() => handleFreezeWallet('emergency')}
              destructive
            />

            <SecurityOption
              icon="eye-off"
              title={t('securitySettings.suspiciousActivityFreeze')}
              subtitle={t('securitySettings.suspiciousActivitySubtitle')}
              onPress={() => handleFreezeWallet('suspicious_activity')}
              destructive
            />

            <SecurityOption
              icon="phone-portrait"
              title={t('securitySettings.lostDeviceFreeze')}
              subtitle={t('securitySettings.lostDeviceSubtitle')}
              onPress={() => handleFreezeWallet('lost_device')}
              destructive
            />
          </>
        )}

        <SecurityOption
          icon="time-outline"
          title={t('securitySettings.freezeHistory')}
          subtitle={t('securitySettings.freezeHistorySubtitle')}
          onPress={getFreezeHistory}
        />
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, TEXT_STYLES.semibold]}>Transaction PIN</Text>
        <SecurityOption
          icon="keypad"
          title="Set Transaction PIN"
          subtitle="Protect offline budget loading"
          onPress={() => openPinModal('set')}
        />
        <SecurityOption
          icon="refresh"
          title="Change Transaction PIN"
          subtitle="Update your transaction PIN"
          onPress={() => openPinModal('change')}
        />
      </View>

      {/* Emergency Contacts */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, TEXT_STYLES.semibold]}>{t('securitySettings.emergencyContacts')}</Text>
        <Text style={styles.sectionSubtitle}>
          {t('securitySettings.emergencyContactsNote')}
        </Text>

        {emergencyContacts.map((contact, index) => (
          <View key={index} style={styles.contactItem}>
            <View style={styles.contactInfo}>
              <Ionicons name="call" size={20} color={COLORS.primary} />
              <Text style={styles.contactText}>{contact}</Text>
            </View>
            <TouchableOpacity
              onPress={() => removeEmergencyContact(contact)}
              style={styles.removeContact}
            >
              <Ionicons name="trash" size={20} color={COLORS.error} />
            </TouchableOpacity>
          </View>
        ))}

        <View style={styles.addContactContainer}>
          <TextInput
            style={styles.contactInput}
            value={newContact}
            onChangeText={setNewContact}
            placeholder={t('securitySettings.addEmergencyContact')}
            keyboardType="phone-pad"
          />
          <TouchableOpacity
            style={styles.addButton}
            onPress={addEmergencyContact}
            disabled={!newContact.trim()}
          >
            <Ionicons name="add" size={24} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      </View>

      {/* USSD Information */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, TEXT_STYLES.semibold]}>{t('securitySettings.ussdEmergencyAccess')}</Text>
        <Text style={styles.sectionSubtitle}>
          {t('securitySettings.ussdEmergencyNote')}
        </Text>

        <View style={styles.ussdCard}>
          <View style={styles.ussdItem}>
            <Text style={styles.ussdTitle}>{t('securitySettings.freezeCode')}</Text>
            <Text style={styles.ussdCode}>{t('securitySettings.ussdCodeFormat')}</Text>
          </View>
          <View style={styles.ussdItem}>
            <Text style={styles.ussdTitle}>{t('securitySettings.unfreezeCode')}</Text>
            <Text style={styles.ussdCode}>{t('securitySettings.ussdCodeFormatUnfreeze')}</Text>
          </View>
          <Text style={styles.ussdNote}>
            {t('securitySettings.ussdNote')}
          </Text>
        </View>

        {/* USSD Testing */}
        <View style={styles.ussdTestSection}>
          <Text style={styles.ussdTestTitle}>{t('securitySettings.testUSSDCodes')}</Text>
          <TextInput
            style={styles.ussdTestInput}
            value={ussdCode}
            onChangeText={setUssdCode}
            placeholder="*123*FRE123456#"
            autoCapitalize="none"
          />
          <TouchableOpacity
            style={styles.ussdTestButton}
            onPress={testUSSDCode}
            disabled={!ussdCode.trim()}
          >
            <Text style={styles.ussdTestButtonText}>{t('securitySettings.testUSSD')}</Text>
          </TouchableOpacity>
          {ussdResponse && (
            <View style={styles.ussdResponse}>
              <Text style={styles.ussdResponseText}>{ussdResponse}</Text>
            </View>
          )}
        </View>
      </View>

      {/* Security Tips */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, TEXT_STYLES.semibold]}>{t('securitySettings.securityTips')}</Text>

        <View style={styles.tipsList}>
          <View style={styles.tipItem}>
            <Ionicons name="information-circle" size={20} color={COLORS.primary} />
            <Text style={styles.tipText}>
              {t('securitySettings.tipFreeze')}
            </Text>
          </View>
          <View style={styles.tipItem}>
            <Ionicons name="information-circle" size={20} color={COLORS.primary} />
            <Text style={styles.tipText}>
              {t('securitySettings.tipCode')}
            </Text>
          </View>
          <View style={styles.tipItem}>
            <Ionicons name="information-circle" size={20} color={COLORS.primary} />
            <Text style={styles.tipText}>
              {t('securitySettings.tipNotify')}
            </Text>
          </View>
        </View>
      </View>
    </ScrollView>

    <Modal
      visible={showPinModal}
      transparent
      animationType="fade"
      onRequestClose={closePinModal}
    >
      <View style={styles.pinModalOverlay}>
        <View style={[styles.pinModalContent, { backgroundColor: colors.surface, borderColor: colors.gray200 }]}>
          <View style={[styles.pinModalHeader, { borderBottomColor: colors.gray200 }]}> 
            <Text style={styles.pinModalTitle}>
              {pinMode === 'set' ? 'Set Transaction PIN' : 'Change Transaction PIN'}
            </Text>
            <TouchableOpacity onPress={closePinModal} disabled={pinLoading}>
              <Ionicons name="close" size={24} color={COLORS.gray600} />
            </TouchableOpacity>
          </View>

          <View style={styles.pinModalBody}>
            {pinMode === 'change' ? (
              <>
                <Text style={styles.pinLabel}>Current PIN</Text>
                <TextInput
                  style={styles.pinInput}
                  value={currentPin}
                  onChangeText={setCurrentPin}
                  placeholder="Enter current PIN"
                  keyboardType="numeric"
                  secureTextEntry
                  maxLength={8}
                />
              </>
            ) : null}

            <Text style={styles.pinLabel}>{pinMode === 'set' ? 'PIN' : 'New PIN'}</Text>
            <TextInput
              style={styles.pinInput}
              value={pin}
              onChangeText={setPin}
              placeholder={pinMode === 'set' ? 'Enter PIN' : 'Enter new PIN'}
              keyboardType="numeric"
              secureTextEntry
              maxLength={8}
            />

            <Text style={styles.pinLabel}>{pinMode === 'set' ? 'Confirm PIN' : 'Confirm New PIN'}</Text>
            <TextInput
              style={styles.pinInput}
              value={pinConfirm}
              onChangeText={setPinConfirm}
              placeholder={pinMode === 'set' ? 'Confirm PIN' : 'Confirm new PIN'}
              keyboardType="numeric"
              secureTextEntry
              maxLength={8}
            />
          </View>

          <View style={styles.pinModalActions}>
            <TouchableOpacity
              style={[styles.pinModalButton, styles.pinModalButtonSecondary]}
              onPress={closePinModal}
              disabled={pinLoading}
            >
              <Text style={styles.pinModalButtonSecondaryText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.pinModalButton, styles.pinModalButtonPrimary]}
              onPress={submitPin}
              disabled={pinLoading}
            >
              {pinLoading ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <Text style={styles.pinModalButtonPrimaryText}>Save</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.lg,
    paddingTop: SPACING.xl},
  backButton: {
    marginRight: SPACING.md},
  title: {
    fontSize: FONT_SIZES.xl,
    color: COLORS.gray900},
  statusCard: {
    margin: SPACING.lg,
    padding: SPACING.lg,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm},
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm},
  statusTitle: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.gray900,
    marginLeft: SPACING.sm},
  statusMessage: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600,
    lineHeight: 20},
  section: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.xl},
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.gray900,
    marginBottom: SPACING.sm},
  sectionSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600,
    marginBottom: SPACING.lg,
    lineHeight: 18},
  securityOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.sm,
    ...SHADOWS.sm},
  destructiveOption: {
    borderColor: COLORS.error,
    borderWidth: 1},
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1},
  optionIcon: {
    backgroundColor: COLORS.primary + '10',
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    marginRight: SPACING.md},
  destructiveIcon: {
    backgroundColor: COLORS.error + '10'},
  optionText: {
    flex: 1},
  optionTitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray900,
    marginBottom: SPACING.xs},
  destructiveTitle: {
    color: COLORS.error},
  optionSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600},
  unfreezeContainer: {
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    marginTop: SPACING.sm,
    ...SHADOWS.sm},
  unfreezeLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray900,
    marginBottom: SPACING.sm},
  unfreezeInput: {
    backgroundColor: COLORS.gray100,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: FONT_SIZES.lg,
    textAlign: 'center',
    letterSpacing: 2,
    marginBottom: SPACING.md},
  unfreezeButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between'},
  cancelButton: {
    flex: 1,
    backgroundColor: COLORS.gray300,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginRight: SPACING.sm,
    alignItems: 'center'},
  cancelButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray700,
    fontWeight: '500'},
  confirmButton: {
    flex: 1,
    backgroundColor: COLORS.primary,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginLeft: SPACING.sm,
    alignItems: 'center'},
  confirmButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.white,
    fontWeight: '500'},
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.sm,
    ...SHADOWS.sm},
  contactInfo: {
    flexDirection: 'row',
    alignItems: 'center'},
  contactText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray900,
    marginLeft: SPACING.sm},
  removeContact: {
    padding: SPACING.sm},
  addContactContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.md},
  contactInput: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginRight: SPACING.sm,
    ...SHADOWS.sm},
  addButton: {
    backgroundColor: COLORS.primary,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md},
  ussdCard: {
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm},
  ussdItem: {
    marginBottom: SPACING.md},
  ussdTitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600,
    marginBottom: SPACING.xs},
  ussdCode: {
    fontSize: FONT_SIZES.md,
    fontWeight: 'bold',
    color: COLORS.primary,
    fontFamily: 'monospace'},
  ussdNote: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.gray500,
    marginTop: SPACING.sm,
    fontStyle: 'italic'},
  tipsList: {
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm},
  tipItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: SPACING.md},
  tipText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray700,
    marginLeft: SPACING.sm,
    lineHeight: 18,
    flex: 1},
  ussdTestSection: {
    marginTop: SPACING.lg,
    paddingTop: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray200},
  ussdTestTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
    color: COLORS.gray900,
    marginBottom: SPACING.sm},
  ussdTestInput: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: FONT_SIZES.md,
    borderWidth: 1,
    borderColor: COLORS.gray300,
    marginBottom: SPACING.sm},
  ussdTestButton: {
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
    marginBottom: SPACING.sm},
  ussdTestButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.white,
    fontWeight: '500'},
  ussdResponse: {
    backgroundColor: COLORS.gray100,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md},
  ussdResponseText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray700,
    lineHeight: 18},
  pinModalOverlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg},
  pinModalContent: {
    width: '100%',
    maxWidth: 420,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    ...SHADOWS.lg},
  pinModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.lg,
    borderBottomWidth: 1},
  pinModalTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.gray900},
  pinModalBody: {
    padding: SPACING.lg},
  pinLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600,
    marginBottom: SPACING.xs,
    marginTop: SPACING.sm},
  pinInput: {
    backgroundColor: COLORS.gray100,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: FONT_SIZES.lg,
    textAlign: 'center',
    letterSpacing: 2},
  pinModalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: SPACING.lg,
    paddingTop: 0},
  pinModalButton: {
    flex: 1,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center'},
  pinModalButtonSecondary: {
    backgroundColor: COLORS.gray300,
    marginRight: SPACING.sm},
  pinModalButtonPrimary: {
    backgroundColor: COLORS.primary,
    marginLeft: SPACING.sm},
  pinModalButtonSecondaryText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray700,
    fontWeight: '600'},
  pinModalButtonPrimaryText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.white,
    fontWeight: '600'}});


