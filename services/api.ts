import { Platform } from 'react-native';
import config from '../config';

// Conditionally import SecureStore only on native platforms
let SecureStore: any = null;
if (Platform.OS !== 'web') {
  try {
    SecureStore = require('expo-secure-store');
  } catch (error) {
    console.warn('[API] Failed to load expo-secure-store:', error);
    SecureStore = null;
  }
}

// Web-compatible storage fallback
const getStorage = () => {
  if (Platform.OS === 'web') {
    return {
      getItem: (key: string) => {
        try {
          return Promise.resolve(localStorage.getItem(key));
        } catch {
          return Promise.resolve(null);
        }
      },
      setItem: (key: string, value: string) => {
        try {
          // Only set if value is a valid string
          if (typeof value === 'string' && value !== 'undefined' && value !== 'null') {
            localStorage.setItem(key, value);
          } else {
            localStorage.removeItem(key); // Remove invalid values
          }
          return Promise.resolve();
        } catch {
          return Promise.resolve();
        }
      },
      removeItem: (key: string) => {
        try {
          localStorage.removeItem(key);
          return Promise.resolve();
        } catch {
          return Promise.resolve();
        }
      }
    };
  }
  return require('@react-native-async-storage/async-storage').default;
};

const storage = getStorage();

// Base API configuration
const API_BASE_URL = config.API_BASE_URL;

