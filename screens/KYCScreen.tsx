import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
  Dimensions,
  ImageBackground,
  Image,
  Modal,
  FlatList,
  Platform,
  StyleSheet} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { SPACING } from '../constants';
import { COUNTRIES } from '../constants/countries';
import { useTranslation } from 'react-i18next';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:4000/api/v1';

export default function KYCScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const { t } = useTranslation();

  const [step, setStep] = useState(1); // 1: Personal, 2: OTP, 3: Documents, 4: Selfie, 5: Review
  const [loading, setLoading] = useState(false);
  const [kycStatus, setKycStatus] = useState<string>('pending');
  const [showNationalityPicker, setShowNationalityPicker] = useState(false);
  const [showCountryOfIssuePicker, setShowCountryOfIssuePicker] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());

  // OTP states - NEW
  const [otpSent, setOtpSent] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpVerified, setOtpVerified] = useState(false);

  const [personalData, setPersonalData] = useState({
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    nationality: '',
    countryOfIssue: '',
    phoneNumber: '', // NEW: For OTP verification
  });

  const [documentData, setDocumentData] = useState({
    documentType: 'national_id', // national_id, passport, driver_license
    documentNumberType: 'id_number', // id_number, passport_number, license_number, other
    documentNumber: '',
    documentImage: null as any});

  const [selfieImage, setSelfieImage] = useState(null as any);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Risk-based decision states
  const [decisionResult, setDecisionResult] = useState<any>(null);
  const [verificationDecision, setVerificationDecision] = useState<'approved' | 'review' | 'rejected' | null>(null);
  const [showDecisionScreen, setShowDecisionScreen] = useState(false);

  useEffect(() => {
    loadUserData();
    checkKYCStatus();
  }, []);

  const loadUserData = async () => {
    try {
      const userData = await AsyncStorage.getItem('user');
      if (userData) {
        const user = JSON.parse(userData);
        console.log('Loading user data for KYC:', user);
        
        // Pre-fill the form with registered user data
        setPersonalData(prev => ({
          ...prev,
          firstName: user.first_name || user.firstName || '',
          lastName: user.last_name || user.lastName || ''}));
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const checkKYCStatus = async () => {
    try {
      const token = await AsyncStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/kyc/status`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`}});

      if (response.ok) {
        const data = await response.json();
        const status = data.data?.status || 'pending';
        setKycStatus(status);
        
        // ✅ ONE-TIME VERIFICATION: If already verified, redirect to home
        if (status === 'verified') {
          console.log('[KYC] User already verified - redirecting to home');
          Alert.alert(
            t('kyc.alreadyVerifiedTitle'),
            t('kyc.alreadyVerifiedMessage'),
            [
              {
                text: t('common.continue'),
                onPress: () => {
                  navigation.navigate('HomeStack' as never);
                }},
            ]
          );
          return;
        }
      }
      // Silently fail - allow form to continue even if status check fails
    } catch (error) {
      // Silently fail - don't block form with status check errors
    }
  };

  const pickImage = async (type: 'document' | 'selfie') => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'] as any,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8});

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const image = result.assets[0];
        if (type === 'document') {
          setDocumentData({ ...documentData, documentImage: image });
        } else {
          setSelfieImage(image);
        }
      }
    } catch (error) {
      Alert.alert(t('common.error'), t('kyc.errors.pickImageFailed'));
    }
  };

  // ✅ OTP VERIFICATION METHODS - NEW
  const requestOTP = async () => {
    if (!personalData.phoneNumber?.trim()) {
      Alert.alert(t('kyc.errors.phoneRequiredTitle'), t('kyc.errors.phoneRequiredMessage'));
      return;
    }

    setOtpLoading(true);
    try {
      const token = await AsyncStorage.getItem('authToken');
      const normalizedPhone = normalizePhoneNumber(personalData.phoneNumber);

      console.log('[OTP] Requesting OTP for:', normalizedPhone);
      const response = await fetch(`${API_BASE_URL}/otp/request`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'},
        body: JSON.stringify({
          phoneNumber: normalizedPhone,
          type: 'KYC_VERIFICATION'})});

      const data = await response.json();

      if (response.ok) {
        setOtpSent(true);
        Alert.alert(
          t('kyc.otpSentTitle'),
          t('kyc.otpSentMessage', { phone: personalData.phoneNumber })
        );
      } else {
        Alert.alert(t('common.error'), data.message || t('kyc.errors.sendOtpFailed'));
      }
    } catch (error) {
      Alert.alert(t('common.error'), error instanceof Error ? error.message : t('kyc.errors.sendOtpFailed'));
    } finally {
      setOtpLoading(false);
    }
  };

  const verifyOTP = async () => {
    if (!otpCode || otpCode.length !== 6) {
      Alert.alert(t('kyc.errors.invalidCodeTitle'), t('kyc.errors.invalidCodeMessage'));
      return;
    }

    setOtpLoading(true);
    try {
      const token = await AsyncStorage.getItem('authToken');
      const normalizedPhone = normalizePhoneNumber(personalData.phoneNumber);

      console.log('[OTP] Verifying OTP for:', normalizedPhone, 'code:', otpCode);
      const response = await fetch(`${API_BASE_URL}/otp/verify`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'},
        body: JSON.stringify({
          phoneNumber: normalizedPhone,
          code: otpCode})});

      const data = await response.json();

      if (response.ok && data.data?.verified) {
        setOtpVerified(true);
        await AsyncStorage.setItem('otpVerified', 'true');
        Alert.alert(t('common.success'), t('kyc.phoneVerifiedMessage'));
        setStep(3); // Move to document upload
      } else {
        Alert.alert(t('common.error'), data.message || t('kyc.errors.invalidOtp'));
      }
    } catch (error) {
      Alert.alert(t('common.error'), error instanceof Error ? error.message : t('kyc.errors.verifyOtpFailed'));
    } finally {
      setOtpLoading(false);
    }
  };

  const normalizePhoneNumber = (phone: string): string => {
    if (!phone) return '';
    let normalized = phone.replace(/[\s-]/g, '');
    if (normalized.startsWith('00263')) {
      normalized = '+263' + normalized.substring(5);
    } else if (normalized.startsWith('0263')) {
      normalized = '+' + normalized;
    } else if (normalized.startsWith('0')) {
      normalized = '+263' + normalized.substring(1);
    } else if (!normalized.startsWith('+')) {
      normalized = '+' + normalized;
    }
    return normalized;
  };

  const validateStep1 = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!personalData.firstName.trim()) newErrors.firstName = t('kyc.errors.firstNameRequired');
    if (!personalData.lastName.trim()) newErrors.lastName = t('kyc.errors.lastNameRequired');
    if (!personalData.phoneNumber.trim()) newErrors.phoneNumber = t('kyc.errors.phoneRequired');
    if (!personalData.dateOfBirth) newErrors.dateOfBirth = t('kyc.errors.dobRequired');
    if (!personalData.nationality) newErrors.nationality = t('kyc.errors.nationalityRequired');
    if (!personalData.countryOfIssue) newErrors.countryOfIssue = t('kyc.errors.countryOfIssueRequired');

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep2 = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!documentData.documentNumberType.trim()) {
      newErrors.documentNumberType = t('kyc.errors.documentNumberTypeRequired');
    }
    if (!documentData.documentNumber.trim()) {
      newErrors.documentNumber = t('kyc.errors.documentNumberRequired');
    }
    if (!documentData.documentImage) {
      newErrors.documentImage = t('kyc.errors.documentImageRequired');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep3 = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!selfieImage) {
      newErrors.selfie = t('kyc.errors.selfieRequired');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (step === 1 && validateStep1()) {
      setStep(2); // Move to OTP verification
      setErrors({});
    } else if (step === 2) {
      // OTP step - no validation needed here, verified via verifyOTP button
      // Step moves to 3 after successful OTP verification
    } else if (step === 3 && validateStep2()) {
      setStep(4);
      setErrors({});
    } else if (step === 4 && validateStep3()) {
      setStep(5);
      setErrors({});
    }
  };

  const handlePrevious = () => {
    if (step > 1) {
      setStep(step - 1);
      setErrors({});
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('authToken');
      const formData = new FormData();

      // Add personal data
      formData.append('firstName', personalData.firstName);
      formData.append('lastName', personalData.lastName);
      formData.append('dateOfBirth', personalData.dateOfBirth);
      formData.append('nationality', personalData.nationality);
      formData.append('countryOfIssue', personalData.countryOfIssue);

      // Add document data
      formData.append('documentType', documentData.documentType);
      formData.append('documentNumberType', documentData.documentNumberType);
      formData.append('documentNumber', documentData.documentNumber);

      if (documentData.documentImage) {
        formData.append('documentImage', {
          uri: documentData.documentImage.uri,
          type: 'image/jpeg',
          name: `document_${Date.now()}.jpg`} as any);
      }

      // Add selfie
      if (selfieImage) {
        formData.append('selfieImage', {
          uri: selfieImage.uri,
          type: 'image/jpeg',
          name: `selfie_${Date.now()}.jpg`} as any);
      }

      const response = await fetch(`${API_BASE_URL}/kyc/submit`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`},
        body: formData});

      const data = await response.json();

      // Handle risk-based decision response
      if (response.ok) {
        const decision = data.data?.decision;
        
        // Store decision result for display
        setDecisionResult(decision);
        
        // Determine verification status based on auto_decision
        const autoDecision = decision?.recommendation || 'review';
        setVerificationDecision(autoDecision === 'approved' ? 'approved' : autoDecision === 'rejected' ? 'rejected' : 'review');
        
        // Save to storage based on decision
        if (autoDecision === 'approved') {
          // Auto-approved: user's account is verified immediately
          await AsyncStorage.setItem('kycStatus', 'verified');
          await AsyncStorage.setItem('userVerified', 'true');
        } else if (autoDecision === 'rejected') {
          // Rejected: mark for rejection screen
          await AsyncStorage.setItem('kycStatus', 'rejected');
          await AsyncStorage.setItem('rejectionReason', data.data?.rejectionReason || 'Your KYC submission could not be verified.');
        } else {
          // Under review: pending manual review
          await AsyncStorage.setItem('kycStatus', 'pending');
          await AsyncStorage.setItem('verificationPending', 'true');
        }
        
        // Show decision screen
        setShowDecisionScreen(true);
      } else if (response.status === 403) {
        // ✅ ONE-TIME VERIFICATION: User already verified
        Alert.alert(
          t('kyc.alreadyVerifiedTitle'),
          t('kyc.alreadyVerifiedMessage'),
          [
            {
              text: t('kyc.goToHome'),
              onPress: () => {
                navigation.navigate('HomeStack' as never);
              }},
          ]
        );
      } else if (response.status === 400) {
        // Validation error - show and allow retry
        throw new Error(data.message || t('kyc.errors.checkInfoAndTryAgain'));
      } else {
        throw new Error(data.message || t('kyc.errors.submissionFailed'));
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : t('kyc.errors.submissionFailed');
      // Allow skipping on error
      Alert.alert(t('kyc.submissionTitle'), t('kyc.submissionErrorContinue', { message: errorMessage }), [
        {
          text: t('common.continue'),
          onPress: async () => {
            await AsyncStorage.setItem('kycStatus', 'pending');
            // Keep token for pending verification screen but allow app access
            await AsyncStorage.setItem('verificationPending', 'true');
            navigation.navigate('HomeStack' as never);
          }},
      ]);
    } finally {
      setLoading(false);
    }
  };

  const renderStep1 = () => (
    <>
      <View style={styles.stepContainer}>
        <Text style={[styles.stepTitle, { color: colors.textPrimary }]}>{t('kyc.steps.personalTitle')}</Text>

        <View>
          <Text style={[styles.label, { color: colors.textPrimary }]}>{t('kyc.fields.firstName')}</Text>
          <View style={[styles.input, { borderColor: colors.border }]}>
            <Ionicons name="person" size={18} color={colors.primary} />
            <TextInput
              style={[styles.inputText, { color: colors.textPrimary }]}
              placeholder={t('kyc.placeholders.firstName')}
              placeholderTextColor={colors.textSecondary}
              value={personalData.firstName}
              onChangeText={(text) => setPersonalData({ ...personalData, firstName: text })}
            />
          </View>
          {errors.firstName && <Text style={styles.errorText}>{errors.firstName}</Text>}
        </View>

        <View style={{ marginTop: SPACING.md }}>
          <Text style={[styles.label, { color: colors.textPrimary }]}>{t('kyc.fields.lastName')}</Text>
          <View style={[styles.input, { borderColor: colors.border }]}>
            <Ionicons name="person" size={18} color={colors.primary} />
            <TextInput
              style={[styles.inputText, { color: colors.textPrimary }]}
              placeholder={t('kyc.placeholders.lastName')}
              placeholderTextColor={colors.textSecondary}
              value={personalData.lastName}
              onChangeText={(text) => setPersonalData({ ...personalData, lastName: text })}
            />
          </View>
          {errors.lastName && <Text style={styles.errorText}>{errors.lastName}</Text>}
        </View>

        <View style={{ marginTop: SPACING.md }}>
          <Text style={[styles.label, { color: colors.textPrimary }]}>{t('kyc.fields.phoneNumber')}</Text>
          <View style={[styles.input, { borderColor: colors.border }]}>
            <Ionicons name="call" size={18} color={colors.primary} />
            <TextInput
              style={[styles.inputText, { color: colors.textPrimary }]}
              placeholder={t('kyc.placeholders.phoneNumber')}
              placeholderTextColor={colors.textSecondary}
              value={personalData.phoneNumber}
              onChangeText={(text) => setPersonalData({ ...personalData, phoneNumber: text })}
              keyboardType="phone-pad"
            />
          </View>
          {errors.phoneNumber && <Text style={styles.errorText}>{errors.phoneNumber}</Text>}
        </View>

        <View style={{ marginTop: SPACING.md }}>
          <Text style={[styles.label, { color: colors.textPrimary }]}>{t('kyc.fields.dateOfBirth')}</Text>
          <TouchableOpacity
            style={[styles.input, { borderColor: colors.border }]}
            onPress={() => {
              if (personalData.dateOfBirth) {
                const dateParts = personalData.dateOfBirth.split('-');
                if (dateParts.length === 3) {
                  setSelectedDate(new Date(parseInt(dateParts[0]), parseInt(dateParts[1]) - 1, parseInt(dateParts[2])));
                }
              }
              setShowDatePicker(true);
            }}
          >
            <Ionicons name="calendar" size={18} color={colors.primary} />
            <Text style={[styles.inputText, { color: personalData.dateOfBirth ? colors.textPrimary : colors.textSecondary }]}>
              {personalData.dateOfBirth || t('kyc.placeholders.dateOfBirth')}
            </Text>
            <Ionicons name="chevron-down" size={18} color={colors.textSecondary} style={{ marginLeft: 'auto' }} />
          </TouchableOpacity>
          {errors.dateOfBirth && <Text style={styles.errorText}>{errors.dateOfBirth}</Text>}
        </View>

        <View style={{ marginTop: SPACING.md }}>
          <Text style={[styles.label, { color: colors.textPrimary }]}>{t('kyc.fields.nationality')}</Text>
          <TouchableOpacity
            style={[styles.input, { borderColor: colors.border }]}
            onPress={() => setShowNationalityPicker(true)}
          >
            <Ionicons name="flag" size={18} color={colors.primary} />
            <Text style={[styles.inputText, { color: personalData.nationality ? colors.textPrimary : colors.textSecondary }]}>
              {personalData.nationality || t('kyc.placeholders.nationality')}
            </Text>
            <Ionicons name="chevron-down" size={18} color={colors.textSecondary} style={{ marginLeft: 'auto' }} />
          </TouchableOpacity>
          {errors.nationality && <Text style={styles.errorText}>{errors.nationality}</Text>}
        </View>

        <View style={{ marginTop: SPACING.md }}>
          <Text style={[styles.label, { color: colors.textPrimary }]}>{t('kyc.fields.countryOfIssue')}</Text>
          <TouchableOpacity
            style={[styles.input, { borderColor: colors.border }]}
            onPress={() => setShowCountryOfIssuePicker(true)}
          >
            <Ionicons name="map" size={18} color={colors.primary} />
            <Text style={[styles.inputText, { color: personalData.countryOfIssue ? colors.textPrimary : colors.textSecondary }]}>
              {personalData.countryOfIssue || t('kyc.placeholders.countryOfIssue')}
            </Text>
            <Ionicons name="chevron-down" size={18} color={colors.textSecondary} style={{ marginLeft: 'auto' }} />
          </TouchableOpacity>
          {errors.countryOfIssue && <Text style={styles.errorText}>{errors.countryOfIssue}</Text>}
        </View>
      </View>
    </>
  );

  // ✅ NEW: OTP Verification Screen
  const renderStepOTP = () => (
    <>
      <View style={styles.stepContainer}>
        <Text style={[styles.stepTitle, { color: colors.textPrimary }]}>{t('kyc.steps.otpTitle')}</Text>
        <Text style={[styles.stepDescription, { color: colors.textSecondary }]}>
          {t('kyc.otpDescription', { phone: personalData.phoneNumber || t('kyc.yourPhone') })}
        </Text>

        {!otpSent ? (
          <>
            <TouchableOpacity
              style={[styles.button, { backgroundColor: colors.primary, marginTop: SPACING.lg }]}
              onPress={requestOTP}
              disabled={otpLoading || !personalData.phoneNumber}
            >
              {otpLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>{t('kyc.sendVerificationCode')}</Text>
              )}
            </TouchableOpacity>
          </>
        ) : (
          <>
            <View style={[styles.input, { borderColor: colors.border, marginTop: SPACING.lg }]}>
              <Ionicons name="key" size={18} color={colors.primary} />
              <TextInput
                style={[styles.inputText, { color: colors.textPrimary }]}
                placeholder={t('kyc.placeholders.otpCode')}
                placeholderTextColor={colors.textSecondary}
                value={otpCode}
                onChangeText={setOtpCode}
                keyboardType="number-pad"
                maxLength={6}
              />
            </View>

            <TouchableOpacity
              style={[styles.button, { backgroundColor: colors.primary, marginTop: SPACING.lg }]}
              onPress={verifyOTP}
              disabled={otpLoading || otpCode.length !== 6}
            >
              {otpLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>{t('kyc.verifyCode')}</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity onPress={requestOTP} disabled={otpLoading}>
              <Text style={[{ color: colors.primary, textAlign: 'center', marginTop: SPACING.md, fontSize: 14 }]}>
                {t('kyc.resendCode')}
              </Text>
            </TouchableOpacity>

            {otpVerified && (
              <TouchableOpacity
                style={[styles.button, { backgroundColor: colors.success, marginTop: SPACING.lg }]}
                onPress={() => setStep(3)}
              >
                <Text style={styles.buttonText}>{t('kyc.continueToDocuments')}</Text>
              </TouchableOpacity>
            )}
          </>
        )}
      </View>
    </>
  );

  const renderStep2 = () => (
    <>
      <View style={styles.stepContainer}>
        <Text style={[styles.stepTitle, { color: colors.textPrimary }]}>{t('kyc.steps.documentsTitle')}</Text>

        <View>
          <Text style={[styles.label, { color: colors.textPrimary }]}>{t('kyc.fields.documentType')}</Text>
          <View style={styles.pickerContainer}>
            {['national_id', 'passport', 'driver_license'].map((type) => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.docTypeButton,
                  { 
                    backgroundColor: documentData.documentType === type ? colors.primary : colors.surface,
                    borderColor: colors.border}
                ]}
                onPress={() => setDocumentData({ ...documentData, documentType: type })}
              >
                <Text style={[styles.docTypeText, { color: documentData.documentType === type ? '#fff' : colors.textPrimary }]}>
                  {type === 'national_id'
                    ? t('kyc.documentTypes.nationalId')
                    : type === 'passport'
                      ? t('kyc.documentTypes.passport')
                      : t('kyc.documentTypes.driversLicense')}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={{ marginTop: SPACING.lg }}>
          <Text style={[styles.label, { color: colors.textPrimary }]}>{t('kyc.fields.documentNumberType')}</Text>
          <View style={styles.pickerContainer}>
            {['id_number', 'passport_number', 'license_number', 'other'].map((type) => {
              const labels: Record<string, string> = {
                id_number: t('kyc.documentNumberTypes.idNo'),
                passport_number: t('kyc.documentNumberTypes.passport'),
                license_number: t('kyc.documentNumberTypes.license'),
                other: t('kyc.documentNumberTypes.other')};
              return (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.docTypeButton,
                    {
                      backgroundColor:
                        documentData.documentNumberType === type ? colors.primary : colors.surface,
                      borderColor: colors.border},
                  ]}
                  onPress={() => setDocumentData({ ...documentData, documentNumberType: type })}
                >
                  <Text
                    style={[
                      styles.docTypeText,
                      {
                        color:
                          documentData.documentNumberType === type ? '#fff' : colors.textPrimary},
                    ]}
                  >
                    {labels[type]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {errors.documentNumberType && (
            <Text style={styles.errorText}>{errors.documentNumberType}</Text>
          )}
        </View>

        <View style={{ marginTop: SPACING.lg }}>
          <Text style={[styles.label, { color: colors.textPrimary }]}>{t('kyc.fields.documentNumber')}</Text>
          <View style={[styles.input, { borderColor: colors.border }]}>
            <Ionicons name="document-text" size={18} color={colors.primary} />
            <TextInput
              style={[styles.inputText, { color: colors.textPrimary }]}
              placeholder={t('kyc.placeholders.documentNumber')}
              placeholderTextColor={colors.textSecondary}
              value={documentData.documentNumber}
              onChangeText={(text) => setDocumentData({ ...documentData, documentNumber: text })}
            />
          </View>
          {errors.documentNumber && <Text style={styles.errorText}>{errors.documentNumber}</Text>}
        </View>

        <View style={{ marginTop: SPACING.lg }}>
          <Text style={[styles.label, { color: colors.textPrimary, marginBottom: SPACING.md }]}>{t('kyc.fields.documentImage')}</Text>
          {documentData.documentImage ? (
            <View style={[styles.imagePreview, { borderColor: colors.border }]}>
              <Image
                source={{ uri: documentData.documentImage.uri }}
                style={{ width: '100%', height: 200, borderRadius: 8 }}
              />
              <TouchableOpacity
                style={[styles.changeImageButton, { backgroundColor: colors.primary }]}
                onPress={() => pickImage('document')}
              >
                <Ionicons name="camera" size={16} color="#fff" />
                <Text style={styles.changeImageText}>{t('kyc.changeImage')}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.uploadBox, { borderColor: colors.primary, backgroundColor: colors.surface }]}
              onPress={() => pickImage('document')}
            >
              <Ionicons name="cloud-upload" size={32} color={colors.primary} />
              <Text style={[styles.uploadText, { color: colors.textPrimary }]}>{t('kyc.uploadDocument')}</Text>
            </TouchableOpacity>
          )}
          {errors.documentImage && <Text style={styles.errorText}>{errors.documentImage}</Text>}
        </View>
      </View>
    </>
  );

  const renderStep3 = () => (
    <>
      <View style={styles.stepContainer}>
        <Text style={[styles.stepTitle, { color: colors.textPrimary }]}>{t('kyc.steps.selfieTitle')}</Text>
        <Text style={[{ color: colors.textSecondary, marginBottom: SPACING.lg, fontSize: 13 }]}>
          {t('kyc.selfieSubtitle')}
        </Text>

        {selfieImage ? (
          <View style={[styles.imagePreview, { borderColor: colors.border }]}>
            <Image
              source={{ uri: selfieImage.uri }}
              style={{ width: '100%', height: 250, borderRadius: 8 }}
            />
            <TouchableOpacity
              style={[styles.changeImageButton, { backgroundColor: colors.primary }]}
              onPress={() => pickImage('selfie')}
            >
              <Ionicons name="camera" size={16} color="#fff" />
              <Text style={styles.changeImageText}>{t('kyc.retakeSelfie')}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            style={[styles.uploadBox, { borderColor: colors.primary, backgroundColor: colors.surface }]}
            onPress={() => pickImage('selfie')}
          >
            <Ionicons name="cloud-upload" size={32} color={colors.primary} />
            <Text style={[styles.uploadText, { color: colors.textPrimary }]}>{t('kyc.takeSelfie')}</Text>
          </TouchableOpacity>
        )}
        {errors.selfie && <Text style={styles.errorText}>{errors.selfie}</Text>}
      </View>
    </>
  );

  const renderDecisionScreen = () => {
    if (verificationDecision === 'approved') {
      return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
          <View style={[styles.successContainer, { paddingTop: SPACING.xl * 2 }]}>
            <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: '#D1FAE5', justifyContent: 'center', alignItems: 'center', marginBottom: SPACING.lg }}>
              <Ionicons name="checkmark-circle" size={60} color="#10B981" />
            </View>
            <Text style={[styles.successTitle, { color: colors.textPrimary }]}>{t('kyc.decision.approvedTitle')}</Text>
            <Text style={[styles.successSubtitle, { color: colors.textSecondary }]}>
              {t('kyc.decision.approvedSubtitle')}
            </Text>
            {decisionResult?.riskScore !== undefined && (
              <View style={[{ backgroundColor: colors.surface, padding: SPACING.md, borderRadius: 12, marginTop: SPACING.lg, width: '100%' }]}>
                <Text style={[{ color: colors.textSecondary, fontSize: 12 }]}>{t('kyc.decision.riskAssessment')}</Text>
                <Text style={[{ color: '#10B981', fontSize: 20, fontWeight: '700' as const, marginTop: SPACING.xs }]}>
                  {t('kyc.decision.lowRisk', { score: decisionResult.riskScore })}
                </Text>
                <Text style={[{ color: colors.textSecondary, fontSize: 12, marginTop: SPACING.sm }]}>{decisionResult.riskLevel}</Text>
              </View>
            )}
            <TouchableOpacity
              style={[styles.button, { backgroundColor: '#10B981', marginTop: SPACING.xl }]}
              onPress={() => {
                // Navigate to home after approval
                navigation.reset({
                  index: 0,
                  routes: [{ name: 'Home' as any }]});
              }}
            >
              <Text style={styles.buttonText}>{t('kyc.decision.continueToApp')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    if (verificationDecision === 'rejected') {
      return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
          <View style={[styles.successContainer, { paddingTop: SPACING.xl * 2 }]}>
            <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: '#FEE2E2', justifyContent: 'center', alignItems: 'center', marginBottom: SPACING.lg }}>
              <Ionicons name="close-circle" size={60} color="#EF4444" />
            </View>
            <Text style={[styles.successTitle, { color: '#EF4444' }]}>{t('kyc.decision.rejectedTitle')}</Text>
            <Text style={[styles.successSubtitle, { color: colors.textSecondary }]}>
              {t('kyc.decision.rejectedSubtitle')}
            </Text>
            {decisionResult?.factors && decisionResult.factors.length > 0 && (
              <View style={[{ backgroundColor: colors.surface, padding: SPACING.md, borderRadius: 12, marginTop: SPACING.lg, width: '100%' }]}>
                <Text style={[{ color: colors.textPrimary, fontSize: 12, fontWeight: '600' as const, marginBottom: SPACING.md }]}>{t('kyc.decision.reasons')}</Text>
                {decisionResult.factors.map((factor: any, idx: number) => (
                  <View key={idx} style={{ marginBottom: SPACING.sm }}>
                    <Text style={[{ color: colors.textSecondary, fontSize: 11 }]}>• {factor.message}</Text>
                  </View>
                ))}
              </View>
            )}
            <TouchableOpacity
              style={[styles.button, { backgroundColor: colors.primary, marginTop: SPACING.xl }]}
              onPress={() => {
                // Allow retry
                setStep(1);
                setShowDecisionScreen(false);
                setVerificationDecision(null);
                setDecisionResult(null);
              }}
            >
              <Text style={styles.buttonText}>{t('kyc.decision.tryAgain')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, { backgroundColor: colors.surface, marginTop: SPACING.md, borderWidth: 1, borderColor: colors.border }]}
              onPress={async () => {
                // Contact support
                Alert.alert(t('kyc.decision.supportTitle'), t('kyc.decision.supportMessage'));
              }}
            >
              <Text style={[styles.buttonText, { color: colors.primary }]}>{t('kyc.decision.contactSupport')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    if (verificationDecision === 'review') {
      return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
          <View style={[styles.successContainer, { paddingTop: SPACING.xl * 2 }]}>
            <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: '#FEF3C7', justifyContent: 'center', alignItems: 'center', marginBottom: SPACING.lg }}>
              <Ionicons name="time" size={60} color="#F59E0B" />
            </View>
            <Text style={[styles.successTitle, { color: colors.textPrimary }]}>{t('kyc.decision.underReviewTitle')}</Text>
            <Text style={[styles.successSubtitle, { color: colors.textSecondary }]}>
              {t('kyc.decision.underReviewSubtitle')}
            </Text>
            {decisionResult?.riskScore !== undefined && (
              <View style={[{ backgroundColor: colors.surface, padding: SPACING.md, borderRadius: 12, marginTop: SPACING.lg, width: '100%' }]}>
                <Text style={[{ color: colors.textSecondary, fontSize: 12 }]}>{t('kyc.decision.riskAssessment')}</Text>
                <Text style={[{ color: '#F59E0B', fontSize: 20, fontWeight: '700' as const, marginTop: SPACING.xs }]}>
                  {t('kyc.decision.riskWithScore', { risk: decisionResult.riskLevel || t('kyc.decision.mediumRisk'), score: decisionResult.riskScore })}
                </Text>
                {decisionResult.factors && decisionResult.factors.length > 0 && (
                  <View style={{ marginTop: SPACING.md }}>
                    <Text style={[{ color: colors.textSecondary, fontSize: 11, marginBottom: SPACING.sm }]}>{t('kyc.decision.factorsUnderReview')}</Text>
                    {decisionResult.factors.slice(0, 3).map((factor: any, idx: number) => (
                      <Text key={idx} style={[{ color: colors.textSecondary, fontSize: 10, marginBottom: SPACING.xs }]}>• {factor.message}</Text>
                    ))}
                  </View>
                )}
              </View>
            )}
            <View style={[{ backgroundColor: '#F0F9FF', padding: SPACING.md, borderRadius: 12, marginTop: SPACING.lg, width: '100%', borderLeftWidth: 4, borderLeftColor: '#0EA5E9' }]}>
              <Text style={[{ color: '#0EA5E9', fontSize: 12, fontWeight: '600' as const }]}>{t('kyc.decision.typicalReviewTime')}</Text>
              <Text style={[{ color: '#0EA5E9', fontSize: 13, marginTop: SPACING.xs }]}>{t('kyc.decision.reviewTimeValue')}</Text>
            </View>
            <TouchableOpacity
              style={[styles.button, { backgroundColor: colors.primary, marginTop: SPACING.xl }]}
              onPress={() => {
                // Continue to app with limited access
                navigation.reset({
                  index: 0,
                  routes: [{ name: 'Home' as any }]});
              }}
            >
              <Text style={styles.buttonText}>{t('kyc.decision.continueLimited')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    return null;
  };

  const renderStep4 = () => (
    <>
      <View style={styles.stepContainer}>
        <Text style={[styles.stepTitle, { color: colors.textPrimary }]}>{t('kyc.steps.reviewTitle')}</Text>
        
        <View style={[styles.reviewBox, { backgroundColor: colors.surface }]}>
          <Text style={[{ fontSize: 16, fontWeight: '600' as const, color: colors.textPrimary, marginBottom: SPACING.lg }]}>{t('kyc.review.personalInfo')}</Text>
          <View style={styles.reviewItem}>
            <Text style={[{ color: colors.textSecondary, fontSize: 12 }]}>{t('kyc.review.fullName')}</Text>
            <Text style={[{ color: colors.textPrimary, fontSize: 14, fontWeight: '500' as const }]}>
              {personalData.firstName} {personalData.lastName}
            </Text>
          </View>
          <View style={styles.reviewItem}>
            <Text style={[{ color: colors.textSecondary, fontSize: 12 }]}>{t('kyc.review.dateOfBirth')}</Text>
            <Text style={[{ color: colors.textPrimary, fontSize: 14, fontWeight: '500' as const }]}>
              {personalData.dateOfBirth}
            </Text>
          </View>
          <View style={styles.reviewItem}>
            <Text style={[{ color: colors.textSecondary, fontSize: 12 }]}>{t('kyc.review.nationality')}</Text>
            <Text style={[{ color: colors.textPrimary, fontSize: 14, fontWeight: '500' as const }]}>
              {personalData.nationality}
            </Text>
          </View>

          <Text style={[{ fontSize: 16, fontWeight: '600' as const, color: colors.textPrimary, marginTop: SPACING.lg, marginBottom: SPACING.md }]}>{t('kyc.review.document')}</Text>
          <View style={styles.reviewItem}>
            <Text style={[{ color: colors.textSecondary, fontSize: 12 }]}>{t('kyc.review.type')}</Text>
            <Text style={[{ color: colors.textPrimary, fontSize: 14, fontWeight: '500' as const }]}>
              {documentData.documentType === 'national_id'
                ? t('kyc.documentTypes.nationalId')
                : documentData.documentType === 'passport'
                  ? t('kyc.documentTypes.passport')
                  : t('kyc.documentTypes.driversLicense')}
            </Text>
          </View>
          <View style={styles.reviewItem}>
            <Text style={[{ color: colors.textSecondary, fontSize: 12 }]}>{t('kyc.review.numberType')}</Text>
            <Text style={[{ color: colors.textPrimary, fontSize: 14, fontWeight: '500' as const }]}>
              {documentData.documentNumberType === 'id_number'
                ? t('kyc.documentNumberTypes.idNo')
                : documentData.documentNumberType === 'passport_number'
                  ? t('kyc.documentNumberTypes.passport')
                  : documentData.documentNumberType === 'license_number'
                    ? t('kyc.documentNumberTypes.license')
                    : t('kyc.documentNumberTypes.other')}
            </Text>
          </View>
          <View style={styles.reviewItem}>
            <Text style={[{ color: colors.textSecondary, fontSize: 12 }]}>{t('kyc.review.number')}</Text>
            <Text style={[{ color: colors.textPrimary, fontSize: 14, fontWeight: '500' as const }]}>
              {documentData.documentNumber}
            </Text>
          </View>
        </View>

        <View style={[styles.infoBox, { backgroundColor: '#EFF6FF' }]}>
          <Ionicons name="information-circle" size={20} color="#0EA5E9" />
          <Text style={[{ color: '#0EA5E9', marginLeft: SPACING.md, flex: 1, fontSize: 12 }]}>
            {t('kyc.review.privacyNote')}
          </Text>
        </View>
      </View>
    </>
  );

  // Show decision screen after submission
  if (showDecisionScreen && verificationDecision) {
    return renderDecisionScreen();
  }

  if (kycStatus === 'approved') {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.successContainer, { paddingTop: SPACING.xl * 2 }]}>
          <Ionicons name="checkmark-circle" size={80} color="#10B981" />
          <Text style={[styles.successTitle, { color: colors.textPrimary }]}>{t('kyc.verifiedTitle')}</Text>
          <Text style={[styles.successSubtitle, { color: colors.textSecondary }]}>
            {t('kyc.verifiedSubtitle')}
          </Text>
          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.primary, marginTop: SPACING.xl }]}
            onPress={async () => {
              await AsyncStorage.setItem('kycStatus', 'submitted');
              await AsyncStorage.removeItem('authToken');
              await AsyncStorage.removeItem('user');
              // AppContent will detect no token and show LoginStack
            }}
          >
            <Text style={styles.buttonText}>{t('kyc.goToLogin')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView style={styles.content}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{t('kyc.completeTitle')}</Text>
          <View style={styles.progressBar}>
            {[1, 2, 3, 4, 5].map((s) => (
              <View
                key={s}
                style={[
                  styles.progressSegment,
                  {
                    backgroundColor: s <= step ? colors.primary : colors.surface},
                ]}
              />
            ))}
          </View>
          <Text style={[styles.stepIndicator, { color: colors.textSecondary }]}>
            {t('kyc.stepIndicator', { step })}
          </Text>
        </View>

        {step === 1 && renderStep1()}
        {step === 2 && renderStepOTP()}
        {step === 3 && renderStep2()}
        {step === 4 && renderStep3()}
        {step === 5 && renderStep4()}
      </ScrollView>

      <View style={[styles.footer, { borderTopColor: colors.border }]}>
        {step > 1 && (
          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }]}
            onPress={handlePrevious}
            disabled={loading}
          >
            <Text style={[styles.buttonText, { color: colors.primary }]}>{t('common.back')}</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[styles.button, { backgroundColor: colors.primary, flex: step > 1 ? 1 : 0, marginLeft: step > 1 ? SPACING.md : 0 }]}
          onPress={step === 4 ? handleSubmit : handleNext}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>{step === 4 ? t('kyc.submitKyc') : t('common.next')}</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Date of Birth Picker Modal */}
      <Modal
        visible={showDatePicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowDatePicker(false)}
      >
        <View style={[{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' }]}>
          <View style={[styles.datePickerContainer, { backgroundColor: colors.background }]}>
            <View style={[styles.datePickerHeader, { borderBottomColor: colors.border }]}>
              <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                <Text style={[{ fontSize: 16, fontWeight: '600' as const, color: colors.primary }]}>{t('common.cancel')}</Text>
              </TouchableOpacity>
              <Text style={[{ fontSize: 18, fontWeight: '700' as const, color: colors.textPrimary }]}>{t('kyc.selectDateOfBirth')}</Text>
              <TouchableOpacity
                onPress={() => {
                  const year = selectedDate.getFullYear();
                  const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
                  const day = String(selectedDate.getDate()).padStart(2, '0');
                  setPersonalData({ ...personalData, dateOfBirth: `${year}-${month}-${day}` });
                  setShowDatePicker(false);
                }}
              >
                <Text style={[{ fontSize: 16, fontWeight: '600' as const, color: colors.primary }]}>{t('common.done')}</Text>
              </TouchableOpacity>
            </View>
            <View style={{ padding: SPACING.lg }}>
              <Text style={[{ color: colors.textPrimary, marginBottom: SPACING.md, fontWeight: '600' as const }]}>{t('kyc.enterDateFormat')}</Text>
              <TextInput
                style={[styles.input, { borderColor: colors.border, color: colors.textPrimary }]}
                placeholder={t('kyc.placeholders.dateInput')}
                placeholderTextColor={colors.textSecondary}
                value={personalData.dateOfBirth}
                onChangeText={(text) => {
                  setPersonalData({ ...personalData, dateOfBirth: text });
                  // Try to parse and set selected date if valid
                  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
                    const parts = text.split('-');
                    try {
                      setSelectedDate(new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2])));
                    } catch (e) {
                      // Invalid date
                    }
                  }
                }}
              />
              <Text style={[{ color: colors.textSecondary, fontSize: 12, marginTop: SPACING.sm }]}>
                {t('kyc.dateExample')}
              </Text>
            </View>
          </View>
        </View>
      </Modal>

      {/* Nationality Picker Modal */}
      <Modal
        visible={showNationalityPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowNationalityPicker(false)}
      >
        <View style={[{ flex: 1, backgroundColor: colors.background }]}>
          <View style={[styles.pickerHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.pickerTitle, { color: colors.textPrimary }]}>{t('kyc.selectNationality')}</Text>
            <TouchableOpacity onPress={() => setShowNationalityPicker(false)}>
              <Ionicons name="close" size={24} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
          <FlatList
            data={COUNTRIES}
            keyExtractor={(item) => item.code}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[styles.countryItem, { borderBottomColor: colors.border }]}
                onPress={() => {
                  setPersonalData({ ...personalData, nationality: `${item.flag} ${item.name}` });
                  setShowNationalityPicker(false);
                }}
              >
                <Text style={[styles.countryItemText, { color: colors.textPrimary }]}>
                  {item.flag} {item.name}
                </Text>
              </TouchableOpacity>
            )}
          />
        </View>
      </Modal>

      {/* Country of Issue Picker Modal */}
      <Modal
        visible={showCountryOfIssuePicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCountryOfIssuePicker(false)}
      >
        <View style={[{ flex: 1, backgroundColor: colors.background }]}>
          <View style={[styles.pickerHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.pickerTitle, { color: colors.textPrimary }]}>{t('kyc.selectCountryOfIssue')}</Text>
            <TouchableOpacity onPress={() => setShowCountryOfIssuePicker(false)}>
              <Ionicons name="close" size={24} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
          <FlatList
            data={COUNTRIES}
            keyExtractor={(item) => item.code}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[styles.countryItem, { borderBottomColor: colors.border }]}
                onPress={() => {
                  setPersonalData({ ...personalData, countryOfIssue: `${item.flag} ${item.name}` });
                  setShowCountryOfIssuePicker(false);
                }}
              >
                <Text style={[styles.countryItemText, { color: colors.textPrimary }]}>
                  {item.flag} {item.name}
                </Text>
              </TouchableOpacity>
            )}
          />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1},
  content: {
    flex: 1,
    padding: SPACING.lg},
  header: {
    marginBottom: SPACING.xl},
  title: {
    fontSize: 24,
    fontWeight: '700' as const,
    marginBottom: SPACING.md},
  progressBar: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.lg},
  progressSegment: {
    flex: 1,
    height: 4,
    borderRadius: 2},
  stepIndicator: {
    fontSize: 12,
    fontWeight: '500' as const},
  stepContainer: {
    marginBottom: SPACING.xl},
  stepTitle: {
    fontSize: 18,
    fontWeight: '600' as const,
    marginBottom: SPACING.lg},
  label: {
    fontSize: 13,
    fontWeight: '600' as const,
    marginBottom: SPACING.sm},
  input: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: SPACING.md,
    height: 44},
  inputText: {
    flex: 1,
    marginLeft: SPACING.md,
    fontSize: 14},
  errorText: {
    color: '#EF4444',
    fontSize: 12,
    marginTop: SPACING.xs},
  pickerContainer: {
    flexDirection: 'row',
    gap: SPACING.md},
  docTypeButton: {
    flex: 1,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.sm,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center'},
  docTypeText: {
    fontSize: 12,
    fontWeight: '600' as const},
  uploadBox: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: 12,
    paddingVertical: SPACING.xl,
    alignItems: 'center',
    justifyContent: 'center'},
  uploadText: {
    fontSize: 14,
    fontWeight: '600' as const,
    marginTop: SPACING.md},
  imagePreview: {
    borderRadius: 8,
    borderWidth: 1,
    overflow: 'hidden'},
  changeImageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    gap: SPACING.sm},
  changeImageText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600' as const},
  reviewBox: {
    borderRadius: 12,
    padding: SPACING.lg,
    marginBottom: SPACING.lg},
  reviewItem: {
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)'},
  infoBox: {
    flexDirection: 'row',
    padding: SPACING.md,
    borderRadius: 8,
    alignItems: 'flex-start'},
  footer: {
    flexDirection: 'row',
    padding: SPACING.lg,
    borderTopWidth: 1,
    gap: SPACING.md},
  button: {
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48},
  buttonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600' as const},
  successContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl},
  successTitle: {
    fontSize: 24,
    fontWeight: '700' as const,
    marginTop: SPACING.lg},
  successSubtitle: {
    fontSize: 14,
    marginTop: SPACING.md},
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.lg,
    borderBottomWidth: 1},
  pickerTitle: {
    fontSize: 18,
    fontWeight: '600'},
  countryItem: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1},
  countryItemText: {
    fontSize: 16,
    fontWeight: '500'},
  datePickerContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%'},
  datePickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1}});


