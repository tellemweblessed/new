import { CrossServiceRoute } from '../types';

class CrossServiceRoutingService {
  private routes: CrossServiceRoute[] = [
    // EcoCash to other services
    {
      id: 'ecocash_to_innbucks',
      fromService: 'ecocash',
      toService: 'innbucks',
      fee: 1.5,
      processingTime: 2,
      successRate: 0.95,
      isActive: true,
    },
    {
      id: 'ecocash_to_zipit',
      fromService: 'ecocash',
      toService: 'zipit',
      fee: 1.0,
      processingTime: 1,
      successRate: 0.98,
      isActive: true,
    },
    // InnBucks to other services
    {
      id: 'innbucks_to_ecocash',
      fromService: 'innbucks',
      toService: 'ecocash',
      fee: 1.5,
      processingTime: 3,
      successRate: 0.92,
      isActive: true,
    },
    {
      id: 'innbucks_to_zipit',
      fromService: 'innbucks',
      toService: 'zipit',
      fee: 1.2,
      processingTime: 2,
      successRate: 0.96,
      isActive: true,
    },
    // ZIPIT to other services
    {
      id: 'zipit_to_ecocash',
      fromService: 'zipit',
      toService: 'ecocash',
      fee: 0.8,
      processingTime: 1,
      successRate: 0.97,
      isActive: true,
    },
    {
      id: 'zipit_to_innbucks',
      fromService: 'zipit',
      toService: 'innbucks',
      fee: 1.0,
      processingTime: 2,
      successRate: 0.94,
      isActive: true,
    },
    // Bank to mobile money routes
    {
      id: 'zb_to_ecocash',
      fromService: 'zb_bank',
      toService: 'ecocash',
      fee: 2.0,
      processingTime: 5,
      successRate: 0.90,
      isActive: true,
    },
    {
      id: 'fbc_to_innbucks',
      fromService: 'fbc_bank',
      toService: 'innbucks',
      fee: 2.5,
      processingTime: 10,
      successRate: 0.85,
      isActive: true,
    },
  ];

  // Get available routes from a service
  getRoutesFromService(fromService: string): CrossServiceRoute[] {
    return this.routes.filter(route =>
      route.fromService === fromService && route.isActive
    );
  }

  // Get available routes to a service
  getRoutesToService(toService: string): CrossServiceRoute[] {
    return this.routes.filter(route =>
      route.toService === toService && route.isActive
    );
  }

  // Find route between two services
  findRoute(fromService: string, toService: string): CrossServiceRoute | null {
    return this.routes.find(route =>
      route.fromService === fromService &&
      route.toService === toService &&
      route.isActive
    ) || null;
  }

  // Get all available routes
  getAllRoutes(): CrossServiceRoute[] {
    return this.routes.filter(route => route.isActive);
  }

  // Calculate cross-service transfer fee
  calculateTransferFee(fromService: string, toService: string, amount: number): {
    fee: number;
    total: number;
    route?: CrossServiceRoute;
  } {
    const route = this.findRoute(fromService, toService);

    if (!route) {
      return { fee: 0, total: amount };
    }

    const fee = route.fee;
    const total = amount + fee;

    return { fee, total, route };
  }

  // Get service display names
  getServiceDisplayName(serviceType: string): string {
    const serviceNames: { [key: string]: string } = {
      ecocash: 'EcoCash',
      innbucks: 'InnBucks',
      zipit: 'ZIPIT',
      zb_bank: 'ZB Bank',
      fbc_bank: 'FBC Bank',
      cbz_bank: 'CBZ Bank',
      stanbic_bank: 'Stanbic Bank',
    };

    return serviceNames[serviceType] || serviceType;
  }

  // Get supported services for cross-transfer
  getSupportedServices(): string[] {
    const services = new Set<string>();

    this.routes.forEach(route => {
      if (route.isActive) {
        services.add(route.fromService);
        services.add(route.toService);
      }
    });

    return Array.from(services);
  }

  // Check if cross-service transfer is supported between two services
  isCrossTransferSupported(fromService: string, toService: string): boolean {
    return this.findRoute(fromService, toService) !== null;
  }

  // Get route statistics
  getRouteStats() {
    const activeRoutes = this.routes.filter(r => r.isActive);

    return {
      totalRoutes: activeRoutes.length,
      averageFee: activeRoutes.reduce((sum, r) => sum + r.fee, 0) / activeRoutes.length,
      averageProcessingTime: activeRoutes.reduce((sum, r) => sum + r.processingTime, 0) / activeRoutes.length,
      averageSuccessRate: activeRoutes.reduce((sum, r) => sum + r.successRate, 0) / activeRoutes.length,
      supportedServices: this.getSupportedServices().length,
    };
  }

  // Simulate cross-service transfer (for testing)
  async simulateCrossTransfer(
    fromService: string,
    toService: string,
    amount: number,
    recipientId: string
  ): Promise<{ success: boolean; transactionId?: string; processingTime?: number }> {
    const route = this.findRoute(fromService, toService);

    if (!route) {
      return { success: false };
    }

    // Simulate processing delay
    await new Promise(resolve => setTimeout(resolve, route.processingTime * 1000));

    // Simulate success based on route's success rate
    const success = Math.random() < route.successRate;

    if (success) {
      return {
        success: true,
        transactionId: `xfer_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        processingTime: route.processingTime,
      };
    }

    return { success: false };
  }
}

// Singleton instance
export const crossServiceRouting = new CrossServiceRoutingService();
