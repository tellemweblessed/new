import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ScrollView} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS, TEXT_STYLES } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';
import { ussdTokenService } from '../services/ussdTokenService';
import { formatCurrency } from '../utils';

export default function USSDClaimScreen({ navigation }: any) {
  const { t } = useTranslation();
  const [tokenCode, setTokenCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleClaimToken = async () => {
    if (!tokenCode || tokenCode.length !== 6) {
      Alert.alert(t('common.error'), t('ussdClaim.invalidCode'));
      return;
    }

    setIsLoading(true);

    try {
      // Validate token first
      const validation = await ussdTokenService.validateTokenCode(tokenCode);

      if (!validation.valid) {
        Alert.alert(t('ussdClaim.invalidToken'), t('ussdClaim.tokenExpired'));
        return;
      }

      // Show confirmation
      Alert.alert(
        t('ussdClaim.confirmClaim'),
        `${t('ussdClaim.claimAmount')} ${formatCurrency(validation.amount!)}?`,
        [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('ussdClaim.claim'),
            onPress: async () => {
              const success = await ussdTokenService.claimToken(tokenCode, 'current_user', 'ussd');

              if (success) {
                Alert.alert(
                  t('common.success'),
                  `${t('ussdClaim.claimSuccess')} ${formatCurrency(validation.amount!)} ${t('ussdClaim.addedToWallet')}`,
                  [
                    {
                      text: t('common.ok'),
                      onPress: () => {
                        setTokenCode('');
                        navigation.goBack();
                      }
                    }
                  ]
                );
              } else {
                Alert.alert(t('common.error'), t('ussdClaim.claimFailed'));
              }
            }
          }
        ]
      );
    } catch (error) {
      Alert.alert(t('common.error'), t('ussdClaim.validationFailed'));
    } finally {
      setIsLoading(false);
    }
  };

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
        <Text style={[styles.title, TEXT_STYLES.bold]}>{t('ussdClaim.title')}</Text>
      </View>

      {/* Info Card */}
      <View style={styles.infoCard}>
        <Ionicons name="information-circle" size={24} color={COLORS.primary} />
        <View style={styles.infoText}>
          <Text style={[styles.infoTitle, TEXT_STYLES.semibold]}>{t('ussdClaim.howToClaim')}</Text>
          <Text style={styles.infoDescription}>
            {t('ussdClaim.instructions')}
          </Text>
        </View>
      </View>

      {/* Token Input */}
      <View style={styles.inputSection}>
        <Text style={[styles.label, TEXT_STYLES.medium]}>{t('ussdClaim.tokenCode')}</Text>
        <TextInput
          style={styles.tokenInput}
          value={tokenCode}
          onChangeText={(text) => setTokenCode(text.replace(/[^0-9]/g, '').substring(0, 6))}
          placeholder={t('ussdClaim.enterCode')}
          keyboardType="numeric"
          maxLength={6}
          autoFocus
        />
        <Text style={styles.helperText}>
          {tokenCode.length}/6 digits
        </Text>
      </View>

      {/* Claim Button */}
      <TouchableOpacity
        style={[
          styles.claimButton,
          (!tokenCode || tokenCode.length !== 6 || isLoading) && styles.claimButtonDisabled
        ]}
        onPress={handleClaimToken}
        disabled={!tokenCode || tokenCode.length !== 6 || isLoading}
      >
        <Text style={[
          styles.claimButtonText,
          (!tokenCode || tokenCode.length !== 6 || isLoading) && styles.claimButtonTextDisabled
        ]}>
          {isLoading ? t('ussdClaim.claiming') : t('ussdClaim.claimButton')}
        </Text>
      </TouchableOpacity>

      {/* Alternative Methods */}
      <View style={styles.alternativesSection}>
        <Text style={[styles.alternativesTitle, TEXT_STYLES.semibold]}>{t('ussdClaim.otherWays')}</Text>

        <TouchableOpacity style={styles.alternativeMethod}>
          <Ionicons name="call" size={20} color={COLORS.primary} />
          <View style={styles.alternativeText}>
            <Text style={[styles.alternativeTitle, TEXT_STYLES.medium]}>USSD</Text>
            <Text style={styles.alternativeDescription}>
              Dial *123*{tokenCode.length === 6 ? tokenCode : 'XXXXXX'}# on any network
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.alternativeMethod}>
          <Ionicons name="location" size={20} color={COLORS.primary} />
          <View style={styles.alternativeText}>
            <Text style={[styles.alternativeTitle, TEXT_STYLES.medium]}>Agent</Text>
            <Text style={styles.alternativeDescription}>
              Visit any ShashaPay agent with your ID
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Security Note */}
      <View style={styles.securityNote}>
        <Ionicons name="shield-checkmark" size={20} color={COLORS.success} />
        <Text style={styles.securityText}>
          All transactions are secured with bank-level encryption
        </Text>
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
    padding: SPACING.lg,
    paddingTop: SPACING.xl},
  backButton: {
    marginRight: SPACING.md},
  title: {
    fontSize: FONT_SIZES.xl,
    color: COLORS.gray900},
  infoCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.primary + '10',
    margin: SPACING.lg,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'flex-start'},
  infoText: {
    flex: 1,
    marginLeft: SPACING.sm},
  infoTitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.primary,
    marginBottom: SPACING.xs},
  infoDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray700,
    lineHeight: 20},
  inputSection: {
    padding: SPACING.lg},
  label: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray700,
    marginBottom: SPACING.sm},
  tokenInput: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    textAlign: 'center',
    letterSpacing: 8,
    ...SHADOWS.sm},
  helperText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray500,
    textAlign: 'center',
    marginTop: SPACING.sm},
  claimButton: {
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    margin: SPACING.lg,
    alignItems: 'center',
    ...SHADOWS.md},
  claimButtonDisabled: {
    backgroundColor: COLORS.gray300},
  claimButtonText: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.white},
  claimButtonTextDisabled: {
    color: COLORS.gray500},
  alternativesSection: {
    padding: SPACING.lg},
  alternativesTitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray900,
    marginBottom: SPACING.md},
  alternativeMethod: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.sm,
    ...SHADOWS.sm},
  alternativeText: {
    flex: 1,
    marginLeft: SPACING.sm},
  alternativeTitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray900,
    marginBottom: SPACING.xs},
  alternativeDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600},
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


