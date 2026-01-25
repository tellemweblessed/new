import axios from 'axios';
import { API_BASE_URL } from '../config';

// Types for Enterprise Analytics API
export interface MLModel {
  id: string;
  name: string;
  type: string;
  description?: string;
  status: string;
  accuracy?: number;
  version: number;
  created_at: string;
}

export interface MLPrediction {
  id: string;
  prediction_result: any;
  confidence: number;
  status: string;
  created_at: string;
}

export interface AnalyticsDashboard {
  id: string;
  name: string;
  description?: string;
  layout: string;
  is_public: boolean;
  created_at: string;
}

export interface AnalyticsEvent {
  id: string;
  event_type: string;
  event_category?: string;
  event_value?: number;
  created_at: string;
}

export interface AuditLog {
  id: string;
  action: string;
  resource_type: string;
  status: string;
  description?: string;
  created_at: string;
}

export interface SecurityEvent {
  id: string;
  event_type: string;
  severity: string;
  description: string;
  reviewed: boolean;
  created_at: string;
}

export interface ComplianceCheck {
  id: string;
  check_type: string;
  status: string;
  check_result?: any;
  created_at: string;
}

export interface DataExport {
  id: string;
  export_type: string;
  data_category: string;
  status: string;
  row_count: number;
  created_at: string;
}

export interface ReportTemplate {
  id: string;
  name: string;
  report_type: string;
  description?: string;
  is_public: boolean;
}

export interface GeneratedReport {
  id: string;
  title: string;
  status: string;
  generated_at: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// Enterprise Analytics API Service Class
export class EnterpriseApiService {
  private baseURL: string;

  constructor(baseURL: string = API_BASE_URL) {
    this.baseURL = baseURL;
  }

