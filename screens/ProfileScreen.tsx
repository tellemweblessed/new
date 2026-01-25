import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Switch} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../contexts/AuthContext';
import { userApi } from '../services/userApi';
import { useSettings } from '../contexts/SettingsContext';
import { useTranslation } from 'react-i18next';

import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';

import { User } from '../types';

const ProfileOption = ({
  icon,
  title,
  subtitle,
  onPress,
  showArrow = true,
  rightComponent
}: {
  icon: any;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  showArrow?: boolean;
  rightComponent?: React.ReactNode;
}) => (
  <TouchableOpacity
    style={styles.profileOption}
    onPress={onPress}
    disabled={!onPress}
  >
    <View style={styles.optionLeft}>
      <View style={styles.optionIcon}>
        <Ionicons name={icon} size={24} color={COLORS.primary} />
      </View>
      <View style={styles.optionText}>
        <Text style={styles.optionTitle}>{title}</Text>
        {subtitle && <Text style={styles.optionSubtitle}>{subtitle}</Text>}
      </View>
    </View>
    <View style={styles.optionRight}>
      {rightComponent}
      {showArrow && <Ionicons name="chevron-forward" size={24} color={COLORS.gray400} />}
    </View>
  </TouchableOpacity>
);

export default function ProfileScreen() {
  const navigation = useNavigation();
  const { user, logout } = useAuth();
  const { settings, updateBiometric, updateNotifications } = useSettings();
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [displayData, setDisplayData] = useState<any>(null);

  const handleToggleBiometric = async (enabled: boolean) => {
    if (!updateBiometric) return;

    if (enabled) {
      navigation.navigate('BiometricSetup' as never);
      return;
    }

    Alert.alert(t('profile.disableBiometricTitle'), t('profile.disableBiometricMessage'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('profile.disable'),
        style: 'destructive',
        onPress: async () => {
          try {
            await updateBiometric(false);
          } catch {
            Alert.alert(t('common.error'), t('profile.disableBiometricError'));
          }
        }},
    ]);
  };

  // Load user data from AsyncStorage if not in context
  useEffect(() => {
    const loadUserData = async () => {
      if (!user) {
        try {
          const cachedUser = await AsyncStorage.getItem('user');
          if (cachedUser) {
            const userData = JSON.parse(cachedUser);
            console.log('ProfileScreen - Loaded user from AsyncStorage:', userData.first_name);
            setDisplayData({
              first_name: userData.first_name || userData.firstName || 'User',
              last_name: userData.last_name || userData.lastName || '',
              username: userData.username || userData.user_name || userData.name || '',
              email: userData.email || 'Not set',
              phone_number: userData.phone_number || userData.phoneNumber || 'Not set',
              wallet_id: userData.id || userData.wallet_id || userData.walletId || 'N/A'});
          }
        } catch (error) {
          console.error('ProfileScreen - Error loading user data:', error);
        }
      }
    };
    loadUserData();
  }, [user]);

  // Update display data whenever user changes
  useEffect(() => {
    console.log('ProfileScreen - user changed:', user);
    if (user) {
      const displayData = {
        first_name: user.first_name || user.firstName || (user.name?.split(' ')[0]) || 'User',
        last_name: user.last_name || user.lastName || (user.name?.split(' ')[1]) || '',
        username: (user as any).username || (user as any).user_name || user.name || '',
        email: user.email || 'Not set',
        phone_number: user.phone_number || user.phoneNumber || 'Not set',
        wallet_id: user.wallet_id || user.walletId || 'N/A'};
      console.log('ProfileScreen - displayData set:', displayData);
      setDisplayData(displayData);
    }
  }, [user]);

  // Use displayData if available, otherwise use displayUser with defaults
  const displayUser = displayData || {
    first_name: 'User',
    last_name: '',
    email: 'Not set',
    phone_number: 'Not set',
    wallet_id: 'N/A'};

  // Safe access to displayUser properties
  const firstName = displayUser?.first_name || 'User';
  const lastName = displayUser?.last_name || '';
  const email = displayUser?.email || 'Not set';
  const phoneNumber = displayUser?.phone_number || 'Not set';
  const walletId = displayUser?.wallet_id || 'N/A';

  const handleOptionPress = (option: string) => {
    switch (option) {
      case 'editProfile':
        navigation.navigate('EditProfile' as never);
        break;
      case 'paymentDevices':
        navigation.navigate('PaymentDevices' as never);
        break;
      case 'biometric':
        navigation.navigate('BiometricSetup' as never);
        break;
      case 'topup':
        navigation.navigate('Topup' as never);
        break;
      case 'agents':
        navigation.navigate('AgentLocator' as never);
        break;
      case 'paynow-account':
        navigation.navigate('PayNowAccount' as never);
        break;
      case 'paynow-payment':
        navigation.navigate('PayNowPayment' as never);
        break;
      case 'paynow-links':
        navigation.navigate('PayNowLinks' as never);
        break;
      case 'international-transfer':
        navigation.navigate('InternationalTransfer' as never);
        break;
      case 'settings':
        navigation.navigate('SettingsModal' as never);
        break;
      case 'security':
        navigation.navigate('SecuritySettings' as never);
        break;
      case 'advanced':
        navigation.navigate('AdvancedFeatures' as never);
        break;
      case 'role-demo':
        navigation.navigate('RoleDemo' as never);
        break;
      case 'support':
        Alert.alert(t('profile.supportTitle'), t('profile.supportMessage'));
        break;
      case 'logout':
        console.log('[ProfileScreen] Logout button pressed - initiating logout');
        // Call logout directly without Alert dialog
        logout().then(() => {
          console.log('[ProfileScreen] Logout completed successfully');
        }).catch(err => {
          console.error('[ProfileScreen] Logout error:', err);
          Alert.alert(t('profile.logoutFailedTitle'), t('profile.logoutFailedMessage'));
        });
        break;
    }
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Profile Header */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{firstName.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={styles.userInfo}>
          <Text style={styles.userName}>{firstName && lastName ? `${firstName} ${lastName}` : firstName}</Text>
          <Text style={styles.userEmail}>{email}</Text>
          <Text style={styles.walletId} numberOfLines={1} ellipsizeMode="middle">
            {t('profile.walletIdLabel')}: {walletId}
          </Text>
        </View>
        <TouchableOpacity style={styles.editButton} onPress={() => handleOptionPress('editProfile')}>
          <Ionicons name="pencil" size={20} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {/* User Information Card */}
      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>{t('profile.accountInformation')}</Text>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>{t('profile.email')}</Text>
          <Text style={styles.infoValue}>{email}</Text>
        </View>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>{t('profile.phoneNumber')}</Text>
          <Text style={styles.infoValue}>{phoneNumber}</Text>
        </View>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>{t('profile.walletIdLabel')}</Text>
          <Text
            style={[styles.infoValue, { fontWeight: 'bold', color: COLORS.primary }]}
            numberOfLines={1}
            ellipsizeMode="middle"
          >
            {walletId}
          </Text>
        </View>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>{t('profile.accountStatus')}</Text>
          <Text style={[
            styles.infoValue,
            {
              color: user?.is_verified || user?.isVerified ? COLORS.success || '#4CAF50' : COLORS.warning || '#FF9800'
            }
          ]}>
            {user?.is_verified || user?.isVerified ? t('profile.verified') : t('profile.pendingVerification')}
          </Text>
        </View>
      </View>


      {/* Options List */}
      <View style={styles.optionsSection}>
        <Text style={styles.sectionTitle}>{t('profile.sectionAccount')}</Text>

        <ProfileOption
          icon="person-circle-outline"
          title={t('profile.editProfile')}
          subtitle={t('profile.editProfileSubtitle')}
          onPress={() => handleOptionPress('editProfile')}
        />

        <Text style={styles.sectionTitle}>{t('profile.sectionPayment')}</Text>

        <ProfileOption
          icon="hardware-chip-outline"
          title={t('profile.paymentDevices')}
          subtitle={t('profile.paymentDevicesSubtitle')}
          onPress={() => handleOptionPress('paymentDevices')}
        />

        <ProfileOption
          icon="finger-print-outline"
          title={t('profile.biometricAuthentication')}
          subtitle={t('profile.biometricAuthenticationSubtitle')}
          onPress={() => handleOptionPress('biometric')}
          rightComponent={
            <Switch
              value={settings?.biometric || false}
              onValueChange={(val) => {
                handleToggleBiometric(val);
              }}
              trackColor={{ false: COLORS.gray300, true: COLORS.primary + '50' }}
              thumbColor={settings?.biometric ? COLORS.primary : COLORS.gray400}
            />
          }
          showArrow={false}
        />

        <ProfileOption
          icon="add-circle-outline"
          title={t('profile.topUpWallet')}
          subtitle={t('profile.topUpWalletSubtitle')}
          onPress={() => handleOptionPress('topup')}
        />

        <ProfileOption
          icon="location-outline"
          title={t('profile.findAgents')}
          subtitle={t('profile.findAgentsSubtitle')}
          onPress={() => handleOptionPress('agents')}
        />

        <Text style={[styles.sectionTitle, { marginTop: SPACING.xl }]}>{t('profile.sectionPayNow')}</Text>

        <ProfileOption
          icon="card-outline"
          title={t('profile.payNowAccount')}
          subtitle={t('profile.payNowAccountSubtitle')}
          onPress={() => handleOptionPress('paynow-account')}
        />

        <ProfileOption
          icon="cash-outline"
          title={t('profile.makePayment')}
          subtitle={t('profile.makePaymentSubtitle')}
          onPress={() => handleOptionPress('paynow-payment')}
        />

        <ProfileOption
          icon="link-outline"
          title={t('profile.paymentLinks')}
          subtitle={t('profile.paymentLinksSubtitle')}
          onPress={() => handleOptionPress('paynow-links')}
        />

        <Text style={[styles.sectionTitle, { marginTop: SPACING.xl }]}>{t('profile.sectionInternational')}</Text>

        <ProfileOption
          icon="globe-outline"
          title={t('profile.internationalTransfer')}
          subtitle={t('profile.internationalTransferSubtitle')}
          onPress={() => handleOptionPress('international-transfer')}
        />

        <Text style={[styles.sectionTitle, { marginTop: SPACING.xl }]}>{t('profile.sectionSettings')}</Text>

        <ProfileOption
          icon="settings-outline"
          title={t('profile.generalSettings')}
          subtitle={t('profile.generalSettingsSubtitle')}
          onPress={() => handleOptionPress('settings')}
        />

        <ProfileOption
          icon="notifications-outline"
          title={t('profile.notifications')}
          subtitle={t('profile.notificationsSubtitle')}
          rightComponent={
            <Switch
              value={settings?.notifications ?? true}
              onValueChange={(val) => {
                if (updateNotifications) {
                  updateNotifications(val);
                }
              }}
              trackColor={{ false: COLORS.gray300, true: COLORS.primary + '50' }}
              thumbColor={(settings?.notifications ?? true) ? COLORS.primary : COLORS.gray400}
            />
          }
          showArrow={false}
        />

        <ProfileOption
          icon="shield-checkmark-outline"
          title={t('profile.security')}
          subtitle={t('profile.securitySubtitle')}
          onPress={() => handleOptionPress('security')}
        />

        <ProfileOption
          icon="rocket-outline"
          title={t('profile.advancedFeatures')}
          subtitle={t('profile.advancedFeaturesSubtitle')}
          onPress={() => handleOptionPress('advanced')}
        />

        <ProfileOption
          icon="eye-outline"
          title={t('profile.roleDemo')}
          subtitle={t('profile.roleDemoSubtitle')}
          onPress={() => handleOptionPress('role-demo')}
        />

        <ProfileOption
          icon="help-circle-outline"
          title={t('profile.helpSupport')}
          subtitle={t('profile.helpSupportSubtitle')}
          onPress={() => handleOptionPress('support')}
        />

        <ProfileOption
          icon="log-out-outline"
          title={t('auth.logout')}
          onPress={() => handleOptionPress('logout')}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    marginBottom: SPACING.sm,
    ...SHADOWS.sm},
  avatar: {
    width: 60,
    height: 60,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md},
  avatarText: {
    fontSize: FONT_SIZES.xl,
    color: COLORS.white,
    fontWeight: 'bold'},
  userInfo: {
    flex: 1},
  userName: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.gray900,
    marginBottom: SPACING.xs,
    fontWeight: 'bold'},
  userEmail: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray600,
    marginBottom: SPACING.xs},
  walletId: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    fontWeight: '500'},
  editButton: {
    padding: SPACING.sm},
  balanceCard: {
    backgroundColor: COLORS.white,
    margin: SPACING.lg,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.md},
  balanceLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray600,
    marginBottom: SPACING.xs,
    fontWeight: '500'},
  balanceAmount: {
    fontSize: FONT_SIZES.xxxl,
    color: COLORS.gray900,
    marginBottom: SPACING.lg,
    fontWeight: 'bold'},
  balanceActions: {
    flexDirection: 'row',
    justifyContent: 'space-around'},
  balanceAction: {
    alignItems: 'center'},
  balanceActionText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    marginTop: SPACING.xs,
    fontWeight: '500'},
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray200},
  infoLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray600,
    fontWeight: '500',
    flexShrink: 0},
  infoValue: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray900,
    fontWeight: '500',
    flex: 1,
    flexShrink: 1,
    textAlign: 'right'},
  optionsSection: {
    paddingHorizontal: SPACING.lg},
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.gray900,
    marginBottom: SPACING.lg,
    marginTop: SPACING.sm,
    fontWeight: '600'},
  profileOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.primary + '10',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md},
  optionText: {
    flex: 1},
  optionTitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray900,
    marginBottom: SPACING.xs,
    fontWeight: '500'},
  optionSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600},
  optionRight: {
    flexDirection: 'row',
    alignItems: 'center'}});




