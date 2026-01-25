import axios from 'axios';
import { API_BASE_URL } from '../config';

// Types for Advanced Features API
export interface GraphQLQueryRequest {
  query: string;
  operationName?: string;
  variables?: Record<string, any>;
}

export interface GraphQLQueryResponse {
  success: boolean;
  data?: any;
  executionTime: number;
  cached: boolean;
  queryId: string;
  error?: string;
}

export interface GraphQLSchemaResponse {
  success: boolean;
  version: string;
  schema: string;
  publishedAt?: string;
}

export interface Subscription {
  id: string;
  event_type: string;
  filter?: Record<string, any>;
  is_active: boolean;
  created_at: string;
}

export interface NotificationTemplate {
  id: string;
  name: string;
  type: string;
  title: string;
  message: string;
}

export interface SentNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  read_at?: string;
  created_at: string;
}

export interface SDKVersion {
  sdk_name: string;
  version: string;
  release_notes?: string;
  download_url: string;
  created_at: string;
}

export interface SDKUsage {
  sdk_name: string;
  total_requests: number;
  unique_users: number;
  percentage: string;
}

export interface CacheStats {
  hit_rate: number;
  total_requests: number;
  total_hits: number;
  total_misses: number;
  avg_load_time_ms: string;
}

export interface PerformanceMetric {
  endpoint: string;
  method: string;
  response_time_ms: number;
  status_code: number;
  created_at: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  pagination?: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}

