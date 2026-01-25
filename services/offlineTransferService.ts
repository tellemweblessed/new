import AsyncStorage from '@react-native-async-storage/async-storage';
import uuid from 'react-native-uuid';
import crypto from 'crypto-js';
import NetInfo from '@react-native-community/netinfo';
import { OfflineTransfer, USSDToken, CrossServiceRoute } from '../types';

class OfflineTransferService {
  private readonly STORAGE_KEY = 'offline_transfers';
  private readonly USSD_TOKENS_KEY = 'ussd_tokens';
  private readonly CROSS_SERVICE_ROUTES_KEY = 'cross_service_routes';
  private isOnline = true;

  constructor() {
    this.initializeNetworkListener();
  }

  private initializeNetworkListener() {
    NetInfo.addEventListener(state => {
      const wasOffline = !this.isOnline;
      this.isOnline = state.isConnected ?? false;

      // If we just came back online, process pending transfers
      if (wasOffline && this.isOnline) {
        this.processPendingTransfers();
      }
    });
  }

  // Generate cryptographic nonce for transfer security
  private generateNonce(): string {
    const timestamp = Date.now().toString();
    const random = Math.random().toString();
    return crypto.SHA256(timestamp + random).toString();
  }

  // Queue offline transfer
  async queueOfflineTransfer(transfer: Omit<OfflineTransfer, 'id' | 'nonce' | 'timestamp' | 'status' | 'retryCount'>): Promise<string> {
    const offlineTransfer: OfflineTransfer = {
      id: uuid.v4().toString(),
      nonce: this.generateNonce(),
      timestamp: Date.now(),
      status: 'pending',
      retryCount: 0,
      ...transfer
    };

    const existingTransfers = await this.getOfflineTransfers();
    existingTransfers.push(offlineTransfer);

    await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(existingTransfers));

    // If online, try to process immediately
    if (this.isOnline) {
      this.processTransfer(offlineTransfer);
    }

    return offlineTransfer.id;
  }

  // Get all offline transfers
  async getOfflineTransfers(): Promise<OfflineTransfer[]> {
    try {
      const stored = await AsyncStorage.getItem(this.STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error getting offline transfers:', error);
      return [];
    }
  }

  // Process pending transfers when coming back online
  private async processPendingTransfers() {
    const transfers = await this.getOfflineTransfers();
    const pendingTransfers = transfers.filter(t => t.status === 'pending');

    for (const transfer of pendingTransfers) {
      await this.processTransfer(transfer);
    }
  }

  // Process individual transfer
  private async processTransfer(transfer: OfflineTransfer) {
    try {
      transfer.status = 'processing';
      transfer.lastAttempt = Date.now();
      transfer.retryCount += 1;

      await this.updateTransfer(transfer);

      // Simulate API call - in real app, this would call your backend
      const success = await this.simulateTransferAPI(transfer);

      if (success) {
        transfer.status = 'completed';
      } else {
        transfer.status = transfer.retryCount >= 3 ? 'failed' : 'pending';
      }

      await this.updateTransfer(transfer);

    } catch (error) {
      console.error('Transfer processing failed:', error);
      transfer.status = 'failed';
      await this.updateTransfer(transfer);
    }
  }

  // Update transfer in storage
  private async updateTransfer(updatedTransfer: OfflineTransfer) {
    const transfers = await this.getOfflineTransfers();
    const index = transfers.findIndex(t => t.id === updatedTransfer.id);

    if (index !== -1) {
      transfers[index] = updatedTransfer;
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(transfers));
    }
  }

  // Simulate API call (replace with real API integration)
  private async simulateTransferAPI(transfer: OfflineTransfer): Promise<boolean> {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000));

    // Simulate 90% success rate
    return Math.random() > 0.1;
  }

  // Clean up old completed/failed transfers (keep only recent ones)
  async cleanupOldTransfers(daysToKeep = 7) {
    const transfers = await this.getOfflineTransfers();
    const cutoffTime = Date.now() - (daysToKeep * 24 * 60 * 60 * 1000);

    const recentTransfers = transfers.filter(t =>
      t.timestamp > cutoffTime ||
      (t.status === 'pending' && t.retryCount < 3)
    );

    await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(recentTransfers));
  }

  // Check if device is online
  isDeviceOnline(): boolean {
    return this.isOnline;
  }

  // Get transfer statistics
  async getTransferStats() {
    const transfers = await this.getOfflineTransfers();

    return {
      total: transfers.length,
      pending: transfers.filter(t => t.status === 'pending').length,
      processing: transfers.filter(t => t.status === 'processing').length,
      completed: transfers.filter(t => t.status === 'completed').length,
      failed: transfers.filter(t => t.status === 'failed').length,
    };
  }
}

// Singleton instance
export const offlineTransferService = new OfflineTransferService();
