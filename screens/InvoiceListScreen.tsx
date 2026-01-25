import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';
import { Invoice } from '../types';
import { invoiceService } from '../services/invoiceService';
import { useAuth } from '../contexts/AuthContext';

type InvoiceListScreenNavigationProp = StackNavigationProp<any>;

interface InvoiceListItemProps {
  invoice: Invoice;
  onPress: (invoice: Invoice) => void;
}

const InvoiceListItem: React.FC<InvoiceListItemProps> = ({ invoice, onPress }) => {
  const daysUntilDue = invoiceService.getDaysUntilDue(invoice.due_date);
  const isOverdue = invoiceService.isOverdue(invoice.due_date);

  return (
    <TouchableOpacity
      style={[styles.invoiceItem, isOverdue && styles.invoiceItemOverdue]}
      onPress={() => onPress(invoice)}
    >
      <View style={styles.invoiceHeader}>
        <View style={styles.invoiceInfo}>
          <Text style={styles.customerName} numberOfLines={1}>
            {invoice.customer_name}
          </Text>
          <Text style={styles.invoiceNumber}>#{invoice.invoice_number}</Text>
        </View>
        <View style={styles.invoiceAmount}>
          <Text style={styles.amount}>
            {invoiceService.formatCurrency(invoice.total_amount, invoice.currency)}
          </Text>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: invoiceService.getStatusColor(invoice.status) + '20' }
            ]}
          >
            <Text
              style={[
                styles.statusText,
                { color: invoiceService.getStatusColor(invoice.status) }
              ]}
            >
              {invoiceService.getStatusLabel(invoice.status)}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.invoiceFooter}>
        <Text style={styles.dueDate}>
          Due: {new Date(invoice.due_date).toLocaleDateString()}
        </Text>
        {isOverdue && (
          <Text style={styles.overdueText}>
            {Math.abs(daysUntilDue)} days overdue
          </Text>
        )}
        {!isOverdue && daysUntilDue <= 7 && daysUntilDue > 0 && (
          <Text style={styles.dueSoonText}>
            Due in {daysUntilDue} days
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
};

const StatusFilter: React.FC<{
  selectedStatus: string | null;
  onStatusChange: (status: string | null) => void;
}> = ({ selectedStatus, onStatusChange }) => {
  const statuses = [
    { key: null, label: 'All' },
    { key: 'draft', label: 'Draft' },
    { key: 'sent', label: 'Sent' },
    { key: 'paid', label: 'Paid' },
    { key: 'overdue', label: 'Overdue' },
  ];

  return (
    <View style={styles.filterContainer}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterScrollContent}
      >
        {statuses.map((status) => (
          <TouchableOpacity
            key={status.key || 'all'}
            style={[
              styles.filterButton,
              selectedStatus === status.key && styles.filterButtonActive,
            ]}
            onPress={() => onStatusChange(status.key)}
          >
            <Text
              style={[
                styles.filterButtonText,
                selectedStatus === status.key && styles.filterButtonTextActive,
              ]}
            >
              {status.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

export default function InvoiceListScreen() {
  const navigation = useNavigation<InvoiceListScreenNavigationProp>();
  const { user } = useAuth();

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [filteredInvoices, setFilteredInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);

  useEffect(() => {
    loadInvoices();
  }, []);

  useEffect(() => {
    filterInvoices();
  }, [invoices, selectedStatus]);

  const loadInvoices = async () => {
    if (!user?.id) return;

    try {
      setLoading(true);
      const fetchedInvoices = await invoiceService.getInvoices(user.id);
      setInvoices(fetchedInvoices);
    } catch (error) {
      console.error('Error loading invoices:', error);
      Alert.alert('Error', 'Failed to load invoices. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const filterInvoices = () => {
    if (!selectedStatus) {
      setFilteredInvoices(invoices);
    } else {
      setFilteredInvoices(invoices.filter(invoice => invoice.status === selectedStatus));
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadInvoices();
    setRefreshing(false);
  };

  const handleInvoicePress = (invoice: Invoice) => {
    navigation.navigate('InvoiceDetail', { invoiceId: invoice.id });
  };

  const handleCreateInvoice = () => {
    navigation.navigate('CreateInvoice');
  };

  const getStatusCounts = () => {
    const counts = {
      all: invoices.length,
      draft: 0,
      sent: 0,
      paid: 0,
      overdue: 0,
      cancelled: 0};

    invoices.forEach(invoice => {
      counts[invoice.status]++;
    });

    return counts;
  };

  const statusCounts = getStatusCounts();

  if (loading && !refreshing) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading invoices...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color={COLORS.gray900} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Invoices</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.analyticsButton}
            onPress={() => navigation.navigate('InvoiceAnalytics')}
          >
            <Ionicons name="bar-chart" size={20} color={COLORS.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.createButton}
            onPress={handleCreateInvoice}
          >
            <Ionicons name="add" size={24} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Status Summary */}
      <View style={styles.summaryContainer}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{statusCounts.all}</Text>
          <Text style={styles.summaryLabel}>Total</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{statusCounts.sent}</Text>
          <Text style={styles.summaryLabel}>Sent</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{statusCounts.paid}</Text>
          <Text style={styles.summaryLabel}>Paid</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{statusCounts.overdue}</Text>
          <Text style={styles.summaryLabel}>Overdue</Text>
        </View>
      </View>

      {/* Status Filter */}
      <StatusFilter
        selectedStatus={selectedStatus}
        onStatusChange={setSelectedStatus}
      />

      {/* Invoice List */}
      <FlatList
        data={filteredInvoices}
        keyExtractor={(item) => item.id || item.reference}
        renderItem={({ item }) => (
          <InvoiceListItem invoice={item} onPress={handleInvoicePress} />
        )}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[COLORS.primary]}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="document-text-outline" size={64} color={COLORS.gray300} />
            <Text style={styles.emptyTitle}>No invoices found</Text>
            <Text style={styles.emptySubtitle}>
              {selectedStatus
                ? `No ${selectedStatus} invoices`
                : 'Create your first invoice to get started'
              }
            </Text>
            <TouchableOpacity
              style={styles.emptyCreateButton}
              onPress={handleCreateInvoice}
            >
              <Text style={styles.emptyCreateButtonText}>Create Invoice</Text>
            </TouchableOpacity>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background},
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'},
  loadingText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray600},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray200},
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center'},
  backButton: {
    marginRight: SPACING.md},
  headerTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.gray900},
  headerActions: {
    flexDirection: 'row',
    gap: SPACING.sm},
  analyticsButton: {
    backgroundColor: COLORS.primary + '20',
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.sm},
  createButton: {
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.sm},
  summaryContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    paddingVertical: SPACING.md,
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm},
  summaryItem: {
    flex: 1,
    alignItems: 'center'},
  summaryValue: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.primary},
  summaryLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600,
    marginTop: SPACING.xs},
  filterContainer: {
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md},
  filterScrollContent: {
    gap: SPACING.sm},
  filterButton: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.gray100,
    borderWidth: 1,
    borderColor: COLORS.gray200},
  filterButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary},
  filterButtonText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '500',
    color: COLORS.gray700},
  filterButtonTextActive: {
    color: COLORS.white},
  listContainer: {
    padding: SPACING.lg,
    paddingTop: SPACING.md},
  invoiceItem: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
    borderWidth: 1,
    borderColor: COLORS.gray200},
  invoiceItemOverdue: {
    borderColor: COLORS.error,
    borderWidth: 2},
  invoiceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.md},
  invoiceInfo: {
    flex: 1},
  customerName: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.gray900,
    marginBottom: SPACING.xs},
  invoiceNumber: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600},
  invoiceAmount: {
    alignItems: 'flex-end'},
  amount: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: SPACING.xs},
  statusBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm},
  statusText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '500'},
  invoiceFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'},
  dueDate: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600},
  overdueText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.error,
    fontWeight: '500'},
  dueSoonText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.warning,
    fontWeight: '500'},
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: SPACING.xl},
  emptyTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.gray900,
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm},
  emptySubtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray600,
    textAlign: 'center',
    marginBottom: SPACING.lg},
  emptyCreateButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg},
  emptyCreateButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.white,
    fontWeight: '600'}});


