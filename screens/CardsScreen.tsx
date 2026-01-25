import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useFocusEffect, useNavigation } from '@react-navigation/native';

import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';
import { Button, Input } from '../components/common/components';
import { Card } from '../types';
import { maskCardNumber } from '../utils';
import { cardApiService } from '../services/walletApi';

const CardItem = ({
  card,
  onPress,
  onSetDefault,
  onDelete}: {
  card: Card;
  onPress: () => void;
  onSetDefault: () => void;
  onDelete: () => void;
}) => {
  const { t } = useTranslation();

  const getCardTypeIcon = (type: string) => {
    switch (type) {
      case 'credit':
        return 'card-outline';
      case 'debit':
        return 'card';
      default:
        return 'card-outline';
    }
  };

  return (
    <TouchableOpacity style={styles.cardItem} onPress={onPress}>
      <LinearGradient
        colors={[COLORS.primary, COLORS.primaryDark]}
        style={styles.cardGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.cardHeader}>
          <Ionicons name={getCardTypeIcon(card.type) as any} size={24} color={COLORS.white} />
          <Text style={styles.cardType}>
            {t(`cards.types.${card.type}`, { defaultValue: card.type.toUpperCase() })}
          </Text>
        </View>

        <Text style={styles.cardNumber}>{maskCardNumber(card.number)}</Text>

        <View style={styles.cardFooter}>
          <View>
            <Text style={styles.cardLabel}>{t('cards.cardholderName')}</Text>
            <Text style={styles.cardValue}>{card.holderName}</Text>
          </View>
          <View>
            <Text style={styles.cardLabel}>{t('cards.expiryDate')}</Text>
            <Text style={styles.cardValue}>{card.expiry}</Text>
          </View>
        </View>

        {card.isDefault && (
          <View style={styles.defaultBadge}>
            <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
            <Text style={styles.defaultText}>{t('cards.default')}</Text>
          </View>
        )}
      </LinearGradient>

      <View style={styles.cardActions}>
        {!card.isDefault && (
          <TouchableOpacity
            style={styles.actionButton}
            onPress={onSetDefault}
          >
            <Ionicons name="star-outline" size={20} color={COLORS.primary} />
            <Text style={styles.actionText}>{t('cards.setDefault')}</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.actionButton} onPress={onDelete}>
          <Ionicons name="trash-outline" size={20} color={COLORS.gray600} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

export default function CardsScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<any>();

  const [cards, setCards] = useState<Card[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);

  const [addVisible, setAddVisible] = useState(false);
  const [newType, setNewType] = useState<Card['type']>('debit');
  const [newNumber, setNewNumber] = useState('');
  const [newExpiry, setNewExpiry] = useState('');
  const [newCvv, setNewCvv] = useState('');
  const [newHolderName, setNewHolderName] = useState('');
  const [newBank, setNewBank] = useState('');
  const [newIsDefault, setNewIsDefault] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const anyCards = cards.length > 0;
  const canSubmit = useMemo(() => {
    return (
      newNumber.trim().length > 0 &&
      newExpiry.trim().length > 0 &&
      newCvv.trim().length > 0 &&
      newHolderName.trim().length > 0
    );
  }, [newNumber, newExpiry, newCvv, newHolderName]);

  const handleExpiryChange = (text: string) => {
    // Remove any non-numeric characters
    const cleaned = text.replace(/\D/g, '');
    
    // Format as MM/YY automatically
    if (cleaned.length <= 2) {
      setNewExpiry(cleaned);
    } else if (cleaned.length <= 4) {
      setNewExpiry(`${cleaned.slice(0, 2)}/${cleaned.slice(2, 4)}`);
    }
  };

  const mapBackendCard = (raw: any): Card | null => {
    if (!raw || typeof raw !== 'object') return null;

    // Extract type - handle both 'debit'/'credit'/'prepaid' and 'debit'/'credit' variants
    let type = (raw.type || raw.card_type || 'debit').toLowerCase() as Card['type'];
    if (!['debit', 'credit', 'prepaid'].includes(type)) {
      type = 'debit';
    }

    const lastFour = (raw.last_four || raw.lastFour || '').toString();
    let expiryMonth = Number(raw.expiry_month ?? raw.expiryMonth ?? 0);
    let expiryYear = Number(raw.expiry_year ?? raw.expiryYear ?? 0);
    const holderName = (raw.cardholder_name || raw.cardholderName || '').toString();
    const bank = (raw.bank_name || raw.issuer || raw.bankName || 'Bank').toString();

    // Try to get expiry - could be separate fields or combined string like "0131"
    let expiry = '';
    
    if (expiryMonth >= 1 && expiryMonth <= 12 && expiryYear > 0) {
      const mm = String(expiryMonth).padStart(2, '0');
      const yy = String(expiryYear).slice(-2);
      expiry = `${mm}/${yy}`;
    } else if (raw.expiry || raw.expiry_date) {
      // Try to parse combined format like "0131" -> "01/31" or "01/31" format
      const expiryStr = String(raw.expiry || raw.expiry_date).trim();
      if (expiryStr.length === 4 && /^\d{4}$/.test(expiryStr)) {
        expiry = `${expiryStr.slice(0, 2)}/${expiryStr.slice(2, 4)}`;
      } else if (expiryStr.length === 5 && expiryStr.includes('/')) {
        expiry = expiryStr;
      }
    }
    
    // Fallback if no expiry found
    if (!expiry || expiry === 'NaN/NaN' || expiry.includes('undefined')) expiry = 'XX/XX';

    if (!raw.id || !lastFour) return null;

    return {
      id: raw.id.toString(),
      type,
      number: lastFour,
      expiry,
      cvv: '',
      holderName: holderName || 'Cardholder',
      bank,
      isDefault: !!(raw.is_default ?? raw.isDefault)};
  };

  const loadCards = async () => {
    try {
      const response = await cardApiService.getCards();
      const list = Array.isArray(response) ? response : [];
      const mapped = list.map(mapBackendCard).filter(Boolean) as Card[];
      const hasDefault = mapped.some(c => c.isDefault);
      if (!hasDefault && mapped.length > 0) mapped[0] = { ...mapped[0], isDefault: true };
      setCards(mapped);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to load cards');
    } finally {
      setLoaded(true);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      loadCards();
    }, [])
  );

  const handleCardPress = (card: Card) => {
    Alert.alert(
      t('cards.alerts.cardDetailsTitle'),
      t('cards.alerts.cardDetailsMessage', {
        bank: card.bank,
        expiry: card.expiry,
        type: t(`cards.types.${card.type}`, { defaultValue: card.type })}),
      [{ text: t('common.ok') }]
    );
  };

  const handleSetDefault = (cardId: string) => {
    const previous = cards;
    setCards(prevCards => prevCards.map(card => ({ ...card, isDefault: card.id === cardId })));

    const run = async () => {
      try {
        setBusy(true);
        await cardApiService.setDefaultCard(cardId);
        await loadCards();
      } catch (e: any) {
        setCards(previous);
        Alert.alert('Error', e?.message || 'Failed to set default card');
      } finally {
        setBusy(false);
      }
    };
    run();
  };

  const handleDeleteCard = (card: Card) => {
    Alert.alert('Remove Card', `Remove this card ending in ${card.number.slice(-4)}?`, [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          const previous = cards;
          setCards(prev => prev.filter(c => c.id !== card.id));

          const run = async () => {
            try {
              setBusy(true);
              await cardApiService.deleteCard(card.id);
              await loadCards();
            } catch (e: any) {
              setCards(previous);
              Alert.alert('Error', e?.message || 'Failed to remove card');
            } finally {
              setBusy(false);
            }
          };
          run();
        }},
    ]);
  };

  const resetAddForm = () => {
    setNewType('debit');
    setNewNumber('');
    setNewExpiry('');
    setNewCvv('');
    setNewHolderName('');
    setNewBank('');
    setNewIsDefault(false);
    setErrors({});
  };

  const openAddCard = () => {
    resetAddForm();
    setNewIsDefault(!anyCards);
    setAddVisible(true);
  };

  const validateNewCard = () => {
    const nextErrors: Record<string, string> = {};

    const numberRaw = newNumber.replace(/\s+/g, '');
    if (numberRaw.length < 12) nextErrors.number = 'Enter a valid card number';

    if (!/^\d{2}\/\d{2}$/.test(newExpiry.trim())) nextErrors.expiry = 'Use MM/YY';

    if (!/^\d{3,4}$/.test(newCvv.trim())) nextErrors.cvv = 'Enter a valid CVV';

    if (newHolderName.trim().length < 2) nextErrors.holderName = 'Enter cardholder name';

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const submitNewCard = () => {
    if (!validateNewCard()) return;

    const numberRaw = newNumber.replace(/\s+/g, '');
    const lastFour = numberRaw.slice(-4);

    const expiry = newExpiry.trim();
    const [mmStr, yyStr] = expiry.split('/');
    const expiryMonth = Number(mmStr);
    const expiryYear = 2000 + Number(yyStr);

    const run = async () => {
      try {
        setBusy(true);
        await cardApiService.addCard({
          type: newType,
          last_four: lastFour,
          expiry_month: expiryMonth,
          expiry_year: expiryYear,
          cardholder_name: newHolderName.trim(),
          bank_name: newBank.trim() || 'Bank',
          is_default: newIsDefault || !anyCards});
        setAddVisible(false);
        await loadCards();
      } catch (e: any) {
        Alert.alert('Error', e?.message || 'Failed to add card');
      } finally {
        setBusy(false);
      }
    };

    run();
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>{t('cards.myCards')}</Text>
        <Text style={styles.subtitle}>
          {t('cards.subtitle')}
        </Text>
      </View>

      {/* Cards List */}
      <View style={styles.cardsList}>
        {loaded && cards.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="card-outline" size={44} color={COLORS.gray400} />
            <Text style={styles.emptyTitle}>No cards yet</Text>
            <Text style={styles.emptySubtitle}>Add your first card to use card payments.</Text>
            <View style={{ marginTop: SPACING.md }}>
              <Button title="Add Card" onPress={openAddCard} />
            </View>
          </View>
        ) : (
          cards.map((card) => (
            <CardItem
              key={card.id}
              card={card}
              onPress={() => handleCardPress(card)}
              onSetDefault={() => handleSetDefault(card.id)}
              onDelete={() => handleDeleteCard(card)}
            />
          ))
        )}
      </View>

      {/* Add Card Button */}
      <TouchableOpacity style={styles.addCardButton} onPress={openAddCard}>
        <LinearGradient
          colors={[COLORS.gray100, COLORS.gray200]}
          style={styles.addCardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Ionicons name="add-circle-outline" size={32} color={COLORS.primary} />
          <Text style={styles.addCardText}>{t('cards.addNewCard')}</Text>
        </LinearGradient>
      </TouchableOpacity>

      {/* Payment Devices Section */}
      <View style={styles.devicesSection}>
        <Text style={styles.sectionTitle}>{t('cards.paymentDevices')}</Text>
        <TouchableOpacity
          style={styles.deviceButton}
          onPress={() => navigation.navigate('PaymentDevices')}
        >
          <Ionicons name="hardware-chip-outline" size={24} color={COLORS.primary} />
          <View style={styles.deviceInfo}>
            <Text style={styles.deviceName}>{t('cards.nfcTagsWristbands')}</Text>
            <Text style={styles.deviceDescription}>{t('cards.manageContactless')}</Text>
          </View>
          <Ionicons name="chevron-forward" size={24} color={COLORS.gray400} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.deviceButton, { marginTop: SPACING.sm }]}
          onPress={() => navigation.navigate('NFCPayment')}
        >
          <Ionicons name="phone-portrait-outline" size={24} color={COLORS.primary} />
          <View style={styles.deviceInfo}>
            <Text style={styles.deviceName}>NFC Payment</Text>
            <Text style={styles.deviceDescription}>Pay with NFC (tap-to-pay / peer-to-peer)</Text>
          </View>
          <Ionicons name="chevron-forward" size={24} color={COLORS.gray400} />
        </TouchableOpacity>
      </View>

      <Modal
        visible={addVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setAddVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.addModalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.addModalCard}>
            <View style={styles.addModalHeader}>
              <Text style={styles.addModalTitle}>Add Card</Text>
              <TouchableOpacity onPress={() => setAddVisible(false)}>
                <Ionicons name="close" size={22} color={COLORS.gray700} />
              </TouchableOpacity>
            </View>

            <View style={styles.typeRow}>
              <TouchableOpacity
                style={[styles.typeChip, newType === 'debit' && styles.typeChipActive]}
                onPress={() => setNewType('debit')}
              >
                <Text style={[styles.typeChipText, newType === 'debit' && styles.typeChipTextActive]}>Debit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.typeChip, newType === 'credit' && styles.typeChipActive]}
                onPress={() => setNewType('credit')}
              >
                <Text style={[styles.typeChipText, newType === 'credit' && styles.typeChipTextActive]}>Credit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.typeChip, newType === 'prepaid' && styles.typeChipActive]}
                onPress={() => setNewType('prepaid')}
              >
                <Text style={[styles.typeChipText, newType === 'prepaid' && styles.typeChipTextActive]}>Prepaid</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Input
                label={t('cards.cardNumber')}
                value={newNumber}
                onChangeText={setNewNumber}
                placeholder="1234 5678 9012 3456"
                keyboardType="numeric"
                autoCapitalize="none"
                error={errors.number}
              />
              <View style={styles.inlineRow}>
                <View style={[styles.inlineCol, { marginRight: SPACING.sm }]}>
                  <Input
                    label={t('cards.expiryDate')}
                    value={newExpiry}
                    onChangeText={handleExpiryChange}
                    placeholder="MM/YY"
                    keyboardType="numeric"
                    autoCapitalize="none"
                    error={errors.expiry}
                    maxLength={5}
                  />
                </View>
                <View style={styles.inlineCol}>
                  <Input
                    label={t('cards.cvv')}
                    value={newCvv}
                    onChangeText={setNewCvv}
                    placeholder="123"
                    keyboardType="numeric"
                    autoCapitalize="none"
                    error={errors.cvv}
                    secureTextEntry
                  />
                </View>
              </View>
              <Input
                label={t('cards.cardholderName')}
                value={newHolderName}
                onChangeText={setNewHolderName}
                placeholder="John Doe"
                autoCapitalize="words"
                error={errors.holderName}
              />
              <Input
                label="Bank"
                value={newBank}
                onChangeText={setNewBank}
                placeholder="Your bank"
                autoCapitalize="words"
              />

              <TouchableOpacity
                style={styles.defaultToggle}
                onPress={() => setNewIsDefault(v => !v)}
                disabled={!anyCards}
              >
                <Ionicons
                  name={newIsDefault || !anyCards ? 'checkmark-circle' : 'ellipse-outline'}
                  size={20}
                  color={newIsDefault || !anyCards ? COLORS.primary : COLORS.gray400}
                />
                <Text style={[styles.defaultToggleText, !anyCards && { color: COLORS.gray500 }]}>Set as default</Text>
              </TouchableOpacity>
            </ScrollView>

            <View style={styles.addModalFooter}>
              <Button title={t('common.cancel')} variant="outline" onPress={() => setAddVisible(false)} />
              <View style={{ width: SPACING.sm }} />
              <Button
                title={t('cards.addCard')}
                onPress={submitNewCard}
                disabled={!canSubmit || busy}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background},
  header: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xl},
  title: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.gray900,
    marginBottom: SPACING.sm,
    fontFamily: TYPOGRAPHY_CONFIG.fontFamily},
  subtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray600,
    lineHeight: 22,
    fontFamily: TYPOGRAPHY_CONFIG.fontFamily},
  cardsList: {
    paddingHorizontal: SPACING.lg},
  emptyState: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.xl,
    alignItems: 'center',
    ...SHADOWS.sm},
  emptyTitle: {
    marginTop: SPACING.md,
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: COLORS.gray900,
    fontFamily: TYPOGRAPHY_CONFIG.fontFamily},
  emptySubtitle: {
    marginTop: SPACING.sm,
    fontSize: FONT_SIZES.md,
    color: COLORS.gray600,
    textAlign: 'center',
    fontFamily: TYPOGRAPHY_CONFIG.fontFamily},
  cardItem: {
    marginBottom: SPACING.lg},
  cardGradient: {
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    position: 'relative',
    ...SHADOWS.md},
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xl},
  cardType: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.white,
    opacity: 0.9},
  cardNumber: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.white,
    letterSpacing: 2,
    marginBottom: SPACING.xl},
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between'},
  cardLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.white,
    opacity: 0.7,
    marginBottom: SPACING.xs},
  cardValue: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.white,
    fontWeight: '500'},
  defaultBadge: {
    position: 'absolute',
    top: SPACING.md,
    right: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full},
  defaultText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.success,
    fontWeight: '500',
    marginLeft: SPACING.xs},
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.md},
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.sm},
  actionText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    marginLeft: SPACING.xs},
  addCardButton: {
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md},
  addCardGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 2,
    borderColor: COLORS.gray300,
    borderStyle: 'dashed'},
  addCardText: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.primary,
    fontWeight: '500',
    marginLeft: SPACING.md},
  devicesSection: {
    marginTop: SPACING.xl,
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.xl},
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.gray900,
    marginBottom: SPACING.lg},
  deviceButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm},
  deviceInfo: {
    flex: 1,
    marginLeft: SPACING.md},
  deviceName: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
    color: COLORS.gray900,
    marginBottom: SPACING.xs},
  deviceDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600},
  addModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end'},
  addModalCard: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    maxHeight: '85%',
    ...SHADOWS.lg},
  addModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md},
  addModalTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: COLORS.gray900},
  addModalFooter: {
    flexDirection: 'row',
    marginTop: SPACING.md},
  typeRow: {
    flexDirection: 'row',
    marginBottom: SPACING.md},
  typeChip: {
    flex: 1,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.gray300,
    marginRight: SPACING.sm,
    alignItems: 'center'},
  typeChipActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + '10'},
  typeChipText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray700,
    fontWeight: '500'},
  typeChipTextActive: {
    color: COLORS.primary},
  inlineRow: {
    flexDirection: 'row'},
  inlineCol: {
    flex: 1},
  defaultToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm},
  defaultToggleText: {
    marginLeft: SPACING.sm,
    color: COLORS.gray800,
    fontSize: FONT_SIZES.md}});


