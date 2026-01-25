import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:4000/api/v1';

class ApiClient {
  private getHeaders = async () => {
    const token = await AsyncStorage.getItem('authToken');
    return {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
    };
  };

  private async request(method: string, endpoint: string, body?: any) {
    try {
      const headers = await this.getHeaders();
      const options: RequestInit = {
        method,
        headers,
      };

      if (body) {
        options.body = JSON.stringify(body);
      }

      const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `HTTP ${response.status}`);
      }

      return data.data;
    } catch (error) {
      throw error;
    }
  }

  // Auth endpoints
  async register(email: string, password: string, firstName: string, lastName: string, phoneNumber: string) {
    return this.request('POST', '/auth/register', {
      email,
      password,
      firstName,
      lastName,
      phoneNumber,
    });
  }

  async login(email: string, password: string) {
    return this.request('POST', '/auth/login', { email, password });
  }

  async refreshToken() {
    return this.request('POST', '/auth/refresh-token', {});
  }

  async getProfile() {
    return this.request('GET', '/auth/profile');
  }

  async updateProfile(firstName: string, lastName: string) {
    return this.request('PUT', '/auth/profile', { firstName, lastName });
  }

  async changePassword(oldPassword: string, newPassword: string) {
    return this.request('POST', '/auth/change-password', { oldPassword, newPassword });
  }

  async logout() {
    return this.request('POST', '/auth/logout', {});
  }

  async logoutAll() {
    return this.request('POST', '/auth/logout-all', {});
  }

  // KYC endpoints
  async submitKYC(kycData: any) {
    const headers = await this.getHeaders();
    const formData = new FormData();

    // Add all fields
    Object.keys(kycData).forEach((key) => {
      if (key === 'documentImage' || key === 'selfieImage') {
        if (kycData[key]) {
          formData.append(key, {
            uri: kycData[key].uri,
            type: 'image/jpeg',
            name: `${key}_${Date.now()}.jpg`,
          } as any);
        }
      } else {
        formData.append(key, kycData[key]);
      }
    });

    const token = await AsyncStorage.getItem('authToken');
    const response = await fetch(`${API_BASE_URL}/kyc/submit`, {
      method: 'POST',
      headers: {
        ...headers,
        'Content-Type': 'multipart/form-data',
      },
      body: formData,
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'KYC submission failed');
    }

    return data.data;
  }

  async getKYCStatus() {
    return this.request('GET', '/kyc/status');
  }

  async getKYCHistory() {
    return this.request('GET', '/kyc/history');
  }

  async getKYCLevel() {
    return this.request('GET', '/kyc/level');
  }

  async isKYCVerified() {
    return this.request('GET', '/kyc/is-verified');
  }

  // Admin KYC endpoints
  async getAllKYC(page: number = 1, limit: number = 10) {
    return this.request('GET', `/kyc/admin/all?page=${page}&limit=${limit}`);
  }

  async getPendingKYC(page: number = 1, limit: number = 10) {
    return this.request('GET', `/kyc/admin/pending?page=${page}&limit=${limit}`);
  }

  async approveKYC(kycId: string) {
    return this.request('POST', `/kyc/admin/${kycId}/approve`, {});
  }

  async rejectKYC(kycId: string, reason: string) {
    return this.request('POST', `/kyc/admin/${kycId}/reject`, { reason });
  }

  // RBAC - Roles
  async createRole(name: string, description: string) {
    return this.request('POST', '/rbac/roles', { name, description });
  }

  async getRoles(page: number = 1, limit: number = 10) {
    return this.request('GET', `/rbac/roles?page=${page}&limit=${limit}`);
  }

  async getRole(roleId: string) {
    return this.request('GET', `/rbac/roles/${roleId}`);
  }

  async updateRole(roleId: string, name: string, description: string) {
    return this.request('PUT', `/rbac/roles/${roleId}`, { name, description });
  }

  async deleteRole(roleId: string) {
    return this.request('DELETE', `/rbac/roles/${roleId}`, {});
  }

  // RBAC - Permissions
  async createPermission(name: string, description: string, resource: string, action: string) {
    return this.request('POST', '/rbac/permissions', {
      name,
      description,
      resource,
      action,
    });
  }

  async getPermissions(page: number = 1, limit: number = 10) {
    return this.request('GET', `/rbac/permissions?page=${page}&limit=${limit}`);
  }

  async getPermissionsByResource(resource: string) {
    return this.request('GET', `/rbac/permissions/resource/${resource}`);
  }

  async deletePermission(permissionId: string) {
    return this.request('DELETE', `/rbac/permissions/${permissionId}`, {});
  }

  // RBAC - Role Permissions
  async assignPermissionToRole(roleId: string, permissionId: string) {
    return this.request('POST', `/rbac/roles/${roleId}/permissions`, { permissionId });
  }

  async removePermissionFromRole(roleId: string, permissionId: string) {
    return this.request('DELETE', `/rbac/roles/${roleId}/permissions/${permissionId}`, {});
  }

  async getRolePermissions(roleId: string) {
    return this.request('GET', `/rbac/roles/${roleId}/permissions`);
  }

  // RBAC - User Roles
  async assignRoleToUser(userId: string, roleId: string) {
    return this.request('POST', `/rbac/users/${userId}/roles`, { roleId });
  }

  async removeRoleFromUser(userId: string, roleId: string) {
    return this.request('DELETE', `/rbac/users/${userId}/roles/${roleId}`, {});
  }

  async getUserRoles(userId: string = 'me') {
    return this.request('GET', `/rbac/users/${userId}/roles`);
  }

  async getUserPermissions(userId: string = 'me') {
    return this.request('GET', `/rbac/users/${userId}/permissions`);
  }
}

export default new ApiClient();
