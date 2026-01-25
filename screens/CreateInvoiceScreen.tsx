import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  SafeAreaView} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';
import { Invoice, InvoiceItem, InvoiceTemplate } from '../types';
import { invoiceService } from '../services/invoiceService';
import { useAuth } from '../contexts/AuthContext';
import { useMerchant } from '../contexts/MerchantContext';

interface InvoiceItemForm {
  id?: string;
  description: string;
  quantity: number;
  unit_price: number;
  tax_rate?: number;
}

export default function CreateInvoiceScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const { config } = useMerchant();

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [dueDays, setDueDays] = useState(30);
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<InvoiceItemForm[]>([
    { description: '', quantity: 1, unit_price: 0, tax_rate: 0 }
  ]);
  const [templates, setTemplates] = useState<InvoiceTemplate[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    if (!user?.id) return;

    try {
      const fetchedTemplates = await invoiceService.getTemplates(user.id);
      setTemplates(fetchedTemplates);
    } catch (error) {
      console.error('Error loading templates:', error);
    }
  };

  const addItem = () => {
    setItems([...items, { description: '', quantity: 1, unit_price: 0, tax_rate: 0 }]);
  };

  const removeItem = (index: number) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index));
    }
  };

  const updateItem = (index: number, field: keyof InvoiceItemForm, value: any) => {
    const updatedItems = [...items];
    updatedItems[index] = { ...updatedItems[index], [field]: value };
    setItems(updatedItems);
  };

  const loadTemplate = (template: InvoiceTemplate) => {
    setCurrency(template.template_data.currency);
    setNotes(template.template_data.notes || '');
    setDueDays(template.template_data.due_days);
    setItems(template.template_data.items.map(item => ({
      description: item.description,
      quantity: item.quantity,
      unit_price: item.unit_price,
      tax_rate: item.tax_rate || 0})));
  };

  const calculateTotals = () => {
    return invoiceService.calculateInvoiceTotals(items as InvoiceItem[]);
  };

  const validateForm = () => {
    if (!customerName.trim()) {
      Alert.alert('Validation Error', 'Customer name is required');
      return false;
    }

    if (!items.some(item => item.description.trim() && item.unit_price > 0)) {
      Alert.alert('Validation Error', 'At least one valid item is required');
      return false;
    }

    return true;
  };

  const handleCreateInvoice = async () => {
    if (!user?.id || !validateForm()) return;

    setLoading(true);
    try {
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + dueDays);

      const invoiceData: Omit<Invoice, 'id' | 'created_at' | 'updated_at'> = {
        merchant_id: user.id,
        customer_name: customerName.trim(),
        customer_email: customerEmail.trim() || undefined,
        customer_phone: customerPhone.trim() || undefined,
        invoice_number: `INV-${Date.now()}`,
        reference: `REF-${Date.now()}`,
        currency,
        ...calculateTotals(),
        status: 'draft',
        due_date: dueDate.toISOString().split('T')[0],
        notes: notes.trim() || undefined,
        items: items.filter(item => item.description.trim() && item.unit_price > 0) as InvoiceItem[]};

      const createdInvoice = await invoiceService.createInvoice(invoiceData);

      Alert.alert(
        'Success',
        'Invoice created successfully!',
        [
          { text: 'View Invoice', onPress: () => navigation.replace('InvoiceDetail', { invoiceId: createdInvoice.id }) },
          { text: 'Create Another', style: 'cancel' }
        ]
      );
    } catch (error) {
      console.error('Error creating invoice:', error);
      Alert.alert('Error', 'Failed to create invoice. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const totals = calculateTotals();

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
        <Text style={styles.headerTitle}>Create Invoice</Text>
        <TouchableOpacity
          style={[styles.createButton, loading && styles.createButtonDisabled]}
          onPress={handleCreateInvoice}
          disabled={loading}
        >
          <Text style={styles.createButtonText}>
            {loading ? 'Creating...' : 'Create'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Templates Section */}
        {templates.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Use Template</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.templatesScroll}>
              {templates.map((template) => (
                <TouchableOpacity
                  key={template.id}
                  style={styles.templateCard}
                  onPress={() => loadTemplate(template)}
                >
                  <Text style={styles.templateName}>{template.name}</Text>
                  <Text style={styles.templateItems}>
                    {template.template_data.items.length} items
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Customer Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Customer Information</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Customer Name *</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Enter customer name"
              value={customerName}
              onChangeText={setCustomerName}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Email</Text>
            <TextInput
              style={styles.textInput}
              placeholder="customer@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              value={customerEmail}
              onChangeText={setCustomerEmail}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Phone</Text>
            <TextInput
              style={styles.textInput}
              placeholder="+1234567890"
              keyboardType="phone-pad"
              value={customerPhone}
              onChangeText={setCustomerPhone}
            />
          </View>
        </View>

        {/* Invoice Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Invoice Settings</Text>

          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1, marginRight: SPACING.sm }]}>
              <Text style={styles.inputLabel}>Currency</Text>
              <TextInput
                style={styles.textInput}
                placeholder="USD"
                value={currency}
                onChangeText={setCurrency}
                autoCapitalize="characters"
                maxLength={3}
              />
            </View>

            <View style={[styles.inputGroup, { flex: 1, marginLeft: SPACING.sm }]}>
              <Text style={styles.inputLabel}>Due Days</Text>
              <TextInput
                style={styles.textInput}
                placeholder="30"
                keyboardType="number-pad"
                value={dueDays.toString()}
                onChangeText={(text) => setDueDays(parseInt(text) || 30)}
              />
            </View>
          </View>
        </View>

        {/* Invoice Items */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Items</Text>
            <TouchableOpacity style={styles.addButton} onPress={addItem}>
              <Ionicons name="add" size={20} color={COLORS.primary} />
              <Text style={styles.addButtonText}>Add Item</Text>
            </TouchableOpacity>
          </View>

          {items.map((item, index) => (
            <View key={index} style={styles.itemCard}>
              <View style={styles.itemHeader}>
                <Text style={styles.itemNumber}>Item {index + 1}</Text>
                {items.length > 1 && (
                  <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() => removeItem(index)}
                  >
                    <Ionicons name="trash" size={20} color={COLORS.error} />
                  </TouchableOpacity>
                )}
              </View>

              <TextInput
                style={styles.itemDescription}
                placeholder="Item description"
                value={item.description}
                onChangeText={(text) => updateItem(index, 'description', text)}
                multiline
              />

              <View style={styles.itemRow}>
                <View style={[styles.itemInput, { marginRight: SPACING.sm }]}>
                  <Text style={styles.itemInputLabel}>Qty</Text>
                  <TextInput
                    style={styles.itemTextInput}
                    keyboardType="decimal-pad"
                    value={item.quantity.toString()}
                    onChangeText={(text) => updateItem(index, 'quantity', parseFloat(text) || 1)}
                  />
                </View>

                <View style={[styles.itemInput, { marginRight: SPACING.sm }]}>
                  <Text style={styles.itemInputLabel}>Price</Text>
                  <TextInput
                    style={styles.itemTextInput}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                    value={item.unit_price.toString()}
                    onChangeText={(text) => updateItem(index, 'unit_price', parseFloat(text) || 0)}
                  />
                </View>

                <View style={styles.itemInput}>
                  <Text style={styles.itemInputLabel}>Tax %</Text>
                  <TextInput
                    style={styles.itemTextInput}
                    keyboardType="decimal-pad"
                    placeholder="0"
                    value={item.tax_rate?.toString() || '0'}
                    onChangeText={(text) => updateItem(index, 'tax_rate', parseFloat(text) || 0)}
                  />
                </View>
              </View>

              <View style={styles.itemTotal}>
                <Text style={styles.itemTotalText}>
                  Total: {invoiceService.formatCurrency(
                    item.quantity * item.unit_price * (1 + (item.tax_rate || 0) / 100),
                    currency
                  )}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* Totals */}
        <View style={styles.totalsSection}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Subtotal:</Text>
            <Text style={styles.totalValue}>
              {invoiceService.formatCurrency(totals.subtotal, currency)}
            </Text>
          </View>

          {totals.taxTotal > 0 && (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Tax:</Text>
              <Text style={styles.totalValue}>
                {invoiceService.formatCurrency(totals.taxTotal, currency)}
              </Text>
            </View>
          )}

          <View style={[styles.totalRow, styles.grandTotal]}>
            <Text style={styles.grandTotalLabel}>Total:</Text>
            <Text style={styles.grandTotalValue}>
              {invoiceService.formatCurrency(totals.total, currency)}
            </Text>
          </View>
        </View>

        {/* Notes */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notes</Text>
          <TextInput
            style={styles.notesInput}
            placeholder="Add any additional notes..."
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background},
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
  createButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg},
  createButtonDisabled: {
    opacity: 0.6},
  createButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.white,
    fontWeight: '600'},
  content: {
    flex: 1,
    padding: SPACING.lg},
  section: {
    marginBottom: SPACING.xl},
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md},
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.gray900},
  templatesScroll: {
    marginTop: SPACING.sm},
  templateCard: {
    backgroundColor: COLORS.primary + '10',
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginRight: SPACING.md,
    minWidth: 120,
    alignItems: 'center'},
  templateName: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.primary,
    marginBottom: SPACING.xs},
  templateItems: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.gray600},
  inputGroup: {
    marginBottom: SPACING.md},
  inputLabel: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.gray700,
    marginBottom: SPACING.xs},
  textInput: {
    borderWidth: 1,
    borderColor: COLORS.gray300,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: FONT_SIZES.md,
    backgroundColor: COLORS.white},
  row: {
    flexDirection: 'row'},
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.sm},
  addButtonText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    fontWeight: '600',
    marginLeft: SPACING.xs},
  itemCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.gray200},
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm},
  itemNumber: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.gray900},
  removeButton: {
    padding: SPACING.xs},
  itemDescription: {
    borderWidth: 1,
    borderColor: COLORS.gray300,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: FONT_SIZES.md,
    backgroundColor: COLORS.white,
    marginBottom: SPACING.md,
    minHeight: 60,
    textAlignVertical: 'top'},
  itemRow: {
    flexDirection: 'row',
    marginBottom: SPACING.sm},
  itemInput: {
    flex: 1},
  itemInputLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.gray600,
    marginBottom: SPACING.xs},
  itemTextInput: {
    borderWidth: 1,
    borderColor: COLORS.gray300,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.sm,
    fontSize: FONT_SIZES.md,
    backgroundColor: COLORS.white,
    textAlign: 'center'},
  itemTotal: {
    alignItems: 'flex-end'},
  itemTotalText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.primary},
  totalsSection: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.xl},
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm},
  totalLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray700},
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
  notesInput: {
    borderWidth: 1,
    borderColor: COLORS.gray300,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: FONT_SIZES.md,
    backgroundColor: COLORS.white,
    minHeight: 80,
    textAlignVertical: 'top'}});


