import AsyncStorage from '@react-native-async-storage/async-storage';
import { walletFreezeService } from './walletFreezeService';

class USSDService {
  private readonly USSD_STORAGE_KEY = 'ussd_requests';

  // USSD codes for wallet operations
  private readonly USSD_CODES = {
    BALANCE_CHECK: '*123*1#',
    FREEZE_WALLET: '*123*FRE', // Followed by 6-digit code
    UNFREEZE_WALLET: '*123*UNF', // Followed by 6-digit code
    TRANSACTION_HISTORY: '*123*2#',
    HELP: '*123*0#',
  };

  // Process USSD request
  async processUSSDRequest(ussdString: string, userId: string): Promise<{ success: boolean; message: string; action?: string }> {
    try {
      // Log the USSD request
      await this.logUSSDRequest(userId, ussdString);

      // Remove the * and # characters and split by *
      const cleanUSSD = ussdString.replace(/[*#]/g, '');
      const parts = cleanUSSD.split('*');

      if (parts.length < 2 || parts[0] !== '123') {
        return {
          success: false,
          message: 'Invalid USSD code. Use *123*CODE# format.'
        };
      }

      const command = parts[1];

      // Balance check
      if (command === '1') {
        return {
          success: true,
          message: 'Your wallet balance is $2,450.75. Valid until 2024-12-31.',
          action: 'balance_check'
        };
      }

      // Transaction history
      if (command === '2') {
        return {
          success: true,
          message: 'Recent transactions: 1. Grocery Store -$42.50, 2. Coffee Shop -$12.00, 3. Salary +$2,000.00',
          action: 'transaction_history'
        };
      }

      // Help
      if (command === '0') {
        return {
          success: true,
          message: 'Available codes: *123*1# Balance, *123*2# History, *123*FREXXXXXX# Freeze, *123*UNFXXXXXX# Unfreeze',
          action: 'help'
        };
      }

      // Freeze wallet
      if (command.startsWith('FRE')) {
        const freezeCode = command.replace('FRE', '');
        if (freezeCode.length === 6) {
          const result = await walletFreezeService.processUSSDFreeze(userId, `FRE${freezeCode}`);
          return {
            success: result.success,
            message: result.message,
            action: 'freeze_wallet'
          };
        } else {
          return {
            success: false,
            message: 'Invalid freeze code format. Use *123*FREXXXXXX# where XXXXXX is 6 digits.'
          };
        }
      }

      // Unfreeze wallet
      if (command.startsWith('UNF')) {
        const unfreezeCode = command.replace('UNF', '');
        if (unfreezeCode.length === 6) {
          const result = await walletFreezeService.processUSSDFreeze(userId, `UNF${unfreezeCode}`);
          return {
            success: result.success,
            message: result.message,
            action: 'unfreeze_wallet'
          };
        } else {
          return {
            success: false,
            message: 'Invalid unfreeze code format. Use *123*UNFXXXXXX# where XXXXXX is 6 digits.'
          };
        }
      }

      return {
        success: false,
        message: 'Unknown command. Dial *123*0# for help.'
      };

    } catch (error) {
      console.error('USSD processing error:', error);
      return {
        success: false,
        message: 'Service temporarily unavailable. Please try again later.'
      };
    }
  }

  // Log USSD request for audit purposes
  private async logUSSDRequest(userId: string, ussdString: string): Promise<void> {
    try {
      const existingLogs = await AsyncStorage.getItem(`${this.USSD_STORAGE_KEY}_${userId}`);
      const logs = existingLogs ? JSON.parse(existingLogs) : [];

      logs.push({
        timestamp: Date.now(),
        ussdString,
        userId,
      });

      // Keep only last 50 requests
      if (logs.length > 50) {
        logs.splice(0, logs.length - 50);
      }

      await AsyncStorage.setItem(`${this.USSD_STORAGE_KEY}_${userId}`, JSON.stringify(logs));
    } catch (error) {
      console.error('Failed to log USSD request:', error);
    }
  }

  // Get USSD request history
  async getUSSDHistory(userId: string): Promise<any[]> {
    try {
      const stored = await AsyncStorage.getItem(`${this.USSD_STORAGE_KEY}_${userId}`);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Failed to get USSD history:', error);
      return [];
    }
  }

  // Simulate USSD call (for demo purposes)
  // In a real app, this would trigger the actual USSD call on the device
  async dialUSSD(ussdCode: string): Promise<{ success: boolean; message: string }> {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    // In a real implementation, this would use:
    // - Android: Intent.ACTION_CALL with tel:ussdCode
    // - iOS: Would need to use a different approach or web-based USSD

    return {
      success: true,
      message: `Dialing ${ussdCode}... (Demo mode)`
    };
  }

  // Get available USSD commands
  getAvailableCommands() {
    return {
      balance: this.USSD_CODES.BALANCE_CHECK,
      freeze: `${this.USSD_CODES.FREEZE_WALLET}XXXXXX#`,
      unfreeze: `${this.USSD_CODES.UNFREEZE_WALLET}XXXXXX#`,
      history: this.USSD_CODES.TRANSACTION_HISTORY,
      help: this.USSD_CODES.HELP,
    };
  }
}

// Singleton instance
export const ussdService = new USSDService();
