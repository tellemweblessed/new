import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { SPACING, COLORS, FONT_SIZES, FONT_WEIGHTS, BORDER_RADIUS } from '../constants';

interface RoleOption {
  id: string;
  title: string;
  description: string;
  email: string;
  features: string[];
  color: string;
}

export default function RoleDemoScreen() {
  const navigation = useNavigation();
  const { t } = useTranslation();
  const [selectedRole, setSelectedRole] = useState<string | null>(null);

  const roleOptions: RoleOption[] = [
    {
      id: 'customer',
      title: 'Customer',
      description: 'Regular wallet user for personal payments and transfers',
      email: 'customer@shashapay.com',
      features: ['Send Money', 'Receive Payments', 'QR Payments', 'Find Agents', 'Transaction History'],
      color: COLORS.primary,
    },
    {
      id: 'merchant',
      title: 'Merchant',
      description: 'Business owner for accepting payments and managing invoices',
      email: 'merchant@shashapay.com',
      features: ['Point of Sale', 'Invoice Management', 'QR Codes', 'Staff Management', 'Business Analytics'],
      color: '#2e7d32',
    },
    {
      id: 'agent',
      title: 'Agent',
      description: 'Field agent for processing transactions and building network',
      email: 'agent@shashapay.com',
      features: ['Process Transactions', 'Commission Tracking', 'Network Management', 'Sub-Agent Recruitment', 'Performance Analytics'],
      color: '#1976d2',
    },
  ];

  const handleRoleSelect = (roleOption: RoleOption) => {
    setSelectedRole(roleOption.id);
    Alert.alert(
      `${roleOption.title} Role Selected`,
      `Try logging in with: ${roleOption.email}`,
      [{ text: 'OK' }]
    );
  };

  const currentRoleOption = roleOptions.find(role => role.id === selectedRole);

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Role Selection</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Current Role Info */}
      <View style={styles.currentRoleCard}>
        <Text style={styles.sectionTitle}>Select Your Role</Text>
        <View style={styles.currentRoleInfo}>
          <View style={[styles.roleIndicator, { backgroundColor: currentRoleOption?.color || COLORS.gray400 }]} />
          <View style={styles.roleDetails}>
            <Text style={styles.currentRoleTitle}>
              {currentRoleOption?.title || 'Choose a role'}
            </Text>
            <Text style={styles.currentRoleEmail}>
              {currentRoleOption?.email || 'Select an option below'}
            </Text>
          </View>
        </View>
      </View>

      {/* Role Selection */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Try Different Roles</Text>
        <Text style={styles.sectionSubtitle}>
          Click on any role below to see how the navigation changes
        </Text>

        {roleOptions.map((roleOption) => (
          <TouchableOpacity
            key={roleOption.id}
            style={[
              styles.roleCard,
              selectedRole === roleOption.id && styles.selectedRoleCard
            ]}
            onPress={() => handleRoleSelect(roleOption)}
          >
            <View style={styles.roleHeader}>
              <View style={[styles.roleIcon, { backgroundColor: roleOption.color }]}>
                <Text style={styles.roleIconText}>
                  {roleOption.title.charAt(0)}
                </Text>
              </View>
              <View style={styles.roleInfo}>
                <Text style={styles.roleTitle}>{roleOption.title}</Text>
                <Text style={styles.roleEmail}>{roleOption.email}</Text>
              </View>
              <View style={[styles.selectionIndicator, selectedRole === roleOption.id && styles.selectedIndicator]} />
            </View>

            <Text style={styles.roleDescription}>{roleOption.description}</Text>

            <View style={styles.featuresList}>
              {roleOption.features.map((feature: string, index: number) => (
                <View key={index} style={styles.featureItem}>
                  <Text style={styles.featureText}>• {feature}</Text>
                </View>
              ))}
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {/* How It Works */}
      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>How Role-Based Navigation Works</Text>
        <View style={styles.infoList}>
          <Text style={styles.infoItem}>
            1. <Text style={styles.boldText}>Email Detection:</Text> The app detects your role based on your email
          </Text>
          <Text style={styles.infoItem}>
            2. <Text style={styles.boldText}>Dynamic Tabs:</Text> Navigation tabs change based on your role
          </Text>
          <Text style={styles.infoItem}>
            3. <Text style={styles.boldText}>Role-Specific Screens:</Text> Available features are filtered by permissions
          </Text>
          <Text style={styles.infoItem}>
            4. <Text style={styles.boldText}>Context-Aware UI:</Text> Interface adapts based on your role
          </Text>
        </View>
      </View>

      {/* Demo Instructions */}
      <View style={styles.demoCard}>
        <Text style={styles.demoTitle}>🚀 Try the Demo</Text>
        <Text style={styles.demoText}>
          To experience the full role-based navigation:
        </Text>
        <View style={styles.demoSteps}>
          <Text style={styles.stepText}>1. Tap a role above</Text>
          <Text style={styles.stepText}>2. Note the demo email address</Text>
          <Text style={styles.stepText}>3. Go back to the login screen</Text>
          <Text style={styles.stepText}>4. Login with that email</Text>
          <Text style={styles.stepText}>5. See how the navigation changes!</Text>
        </View>
      </View>

      <View style={styles.bottomSpacing} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  } as ViewStyle,
  header: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.medium,
    paddingTop: SPACING.large + 20,
    paddingBottom: SPACING.medium,
  } as ViewStyle,
  backButton: {
    paddingVertical: SPACING.small,
    paddingHorizontal: SPACING.medium,
  } as ViewStyle,
  backButtonText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.medium,
    fontWeight: '600' as any,
  } as TextStyle,
  headerTitle: {
    fontSize: FONT_SIZES.large,
    fontWeight: '700' as any,
    color: COLORS.white,
    textAlign: 'center',
  } as TextStyle,
  placeholder: {
    width: 60,
  } as ViewStyle,
  currentRoleCard: {
    margin: SPACING.medium,
    padding: SPACING.medium,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
  } as ViewStyle,
  section: {
    padding: SPACING.medium,
  } as ViewStyle,
  sectionTitle: {
    fontSize: FONT_SIZES.large,
    fontWeight: '700' as any,
    color: COLORS.text,
    marginBottom: SPACING.small,
  } as TextStyle,
  sectionSubtitle: {
    fontSize: FONT_SIZES.small,
    color: COLORS.textSecondary,
    marginBottom: SPACING.medium,
  } as TextStyle,
  currentRoleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.medium,
  } as ViewStyle,
  roleIndicator: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: SPACING.medium,
  } as ViewStyle,
  roleDetails: {
    flex: 1,
  } as ViewStyle,
  currentRoleTitle: {
    fontSize: FONT_SIZES.medium,
    fontWeight: '600' as any,
    color: COLORS.text,
  } as TextStyle,
  currentRoleEmail: {
    fontSize: FONT_SIZES.small,
    color: COLORS.textSecondary,
  } as TextStyle,
  roleCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.medium,
    marginBottom: SPACING.medium,
    borderWidth: 2,
    borderColor: COLORS.gray200,
  } as ViewStyle,
  selectedRoleCard: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + '05',
  } as ViewStyle,
  roleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.medium,
  } as ViewStyle,
  roleIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.medium,
  } as ViewStyle,
  roleIconText: {
    fontSize: FONT_SIZES.medium,
    fontWeight: '700' as any,
    color: COLORS.white,
  } as TextStyle,
  roleInfo: {
    flex: 1,
  } as ViewStyle,
  roleTitle: {
    fontSize: FONT_SIZES.medium,
    fontWeight: '600' as any,
    color: COLORS.text,
  } as TextStyle,
  roleEmail: {
    fontSize: FONT_SIZES.small,
    color: COLORS.textSecondary,
  } as TextStyle,
  selectionIndicator: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORS.gray300,
  } as ViewStyle,
  selectedIndicator: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  } as ViewStyle,
  roleDescription: {
    fontSize: FONT_SIZES.small,
    color: COLORS.textSecondary,
    marginBottom: SPACING.medium,
    lineHeight: 20,
  } as TextStyle,
  featuresList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  } as ViewStyle,
  featureItem: {
    width: '50%',
    marginBottom: SPACING.small,
  } as ViewStyle,
  featureText: {
    fontSize: FONT_SIZES.small,
    color: COLORS.text,
  } as TextStyle,
  infoCard: {
    margin: SPACING.medium,
    padding: SPACING.medium,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
  } as ViewStyle,
  infoTitle: {
    fontSize: FONT_SIZES.medium,
    fontWeight: '600' as any,
    color: COLORS.text,
    marginBottom: SPACING.medium,
  } as TextStyle,
  infoList: {
    gap: SPACING.small,
  } as ViewStyle,
  infoItem: {
    fontSize: FONT_SIZES.small,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginBottom: SPACING.small,
  } as TextStyle,
  boldText: {
    fontWeight: '600' as any,
    color: COLORS.text,
  } as TextStyle,
  demoCard: {
    margin: SPACING.medium,
    padding: SPACING.medium,
    backgroundColor: COLORS.primary + '05',
    borderColor: COLORS.primary,
    borderWidth: 1,
    borderRadius: BORDER_RADIUS.md,
  } as ViewStyle,
  demoTitle: {
    fontSize: FONT_SIZES.medium,
    fontWeight: '600' as any,
    color: COLORS.primary,
    marginBottom: SPACING.medium,
  } as TextStyle,
  demoText: {
    fontSize: FONT_SIZES.small,
    color: COLORS.text,
    marginBottom: SPACING.medium,
  } as TextStyle,
  demoSteps: {
    gap: SPACING.small,
  } as ViewStyle,
  stepText: {
    fontSize: FONT_SIZES.small,
    color: COLORS.textSecondary,
    lineHeight: 20,
  } as TextStyle,
  bottomSpacing: {
    height: SPACING.large,
  } as ViewStyle,
});
