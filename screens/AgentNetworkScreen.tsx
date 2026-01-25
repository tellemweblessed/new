import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
  TextInput} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { COLORS, SPACING, FONT_SIZES, FONT_WEIGHTS, BORDER_RADIUS } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';
import { useAuth } from '../contexts/AuthContext';
import { Card, LoadingSpinner, EmptyState } from '../components/common';

interface SubAgent {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  status: 'active' | 'inactive' | 'suspended';
  commissionRate: number;
  totalEarned: number;
  transactionsCount: number;
  createdAt: string;
  lastActive?: string;
}

interface NetworkStats {
  totalAgents: number;
  activeAgents: number;
  totalCommissionEarned: number;
  networkDepth: number;
}

const AgentNetworkScreen: React.FC = () => {
  const navigation = useNavigation();
  const { user } = useAuth();
  const [subAgents, setSubAgents] = useState<SubAgent[]>([]);
  const [networkStats, setNetworkStats] = useState<NetworkStats>({
    totalAgents: 0,
    activeAgents: 0,
    totalCommissionEarned: 0,
    networkDepth: 0});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadNetworkData();
  }, []);

  const loadNetworkData = async () => {
    try {
      // Mock data for demonstration
      const mockSubAgents: SubAgent[] = [
        {
          id: '1',
          firstName: 'John',
          lastName: 'Smith',
          email: 'john.smith@example.com',
          phoneNumber: '+263 77 123 4567',
          status: 'active',
          commissionRate: 15,
          totalEarned: 2500.75,
          transactionsCount: 45,
          createdAt: '2024-10-15T08:30:00Z',
          lastActive: '2024-12-20T14:30:00Z'},
        {
          id: '2',
          firstName: 'Sarah',
          lastName: 'Johnson',
          email: 'sarah.j@example.com',
          phoneNumber: '+263 77 234 5678',
          status: 'active',
          commissionRate: 12,
          totalEarned: 1850.50,
          transactionsCount: 32,
          createdAt: '2024-11-02T10:15:00Z',
          lastActive: '2024-12-19T09:45:00Z'},
        {
          id: '3',
          firstName: 'Mike',
          lastName: 'Wilson',
          email: 'mike.wilson@example.com',
          phoneNumber: '+263 77 345 6789',
          status: 'inactive',
          commissionRate: 10,
          totalEarned: 750.25,
          transactionsCount: 18,
          createdAt: '2024-09-20T14:20:00Z',
          lastActive: '2024-12-10T16:30:00Z'},
        {
          id: '4',
          firstName: 'Emma',
          lastName: 'Davis',
          email: 'emma.davis@example.com',
          phoneNumber: '+263 77 456 7890',
          status: 'active',
          commissionRate: 18,
          totalEarned: 3200.00,
          transactionsCount: 67,
          createdAt: '2024-08-10T11:45:00Z',
          lastActive: '2024-12-21T08:15:00Z'},
      ];

      setSubAgents(mockSubAgents);

      // Calculate network stats
      const activeAgents = mockSubAgents.filter(agent => agent.status === 'active').length;
      const totalCommissionEarned = mockSubAgents.reduce((sum, agent) => sum + agent.totalEarned, 0);

      setNetworkStats({
        totalAgents: mockSubAgents.length,
        activeAgents,
        totalCommissionEarned,
        networkDepth: 2, // Mock depth
      });
    } catch (error) {
      console.error('Error loading network data:', error);
      Alert.alert('Error', 'Failed to load network data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadNetworkData();
  };

  const filteredAgents = subAgents.filter(agent =>
    searchQuery === '' ||
    agent.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    agent.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    agent.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return COLORS.success;
      case 'inactive':
        return COLORS.warning;
      case 'suspended':
        return COLORS.error;
      default:
        return COLORS.gray500;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return 'checkmark-circle';
      case 'inactive':
        return 'pause-circle';
      case 'suspended':
        return 'close-circle';
      default:
        return 'help-circle';
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-ZW', {
      style: 'currency',
      currency: 'ZWL'}).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-ZW', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'});
  };

  const handleAgentPress = (agent: SubAgent) => {
    Alert.alert(
      `${agent.firstName} ${agent.lastName}`,
      `Email: ${agent.email}\nPhone: ${agent.phoneNumber}\nCommission Rate: ${agent.commissionRate}%\nTotal Earned: ${formatCurrency(agent.totalEarned)}`,
      [
        { text: 'View Details', onPress: () => console.log('View agent details') },
        { text: 'Edit', onPress: () => console.log('Edit agent') },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  if (loading && !refreshing) {
    return <LoadingSpinner />;
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Network</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => Alert.alert('Add Agent', 'Add new sub-agent functionality coming soon!')}
        >
          <Ionicons name="person-add" size={20} color={COLORS.white} />
        </TouchableOpacity>
      </View>

      {/* Network Stats */}
      <View style={styles.statsContainer}>
        <Card style={styles.statCard}>
          <View style={styles.statIcon}>
            <Ionicons name="people" size={24} color={COLORS.primary} />
          </View>
          <View style={styles.statContent}>
            <Text style={styles.statValue}>{networkStats.totalAgents}</Text>
            <Text style={styles.statLabel}>Total Agents</Text>
          </View>
        </Card>

        <Card style={styles.statCard}>
          <View style={styles.statIcon}>
            <Ionicons name="checkmark-circle" size={24} color={COLORS.success} />
          </View>
          <View style={styles.statContent}>
            <Text style={styles.statValue}>{networkStats.activeAgents}</Text>
            <Text style={styles.statLabel}>Active</Text>
          </View>
        </Card>

        <Card style={styles.statCard}>
          <View style={styles.statIcon}>
            <Ionicons name="cash" size={24} color={COLORS.warning} />
          </View>
          <View style={styles.statContent}>
            <Text style={styles.statValue}>{formatCurrency(networkStats.totalCommissionEarned)}</Text>
            <Text style={styles.statLabel}>Network Earnings</Text>
          </View>
        </Card>

        <Card style={styles.statCard}>
          <View style={styles.statIcon}>
            <Ionicons name="git-network" size={24} color={COLORS.info} />
          </View>
          <View style={styles.statContent}>
            <Text style={styles.statValue}>{networkStats.networkDepth}</Text>
            <Text style={styles.statLabel}>Network Depth</Text>
          </View>
        </Card>
      </View>

      {/* Search */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInput}>
          <Ionicons name="search" size={20} color={COLORS.gray400} style={styles.searchIcon} />
          <TextInput
            style={styles.searchText}
            placeholder="Search agents..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor={COLORS.gray400}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color={COLORS.gray400} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Agents List */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Sub-Agents ({filteredAgents.length})</Text>

        {filteredAgents.length === 0 ? (
          <EmptyState
            icon="people-outline"
            title="No Agents Found"
            message={searchQuery ? "No agents match your search." : "You haven't recruited any sub-agents yet."}
          />
        ) : (
          filteredAgents.map((agent) => (
            <TouchableOpacity
              key={agent.id}
              style={styles.agentCard}
              onPress={() => handleAgentPress(agent)}
            >
              <View style={styles.agentHeader}>
                <View style={styles.agentAvatar}>
                  <Text style={styles.avatarText}>
                    {agent.firstName[0]}{agent.lastName[0]}
                  </Text>
                </View>

                <View style={styles.agentInfo}>
                  <Text style={styles.agentName}>
                    {agent.firstName} {agent.lastName}
                  </Text>
                  <Text style={styles.agentEmail}>{agent.email}</Text>
                </View>

                <View style={styles.agentStatus}>
                  <Ionicons
                    name={getStatusIcon(agent.status)}
                    size={16}
                    color={getStatusColor(agent.status)}
                  />
                  <Text style={[styles.statusText, { color: getStatusColor(agent.status) }]}>
                    {agent.status.charAt(0).toUpperCase() + agent.status.slice(1)}
                  </Text>
                </View>
              </View>

              <View style={styles.agentStats}>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{formatCurrency(agent.totalEarned)}</Text>
                  <Text style={styles.statLabel}>Earned</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{agent.transactionsCount}</Text>
                  <Text style={styles.statLabel}>Transactions</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{agent.commissionRate}%</Text>
                  <Text style={styles.statLabel}>Rate</Text>
                </View>
              </View>

              <View style={styles.agentFooter}>
                <Text style={styles.agentDate}>
                  Joined: {formatDate(agent.createdAt)}
                </Text>
                {agent.lastActive && (
                  <Text style={styles.agentDate}>
                    Last Active: {formatDate(agent.lastActive)}
                  </Text>
                )}
              </View>
            </TouchableOpacity>
          ))
        )}
      </View>

      {/* Bottom spacing */}
      <View style={styles.bottomSpacing} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background},
  header: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.medium,
    paddingTop: SPACING.large + 20,
    paddingBottom: SPACING.medium},
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center'},
  headerTitle: {
    fontSize: FONT_SIZES.large,
    fontWeight: FONT_WEIGHTS.bold,
    color: COLORS.white,
    textAlign: 'center'},
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center'},
  statsContainer: {
    flexDirection: 'row',
    padding: SPACING.medium,
    gap: SPACING.small,
    flexWrap: 'wrap'},
  statCard: {
    flex: 1,
    minWidth: 80,
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.medium},
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.gray100,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.small},
  statContent: {
    flex: 1},
  statValue: {
    fontSize: FONT_SIZES.medium,
    fontWeight: FONT_WEIGHTS.bold,
    color: COLORS.text,
    marginBottom: 2},
  statLabel: {
    fontSize: FONT_SIZES.small,
    color: COLORS.textSecondary},
  searchContainer: {
    padding: SPACING.medium},
  searchInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.medium,
    paddingHorizontal: SPACING.medium,
    paddingVertical: SPACING.small,
    borderWidth: 1,
    borderColor: COLORS.gray200},
  searchIcon: {
    marginRight: SPACING.small},
  searchText: {
    flex: 1,
    fontSize: FONT_SIZES.medium,
    color: COLORS.text},
  section: {
    padding: SPACING.medium},
  sectionTitle: {
    fontSize: FONT_SIZES.medium,
    fontWeight: FONT_WEIGHTS.semibold,
    color: COLORS.text,
    marginBottom: SPACING.medium},
  agentCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.medium,
    padding: SPACING.medium,
    marginBottom: SPACING.small,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2},
  agentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.medium},
  agentAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.medium},
  avatarText: {
    fontSize: FONT_SIZES.medium,
    fontWeight: FONT_WEIGHTS.bold,
    color: COLORS.white},
  agentInfo: {
    flex: 1},
  agentName: {
    fontSize: FONT_SIZES.medium,
    fontWeight: FONT_WEIGHTS.semibold,
    color: COLORS.text,
    marginBottom: 2},
  agentEmail: {
    fontSize: FONT_SIZES.small,
    color: COLORS.textSecondary},
  agentStatus: {
    flexDirection: 'row',
    alignItems: 'center'},
  statusText: {
    fontSize: FONT_SIZES.small,
    fontWeight: FONT_WEIGHTS.medium,
    marginLeft: 4},
  agentStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.medium,
    paddingVertical: SPACING.small,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.gray100},
  statItem: {
    flex: 1,
    alignItems: 'center'},
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: COLORS.gray200},
  agentFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between'},
  agentDate: {
    fontSize: FONT_SIZES.small,
    color: COLORS.textSecondary},
  bottomSpacing: {
    height: SPACING.large}});

export default AgentNetworkScreen;


