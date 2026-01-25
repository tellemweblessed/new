export interface FeeStructure {
  type: 'fixed' | 'percentage' | 'tiered';
  amount?: number;
  percentage?: number;
  tiers?: {
    minAmount: number;
    maxAmount: number;
    fee: number;
  }[];
  minFee?: number;
  maxFee?: number;
}

export interface ServiceFees {
  [serviceKey: string]: FeeStructure;
}

class FeeService {
  private feeStructures: ServiceFees = {
    // Zimbabwe Local Mobile Money
    ecocash: {
      type: 'percentage',
      percentage: 1.0, // 1%
      minFee: 0.5,
      maxFee: 50,
    },
    onemoney: {
      type: 'percentage',
      percentage: 1.0,
      minFee: 0.5,
      maxFee: 50,
    },
    telecash: {
      type: 'percentage',
      percentage: 1.5,
      minFee: 0.75,
      maxFee: 75,
    },
    innbucks: {
      type: 'percentage',
      percentage: 1.2,
      minFee: 0.6,
      maxFee: 60,
    },
    paynow: {
      type: 'percentage',
      percentage: 0.5,
      minFee: 0.25,
      maxFee: 25,
    },
    zipit: {
      type: 'percentage',
      percentage: 0.8,
      minFee: 0.4,
      maxFee: 40,
    },

    // Banks
    zb_bank: {
      type: 'fixed',
      amount: 0, // Free for now
    },
    fbc_bank: {
      type: 'fixed',
      amount: 0,
    },
    cbz_bank: {
      type: 'fixed',
      amount: 0,
    },
    stanbic_bank: {
      type: 'fixed',
      amount: 0,
    },
    zimswitch: {
      type: 'fixed',
      amount: 0,
    },

    // International Remittance
    worldremit: {
      type: 'tiered',
      tiers: [
        { minAmount: 0, maxAmount: 100, fee: 3.99 },
        { minAmount: 100, maxAmount: 500, fee: 7.99 },
        { minAmount: 500, maxAmount: 1000, fee: 12.99 },
        { minAmount: 1000, maxAmount: 2000, fee: 19.99 },
      ],
    },
    mukuru: {
      type: 'percentage',
      percentage: 2.5,
      minFee: 1.5,
      maxFee: 100,
    },
    western_union: {
      type: 'tiered',
      tiers: [
        { minAmount: 0, maxAmount: 100, fee: 4.99 },
        { minAmount: 100, maxAmount: 500, fee: 9.99 },
        { minAmount: 500, maxAmount: 1000, fee: 14.99 },
        { minAmount: 1000, maxAmount: 5000, fee: 24.99 },
      ],
    },
    moneygram: {
      type: 'tiered',
      tiers: [
        { minAmount: 0, maxAmount: 100, fee: 4.5 },
        { minAmount: 100, maxAmount: 500, fee: 8.5 },
        { minAmount: 500, maxAmount: 1000, fee: 13.5 },
        { minAmount: 1000, maxAmount: 3000, fee: 23.5 },
      ],
    },
    wise: {
      type: 'percentage',
      percentage: 2.0,
      minFee: 0.5,
      maxFee: 200,
    },
    remitly: {
      type: 'tiered',
      tiers: [
        { minAmount: 0, maxAmount: 100, fee: 3.5 },
        { minAmount: 100, maxAmount: 500, fee: 7.5 },
        { minAmount: 500, maxAmount: 1000, fee: 12.5 },
        { minAmount: 1000, maxAmount: 2500, fee: 22.5 },
      ],
    },

    // Global
    stripe: {
      type: 'percentage',
      percentage: 2.9, // Standard Stripe fee
      minFee: 0.3,
    },
    paypal: {
      type: 'percentage',
      percentage: 2.99,
      minFee: 0.49,
    },
    bank_transfer: {
      type: 'fixed',
      amount: 0,
    },
    mpesa: {
      type: 'percentage',
      percentage: 1.5,
      minFee: 0.5,
      maxFee: 75,
    },
    agent: {
      type: 'fixed',
      amount: 0,
    },

    // Transfer Types
    wallet_transfer: {
      type: 'fixed',
      amount: 0, // Free internal transfers
    },
    ussd_token: {
      type: 'percentage',
      percentage: 0.5, // Low fee for token generation
      minFee: 0.25,
      maxFee: 10,
    },
    cross_service: {
      type: 'percentage',
      percentage: 1.5, // Cross-service routing fee
      minFee: 0.75,
      maxFee: 25,
    },
  };

