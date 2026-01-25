import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Switch,
  Modal,
  Linking} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';

import { COLORS, SPACING } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';
import { useTheme } from '../contexts/ThemeContext';
import { useSettings } from '../contexts/SettingsContext';
import { useMerchant } from '../contexts/MerchantContext';
import { useAuth } from '../contexts/AuthContext';
import { config } from '../config';
import { SUPPORTED_CURRENCIES } from '../constants/currencies';
import { SUPPORTED_LANGUAGES } from '../constants/languages';
import { AppDialog } from '../components/common';
import { notificationService } from '../services/notificationService';

const getMerchantTypeDisplayName = (type: string | null): string => {
  if (!type) return 'Not Set';
  const names: Record<string, string> = {
    'retail': 'Retail Store',
    'bar': 'Bar & Restaurant',
    'church': 'Church',
    'school': 'School',
    'taxi': 'Taxi/Rideshare',
    'event': 'Events & Venues',
    'pharmacy': 'Pharmacy',
    'restaurant': 'Restaurant',
    'hotel': 'Hotel & Lodging',
    'supermarket': 'Supermarket',
    'gas_station': 'Gas Station'};
  return names[type] || 'General Business';
};

// Define missing constants
const FONT_SIZES = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 20};

const BORDER_RADIUS = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16};

const SHADOWS = {
  sm: { shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 2, elevation: 2 },
  lg: { shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 8, elevation: 5 }};

const SettingsOption = ({
  icon,
  title,
  subtitle,
  onPress,
  rightComponent,
  showArrow = true}: {
  icon: any;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  rightComponent?: React.ReactNode;
  showArrow?: boolean;
}) => {
  const { colors } = useTheme();
  return (
    <TouchableOpacity
      style={[styles.settingsOption, { backgroundColor: colors.surface }]}
      onPress={onPress}
      disabled={!onPress}
    >
      <View style={styles.optionLeft}>
        <View style={styles.optionIcon}>
          <Ionicons name={icon} size={24} color={colors.primary} />
        </View>
        <View style={styles.optionText}>
          <Text style={[styles.optionTitle, { color: colors.textPrimary }]}>{title}</Text>
          {subtitle && <Text style={[styles.optionSubtitle, { color: colors.textSecondary }]}>{subtitle}</Text>}
        </View>
      </View>
      <View style={styles.optionRight}>
        {rightComponent}
        {showArrow && <Ionicons name="chevron-forward" size={24} color={colors.gray400} />}
      </View>
    </TouchableOpacity>
  );
};


