import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Alert} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useTranslation } from 'react-i18next';

import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS, TEXT_STYLES } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';
import { MerchantType } from '../types';
import { useMerchant } from '../contexts/MerchantContext';

type MerchantTypeSelectionScreenNavigationProp = StackNavigationProp<any>;

interface MerchantTypeOption {
  id: MerchantType;
  title: string;
  description: string;
  icon: any;
  color: string;
  features: string[];
}

const MERCHANT_TYPE_OPTIONS: MerchantTypeOption[] = [
  {
    id: 'retail',
    title: 'Retail Store',
    description: 'General shopping, groceries, and consumer goods',
    icon: 'bag',
    color: COLORS.primary,
    features: ['Split payments', 'Tips', 'Promotions', 'Offline payments']},
  {
    id: 'bar',
    title: 'Bar & Restaurant',
    description: 'Food, drinks, and entertainment venues',
    icon: 'restaurant',
    color: COLORS.error,
    features: ['Tabs', 'Tips', 'Night mode', 'Split payments']},
  {
    id: 'church',
    title: 'Church',
    description: 'Religious organizations and donations',
    icon: 'home',
    color: COLORS.success,
    features: ['Religious features', 'Donation tracking', 'Offline payments']},
  {
    id: 'school',
    title: 'School',
    description: 'Educational institutions and fees',
    icon: 'school',
    color: COLORS.secondary,
    features: ['Educational features', 'Fee management', 'Offline payments']},
  {
    id: 'taxi',
    title: 'Taxi/Rideshare',
    description: 'Transportation and ride services',
    icon: 'car',
    color: COLORS.info,
    features: ['GPS tracking', 'Tips', 'Route management']},
  {
    id: 'event',
    title: 'Events & Venues',
    description: 'Concerts, shows, and event spaces',
    icon: 'musical-notes',
    color: COLORS.warning,
    features: ['Ticket sales', 'Tabs', 'Promotions', 'Large transactions']},
  {
    id: 'pharmacy',
    title: 'Pharmacy',
    description: 'Medical supplies and healthcare',
    icon: 'medkit',
    color: COLORS.primary,
    features: ['Prescription tracking', 'Medical records', 'Insurance']},
  {
    id: 'restaurant',
    title: 'Restaurant',
    description: 'Full-service dining and food establishments',
    icon: 'restaurant',
    color: COLORS.error,
    features: ['Tabs', 'Tips', 'Reservations', 'Split payments']},
  {
    id: 'hotel',
    title: 'Hotel & Lodging',
    description: 'Hotels, motels, and accommodation services',
    icon: 'bed',
    color: COLORS.secondary,
    features: ['Room bookings', 'Large transactions', 'Extended hours']},
  {
    id: 'supermarket',
    title: 'Supermarket',
    description: 'Large grocery stores and supermarkets',
    icon: 'basket',
    color: COLORS.success,
    features: ['Bulk purchases', 'Loyalty programs', 'High volume']},
  {
    id: 'gas_station',
    title: 'Gas Station',
    description: 'Fuel stations and convenience stores',
    icon: 'car-sport',
    color: COLORS.warning,
    features: ['Fuel tracking', 'Convenience items', '24/7 service']},
];

const MerchantTypeCard = ({
  option,
  onPress,
  isSelected}: {
  option: MerchantTypeOption;
  onPress: () => void;
  isSelected: boolean;
}) => (
  <TouchableOpacity
    style={[
      styles.merchantCard,
      isSelected && styles.merchantCardSelected,
      isSelected && { borderColor: option.color, borderWidth: 2 },
    ]}
    onPress={onPress}
  >
    <View style={[styles.merchantIconContainer, { backgroundColor: option.color + '20' }]}>
      <Ionicons name={option.icon} size={32} color={option.color} />
    </View>
    <Text style={[styles.merchantTitle, TEXT_STYLES.semibold]}>{option.title}</Text>
    <Text style={styles.merchantDescription}>{option.description}</Text>

    <View style={styles.featuresContainer}>
      {option.features.slice(0, 2).map((feature, index) => (
        <View key={index} style={styles.featureTag}>
          <Text style={styles.featureText}>{feature}</Text>
        </View>
      ))}
      {option.features.length > 2 && (
        <View style={styles.featureTag}>
          <Text style={styles.featureText}>+{option.features.length - 2} more</Text>
        </View>
      )}
    </View>

    {isSelected && (
      <View style={styles.selectedCheckmark}>
        <Ionicons name="checkmark-circle" size={24} color={option.color} />
      </View>
    )}
  </TouchableOpacity>
);

