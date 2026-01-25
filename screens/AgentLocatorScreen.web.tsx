import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, SPACING, FONT_SIZES } from '../constants';

const AgentLocatorScreenWeb = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Agent Locator</Text>
      <Text style={styles.message}>This feature is only available on mobile devices</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    paddingHorizontal: SPACING.lg},
  title: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.md},
  message: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray600,
    textAlign: 'center'}});

export default AgentLocatorScreenWeb;


