import apiService from './api';

// Wallet API Configuration
const WALLET_API_BASE_URL = `${process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:4000/api/v1'}/wallets`;

class WalletApiService {
  private baseURL: string;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = await apiService.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as any),
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${this.baseURL}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      if (response.status === 401) {
        await apiService.clearToken();
        throw new Error('Authentication required');
      }
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `API Error: ${response.status}`);
    }

    return response.json();
  }

  // ============================================
  // BALANCE ENDPOINTS
  // ============================================

  async getBalance() {
    const response = await this.request<any>('/my-wallet');

    // Backend returns: { success, data: { wallet: { balance, pending_balance?, currency, is_frozen } } }
    const wallet = response?.data?.wallet;
    if (wallet) {
      const available = Number(wallet.balance || 0);
      const pending = Number(wallet.pending_balance || 0);
      const isFrozen = !!wallet.is_frozen;

      return {
        available,
        pending,
        frozen: 0,
        currency: wallet.currency || 'USD',
        total: available + pending,
        isFrozen,
        wallet,
      };
    }

    // Fallback: if already in the expected shape
    return response.data;
  }

  async getFreezeHistory(limit = 50, offset = 0) {
    const response = await this.request<{
      success: boolean;
      data: {
        history: Array<{
          id: string;
          wallet_id: string;
          action: 'freeze' | 'unfreeze';
          reason?: string | null;
          requested_via?: string | null;
          created_at: string;
        }>;
        limit: number;
        offset: number;
      };
    }>(`/freeze-history?limit=${limit}&offset=${offset}`);
    return response.data;
  }

  async freezeWallet(walletId: string, reason: string) {
    const response = await this.request<{
      success: boolean;
      data: {
        wallet: any;
        unfreezeCode: string;
        message: string;
      };
    }>(`/${walletId}/freeze`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
    return response.data;
  }

  async unfreezeWallet(walletId: string, unfreezeCode: string) {
    const response = await this.request<{
      success: boolean;
      data: {
        wallet: any;
        message: string;
      };
    }>(`/${walletId}/unfreeze`, {
      method: 'POST',
      body: JSON.stringify({ unfreezeCode }),
    });
    return response.data;
  }

  // ============================================
  // TRANSACTION ENDPOINTS
  // ============================================

  async getTransactions(page = 1, limit = 20) {
    const response = await this.request<{
      success: boolean;
      data: {
        transactions: any[];
        total: number;
        hasMore: boolean;
      };
    }>(`/transactions?page=${page}&limit=${limit}`);
    return response.data;
  }

  async getTransaction(transactionId: string) {
    const response = await this.request<{
      success: boolean;
      data: any;
    }>(`/transactions/${transactionId}`);
    return response.data;
  }

  async sendMoney(recipientWalletId: string, amount: number, description: string, paymentMethod: string = 'card') {
    const response = await this.request<{
      success: boolean;
      data: any;
    }>('/transactions', {
      method: 'POST',
      body: JSON.stringify({
        recipient_wallet_id: recipientWalletId,
        amount,
        description,
        payment_method: paymentMethod,
      }),
    });
    return response.data;
  }

  // ============================================
  // AGENT ENDPOINTS
  // ============================================

  async getNearbyAgents(latitude: number, longitude: number, radius = 5) {
    const response = await this.request<{
      success: boolean;
      data: any[];
    }>(`/agents?latitude=${latitude}&longitude=${longitude}&radius=${radius}`);
    return response.data;
  }

  async getAgent(agentId: string) {
    const response = await this.request<{
      success: boolean;
      data: any;
    }>(`/agents/${agentId}`);
    return response.data;
  }

  // ============================================
  // GATEWAY ENDPOINTS
  // ============================================

  async getTopupGateways() {
    const response = await this.request<{
      success: boolean;
      data: any[];
    }>('/gateways');
    return response.data;
  }
}

// Create and export wallet API instance
console.log('[WalletAPI] Base URL:', WALLET_API_BASE_URL);
export const walletApiService = new WalletApiService(WALLET_API_BASE_URL);

// ============================================
// CARD API SERVICE (separate endpoint)
// ============================================

const CARD_API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:4000/api/v1';

class CardApiService {
  private baseURL: string;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = await apiService.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as any),
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${this.baseURL}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      if (response.status === 401) {
        await apiService.clearToken();
        throw new Error('Authentication required');
      }
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `API Error: ${response.status}`);
    }

    return response.json();
  }

  async getCards() {
    const response = await this.request<{
      success: boolean;
      data: { cards: any[]; count: number };
    }>('/cards');
    // Backend returns { success, data: { cards: [...], count: N } }
    return response.data?.cards || [];
  }

  async addCard(cardData: {
    type: 'debit' | 'credit' | 'prepaid';
    last_four: string;
    expiry_month: number;
    expiry_year: number;
    cardholder_name: string;
    bank_name: string;
    is_default?: boolean;
  }) {
    // Generate a proper 16-digit card number (12 digits + user's last 4)
    const mockCardNumber = `411111111111${cardData.last_four}`;
    
    const response = await this.request<{
      success: boolean;
      data: { card: any };
    }>('/cards', {
      method: 'POST',
      body: JSON.stringify({
        cardNumber: mockCardNumber,
        cardholderName: cardData.cardholder_name,
        expiryDate: `${String(cardData.expiry_month).padStart(2, '0')}/${String(cardData.expiry_year).slice(-2)}`,
        cardType: cardData.type,
        issuer: cardData.bank_name,
      }),
    });
    // Backend returns { success, data: { card: {...} } }
    return response.data?.card || response.data;
  }

  async updateCard(cardId: string, updates: any) {
    const response = await this.request<{
      success: boolean;
      data: any;
    }>(`/cards/${cardId}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    return response.data;
  }

  async setDefaultCard(cardId: string) {
    const response = await this.request<{
      success: boolean;
      data: any;
    }>(`/cards/${cardId}/set-default`, {
      method: 'POST',
    });
    return response.data;
  }

  async deleteCard(cardId: string) {
    await this.request(`/cards/${cardId}`, {
      method: 'DELETE',
    });
  }
}

export const cardApiService = new CardApiService(CARD_API_BASE_URL);

// For backward compatibility
export { WalletApiService };
