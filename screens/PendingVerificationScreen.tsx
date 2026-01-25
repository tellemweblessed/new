import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Dimensions,
  StyleSheet} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { SPACING } from '../constants';

const { width, height } = Dimensions.get('window');

export default function PendingVerificationScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const [loading, setLoading] = useState(false);
  const [kycStatus, setKycStatus] = useState('pending');
  const [isVerified, setIsVerified] = useState(false);

  useEffect(() => {
    checkVerificationStatus();
    const interval = setInterval(checkVerificationStatus, 30000); // Check every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const checkVerificationStatus = async () => {
    try {
      const token = await AsyncStorage.getItem('authToken');
      
      // If no token, silently return - user should be redirected by AppContent
      if (!token) {
        console.warn('No auth token found for KYC status check');
        return;
      }

      const response = await fetch(`${process.env.EXPO_PUBLIC_API_BASE_URL}/kyc/status`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'}});

      if (response.ok) {
        const data = await response.json();
        let status = data.data?.kyc?.status || 'pending';
        
        // DEVELOPER BYPASS: Force verified status for testing
        if (__DEV__ && process.env.EXPO_PUBLIC_BYPASS_KYC === 'true') {
          console.log('🧪 DEVELOPER MODE: Bypassing KYC verification');
          status = 'verified';
        }
        
        setKycStatus(status);

        // If verified, update AsyncStorage and show success state
        if (status === 'verified') {
          console.log('KYC verification completed');
          await AsyncStorage.removeItem('verificationPending');
          await AsyncStorage.setItem('kycStatus', 'verified');
          const user = await AsyncStorage.getItem('user');
          if (user) {
            const userData = JSON.parse(user);
            userData.is_verified = true;
            await AsyncStorage.setItem('user', JSON.stringify(userData));
          }
          setIsVerified(true);
        }
      } else if (response.status === 401) {
        // Unauthorized - token might be invalid, clear it
        console.warn('Unauthorized KYC status check - clearing auth');
        await AsyncStorage.removeItem('authToken');
        await AsyncStorage.removeItem('user');
        await AsyncStorage.removeItem('verificationPending');
      }
    } catch (error) {
      // Silently fail - keep showing pending screen
      console.warn('KYC status check failed:', error);
    }
  };

  const handleLogout = async () => {
    setLoading(true);
    try {
      await AsyncStorage.removeItem('authToken');
      await AsyncStorage.removeItem('refreshToken');
      await AsyncStorage.removeItem('user');
      await AsyncStorage.removeItem('verificationPending');
      await AsyncStorage.removeItem('kycStatus');
      // AppContent will detect no token and automatically show LoginStack
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[styles.container, { paddingTop: height * 0.1 }]}>
        {/* Icon */}
        <View style={[styles.iconContainer, { backgroundColor: colors.surface }]}>
          <Ionicons
            name={isVerified ? "checkmark-circle" : "time"}
            size={60}
            color={isVerified ? "#10B981" : colors.primary}
          />
        </View>

        {/* Title */}
        <Text style={[styles.title, { color: colors.textPrimary }]}>
          {isVerified ? "Verification Complete!" : "Pending Verification"}
        </Text>

        {/* Message */}
        <Text style={[styles.message, { color: colors.textSecondary }]}>
          {isVerified
            ? "Congratulations! Your account has been verified and you now have full access to all ShashaPay features."
            : "Your KYC documents are being reviewed by our verification team. This usually takes 1-3 business days."
          }
        </Text>

        {/* Status Info */}
        {isVerified ? (
          <View style={[styles.statusBox, { backgroundColor: '#D1FAE5', borderLeftColor: '#10B981' }]}>
            <View style={[styles.statusHeader, { marginBottom: SPACING.md }]}>
              <Ionicons name="checkmark-circle" size={20} color="#10B981" />
              <Text style={[styles.statusHeaderText, { color: '#065F46' }]}>
                Verification Successful!
              </Text>
            </View>

            <Text style={[styles.statusText, { color: '#065F46' }]}>
              • Your account is now fully verified
            </Text>
            <Text style={[styles.statusText, { color: '#065F46' }]}>
              • All ShashaPay features are now available
            </Text>
            <Text style={[styles.statusText, { color: '#065F46' }]}>
              • You can send, receive, and transact freely
            </Text>
          </View>
        ) : (
          <View style={[styles.statusBox, { backgroundColor: colors.surface, borderLeftColor: colors.primary }]}>
            <View style={[styles.statusHeader, { marginBottom: SPACING.md }]}>
              <Ionicons name="information-circle" size={20} color={colors.primary} />
              <Text style={[styles.statusHeaderText, { color: colors.textPrimary }]}>
                What's Next?
              </Text>
            </View>

            <Text style={[styles.statusText, { color: colors.textSecondary }]}>
              • Your KYC status: <Text style={[styles.bold, { color: colors.primary }]}>{kycStatus.toUpperCase()}</Text>
            </Text>
            <Text style={[styles.statusText, { color: colors.textSecondary }]}>
              • You'll receive an email when your verification is complete
            </Text>
            <Text style={[styles.statusText, { color: colors.textSecondary }]}>
              • Once verified, you can transact immediately
            </Text>
            <Text style={[styles.statusText, { color: colors.textSecondary }]}>
              • Limited features are available while pending
            </Text>
          </View>
        )}

        {/* Features - only show for unverified users */}
        {!isVerified && (
          <>
            {/* Disabled Features */}
        <View style={[styles.featuresBox, { backgroundColor: colors.surface }]}>
          <Text style={[styles.featuresTitle, { color: colors.textPrimary }]}>
            Currently Disabled
          </Text>
          <View style={styles.featureItem}>
            <Ionicons name="close-circle" size={16} color="#EF4444" />
            <Text style={[styles.featureText, { color: colors.textSecondary }]}>
              Send Money
            </Text>
          </View>
          <View style={styles.featureItem}>
            <Ionicons name="close-circle" size={16} color="#EF4444" />
            <Text style={[styles.featureText, { color: colors.textSecondary }]}>
              Receive Money
            </Text>
          </View>
          <View style={styles.featureItem}>
            <Ionicons name="close-circle" size={16} color="#EF4444" />
            <Text style={[styles.featureText, { color: colors.textSecondary }]}>
              Request Money
            </Text>
          </View>
          <View style={styles.featureItem}>
            <Ionicons name="close-circle" size={16} color="#EF4444" />
            <Text style={[styles.featureText, { color: colors.textSecondary }]}>
              Card Transactions
            </Text>
          </View>
        </View>

        {/* Enabled Features */}
        <View style={[styles.featuresBox, { backgroundColor: colors.surface }]}>
          <Text style={[styles.featuresTitle, { color: colors.textPrimary }]}>
            Available Features
          </Text>
          <View style={styles.featureItem}>
            <Ionicons name="checkmark-circle" size={16} color="#10B981" />
            <Text style={[styles.featureText, { color: colors.textSecondary }]}>
              View Profile
            </Text>
          </View>
          <View style={styles.featureItem}>
            <Ionicons name="checkmark-circle" size={16} color="#10B981" />
            <Text style={[styles.featureText, { color: colors.textSecondary }]}>
              Check Balance
            </Text>
          </View>
          <View style={styles.featureItem}>
            <Ionicons name="checkmark-circle" size={16} color="#10B981" />
            <Text style={[styles.featureText, { color: colors.textSecondary }]}>
              View Transaction History
            </Text>
          </View>
        </View>
        </>
        )}

        {/* Action Buttons */}
        {isVerified ? (
          <>
            <Text style={[styles.restartMessage, { color: colors.textSecondary }]}>
              Please restart the app to access all features.
            </Text>
            <TouchableOpacity
              style={[styles.button, { backgroundColor: '#10B981' }]}
              onPress={handleLogout}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Logout & Restart</Text>
              )}
            </TouchableOpacity>
          </>
        ) : (
          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.primary }]}
            onPress={handleLogout}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Logout</Text>
            )}
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'center'},
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xl},
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: SPACING.md,
    textAlign: 'center'},
  message: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: SPACING.xl,
    textAlign: 'center',
    paddingHorizontal: SPACING.md},
  restartMessage: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: SPACING.md,
    textAlign: 'center',
    paddingHorizontal: SPACING.md,
    fontStyle: 'italic'},
  statusBox: {
    borderLeftWidth: 4,
    padding: SPACING.lg,
    borderRadius: 8,
    marginBottom: SPACING.xl,
    width: '100%'},
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center'},
  statusHeaderText: {
    fontWeight: '600',
    marginLeft: SPACING.md,
    fontSize: 14},
  statusText: {
    fontSize: 13,
    lineHeight: 20,
    marginBottom: SPACING.sm},
  bold: {
    fontWeight: '600'},
  featuresBox: {
    padding: SPACING.lg,
    borderRadius: 8,
    marginBottom: SPACING.lg,
    width: '100%'},
  featuresTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: SPACING.md},
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm},
  featureText: {
    fontSize: 13,
    marginLeft: SPACING.md},
  button: {
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    marginTop: SPACING.lg},
  buttonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600'}});