// Advanced Features API Service Class
export class AdvancedApiService {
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
        url: `${this.baseURL}/api/advanced${endpoint}`,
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
      console.error(`Advanced API ${method} ${endpoint} error:`, error);
      throw error.response?.data || error;
    }
  }

  private async getAuthToken(): Promise<string | null> {
    try {
      // Get token from storage - implement based on your auth system
      // This is a placeholder - replace with your actual token retrieval
      return 'your-jwt-token-here';
    } catch (error) {
      return null;
    }
  }

  // ==========================================
  // GRAPHQL API METHODS
  // ==========================================

  async executeGraphQLQuery(request: GraphQLQueryRequest): Promise<GraphQLQueryResponse> {
    return this.request<GraphQLQueryResponse>('POST', '/graphql', request);
  }

  async getGraphQLSchema(): Promise<GraphQLSchemaResponse> {
    return this.request<GraphQLSchemaResponse>('GET', '/graphql/schema');
  }

  async getGraphQLQueries(limit: number = 50): Promise<ApiResponse<any[]>> {
    return this.request<ApiResponse<any[]>>('GET', '/graphql/queries', undefined, { limit });
  }

  async getGraphQLInsights(): Promise<ApiResponse<any>> {
    return this.request<ApiResponse<any>>('GET', '/graphql/insights');
  }

  // ==========================================
  // WEBSOCKET EVENTS METHODS
  // ==========================================

  async getSubscriptions(): Promise<ApiResponse<Subscription[]>> {
    return this.request<ApiResponse<Subscription[]>>('GET', '/subscriptions');
  }

  async subscribeToEvent(
    eventType: string,
    filter?: Record<string, any>,
    connectionId?: string
  ): Promise<ApiResponse<any>> {
    return this.request<ApiResponse<any>>('POST', '/subscribe', {
      event_type: eventType,
      filter,
      connection_id: connectionId,
    });
  }

  async unsubscribeFromEvent(subscriptionId: string): Promise<ApiResponse<any>> {
    return this.request<ApiResponse<any>>('DELETE', `/subscription/${subscriptionId}`);
  }

  async getPendingEvents(limit: number = 50, status: string = 'pending'): Promise<ApiResponse<any[]>> {
    return this.request<ApiResponse<any[]>>('GET', '/events', undefined, { limit, status });
  }

  // ==========================================
  // NOTIFICATIONS METHODS
  // ==========================================

  async sendNotification(
    recipientId: string,
    type: string,
    title: string,
    message: string,
    data?: Record<string, any>
  ): Promise<ApiResponse<SentNotification>> {
    return this.request<ApiResponse<SentNotification>>('POST', '/notifications/send', {
      recipient_id: recipientId,
      type,
      title,
      message,
      data,
    });
  }

  async getNotifications(options: {
    limit?: number;
    type?: string;
    read?: boolean;
  } = {}): Promise<ApiResponse<SentNotification[]>> {
    return this.request<ApiResponse<SentNotification[]>>('GET', '/notifications', undefined, options);
  }

  async markNotificationAsRead(notificationId: string): Promise<ApiResponse<any>> {
    return this.request<ApiResponse<any>>('PUT', `/notification/${notificationId}/read`);
  }

  async getNotificationTemplates(): Promise<ApiResponse<NotificationTemplate[]>> {
    return this.request<ApiResponse<NotificationTemplate[]>>('GET', '/templates');
  }

  // ==========================================
  // SDK MANAGEMENT METHODS
  // ==========================================

  async getAvailableSDKs(): Promise<ApiResponse<{ name: string }[]>> {
    return this.request<ApiResponse<{ name: string }[]>>('GET', '/sdks');
  }

  async getSDKVersions(sdkName: string): Promise<ApiResponse<SDKVersion[]>> {
    return this.request<ApiResponse<SDKVersion[]>>('GET', `/sdk/${sdkName}/versions`);
  }

  async trackSDKUsage(usage: {
    sdk_name: string;
    sdk_version: string;
    language?: string;
    platform?: string;
    endpoint?: string;
    request_count?: number;
  }): Promise<ApiResponse<any>> {
    return this.request<ApiResponse<any>>('POST', '/sdk/usage', usage);
  }

  async getSDKUsageStats(options: {
    sdk_name?: string;
    days?: number;
    limit?: number;
  } = {}): Promise<ApiResponse<SDKUsage[]>> {
    return this.request<ApiResponse<SDKUsage[]>>('GET', '/sdk/usage', undefined, options);
  }

  async createSDKVersion(version: {
    sdk_name: string;
    version: string;
    release_notes?: string;
    download_url: string;
  }): Promise<ApiResponse<SDKVersion>> {
    return this.request<ApiResponse<SDKVersion>>('POST', '/sdk/version', version);
  }

  // ==========================================
  // PERFORMANCE MONITORING METHODS
  // ==========================================

  async getCacheStats(): Promise<ApiResponse<CacheStats>> {
    return this.request<ApiResponse<CacheStats>>('GET', '/performance/cache');
  }

  async getPerformanceMetrics(options: {
    days?: number;
    limit?: number;
  } = {}): Promise<ApiResponse<PerformanceMetric[]>> {
    return this.request<ApiResponse<PerformanceMetric[]>>('GET', '/performance/metrics', undefined, options);
  }

  async recordPerformanceMetric(metric: {
    endpoint?: string;
    method?: string;
    response_time_ms?: number;
    status_code?: number;
    request_size?: number;
    response_size?: number;
  }): Promise<ApiResponse<PerformanceMetric>> {
    return this.request<ApiResponse<PerformanceMetric>>('POST', '/performance/metric', metric);
  }

  async getPerformanceTraces(options: {
    limit?: number;
    trace_id?: string;
    service_name?: string;
  } = {}): Promise<ApiResponse<any[]>> {
    return this.request<ApiResponse<any[]>>('GET', '/performance/traces', undefined, options);
  }

  // ==========================================
  // UTILITY METHODS
  // ==========================================

  async getServiceHealth(): Promise<any> {
    try {
      const response = await axios.get(`${this.baseURL}/health`);
      return response.data;
    } catch (error: any) {
      console.error('Health check error:', error);
      throw error.response?.data || error;
    }
  }

  // Batch operations for better performance
  async sendBulkNotifications(
    notifications: Array<{
      recipient_id: string;
      type: string;
      title: string;
      message: string;
      data?: Record<string, any>;
    }>
  ): Promise<ApiResponse<SentNotification[]>> {
    // Note: This would require a bulk endpoint in the backend
    // For now, we'll send them sequentially
    const results: SentNotification[] = [];

    for (const notification of notifications) {
      try {
        const result = await this.sendNotification(
          notification.recipient_id,
          notification.type,
          notification.title,
          notification.message,
          notification.data
        );
        if (result.success && result.data) {
          results.push(result.data);
        }
      } catch (error) {
        console.error('Failed to send bulk notification:', error);
      }
    }

    return {
      success: true,
      data: results,
    };
  }
}

// Export singleton instance
export const advancedApi = new AdvancedApiService();

// Export individual methods for convenience
export const {
  executeGraphQLQuery,
  getGraphQLSchema,
  getSubscriptions,
  subscribeToEvent,
  sendNotification,
  getNotifications,
  getAvailableSDKs,
  getPerformanceMetrics,
} = advancedApi;
