import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { COLORS, SPACING } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';

export default function SettingsScreen() {
  const navigation = useNavigation();
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [biometricEnabled, setBiometricEnabled] = useState(false);

  const SettingRow = ({ 
    icon, 
    title, 
    subtitle, 
    rightComponent, 
    onPress 
  }: {
    icon: string;
    title: string;
    subtitle?: string;
    rightComponent?: React.ReactNode;
    onPress?: () => void;
  }) => (
    <TouchableOpacity 
      style={styles.row} 
      onPress={onPress}
      disabled={!onPress}
    >
      <View style={styles.rowLeft}>
        <Ionicons name={icon as any} size={24} color={COLORS.primary} style={styles.icon} />
        <View>
          <Text style={styles.rowTitle}>{title}</Text>
          {subtitle && <Text style={styles.rowSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      {rightComponent || <Ionicons name="chevron-forward" size={20} color={COLORS.gray400} />}
    </TouchableOpacity>
  );

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Settings</Text>
      </View>

      {/* Account Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account</Text>
        <SettingRow
          icon="person-outline"
          title="Profile"
          subtitle="View and edit your profile"
          onPress={() => navigation.navigate('Profile' as never)}
        />
        <SettingRow
          icon="shield-outline"
          title="Security"
          subtitle="Password, 2FA, and more"
          onPress={() => navigation.navigate('SecuritySettings' as never)}
        />
        <SettingRow
          icon="finger-print-outline"
          title="Biometric"
          subtitle="Fingerprint and Face ID"
          onPress={() => navigation.navigate('BiometricSetup' as never)}
        />
      </View>

      {/* Preferences Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Preferences</Text>
        <SettingRow
          icon="notifications-outline"
          title="Notifications"
          rightComponent={
            <Switch
              value={notificationsEnabled}
              onValueChange={setNotificationsEnabled}
              trackColor={{ false: COLORS.gray300, true: COLORS.primary + '40' }}
              thumbColor={notificationsEnabled ? COLORS.primary : COLORS.gray400}
            />
          }
        />
        <SettingRow
          icon="card-outline"
          title="Payment Methods"
          subtitle="Manage your cards and wallets"
          onPress={() => navigation.navigate('PaymentDevices' as never)}
        />
        <SettingRow
          icon="language-outline"
          title="Language"
          subtitle="English"
        />
      </View>

      {/* App Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>App</Text>
        <SettingRow
          icon="help-circle-outline"
          title="Help & Support"
          subtitle="FAQs and contact us"
        />
        <SettingRow
          icon="document-outline"
          title="Terms & Privacy"
          subtitle="Legal information"
        />
        <SettingRow
          icon="information-circle-outline"
          title="About"
          subtitle="ShashaPay v1.0.0"
        />
      </View>

      {/* Logout Section */}
      <View style={styles.section}>
        <TouchableOpacity 
          style={styles.logoutButton}
          onPress={() => {
            // Clear auth and let AppContent handle navigation
            AsyncStorage.multiRemove([
              'authToken',
              'refreshToken',
              'user',
              'verificationPending',
              'kycStatus'
            ]);
            // AppContent will detect cleared auth and show LoginStack
          }}
        >
          <Ionicons name="log-out-outline" size={20} color={COLORS.error} />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.copyright}>© 2024 ShashaPay. All rights reserved.</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5'},
  header: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.xl,
    backgroundColor: COLORS.white},
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.gray900},
  section: {
    marginTop: SPACING.lg,
    backgroundColor: COLORS.white},
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.gray600,
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.lg,
    marginBottom: SPACING.md},
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray100},
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1},
  icon: {
    marginRight: SPACING.md},
  rowTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: COLORS.gray900,
    marginBottom: 2},
  rowSubtitle: {
    fontSize: 13,
    color: COLORS.gray600},
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.lg,
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.lg,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.error},
  logoutText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.error,
    marginLeft: SPACING.sm},
  footer: {
    paddingVertical: SPACING.xl,
    alignItems: 'center'},
  copyright: {
    fontSize: 12,
    color: COLORS.gray600}});


