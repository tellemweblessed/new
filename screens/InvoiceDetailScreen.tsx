import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  SafeAreaView,
  Share,
  TextInput} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';
import { Invoice, InvoicePayment } from '../types';
import { invoiceService } from '../services/invoiceService';
import { useAuth } from '../contexts/AuthContext';

interface PaymentModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payment: Omit<InvoicePayment, 'id'>) => void;
  invoice: Invoice;
}

const PaymentModal: React.FC<PaymentModalProps> = ({ visible, onClose, onSubmit, invoice }) => {
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<InvoicePayment['payment_method']>('wallet');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    const paymentAmount = parseFloat(amount);
    if (!paymentAmount || paymentAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid payment amount');
      return;
    }

    setLoading(true);
    try {
      const payment: Omit<InvoicePayment, 'id'> = {
        invoice_id: invoice.id!,
        amount: paymentAmount,
        payment_method: paymentMethod,
        reference: reference.trim() || undefined,
        paid_at: new Date().toISOString(),
        notes: notes.trim() || undefined};

      await onSubmit(payment);
      onClose();
      setAmount('');
      setReference('');
      setNotes('');
    } catch (error) {
      console.error('Error recording payment:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!visible) return null;

  const outstandingAmount = invoice.total_amount - (invoice.payments?.reduce((sum, p) => sum + p.amount, 0) || 0);

  return (
    <View style={styles.modalOverlay}>
      <View style={styles.modalContent}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Record Payment</Text>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color={COLORS.gray600} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalBody}>
          <View style={styles.outstandingAmount}>
            <Text style={styles.outstandingLabel}>Outstanding Amount:</Text>
            <Text style={styles.outstandingValue}>
              {invoiceService.formatCurrency(outstandingAmount, invoice.currency)}
            </Text>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Payment Amount</Text>
            <View style={styles.amountInputContainer}>
              <Text style={styles.currencySymbol}>{invoice.currency}</Text>
              <TextInput
                style={styles.amountInput}
                placeholder="0.00"
                keyboardType="decimal-pad"
                value={amount}
                onChangeText={setAmount}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Payment Method</Text>
            <View style={styles.methodButtons}>
              {[
                { key: 'wallet', label: 'Wallet' },
                { key: 'mobile_money', label: 'Mobile Money' },
                { key: 'bank_transfer', label: 'Bank Transfer' },
                { key: 'card', label: 'Card' },
                { key: 'cash', label: 'Cash' },
              ].map((method) => (
                <TouchableOpacity
                  key={method.key}
                  style={[
                    styles.methodButton,
                    paymentMethod === method.key && styles.methodButtonActive,
                  ]}
                  onPress={() => setPaymentMethod(method.key as InvoicePayment['payment_method'])}
                >
                  <Text
                    style={[
                      styles.methodButtonText,
                      paymentMethod === method.key && styles.methodButtonTextActive,
                    ]}
                  >
                    {method.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Reference (Optional)</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Transaction reference"
              value={reference}
              onChangeText={setReference}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Notes (Optional)</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Payment notes"
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={2}
            />
          </View>
        </ScrollView>

        <View style={styles.modalFooter}>
          <TouchableOpacity
            style={[styles.modalButton, styles.cancelButton]}
            onPress={onClose}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modalButton, styles.submitButton, loading && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={loading}
          >
            <Text style={styles.submitButtonText}>
              {loading ? 'Recording...' : 'Record Payment'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

export default function InvoiceDetailScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { user } = useAuth();
  const { invoiceId } = route.params as { invoiceId: string };

  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [payments, setPayments] = useState<InvoicePayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  useEffect(() => {
    loadInvoice();
  }, [invoiceId]);

  const loadInvoice = async () => {
    if (!invoiceId) return;

    setLoading(true);
    try {
      const [invoiceData, paymentsData] = await Promise.all([
        invoiceService.getInvoice(invoiceId),
        invoiceService.getInvoicePayments(invoiceId),
      ]);

      setInvoice(invoiceData);
      setPayments(paymentsData);
    } catch (error) {
      console.error('Error loading invoice:', error);
      Alert.alert('Error', 'Failed to load invoice details');
    } finally {
      setLoading(false);
    }
  };

  const handleSendInvoice = async () => {
    if (!invoice) return;

    try {
      const sentInvoice = await invoiceService.sendInvoice(invoice.id!);
      setInvoice(sentInvoice);
      Alert.alert('Success', 'Invoice has been sent to the customer');
    } catch (error) {
      console.error('Error sending invoice:', error);
      Alert.alert('Error', 'Failed to send invoice');
    }
  };

  const handleRecordPayment = async (payment: Omit<InvoicePayment, 'id'>) => {
    if (!invoice) return;

    try {
      const newPayment = await invoiceService.recordPayment(invoice.id!, payment);
      setPayments(prev => [...prev, newPayment]);

      // Reload invoice to get updated status
      const updatedInvoice = await invoiceService.getInvoice(invoice.id!);
      setInvoice(updatedInvoice);

      Alert.alert('Success', 'Payment recorded successfully');
    } catch (error) {
      console.error('Error recording payment:', error);
      Alert.alert('Error', 'Failed to record payment');
    }
  };

  const handleShareInvoice = async () => {
    if (!invoice) return;

    try {
      const message = `Invoice ${invoice.invoice_number}\nAmount: ${invoiceService.formatCurrency(invoice.total_amount, invoice.currency)}\nDue: ${new Date(invoice.due_date).toLocaleDateString()}`;
      await Share.share({ message });
    } catch (error) {
      console.error('Error sharing invoice:', error);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading invoice...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!invoice) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Invoice not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const totalPaid = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const outstandingAmount = invoice.total_amount - totalPaid;
  const isOverdue = invoiceService.isOverdue(invoice.due_date);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.gray900} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{invoice.invoice_number}</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.shareButton} onPress={handleShareInvoice}>
            <Ionicons name="share-outline" size={20} color={COLORS.primary} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Status Card */}
        <View style={styles.statusCard}>
          <View style={styles.statusHeader}>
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
            {invoice.status === 'draft' && (
              <TouchableOpacity style={styles.sendButton} onPress={handleSendInvoice}>
                <Ionicons name="send" size={16} color={COLORS.primary} />
                <Text style={styles.sendButtonText}>Send Invoice</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.amountSection}>
            <Text style={styles.amountLabel}>Total Amount</Text>
            <Text style={styles.amountValue}>
              {invoiceService.formatCurrency(invoice.total_amount, invoice.currency)}
            </Text>
          </View>

          {outstandingAmount > 0 && (
            <View style={styles.amountSection}>
              <Text style={styles.outstandingLabel}>Outstanding</Text>
              <Text style={styles.outstandingValue}>
                {invoiceService.formatCurrency(outstandingAmount, invoice.currency)}
              </Text>
            </View>
          )}
        </View>

        {/* Customer Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Customer Information</Text>
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Name:</Text>
              <Text style={styles.infoValue}>{invoice.customer_name}</Text>
            </View>
            {invoice.customer_email && (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Email:</Text>
                <Text style={styles.infoValue}>{invoice.customer_email}</Text>
              </View>
            )}
            {invoice.customer_phone && (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Phone:</Text>
                <Text style={styles.infoValue}>{invoice.customer_phone}</Text>
              </View>
            )}
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Due Date:</Text>
              <Text style={[styles.infoValue, isOverdue && styles.overdueText]}>
                {new Date(invoice.due_date).toLocaleDateString()}
                {isOverdue && ' (Overdue)'}
              </Text>
            </View>
          </View>
        </View>

        {/* Invoice Items */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Items</Text>
          {invoice.items.map((item, index) => (
            <View key={index} style={styles.itemCard}>
              <View style={styles.itemHeader}>
                <Text style={styles.itemDescription} numberOfLines={2}>
                  {item.description}
                </Text>
                <Text style={styles.itemTotal}>
                  {invoiceService.formatCurrency(
                    item.quantity * item.unit_price * (1 + (item.tax_rate || 0) / 100),
                    invoice.currency
                  )}
                </Text>
              </View>
              <View style={styles.itemDetails}>
                <Text style={styles.itemDetail}>
                  Qty: {item.quantity} × {invoiceService.formatCurrency(item.unit_price, invoice.currency)}
                </Text>
                {item.tax_rate && item.tax_rate > 0 && (
                  <Text style={styles.itemDetail}>Tax: {item.tax_rate}%</Text>
                )}
              </View>
            </View>
          ))}

          <View style={styles.totalsCard}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Subtotal:</Text>
              <Text style={styles.totalValue}>
                {invoiceService.formatCurrency(invoice.subtotal, invoice.currency)}
              </Text>
            </View>
            {invoice.tax_total > 0 && (
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Tax:</Text>
                <Text style={styles.totalValue}>
                  {invoiceService.formatCurrency(invoice.tax_total, invoice.currency)}
                </Text>
              </View>
            )}
            <View style={[styles.totalRow, styles.grandTotal]}>
              <Text style={styles.grandTotalLabel}>Total:</Text>
              <Text style={styles.grandTotalValue}>
                {invoiceService.formatCurrency(invoice.total_amount, invoice.currency)}
              </Text>
            </View>
          </View>
        </View>

        {/* Payment History */}
        {payments.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Payment History</Text>
            {payments.map((payment) => (
              <View key={payment.id} style={styles.paymentCard}>
                <View style={styles.paymentHeader}>
                  <Text style={styles.paymentAmount}>
                    {invoiceService.formatCurrency(payment.amount, invoice.currency)}
                  </Text>
                  <Text style={styles.paymentDate}>
                    {new Date(payment.paid_at).toLocaleDateString()}
                  </Text>
                </View>
                <View style={styles.paymentDetails}>
                  <Text style={styles.paymentMethod}>
                    {payment.payment_method.replace('_', ' ').toUpperCase()}
                  </Text>
                  {payment.reference && (
                    <Text style={styles.paymentReference}>Ref: {payment.reference}</Text>
                  )}
                </View>
                {payment.notes && (
                  <Text style={styles.paymentNotes}>{payment.notes}</Text>
                )}
              </View>
            ))}
          </View>
        )}

        {/* Notes */}
        {invoice.notes && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Notes</Text>
            <View style={styles.notesCard}>
              <Text style={styles.notesText}>{invoice.notes}</Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Action Button */}
      {outstandingAmount > 0 && (
        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.recordPaymentButton}
            onPress={() => setShowPaymentModal(true)}
          >
            <Ionicons name="card" size={20} color={COLORS.white} />
            <Text style={styles.recordPaymentButtonText}>Record Payment</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Payment Modal */}
      <PaymentModal
        visible={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        onSubmit={handleRecordPayment}
        invoice={invoice}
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'},
  errorText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.error},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray200},
  backButton: {
    padding: SPACING.sm},
  headerTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.gray900},
  headerActions: {
    flexDirection: 'row'},
  shareButton: {
    padding: SPACING.sm},
  content: {
    flex: 1,
    padding: SPACING.lg},
  statusCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    ...SHADOWS.sm},
  statusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md},
  statusBadge: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg},
  statusText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600'},
  sendButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary + '20',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md},
  sendButtonText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    fontWeight: '600',
    marginLeft: SPACING.xs},
  amountSection: {
    marginBottom: SPACING.sm},
  amountLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600,
    marginBottom: SPACING.xs},
  amountValue: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.primary},
  outstandingLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.warning,
    marginBottom: SPACING.xs},
  outstandingValue: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.warning},
  section: {
    marginBottom: SPACING.xl},
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.gray900,
    marginBottom: SPACING.md},
  infoCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.sm},
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm},
  infoLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray600},
  infoValue: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray900,
    fontWeight: '500',
    flex: 1,
    textAlign: 'right'},
  overdueText: {
    color: COLORS.error},
  itemCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.sm,
    ...SHADOWS.sm},
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm},
  itemDescription: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray900,
    flex: 1,
    marginRight: SPACING.md},
  itemTotal: {
    fontSize: FONT_SIZES.md,
    fontWeight: 'bold',
    color: COLORS.primary},
  itemDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between'},
  itemDetail: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600},
  totalsCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.sm},
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm},
  totalLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray600},
  totalValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.gray900},
  grandTotal: {
    borderTopWidth: 1,
    borderTopColor: COLORS.gray200,
    paddingTop: SPACING.sm,
    marginTop: SPACING.sm},
  grandTotalLabel: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.gray900},
  grandTotalValue: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.primary},
  paymentCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.sm,
    ...SHADOWS.sm},
  paymentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm},
  paymentAmount: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.success},
  paymentDate: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600},
  paymentDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs},
  paymentMethod: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray700,
    fontWeight: '500'},
  paymentReference: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600},
  paymentNotes: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600,
    fontStyle: 'italic'},
  notesCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.sm},
  notesText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray700,
    lineHeight: 22},
  footer: {
    padding: SPACING.lg,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray200},
  recordPaymentButton: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg},
  recordPaymentButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.white,
    fontWeight: '600',
    marginLeft: SPACING.sm},
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000},
  modalContent: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    width: '90%',
    maxHeight: '80%',
    ...SHADOWS.lg},
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray200},
  modalTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.gray900},
  modalBody: {
    padding: SPACING.lg,
    maxHeight: 400},
  outstandingAmount: {
    backgroundColor: COLORS.primary + '10',
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.lg,
    alignItems: 'center'},
  outstandingLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600,
    marginBottom: SPACING.xs},
  outstandingValue: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.primary},
  inputGroup: {
    marginBottom: SPACING.lg},
  inputLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.gray900,
    marginBottom: SPACING.sm},
  amountInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.gray300,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.white},
  currencySymbol: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.gray900,
    paddingLeft: SPACING.md},
  amountInput: {
    flex: 1,
    padding: SPACING.md,
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.gray900},
  methodButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm},
  methodButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.gray100,
    borderWidth: 1,
    borderColor: COLORS.gray200},
  methodButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary},
  methodButtonText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray700,
    fontWeight: '500'},
  methodButtonTextActive: {
    color: COLORS.white},
  textInput: {
    borderWidth: 1,
    borderColor: COLORS.gray300,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: FONT_SIZES.md,
    backgroundColor: COLORS.white},
  modalFooter: {
    flexDirection: 'row',
    padding: SPACING.lg,
    gap: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray200},
  modalButton: {
    flex: 1,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center'},
  cancelButton: {
    backgroundColor: COLORS.gray100},
  cancelButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray700,
    fontWeight: '600'},
  submitButton: {
    backgroundColor: COLORS.primary},
  submitButtonDisabled: {
    backgroundColor: COLORS.gray300,
    opacity: 0.6},
  submitButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.white,
    fontWeight: '600'}});


