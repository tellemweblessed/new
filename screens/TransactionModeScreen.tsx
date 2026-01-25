import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  TextInput} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';

import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS, TEXT_STYLES } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';

type TransactionModeScreenNavigationProp = StackNavigationProp<any>;

interface TransactionMode {
  id: string;
  title: string;
  description: string;
  icon: any;
  color: string;
  spendingLimit: string;
}

const TRANSACTION_MODES: TransactionMode[] = [
  {
    id: 'essential',
    title: 'Essential',
    description: 'Basic necessities & utilities',
    icon: 'basket',
    color: COLORS.success,
    spendingLimit: '$1-100'},
  {
    id: 'retail',
    title: 'Retail',
    description: 'Shopping & general purchases',
    icon: 'bag',
    color: COLORS.primary,
    spendingLimit: '$1-500'},
  {
    id: 'bar-restaurant',
    title: 'Bar & Restaurant',
    description: 'Food, drinks & entertainment',
    icon: 'restaurant',
    color: COLORS.error,
    spendingLimit: '$5-200'},
  {
    id: 'events',
    title: 'Events',
    description: 'Tickets & event payments',
    icon: 'ticket',
    color: COLORS.secondary,
    spendingLimit: '$10-1000'},
  {
    id: 'church',
    title: 'Church',
    description: 'Tithes, offerings & donations',
    icon: 'home',
    color: COLORS.success,
    spendingLimit: '$1-500'},
  {
    id: 'school',
    title: 'School',
    description: 'Fees, uniforms & supplies',
    icon: 'school',
    color: COLORS.secondary,
    spendingLimit: '$10-5000'},
];

const ModeCard = ({
  mode,
  onPress,
  isSelected}: {
  mode: TransactionMode;
  onPress: () => void;
  isSelected: boolean;
}) => (
  <TouchableOpacity
    style={[
      styles.modeCard,
      isSelected && styles.modeCardSelected,
      isSelected && { borderColor: mode.color, borderWidth: 2 },
    ]}
    onPress={onPress}
  >
    <View style={[styles.modeCardIconContainer, { backgroundColor: mode.color + '20' }]}>
      <Ionicons name={mode.icon} size={32} color={mode.color} />
    </View>
    <Text style={[styles.modeCardTitle, TEXT_STYLES.semibold]}>{mode.title}</Text>
    <Text style={styles.modeCardDescription}>{mode.description}</Text>

    {isSelected && (
      <View style={styles.selectedCheckmark}>
        <Ionicons name="checkmark-circle" size={24} color={mode.color} />
      </View>
    )}
  </TouchableOpacity>
);

export default function TransactionModeScreen() {
  const navigation = useNavigation<TransactionModeScreenNavigationProp>();
  const [selectedMode, setSelectedMode] = useState<string | null>(null);
  const [amount, setAmount] = useState('');

  const handleSelectMode = (modeId: string) => {
    setSelectedMode(modeId);
  };

  const handleContinue = () => {
    if (!selectedMode || !amount) {
      alert('Please select a transaction mode and enter an amount');
      return;
    }

    const mode = TRANSACTION_MODES.find((m) => m.id === selectedMode);
    // Navigate to the next screen or process the transaction
    console.log('Selected mode:', mode, 'Amount:', amount);
    // You can navigate to payment screen or processing screen here
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.headerTitle, TEXT_STYLES.bold]}>Transaction Mode</Text>
          <Text style={styles.headerSubtitle}>Select payment category</Text>
        </View>

        {/* Mode Selection Grid */}
        <View style={styles.modesGrid}>
          {TRANSACTION_MODES.map((mode) => (
            <ModeCard
              key={mode.id}
              mode={mode}
              isSelected={selectedMode === mode.id}
              onPress={() => handleSelectMode(mode.id)}
            />
          ))}
        </View>

        {/* Amount Input Section */}
        {selectedMode && (
          <View style={styles.amountSection}>
            <Text style={[styles.amountLabel, TEXT_STYLES.semibold]}>Amount</Text>
            <View style={styles.amountInputContainer}>
              <Text style={styles.currencySymbol}>$</Text>
              <TextInput
                style={styles.amountInput}
                placeholder="0.00"
                placeholderTextColor={COLORS.gray400}
                keyboardType="decimal-pad"
                value={amount}
                onChangeText={setAmount}
              />
            </View>

            {selectedMode && (
              <View style={styles.spendingLimitContainer}>
                <Ionicons name="information-circle-outline" size={16} color={COLORS.gray500} />
                <Text style={styles.spendingLimitText}>
                  Spending limit: {TRANSACTION_MODES.find((m) => m.id === selectedMode)?.spendingLimit}
                </Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Action Buttons */}
      <View style={styles.actionsContainer}>
        <TouchableOpacity
          style={[styles.button, styles.cancelButton]}
          onPress={() => navigation.goBack()}
        >
          <Text style={[styles.cancelButtonText, TEXT_STYLES.semibold]}>Cancel</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.button,
            styles.continueButton,
            (!selectedMode || !amount) && styles.continueButtonDisabled,
          ]}
          onPress={handleContinue}
          disabled={!selectedMode || !amount}
        >
          <Text style={[styles.continueButtonText, TEXT_STYLES.semibold]}>Continue</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background},
  header: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
    paddingTop: SPACING.xl},
  headerTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.gray900,
    marginBottom: SPACING.xs},
  headerSubtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray500},
  modesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.xl},
  modeCard: {
    width: '48%',
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    alignItems: 'center',
    ...SHADOWS.sm,
    borderWidth: 1,
    borderColor: COLORS.gray200},
  modeCardSelected: {
    backgroundColor: COLORS.white},
  modeCardIconContainer: {
    width: 56,
    height: 56,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md},
  modeCardTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.gray900,
    marginBottom: SPACING.xs,
    textAlign: 'center'},
  modeCardDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray500,
    textAlign: 'center',
    marginBottom: SPACING.sm},
  selectedCheckmark: {
    position: 'absolute',
    top: SPACING.md,
    right: SPACING.md},
  amountSection: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.xl},
  amountLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.gray900,
    marginBottom: SPACING.md},
  amountInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.gray200,
    marginBottom: SPACING.md,
    ...SHADOWS.sm},
  currencySymbol: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.gray900,
    marginRight: SPACING.sm},
  amountInput: {
    flex: 1,
    paddingVertical: SPACING.lg,
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.gray900},
  spendingLimitContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.gray100,
    borderRadius: BORDER_RADIUS.md},
  spendingLimitText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600,
    marginLeft: SPACING.sm,
    fontWeight: '500'},
  actionsContainer: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
    gap: SPACING.md},
  button: {
    flex: 1,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center'},
  cancelButton: {
    backgroundColor: COLORS.gray100,
    borderWidth: 1,
    borderColor: COLORS.gray300},
  cancelButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray700,
    fontWeight: '600'},
  continueButton: {
    backgroundColor: COLORS.primary},
  continueButtonDisabled: {
    backgroundColor: COLORS.gray300,
    opacity: 0.6},
  continueButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.white,
    fontWeight: '600'}});


