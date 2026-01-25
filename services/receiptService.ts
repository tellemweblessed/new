import QRCode from 'qrcode';
import { Transaction } from '../types';

export interface TransferReceipt {
  id: string;
  transactionId: string;
  amount: number;
  fromUser: string;
  toUser: string;
  timestamp: number;
  qrCode: string;
  verificationCode: string;
  status: 'valid' | 'expired' | 'used';
  expiresAt: number;
}

class ReceiptService {
  // Generate QR code data for receipt verification
  async generateReceiptQR(transaction: Transaction): Promise<string> {
    const qrData = {
      type: 'transfer_receipt',
      transactionId: transaction.id,
      amount: transaction.amount,
      from: transaction.fromUser || 'Unknown',
      to: transaction.toUser || 'Unknown',
      timestamp: transaction.timestamp,
      verificationCode: this.generateVerificationCode(),
    };

    try {
      const qrCodeDataURL = await QRCode.toDataURL(JSON.stringify(qrData));
      return qrCodeDataURL;
    } catch (error) {
      console.error('Error generating QR code:', error);
      return '';
    }
  }

  // Generate verification code for receipt
  private generateVerificationCode(): string {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  }

  // Create transfer receipt
  async createTransferReceipt(transaction: Transaction): Promise<TransferReceipt> {
    const qrCode = await this.generateReceiptQR(transaction);
    const verificationCode = this.generateVerificationCode();

    const receipt: TransferReceipt = {
      id: `receipt_${transaction.id}`,
      transactionId: transaction.id,
      amount: transaction.amount,
      fromUser: transaction.fromUser || 'Unknown',
      toUser: transaction.toUser || 'Unknown',
      timestamp: transaction.timestamp,
      qrCode,
      verificationCode,
      status: 'valid',
      expiresAt: Date.now() + (30 * 24 * 60 * 60 * 1000), // 30 days
    };

    // Store receipt (in real app, this would go to backend)
    await this.storeReceipt(receipt);

    return receipt;
  }

  // Store receipt locally
  private async storeReceipt(receipt: TransferReceipt): Promise<void> {
    try {
      // In real app, this would call an API
      console.log('Receipt stored:', receipt.id);
    } catch (error) {
      console.error('Error storing receipt:', error);
    }
  }

  // Verify receipt from QR code
  async verifyReceiptFromQR(qrData: string): Promise<{ valid: boolean; receipt?: TransferReceipt }> {
    try {
      const parsedData = JSON.parse(qrData);

      if (parsedData.type !== 'transfer_receipt') {
        return { valid: false };
      }

      // In real app, verify against backend
      const receipt: TransferReceipt = {
        id: parsedData.transactionId,
        transactionId: parsedData.transactionId,
        amount: parsedData.amount,
        fromUser: parsedData.from,
        toUser: parsedData.to,
        timestamp: parsedData.timestamp,
        qrCode: '', // Would be fetched from backend
        verificationCode: parsedData.verificationCode,
        status: 'valid',
        expiresAt: Date.now() + (30 * 24 * 60 * 60 * 1000),
      };

      return { valid: true, receipt };
    } catch (error) {
      console.error('Error verifying receipt:', error);
      return { valid: false };
    }
  }

  // Get receipt by transaction ID
  async getReceiptByTransactionId(transactionId: string): Promise<TransferReceipt | null> {
    // In real app, fetch from backend
    // For now, return mock data
    return {
      id: `receipt_${transactionId}`,
      transactionId,
      amount: 50,
      fromUser: 'John Doe',
      toUser: 'Jane Smith',
      timestamp: Date.now(),
      qrCode: '',
      verificationCode: 'ABC123',
      status: 'valid',
      expiresAt: Date.now() + (30 * 24 * 60 * 60 * 1000),
    };
  }
}

// Singleton instance
export const receiptService = new ReceiptService();
