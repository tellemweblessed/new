import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Alert} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';
import { Agent } from '../types';
import { generateMockAgents } from '../utils';
import GoogleMapsView from '../components/GoogleMapsView';

const AgentCard = ({ agent, onPress }: { agent: Agent; onPress: () => void }) => (
  <TouchableOpacity style={styles.agentCard} onPress={onPress}>
    <View style={styles.agentHeader}>
      <View style={styles.agentAvatar}>
        <Text style={styles.agentInitial}>{agent.name.charAt(0).toUpperCase()}</Text>
      </View>
      <View style={styles.agentInfo}>
        <Text style={styles.agentName}>{agent.name}</Text>
        <View style={styles.agentStatus}>
          <View style={[styles.statusDot, { backgroundColor: agent.isOnline ? COLORS.success : COLORS.gray400 }]} />
          <Text style={styles.statusText}>{agent.isOnline ? 'Online' : 'Offline'}</Text>
        </View>
      </View>
      <View style={styles.agentRating}>
        <Ionicons name="star" size={14} color={COLORS.warning} />
        <Text style={styles.ratingText}>{agent.rating}</Text>
      </View>
    </View>

    <View style={styles.agentDetails}>
      <Text style={styles.agentAddress}>{agent.location.address.formatted_address}</Text>
      <Text style={styles.agentPhone}>{agent.phone}</Text>
    </View>

    <View style={styles.agentServices}>
      {agent.services.map((service) => (
        <View key={service} style={styles.serviceTag}>
          <Text style={styles.serviceText}>{service.replace('_', ' ')}</Text>
        </View>
      ))}
    </View>
  </TouchableOpacity>
);

export default function AgentLocatorScreen() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);

  useEffect(() => {
    // Generate mock agents
    const mockAgents = generateMockAgents();
    setAgents(mockAgents);
  }, []);

  const handleAgentPress = (agent: Agent) => {
    setSelectedAgent(agent);
  };

  const handleContactAgent = (agent: Agent) => {
    Alert.alert(
      'Contact Agent',
      `Call ${agent.name} at ${agent.phone}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Call', onPress: () => Alert.alert('Calling...', `Dialing ${agent.phone}`) }
      ]
    );
  };

  const handleGetDirections = (agent: Agent) => {
    Alert.alert(
      'Get Directions',
      `Open maps to ${agent.location.address.formatted_address}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Open Maps', onPress: () => Alert.alert('Directions', 'Opening maps application...') }
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Find Agents</Text>
        <Text style={styles.subtitle}>Locate nearby agents for cash transactions</Text>
      </View>

      {/* Google Maps */}
      <View style={styles.mapContainer}>
        <GoogleMapsView
          agents={agents}
          onAgentPress={handleAgentPress}
          initialRegion={{
            latitude: 40.7128,
            longitude: -74.0060,
            latitudeDelta: 0.0922,
            longitudeDelta: 0.0421}}
        />
      </View>

      {/* Agent List */}
      <View style={styles.listContainer}>
        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>Nearby Agents ({agents.length})</Text>
          <TouchableOpacity style={styles.filterButton}>
            <Ionicons name="filter" size={20} color={COLORS.primary} />
            <Text style={styles.filterText}>Filter</Text>
          </TouchableOpacity>
        </View>

        <FlatList
          data={agents}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <AgentCard
              agent={item}
              onPress={() => handleAgentPress(item)}
            />
          )}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
        />
      </View>

      {/* Selected Agent Actions */}
      {selectedAgent && (
        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleContactAgent(selectedAgent)}
          >
            <Ionicons name="call" size={20} color={COLORS.white} />
            <Text style={styles.actionButtonText}>Call Agent</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButtonSecondary}
            onPress={() => handleGetDirections(selectedAgent)}
          >
            <Ionicons name="navigate" size={20} color={COLORS.primary} />
            <Text style={styles.actionButtonTextSecondary}>Directions</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background},
  header: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xl,
    alignItems: 'center',
    backgroundColor: COLORS.white,
    ...SHADOWS.sm},
  title: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.gray900,
    marginBottom: SPACING.sm},
  subtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray600,
    textAlign: 'center'},
  mapContainer: {
    height: 250,
    backgroundColor: COLORS.white,
    margin: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.md},
  listContainer: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    marginTop: -SPACING.lg,
    paddingTop: SPACING.lg},
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.md},
  listTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.gray900},
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.gray100,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md},
  filterText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    marginLeft: SPACING.xs},
  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl},
  agentCard: {
    backgroundColor: COLORS.background,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.sm,
    ...SHADOWS.sm},
  agentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm},
  agentAvatar: {
    width: 50,
    height: 50,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md},
  agentInitial: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.white},
  agentInfo: {
    flex: 1},
  agentName: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
    color: COLORS.gray900,
    marginBottom: SPACING.xs},
  agentStatus: {
    flexDirection: 'row',
    alignItems: 'center'},
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.xs},
  statusText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600},
  agentRating: {
    flexDirection: 'row',
    alignItems: 'center'},
  ratingText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray700,
    marginLeft: SPACING.xs,
    fontWeight: '500'},
  agentDetails: {
    marginBottom: SPACING.sm},
  agentAddress: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600,
    marginBottom: SPACING.xs},
  agentPhone: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    fontWeight: '500'},
  agentServices: {
    flexDirection: 'row',
    flexWrap: 'wrap'},
  serviceTag: {
    backgroundColor: COLORS.primary + '20',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm,
    marginRight: SPACING.sm,
    marginBottom: SPACING.xs},
  serviceText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.primary,
    textTransform: 'capitalize'},
  actionsContainer: {
    flexDirection: 'row',
    padding: SPACING.lg,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray200},
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    marginRight: SPACING.sm,
    ...SHADOWS.md},
  actionButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
    color: COLORS.white,
    marginLeft: SPACING.sm},
  actionButtonSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.primary,
    marginLeft: SPACING.sm},
  actionButtonTextSecondary: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
    color: COLORS.primary,
    marginLeft: SPACING.sm}});


