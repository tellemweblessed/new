import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { advancedApi } from '../services/advancedApi';
import { useWebSocket } from '../hooks/useWebSocket';
import { useAuth } from '../contexts/AuthContext';
import { COLORS, TEXT_STYLES, SPACING } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';
import { Card, Button, Badge } from '../components/common';

interface FeatureSection {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  description: string;
  action: () => void;
  status?: 'available' | 'coming_soon' | 'beta';
}

const AdvancedFeaturesScreen: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [healthStatus, setHealthStatus] = useState<any>(null);
  const { user } = useAuth();
  const { t } = useTranslation();
  const navigation = useNavigation();

  // WebSocket hook for real-time features
  const {
    isConnected: wsConnected,
    messages: wsMessages,
    subscribe: wsSubscribe,
    unsubscribe: wsUnsubscribe,
    connect: wsConnect,
    disconnect: wsDisconnect,
  } = useWebSocket(user?.id || 'demo-user', undefined, false);

  useEffect(() => {
    checkServiceHealth();
  }, []);

  const checkServiceHealth = async () => {
    try {
      const health = await advancedApi.getServiceHealth();
      setHealthStatus(health);
    } catch (error) {
      console.error('Failed to check service health:', error);
      setHealthStatus({ status: 'error' });
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await checkServiceHealth();
    setRefreshing(false);
  };

  const testGraphQLQuery = async () => {
    setLoading(true);
    try {
      const result = await advancedApi.executeGraphQLQuery({
        query: `
          query GetUser {
            user(id: "demo-user") {
              id
              name
              email
            }
          }
        `,
      });

      if (result.success) {
        Alert.alert(
          t('advancedFeatures.graphQLSuccess'),
          `Query executed in ${result.executionTime}ms\nCached: ${result.cached}`,
          [{ text: t('common.ok') }]
        );
      } else {
        Alert.alert(t('advancedFeatures.graphQLError'), result.error || t('advancedFeatures.graphQLFailed'));
      }
    } catch (error: any) {
      Alert.alert(t('common.error'), error.message || t('advancedFeatures.graphQLError'));
    } finally {
      setLoading(false);
    }
  };

  const testWebSocketSubscription = async () => {
    if (!wsConnected) {
      Alert.alert(
        t('advancedFeatures.websocket'),
        t('advancedFeatures.connectingWebSocket'),
        [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('common.ok'),
            onPress: () => {
              wsConnect();
              Alert.alert(t('advancedFeatures.websocket'), t('advancedFeatures.connectingWebSocket'));
            },
          },
        ]
      );
      return;
    }

    try {
      wsSubscribe('transaction.completed', { amount: { min: 100 } });
      Alert.alert(t('common.success'), t('advancedFeatures.subscribeSuccess'));
    } catch (error: any) {
      Alert.alert(t('common.error'), error.message || t('advancedFeatures.subscribeError'));
    }
  };

  const testNotification = async () => {
    setLoading(true);
    try {
      const result = await advancedApi.sendNotification(
        'demo-recipient-id',
        'test',
        'Advanced Features Test',
        'This is a test notification from the advanced features system.',
        { testData: 'Hello from advanced features!' }
      );

      if (result.success) {
        Alert.alert(t('common.success'), t('advancedFeatures.notificationSuccess'));
      } else {
        Alert.alert(t('common.error'), result.error || t('advancedFeatures.notificationFailed'));
      }
    } catch (error: any) {
      Alert.alert(t('common.error'), error.message || t('advancedFeatures.notificationFailed'));
    } finally {
      setLoading(false);
    }
  };

  const testSDKTracking = async () => {
    setLoading(true);
    try {
      const result = await advancedApi.trackSDKUsage({
        sdk_name: 'react-native',
        sdk_version: '1.0.0',
        platform: 'mobile',
        language: 'typescript',
        request_count: 5,
      });

      if (result.success) {
        Alert.alert(t('common.success'), t('advancedFeatures.trackingSuccess'));
      } else {
        Alert.alert(t('common.error'), result.error || t('advancedFeatures.trackingFailed'));
      }
    } catch (error: any) {
      Alert.alert(t('common.error'), error.message || t('advancedFeatures.trackingFailed'));
    } finally {
      setLoading(false);
    }
  };

  const testPerformanceMetrics = async () => {
    setLoading(true);
    try {
      const result = await advancedApi.getPerformanceMetrics({ days: 7, limit: 10 });

      if (result.success) {
        Alert.alert(
          t('advancedFeatures.performanceMetrics'),
          `Found ${result.data?.length || 0} metrics from the last 7 days`
        );
      } else {
        Alert.alert(t('common.error'), result.error || t('advancedFeatures.metricsError'));
      }
    } catch (error: any) {
      Alert.alert(t('common.error'), error.message || t('advancedFeatures.metricsError'));
    } finally {
      setLoading(false);
    }
  };

  const testCacheStats = async () => {
    setLoading(true);
    try {
      const result = await advancedApi.getCacheStats();

      if (result.success && result.data) {
        Alert.alert(
          t('advancedFeatures.cacheStats'),
          `Hit Rate: ${result.data.hit_rate}%\nTotal Requests: ${result.data.total_requests}`
        );
      } else {
        Alert.alert('Error', result.error || 'Failed to get cache statistics');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to get cache statistics');
    } finally {
      setLoading(false);
    }
  };

  const navigateToEnterpriseAnalytics = () => {
    navigation.navigate('EnterpriseAnalytics' as never);
  };

  const featureSections: FeatureSection[] = [
    {
      title: 'GraphQL API',
      icon: 'code-slash',
      description: 'Execute GraphQL queries with caching and performance tracking',
      action: testGraphQLQuery,
      status: 'available',
    },
    {
      title: 'Real-Time Events',
      icon: 'radio',
      description: 'Subscribe to real-time events via WebSocket with live connection',
      action: testWebSocketSubscription,
      status: 'available',
    },
    {
      title: 'Smart Notifications',
      icon: 'notifications',
      description: 'Send templated notifications with delivery tracking',
      action: testNotification,
      status: 'available',
    },
    {
      title: 'SDK Analytics',
      icon: 'analytics',
      description: 'Track SDK usage and adoption metrics',
      action: testSDKTracking,
      status: 'available',
    },
    {
      title: 'Performance Monitoring',
      icon: 'speedometer',
      description: 'Monitor API performance and response times',
      action: testPerformanceMetrics,
      status: 'available',
    },
    {
      title: 'Cache Analytics',
      icon: 'server',
      description: 'View cache hit rates and optimization metrics',
      action: testCacheStats,
      status: 'available',
    },
    {
      title: 'Enterprise Analytics',
      icon: 'business',
      description: 'Advanced AI-powered analytics and compliance tools',
      action: navigateToEnterpriseAnalytics,
      status: 'enterprise',
    },
  ];

  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'available':
        return COLORS.success;
      case 'beta':
        return COLORS.warning;
      case 'coming_soon':
        return COLORS.gray400;
      default:
        return COLORS.primary;
    }
  };

  const getStatusText = (status?: string) => {
    switch (status) {
      case 'available':
        return 'Available';
      case 'beta':
        return 'Beta';
      case 'coming_soon':
        return 'Coming Soon';
      default:
        return 'Available';
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View style={{ padding: SPACING.lg }}>
        {/* Header */}
        <View style={{ marginBottom: SPACING.xl }}>
          <Text style={[TEXT_STYLES.h1, { color: COLORS.text, marginBottom: SPACING.sm }]}>
            Advanced Features
          </Text>
          <Text style={[TEXT_STYLES.body, { color: COLORS.textSecondary }]}>
            Explore enterprise-grade features powered by our advanced backend
          </Text>
        </View>

        {/* Service Health Status */}
        <Card style={{ marginBottom: SPACING.xl }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.md }}>
            <Ionicons
              name={healthStatus?.status === 'healthy' ? 'checkmark-circle' : 'close-circle'}
              size={24}
              color={healthStatus?.status === 'healthy' ? COLORS.success : COLORS.error}
            />
            <Text style={[TEXT_STYLES.h3, { color: COLORS.text, marginLeft: SPACING.sm }]}>
              Service Status
            </Text>
          </View>

          {healthStatus ? (
            <View>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.xs }}>
                <Text style={[TEXT_STYLES.body, { color: COLORS.textSecondary }]}>
                  Overall Status:
                </Text>
                <Badge
                  text={healthStatus.status || 'unknown'}
                  color={healthStatus.status === 'healthy' ? COLORS.success : COLORS.error}
                  style={{ marginLeft: SPACING.sm }}
                />
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.xs }}>
                <Text style={[TEXT_STYLES.body, { color: COLORS.textSecondary }]}>
                  WebSocket Connections:
                </Text>
                <Text style={[TEXT_STYLES.body, { color: COLORS.text, marginLeft: SPACING.sm }]}>
                  {healthStatus.connections?.websocket || 0}
                </Text>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={[TEXT_STYLES.body, { color: COLORS.textSecondary }]}>
                  Features:
                </Text>
                <View style={{ flexDirection: 'row', marginLeft: SPACING.sm }}>
                  {healthStatus.features?.graphql && (
                    <Badge text="GraphQL" color={COLORS.primary} style={{ marginRight: SPACING.xs }} />
                  )}
                  {healthStatus.features?.websocket && (
                    <Badge text="WS" color={COLORS.primary} style={{ marginRight: SPACING.xs }} />
                  )}
                  {healthStatus.features?.performance && (
                    <Badge text="Perf" color={COLORS.primary} />
                  )}
                </View>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: SPACING.xs }}>
                <Text style={[TEXT_STYLES.body, { color: COLORS.textSecondary }]}>
                  WebSocket:
                </Text>
                <Badge
                  text={wsConnected ? 'Connected' : 'Disconnected'}
                  color={wsConnected ? COLORS.success : COLORS.error}
                  style={{ marginLeft: SPACING.sm }}
                />
                <Text style={[TEXT_STYLES.body, { color: COLORS.textSecondary, marginLeft: SPACING.sm }]}>
                  ({wsMessages.length} messages)
                </Text>
              </View>
            </View>
          ) : (
            <Text style={[TEXT_STYLES.body, { color: COLORS.textSecondary }]}>
              Checking service health...
            </Text>
          )}
        </Card>

        {/* Feature Sections */}
        {featureSections.map((section, index) => (
          <Card key={index} style={{ marginBottom: SPACING.lg }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
              <View style={{
                width: 50,
                height: 50,
                borderRadius: 25,
                backgroundColor: COLORS.primary + '20',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: SPACING.md,
              }}>
                <Ionicons name={section.icon} size={24} color={COLORS.primary} />
              </View>

              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.xs }}>
                  <Text style={[TEXT_STYLES.h3, { color: COLORS.text, flex: 1 }]}>
                    {section.title}
                  </Text>
                  <Badge
                    text={getStatusText(section.status)}
                    color={getStatusColor(section.status)}
                  />
                </View>

                <Text style={[TEXT_STYLES.body, { color: COLORS.textSecondary, marginBottom: SPACING.md }]}>
                  {section.description}
                </Text>

                <Button
                  title={section.status === 'coming_soon' ? 'Coming Soon' : 'Try Feature'}
                  onPress={section.action}
                  disabled={section.status === 'coming_soon' || loading}
                  loading={loading}
                  style={{ alignSelf: 'flex-start' }}
                />
              </View>
            </View>
          </Card>
        ))}

        {/* Loading Indicator */}
        {loading && (
          <View style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: COLORS.overlay,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        )}
      </View>
    </ScrollView>
  );
};

export default AdvancedFeaturesScreen;
