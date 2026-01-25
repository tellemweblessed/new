import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Alert,
  StyleSheet,
  KeyboardAvoidingView,
  Platform} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';

import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';
import GooglePlacesAutocomplete from '../components/GooglePlacesAutocomplete';
import { AgentAddress } from '../types';

interface AgentOnboardingData {
  name: string;
  phone: string;
  address: AgentAddress | null;
  services: string[];
}

export default function AgentOnboardingScreen() {
  const navigation = useNavigation();
  const { t } = useTranslation();

  const SERVICE_OPTIONS = [
    { id: 'topup', label: t('agentOnboarding.services.topup'), icon: 'phone-portrait-outline' },
    { id: 'cash_deposit', label: t('agentOnboarding.services.cashDeposit'), icon: 'cash-outline' },
    { id: 'cash_withdrawal', label: t('agentOnboarding.services.cashWithdrawal'), icon: 'card-outline' },
    { id: 'bill_payment', label: t('agentOnboarding.services.billPayment'), icon: 'receipt-outline' },
    { id: 'money_transfer', label: t('agentOnboarding.services.moneyTransfer'), icon: 'swap-horizontal-outline' },
  ];

  const [formData, setFormData] = useState<AgentOnboardingData>({
    name: '',
    phone: '',
    address: null,
    services: []});

  const [errors, setErrors] = useState<Partial<AgentOnboardingData>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAddressSelect = (address: AgentAddress) => {
    setFormData(prev => ({ ...prev, address }));
    setErrors(prev => ({ ...prev, address: undefined }));
  };

  const handleServiceToggle = (serviceId: string) => {
    setFormData(prev => ({
      ...prev,
      services: prev.services.includes(serviceId)
        ? prev.services.filter(id => id !== serviceId)
        : [...prev.services, serviceId]
    }));
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<AgentOnboardingData> = {};

    if (!formData.name.trim()) {
      newErrors.name = t('agentOnboarding.errors.nameRequired');
    }

    if (!formData.phone.trim()) {
      newErrors.phone = t('agentOnboarding.errors.phoneRequired');
    } else if (!/^\+?[\d\s\-\(\)]{10}$/.test(formData.phone.replace(/\s/g, ''))) {
      newErrors.phone = t('agentOnboarding.errors.phoneInvalid');
    }

    if (!formData.address) {
      newErrors.address = t('agentOnboarding.errors.addressRequired');
    }

    if (formData.services.length === 0) {
      newErrors.services = t('agentOnboarding.errors.servicesRequired');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      // Here you would typically send the data to your backend
      // For now, we'll just simulate the API call
      await new Promise(resolve => setTimeout(resolve, 2000));

      Alert.alert(
        t('agentOnboarding.successTitle'),
        t('agentOnboarding.successMessage'),
        [
          {
            text: t('common.ok'),
            onPress: () => navigation.goBack()
          }
        ]
      );
    } catch (error) {
      Alert.alert(t('common.error'), t('agentOnboarding.submitFailed'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color={COLORS.gray900} />
          </TouchableOpacity>
          <Text style={styles.title}>{t('agentOnboarding.title')}</Text>
          <Text style={styles.subtitle}>
            {t('agentOnboarding.subtitle')}
          </Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          {/* Name Input */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>{t('agentOnboarding.fullNameLabel')}</Text>
            <View style={[styles.inputContainer, errors.name && styles.inputError]}>
              <Ionicons name="person-outline" size={20} color={COLORS.gray400} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder={t('agentOnboarding.placeholders.fullName')}
                placeholderTextColor={COLORS.gray400}
                value={formData.name}
                onChangeText={(text) => {
                  setFormData(prev => ({ ...prev, name: text }));
                  setErrors(prev => ({ ...prev, name: undefined }));
                }}
                autoCapitalize="words"
                autoCorrect={false}
              />
            </View>
            {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}
          </View>

          {/* Phone Input */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>{t('agentOnboarding.phoneLabel')}</Text>
            <View style={[styles.inputContainer, errors.phone && styles.inputError]}>
              <Ionicons name="call-outline" size={20} color={COLORS.gray400} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder={t('agentOnboarding.placeholders.phone')}
                placeholderTextColor={COLORS.gray400}
                value={formData.phone}
                onChangeText={(text) => {
                  setFormData(prev => ({ ...prev, phone: text }));
                  setErrors(prev => ({ ...prev, phone: undefined }));
                }}
                keyboardType="phone-pad"
                autoCorrect={false}
              />
            </View>
            {errors.phone && <Text style={styles.errorText}>{errors.phone}</Text>}
          </View>

          {/* Address Input */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>{t('agentOnboarding.addressLabel')}</Text>
            <GooglePlacesAutocomplete
              placeholder={t('agentOnboarding.placeholders.address')}
              onAddressSelect={handleAddressSelect}
              initialValue={formData.address?.formatted_address || ''}
              error={typeof errors.address === 'string' ? errors.address : undefined}
            />
          </View>

          {/* Services Selection */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>{t('agentOnboarding.servicesOfferedLabel')}</Text>
            <Text style={styles.servicesSubtitle}>{t('agentOnboarding.servicesSubtitle')}</Text>

            <View style={styles.servicesGrid}>
              {SERVICE_OPTIONS.map((service) => (
                <TouchableOpacity
                  key={service.id}
                  style={[
                    styles.serviceOption,
                    formData.services.includes(service.id) && styles.serviceOptionSelected
                  ]}
                  onPress={() => handleServiceToggle(service.id)}
                >
                  <Ionicons
                    name={service.icon as any}
                    size={24}
                    color={formData.services.includes(service.id) ? COLORS.white : COLORS.primary}
                  />
                  <Text style={[
                    styles.serviceLabel,
                    formData.services.includes(service.id) && styles.serviceLabelSelected
                  ]}>
                    {service.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {errors.services && <Text style={styles.errorText}>{errors.services}</Text>}
          </View>
        </View>

        {/* Submit Button */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={isSubmitting}
          >
            <Text style={styles.submitButtonText}>
              {isSubmitting ? t('agentOnboarding.submitting') : t('agentOnboarding.submitRegistration')}
            </Text>
            {isSubmitting && (
              <Ionicons name="ellipsis-horizontal" size={20} color={COLORS.white} style={styles.submitIcon} />
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background},
  scrollView: {
    flex: 1},
  scrollContent: {
    flexGrow: 1,
    paddingBottom: SPACING.xl},
  header: {
    padding: SPACING.lg,
    paddingTop: SPACING.xl,
    backgroundColor: COLORS.white},
  backButton: {
    marginBottom: SPACING.md},
  title: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.gray900,
    marginBottom: SPACING.sm},
  subtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray600,
    lineHeight: 22},
  form: {
    padding: SPACING.lg},
  inputGroup: {
    marginBottom: SPACING.lg},
  label: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.gray900,
    marginBottom: SPACING.sm},
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.gray200,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.white,
    minHeight: 50,
    paddingHorizontal: SPACING.md},
  inputError: {
    borderColor: COLORS.error},
  inputIcon: {
    marginRight: SPACING.sm},
  input: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    color: COLORS.gray900},
  errorText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.error,
    marginTop: SPACING.xs},
  servicesSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600,
    marginBottom: SPACING.md},
  servicesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -SPACING.xs},
  serviceOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    margin: SPACING.xs,
    minWidth: '45%',
    flex: 1},
  serviceOptionSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary},
  serviceLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    marginLeft: SPACING.sm,
    flex: 1},
  serviceLabelSelected: {
    color: COLORS.white},
  footer: {
    padding: SPACING.lg,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray100},
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.lg,
    paddingVertical: SPACING.lg,
    paddingHorizontal: SPACING.xl},
  submitButtonDisabled: {
    opacity: 0.6},
  submitButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.white},
  submitIcon: {
    marginLeft: SPACING.sm}});


