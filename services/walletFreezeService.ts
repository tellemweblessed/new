import AsyncStorage from '@react-native-async-storage/async-storage';
import { WalletFreeze, FreezeReason } from '../types';

// Simple UUID v4 generator for React Native (doesn't require crypto.getRandomValues)
function generateSimpleUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

class WalletFreezeService {
  private readonly STORAGE_KEY = 'wallet_freezes';
  private readonly EMERGENCY_STORAGE_KEY = 'emergency_contacts';

  // Generate secure 6-digit USSD codes
  private generateUSSDCode(): string {
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += Math.floor(Math.random() * 10).toString();
    }
    return code;
  }

  // Check if wallet is currently frozen
  async isWalletFrozen(userId: string): Promise<boolean> {
    const freezes = await this.getWalletFreezes(userId);
    const activeFreeze = freezes.find(f => f.isActive);
    return !!activeFreeze;
  }

  // Get active freeze details
  async getActiveFreeze(userId: string): Promise<WalletFreeze | null> {
    const freezes = await this.getWalletFreezes(userId);
    return freezes.find(f => f.isActive) || null;
  }

  // Freeze wallet
  async freezeWallet(
    userId: string,
    reason: FreezeReason,
    requestedVia: 'app' | 'ussd' | 'support' = 'app'
  ): Promise<WalletFreeze> {
    // Check if already frozen
    const isAlreadyFrozen = await this.isWalletFrozen(userId);
    if (isAlreadyFrozen) {
      throw new Error('Wallet is already frozen');
    }

    const freeze: WalletFreeze = {
      id: generateSimpleUUID(),
      userId,
      freezeCode: this.generateUSSDCode(),
      unfreezeCode: this.generateUSSDCode(),
      reason,
      frozenAt: new Date(),
      isActive: true,
      emergencyContactsNotified: false,
      requestedVia,
    };

    const existingFreezes = await this.getWalletFreezes(userId);
    existingFreezes.push(freeze);

    await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(existingFreezes));

    // Notify emergency contacts if configured
    if (reason === 'emergency' || reason === 'lost_device' || reason === 'suspicious_activity') {
      await this.notifyEmergencyContacts(userId, freeze);
      freeze.emergencyContactsNotified = true;
      await this.updateFreeze(freeze);
    }

    return freeze;
  }

  // Unfreeze wallet
  async unfreezeWallet(
    userId: string,
    unfreezeCode?: string
  ): Promise<boolean> {
    const freezes = await this.getWalletFreezes(userId);
    const activeFreeze = freezes.find(f => f.isActive);

    if (!activeFreeze) {
      return true; // Already unfrozen
    }

    // If unfreeze code is provided, validate it
    if (unfreezeCode && activeFreeze.unfreezeCode !== unfreezeCode) {
      throw new Error('Invalid unfreeze code');
    }

    activeFreeze.isActive = false;
    activeFreeze.unfrozenAt = new Date();

    await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(freezes));

    // Notify emergency contacts about unfreezing
    if (activeFreeze.emergencyContactsNotified) {
      await this.notifyUnfreezeContacts(userId);
    }

    return true;
  }

  // USSD Freeze - Quick freeze via USSD code
  async processUSSDFreeze(userId: string, ussdCode: string): Promise<{ success: boolean; message: string }> {
    // Check if this is a freeze request (*123*FREXXX#)
    if (ussdCode.startsWith('FRE')) {
      const freezeCode = ussdCode.replace('FRE', '');

      if (freezeCode.length === 6) {
        try {
          const freeze = await this.freezeWallet(userId, 'ussd_request', 'ussd');
          return {
            success: true,
            message: `Wallet frozen successfully. Unfreeze code: ${freeze.unfreezeCode}. Contact support if needed.`
          };
        } catch (error) {
          return {
            success: false,
            message: 'Failed to freeze wallet. Please try again or contact support.'
          };
        }
      }
    }

    // Check if this is an unfreeze request (*123*UNFXXX#)
    if (ussdCode.startsWith('UNF')) {
      const unfreezeCode = ussdCode.replace('UNF', '');

      try {
        await this.unfreezeWallet(userId, unfreezeCode);
        return {
          success: true,
          message: 'Wallet unfrozen successfully. You can now use your wallet normally.'
        };
      } catch (error) {
        return {
          success: false,
          message: 'Invalid unfreeze code. Please check your code and try again.'
        };
      }
    }

    return {
      success: false,
      message: 'Invalid USSD code format. Use *123*FREXXXXXX# to freeze or *123*UNFXXXXXX# to unfreeze.'
    };
  }

  // Emergency Contacts Management
  async setEmergencyContacts(userId: string, contacts: string[]): Promise<void> {
    const emergencyData = {
      userId,
      contacts,
      updatedAt: Date.now(),
    };

    await AsyncStorage.setItem(`${this.EMERGENCY_STORAGE_KEY}_${userId}`, JSON.stringify(emergencyData));
  }

  async getEmergencyContacts(userId: string): Promise<string[]> {
    try {
      const stored = await AsyncStorage.getItem(`${this.EMERGENCY_STORAGE_KEY}_${userId}`);
      return stored ? JSON.parse(stored).contacts : [];
    } catch (error) {
      console.error('Error getting emergency contacts:', error);
      return [];
    }
  }

  // Private methods
  private async getAllFreezes(): Promise<WalletFreeze[]> {
    try {
      const stored = await AsyncStorage.getItem(this.STORAGE_KEY);
      const allFreezes: WalletFreeze[] = stored ? JSON.parse(stored) : [];

      return allFreezes.map(freeze => ({
        ...freeze,
        frozenAt: new Date(freeze.frozenAt),
        unfrozenAt: freeze.unfrozenAt ? new Date(freeze.unfrozenAt) : undefined,
      }));
    } catch (error) {
      console.error('Error getting all wallet freezes:', error);
      return [];
    }
  }

  private async setAllFreezes(freezes: WalletFreeze[]): Promise<void> {
    await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(freezes));
  }

  private async getWalletFreezes(userId: string): Promise<WalletFreeze[]> {
    try {
      const allFreezes = await this.getAllFreezes();
      return allFreezes.filter(freeze => freeze.userId === userId);
    } catch (error) {
      console.error('Error getting wallet freezes:', error);
      return [];
    }
  }

  private async updateFreeze(freeze: WalletFreeze): Promise<void> {
    const allFreezes = await this.getAllFreezes();
    const index = allFreezes.findIndex(f => f.id === freeze.id);

    if (index !== -1) {
      allFreezes[index] = freeze;
      await this.setAllFreezes(allFreezes);
      return;
    }

    allFreezes.push(freeze);
    await this.setAllFreezes(allFreezes);
  }

  // Record freeze/unfreeze events for backend-driven flows
  async recordFreezeEvent(
    userId: string,
    reason: FreezeReason,
    requestedVia: 'app' | 'ussd' | 'support' = 'app',
    unfreezeCode?: string
  ): Promise<WalletFreeze> {
    const freeze: WalletFreeze = {
      id: generateSimpleUUID(),
      userId,
      freezeCode: this.generateUSSDCode(),
      unfreezeCode: unfreezeCode || this.generateUSSDCode(),
      reason,
      frozenAt: new Date(),
      isActive: true,
      emergencyContactsNotified: false,
      requestedVia,
    };

    await this.updateFreeze(freeze);
    return freeze;
  }

  async recordUnfreezeEvent(userId: string): Promise<void> {
    const freezes = await this.getWalletFreezes(userId);
    const activeFreeze = freezes.find(f => f.isActive);
    if (!activeFreeze) return;

    activeFreeze.isActive = false;
    activeFreeze.unfrozenAt = new Date();
    await this.updateFreeze(activeFreeze);
  }

  private async notifyEmergencyContacts(userId: string, freeze: WalletFreeze): Promise<void> {
    const contacts = await this.getEmergencyContacts(userId);

    if (contacts.length === 0) return;

    const message = `URGENT: ${freeze.userId}'s wallet has been frozen due to: ${freeze.reason}. Unfreeze code: ${freeze.unfreezeCode}. If this was not you, contact support immediately.`;

    // Simulate SMS sending to emergency contacts
    contacts.forEach((contact, index) => {
      console.log(`Emergency SMS ${index + 1} to ${contact}: ${message}`);
    });

    // In a real app, you would integrate with SMS service:
    // await smsService.sendBulkSMS(contacts, message);
  }

  private async notifyUnfreezeContacts(userId: string): Promise<void> {
    const contacts = await this.getEmergencyContacts(userId);

    if (contacts.length === 0) return;

    const message = `${userId}'s wallet has been unfrozen and is now active.`;

    // Simulate SMS sending to emergency contacts
    contacts.forEach((contact, index) => {
      console.log(`Unfreeze notification SMS ${index + 1} to ${contact}: ${message}`);
    });
  }

  // Get freeze history
  async getFreezeHistory(userId: string): Promise<WalletFreeze[]> {
    return await this.getWalletFreezes(userId);
  }

  // Check if USSD code is valid for freeze operations
  async validateUSSDCode(userId: string, code: string): Promise<{ valid: boolean; operation: 'freeze' | 'unfreeze' | null }> {
    const activeFreeze = await this.getActiveFreeze(userId);

    if (code.startsWith('FRE') && !activeFreeze) {
      return { valid: true, operation: 'freeze' };
    }

    if (code.startsWith('UNF') && activeFreeze) {
      const unfreezeCode = code.replace('UNF', '');
      if (activeFreeze.unfreezeCode === unfreezeCode) {
        return { valid: true, operation: 'unfreeze' };
      }
    }

    return { valid: false, operation: null };
  }
}

// Singleton instance
export const walletFreezeService = new WalletFreezeService();
