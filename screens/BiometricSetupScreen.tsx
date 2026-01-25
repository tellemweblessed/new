import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Linking} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';

let LocalAuthentication: any = null;
try {
  LocalAuthentication = require('expo-local-authentication');
} catch (e) {
  LocalAuthentication = {};
}

import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';
import { useSettings } from '../contexts/SettingsContext';

export default function BiometricSetupScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { settings, updateBiometric } = useSettings();
  const [biometricType, setBiometricType] = useState<'fingerprint' | 'face' | null>(null);
  const [supportedTypes, setSupportedTypes] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [hw, enrolled, types] = await Promise.all([
          LocalAuthentication.hasHardwareAsync(),
          LocalAuthentication.isEnrolledAsync(),
          LocalAuthentication.supportedAuthenticationTypesAsync(),
        ]);
        if (!mounted) return;
        void hw;
        void enrolled;
        setSupportedTypes(types);
      } catch {
        if (!mounted) return;
        setSupportedTypes([]);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const supportsFingerprint = useMemo(() => {
    return supportedTypes.includes(LocalAuthentication.AuthenticationType.FINGERPRINT);
  }, [supportedTypes]);

  const supportsFace = useMemo(() => {
    return supportedTypes.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION);
  }, [supportedTypes]);

  useEffect(() => {
    if (biometricType) return;
    if (supportsFingerprint) {
      setBiometricType('fingerprint');
      return;
    }
    if (supportsFace) {
      setBiometricType('face');
    }
  }, [biometricType, supportsFace, supportsFingerprint]);

  const handleSetupBiometric = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const hw = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();

      if (!hw) {
        Alert.alert('Biometric Unavailable', 'This device does not support biometric authentication.');
        return;
      }

      if (!enrolled) {
        Alert.alert(
          'Biometric Not Set Up',
          'Please set up fingerprint or face recognition in your device settings, then try again.',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Open Settings',
              onPress: async () => {
                try {
                  await Linking.openSettings();
                } catch {
                  // ignore
                }
              }},
          ]
        );
        return;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Enable biometric authentication',
        cancelLabel: 'Cancel'});

      if (!result.success) {
        Alert.alert('Cancelled', 'Biometric authentication was not enabled.');
        return;
      }

      await updateBiometric(true);
      Alert.alert('Success', 'Biometric authentication is now enabled.', [
        {
          text: 'OK',
          onPress: () => {
            navigation.goBack();
          }},
      ]);
    } catch {
      Alert.alert('Biometric Error', 'Could not enable biometric authentication.');
    } finally {
      setBusy(false);
    }
  };

  const handleDisableBiometric = async () => {
    if (busy) return;
    Alert.alert('Disable Biometric', 'Turn off biometric authentication for this app?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Disable',
        style: 'destructive',
        onPress: async () => {
          try {
            setBusy(true);
            await updateBiometric(false);
            navigation.goBack();
          } catch {
            Alert.alert('Error', 'Could not disable biometric authentication.');
          } finally {
            setBusy(false);
          }
        }},
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Biometric Authentication</Text>
        <Text style={styles.subtitle}>
          Secure your wallet with fingerprint or face recognition
        </Text>
      </View>

      <View style={styles.content}>
        <View style={styles.biometricOptions}>
          <TouchableOpacity
            style={[styles.option, biometricType === 'fingerprint' && styles.optionSelected]}
            onPress={() => {
              if (!supportsFingerprint) {
                Alert.alert('Unavailable', 'Fingerprint is not supported on this device.');
                return;
              }
              setBiometricType('fingerprint');
            }}
          >
            <Ionicons name="finger-print" size={48} color={biometricType === 'fingerprint' ? COLORS.white : COLORS.primary} />
            <Text style={[styles.optionText, biometricType === 'fingerprint' && styles.optionTextSelected]}>
              Fingerprint
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.option, biometricType === 'face' && styles.optionSelected]}
            onPress={() => {
              if (!supportsFace) {
                Alert.alert('Unavailable', 'Face recognition is not supported on this device.');
                return;
              }
              setBiometricType('face');
            }}
          >
            <Ionicons name="person-circle" size={48} color={biometricType === 'face' ? COLORS.white : COLORS.primary} />
            <Text style={[styles.optionText, biometricType === 'face' && styles.optionTextSelected]}>
              Face ID
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.setupButton, (!biometricType || busy) && styles.setupButtonDisabled]}
          onPress={handleSetupBiometric}
          disabled={!biometricType || busy}
        >
          <Text style={[styles.setupButtonText, !biometricType && styles.setupButtonTextDisabled]}>
            Set Up {biometricType ? biometricType.charAt(0).toUpperCase() + biometricType.slice(1) : 'Biometric'}
          </Text>
        </TouchableOpacity>

        {settings?.biometric ? (
          <TouchableOpacity
            style={[styles.setupButton, { marginTop: SPACING.md, backgroundColor: COLORS.error }]}
            onPress={handleDisableBiometric}
            disabled={busy}
          >
            <Text style={styles.setupButtonText}>Disable Biometric</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background},
  header: {
    padding: SPACING.lg,
    alignItems: 'center'},
  title: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.gray900,
    marginBottom: SPACING.sm},
  subtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray600,
    textAlign: 'center'},
  content: {
    flex: 1,
    padding: SPACING.lg},
  biometricOptions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: SPACING.xl},
  option: {
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: SPACING.xl,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 2,
    borderColor: COLORS.gray200,
    width: '40%'},
  optionSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary},
  optionText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.primary,
    marginTop: SPACING.sm},
  optionTextSelected: {
    color: COLORS.white},
  setupButton: {
    backgroundColor: COLORS.primary,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center'},
  setupButtonDisabled: {
    backgroundColor: COLORS.gray300},
  setupButtonText: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.white,
    fontWeight: 'bold'},
  setupButtonTextDisabled: {
    color: COLORS.gray500}});


