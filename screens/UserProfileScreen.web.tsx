import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { useTranslation } from 'react-i18next';
import { SPACING } from '../constants';

export default function UserProfileScreen() {
  const { colors } = useTheme();
  const { t } = useTranslation();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.text }]}>
          {t('profile.webNotSupported')}
        </Text>
        <Text style={[styles.message, { color: colors.textSecondary }]}>
          {t('profile.imagePickerNotAvailable')}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg},
  content: {
    alignItems: 'center'},
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: SPACING.md,
    textAlign: 'center'},
  message: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24}});


