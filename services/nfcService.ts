import { config } from '../config';
import apiService from './api';
import { notificationService } from './notificationService';

// NFC Transfer Types
export interface InitiateTransferRequest {
  receiverId: string;
  amount: number;
  currency?: string;
  deviceId?: string;
  notes?: string;
}

export interface DiscoverTransferRequest {
  nfcToken: string;
}

export interface ConfirmTransferRequest {
  transferId: string;
  role: 'sender' | 'receiver';
}

export interface TransferResponse {
  success: boolean;
  transfer?: any;
  message?: string;
  wallets?: {
    sender_balance: number;
    receiver_balance: number;
  };
}

export interface DeviceRegistrationRequest {
  deviceId: string;
  deviceName?: string;
  platform: 'ios' | 'android' | 'web';
}

export interface DeviceResponse {
  success: boolean;
  device?: any;
  message?: string;
}

// NFC Service Class
export class NFCService {
  private baseUrl: string;

  constructor() {
    // Use main API URL for transfers endpoint
    // The backend serves transfer endpoints under /api/v1/transfers
  this.baseUrl = config.API_BASE_URL.replace('/api/v1', ''); // Get base without API path;
  }

  // Device Management

  async registerDevice(request: DeviceRegistrationRequest): Promise<DeviceResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/device/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': this.getCurrentUserId(), // Mock auth for now
        },
        body: JSON.stringify(request),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: data.message || 'Failed to register device',
        };
      }

      return {
        success: true,
        device: data.device,
        message: data.message,
      };
    } catch (error) {
      console.error('Device registration error:', error);
      return {
        success: false,
        message: 'Network error during device registration',
      };
    }
  }

  async getUserDevices(): Promise<any[]> {
    try {
      const response = await fetch(`${this.baseUrl}/devices`, {
        method: 'GET',
        headers: {
          'x-user-id': this.getCurrentUserId(),
        },
      });

      const data = await response.json();

      if (!response.ok) {
        console.error('Failed to get devices:', data.message);
        return [];
      }

      return data.devices || [];
    } catch (error) {
      console.error('Get devices error:', error);
      return [];
    }
  }

  async revokeDevice(deviceId: string): Promise<DeviceResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/device/${deviceId}/revoke`, {
        method: 'POST',
        headers: {
          'x-user-id': this.getCurrentUserId(),
        },
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: data.message || 'Failed to revoke device',
        };
      }

      return {
        success: true,
        device: data.device,
        message: data.message,
      };
    } catch (error) {
      console.error('Device revocation error:', error);
      return {
        success: false,
        message: 'Network error during device revocation',
      };
    }
  }

  // Transfer Operations

  async initiateTransfer(request: InitiateTransferRequest): Promise<TransferResponse> {
    try {
      const token = await apiService.getToken();
      const response = await fetch(`${this.baseUrl}/api/v1/transfers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
          'x-user-id': this.getCurrentUserId(),
        },
        body: JSON.stringify(request),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: data.message || 'Failed to initiate transfer',
        };
      }

      // Show local notification
      notificationService.showTransferNotification({
        type: 'transfer_initiated',
        transferId: data.transfer.id,
        amount: data.transfer.amount,
        currency: data.transfer.currency,
      }).catch(error => console.error('Failed to show transfer initiated notification:', error));

      return {
        success: true,
        transfer: data.transfer,
        message: data.message,
      };
    } catch (error) {
      console.error('Transfer initiation error:', error);
      return {
        success: false,
        message: 'Network error during transfer initiation',
      };
    }
  }

  async discoverTransfer(request: DiscoverTransferRequest): Promise<TransferResponse> {
    try {
      // The nfcToken typically contains the transfer reference code or ID
      const { nfcToken } = request;
      
      // Get auth token
      const token = await apiService.getToken();
      
      // Try to find transfer by reference code first (encoded in NFC token)
      // Format: /api/v1/transfers/reference/:referenceCode
      const response = await fetch(`${this.baseUrl}/api/v1/transfers/reference/${nfcToken}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
          'x-user-id': this.getCurrentUserId(),
        },
      });

      const data = await response.json();

      if (!response.ok) {
        // If not found by reference, return error
        return {
          success: false,
          message: data.message || 'Transfer not found',
        };
      }

      // Show local notification
      notificationService.showTransferNotification({
        type: 'transfer_available',
        transferId: data.transfer?.id,
        amount: data.transfer?.amount,
        currency: data.transfer?.currency,
        senderName: data.transfer?.sender?.name,
      }).catch(error => console.error('Failed to show transfer available notification:', error));

      return {
        success: true,
        transfer: data.transfer,
        message: data.message,
      };
    } catch (error) {
      console.error('Transfer discovery error:', error);
      return {
        success: false,
        message: 'Network error during transfer discovery',
      };
    }
  }

  async confirmTransfer(request: ConfirmTransferRequest): Promise<TransferResponse> {
    try {
      const token = await apiService.getToken();
      const response = await fetch(`${this.baseUrl}/api/v1/transfers/${request.transferId}/confirm`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
          'x-user-id': this.getCurrentUserId(),
        },
        body: JSON.stringify({ role: request.role }),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: data.message || 'Failed to confirm transfer',
        };
      }

      // Show local notification
      if (data.transfer && data.wallets) {
        notificationService.showTransferNotification({
          type: 'transfer_completed',
          transferId: data.transfer.id,
          amount: data.transfer.amount,
          currency: data.transfer.currency,
          role: request.role,
          newBalance: request.role === 'sender' ? data.wallets.sender_balance : data.wallets.receiver_balance,
        }).catch(error => console.error('Failed to show transfer completed notification:', error));
      }

      return {
        success: true,
        transfer: data.transfer,
        message: data.message,
        wallets: data.wallets,
      };;
    } catch (error) {
      console.error('Transfer confirmation error:', error);
      return {
        success: false,
        message: 'Network error during transfer confirmation',
      };
    }
  }

  async cancelTransfer(transferId: string): Promise<TransferResponse> {
    try {
      const token = await apiService.getToken();
      const response = await fetch(`${this.baseUrl}/api/v1/transfers/${transferId}/cancel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
          'x-user-id': this.getCurrentUserId(),
        },
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: data.message || 'Failed to cancel transfer',
        };
      }

      // Show local notification
      notificationService.showTransferNotification({
        type: 'transfer_cancelled',
        transferId: transferId,
        amount: data.transfer.amount,
        currency: data.transfer.currency,
        cancelledBy: this.getCurrentUserId(),
      }).catch(error => console.error('Failed to show transfer cancelled notification:', error));

      return {
        success: true,
        transfer: data.transfer,
        message: data.message,
      };
    } catch (error) {
      console.error('Transfer cancellation error:', error);
      return {
        success: false,
        message: 'Network error during transfer cancellation',
      };
    }
  }

  async getTransfer(transferId: string): Promise<TransferResponse> {
    try {
      const token = await apiService.getToken();
      const response = await fetch(`${this.baseUrl}/api/v1/transfers/${transferId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
          'x-user-id': this.getCurrentUserId(),
        },
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: data.message || 'Failed to get transfer',
        };
      }

      return {
        success: true,
        transfer: data.transfer,
      };
    } catch (error) {
      console.error('Get transfer error:', error);
      return {
        success: false,
        message: 'Network error while fetching transfer',
      };
    }
  }

  async getTransferHistory(limit = 20, offset = 0): Promise<any[]> {
    try {
      const token = await apiService.getToken();
      const response = await fetch(`${this.baseUrl}/api/v1/transfers?limit=${limit}&offset=${offset}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
          'x-user-id': this.getCurrentUserId(),
        },
      });

      const data = await response.json();

      if (!response.ok) {
        console.error('Failed to get transfer history:', data.message);
        return [];
      }

      return data.transfers || [];
    } catch (error) {
      console.error('Get transfer history error:', error);
      return [];
    }
  }

  async getStats(): Promise<any> {
    try {
      const response = await fetch(`${this.baseUrl}/stats`, {
        method: 'GET',
        headers: {
          'x-user-id': this.getCurrentUserId(),
        },
      });

      const data = await response.json();

      if (!response.ok) {
        console.error('Failed to get stats:', data.message);
        return null;
      }

      return data.stats;
    } catch (error) {
      console.error('Get stats error:', error);
      return null;
    }
  }

  // Utility methods

  private getCurrentUserId(): string {
    // In a real app, this would come from auth context/store
    // For now, return a mock user ID
    return 'user-1';
  }

  // NFC Hardware Methods (would use expo-nfc in real implementation)

  async startNFCScan(): Promise<string | null> {
    try {
      // This would use expo-nfc to scan for NFC tags/data
      // For now, return mock NFC token after simulated scan
      return new Promise((resolve) => {
        setTimeout(() => {
          // Mock successful NFC scan - in reality this would read from NFC hardware
          const mockToken = 'a3f5d2c9e1b4abcd1234567890abcdef1234567890abcdef1234567890abcdef12';
          resolve(mockToken);
        }, 2000 + Math.random() * 2000); // 2-4 second scan time
      });
    } catch (error) {
      console.error('NFC scan error:', error);
      return null;
    }
  }

  async writeNFCToken(token: string): Promise<boolean> {
    try {
      // This would use expo-nfc to write the token to an NFC tag
      // For now, simulate the write operation
      return new Promise((resolve) => {
        setTimeout(() => {
          // Mock successful write
          resolve(true);
        }, 1000);
      });
    } catch (error) {
      console.error('NFC write error:', error);
      return false;
    }
  }

  async stopNFCScan(): Promise<void> {
    // This would stop any ongoing NFC scanning
    // Implementation depends on expo-nfc API
  }

  // Check if NFC is available on device
  async isNFCAvailable(): Promise<boolean> {
    try {
      // This would check if NFC is available using expo-nfc
      // For now, return true for demo purposes
      return true;
    } catch (error) {
      console.error('NFC availability check error:', error);
      return false;
    }
  }

  // Enable NFC if available
  async enableNFC(): Promise<boolean> {
    try {
      // This would enable NFC using expo-nfc
      // For now, return true
      return true;
    } catch (error) {
      console.error('NFC enable error:', error);
      return false;
    }
  }
}

// Export singleton instance
export const nfcService = new NFCService();
