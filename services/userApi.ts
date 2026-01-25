import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import config from '../config';

// API Configuration
const API_BASE_URL = config.API_BASE_URL; // User management backend
const REQUEST_TIMEOUT = 30000;

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('authToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error('Error getting auth token:', error);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = await AsyncStorage.getItem('refreshToken');
        if (refreshToken) {
          const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
            refreshToken,
          });

          const { accessToken, refreshToken: newRefreshToken } = response.data.data.tokens;

          await AsyncStorage.setItem('authToken', accessToken);
          await AsyncStorage.setItem('refreshToken', newRefreshToken);

          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        }
      } catch (refreshError) {
        // Token refresh failed, logout user
        await AsyncStorage.multiRemove(['authToken', 'refreshToken', 'user']);
        // You might want to navigate to login screen here
      }
    }

    return Promise.reject(error);
  }
);

// Types
export interface User {
  id: string;
  email: string;
  username?: string;
  phone_number?: string;
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  gender?: string;
  nationality?: string;
  address?: any;
  profile_picture_url?: string;
  timezone: string;
  language: string;
  is_verified: boolean;
  is_active: boolean;
  is_locked: boolean;
  locked_until?: string;
  mfa_enabled: boolean;
  preferences: any;
  created_at: string;
  updated_at: string;
  roles?: string[];
  permissions?: string[];
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: string;
}

export interface LoginResponse {
  user: User;
  tokens: AuthTokens;
  requires_mfa: boolean;
}

export interface RegisterData {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  username?: string;
  acceptTerms?: boolean;
}

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
  deviceFingerprint?: string;
}

export interface UserProfile {
  id: string;
  phone_number?: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  username?: string;
  profile_picture_url?: string;
  date_of_birth?: string;
  gender?: string;
  nationality?: string;
  address?: any;
  timezone: string;
  language: string;
  preferences: any;
  created_at: string;
}

export interface UpdateProfileData {
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  username?: string;
  dateOfBirth?: string;
  gender?: string;
  nationality?: string;
  address?: any;
  timezone?: string;
  language?: string;
}

export interface ChangePasswordData {
  currentPassword: string;
  newPassword: string;
}

export interface MFASetup {
  secret: string;
  qrCode: string;
  backupCodes: string[];
}

export interface Role {
  id: string;
  name: string;
  display_name: string;
  description?: string;
  priority: number;
  created_at: string;
  updated_at: string;
}

export interface Permission {
  id: string;
  name: string;
  display_name: string;
  resource: string;
  action: string;
  created_at: string;
  updated_at: string;
}

export interface OnboardingProgress {
  user_id: string;
  completed_steps: number;
  total_steps: number;
  current_step?: string;
  is_complete: boolean;
  completion_percentage: number;
}

export interface KycDocument {
  id: string;
  document_type: string;
  document_number?: string;
  file_path: string;
  status: 'pending' | 'approved' | 'rejected';
  rejection_reason?: string;
  uploaded_at: string;
  reviewed_at?: string;
}

// API Response types
interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  pagination?: {
    total: number;
    limit: number;
    offset: number;
    pages: number;
  };
}