  private async request<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    endpoint: string,
    data?: any,
    params?: Record<string, any>
  ): Promise<T> {
    try {
      const config = {
        method,
        url: `${this.baseURL}/api/enterprise${endpoint}`,
        data,
        params,
        headers: {
          'Content-Type': 'application/json',
        },
      };

      // Add auth token if available
      const token = await this.getAuthToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }

      const response = await axios(config);
      return response.data;
    } catch (error: any) {
      console.error(`Enterprise API ${method} ${endpoint} error:`, error);
      throw error.response?.data || error;
    }
  }

  private async getAuthToken(): Promise<string | null> {
    try {
      // Get token from storage - implement based on your auth system
      return 'your-enterprise-jwt-token-here';
    } catch (error) {
      return null;
    }
  }

  // ==========================================
  // ML MODELS METHODS
  // ==========================================

  async createMLModel(model: {
    name: string;
    type: string;
    description?: string;
    config?: any;
  }): Promise<ApiResponse<MLModel>> {
    return this.request<ApiResponse<MLModel>>('POST', '/ml/models', model);
  }

  async getMLModels(filters?: { status?: string; type?: string }): Promise<ApiResponse<MLModel[]>> {
    return this.request<ApiResponse<MLModel[]>>('GET', '/ml/models', undefined, filters);
  }

  async getMLModel(modelId: string): Promise<ApiResponse<MLModel>> {
    return this.request<ApiResponse<MLModel>>('GET', `/ml/models/${modelId}`);
  }

  async updateMLModel(modelId: string, updates: any): Promise<ApiResponse<any>> {
    return this.request<ApiResponse<any>>('PUT', `/ml/models/${modelId}`, updates);
  }

  async deleteMLModel(modelId: string): Promise<ApiResponse<any>> {
    return this.request<ApiResponse<any>>('DELETE', `/ml/models/${modelId}`);
  }

  async createPrediction(modelId: string, inputData: any): Promise<ApiResponse<MLPrediction>> {
    return this.request<ApiResponse<MLPrediction>>('POST', `/ml/models/${modelId}/predictions`, {
      input_data: inputData,
    });
  }

  async getModelPredictions(modelId: string): Promise<ApiResponse<MLPrediction[]>> {
    return this.request<ApiResponse<MLPrediction[]>>('GET', `/ml/models/${modelId}/predictions`);
  }

  // ==========================================
  // ANALYTICS DASHBOARDS METHODS
  // ==========================================

  async createDashboard(dashboard: {
    name: string;
    description?: string;
    layout?: string;
    settings?: any;
    is_public?: boolean;
  }): Promise<ApiResponse<AnalyticsDashboard>> {
    return this.request<ApiResponse<AnalyticsDashboard>>('POST', '/analytics/dashboards', dashboard);
  }

  async getDashboards(): Promise<ApiResponse<AnalyticsDashboard[]>> {
    return this.request<ApiResponse<AnalyticsDashboard[]>>('GET', '/analytics/dashboards');
  }

  async getDashboard(dashboardId: string): Promise<ApiResponse<AnalyticsDashboard>> {
    return this.request<ApiResponse<AnalyticsDashboard>>('GET', `/analytics/dashboards/${dashboardId}`);
  }

  async createWidget(dashboardId: string, widget: {
    widget_type: string;
    title: string;
    data_config: any;
    position_x?: number;
    position_y?: number;
    width?: number;
    height?: number;
  }): Promise<ApiResponse<any>> {
    return this.request<ApiResponse<any>>('POST', `/analytics/dashboards/${dashboardId}/widgets`, widget);
  }

  // ==========================================
  // ANALYTICS EVENTS METHODS
  // ==========================================

  async trackEvent(event: {
    event_type: string;
    event_category?: string;
    event_action?: string;
    event_label?: string;
    event_value?: number;
    event_properties?: any;
    session_id?: string;
  }): Promise<ApiResponse<AnalyticsEvent>> {
    return this.request<ApiResponse<AnalyticsEvent>>('POST', '/analytics/events', event);
  }

  async getEvents(options?: {
    event_type?: string;
    limit?: number;
  }): Promise<ApiResponse<AnalyticsEvent[]>> {
    return this.request<ApiResponse<AnalyticsEvent[]>>('GET', '/analytics/events', undefined, options);
  }

  // ==========================================
  // AUDIT LOGS METHODS
  // ==========================================

  async createAuditLog(log: {
    action: string;
    resource_type: string;
    resource_id?: string;
    changes?: any;
    description?: string;
  }): Promise<ApiResponse<AuditLog>> {
    return this.request<ApiResponse<AuditLog>>('POST', '/audit/logs', log);
  }

  async getAuditLogs(options?: {
    action?: string;
    resource_type?: string;
    limit?: number;
  }): Promise<ApiResponse<AuditLog[]>> {
    return this.request<ApiResponse<AuditLog[]>>('GET', '/audit/logs', undefined, options);
  }

  // ==========================================
  // SECURITY EVENTS METHODS
  // ==========================================

  async createSecurityEvent(event: {
    event_type: string;
    severity?: string;
    description: string;
    details?: any;
  }): Promise<ApiResponse<SecurityEvent>> {
    return this.request<ApiResponse<SecurityEvent>>('POST', '/security/events', event);
  }

  async getSecurityEvents(options?: {
    severity?: string;
    reviewed?: boolean;
    limit?: number;
  }): Promise<ApiResponse<SecurityEvent[]>> {
    return this.request<ApiResponse<SecurityEvent[]>>('GET', '/security/events', undefined, options);
  }

  // ==========================================
  // COMPLIANCE METHODS
  // ==========================================

  async createComplianceRule(rule: {
    name: string;
    rule_type: string;
    rule_definition: any;
    jurisdiction?: string;
    severity?: number;
  }): Promise<ApiResponse<any>> {
    return this.request<ApiResponse<any>>('POST', '/compliance/rules', rule);
  }

  async runComplianceCheck(check: {
    rule_id: string;
    check_type: string;
    check_data: any;
  }): Promise<ApiResponse<ComplianceCheck>> {
    return this.request<ApiResponse<ComplianceCheck>>('POST', '/compliance/checks', check);
  }

  // ==========================================
  // DATA EXPORTS METHODS
  // ==========================================

  async createExport(exportRequest: {
    export_type: string;
    data_category: string;
    filters?: any;
  }): Promise<ApiResponse<DataExport>> {
    return this.request<ApiResponse<DataExport>>('POST', '/exports', exportRequest);
  }

  async getExports(): Promise<ApiResponse<DataExport[]>> {
    return this.request<ApiResponse<DataExport[]>>('GET', '/exports');
  }

  // ==========================================
  // REPORTS METHODS
  // ==========================================

  async createReportTemplate(template: {
    name: string;
    report_type: string;
    template_config: any;
    description?: string;
    is_public?: boolean;
  }): Promise<ApiResponse<ReportTemplate>> {
    return this.request<ApiResponse<ReportTemplate>>('POST', '/reports/templates', template);
  }

  async getReportTemplates(): Promise<ApiResponse<ReportTemplate[]>> {
    return this.request<ApiResponse<ReportTemplate[]>>('GET', '/reports/templates');
  }

  async generateReport(report: {
    template_id: string;
    title: string;
    summary?: string;
  }): Promise<ApiResponse<GeneratedReport>> {
    return this.request<ApiResponse<GeneratedReport>>('POST', '/reports/generate', report);
  }

  async getReports(): Promise<ApiResponse<GeneratedReport[]>> {
    return this.request<ApiResponse<GeneratedReport[]>>('GET', '/reports');
  }

  // ==========================================
  // UTILITY METHODS
  // ==========================================

  async getServiceHealth(): Promise<any> {
    try {
      const response = await axios.get(`${this.baseURL}/health`);
      return response.data;
    } catch (error: any) {
      console.error('Enterprise health check error:', error);
      throw error.response?.data || error;
    }
  }

  // Analytics summary
  async getAnalyticsSummary(days: number = 30): Promise<any> {
    // This would require a custom endpoint, for now return mock data
    return {
      success: true,
      data: {
        total_events: 1250,
        unique_sessions: 89,
        page_views: 543,
        payments_completed: 67,
        avg_session_duration: 245,
      },
    };
  }

  // ML model statistics
  async getMLStats(): Promise<any> {
    // This would require a custom endpoint, for now return mock data
    return {
      success: true,
      data: {
        total_models: 5,
        active_models: 3,
        total_predictions: 1250,
        avg_accuracy: 0.87,
      },
    };
  }

  // Compliance statistics
  async getComplianceStats(): Promise<any> {
    // This would require a custom endpoint, for now return mock data
    return {
      success: true,
      data: {
        total_checks: 500,
        passed_checks: 485,
        failed_checks: 15,
        pending_reviews: 3,
      },
    };
  }
}

// Export singleton instance
export const enterpriseApi = new EnterpriseApiService();

// Export individual methods for convenience
export const {
  createMLModel,
  getMLModels,
  trackEvent,
  createAuditLog,
  createSecurityEvent,
  runComplianceCheck,
  createExport,
  generateReport,
} = enterpriseApi;
