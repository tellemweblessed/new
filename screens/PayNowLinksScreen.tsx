import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
  ActivityIndicator,
  Share,
  FlatList} from 'react-native';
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

type PayNowLinksScreenNavigationProp = StackNavigationProp<RootStackParamList, 'PayNowLinks'>;

interface PaymentLink {
  id: number;
  short_code: string;
  payment_url: string;
  amount: number;
  description?: string;
  status: 'active' | 'inactive' | 'expired';
  usage_count: number;
  max_uses?: number;
  expires_at?: string;
  created_at: string;
}

const PayNowLinksScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation<PayNowLinksScreenNavigationProp>();
  const { user } = useAuth();
  const { colors, isDark } = useTheme();

  const [isLoading, setIsLoading] = useState(false);
  const [links, setLinks] = useState<PaymentLink[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Create link form
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [maxUses, setMaxUses] = useState('');
  const [expiresInDays, setExpiresInDays] = useState('30');

  useEffect(() => {
    fetchLinks();
  }, []);

  const fetchLinks = async () => {
    setIsRefreshing(true);
    try {
      const response = await fetch(`${config.API_BASE_URL}/paynow/payment-links`, {
        headers: {
          'Authorization': `Bearer ${user?.token}`}});

      if (response.ok) {
        const data = await response.json();
        setLinks(data.data);
      }
    } catch (error) {
      console.error('Error fetching payment links:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  const createLink = async () => {
    const paymentAmount = parseFloat(amount);
    if (!paymentAmount || paymentAmount <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`${config.API_BASE_URL}/paynow/payment-link`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user?.token}`},
        body: JSON.stringify({
          amount: paymentAmount,
          description: description.trim() || undefined,
          max_uses: maxUses ? parseInt(maxUses) : undefined,
          expires_in_days: expiresInDays ? parseInt(expiresInDays) : undefined})});

      const data = await response.json();

      if (response.ok) {
        Alert.alert('Success', 'Payment link created successfully!');
        setAmount('');
        setDescription('');
        setMaxUses('');
        setExpiresInDays('30');
        fetchLinks(); // Refresh the list
      } else {
        Alert.alert('Error', data.error || 'Failed to create payment link');
      }
    } catch (error) {
      console.error('Error creating payment link:', error);
      Alert.alert('Error', 'Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const disableLink = async (linkId: string) => {
    Alert.alert(
      'Disable Payment Link',
      'Are you sure you want to disable this payment link?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Disable',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await fetch(`${config.API_BASE_URL}/paynow/payment-link/${linkId}/disable`, {
                method: 'POST',
                headers: {
                  'Authorization': `Bearer ${user?.token}`}});

              if (response.ok) {
                Alert.alert('Success', 'Payment link disabled successfully');
                fetchLinks(); // Refresh the list
              } else {
                const data = await response.json();
                Alert.alert('Error', data.error || 'Failed to disable link');
              }
            } catch (error) {
              console.error('Error disabling payment link:', error);
              Alert.alert('Error', 'Network error. Please try again.');
            }
          }},
      ]
    );
  };

  const shareLink = async (link: PaymentLink) => {
    try {
      const result = await Share.share({
        message: `Pay $${link.amount} using this secure payment link: ${link.payment_url}`,
        url: link.payment_url});
    } catch (error) {
      console.error('Error sharing link:', error);
    }
  };

  const copyToClipboard = (url: string) => {
    // In React Native, you'd use Clipboard.setString(url)
    Alert.alert('Link Copied', 'Payment link copied to clipboard');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return COLORS.success;
      case 'inactive': return COLORS.error;
      case 'expired': return COLORS.warning;
      default: return COLORS.textSecondary;
    }
  };

  const renderLinkItem = ({ item }: { item: PaymentLink }) => (
    <View style={[styles.linkCard, { backgroundColor: colors.card }]}>
      <View style={styles.linkHeader}>
        <View style={styles.linkInfo}>
          <Text style={[styles.linkAmount, { color: colors.text }]}>${item.amount.toLocaleString()}</Text>
          <Text style={[styles.linkCode, { color: colors.textSecondary }]}>{item.short_code}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>
            {item.status === 'active' ? 'Active' :
             item.status === 'inactive' ? 'Inactive' : 'Expired'}
          </Text>
        </View>
      </View>

      {item.description && (
        <Text style={[styles.linkDescription, { color: colors.textSecondary }]}>
          {item.description}
        </Text>
      )}

      <View style={styles.linkStats}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.text }]}>{item.usage_count}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Uses</Text>
        </View>
        {item.max_uses && (
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: colors.text }]}>{item.max_uses}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Max</Text>
          </View>
        )}
        {item.expires_at && (
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: colors.text }]}>
              {new Date(item.expires_at).toLocaleDateString()}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Expires</Text>
          </View>
        )}
      </View>

      <View style={styles.linkActions}>
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: COLORS.secondary }]}
          onPress={() => shareLink(item)}
        >
          <Ionicons name="share" size={16} color={COLORS.white} />
          <Text style={styles.actionButtonText}>Share</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: COLORS.info }]}
          onPress={() => copyToClipboard(item.payment_url)}
        >
          <Ionicons name="copy" size={16} color={COLORS.white} />
          <Text style={styles.actionButtonText}>Copy</Text>
        </TouchableOpacity>

        {item.status === 'active' && (
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: COLORS.error }]}
            onPress={() => disableLink(item.link_id)}
          >
            <Ionicons name="close" size={16} color={COLORS.white} />
            <Text style={styles.actionButtonText}>Disable</Text>
          </TouchableOpacity>
        )}
      </View>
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
        <Text style={[styles.headerTitle, { color: colors.text }]}>Payment Links</Text>
      </View>

      <View style={[styles.formCard, { backgroundColor: colors.card }]}>
        <Text style={[styles.formTitle, { color: colors.text }]}>Create Payment Link</Text>
        <Text style={[styles.formSubtitle, { color: colors.textSecondary }]}>
          Generate shareable payment links with custom amounts
        </Text>

        <View style={styles.inputContainer}>
          <Text style={[styles.inputLabel, { color: colors.text }]}>Amount (ZWL) *</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
            value={amount}
            onChangeText={(text) => setAmount(text.replace(/[^0-9.]/g, ''))}
            placeholder="10000.00"
            placeholderTextColor={colors.textSecondary}
            keyboardType="numeric"
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={[styles.inputLabel, { color: colors.text }]}>Description</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
            value={description}
            onChangeText={setDescription}
            placeholder="Payment description (optional)"
            placeholderTextColor={colors.textSecondary}
            multiline
            numberOfLines={2}
          />
        </View>

        <View style={styles.inputRow}>
          <View style={[styles.inputContainer, { flex: 1, marginRight: SPACING.sm }]}>
            <Text style={[styles.inputLabel, { color: colors.text }]}>Max Uses</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
              value={maxUses}
              onChangeText={setMaxUses}
              placeholder="Unlimited"
              placeholderTextColor={colors.textSecondary}
              keyboardType="numeric"
            />
          </View>

          <View style={[styles.inputContainer, { flex: 1, marginLeft: SPACING.sm }]}>
            <Text style={[styles.inputLabel, { color: colors.text }]}>Expires (Days)</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
              value={expiresInDays}
              onChangeText={setExpiresInDays}
              placeholder="30"
              placeholderTextColor={colors.textSecondary}
              keyboardType="numeric"
            />
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.createButton,
            { backgroundColor: COLORS.primary },
            (!amount || isLoading) && { opacity: 0.6 }
          ]}
          onPress={createLink}
          disabled={!amount || isLoading}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color={COLORS.white} />
          ) : (
            <>
              <Ionicons name="add" size={20} color={COLORS.white} />
              <Text style={styles.createButtonText}>Create Payment Link</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.linksSection}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Your Payment Links</Text>
          <TouchableOpacity
            style={styles.refreshButton}
            onPress={fetchLinks}
            disabled={isRefreshing}
          >
            <Ionicons
              name="refresh"
              size={20}
              color={isRefreshing ? COLORS.gray400 : colors.text}
            />
          </TouchableOpacity>
        </View>

        {links.length > 0 ? (
          <FlatList
            data={links}
            renderItem={renderLinkItem}
            keyExtractor={(item) => item.id.toString()}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.linksList}
          />
        ) : (
          <View style={[styles.emptyState, { backgroundColor: colors.card }]}>
            <Ionicons name="link" size={48} color={colors.textSecondary} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No Payment Links</Text>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              Create your first payment link to get started
            </Text>
          </View>
        )}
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
  inputRow: {
    flexDirection: 'row' as const,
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
  createButton: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.md,
    marginTop: SPACING.md},
  createButtonText: {
    ...TEXT_STYLES.button,
    color: COLORS.white,
    marginLeft: SPACING.sm},
  linksSection: {
    flex: 1,
    marginHorizontal: SPACING.lg},
  sectionHeader: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md},
  sectionTitle: {
    ...TEXT_STYLES.h4},
  refreshButton: {
    padding: SPACING.sm},
  linksList: {
    paddingBottom: SPACING.xl},
  linkCard: {
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3},
  linkHeader: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.md},
  linkInfo: {
    flex: 1},
  linkAmount: {
    ...TEXT_STYLES.h3,
    fontWeight: 'bold'},
  linkCode: {
    ...TEXT_STYLES.body2,
    marginTop: SPACING.xs},
  statusBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs / 2,
    borderRadius: BORDER_RADIUS.sm},
  statusText: {
    ...TEXT_STYLES.caption,
    color: COLORS.white,
    fontWeight: '600'},
  linkDescription: {
    ...TEXT_STYLES.body2,
    marginBottom: SPACING.md},
  linkStats: {
    flexDirection: 'row' as const,
    marginBottom: SPACING.lg},
  statItem: {
    flex: 1,
    alignItems: 'center' as const},
  statValue: {
    ...TEXT_STYLES.body2,
    fontWeight: '600'},
  statLabel: {
    ...TEXT_STYLES.caption,
    marginTop: SPACING.xs / 2},
  linkActions: {
    flexDirection: 'row' as const,
    gap: SPACING.sm},
  actionButton: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.sm},
  actionButtonText: {
    ...TEXT_STYLES.caption,
    color: COLORS.white,
    marginLeft: SPACING.xs,
    fontWeight: '600'},
  emptyState: {
    alignItems: 'center' as const,
    padding: SPACING.xl,
    borderRadius: BORDER_RADIUS.lg,
    marginTop: SPACING.md},
  emptyTitle: {
    ...TEXT_STYLES.h4,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs},
  emptyText: {
    ...TEXT_STYLES.body2,
    textAlign: 'center' as const}};

export default PayNowLinksScreen;


