import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
  ActivityIndicator} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { config } from '../config';
import { COLORS, TEXT_STYLES, SPACING, BORDER_RADIUS } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';
import { RootStackParamList } from '../types';

type PayNowAccountScreenNavigationProp = StackNavigationProp<RootStackParamList, 'PayNowAccount'>;

interface PayNowAccount {
  id: number;
  email: string;
  phone_number?: string;
  account_type: 'personal' | 'business';
  account_status: 'active' | 'suspended' | 'unverified';
  is_verified: boolean;
  total_paid: number;
  transaction_count: number;
  last_transaction_at?: string;
}

const PayNowAccountScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation<PayNowAccountScreenNavigationProp>();
  const { user } = useAuth();
  const { colors, isDark } = useTheme();

  const [isLoading, setIsLoading] = useState(false);
  const [account, setAccount] = useState<PayNowAccount | null>(null);
  const [isLinked, setIsLinked] = useState(false);

  // Link account form
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [accountType, setAccountType] = useState<'personal' | 'business'>('personal');

  useEffect(() => {
    fetchAccount();
  }, []);

  const fetchAccount = async () => {
    try {
      const response = await fetch(`${config.API_BASE_URL}/paynow/account`, {
        headers: {
          'Authorization': `Bearer ${user?.token}`}});

      if (response.ok) {
        const data = await response.json();
        setAccount(data.data.account);
        setIsLinked(true);
      } else if (response.status === 404) {
        setIsLinked(false);
      }
    } catch (error) {
      console.error('Error fetching PayNow account:', error);
    }
  };

  const linkAccount = async () => {
    if (!email.trim()) {
      Alert.alert('Error', 'Please enter your email address');
      return;
    }

    if (!phoneNumber.trim()) {
      Alert.alert('Error', 'Please enter your phone number');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`${config.API_BASE_URL}/paynow/account/link`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user?.token}`},
        body: JSON.stringify({
          email: email.trim(),
          phone_number: phoneNumber.trim(),
          account_type: accountType})});

      const data = await response.json();

      if (response.ok) {
        Alert.alert('Success', 'PayNow account linked successfully!');
        setAccount(data.data.account);
        setIsLinked(true);
      } else {
        Alert.alert('Error', data.error || 'Failed to link PayNow account');
      }
    } catch (error) {
      console.error('Error linking PayNow account:', error);
      Alert.alert('Error', 'Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const unlinkAccount = async () => {
    Alert.alert(
      'Unlink PayNow Account',
      'Are you sure you want to unlink your PayNow account? This will prevent future payments.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Unlink',
          style: 'destructive',
          onPress: async () => {
            setIsLoading(true);
            try {
              const response = await fetch(`${config.API_BASE_URL}/paynow/account`, {
                method: 'DELETE',
                headers: {
                  'Authorization': `Bearer ${user?.token}`}});

              if (response.ok) {
                Alert.alert('Success', 'PayNow account unlinked successfully');
                setAccount(null);
                setIsLinked(false);
              } else {
                const data = await response.json();
                Alert.alert('Error', data.error || 'Failed to unlink account');
              }
            } catch (error) {
              console.error('Error unlinking PayNow account:', error);
              Alert.alert('Error', 'Network error. Please try again.');
            } finally {
              setIsLoading(false);
            }
          }},
      ]
    );
  };

  const renderLinkedAccount = () => (
    <View style={[styles.accountCard, { backgroundColor: colors.card }]}>
      <View style={styles.accountHeader}>
        <Ionicons name="checkmark-circle" size={24} color={COLORS.success} />
        <Text style={[styles.accountTitle, { color: colors.text }]}>PayNow Account Linked</Text>
      </View>

      <View style={styles.accountDetails}>
        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Email:</Text>
          <Text style={[styles.detailValue, { color: colors.text }]}>{account?.email}</Text>
        </View>

        {account?.phone_number && (
          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Phone:</Text>
            <Text style={[styles.detailValue, { color: colors.text }]}>{account.phone_number}</Text>
          </View>
        )}

        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Type:</Text>
          <Text style={[styles.detailValue, { color: colors.text }]}>
            {account?.account_type === 'personal' ? 'Personal' : 'Business'}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Status:</Text>
          <Text style={[
            styles.detailValue,
            {
              color: account?.account_status === 'active' ? COLORS.success :
                     account?.account_status === 'suspended' ? COLORS.warning : COLORS.error
            }
          ]}>
            {account?.account_status === 'active' ? 'Active' :
             account?.account_status === 'suspended' ? 'Suspended' : 'Unverified'}
          </Text>
        </View>

        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: colors.text }]}>{account?.transaction_count || 0}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Transactions</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: colors.text }]}>
              ${account?.total_paid?.toLocaleString() || '0'}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Total Paid</Text>
          </View>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.unlinkButton, { borderColor: COLORS.error }]}
        onPress={unlinkAccount}
        disabled={isLoading}
      >
        {isLoading ? (
          <ActivityIndicator size="small" color={COLORS.error} />
        ) : (
          <>
            <Ionicons name="unlink" size={20} color={COLORS.error} />
            <Text style={[styles.unlinkButtonText, { color: COLORS.error }]}>Unlink Account</Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );

  const renderLinkForm = () => (
    <View style={[styles.formCard, { backgroundColor: colors.card }]}>
      <Text style={[styles.formTitle, { color: colors.text }]}>Link PayNow Account</Text>
      <Text style={[styles.formSubtitle, { color: colors.textSecondary }]}>
        Connect your PayNow account to start accepting payments
      </Text>

      <View style={styles.inputContainer}>
        <Text style={[styles.inputLabel, { color: colors.text }]}>Email Address *</Text>
        <TextInput
          style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
          value={email}
          onChangeText={setEmail}
          placeholder="your.email@example.com"
          placeholderTextColor={colors.textSecondary}
          keyboardType="email-address"
          autoCapitalize="none"
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={[styles.inputLabel, { color: colors.text }]}>Phone Number *</Text>
        <TextInput
          style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
          value={phoneNumber}
          onChangeText={setPhoneNumber}
          placeholder="+263777123456"
          placeholderTextColor={colors.textSecondary}
          keyboardType="phone-pad"
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={[styles.inputLabel, { color: colors.text }]}>Account Type</Text>
        <View style={styles.accountTypeContainer}>
          <TouchableOpacity
            style={[
              styles.accountTypeButton,
              accountType === 'personal' && { backgroundColor: COLORS.primary },
              { borderColor: colors.border }
            ]}
            onPress={() => setAccountType('personal')}
          >
            <Text style={[
              styles.accountTypeText,
              accountType === 'personal' && { color: COLORS.white }
            ]}>
              Personal
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.accountTypeButton,
              accountType === 'business' && { backgroundColor: COLORS.primary },
              { borderColor: colors.border }
            ]}
            onPress={() => setAccountType('business')}
          >
            <Text style={[
              styles.accountTypeText,
              accountType === 'business' && { color: COLORS.white }
            ]}>
              Business
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.linkButton, { backgroundColor: COLORS.primary }]}
        onPress={linkAccount}
        disabled={isLoading}
      >
        {isLoading ? (
          <ActivityIndicator size="small" color={COLORS.white} />
        ) : (
          <>
            <Ionicons name="link" size={20} color={COLORS.white} />
            <Text style={styles.linkButtonText}>Link PayNow Account</Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>PayNow Account</Text>
      </View>

      {isLinked && account ? renderLinkedAccount() : renderLinkForm()}

      <View style={[styles.infoCard, { backgroundColor: colors.card }]}>
        <Ionicons name="information-circle" size={24} color={COLORS.info} />
        <View style={styles.infoContent}>
          <Text style={[styles.infoTitle, { color: colors.text }]}>About PayNow Integration</Text>
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            PayNow is Zimbabwe's premier online payment platform. Link your account to accept payments
            and create payment links for easy sharing.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = {
  container: {
    flex: 1},
  header: {
    flexDirection: 'row' as const,
    alignItems: 'center',
    padding: SPACING.lg,
    paddingTop: SPACING.xl},
  backButton: {
    marginRight: SPACING.md},
  headerTitle: {
    ...TEXT_STYLES.h2},
  accountCard: {
    margin: SPACING.lg,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3},
  accountHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center',
    marginBottom: SPACING.lg},
  accountTitle: {
    ...TEXT_STYLES.h3,
    marginLeft: SPACING.sm},
  accountDetails: {
    marginBottom: SPACING.lg},
  detailRow: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.xs},
  detailLabel: {
    ...TEXT_STYLES.body2},
  detailValue: {
    ...TEXT_STYLES.body2,
    fontWeight: '500'},
  statsContainer: {
    flexDirection: 'row' as const,
    justifyContent: 'space-around',
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray200},
  statItem: {
    alignItems: 'center' as const},
  statValue: {
    ...TEXT_STYLES.h3,
    fontWeight: 'bold'},
  statLabel: {
    ...TEXT_STYLES.caption,
    marginTop: SPACING.xs},
  unlinkButton: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1},
  unlinkButtonText: {
    ...TEXT_STYLES.button,
    marginLeft: SPACING.sm},
  formCard: {
    margin: SPACING.lg,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3},
  formTitle: {
    ...TEXT_STYLES.h3,
    marginBottom: SPACING.xs},
  formSubtitle: {
    ...TEXT_STYLES.body2,
    marginBottom: SPACING.lg},
  inputContainer: {
    marginBottom: SPACING.lg},
  inputLabel: {
    ...TEXT_STYLES.body2,
    marginBottom: SPACING.xs,
    fontWeight: '500'},
  input: {
    borderWidth: 1,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: 16},
  accountTypeContainer: {
    flexDirection: 'row' as const,
    gap: SPACING.md},
  accountTypeButton: {
    flex: 1,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    alignItems: 'center' as const},
  accountTypeText: {
    ...TEXT_STYLES.button,
    color: COLORS.text},
  linkButton: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginTop: SPACING.md},
  linkButtonText: {
    ...TEXT_STYLES.button,
    color: COLORS.white,
    marginLeft: SPACING.sm},
  infoCard: {
    flexDirection: 'row' as const,
    margin: SPACING.lg,
    marginTop: 0,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'flex-start' as const},
  infoContent: {
    flex: 1,
    marginLeft: SPACING.md},
  infoTitle: {
    ...TEXT_STYLES.body2,
    fontWeight: '600',
    marginBottom: SPACING.xs},
  infoText: {
    ...TEXT_STYLES.caption,
    lineHeight: 18}};

export default PayNowAccountScreen;


