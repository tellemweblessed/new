import { Platform } from 'react-native';
// Import expo-notifications conditionally to handle missing dependency
let Notifications: any = null;
try {
  Notifications = require('expo-notifications');
} catch (error) {
  console.warn('expo-notifications not available - notifications will be disabled');
}
import { API_BASE_URL } from './api';

// Notification types for NFC transfers
export type NotificationType =
  | 'transfer_initiated'
  | 'transfer_available'
  | 'sender_confirmed'
  | 'transfer_completed'
  | 'transfer_cancelled'
  | 'transfer_expired'
  | 'transfer_failed';

export interface TransferNotificationData {
  type: NotificationType;
  transferId: string;
  amount: number;
  currency: string;
  senderName?: string;
  receiverName?: string;
  role?: 'sender' | 'receiver';
  newBalance?: number;
  cancelledBy?: string;
  reason?: string;
}

export interface NotificationData {
  type: NotificationType;
  [key: string]: any;
}

export class NotificationService {
  private isInitialized = false;
  private enabled = true;

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  isAvailable(): boolean {
    return Platform.OS !== 'web' && !!Notifications;
  }

  async getPermissionStatus(): Promise<string | null> {
    if (!this.isAvailable()) return null;
    try {
      const permission = await Notifications.getPermissionsAsync();
      return permission?.status ?? null;
    } catch {
      return null;
    }
  }

  async ensureInitialized(options?: { requestPermissions?: boolean }): Promise<{
    available: boolean;
    initialized: boolean;
    permissionStatus: string | null;
  }> {
    const available = this.isAvailable();
    if (!available) {
      return { available: false, initialized: false, permissionStatus: null };
    }

    if (!this.enabled) {
      return {
        available: true,
        initialized: false,
        permissionStatus: await this.getPermissionStatus(),
      };
    }

    let permissionStatus = await this.getPermissionStatus();

    if (options?.requestPermissions && permissionStatus !== 'granted') {
      try {
        const permission = await Notifications.requestPermissionsAsync();
        permissionStatus = permission?.status ?? permissionStatus;
      } catch {
        // ignore
      }
    }

    if (permissionStatus !== 'granted') {
      return { available: true, initialized: false, permissionStatus };
    }

    await this.initialize();
    return { available: true, initialized: this.isInitialized, permissionStatus };
  }

  // Initialize push notifications
  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    // Skip notification setup on web or if expo-notifications is not available
    if (!this.isAvailable()) {
      console.log('Push notifications not available (web platform or missing expo-notifications)');
      this.isInitialized = true;
      return;
    }

    if (!this.enabled) {
      console.log('Notifications disabled by user settings');
      this.isInitialized = true;
      return;
    }

    try {
      // Request permissions
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== 'granted') {
        console.warn('Push notification permissions not granted');
        return;
      }