  // Calculate fee for a service and amount
  calculateFee(serviceKey: string, amount: number, transferType?: string): {
    fee: number;
    total: number;
    breakdown: string;
  } {
    const feeStructure = transferType
      ? this.feeStructures[transferType] || this.feeStructures[serviceKey]
      : this.feeStructures[serviceKey];

    if (!feeStructure) {
      return { fee: 0, total: amount, breakdown: 'No fee structure found' };
    }

    let fee = 0;

    switch (feeStructure.type) {
      case 'fixed':
        fee = feeStructure.amount || 0;
        break;

      case 'percentage':
        fee = (amount * (feeStructure.percentage || 0)) / 100;

        // Apply min/max limits
        if (feeStructure.minFee && fee < feeStructure.minFee) {
          fee = feeStructure.minFee;
        }
        if (feeStructure.maxFee && fee > feeStructure.maxFee) {
          fee = feeStructure.maxFee;
        }
        break;

      case 'tiered':
        if (feeStructure.tiers) {
          for (const tier of feeStructure.tiers) {
            if (amount >= tier.minAmount && amount <= tier.maxAmount) {
              fee = tier.fee;
              break;
            }
          }
        }
        break;
    }

    const total = amount + fee;

    let breakdown = '';
    switch (feeStructure.type) {
      case 'fixed':
        breakdown = `Fixed fee: $${fee.toFixed(2)}`;
        break;
      case 'percentage':
        breakdown = `${feeStructure.percentage}% fee: $${fee.toFixed(2)}`;
        break;
      case 'tiered':
        breakdown = `Tiered fee: $${fee.toFixed(2)}`;
        break;
    }

    return { fee, total, breakdown };
  }

  // Get fee preview for multiple services
  getFeeComparison(services: string[], amount: number): {
    service: string;
    fee: number;
    total: number;
    breakdown: string;
  }[] {
    return services.map(service => ({
      service,
      ...this.calculateFee(service, amount),
    }));
  }

  // Get cheapest option for amount
  getCheapestOption(services: string[], amount: number): {
    service: string;
    fee: number;
    total: number;
    savings: number;
  } | null {
    const comparisons = this.getFeeComparison(services, amount);

    if (comparisons.length === 0) return null;

    const sorted = comparisons.sort((a, b) => a.total - b.total);
    const cheapest = sorted[0];
    const mostExpensive = sorted[sorted.length - 1];

    return {
      ...cheapest,
      savings: mostExpensive.total - cheapest.total,
    };
  }

  // Get service display name
  getServiceDisplayName(serviceKey: string): string {
    const serviceNames: { [key: string]: string } = {
      ecocash: 'EcoCash',
      onemoney: 'OneMoney',
      telecash: 'Telecash',
      innbucks: 'InnBucks',
      paynow: 'PayNow',
      zipit: 'ZIPIT',
      zb_bank: 'ZB Bank',
      fbc_bank: 'FBC Bank',
      cbz_bank: 'CBZ Bank',
      stanbic_bank: 'Stanbic Bank',
      zimswitch: 'ZimSwitch',
      worldremit: 'WorldRemit',
      mukuru: 'Mukuru',
      western_union: 'Western Union',
      moneygram: 'MoneyGram',
      wise: 'Wise',
      remitly: 'Remitly',
      stripe: 'Credit Card',
      paypal: 'PayPal',
      bank_transfer: 'Bank Transfer',
      mpesa: 'M-Pesa',
      agent: 'Cash Agent',
    };

    return serviceNames[serviceKey] || serviceKey;
  }

  // Get fee statistics
  getFeeStats() {
    const services = Object.keys(this.feeStructures);
    const avgFees = services.map(service => {
      const testAmounts = [10, 50, 100, 500];
      const avgFee = testAmounts.reduce((sum, amount) => {
        return sum + this.calculateFee(service, amount).fee;
      }, 0) / testAmounts.length;

      return { service, avgFee };
    });

    const sortedByFee = avgFees.sort((a, b) => a.avgFee - b.avgFee);

    return {
      cheapest: sortedByFee[0],
      mostExpensive: sortedByFee[sortedByFee.length - 1],
      averageFee: avgFees.reduce((sum, s) => sum + s.avgFee, 0) / avgFees.length,
      freeServices: services.filter(s => this.feeStructures[s].type === 'fixed' && this.feeStructures[s].amount === 0),
    };
  }
}

// Singleton instance
export const feeService = new FeeService();
