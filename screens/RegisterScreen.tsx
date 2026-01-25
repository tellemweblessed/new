import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Dimensions} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../contexts/ThemeContext';
import { COLORS, SPACING, SHADOWS } from '../constants';
import { config } from '../config';

const { width } = Dimensions.get('window');
const API_BASE_URL = config.API_BASE_URL;

interface RegistrationData {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  password: string;
  confirmPassword: string;
  agreeToTerms: boolean;
}

export default function RegisterScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const { t } = useTranslation();

  const [formData, setFormData] = useState<RegistrationData>({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    password: '',
    confirmPassword: '',
    agreeToTerms: false});

  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [step, setStep] = useState(1); // 1: Basic Info, 2: Security, 3: Confirmation

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validatePhone = (phone: string): boolean => {
    const phoneRegex = /^[+]?[(]?[0-9]{3}[)]?[-\s.]?[0-9]{3}[-\s.]?[0-9]{4,6}$/;
    return phoneRegex.test(phone.replace(/\s/g, ''));
  };

  const validatePassword = (password: string): string[] => {
    const errors = [];
    if (password.length < 8) errors.push('At least 8 characters');
    if (!/[A-Z]/.test(password)) errors.push('One uppercase letter');
    if (!/[a-z]/.test(password)) errors.push('One lowercase letter');
    if (!/[0-9]/.test(password)) errors.push('One number');
    if (!/[!@#$%^&*]/.test(password)) errors.push('One special character (!@#$%^&*)');
    return errors;
  };

  const validateStep1 = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.firstName.trim()) {
      newErrors.firstName = 'First name is required';
    }
    if (!formData.lastName.trim()) {
      newErrors.lastName = 'Last name is required';
    }
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!validateEmail(formData.email)) {
      newErrors.email = 'Invalid email format';
    }
    if (!formData.phoneNumber.trim()) {
      newErrors.phoneNumber = 'Phone number is required';
    } else if (!validatePhone(formData.phoneNumber)) {
      newErrors.phoneNumber = 'Invalid phone format';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep2 = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else {
      const passwordErrors = validatePassword(formData.password);
      if (passwordErrors.length > 0) {
        newErrors.password = `Password must have: ${passwordErrors.join(', ')}`;
      }
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm password';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNextStep = () => {
    if (step === 1 && validateStep1()) {
      setStep(2);
    } else if (step === 2 && validateStep2()) {
      setStep(3);
    }
  };

  const handlePreviousStep = () => {
    if (step > 1) {
      setStep(step - 1);
      setErrors({});
    }
  };

  const handleRegister = async () => {
    if (!formData.agreeToTerms) {
      Alert.alert('Terms Required', 'Please agree to the terms and conditions');
      return;
    }

    setLoading(true);
    const endpoint = `${API_BASE_URL}/auth/register`;
    console.log('Registration endpoint:', endpoint);
    console.log('Request body:', {
      email: formData.email.toLowerCase(),
      password: formData.password,
      passwordConfirm: formData.confirmPassword,
      firstName: formData.firstName,
      lastName: formData.lastName,
      phoneNumber: formData.phoneNumber.replace(/\s/g, '')});

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'},
        body: JSON.stringify({
          email: formData.email.toLowerCase(),
          password: formData.password,
          passwordConfirm: formData.confirmPassword,
          firstName: formData.firstName,
          lastName: formData.lastName,
          phoneNumber: formData.phoneNumber.replace(/\s/g, '')})});

      console.log('Registration response status:', response.status);
      const data = await response.json();
      console.log('Registration response data:', JSON.stringify(data, null, 2));

      if (!response.ok) {
        throw new Error(data.message || `Registration failed with status ${response.status}`);
      }

      // Store auth token and user data
      const token = data.data?.token || data.token;
      console.log('Token extracted:', token ? 'YES' : 'NO');
      
      if (!token) {
        throw new Error('No token received from server');
      }
      
      await AsyncStorage.setItem('authToken', token);
      const userData = data.data?.user || data.user || {};
      await AsyncStorage.setItem('user', JSON.stringify(userData));
      console.log('Data stored to AsyncStorage');

      // Navigate to KYC Verification after brief delay to ensure state updates
      console.log('Navigating to KYCScreen...');
      setTimeout(() => {
        // Use navigate with reset to ensure proper stack management
        navigation.navigate('KYCScreen' as never);
      }, 500);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Registration failed';
      console.error('[REGISTER ERROR]', errorMessage);
      console.error('[REGISTER ERROR DETAILS]', JSON.stringify(error, null, 2));
      Alert.alert('Registration Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const renderStep1 = () => (
    <>
      <Text style={[styles.label, { color: colors.text }]}>First Name</Text>
      <View style={[styles.inputContainer, { borderColor: colors.border }]}>
        <Ionicons name="person" size={20} color={colors.primary} />
        <TextInput
          style={[styles.input, { color: colors.text }]}
          placeholder="John"
          placeholderTextColor={colors.textSecondary}
          value={formData.firstName}
          onChangeText={(text) => setFormData({ ...formData, firstName: text })}
          editable={!loading}
        />
      </View>
      {errors.firstName && <Text style={styles.errorText}>{errors.firstName}</Text>}

      <Text style={[styles.label, { color: colors.text, marginTop: SPACING.lg }]}>Last Name</Text>
      <View style={[styles.inputContainer, { borderColor: colors.border }]}>
        <Ionicons name="person" size={20} color={colors.primary} />
        <TextInput
          style={[styles.input, { color: colors.text }]}
          placeholder="Doe"
          placeholderTextColor={colors.textSecondary}
          value={formData.lastName}
          onChangeText={(text) => setFormData({ ...formData, lastName: text })}
          editable={!loading}
        />
      </View>
      {errors.lastName && <Text style={styles.errorText}>{errors.lastName}</Text>}

      <Text style={[styles.label, { color: colors.text, marginTop: SPACING.lg }]}>Email</Text>
      <View style={[styles.inputContainer, { borderColor: colors.border }]}>
        <Ionicons name="mail" size={20} color={colors.primary} />
        <TextInput
          style={[styles.input, { color: colors.text }]}
          placeholder="john@example.com"
          placeholderTextColor={colors.textSecondary}
          keyboardType="email-address"
          autoCapitalize="none"
          value={formData.email}
          onChangeText={(text) => setFormData({ ...formData, email: text })}
          editable={!loading}
        />
      </View>
      {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}

      <Text style={[styles.label, { color: colors.text, marginTop: SPACING.lg }]}>Phone Number</Text>
      <View style={[styles.inputContainer, { borderColor: colors.border }]}>
        <Ionicons name="call" size={20} color={colors.primary} />
        <TextInput
          style={[styles.input, { color: colors.text }]}
          placeholder="+254712345678"
          placeholderTextColor={colors.textSecondary}
          keyboardType="phone-pad"
          value={formData.phoneNumber}
          onChangeText={(text) => setFormData({ ...formData, phoneNumber: text })}
          editable={!loading}
        />
      </View>
      {errors.phoneNumber && <Text style={styles.errorText}>{errors.phoneNumber}</Text>}
    </>
  );

  const renderStep2 = () => (
    <>
      <Text style={[styles.label, { color: colors.text }]}>Password</Text>
      <View style={[styles.inputContainer, { borderColor: colors.border }]}>
        <Ionicons name="lock-closed" size={20} color={colors.primary} />
        <TextInput
          style={[styles.input, { color: colors.text }]}
          placeholder="Enter password"
          placeholderTextColor={colors.textSecondary}
          secureTextEntry={!showPassword}
          value={formData.password}
          onChangeText={(text) => setFormData({ ...formData, password: text })}
          editable={!loading}
        />
        <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
          <Ionicons name={showPassword ? 'eye' : 'eye-off'} size={20} color={colors.primary} />
        </TouchableOpacity>
      </View>
      {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}

      <Text style={[styles.label, { color: colors.text, marginTop: SPACING.lg }]}>Confirm Password</Text>
      <View style={[styles.inputContainer, { borderColor: colors.border }]}>
        <Ionicons name="lock-closed" size={20} color={colors.primary} />
        <TextInput
          style={[styles.input, { color: colors.text }]}
          placeholder="Confirm password"
          placeholderTextColor={colors.textSecondary}
          secureTextEntry={!showConfirmPassword}
          value={formData.confirmPassword}
          onChangeText={(text) => setFormData({ ...formData, confirmPassword: text })}
          editable={!loading}
        />
        <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
          <Ionicons name={showConfirmPassword ? 'eye' : 'eye-off'} size={20} color={colors.primary} />
        </TouchableOpacity>
      </View>
      {errors.confirmPassword && <Text style={styles.errorText}>{errors.confirmPassword}</Text>}

      <View style={[styles.passwordHints, { backgroundColor: colors.surface }]}>
        <Text style={[styles.hintsTitle, { color: colors.text }]}>Password Requirements:</Text>
        {['At least 8 characters', 'One uppercase letter', 'One lowercase letter', 'One number', 'One special character (!@#$%^&*)'].map((hint, index) => (
          <Text key={index} style={[styles.hint, { color: colors.textSecondary }]}>
            • {hint}
          </Text>
        ))}
      </View>
    </>
  );

  const renderStep3 = () => (
    <>
      <View style={[styles.confirmationBox, { backgroundColor: colors.surface }]}>
        <Ionicons name="checkmark-circle" size={40} color={colors.success} />
        <Text style={[styles.confirmationTitle, { color: colors.text }]}>Review Your Details</Text>

        <View style={styles.detailsContainer}>
          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Name</Text>
            <Text style={[styles.detailValue, { color: colors.text }]}>{formData.firstName} {formData.lastName}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Email</Text>
            <Text style={[styles.detailValue, { color: colors.text }]}>{formData.email}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Phone</Text>
            <Text style={[styles.detailValue, { color: colors.text }]}>{formData.phoneNumber}</Text>
          </View>
        </View>
      </View>

      <View style={[styles.termsContainer, { borderColor: colors.border }]}>
        <TouchableOpacity
          style={styles.checkboxContainer}
          onPress={() => setFormData({ ...formData, agreeToTerms: !formData.agreeToTerms })}
        >
          <View style={[styles.checkbox, { borderColor: colors.primary, backgroundColor: formData.agreeToTerms ? colors.primary : 'transparent' }]}>
            {formData.agreeToTerms && <Ionicons name="checkmark" size={14} color="#fff" />}
          </View>
          <Text style={[styles.termsText, { color: colors.text }]}>I agree to the </Text>
          <Text style={[styles.termsLink, { color: colors.primary }]}>Terms and Conditions</Text>
        </TouchableOpacity>
      </View>
    </>
  );

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>Create Account</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Step {step} of 3</Text>
        </View>

        <View style={styles.progressBar}>
          {[1, 2, 3].map((s) => (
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

        <View style={styles.formContainer}>
          {step === 1 && renderStep1()}
          {step === 2 && renderStep2()}
          {step === 3 && renderStep3()}
        </View>

        <View style={styles.buttonContainer}>
          {step > 1 && (
            <TouchableOpacity
              style={[styles.button, { borderColor: colors.primary }]}
              onPress={handlePreviousStep}
              disabled={loading}
            >
              <Text style={[styles.buttonText, { color: colors.primary }]}>Back</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.button, styles.primaryButton, { backgroundColor: colors.primary }]}
            onPress={step === 3 ? handleRegister : handleNextStep}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.primaryButtonText}>{step === 3 ? 'Create Account' : 'Next'}</Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.loginContainer}>
          <Text style={[styles.loginText, { color: colors.textSecondary }]}>Already have an account? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('LoginScreen' as never)} disabled={loading}>
            <Text style={[styles.loginLink, { color: colors.primary }]}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = {
  container: {
    flex: 1,
    padding: SPACING.lg},
  header: {
    marginBottom: SPACING.xl},
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: SPACING.sm},
  subtitle: {
    fontSize: 14,
    fontWeight: '500'},
  progressBar: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.xl},
  progressSegment: {
    flex: 1,
    height: 4,
    borderRadius: 2},
  formContainer: {
    marginBottom: SPACING.xl},
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: SPACING.sm},
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.md,
    height: 48},
  input: {
    flex: 1,
    paddingHorizontal: SPACING.md,
    fontSize: 14},
  errorText: {
    color: '#EF4444',
    fontSize: 12,
    marginTop: -SPACING.md,
    marginBottom: SPACING.md},
  passwordHints: {
    padding: SPACING.md,
    borderRadius: 8,
    marginTop: SPACING.lg},
  hintsTitle: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: SPACING.sm},
  hint: {
    fontSize: 12,
    marginBottom: SPACING.xs},
  confirmationBox: {
    padding: SPACING.lg,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: SPACING.xl},
  confirmationTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: SPACING.md,
    marginBottom: SPACING.lg},
  detailsContainer: {
    width: '100%'},
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)'},
  detailLabel: {
    fontSize: 13,
    fontWeight: '500'},
  detailValue: {
    fontSize: 13,
    fontWeight: '600'},
  termsContainer: {
    borderTopWidth: 1,
    paddingTop: SPACING.lg,
    marginBottom: SPACING.xl},
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center'},
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 1.5,
    borderRadius: 4,
    marginRight: SPACING.sm,
    justifyContent: 'center',
    alignItems: 'center'},
  termsText: {
    fontSize: 13},
  termsLink: {
    fontSize: 13,
    fontWeight: '600',
    textDecorationLine: 'underline'},
  buttonContainer: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.lg},
  button: {
    flex: 1,
    paddingVertical: SPACING.md,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5},
  primaryButton: {
    borderWidth: 0},
  buttonText: {
    fontSize: 14,
    fontWeight: '600'},
  primaryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff'},
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: SPACING.xl},
  loginText: {
    fontSize: 14},
  loginLink: {
    fontSize: 14,
    fontWeight: '700'}};