class ApiService {
  private baseURL: string;
  private token: string | null = null;
  private refreshToken: string | null = null;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
  }

  // Authentication methods
  async setToken(token: string | null) {
    if (!token || token === 'undefined' || token === 'null' || typeof token !== 'string') {
      this.token = null;
      await storage.removeItem('authToken');
      return;
    }

    this.token = token;
    await storage.setItem('authToken', token);
  }

  async getToken(): Promise<string | null> {
    if (!this.token) {
      this.token = await storage.getItem('authToken');
      // Ensure we never store undefined - convert to null
      if (this.token === undefined) {
        this.token = null;
      }
    }
    return this.token;
  }

  async setRefreshToken(refreshToken: string | null) {
    if (!refreshToken || refreshToken === 'undefined' || refreshToken === 'null' || typeof refreshToken !== 'string') {
      this.refreshToken = null;
      if (Platform.OS === 'web') {
        await storage.removeItem('refreshToken');
      } else if (SecureStore) {
        try {
          await SecureStore.deleteItemAsync('refreshToken');
        } catch (error) {
          console.warn('[API] Failed to delete refreshToken from SecureStore:', error);
        }
      }
      return;
    }

    this.refreshToken = refreshToken;
    if (Platform.OS === 'web') {
      await storage.setItem('refreshToken', refreshToken);
    } else if (SecureStore) {
      try {
        await SecureStore.setItemAsync('refreshToken', refreshToken);
      } catch (error) {
        console.warn('[API] Failed to save refreshToken to SecureStore:', error);
        // Fallback to regular storage
        await storage.setItem('refreshToken', refreshToken);
      }
    } else {
      // Fallback when SecureStore unavailable
      await storage.setItem('refreshToken', refreshToken);
    }
  }

  async getRefreshToken(): Promise<string | null> {
    if (!this.refreshToken) {
      if (Platform.OS === 'web') {
        this.refreshToken = await storage.getItem('refreshToken');
      } else if (SecureStore) {
        try {
          this.refreshToken = await SecureStore.getItemAsync('refreshToken');
        } catch (error) {
          console.warn('[API] Failed to get refreshToken from SecureStore:', error);
          // Fallback to regular storage
          this.refreshToken = await storage.getItem('refreshToken');
        }
      } else {
        // Fallback when SecureStore unavailable
        this.refreshToken = await storage.getItem('refreshToken');
      }
      if (this.refreshToken === undefined) {
        this.refreshToken = null;
      }
    }
    return this.refreshToken;
  }

  async clearToken() {
    this.token = null;
    await storage.removeItem('authToken');
  }

  async clearRefreshToken() {
    this.refreshToken = null;
    if (Platform.OS === 'web') {
      await storage.removeItem('refreshToken');
    } else if (SecureStore) {
      try {
        await SecureStore.deleteItemAsync('refreshToken');
      } catch (error) {
        console.warn('[API] Failed to clear refreshToken from SecureStore:', error);
      }
    }
  }

  // Test connectivity to backend
  async testConnection(): Promise<boolean> {
    try {
      console.log('[API] Testing connection to backend...');
      // Use the base URL without /api/v1 for health check
      const baseUrl = this.baseURL.replace('/api/v1', '');
      console.log('[API] Testing URL:', `${baseUrl}/health`);
      const response = await fetch(`${baseUrl}/health`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      console.log(`[API] Connection test result: ${response.status}`);
      return response.ok;
    } catch (error) {
      console.error('[API] Connection test failed:', error);
      return false;
    }
  }

  async refreshAccessToken(): Promise<string> {
    const refreshToken = await this.getRefreshToken();
    if (!refreshToken) {
      throw new Error('Refresh token not found');
    }

    const url = `${this.baseURL}/auth/refresh-token`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refreshToken }),
    });

    const data = await response.json();
    if (!response.ok) {
      const msg = data?.message || 'Token refresh failed';
      throw new Error(msg);
    }

    const newAccessToken = data?.data?.accessToken;
    if (!newAccessToken) {
      throw new Error('Token refresh failed');
    }

    await this.setToken(newAccessToken);
    return newAccessToken;
  }

  // HTTP methods with authentication
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = await this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as any),
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const url = `${this.baseURL}${endpoint}`;
    console.log(`[API] Making request to: ${url}`);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      console.log(`[API] Response status: ${response.status} ${response.statusText}`);

      if (!response.ok) {
        if (response.status === 401) {
          // Token expired or invalid
          await this.clearToken();
          throw new Error('Authentication required');
        }

        // Try to get error details from response
        let errorMessage = `API Error: ${response.status} ${response.statusText}`;
        try {
          const errorData = await response.json();
          if (errorData.message) {
            errorMessage = errorData.message;
          }
        } catch (parseError) {
          // Ignore parse errors for error responses
        }

        throw new Error(errorMessage);
      }

      return response.json();
    } catch (error) {
      const err = error as any;
      if (err?.name === 'AbortError') {
        console.error(`[API] Request timed out for ${url}`);
        throw new Error('Network request timed out. Please check your connection.');
      }
      console.error(`[API] Request failed for ${url}:`, err);
      throw err;
    }
  }

  // Authentication endpoints
  async login(email: string, password: string) {
    const response = await this.request<{
      success: boolean;
      message: string;
      data: { user: any; session: { accessToken: string; refreshToken: string; expiresAt: string } }
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    // Transform backend response to expected format
    const token = response.data.session.accessToken;
    const refreshToken = response.data.session.refreshToken;
    await this.setToken(token);
    await this.setRefreshToken(refreshToken);
    return {
      token,
      refreshToken,
      user: response.data.user
    };
  }

  async register(userData: any) {
    const response = await this.request<{
      success: boolean;
      message: string;
      data: { token: string; refreshToken: string; user: any }
    }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });

    // Transform backend response to expected format
    const token = response.data.token;
    const refreshToken = response.data.refreshToken;
    await this.setToken(token);
    await this.setRefreshToken(refreshToken);
    return {
      token,
      refreshToken,
      user: response.data.user
    };
  }

  async logout() {
    try {
      // Call logout endpoint with current token
      await this.request('/auth/logout', { method: 'POST' });
    } finally {
      // Always clear token, even if logout API call fails
      await this.clearToken();
      await this.clearRefreshToken();
    }
  }

  // User endpoints
  async getProfile() {
    const response = await this.request<any>('/profile');
    const profile = response?.data?.profile ?? response?.data?.user ?? response?.profile ?? response?.user;
    return { user: profile };
  }

  async updateProfile(userData: any) {
    const response = await this.request<any>('/profile', {
      method: 'PUT',
      body: JSON.stringify(userData),
    });
    const profile = response?.data?.profile ?? response?.data?.user ?? response?.profile ?? response?.user;
    return { user: profile };
  }

  async getBalance() {
    return this.request<{ balance: number }>('/user/balance');
  }

  // Transaction endpoints
  async getTransactions(page = 1, limit = 20) {
    return this.request<{
      transactions: any[];
      total: number;
      page: number;
      hasMore: boolean;
    }>(`/transactions?page=${page}&limit=${limit}`);
  }

  async getTransaction(transactionId: string) {
    return this.request<{ transaction: any }>(`/transactions/${transactionId}`);
  }

  async sendMoney(recipientId: string, amount: number, note?: string) {
    return this.request<{ transaction: any }>('/transactions/send', {
      method: 'POST',
      body: JSON.stringify({ recipientId, amount, note }),
    });
  }

  // Payment methods
  async getPaymentMethods() {
    return this.request<{ cards: any[]; devices: any[] }>('/payment-methods');
  }

  async addPaymentMethod(methodData: any) {
    return this.request<{ method: any }>('/payment-methods', {
      method: 'POST',
      body: JSON.stringify(methodData),
    });
  }

  async updatePaymentMethod(methodId: string, methodData: any) {
    return this.request<{ method: any }>(`/payment-methods/${methodId}`, {
      method: 'PUT',
      body: JSON.stringify(methodData),
    });
  }

  async deletePaymentMethod(methodId: string) {
    return this.request(`/payment-methods/${methodId}`, {
      method: 'DELETE',
    });
  }

  async getPaymentDevices() {
    return this.request<any>('/payment/devices');
  }

  async registerPaymentDevice(payload: {
    deviceType: string;
    deviceName: string;
    nfcId?: string | null;
    serialNumber?: string | null;
  }) {
    return this.request<any>('/payment/devices', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async updatePaymentDevice(deviceId: string, payload: { status?: string; deviceName?: string }) {
    return this.request<any>(`/payment/devices/${deviceId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  async deletePaymentDevice(deviceId: string) {
    return this.request<any>(`/payment/devices/${deviceId}`, {
      method: 'DELETE',
    });
  }

  // NFC Payments
  async processNFCPayment(deviceId: string, amount: number, merchantData: any) {
    return this.request<{ transaction: any }>('/payments/nfc', {
      method: 'POST',
      body: JSON.stringify({ deviceId, amount, merchantData }),
    });
  }

  // QR Code payments
  async generateQRPayment(amount: number, description?: string) {
    return this.request<{ qrCode: string; paymentId: string }>('/payments/qr/generate', {
      method: 'POST',
      body: JSON.stringify({ amount, description }),
    });
  }

  async processQRPayment(qrData: string) {
    return this.request<{ transaction: any }>('/payments/qr/process', {
      method: 'POST',
      body: JSON.stringify({ qrData }),
    });
  }

  // Top-up endpoints
  async getTopupGateways() {
    return this.request<{ gateways: any[] }>('/topup/gateways');
  }

  async initiateTopup(gatewayId: string, amount: number, paymentData?: any) {
    return this.request<{ topup: any }>('/topup/initiate', {
      method: 'POST',
      body: JSON.stringify({ gatewayId, amount, paymentData }),
    });
  }

  // Agent endpoints
  async getNearbyAgents(lat: number, lng: number, radius = 5000) {
    return this.request<{ agents: any[] }>(
      `/agents/nearby?lat=${lat}&lng=${lng}&radius=${radius}`
    );
  }

  async requestAgentTopup(agentId: string, amount: number) {
    return this.request<{ request: any }>('/agents/topup-request', {
      method: 'POST',
      body: JSON.stringify({ agentId, amount }),
    });
  }

  // Biometric endpoints
  async registerBiometric(biometricData: any) {
    return this.request<{ success: boolean }>('/biometric/register', {
      method: 'POST',
      body: JSON.stringify(biometricData),
    });
  }

  async verifyBiometric(biometricToken: string) {
    return this.request<{ verified: boolean }>('/biometric/verify', {
      method: 'POST',
      body: JSON.stringify({ token: biometricToken }),
    });
  }

  // Receipt endpoints
  async getReceipt(transactionId: string) {
    return this.request<{ receipt: any }>(`/receipts/${transactionId}`);
  }

  async generateReceipt(transactionId: string) {
    return this.request<{ receipt: any; qrCode: string }>(`/receipts/${transactionId}/generate`, {
      method: 'POST',
    });
  }

  async setTransactionPin(pin: string, pinConfirm: string) {
    return this.request<any>('/settings/transaction-pin', {
      method: 'POST',
      body: JSON.stringify({ pin, pinConfirm }),
    });
  }

  async changeTransactionPin(currentPin: string, newPin: string, newPinConfirm: string) {
    return this.request<any>('/settings/transaction-pin', {
      method: 'PUT',
      body: JSON.stringify({ currentPin, newPin, newPinConfirm }),
    });
  }

  async loadOfflineBudget(payload: { deviceId: string; amount: number; currency?: string; pin: string }) {
    return this.request<any>('/payment/offline-budget/load', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async unloadOfflineBudget(payload: { deviceId: string; pin: string }) {
    return this.request<any>('/payment/offline-budget/unload', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }
}

// Create and export API instance
console.log('[API] Base URL:', API_BASE_URL);
const apiService = new ApiService(API_BASE_URL);
export { apiService };
export default apiService;

// Export types for TypeScript
export type ApiResponse<T> = {
  data: T;
  message?: string;
  success: boolean;
};

export type PaginatedResponse<T> = {
  data: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
};