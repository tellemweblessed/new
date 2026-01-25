import AsyncStorage from '@react-native-async-storage/async-storage';
import uuid from 'react-native-uuid';
import { USSDToken } from '../types';

class USSDTokenService {
  private readonly STORAGE_KEY = 'ussd_tokens';

  // Generate unique 6-digit token code
  private generateTokenCode(): string {
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += Math.floor(Math.random() * 10).toString();
    }
    return code;
  }

  // Create USSD token for non-wallet user
  async createUSSDToken(
    senderId: string,
    senderName: string,
    amount: number,
    description: string,
    recipientPhone?: string
  ): Promise<USSDToken> {
    const token: USSDToken = {
      id: uuid.v4().toString(),
      code: this.generateTokenCode(),
      amount,
      senderId,
      senderName,
      description,
      createdAt: Date.now(),
      expiresAt: Date.now() + (7 * 24 * 60 * 60 * 1000), // 7 days expiry
      claimed: false,
      claimMethod: 'ussd',
    };

    const existingTokens = await this.getUSSDTokens();
    existingTokens.push(token);

    await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(existingTokens));

    // In real app, send SMS/USSD with token code
    if (recipientPhone) {
      await this.sendTokenNotification(token, recipientPhone);
    }

    return token;
  }

  // Send token notification via SMS/USSD
  private async sendTokenNotification(token: USSDToken, phoneNumber: string) {
    // Simulate SMS sending - in real app, integrate with SMS gateway
    const message = `ShashaPay: ${token.senderName} sent you $${token.amount.toFixed(2)}. Token: ${token.code}. Expires: ${new Date(token.expiresAt).toLocaleDateString()}. Dial *123*${token.code}# to claim.`;

    console.log(`SMS to ${phoneNumber}: ${message}`);

    // Real implementation would call SMS API:
    // await smsService.sendSMS(phoneNumber, message);
  }

  // Get all USSD tokens
  async getUSSDTokens(): Promise<USSDToken[]> {
    try {
      const stored = await AsyncStorage.getItem(this.STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error getting USSD tokens:', error);
      return [];
    }
  }

  // Get active (unclaimed, unexpired) tokens for a user
  async getActiveTokensForUser(userId: string): Promise<USSDToken[]> {
    const allTokens = await this.getUSSDTokens();
    const now = Date.now();

    return allTokens.filter(token =>
      token.senderId === userId &&
      !token.claimed &&
      token.expiresAt > now
    );
  }

  // Claim token via USSD/SMS/Agent
  async claimToken(tokenCode: string, claimantId: string, claimMethod: 'ussd' | 'sms' | 'agent'): Promise<boolean> {
    const tokens = await this.getUSSDTokens();
    const tokenIndex = tokens.findIndex(t => t.code === tokenCode && !t.claimed);

    if (tokenIndex === -1) {
      return false; // Token not found or already claimed
    }

    const token = tokens[tokenIndex];

    // Check if token is expired
    if (token.expiresAt < Date.now()) {
      return false;
    }

    // Mark token as claimed
    token.claimed = true;
    token.claimedAt = Date.now();
    token.claimedBy = claimantId;
    token.claimMethod = claimMethod;

    await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(tokens));

    // In real app, credit money to claimant's wallet
    // await walletService.creditAmount(claimantId, token.amount);

    return true;
  }

  // Validate token code (for USSD checking)
  async validateTokenCode(tokenCode: string): Promise<{ valid: boolean; amount?: number; expiresAt?: number }> {
    const tokens = await this.getUSSDTokens();
    const token = tokens.find(t => t.code === tokenCode && !t.claimed);

    if (!token) {
      return { valid: false };
    }

    if (token.expiresAt < Date.now()) {
      return { valid: false };
    }

    return {
      valid: true,
      amount: token.amount,
      expiresAt: token.expiresAt
    };
  }

  // Clean up expired tokens
  async cleanupExpiredTokens() {
    const tokens = await this.getUSSDTokens();
    const now = Date.now();

    const activeTokens = tokens.filter(token =>
      !token.claimed && token.expiresAt > now
    );

    await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(activeTokens));
  }

  // Get token statistics
  async getTokenStats() {
    const tokens = await this.getUSSDTokens();
    const now = Date.now();

    return {
      total: tokens.length,
      active: tokens.filter(t => !t.claimed && t.expiresAt > now).length,
      claimed: tokens.filter(t => t.claimed).length,
      expired: tokens.filter(t => !t.claimed && t.expiresAt <= now).length,
      totalValue: tokens.reduce((sum, t) => sum + t.amount, 0),
      claimedValue: tokens.filter(t => t.claimed).reduce((sum, t) => sum + t.amount, 0),
    };
  }
}

// Singleton instance
export const ussdTokenService = new USSDTokenService();