// User API Service Class
export class UserApiService {
  // Authentication methods
  async register(userData: RegisterData): Promise<{ user: User; tokens: AuthTokens }> {
    const response = await api.post<ApiResponse<{ user: User; tokens: AuthTokens }>>('/auth/register', userData);
    return response.data.data!;
  }

  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    const response = await api.post<ApiResponse<LoginResponse>>('/auth/login', credentials);
    return response.data.data!;
  }

  async logout(): Promise<void> {
    await api.post('/auth/logout');
    await AsyncStorage.multiRemove(['authToken', 'refreshToken', 'user']);
  }

  async refreshToken(): Promise<AuthTokens> {
    const response = await api.post<ApiResponse<{ tokens: AuthTokens }>>('/auth/refresh', {
      refreshToken: await AsyncStorage.getItem('refreshToken'),
    });
    return response.data.data!.tokens;
  }

  async verifyEmail(token: string): Promise<void> {
    await api.post('/auth/verify-email', { token });
  }

  async sendPasswordReset(email: string): Promise<void> {
    await api.post('/auth/forgot-password', { email });
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    await api.post('/auth/reset-password', { token, newPassword });
  }

  async verifyMFA(userId: string, token: string): Promise<AuthTokens> {
    const response = await api.post<ApiResponse<{ tokens: AuthTokens }>>('/auth/verify-mfa', { userId, token });
    return response.data.data!.tokens;
  }

  async setupMFA(): Promise<MFASetup> {
    const response = await api.post<ApiResponse<MFASetup>>('/auth/mfa/setup');
    return response.data.data!;
  }

  async enableMFA(token: string): Promise<void> {
    await api.post('/auth/mfa/enable', { token });
  }

  async disableMFA(password: string): Promise<void> {
    await api.post('/auth/mfa/disable', { currentPassword: password });
  }

  async updatePassword(data: ChangePasswordData): Promise<void> {
    await api.put('/auth/password', data);
  }

  // User profile methods
  async getProfile(): Promise<UserProfile> {
    const response = await api.get<ApiResponse<{ profile: UserProfile }>>('/profile');
    return (response.data.data as any)?.profile;
  }

  async updateProfile(data: UpdateProfileData): Promise<UserProfile> {
    // Convert camelCase to snake_case for API
    const payload: any = {};
    if (data.firstName !== undefined) payload.first_name = data.firstName;
    if (data.lastName !== undefined) payload.last_name = data.lastName;
    if (data.phoneNumber !== undefined) payload.phone_number = data.phoneNumber;
    if (data.username !== undefined) payload.username = data.username;
    if (data.dateOfBirth !== undefined) payload.date_of_birth = data.dateOfBirth;
    if (data.gender !== undefined) payload.gender = data.gender;
    if (data.nationality !== undefined) payload.nationality = data.nationality;
    if (data.timezone !== undefined) payload.timezone = data.timezone;
    if (data.language !== undefined) payload.language = data.language;

    const response = await api.put<ApiResponse<{ profile: UserProfile }>>('/profile', payload);
    return (response.data.data as any)?.profile;
  }

  async updatePreferences(preferences: any): Promise<void> {
    await api.put('/user/preferences', { preferences });
  }

  async getEmergencyContacts(): Promise<Array<{ phone_number: string; label?: string; created_at?: string }>> {
    const response = await api.get<ApiResponse<{ contacts: Array<{ phone_number: string; label?: string; created_at?: string }> }>>(
      '/profile/emergency-contacts'
    );
    return (response.data.data as any)?.contacts || [];
  }

  async updateEmergencyContacts(contacts: string[]): Promise<Array<{ phone_number: string; label?: string; created_at?: string }>> {
    const response = await api.put<ApiResponse<{ contacts: Array<{ phone_number: string; label?: string; created_at?: string }> }>>(
      '/profile/emergency-contacts',
      { contacts }
    );
    return (response.data.data as any)?.contacts || [];
  }

  async getSessions(): Promise<any[]> {
    const response = await api.get<ApiResponse<any[]>>('/user/sessions');
    return response.data.data || [];
  }

  async revokeSession(sessionId: string): Promise<void> {
    await api.delete(`/user/sessions/${sessionId}`);
  }

  async revokeAllSessions(): Promise<void> {
    await api.delete('/user/sessions');
  }

  async getDevices(): Promise<any[]> {
    const response = await api.get<ApiResponse<any[]>>('/user/devices');
    return response.data.data || [];
  }

  async removeDevice(deviceId: string): Promise<void> {
    await api.delete(`/user/devices/${deviceId}`);
  }

  // Role and permission methods
  async getUserRoles(userId?: string): Promise<any[]> {
    const endpoint = userId ? `/rbac/users/${userId}/roles` : '/user/roles';
    const response = await api.get<ApiResponse<any[]>>(endpoint);
    return response.data.data || [];
  }

  async getUserPermissions(userId?: string): Promise<Permission[]> {
    const endpoint = userId ? `/rbac/users/${userId}/permissions` : '/user/permissions';
    const response = await api.get<ApiResponse<Permission[]>>(endpoint);
    return response.data.data || [];
  }

  async checkPermission(resource: string, action: string, resourceId?: string): Promise<boolean> {
    const response = await api.post<ApiResponse<{ has_permission: boolean }>>('/rbac/check-permission', {
      resource,
      action,
      resource_id: resourceId,
    });
    return response.data.data!.has_permission;
  }

  // Onboarding methods
  async getOnboardingProgress(): Promise<OnboardingProgress> {
    const response = await api.get<ApiResponse<OnboardingProgress>>('/onboarding/progress');
    return response.data.data!;
  }

  async initializeOnboarding(): Promise<any[]> {
    const response = await api.post<ApiResponse<any[]>>('/onboarding/initialize');
    return response.data.data!;
  }

  async updateOnboardingStep(stepName: string, status: string, stepData?: any, validationErrors?: string[]): Promise<any> {
    const response = await api.put<ApiResponse<any>>(`/onboarding/steps/${stepName}`, {
      status,
      step_data: stepData,
      validation_errors: validationErrors,
    });
    return response.data.data!;
  }

  async submitKycDocument(documentType: string, documentNumber: string, fileUri: string): Promise<KycDocument> {
    const formData = new FormData();

    // Get file info and create blob
    const filename = fileUri.split('/').pop() || 'document.jpg';
    const file = {
      uri: fileUri,
      name: filename,
      type: documentType.includes('pdf') ? 'application/pdf' : 'image/jpeg',
    };

    formData.append('document', file as any);
    formData.append('document_type', documentType);
    if (documentNumber) {
      formData.append('document_number', documentNumber);
    }

    const response = await api.post<ApiResponse<KycDocument>>('/onboarding/kyc/documents', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data.data!;
  }

  async getKycDocuments(): Promise<KycDocument[]> {
    const response = await api.get<ApiResponse<KycDocument[]>>('/onboarding/kyc/documents');
    return response.data.data || [];
  }

  async startEmailVerification(): Promise<void> {
    await api.post('/onboarding/verification/email/start');
  }

  async verifyOnboardingEmail(token: string): Promise<void> {
    await api.post('/onboarding/verification/email/verify', { token });
  }

  async startPhoneVerification(): Promise<string> {
    const response = await api.post<ApiResponse<{ code?: string }>>('/onboarding/verification/phone/start');
    return response.data.data?.code || '';
  }

  async verifyPhone(code: string): Promise<void> {
    await api.post('/onboarding/verification/phone/verify', { code });
  }

  async runComplianceCheck(checkType: string): Promise<any> {
    const response = await api.post<ApiResponse<any>>('/onboarding/compliance-check', { check_type: checkType });
    return response.data.data!;
  }

  async getVerificationStatus(): Promise<any[]> {
    const response = await api.get<ApiResponse<any[]>>('/onboarding/verification/status');
    return response.data.data || [];
  }

  // Admin methods
  async getUsers(filters: any = {}): Promise<{ users: User[]; total: number }> {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params.append(key, String(value));
      }
    });

    const response = await api.get<ApiResponse<User[]>>(`/user/admin/users?${params}`);
    return {
      users: response.data.data || [],
      total: response.data.pagination?.total || 0,
    };
  }

  async getUser(userId: string): Promise<User> {
    const response = await api.get<ApiResponse<User>>(`/user/admin/users/${userId}`);
    return response.data.data!;
  }

  async createUser(userData: any): Promise<User> {
    const response = await api.post<ApiResponse<User>>('/user/admin/users', userData);
    return response.data.data!;
  }

  async updateUser(userId: string, data: any): Promise<User> {
    const response = await api.put<ApiResponse<User>>(`/user/admin/users/${userId}`, data);
    return response.data.data!;
  }

  async deleteUser(userId: string, reason: string): Promise<void> {
    await api.delete(`/user/admin/users/${userId}`, {
      data: { reason },
    });
  }

  async activateUser(userId: string): Promise<void> {
    await api.post(`/user/admin/users/${userId}/activate`);
  }

  async deactivateUser(userId: string, reason: string): Promise<void> {
    await api.post(`/user/admin/users/${userId}/deactivate`, { reason });
  }

  async lockUser(userId: string, reason: string, duration?: number): Promise<void> {
    await api.post(`/user/admin/users/${userId}/lock`, { reason, duration });
  }

  async unlockUser(userId: string): Promise<void> {
    await api.post(`/user/admin/users/${userId}/unlock`);
  }

  async bulkOperation(operation: string, userIds: string[], reason?: string): Promise<any> {
    const response = await api.post<ApiResponse<any>>('/user/admin/bulk-operation', {
      operation,
      userIds,
      reason,
    });
    return response.data.data!;
  }

  async getUserStatistics(): Promise<any> {
    const response = await api.get<ApiResponse<any>>('/user/admin/statistics');
    return response.data.data!;
  }

  // RBAC Admin methods
  async getRoles(includePermissions = false): Promise<{ roles: Role[]; total: number }> {
    const params = includePermissions ? '?includePermissions=true' : '';
    const response = await api.get<ApiResponse<Role[]>>(`/rbac/roles${params}`);
    return {
      roles: response.data.data || [],
      total: response.data.pagination?.total || 0,
    };
  }

  async createRole(data: { name: string; display_name: string; description?: string; priority?: number }): Promise<Role> {
    const response = await api.post<ApiResponse<Role>>('/rbac/roles', data);
    return response.data.data!;
  }

  async updateRole(roleId: string, data: any): Promise<Role> {
    const response = await api.put<ApiResponse<Role>>(`/rbac/roles/${roleId}`, data);
    return response.data.data!;
  }

  async deleteRole(roleId: string): Promise<void> {
    await api.delete(`/rbac/roles/${roleId}`);
  }

  async assignRoleToUser(userId: string, roleId: string, expiresAt?: string): Promise<any> {
    const response = await api.post<ApiResponse<any>>(`/rbac/users/${userId}/roles/${roleId}`, { expires_at: expiresAt });
    return response.data.data!;
  }

  async removeRoleFromUser(userId: string, roleId: string): Promise<void> {
    await api.delete(`/rbac/users/${userId}/roles/${roleId}`);
  }

  async getPermissions(): Promise<{ permissions: Permission[]; total: number }> {
    const response = await api.get<ApiResponse<Permission[]>>('/rbac/permissions');
    return {
      permissions: response.data.data || [],
      total: response.data.pagination?.total || 0,
    };
  }

  async createPermission(data: { name: string; display_name: string; resource: string; action: string; description?: string }): Promise<Permission> {
    const response = await api.post<ApiResponse<Permission>>('/rbac/permissions', data);
    return response.data.data!;
  }

  // Onboarding Admin methods
  async getPendingKyc(limit = 20, offset = 0): Promise<any[]> {
    const response = await api.get<ApiResponse<any[]>>(`/onboarding/admin/pending-kyc?limit=${limit}&offset=${offset}`);
    return response.data.data || [];
  }

  async reviewKycDocument(documentId: string, decision: 'approved' | 'rejected', notes?: string, rejectionReason?: string): Promise<KycDocument> {
    const response = await api.post<ApiResponse<KycDocument>>(`/onboarding/admin/kyc/${documentId}/review`, {
      decision,
      notes,
      rejection_reason: rejectionReason,
    });
    return response.data.data!;
  }

  async getUserOnboardingProgress(userId: string): Promise<OnboardingProgress> {
    const response = await api.get<ApiResponse<OnboardingProgress>>(`/onboarding/admin/user-progress/${userId}`);
    return response.data.data!;
  }

  async resetOnboardingStep(userId: string, stepName: string, reason: string): Promise<void> {
    await api.post(`/onboarding/admin/user/${userId}/reset-step`, { step_name: stepName, reason });
  }

  async runComplianceCheckForUser(userId: string, checkType: string): Promise<any> {
    const response = await api.post<ApiResponse<any>>(`/onboarding/admin/compliance-check/${userId}`, { check_type: checkType });
    return response.data.data!;
  }
}

// Export singleton instance
export const userApi = new UserApiService();
export default userApi;
