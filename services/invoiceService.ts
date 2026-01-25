import { getApiUrl } from '../config';
import apiService from './api';
import {
  Invoice,
  InvoiceItem,
  InvoicePayment,
  InvoiceTemplate,
  InvoiceStats
} from '../types';

class InvoiceService {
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

    const response = await fetch(getApiUrl(endpoint), {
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

  /**
   * Invoice Templates
   */
  async createTemplate(template: Omit<InvoiceTemplate, 'id' | 'created_at' | 'updated_at'>): Promise<InvoiceTemplate> {
    return this.request('invoices/templates', {
      method: 'POST',
      body: JSON.stringify(template),
    });
  }

  async getTemplates(merchantId: string): Promise<InvoiceTemplate[]> {
    return this.request(`invoices/templates`);
  }

  async getTemplate(id: string): Promise<InvoiceTemplate> {
    return this.request(`invoices/templates/${id}`);
  }

  async updateTemplate(id: string, updates: Partial<InvoiceTemplate>): Promise<InvoiceTemplate> {
    return this.request(`invoices/templates/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async deleteTemplate(id: string): Promise<void> {
    await this.request(`invoices/templates/${id}`, {
      method: 'DELETE',
    });
  }

  /**
   * Invoices
   */
  async createInvoice(invoice: Omit<Invoice, 'id' | 'created_at' | 'updated_at'>): Promise<Invoice> {
    const response = await this.request<{ success: boolean; data: { invoice: Invoice } }>('invoices', {
      method: 'POST',
      body: JSON.stringify(invoice),
    });
    return response.data.invoice;
  }

  async getInvoices(merchantId: string): Promise<Invoice[]> {
    const response = await this.request<{ success: boolean; data: { invoices: Invoice[] } }>('invoices');
    return response.data?.invoices || [];
  }

  async getInvoice(id: string): Promise<Invoice> {
    const response = await this.request<{ success: boolean; data: { invoice: Invoice } }>(`invoices/${id}`);
    return response.data.invoice;
  }

  async updateInvoice(id: string, updates: Partial<Invoice>): Promise<Invoice> {
    const response = await this.request<{ success: boolean; data: { invoice: Invoice } }>(`invoices/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    return response.data.invoice;
  }

  async sendInvoice(id: string): Promise<Invoice> {
    const response = await this.request<{ success: boolean; data: { invoice: Invoice } }>(
      `invoices/${id}/send`,
      {
        method: 'POST',
      }
    );
    return response.data.invoice;
  }

  async deleteInvoice(id: string): Promise<void> {
    await this.request(`invoices/${id}`, {
      method: 'DELETE',
    });
  }

  /**
   * Payments
   */
  async recordPayment(invoiceId: string, payment: Omit<InvoicePayment, 'id'>): Promise<InvoicePayment> {
    const response = await this.request<{ success: boolean; data: { payment: InvoicePayment } }>(
      `invoices/${invoiceId}/payments`,
      {
        method: 'POST',
        body: JSON.stringify(payment),
      }
    );
    return response.data.payment;
  }

  async getInvoicePayments(invoiceId: string): Promise<InvoicePayment[]> {
    const response = await this.request<{ success: boolean; data: { payments: InvoicePayment[] } }>(
      `invoices/${invoiceId}/payments`
    );
    return response.data?.payments || [];
  }

  /**
   * Statistics
   */
  async calculateStats(merchantId: string): Promise<InvoiceStats> {
    const response = await this.request<{ success: boolean; data: { stats: InvoiceStats } }>(
      `invoices/analytics/summary`,
      {
        method: 'POST',
      }
    );
    return response.data.stats;
  }

  async getStats(merchantId: string, date?: string): Promise<InvoiceStats> {
    const response = await this.request<{ success: boolean; data: { stats: InvoiceStats } }>(
      `invoices/analytics/summary`
    );
    return response.data.stats;
  }

  /**
   * Utility functions
   */
  calculateInvoiceTotals(items: InvoiceItem[]): { subtotal: number; taxTotal: number; total: number } {
    let subtotal = 0;
    let taxTotal = 0;

    items.forEach(item => {
      const itemTotal = item.quantity * item.unit_price;
      subtotal += itemTotal;

      if (item.tax_rate && item.tax_rate > 0) {
        taxTotal += itemTotal * (item.tax_rate / 100);
      }
    });

    return {
      subtotal,
      taxTotal,
      total: subtotal + taxTotal,
    };
  }

  getStatusColor(status: Invoice['status']): string {
    switch (status) {
      case 'paid': return '#10B981'; // green
      case 'sent': return '#3B82F6'; // blue
      case 'overdue': return '#EF4444'; // red
      case 'draft': return '#6B7280'; // gray
      case 'cancelled': return '#DC2626'; // dark red
      default: return '#6B7280';
    }
  }

  getStatusLabel(status: Invoice['status']): string {
    switch (status) {
      case 'paid': return 'Paid';
      case 'sent': return 'Sent';
      case 'overdue': return 'Overdue';
      case 'draft': return 'Draft';
      case 'cancelled': return 'Cancelled';
      default: return 'Unknown';
    }
  }

  formatCurrency(amount: number, currency: string = 'USD'): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  }

  getDaysUntilDue(dueDate: string): number {
    const due = new Date(dueDate);
    const now = new Date();
    const diffTime = due.getTime() - now.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  isOverdue(dueDate: string): boolean {
    return this.getDaysUntilDue(dueDate) < 0;
  }
}

export const invoiceService = new InvoiceService();
