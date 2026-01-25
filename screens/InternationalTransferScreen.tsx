import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  TextInput,
  Picker} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { COLORS, TEXT_STYLES, SPACING, LAYOUT } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';
import { formatCurrency } from '../utils';

interface Currency {
  id: string;
  code: string;
  name: string;
  symbol: string;
  country: string;
  usd_rate: number;
  is_active: boolean;
  transfers_enabled: boolean;
  min_transfer: number;
  max_transfer: number;
}

interface FXQuote {
  quote_id: string;
  from_amount: number;
  to_amount: number;
  exchange_rate: number;
  fee: number;
  net_amount: number;
  expires_at: string;
}

interface CorrespondentBank {
  id: string;
  bank_name: string;
  country: string;
  processing_days: number;
}

export default function InternationalTransferScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();

  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [fromCurrency, setFromCurrency] = useState<string>('');
  const [toCurrency, setToCurrency] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [beneficiaryDetails, setBeneficiaryDetails] = useState({
    name: '',
    account: '',
    bank: '',
    country: ''});
  const [loading, setLoading] = useState(false);
  const [quote, setQuote] = useState<FXQuote | null>(null);
  const [correspondentBanks, setCorrespondentBanks] = useState<CorrespondentBank[]>([]);
  const [selectedBank, setSelectedBank] = useState<string>('');

  useEffect(() => {
    loadCurrencies();
  }, []);

  useEffect(() => {
    if (toCurrency) {
      loadCorrespondentBanks();
    }
  }, [toCurrency]);

  const loadCurrencies = async () => {
    try {
      setLoading(true);
      // In real implementation, this would call the API
      // const response = await api.get('/transfers/currencies');
      // setCurrencies(response.data.data);

      // Mock data for demo
      setCurrencies([
        {
          id: '1',
          code: 'USD',
          name: 'US Dollar',
          symbol: '$',
          country: 'United States',
          usd_rate: 1,
          is_active: true,
          transfers_enabled: true,
          min_transfer: 10,
          max_transfer: 1000000},
        {
          id: '2',
          code: 'EUR',
          name: 'Euro',
          symbol: '€',
          country: 'European Union',
          usd_rate: 1.08,
          is_active: true,
          transfers_enabled: true,
          min_transfer: 10,
          max_transfer: 500000},
        {
          id: '3',
          code: 'ZWD',
          name: 'Zimbabwe Dollar',
          symbol: 'Z$',
          country: 'Zimbabwe',
          usd_rate: 0.001,
          is_active: true,
          transfers_enabled: true,
          min_transfer: 1000,
          max_transfer: 10000000},
      ]);
    } catch (error) {
      Alert.alert('Error', 'Failed to load currencies');
    } finally {
      setLoading(false);
    }
  };

  const loadCorrespondentBanks = async () => {
    try {
      // Mock data for demo
      setCorrespondentBanks([
        {
          id: '1',
          bank_name: 'JPMorgan Chase',
          country: 'United States',
          processing_days: 2},
        {
          id: '2',
          bank_name: 'Deutsche Bank',
          country: 'Germany',
          processing_days: 1},
        {
          id: '3',
          bank_name: 'Reserve Bank of Zimbabwe',
          country: 'Zimbabwe',
          processing_days: 3},
      ]);
    } catch (error) {
      console.error('Failed to load banks:', error);
    }
  };

  const getFXQuote = async () => {
    if (!fromCurrency || !toCurrency || !amount || parseFloat(amount) <= 0) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    try {
      setLoading(true);
      // In real implementation, this would call the API
      // const response = await api.post('/transfers/fx-quote/create', {
      //   from_currency_id: fromCurrency,
      //   to_currency_id: toCurrency,
      //   amount_from: parseFloat(amount),
      // });

      // Mock quote for demo
      const mockQuote: FXQuote = {
        quote_id: 'mock-quote-id',
        from_amount: parseFloat(amount),
        to_amount: parseFloat(amount) * 0.92, // Mock exchange rate
        exchange_rate: 0.92,
        fee: 25 + (parseFloat(amount) * 0.005), // Fixed + percentage fee
        net_amount: parseFloat(amount) * 0.92 - (25 + parseFloat(amount) * 0.005),
        expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString(), // 30 minutes
      };

      setQuote(mockQuote);
    } catch (error) {
      Alert.alert('Error', 'Failed to get exchange rate quote');
    } finally {
      setLoading(false);
    }
  };

  const initiateTransfer = async () => {
    if (!quote || !selectedBank) {
      Alert.alert('Error', 'Please get a quote and select a bank first');
      return;
    }

    if (!beneficiaryDetails.name || !beneficiaryDetails.account ||
        !beneficiaryDetails.bank || !beneficiaryDetails.country) {
      Alert.alert('Error', 'Please fill in all beneficiary details');
      return;
    }

    try {
      setLoading(true);
      // In real implementation, this would call the API
      // const response = await api.post('/transfers/transfers/initiate', {
      //   quote_id: quote.quote_id,
      //   bank_account_id: 1, // Would come from user's bank accounts
      //   correspondent_bank_id: selectedBank,
      //   beneficiary_details: beneficiaryDetails,
      // });

      Alert.alert(
        'Success',
        'International transfer initiated successfully! You will receive a confirmation once approved.',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack()},
        ]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to initiate transfer');
    } finally {
      setLoading(false);
    }
  };

  const fromCurrencyObj = currencies.find(c => c.id === fromCurrency);
  const toCurrencyObj = currencies.find(c => c.id === toCurrency);

  return (
    <ScrollView style={[LAYOUT.container, { backgroundColor: COLORS.background }]}>
      <View style={LAYOUT.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={LAYOUT.backButton}
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={[TEXT_STYLES.h2, { color: COLORS.text }]}>International Transfer</Text>
      </View>

      {/* Currency Selection */}
      <View style={LAYOUT.section}>
        <Text style={[TEXT_STYLES.h3, { color: COLORS.text, marginBottom: SPACING.md }]}>
          Select Currencies
        </Text>

        <View style={LAYOUT.row}>
          <View style={LAYOUT.flex1}>
            <Text style={[TEXT_STYLES.body2, { color: COLORS.textSecondary, marginBottom: SPACING.xs }]}>
              From Currency
            </Text>
            <View style={LAYOUT.input}>
              <Picker
                selectedValue={fromCurrency}
                onValueChange={(value) => setFromCurrency(value)}
                style={{ color: COLORS.text }}
              >
                <Picker.Item label="Select currency" value="" />
                {currencies.map((currency) => (
                  <Picker.Item
                    key={currency.id}
                    label={`${currency.code} - ${currency.name}`}
                    value={currency.id}
                  />
                ))}
              </Picker>
            </View>
          </View>

          <View style={[LAYOUT.flex1, { marginLeft: SPACING.md }]}>
            <Text style={[TEXT_STYLES.body2, { color: COLORS.textSecondary, marginBottom: SPACING.xs }]}>
              To Currency
            </Text>
            <View style={LAYOUT.input}>
              <Picker
                selectedValue={toCurrency}
                onValueChange={(value) => setToCurrency(value)}
                style={{ color: COLORS.text }}
              >
                <Picker.Item label="Select currency" value="" />
                {currencies.map((currency) => (
                  <Picker.Item
                    key={currency.id}
                    label={`${currency.code} - ${currency.name}`}
                    value={currency.id}
                  />
                ))}
              </Picker>
            </View>
          </View>
        </View>
      </View>

      {/* Amount Input */}
      <View style={LAYOUT.section}>
        <Text style={[TEXT_STYLES.h3, { color: COLORS.text, marginBottom: SPACING.md }]}>
          Transfer Amount
        </Text>

        <TextInput
          style={LAYOUT.input}
          placeholder="Enter amount"
          keyboardType="numeric"
          value={amount}
          onChangeText={setAmount}
          placeholderTextColor={COLORS.textSecondary}
        />

        {fromCurrencyObj && amount && (
          <Text style={[TEXT_STYLES.body2, { color: COLORS.textSecondary, marginTop: SPACING.xs }]}>
            ≈ {formatCurrency(parseFloat(amount), fromCurrencyObj.code)}
          </Text>
        )}
      </View>

      {/* Get Quote Button */}
      <View style={LAYOUT.section}>
        <TouchableOpacity
          style={[
            LAYOUT.primaryButton,
            (!fromCurrency || !toCurrency || !amount) && LAYOUT.disabledButton
          ]}
          onPress={getFXQuote}
          disabled={!fromCurrency || !toCurrency || !amount || loading}
        >
          {loading ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Text style={[TEXT_STYLES.button, { color: COLORS.white }]}>
              Get Exchange Rate Quote
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Quote Display */}
      {quote && (
        <View style={LAYOUT.section}>
          <Text style={[TEXT_STYLES.h3, { color: COLORS.text, marginBottom: SPACING.md }]}>
            Exchange Rate Quote
          </Text>

          <View style={LAYOUT.card}>
            <View style={[LAYOUT.row, { justifyContent: 'space-between', marginBottom: SPACING.sm }]}>
              <Text style={[TEXT_STYLES.body2, { color: COLORS.textSecondary }]}>From Amount:</Text>
              <Text style={[TEXT_STYLES.body1, { color: COLORS.text }]}>
                {formatCurrency(quote.from_amount, fromCurrencyObj?.code || 'USD')}
              </Text>
            </View>

            <View style={[LAYOUT.row, { justifyContent: 'space-between', marginBottom: SPACING.sm }]}>
              <Text style={[TEXT_STYLES.body2, { color: COLORS.textSecondary }]}>To Amount:</Text>
              <Text style={[TEXT_STYLES.body1, { color: COLORS.text }]}>
                {formatCurrency(quote.to_amount, toCurrencyObj?.code || 'USD')}
              </Text>
            </View>

            <View style={[LAYOUT.row, { justifyContent: 'space-between', marginBottom: SPACING.sm }]}>
              <Text style={[TEXT_STYLES.body2, { color: COLORS.textSecondary }]}>Exchange Rate:</Text>
              <Text style={[TEXT_STYLES.body1, { color: COLORS.text }]}>
                1 {fromCurrencyObj?.code} = {quote.exchange_rate.toFixed(4)} {toCurrencyObj?.code}
              </Text>
            </View>

            <View style={[LAYOUT.row, { justifyContent: 'space-between', marginBottom: SPACING.sm }]}>
              <Text style={[TEXT_STYLES.body2, { color: COLORS.textSecondary }]}>Fee:</Text>
              <Text style={[TEXT_STYLES.body1, { color: COLORS.error }]}>
                {formatCurrency(quote.fee, fromCurrencyObj?.code || 'USD')}
              </Text>
            </View>

            <View style={[LAYOUT.row, { justifyContent: 'space-between', marginBottom: SPACING.sm }]}>
              <Text style={[TEXT_STYLES.body1, { color: COLORS.primary, fontWeight: 'bold' }]}>
                You Receive:
              </Text>
              <Text style={[TEXT_STYLES.h3, { color: COLORS.success }]}>
                {formatCurrency(quote.net_amount, toCurrencyObj?.code || 'USD')}
              </Text>
            </View>

            <Text style={[TEXT_STYLES.caption, { color: COLORS.textSecondary, marginTop: SPACING.sm }]}>
              Quote expires: {new Date(quote.expires_at).toLocaleTimeString()}
            </Text>
          </View>
        </View>
      )}

      {/* Bank Selection */}
      {quote && correspondentBanks.length > 0 && (
        <View style={LAYOUT.section}>
          <Text style={[TEXT_STYLES.h3, { color: COLORS.text, marginBottom: SPACING.md }]}>
            Select Correspondent Bank
          </Text>

          <View style={LAYOUT.input}>
            <Picker
              selectedValue={selectedBank}
              onValueChange={(value) => setSelectedBank(value)}
              style={{ color: COLORS.text }}
            >
              <Picker.Item label="Select bank" value="" />
              {correspondentBanks.map((bank) => (
                <Picker.Item
                  key={bank.id}
                  label={`${bank.bank_name} (${bank.processing_days} days)`}
                  value={bank.id}
                />
              ))}
            </Picker>
          </View>
        </View>
      )}

      {/* Beneficiary Details */}
      {quote && selectedBank && (
        <View style={LAYOUT.section}>
          <Text style={[TEXT_STYLES.h3, { color: COLORS.text, marginBottom: SPACING.md }]}>
            Beneficiary Details
          </Text>

          <TextInput
            style={LAYOUT.input}
            placeholder="Beneficiary name"
            value={beneficiaryDetails.name}
            onChangeText={(text) => setBeneficiaryDetails({ ...beneficiaryDetails, name: text })}
            placeholderTextColor={COLORS.textSecondary}
          />

          <TextInput
            style={LAYOUT.input}
            placeholder="Account number"
            value={beneficiaryDetails.account}
            onChangeText={(text) => setBeneficiaryDetails({ ...beneficiaryDetails, account: text })}
            placeholderTextColor={COLORS.textSecondary}
          />

          <TextInput
            style={LAYOUT.input}
            placeholder="Bank name"
            value={beneficiaryDetails.bank}
            onChangeText={(text) => setBeneficiaryDetails({ ...beneficiaryDetails, bank: text })}
            placeholderTextColor={COLORS.textSecondary}
          />

          <TextInput
            style={LAYOUT.input}
            placeholder="Country"
            value={beneficiaryDetails.country}
            onChangeText={(text) => setBeneficiaryDetails({ ...beneficiaryDetails, country: text })}
            placeholderTextColor={COLORS.textSecondary}
          />
        </View>
      )}

      {/* Initiate Transfer Button */}
      {quote && selectedBank && beneficiaryDetails.name && (
        <View style={LAYOUT.section}>
          <TouchableOpacity
            style={LAYOUT.primaryButton}
            onPress={initiateTransfer}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <Text style={[TEXT_STYLES.button, { color: COLORS.white }]}>
                Initiate International Transfer
              </Text>
            )}
          </TouchableOpacity>
        </View>
      )}

      <View style={{ height: SPACING.xl }} />
    </ScrollView>
  );
}