      // Configure notification handler
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: true,
        }),
      });

      // Set up notification categories for actions
      await Notifications.setNotificationCategoryAsync('transfer_actions', [
        {
          identifier: 'accept',
          buttonTitle: 'Accept',
          options: {
            opensAppToForeground: true,
          },
        },
        {
          identifier: 'decline',
          buttonTitle: 'Decline',
          options: {
            opensAppToForeground: true,
          },
        },
      ]);

      // Listen for notification responses
      const subscription = Notifications.addNotificationResponseReceivedListener(
        this.handleNotificationResponse
      );

      this.isInitialized = true;
      console.log('Push notifications initialized');
    } catch (error) {
      console.error('Failed to initialize push notifications:', error);
    }
  }

  // Register device for push notifications
  async registerForPushNotifications(): Promise<string | null> {
    if (!Notifications) {
      console.warn('expo-notifications not available - cannot register for push notifications');
      return null;
    }

    try {
      const token = await Notifications.getExpoPushTokenAsync();
      return token.data;
    } catch (error) {
      console.error('Failed to get push token:', error);
      return null;
    }
  }

  // Handle notification response (when user taps on notification)
  private handleNotificationResponse = (response: Notifications.NotificationResponse) => {
    const data = response.notification.request.content.data as NotificationData;

    // Navigate to appropriate screen based on notification type
    switch (data.type) {
      case 'transfer_available':
      case 'sender_confirmed':
        // Navigate to NFC transfer screen with transfer ID
        // This would typically use React Navigation
        console.log('Navigate to NFC transfer:', data.transferId);
        break;
      case 'transfer_completed':
      case 'transfer_cancelled':
      case 'transfer_expired':
      case 'transfer_failed':
        // Navigate to transfer history or details
        console.log('Navigate to transfer details:', data.transferId);
        break;
      default:
        console.log('Unhandled notification type:', data.type);
    }
  };

  // Show local notification for NFC transfer events
  async showTransferNotification(data: TransferNotificationData): Promise<void> {
    // Skip if notifications are not available
    if (!this.enabled || !Notifications) {
      console.log('Notifications not available - skipping transfer notification');
      return;
    }

    let title = '';
    let body = '';
    let categoryIdentifier: string | undefined;

    switch (data.type) {
      case 'transfer_initiated':
        title = 'Transfer Initiated';
        body = `Transfer of ${data.currency} ${data.amount} initiated. Bring devices together to complete.`;
        break;

      case 'transfer_available':
        title = 'Transfer Available';
        body = `${data.senderName || 'Someone'} wants to send you ${data.currency} ${data.amount}`;
        categoryIdentifier = 'transfer_actions';
        break;

      case 'sender_confirmed':
        title = 'Transfer Confirmed';
        body = `Transfer of ${data.currency} ${data.amount} has been confirmed by sender.`;
        break;

      case 'transfer_completed':
        if (data.role === 'sender') {
          title = 'Transfer Sent';
          body = `Successfully sent ${data.currency} ${data.amount}. New balance: ${data.currency} ${data.newBalance}`;
        } else {
          title = 'Transfer Received';
          body = `Received ${data.currency} ${data.amount}. New balance: ${data.currency} ${data.newBalance}`;
        }
        break;

      case 'transfer_cancelled':
        title = 'Transfer Cancelled';
        body = `Transfer of ${data.currency} ${data.amount} was cancelled.`;
        break;

      case 'transfer_expired':
        title = 'Transfer Expired';
        body = `Transfer of ${data.currency} ${data.amount} expired due to timeout.`;
        break;

      case 'transfer_failed':
        title = 'Transfer Failed';
        body = `Transfer of ${data.currency} ${data.amount} failed: ${data.reason || 'Unknown error'}`;
        break;

      default:
        title = 'Transfer Update';
        body = 'You have a transfer update.';
    }

    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data,
          categoryIdentifier,
          sound: 'default',
        },
        trigger: null, // Show immediately
      });
    } catch (error) {
      console.error('Failed to show transfer notification:', error);
    }
  }

  // Register device token with backend
  async registerDeviceToken(userId: string): Promise<boolean> {
    try {
      const token = await this.registerForPushNotifications();
      if (!token) return false;

      // In a real implementation, you would send this to your backend
      // to associate the device token with the user for push notifications
      console.log('Device token registered:', token);

      // Mock API call
      const response = await fetch(`${API_BASE_URL}/users/${userId}/device-token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.getAuthToken()}`,
        },
        body: JSON.stringify({
          deviceToken: token,
          platform: Platform.OS,
        }),
      });

      return response.ok;
    } catch (error) {
      console.error('Failed to register device token:', error);
      return false;
    }
  }

  // Get current user auth token (implement based on your auth system)
  private getAuthToken(): string {
    // This should return the current user's auth token
    // Implementation depends on your authentication system
    return 'mock-auth-token';
  }

  // Handle incoming push notifications
  async handleIncomingNotification(notification: Notifications.Notification): Promise<void> {
    const data = notification.request.content.data as NotificationData;

    // Process notification based on type
    if (data.type?.startsWith('transfer_')) {
      await this.showTransferNotification(data as TransferNotificationData);
    }
  }

  // Clear all notifications
  async clearAllNotifications(): Promise<void> {
    if (!Notifications) return;
    try {
      await Notifications.dismissAllNotificationsAsync();
    } catch (error) {
      console.error('Failed to clear notifications:', error);
    }
  }

  // Get notification permissions status
  async getPermissionsStatus(): Promise<any> {
    if (!Notifications) {
      return { status: 'unavailable' };
    }
    try {
      return await Notifications.getPermissionsAsync();
    } catch (error) {
      console.error('Failed to get permissions status:', error);
      return { status: 'error' };
    }
  }
}

// Export singleton instance
export const notificationService = new NotificationService();