export default function MerchantTypeSelectionScreen() {
  const navigation = useNavigation<MerchantTypeSelectionScreenNavigationProp>();
  const { setMerchantType, selectedMerchantType } = useMerchant();
  const [selectedType, setSelectedType] = useState<MerchantType | null>(selectedMerchantType);

  const handleSelectType = (typeId: MerchantType) => {
    setSelectedType(typeId);
  };

  const handleContinue = () => {
    if (!selectedType) {
      Alert.alert('Selection Required', 'Please select a merchant type to continue.');
      return;
    }

    setMerchantType(selectedType);
    navigation.goBack();
  };

  const handleSkip = () => {
    // Skip selection and use default (retail)
    setMerchantType(null);
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={[COLORS.primary, COLORS.primary + 'E6']}
        style={styles.headerGradient}
      >
        <View style={styles.header}>
          <Text style={[styles.headerTitle, TEXT_STYLES.bold]}>Choose Your Business Type</Text>
          <Text style={styles.headerSubtitle}>
            Select the type of business you operate to customize your experience
          </Text>
        </View>
      </LinearGradient>

      <ScrollView showsVerticalScrollIndicator={false} style={styles.content}>
        <View style={styles.merchantGrid}>
          {MERCHANT_TYPE_OPTIONS.map((option) => (
            <MerchantTypeCard
              key={option.id}
              option={option}
              isSelected={selectedType === option.id}
              onPress={() => handleSelectType(option.id)}
            />
          ))}
        </View>

        <View style={styles.infoSection}>
          <Ionicons name="information-circle-outline" size={20} color={COLORS.gray500} />
          <Text style={styles.infoText}>
            Your selection will customize the app features and limits based on your business type.
            You can change this later in settings.
          </Text>
        </View>
      </ScrollView>

      <View style={styles.actionsContainer}>
        <TouchableOpacity
          style={[styles.button, styles.skipButton]}
          onPress={handleSkip}
        >
          <Text style={[styles.skipButtonText, TEXT_STYLES.semibold]}>Skip for Now</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.button,
            styles.continueButton,
            !selectedType && styles.continueButtonDisabled,
          ]}
          onPress={handleContinue}
          disabled={!selectedType}
        >
          <Text style={[styles.continueButtonText, TEXT_STYLES.semibold]}>
            Continue
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background},
  headerGradient: {
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.xl},
  header: {
    paddingHorizontal: SPACING.lg,
    alignItems: 'center'},
  headerTitle: {
    fontSize: FONT_SIZES.xl,
    color: COLORS.white,
    textAlign: 'center',
    marginBottom: SPACING.sm},
  headerSubtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.white + 'E6',
    textAlign: 'center',
    lineHeight: 22},
  content: {
    flex: 1},
  merchantGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg},
  merchantCard: {
    width: '48%',
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    alignItems: 'center',
    ...SHADOWS.sm,
    borderWidth: 1,
    borderColor: COLORS.gray200},
  merchantCardSelected: {
    backgroundColor: COLORS.white,
    transform: [{ scale: 1.02 }]},
  merchantIconContainer: {
    width: 56,
    height: 56,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md},
  merchantTitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray900,
    marginBottom: SPACING.xs,
    textAlign: 'center'},
  merchantDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600,
    textAlign: 'center',
    marginBottom: SPACING.md,
    lineHeight: 18},
  featuresContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SPACING.xs},
  featureTag: {
    backgroundColor: COLORS.gray100,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm},
  featureText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.gray700,
    fontWeight: '500'},
  selectedCheckmark: {
    position: 'absolute',
    top: SPACING.md,
    right: SPACING.md},
  infoSection: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.xl,
    backgroundColor: COLORS.gray50,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.sm},
  infoText: {
    flex: 1,
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600,
    lineHeight: 18},
  actionsContainer: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
    gap: SPACING.md,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray200},
  button: {
    flex: 1,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center'},
  skipButton: {
    backgroundColor: COLORS.gray100,
    borderWidth: 1,
    borderColor: COLORS.gray300},
  skipButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray700},
  continueButton: {
    backgroundColor: COLORS.primary},
  continueButtonDisabled: {
    backgroundColor: COLORS.gray300,
    opacity: 0.6},
  continueButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.white}});