export default function SettingsScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const { logout } = useAuth();
  const { t } = useTranslation();

  // Safely get hooks with fallbacks
  const settingsContext = useSettings();
  const {
    settings,
    updateCurrency,
    updateLanguage,
    updateNotifications,
    updateBiometric,
    updateTheme,
    updateNfcPaymentsEnabled,
    updateNfcRequireBiometric,
    updateNfcMaxAmount,
    getCurrentCurrency,
    getCurrentLanguage,
    resetSettings} = settingsContext || {};

  const merchantContext = useMerchant();
  const { selectedMerchantType } = merchantContext || {};

  const [showCurrencySelector, setShowCurrencySelector] = useState(false);
  const [showLanguageSelector, setShowLanguageSelector] = useState(false);
  const [notificationDialog, setNotificationDialog] = useState<{
    visible: boolean;
    title: string;
    message?: string;
    icon?: string;
    primaryText: string;
    onPrimary: () => void;
    secondaryText?: string;
    onSecondary?: () => void;
  }>({
    visible: false,
    title: '',
    message: '',
    icon: 'notifications-outline',
    primaryText: t('common.ok'),
    onPrimary: () => {}});

  const closeNotificationDialog = () => {
    setNotificationDialog(prev => ({ ...prev, visible: false }));
  };

  const handleToggleNotifications = async (enabled: boolean) => {
    if (!updateNotifications) return;

    if (enabled && !notificationService.isAvailable()) {
      setNotificationDialog({
        visible: true,
        title: 'Notifications Unavailable',
        message: 'Notifications are not available on this device/build. Make sure expo-notifications is installed and you are running on a supported platform.',
        icon: 'alert-circle-outline',
        primaryText: t('common.ok'),
        onPrimary: () => {
          closeNotificationDialog();
        }});
      await updateNotifications(false);
      return;
    }

    await updateNotifications(enabled);

    if (enabled) {
      const status = await notificationService.getPermissionStatus();
      if (status !== 'granted') {
        setNotificationDialog({
          visible: true,
          title: 'Enable Notifications',
          message: 'To receive notifications, allow notification permissions in your device settings.',
          icon: 'notifications-outline',
          primaryText: 'Open Settings',
          onPrimary: () => {
            closeNotificationDialog();
            Linking.openSettings().catch(() => {
              // ignore
            });
          },
          secondaryText: t('common.cancel'),
          onSecondary: () => {
            closeNotificationDialog();
          }});
      }
    }
  };

  const handleToggleBiometric = async (enabled: boolean) => {
    if (!updateBiometric) return;

    if (enabled) {
      navigation.navigate('BiometricSetup' as never);
      return;
    }

    Alert.alert('Disable Biometric', 'Turn off biometric authentication for this app?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Disable',
        style: 'destructive',
        onPress: async () => {
          try {
            await updateBiometric(false);
          } catch {
            Alert.alert('Error', 'Could not disable biometric authentication.');
          }
        }},
    ]);
  };

  const handleResetSettings = () => {
    Alert.alert(
      'Reset Settings',
      'Are you sure you want to reset all settings to default?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            try {
              if (resetSettings) {
                await resetSettings();
                Alert.alert(t('common.success'), 'Settings reset successfully');
              }
            } catch (error) {
              Alert.alert(t('common.error'), t('errors.generic'));
            }
          }},
      ]
    );
  };

  const currentCurrency =
    (getCurrentCurrency && getCurrentCurrency()) || SUPPORTED_CURRENCIES[0];
  const currentLanguage =
    (getCurrentLanguage && getCurrentLanguage()) || SUPPORTED_LANGUAGES[0];

  return (
    <>
      {/* Currency Selector Overlay */}
      <Modal
        transparent
        animationType="fade"
        visible={showCurrencySelector}
        onRequestClose={() => setShowCurrencySelector(false)}
      >
        <View style={styles.selectorOverlay}>
          <View style={[styles.selectorContainer, { backgroundColor: colors.surface, borderColor: colors.gray200 }]}> 
            <View style={[styles.selectorHeader, { borderBottomColor: colors.gray200 }]}> 
              <TouchableOpacity
                onPress={() => setShowCurrencySelector(false)}
                style={styles.backButtonSmall}
              >
                <Ionicons name="arrow-back" size={20} color={colors.primary} />
              </TouchableOpacity>
              <Text style={[styles.selectorTitle, { color: colors.textPrimary }]}>{t('settings.selectCurrency')}</Text>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {SUPPORTED_CURRENCIES.map((currency) => (
                <TouchableOpacity
                  key={currency.code}
                  style={[
                    styles.currencyItem,
                    { borderBottomColor: colors.gray100 },
                    settings?.currency === currency.code && { backgroundColor: colors.primary + '10' },
                  ]}
                  onPress={() => {
                    if (updateCurrency) {
                      updateCurrency(currency.code);
                      setShowCurrencySelector(false);
                    }
                  }}
                >
                  <View style={styles.currencyInfo}>
                    <Text style={styles.currencyFlag}>{currency.flag}</Text>
                    <View style={styles.currencyDetails}>
                      <Text style={[styles.currencyName, { color: colors.textPrimary }]}>{currency.name}</Text>
                      <Text style={[styles.currencyCode, { color: colors.textSecondary }]}>
                        {currency.code} - {currency.symbol}
                      </Text>
                    </View>
                  </View>
                  {settings?.currency === currency.code && (
                    <Ionicons name="checkmark" size={24} color={colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Language Selector Overlay */}
      <Modal
        transparent
        animationType="fade"
        visible={showLanguageSelector}
        onRequestClose={() => setShowLanguageSelector(false)}
      >
        <View style={styles.selectorOverlay}>
          <View style={[styles.selectorContainer, { backgroundColor: colors.surface, borderColor: colors.gray200 }]}> 
            <View style={[styles.selectorHeader, { borderBottomColor: colors.gray200 }]}> 
              <TouchableOpacity
                onPress={() => setShowLanguageSelector(false)}
                style={styles.backButtonSmall}
              >
                <Ionicons name="arrow-back" size={20} color={colors.primary} />
              </TouchableOpacity>
              <Text style={[styles.selectorTitle, { color: colors.textPrimary }]}>{t('settings.selectLanguage')}</Text>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {SUPPORTED_LANGUAGES.map((language) => (
                <TouchableOpacity
                  key={language.code}
                  style={[
                    styles.languageItem,
                    { borderBottomColor: colors.gray100 },
                    settings?.language === language.code && { backgroundColor: colors.primary + '10' },
                  ]}
                  onPress={() => {
                    if (updateLanguage) {
                      updateLanguage(language.code);
                      setShowLanguageSelector(false);
                    }
                  }}
                >
                  <View style={styles.languageInfo}>
                    <Text style={styles.languageFlag}>{language.flag}</Text>
                    <View style={styles.languageDetails}>
                      <Text style={[styles.languageName, { color: colors.textPrimary }]}>{language.nativeName}</Text>
                      <Text style={[styles.languageEnglish, { color: colors.textSecondary }]}>{language.name}</Text>
                    </View>
                  </View>
                  {settings?.language === language.code && (
                    <Ionicons name="checkmark" size={24} color={colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <ScrollView style={[styles.container, { backgroundColor: colors.background }]} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{t('settings.title')}</Text>
        </View>

        {/* Business Type Settings */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Business Type</Text>
          <SettingsOption
            icon="business-outline"
            title="Business Type"
            subtitle={getMerchantTypeDisplayName(selectedMerchantType)}
            onPress={() => navigation.navigate('MerchantTypeSelection' as never)}
          />
        </View>

        {/* Currency Settings */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('settings.currency')}</Text>
          <SettingsOption
            icon="cash-outline"
            title={t('settings.currency')}
            subtitle={`${currentCurrency.flag} ${currentCurrency.name} (${currentCurrency.symbol})`}
            onPress={() => setShowCurrencySelector(true)}
          />
        </View>

        {/* Language Settings */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('settings.language')}</Text>
          <SettingsOption
            icon="language-outline"
            title={t('settings.language')}
            subtitle={`${currentLanguage.flag} ${currentLanguage.nativeName}`}
            onPress={() => setShowLanguageSelector(true)}
          />
        </View>

        {/* Appearance */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('settings.theme')}</Text>
          <SettingsOption
            icon="moon-outline"
            title={t('settings.theme')}
            subtitle={
              settings?.theme === 'light'
                ? t('settings.themeLight')
                : settings?.theme === 'dark'
                ? t('settings.themeDark')
                : t('settings.themeSystem')
            }
            rightComponent={
              <View style={styles.themeSelector}>
                {(['light', 'dark', 'system'] as const).map((theme) => (
                  <TouchableOpacity
                    key={theme}
                    style={[
                      styles.themeOption,
                      settings?.theme === theme && styles.themeOptionSelected,
                    ]}
                    onPress={() => {
                      if (updateTheme) {
                        updateTheme(theme);
                      }
                    }}
                  >
                    <Text
                      style={[
                        styles.themeText,
                        settings?.theme === theme &&
                          styles.themeTextSelected,
                      ]}
                    >
                      {theme === 'light'
                        ? t('settings.themeLight')
                        : theme === 'dark'
                        ? t('settings.themeDark')
                        : t('settings.themeSystem')}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            }
            showArrow={false}
          />
        </View>

        {/* Notifications & Security */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Preferences</Text>
          <SettingsOption
            icon="notifications-outline"
            title={t('settings.notifications')}
            subtitle="Receive payment notifications"
            rightComponent={
              <Switch
                value={settings?.notifications || false}
                onValueChange={handleToggleNotifications}
                trackColor={{
                  false: colors.gray300,
                  true: colors.primary + '50'}}
                thumbColor={
                  settings?.notifications ? colors.primary : colors.gray400
                }
              />
            }
            showArrow={false}
          />
        </View>

        {/* NFC Preferences */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>NFC Preferences</Text>

          <SettingsOption
            icon="wifi-outline"
            title="NFC Payments"
            subtitle="Allow payments via NFC"
            rightComponent={
              <Switch
                value={settings?.nfcPaymentsEnabled ?? true}
                onValueChange={(val) => {
                  if (updateNfcPaymentsEnabled) {
                    updateNfcPaymentsEnabled(val);
                  }
                }}
                trackColor={{
                  false: colors.gray300,
                  true: colors.primary + '50'}}
                thumbColor={(settings?.nfcPaymentsEnabled ?? true) ? colors.primary : colors.gray400}
              />
            }
            showArrow={false}
          />

          <SettingsOption
            icon="finger-print-outline"
            title="Require Biometric for NFC"
            subtitle="Ask for fingerprint/Face ID before NFC transfer"
            rightComponent={
              <Switch
                value={settings?.nfcRequireBiometric ?? false}
                onValueChange={(val) => {
                  if (updateNfcRequireBiometric) {
                    updateNfcRequireBiometric(val);
                  }
                }}
                trackColor={{
                  false: colors.gray300,
                  true: colors.primary + '50'}}
                thumbColor={(settings?.nfcRequireBiometric ?? false) ? colors.primary : colors.gray400}
              />
            }
            showArrow={false}
          />

          <SettingsOption
            icon="cash-outline"
            title="NFC Max Amount"
            subtitle={`Current limit: ${settings?.nfcMaxAmount ? currentCurrency.symbol + settings.nfcMaxAmount : 'No limit'}`}
            onPress={() => {
              Alert.alert('NFC Max Amount', 'Choose a maximum amount allowed for NFC transfers:', [
                { text: 'No limit', onPress: () => updateNfcMaxAmount && updateNfcMaxAmount(null) },
                { text: `${currentCurrency.symbol}25`, onPress: () => updateNfcMaxAmount && updateNfcMaxAmount(25) },
                { text: `${currentCurrency.symbol}50`, onPress: () => updateNfcMaxAmount && updateNfcMaxAmount(50) },
                { text: `${currentCurrency.symbol}100`, onPress: () => updateNfcMaxAmount && updateNfcMaxAmount(100) },
                { text: 'Cancel', style: 'cancel' },
              ]);
            }}
          />
        </View>

        {/* Biometric & Security */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Security</Text>
          <SettingsOption
            icon="finger-print-outline"
            title={t('settings.biometric')}
            subtitle={settings?.biometric ? 'Enabled' : 'Disabled'}
            rightComponent={
              <Switch
                value={settings?.biometric || false}
                onValueChange={(val) => {
                  handleToggleBiometric(val);
                }}
                trackColor={{
                  false: colors.gray300,
                  true: colors.primary + '50'}}
                thumbColor={settings?.biometric ? colors.primary : colors.gray400}
              />
            }
            showArrow={false}
          />

          <SettingsOption
            icon="lock-closed-outline"
            title="Wallet Freeze"
            subtitle="Temporarily disable transactions"
            onPress={() => navigation.navigate('SecuritySettings' as never)}
          />

          <SettingsOption
            icon="shield-outline"
            title="Payment Devices"
            subtitle="Manage NFC tags and cards"
            onPress={() => navigation.navigate('PaymentDevices' as never)}
          />
        </View>

        {/* USSD & Account */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Account</Text>
          <SettingsOption
            icon="person-outline"
            title="My Profile"
            subtitle="View and edit your profile"
            onPress={() => navigation.navigate('UserProfile' as never)}
          />
          <SettingsOption
            icon="call-outline"
            title="USSD Codes"
            subtitle="Manage USSD shortcuts"
            onPress={() => navigation.navigate('USSDClaim' as never)}
          />

          <SettingsOption
            icon="log-out-outline"
            title="Logout"
            subtitle="Sign out of your account"
            onPress={() => {
              Alert.alert(
                'Logout',
                'Are you sure you want to logout?',
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Logout',
                    style: 'destructive',
                    onPress: async () => {
                      try {
                        await logout();
                        // logout() sets user to null which triggers navigation
                      } catch (error) {
                        Alert.alert('Error', 'Failed to logout');
                      }
                    }},
                ]
              );
            }}
          />

          <SettingsOption
            icon="trash-outline"
            title="Deactivate Account"
            subtitle="Permanently close your account"
            onPress={() => {
              Alert.alert(
                'Deactivate Account',
                'This action cannot be undone. All your data will be deleted. Are you sure?',
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Deactivate',
                    style: 'destructive',
                    onPress: async () => {
                      try {
                        // Get auth token
                        const token = await AsyncStorage.getItem('authToken');
                        if (!token) {
                          Alert.alert('Error', 'Authentication required. Please log in again.');
                          return;
                        }

                        // Call deactivate account endpoint
                        const response = await fetch(`${config.API_BASE_URL}/users/deactivate`, {
                          method: 'POST',
                          headers: { 
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${token}`
                          }});

                        if (response.ok) {
                          Alert.alert('Account Deactivated', 'Your account has been permanently closed.', [
                            {
                              text: 'OK',
                              onPress: async () => {
                                await logout();
                              }},
                          ]);
                        } else {
                          Alert.alert('Error', 'Failed to deactivate account');
                        }
                      } catch (error) {
                        Alert.alert('Error', 'Failed to deactivate account');
                      }
                    }},
                ]
              );
            }}
          />
        </View>

        {/* Reset Settings */}
        <View style={styles.section}>
          <TouchableOpacity
            style={styles.resetButton}
            onPress={handleResetSettings}
          >
            <Ionicons name="refresh-outline" size={20} color={COLORS.error} />
            <Text style={styles.resetButtonText}>
              {t('settings.saveSettings')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* App Info */}
        <View style={styles.section}>
          <View style={styles.appInfo}>
            <Text style={styles.appVersion}>ShashaPay Wallet v1.0.0</Text>
            <Text style={styles.appCopyright}>© 2024 ShashaPay. All rights reserved.</Text>
          </View>
        </View>
      </ScrollView>

      <AppDialog
        visible={notificationDialog.visible}
        title={notificationDialog.title}
        message={notificationDialog.message}
        icon={notificationDialog.icon}
        presentation="sheet"
        primaryText={notificationDialog.primaryText}
        onPrimary={notificationDialog.onPrimary}
        secondaryText={notificationDialog.secondaryText}
        onSecondary={notificationDialog.onSecondary}
        onClose={closeNotificationDialog}
      />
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
  backButtonSmall: {
    marginRight: SPACING.sm},
  title: {
    fontSize: 28,
    fontWeight: '700' as const,
    fontFamily: TYPOGRAPHY_CONFIG.fontFamily,
    color: COLORS.gray900},
  section: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.xl},
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600' as const,
    fontFamily: TYPOGRAPHY_CONFIG.fontFamily,
    color: COLORS.gray900,
    marginBottom: SPACING.md},
  settingsOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.sm,
    ...SHADOWS.sm},
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1},
  optionIcon: {
    backgroundColor: COLORS.primary + '10',
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    marginRight: SPACING.md},
  optionText: {
    flex: 1},
  optionTitle: {
    fontSize: 16,
    fontWeight: '500' as const,
    fontFamily: TYPOGRAPHY_CONFIG.fontFamily,
    color: COLORS.gray900,
    marginBottom: SPACING.xs},
  optionSubtitle: {
    fontSize: 14,
    fontWeight: '400' as const,
    fontFamily: TYPOGRAPHY_CONFIG.fontFamily,
    color: COLORS.gray600},
  optionRight: {
    flexDirection: 'row',
    alignItems: 'center'},
  selectedValue: {
    fontSize: FONT_SIZES.md,
    color: COLORS.primary,
    fontWeight: '500'},
  fullScreenSelector: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000},
  selectorOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center'},
  selectorContainer: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    width: '90%',
    maxHeight: '80%',
    ...SHADOWS.lg},
  selectorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray200},
  selectorTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.gray900,
    marginLeft: SPACING.md},
  currencyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray100},
  currencyItemSelected: {
    backgroundColor: COLORS.primary + '10'},
  currencyInfo: {
    flexDirection: 'row',
    alignItems: 'center'},
  currencyFlag: {
    fontSize: FONT_SIZES.xl,
    marginRight: SPACING.md},
  currencyDetails: {
    flex: 1},
  currencyName: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray900,
    fontWeight: '500'},
  currencyCode: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600},
  languageItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray100},
  languageItemSelected: {
    backgroundColor: COLORS.primary + '10'},
  languageInfo: {
    flexDirection: 'row',
    alignItems: 'center'},
  languageFlag: {
    fontSize: FONT_SIZES.xl,
    marginRight: SPACING.md},
  languageDetails: {
    flex: 1},
  languageName: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray900,
    fontWeight: '500'},
  languageEnglish: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600},
  themeSelector: {
    flexDirection: 'row'},
  themeOption: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    marginLeft: SPACING.xs,
    backgroundColor: COLORS.gray100},
  themeOptionSelected: {
    backgroundColor: COLORS.primary},
  themeText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600,
    fontWeight: '500'},
  themeTextSelected: {
    color: COLORS.white},
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.error,
    ...SHADOWS.sm},
  resetButtonText: {
    fontSize: 16,
    fontWeight: '500' as const,
    fontFamily: TYPOGRAPHY_CONFIG.fontFamily,
    color: COLORS.error,
    marginLeft: SPACING.sm},
  appInfo: {
    alignItems: 'center',
    padding: SPACING.lg,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm},
  appVersion: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray900,
    fontWeight: '500',
    marginBottom: SPACING.xs},
  appCopyright: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600,
    textAlign: 'center'}});


