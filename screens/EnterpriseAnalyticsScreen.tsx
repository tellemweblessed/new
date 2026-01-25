import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  RefreshControl} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { enterpriseApi } from '../services/enterpriseApi';
import { COLORS, TEXT_STYLES, SPACING } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';
import { Card, Button, Badge } from '../components/common';

interface AnalyticsSection {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  description: string;
  action: () => void;
  status?: 'available' | 'beta' | 'enterprise';
  stats?: string;
}

const EnterpriseAnalyticsScreen: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [healthStatus, setHealthStatus] = useState<any>(null);
  const [analyticsStats, setAnalyticsStats] = useState<any>(null);

  useEffect(() => {
    checkServiceHealth();
    loadAnalyticsStats();
  }, []);

  const checkServiceHealth = async () => {
    try {
      const health = await enterpriseApi.getServiceHealth();
      setHealthStatus(health);
    } catch (error) {
      console.error('Failed to check enterprise health:', error);
      setHealthStatus({ status: 'error' });
    }
  };

  const loadAnalyticsStats = async () => {
    try {
      const [analytics, ml, compliance] = await Promise.all([
        enterpriseApi.getAnalyticsSummary(),
        enterpriseApi.getMLStats(),
        enterpriseApi.getComplianceStats(),
      ]);

      setAnalyticsStats({
        analytics: analytics.data,
        ml: ml.data,
        compliance: compliance.data});
    } catch (error) {
      console.error('Failed to load analytics stats:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([checkServiceHealth(), loadAnalyticsStats()]);
    setRefreshing(false);
  };

  const testMLModel = async () => {
    setLoading(true);
    try {
      // Create a test ML model
      const model = await enterpriseApi.createMLModel({
        name: 'Fraud Detection Model',
        type: 'classification',
        description: 'Test model for fraud detection',
        config: {
          algorithm: 'random_forest',
          trees: 100}});

      if (model.success) {
        Alert.alert('Success', `ML Model created: ${model.data?.name}`);
      } else {
        Alert.alert('Error', model.error || 'Failed to create ML model');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to create ML model');
    } finally {
      setLoading(false);
    }
  };

  const testPrediction = async () => {
    setLoading(true);
    try {
      // For demo, assume we have a model ID
      const prediction = await enterpriseApi.createPrediction('demo-model-id', {
        amount: 1000,
        frequency: 5,
        time_of_day: 'night'});

      if (prediction.success) {
        Alert.alert(
          'Prediction Success',
          `Result: ${JSON.stringify(prediction.data?.prediction_result)}\nConfidence: ${prediction.data?.confidence}`
        );
      } else {
        Alert.alert('Error', prediction.error || 'Failed to create prediction');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to create prediction');
    } finally {
      setLoading(false);
    }
  };

  const testAnalyticsEvent = async () => {
    setLoading(true);
    try {
      const event = await enterpriseApi.trackEvent({
        event_type: 'button_click',
        event_category: 'ui_interaction',
        event_action: 'test_analytics',
        event_label: 'Enterprise Analytics Demo',
        event_value: 1,
        event_properties: {
          screen: 'enterprise_analytics',
          feature: 'demo'},
        session_id: `session_${Date.now()}`});

      if (event.success) {
        Alert.alert('Success', 'Analytics event tracked successfully');
      } else {
        Alert.alert('Error', event.error || 'Failed to track event');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to track analytics event');
    } finally {
      setLoading(false);
    }
  };

  const testAuditLog = async () => {
    setLoading(true);
    try {
      const log = await enterpriseApi.createAuditLog({
        action: 'view',
        resource_type: 'enterprise_analytics',
        description: 'Viewed enterprise analytics dashboard',
        changes: {
          viewed_at: new Date().toISOString(),
          user_agent: 'Mobile App'}});

      if (log.success) {
        Alert.alert('Success', 'Audit log created successfully');
      } else {
        Alert.alert('Error', log.error || 'Failed to create audit log');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to create audit log');
    } finally {
      setLoading(false);
    }
  };

  const testComplianceCheck = async () => {
    setLoading(true);
    try {
      const check = await enterpriseApi.runComplianceCheck({
        rule_id: 'demo-rule-id',
        check_type: 'transaction_limit',
        check_data: {
          amount: 25000,
          user_type: 'individual',
          jurisdiction: 'US'}});

      if (check.success) {
        const status = check.data?.status;
        Alert.alert(
          'Compliance Check',
          `Status: ${status}\nResult: ${JSON.stringify(check.data?.check_result)}`
        );
      } else {
        Alert.alert('Error', check.error || 'Failed to run compliance check');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to run compliance check');
    } finally {
      setLoading(false);
    }
  };

  const testDataExport = async () => {
    setLoading(true);
    try {
      const exportRequest = await enterpriseApi.createExport({
        export_type: 'csv',
        data_category: 'transactions',
        filters: {
          date_from: '2025-01-01',
          date_to: new Date().toISOString().split('T')[0]}});

      if (exportRequest.success) {
        Alert.alert(
          'Export Requested',
          `Export ID: ${exportRequest.data?.id}\nStatus: ${exportRequest.data?.status}`
        );
      } else {
        Alert.alert('Error', exportRequest.error || 'Failed to request export');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to request data export');
    } finally {
      setLoading(false);
    }
  };

  const testReportGeneration = async () => {
    setLoading(true);
    try {
      const report = await enterpriseApi.generateReport({
        template_id: 'demo-template-id',
        title: 'Enterprise Analytics Report',
        summary: 'Automated report generation demo'});

      if (report.success) {
        Alert.alert(
          'Report Generated',
          `Title: ${report.data?.title}\nStatus: ${report.data?.status}`
        );
      } else {
        Alert.alert('Error', report.error || 'Failed to generate report');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  const analyticsSections: AnalyticsSection[] = [
    {
      title: 'Machine Learning',
      icon: 'brain',
      description: 'Create and manage ML models for intelligent predictions',
      action: testMLModel,
      status: 'enterprise',
      stats: analyticsStats?.ml ? `${analyticsStats.ml.total_models} models` : undefined},
    {
      title: 'Predictions',
      icon: 'bulb',
      description: 'Generate AI-powered predictions using trained models',
      action: testPrediction,
      status: 'enterprise',
      stats: analyticsStats?.ml ? `${analyticsStats.ml.total_predictions} predictions` : undefined},
    {
      title: 'Analytics Events',
      icon: 'analytics',
      description: 'Track user behavior and application events',
      action: testAnalyticsEvent,
      status: 'enterprise',
      stats: analyticsStats?.analytics ? `${analyticsStats.analytics.total_events} events` : undefined},
    {
      title: 'Audit Logging',
      icon: 'document-text',
      description: 'Complete audit trail of all system activities',
      action: testAuditLog,
      status: 'enterprise'},
    {
      title: 'Compliance',
      icon: 'shield-checkmark',
      description: 'Automated compliance checking and regulatory monitoring',
      action: testComplianceCheck,
      status: 'enterprise',
      stats: analyticsStats?.compliance ? `${analyticsStats.compliance.total_checks} checks` : undefined},
    {
      title: 'Data Export',
      icon: 'download',
      description: 'Export data in various formats (CSV, JSON, PDF)',
      action: testDataExport,
      status: 'enterprise'},
    {
      title: 'Report Generation',
      icon: 'document',
      description: 'Generate automated business intelligence reports',
      action: testReportGeneration,
      status: 'enterprise'},
  ];

  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'enterprise':
        return COLORS.primary;
      case 'beta':
        return COLORS.warning;
      case 'available':
        return COLORS.success;
      default:
        return COLORS.gray400;
    }
  };

  const getStatusText = (status?: string) => {
    switch (status) {
      case 'enterprise':
        return 'Enterprise';
      case 'beta':
        return 'Beta';
      case 'available':
        return 'Available';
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
            Enterprise Analytics
          </Text>
          <Text style={[TEXT_STYLES.body, { color: COLORS.textSecondary }]}>
            Advanced AI-powered analytics and compliance tools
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
              Enterprise Services Status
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

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: SPACING.sm }}>
                <View style={{ alignItems: 'center' }}>
                  <Text style={[TEXT_STYLES.h2, { color: COLORS.primary }]}>
                    {analyticsStats?.ml?.total_models || 0}
                  </Text>
                  <Text style={[TEXT_STYLES.caption, { color: COLORS.textSecondary }]}>
                    ML Models
                  </Text>
                </View>
                <View style={{ alignItems: 'center' }}>
                  <Text style={[TEXT_STYLES.h2, { color: COLORS.primary }]}>
                    {analyticsStats?.analytics?.total_events || 0}
                  </Text>
                  <Text style={[TEXT_STYLES.caption, { color: COLORS.textSecondary }]}>
                    Events
                  </Text>
                </View>
                <View style={{ alignItems: 'center' }}>
                  <Text style={[TEXT_STYLES.h2, { color: COLORS.primary }]}>
                    {analyticsStats?.compliance?.total_checks || 0}
                  </Text>
                  <Text style={[TEXT_STYLES.caption, { color: COLORS.textSecondary }]}>
                    Checks
                  </Text>
                </View>
              </View>
            </View>
          ) : (
            <Text style={[TEXT_STYLES.body, { color: COLORS.textSecondary }]}>
              Checking enterprise services...
            </Text>
          )}
        </Card>

        {/* Analytics Sections */}
        {analyticsSections.map((section, index) => (
          <Card key={index} style={{ marginBottom: SPACING.lg }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
              <View style={{
                width: 50,
                height: 50,
                borderRadius: 25,
                backgroundColor: COLORS.primary + '20',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: SPACING.md}}>
                <Ionicons name={section.icon} size={24} color={COLORS.primary} />
              </View>

              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.xs }}>
                  <Text style={[TEXT_STYLES.h3, { color: COLORS.text, flex: 1 }]}>
                    {section.title}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    {section.stats && (
                      <Text style={[TEXT_STYLES.caption, { color: COLORS.primary, marginRight: SPACING.sm }]}>
                        {section.stats}
                      </Text>
                    )}
                    <Badge
                      text={getStatusText(section.status)}
                      color={getStatusColor(section.status)}
                    />
                  </View>
                </View>

                <Text style={[TEXT_STYLES.body, { color: COLORS.textSecondary, marginBottom: SPACING.md }]}>
                  {section.description}
                </Text>

                <Button
                  title="Try Feature"
                  onPress={section.action}
                  disabled={loading}
                  loading={loading}
                  style={{ alignSelf: 'flex-start' }}
                />
              </View>
            </View>
          </Card>
        ))}

        {/* Enterprise Features Info */}
        <Card style={{ marginBottom: SPACING.xl }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.md }}>
            <Ionicons name="business" size={24} color={COLORS.primary} />
            <Text style={[TEXT_STYLES.h3, { color: COLORS.text, marginLeft: SPACING.sm }]}>
              Enterprise Features
            </Text>
          </View>

          <Text style={[TEXT_STYLES.body, { color: COLORS.textSecondary, marginBottom: SPACING.sm }]}>
            These advanced analytics and AI-powered features are designed for enterprise-grade applications with:
          </Text>

          <View style={{ marginLeft: SPACING.md }}>
            <Text style={[TEXT_STYLES.body, { color: COLORS.textSecondary, marginBottom: SPACING.xs }]}>
              • Machine Learning model management and predictions
            </Text>
            <Text style={[TEXT_STYLES.body, { color: COLORS.textSecondary, marginBottom: SPACING.xs }]}>
              • Real-time analytics dashboards and event tracking
            </Text>
            <Text style={[TEXT_STYLES.body, { color: COLORS.textSecondary, marginBottom: SPACING.xs }]}>
              • Comprehensive audit logging and compliance monitoring
            </Text>
            <Text style={[TEXT_STYLES.body, { color: COLORS.textSecondary, marginBottom: SPACING.xs }]}>
              • Automated data exports and business intelligence reports
            </Text>
          </View>
        </Card>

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
            justifyContent: 'center'}}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        )}
      </View>
    </ScrollView>
  );
};

export default EnterpriseAnalyticsScreen;


