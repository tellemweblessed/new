import React, { useState, useEffect } from 'react';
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
import { useAuth } from '../contexts/AuthContext';
import { useSettings } from '../contexts/SettingsContext';
import apiService from '../services/api';
import { SPACING, FONTS, SHADOWS, COLORS } from '../constants';
import { config } from '../config';

const API_BASE_URL = config.API_BASE_URL;

const { width } = Dimensions.get('window');

export default function LoginScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const { login, unlockWithBiometrics, isLoading } = useAuth();
  const { settings } = useSettings();
  const { t } = useTranslation();

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false});

  const [mfaCode, setMfaCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showMFA, setShowMFA] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [mfaUserId, setMfaUserId] = useState('');
  const [mfaLoading, setMfaLoading] = useState(false);
  const [canUseBiometricLogin, setCanUseBiometricLogin] = useState(false);

  const checkExistingSession = async () => {
    try {
      const token = await apiService.getToken();
      const refreshToken = await apiService.getRefreshToken();
      const user = await AsyncStorage.getItem('user');

      if (token && user) {
        // User is already logged in
        // AppContent will handle navigation to AppStack automatically
        console.log('Session already exists');
      }

      const biometricEnabled = !!settings?.biometric;
      setCanUseBiometricLogin(!!refreshToken && biometricEnabled);

      if (refreshToken && biometricEnabled) {
        setTimeout(() => {
          handleBiometricLogin();
        }, 350);
      }
    } catch (error) {
      console.error('Error checking session:', error);
    }
  };

  useEffect(() => {
    checkExistingSession();
  }, [settings?.biometric]);

  const handleBiometricLogin = async () => {
    try {
      const ok = await unlockWithBiometrics();
      if (!ok) {
        Alert.alert('Biometric Login', 'Biometric authentication was cancelled or failed.');
      }
    } catch {
      Alert.alert('Biometric Login', 'Could not complete biometric login.');
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Invalid email format';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const checkKYCStatus = async (token: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/kyc/status`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`}});

      const data = await response.json();
      return data.data?.status || 'pending';
    } catch (error) {
      console.error('Error checking KYC status:', error);
      return 'pending';
    }
  };

  const handleLogin = async () => {
    if (!validateForm()) return;

    setErrors({});

    try {
      console.log('[LoginScreen] Starting login process');
      await login(formData.email.toLowerCase(), formData.password);
      console.log('[LoginScreen] Login completed successfully');

      // AuthContext login method handles everything:
      // - API call to backend
      // - Token storage
      // - User state update
      // - Verification status handling
      // - Navigation to appropriate screen
    } catch (error) {
      console.log('[LoginScreen] Login failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'Login failed';
      Alert.alert('Login Error', errorMessage);
      setErrors({ general: errorMessage });
    }
  };

  const handleMFAVerification = async () => {
    if (!mfaCode.trim() || mfaCode.length !== 6) {
      setErrors({ mfa: 'Please enter a valid 6-digit code' });
      return;
    }

    setMfaLoading(true);
    setErrors({});

    try {
      const token = await AsyncStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/auth/verify-mfa`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`},
        body: JSON.stringify({
          code: mfaCode})});

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || '2FA verification failed');
      }

      // Update token if provided (MFA not implemented in backend yet)
      // Note: Backend MFA response structure not defined yet
      // if (data.data.session?.accessToken) {
      //   await AsyncStorage.setItem('authToken', data.data.session.accessToken);
      // }

      // After 2FA success, AppContent will handle navigation based on auth state
      Alert.alert('Success', '2FA verified successfully!', [
        {
          text: 'OK',
          onPress: () => {
            // Just close alert - AppContent will handle navigation
          }},
      ]);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '2FA verification failed';
      setErrors({ mfa: errorMessage });
      Alert.alert('2FA Error', errorMessage);
    } finally {
      setMfaLoading(false);
    }
  };

  const handleForgotPassword = () => {
    navigation.navigate('ForgotPassword' as never);
  };

  const handleRegister = () => {
    navigation.navigate('Register' as never);
  };

  if (showMFA) {
    return (
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: colors.background }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: SPACING.xl }}>
          <View style={{ alignItems: 'center', marginBottom: SPACING.xl }}>
            <Ionicons name="shield-checkmark" size={64} color={colors.primary} />
            <Text style={[FONTS.h2, { color: colors.textPrimary, marginTop: SPACING.lg, marginBottom: SPACING.sm }]}>
              {t('auth.twoFactorAuth')}
            </Text>
            <Text style={[FONTS.body, { color: colors.textSecondary, textAlign: 'center' }]}>
              {t('auth.twoFactorDescription')}
            </Text>
          </View>

          <View style={{ marginBottom: SPACING.xl }}>
            <Text style={[FONTS.body, { color: colors.textPrimary, marginBottom: SPACING.sm }]}>
              {t('login.verificationCode')}
            </Text>
            <TextInput
              style={[
                {
                  borderWidth: 1,
                  borderColor: errors.mfa ? colors.error : colors.border,
                  borderRadius: 8,
                  padding: SPACING.md,
                  fontSize: 24,
                  color: colors.textPrimary,
                  backgroundColor: colors.surface,
                  textAlign: 'center',
                  letterSpacing: 2},
              ]}
              placeholder="000000"
              placeholderTextColor={colors.textSecondary}
              value={mfaCode}
              onChangeText={(text) => setMfaCode(text.replace(/[^0-9]/g, '').slice(0, 6))}
              keyboardType="numeric"
              maxLength={6}
              autoFocus
            />
            {errors.mfa && (
              <Text style={[FONTS.caption, { color: colors.error, marginTop: SPACING.xs }]}>
                {errors.mfa}
              </Text>
            )}
          </View>

          <TouchableOpacity
            style={[
              {
                backgroundColor: colors.primary,
                borderRadius: 8,
                padding: SPACING.md,
                alignItems: 'center',
                marginBottom: SPACING.md},
              SHADOWS.sm,
            ]}
            onPress={handleMFAVerification}
            disabled={mfaLoading}
          >
            {mfaLoading ? (
              <ActivityIndicator color={colors.surface} />
            ) : (
              <Text style={[FONTS.button, { color: colors.surface }]}>
                Verify Code
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={{ padding: SPACING.sm }}
            onPress={() => {
              setShowMFA(false);
              setMfaCode('');
              setErrors({});
            }}
          >
            <Text style={[FONTS.body, { color: colors.textSecondary, textAlign: 'center' }]}>
              Back to login
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: SPACING.xl }}>
        <View style={{ alignItems: 'center', marginBottom: SPACING.xl }}>
          <View
            style={{
              width: 80,
              height: 80,
              borderRadius: 40,
              backgroundColor: colors.primary,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: SPACING.lg}}
          >
            <Ionicons name="wallet" size={40} color={colors.surface} />
          </View>
          <Text style={[FONTS.h1, { color: colors.textPrimary, marginBottom: SPACING.sm }]}>
            {t('login.title')}
          </Text>
          <Text style={[FONTS.body, { color: colors.textSecondary, textAlign: 'center' }]}>
            {t('auth.signInToAccount')}
          </Text>
        </View>

        <View style={{ marginBottom: SPACING.xl }}>
          <View style={{ marginBottom: SPACING.md }}>
            <Text style={[FONTS.body, { color: colors.textPrimary, marginBottom: SPACING.xs }]}>
              {t('login.email')}
            </Text>
            <TextInput
              style={[
                {
                  borderWidth: 1,
                  borderColor: errors.email ? colors.error : colors.border,
                  borderRadius: 8,
                  padding: SPACING.md,
                  fontSize: 16,
                  color: colors.textPrimary,
                  backgroundColor: colors.surface},
              ]}
              placeholder={t('login.emailPlaceholder')}
              placeholderTextColor={colors.textSecondary}
              value={formData.email}
              onChangeText={(text) => setFormData({ ...formData, email: text.toLowerCase().trim() })}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
            {errors.email && (
              <Text style={[FONTS.caption, { color: colors.error, marginTop: SPACING.xs }]}>
                {errors.email}
              </Text>
            )}
          </View>

          <View style={{ marginBottom: SPACING.md }}>
            <Text style={[FONTS.body, { color: colors.textPrimary, marginBottom: SPACING.xs }]}>
              {t('login.password')}
            </Text>
            <View style={{ position: 'relative' }}>
              <TextInput
                style={[
                  {
                    borderWidth: 1,
                    borderColor: errors.password ? colors.error : colors.border,
                    borderRadius: 8,
                    padding: SPACING.md,
                    paddingRight: 50,
                    fontSize: 16,
                    color: colors.textPrimary,
                    backgroundColor: colors.surface},
                ]}
                placeholder={t('login.passwordPlaceholder')}
                placeholderTextColor={colors.textSecondary}
                value={formData.password}
                onChangeText={(text) => setFormData({ ...formData, password: text })}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TouchableOpacity
                style={{
                  position: 'absolute',
                  right: SPACING.md,
                  top: '50%',
                  transform: [{ translateY: -12 }]}}
                onPress={() => setShowPassword(!showPassword)}
              >
                <Ionicons
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={20}
                  color={colors.textSecondary}
                />
              </TouchableOpacity>
            </View>
            {errors.password && (
              <Text style={[FONTS.caption, { color: colors.error, marginTop: SPACING.xs }]}>
                {errors.password}
              </Text>
            )}
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.lg }}>
            <TouchableOpacity
              style={{ flexDirection: 'row', alignItems: 'center' }}
              onPress={() => setFormData({ ...formData, rememberMe: !formData.rememberMe })}
            >
              <View
                style={{
                  width: 20,
                  height: 20,
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: 4,
                  marginRight: SPACING.sm,
                  backgroundColor: formData.rememberMe ? colors.primary : 'transparent',
                  alignItems: 'center',
                  justifyContent: 'center'}}
              >
                {formData.rememberMe && (
                  <Ionicons name="checkmark" size={14} color={colors.surface} />
                )}
              </View>
              <Text style={[FONTS.body, { color: colors.textPrimary }]}>{t('auth.rememberMe')}</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={handleForgotPassword}>
              <Text style={[FONTS.body, { color: colors.primary }]}>{t('auth.forgotPassword')}</Text>
            </TouchableOpacity>
          </View>

          {errors.general && (
            <View style={{
              backgroundColor: colors.error + '20',
              borderRadius: 8,
              padding: SPACING.md,
              marginBottom: SPACING.md}}>
              <Text style={[FONTS.body, { color: colors.error }]}>
                {errors.general}
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={[
              {
                backgroundColor: colors.primary,
                borderRadius: 8,
                padding: SPACING.md,
                alignItems: 'center',
                marginBottom: SPACING.md},
              SHADOWS.sm,
            ]}
            onPress={handleLogin}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color={colors.surface} />
            ) : (
              <Text style={[FONTS.button, { color: colors.surface }]}>
                {t('login.loginButton')}
              </Text>
            )}
          </TouchableOpacity>

          {canUseBiometricLogin ? (
            <TouchableOpacity
              style={[
                {
                  borderWidth: 1,
                  borderColor: colors.primary,
                  borderRadius: 8,
                  padding: SPACING.md,
                  alignItems: 'center',
                  marginBottom: SPACING.md,
                  backgroundColor: colors.surface},
              ]}
              onPress={handleBiometricLogin}
              disabled={isLoading}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name="finger-print" size={20} color={colors.primary} style={{ marginRight: SPACING.sm }} />
                <Text style={[FONTS.button, { color: colors.primary }]}>{t('auth.loginWithBiometrics')}</Text>
              </View>
            </TouchableOpacity>
          ) : null}

          <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: SPACING.lg }}>
            <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
            <Text style={[FONTS.caption, { color: colors.textSecondary, marginHorizontal: SPACING.md }]}>
              or
            </Text>
            <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
          </View>

          <TouchableOpacity
            style={[
              {
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 8,
                padding: SPACING.md,
                alignItems: 'center',
                marginBottom: SPACING.md,
                backgroundColor: colors.surface},
            ]}
            onPress={() => Alert.alert('OAuth', 'OAuth integration would be implemented here')}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="logo-google" size={20} color={colors.textPrimary} style={{ marginRight: SPACING.sm }} />
              <Text style={[FONTS.button, { color: colors.textPrimary }]}>
                Continue with Google
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              {
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 8,
                padding: SPACING.md,
                alignItems: 'center',
                marginBottom: SPACING.xl,
                backgroundColor: colors.surface},
            ]}
            onPress={() => Alert.alert('OAuth', 'OAuth integration would be implemented here')}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="logo-facebook" size={20} color={colors.textPrimary} style={{ marginRight: SPACING.sm }} />
              <Text style={[FONTS.button, { color: colors.textPrimary }]}>
                Continue with Facebook
              </Text>
            </View>
          </TouchableOpacity>

          <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }}>
            <Text style={[FONTS.body, { color: colors.textSecondary }]}>
              Don't have an account?{' '}
            </Text>
            <TouchableOpacity onPress={handleRegister}>
              <Text style={[FONTS.body, { color: colors.primary }]}>
                Sign up
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

