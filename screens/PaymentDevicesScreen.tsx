import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
  RefreshControl} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { Linking } from 'react-native';

import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';
import { PaymentDevice } from '../types';
import apiService from '../services/api';

const DeviceCard = ({
  device,
  onToggle,
  onPress,
  onDelete}: {
  device: PaymentDevice;
  onToggle: () => void;
  onPress: () => void;
  onDelete: () => void;
}) => {
  const getDeviceIcon = (type: string) => {
    switch (type) {
      case 'nfc':
      case 'phone':
        return 'phone-portrait';
      case 'tag':
        return 'hardware-chip';
      case 'wristband':
        return 'watch';
      case 'card':
        return 'card';
      default:
        return 'hardware-chip';
    }
  };

  const getDeviceColor = (type: string) => {
    switch (type) {
      case 'nfc':
      case 'phone':
        return COLORS.primary;
      case 'tag':
        return COLORS.secondary;
      case 'wristband':
        return COLORS.success;
      case 'card':
        return COLORS.warning;
      default:
        return COLORS.gray500;
    }
  };

  return (
    <TouchableOpacity style={styles.deviceCard} onPress={onPress}>
      <View style={styles.deviceHeader}>
        <View style={[styles.deviceIcon, { backgroundColor: getDeviceColor(device.type) + '20' }]}>
          <Ionicons
            name={getDeviceIcon(device.type) as any}
            size={24}
            color={getDeviceColor(device.type)}
          />
        </View>
        <View style={styles.deviceInfo}>
          <Text style={styles.deviceName}>{device.name}</Text>
          <Text style={styles.deviceType}>
            {device.type.charAt(0).toUpperCase() + device.type.slice(1)} Device
          </Text>
        </View>
        <Switch
          value={device.isActive}
          onValueChange={onToggle}
          trackColor={{ false: COLORS.gray300, true: COLORS.primary + '50' }}
          thumbColor={device.isActive ? COLORS.primary : COLORS.gray400}
        />

        <TouchableOpacity style={styles.deleteIconButton} onPress={onDelete}>
          <Ionicons name="trash-outline" size={20} color={COLORS.gray500} />
        </TouchableOpacity>
      </View>

      <View style={styles.deviceDetails}>
        {device.lastUsed && (
          <Text style={styles.lastUsed}>
            Last used: {device.lastUsed.toLocaleDateString()}
          </Text>
        )}
        {device.balance !== undefined && (
          <Text style={styles.balance}>Balance: ${device.balance.toFixed(2)}</Text>
        )}
      </View>
    </TouchableOpacity>
  );
};

export default function PaymentDevicesScreen() {
  const [devices, setDevices] = useState<PaymentDevice[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const [selectedDevice, setSelectedDevice] = useState<PaymentDevice | null>(null);
  const [showActionsModal, setShowActionsModal] = useState(false);

  const [showLoadBudgetModal, setShowLoadBudgetModal] = useState(false);
  const [showUnloadBudgetModal, setShowUnloadBudgetModal] = useState(false);
  const [budgetAmount, setBudgetAmount] = useState('');
  const [budgetCurrency, setBudgetCurrency] = useState('USD');
  const [pin, setPin] = useState('');
  const [budgetLoading, setBudgetLoading] = useState(false);

  const isOfflineBudgetDevice = (device: PaymentDevice) => {
    const t = (device?.type || '').toLowerCase();
    return t === 'wristband' || t === 'tag';
  };

  const mapDevice = (d: any): PaymentDevice => {
    const rawType = (d.device_type || d.deviceType || 'nfc').toString().toLowerCase();
    const type = (['nfc', 'tag', 'wristband', 'card', 'phone'].includes(rawType) ? rawType : 'nfc') as PaymentDevice['type'];
    const status = (d.status || '').toString().toLowerCase();
    const updatedAt = d.updated_at || d.updatedAt || d.created_at || d.createdAt;
    const lastUsed = updatedAt ? new Date(updatedAt) : undefined;

    return {
      id: String(d.id),
      type,
      name: d.device_name || d.deviceName || 'Payment Device',
      isActive: status === 'active',
      lastUsed};
  };

  const loadDevices = useCallback(async () => {
    try {
      setRefreshing(true);
      const response = await apiService.getPaymentDevices();
      const list = response?.data?.devices || response?.devices || [];
      setDevices((list || []).map(mapDevice));
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to load payment devices');
    } finally {
      setRefreshing(false);
    }
  }, []);

  const closeAllModals = () => {
    if (budgetLoading) return;
    setShowActionsModal(false);
    setShowLoadBudgetModal(false);
    setShowUnloadBudgetModal(false);
    setSelectedDevice(null);
    setBudgetAmount('');
    setPin('');
  };

  const openLoadBudget = () => {
    setShowActionsModal(false);
    setBudgetAmount('');
    setBudgetCurrency('USD');
    setPin('');
    setShowLoadBudgetModal(true);
  };

  const openUnloadBudget = () => {
    setShowActionsModal(false);
    setPin('');
    setShowUnloadBudgetModal(true);
  };

  const submitLoadBudget = async () => {
    if (!selectedDevice) return;

    const amount = Number(budgetAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount');
      return;
    }

    if (!pin || pin.trim().length < 4) {
      Alert.alert('PIN required', 'Enter your transaction PIN');
      return;
    }

    try {
      setBudgetLoading(true);
      await apiService.loadOfflineBudget({
        deviceId: selectedDevice.id,
        amount,
        currency: budgetCurrency,
        pin: pin.trim(),
      });
      Alert.alert('Success', 'Offline budget loaded');
      setShowLoadBudgetModal(false);
      await loadDevices();
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to load offline budget');
    } finally {
      setBudgetLoading(false);
    }
  };

  const submitUnloadBudget = async () => {
    if (!selectedDevice) return;

    if (!pin || pin.trim().length < 4) {
      Alert.alert('PIN required', 'Enter your transaction PIN');
      return;
    }

    try {
      setBudgetLoading(true);
      await apiService.unloadOfflineBudget({
        deviceId: selectedDevice.id,
        pin: pin.trim(),
      });
      Alert.alert('Success', 'Offline budget unloaded');
      setShowUnloadBudgetModal(false);
      await loadDevices();
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to unload offline budget');
    } finally {
      setBudgetLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadDevices();
    }, [loadDevices])
  );

  const handleToggleDevice = async (deviceId: string) => {
    const current = devices.find(d => d.id === deviceId);
    if (!current) return;

    const nextIsActive = !current.isActive;
    setDevices(prev => prev.map(d => (d.id === deviceId ? { ...d, isActive: nextIsActive } : d)));

    try {
      await apiService.updatePaymentDevice(deviceId, {
        status: nextIsActive ? 'active' : 'inactive'});
    } catch (e: any) {
      setDevices(prev => prev.map(d => (d.id === deviceId ? { ...d, isActive: current.isActive } : d)));
      Alert.alert('Error', e?.message || 'Failed to update device');
    }
  };

  const handleDeleteDevice = (device: PaymentDevice) => {
    Alert.alert('Remove Device', `Remove "${device.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiService.deletePaymentDevice(device.id);
            setDevices(prev => prev.filter(d => d.id !== device.id));
          } catch (e: any) {
            Alert.alert('Error', e?.message || 'Failed to delete device');
          }
        }},
    ]);
  };

  const handleDevicePress = async (device: PaymentDevice) => {
    if (isOfflineBudgetDevice(device)) {
      setSelectedDevice(device);
      setShowActionsModal(true);
      return;
    }

    const verificationPending = await AsyncStorage.getItem('verificationPending');
    const verificationNote =
      verificationPending === 'true'
        ? '\n\nNote: Your KYC verification is pending. You may register/manage devices, but you may not be able to use them for payments yet.'
        : '';

    Alert.alert(
      device.name,
      `Type: ${device.type}\nActive: ${device.isActive ? 'Yes' : 'No'}\n${device.balance !== undefined ? `Balance: $${device.balance.toFixed(2)}` : ''}${verificationNote}`,
      [
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => handleDeleteDevice(device)},
        { text: 'OK' },
      ]
    );
  };

  const handleAddDevice = () => {
    const register = async (deviceType: string, label: string) => {
      try {
        const payload = {
          deviceType,
          deviceName: `${label} ${new Date().toLocaleTimeString()}`};
        const response = await apiService.registerPaymentDevice(payload);
        const created = response?.data?.device || response?.device;
        if (created?.id) {
          setDevices(prev => [mapDevice(created), ...prev]);
        } else {
          await loadDevices();
        }
      } catch (e: any) {
        Alert.alert('Error', e?.message || 'Failed to register device');
      }
    };

    Alert.alert('Add New Device', 'Choose device type to register:', [
      { text: 'Phone NFC', onPress: () => register('nfc', 'Phone NFC') },
      { text: 'NFC Tag', onPress: () => register('tag', 'NFC Tag') },
      { text: 'Wristband', onPress: () => register('wristband', 'Wristband') },
      { text: 'Contactless Card', onPress: () => register('card', 'Contactless Card') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleNFCSettings = () => {
    Alert.alert('NFC Settings', 'Open your device settings to enable and configure NFC.', [
      {
        text: 'Open Settings',
        onPress: async () => {
          try {
            await Linking.openSettings();
          } catch {
            // ignore
          }
        }},
      { text: 'OK' },
    ]);
  };

  return (
    <>
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadDevices} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Payment Devices</Text>
        <Text style={styles.subtitle}>
          Manage your NFC-enabled devices and contactless payment methods
        </Text>
      </View>

      {/* Device List */}
      <View style={styles.devicesSection}>
        {devices.map((device) => (
          <DeviceCard
            key={device.id}
            device={device}
            onToggle={() => handleToggleDevice(device.id)}
            onPress={() => handleDevicePress(device)}
            onDelete={() => handleDeleteDevice(device)}
          />
        ))}
      </View>

      {/* Add Device */}
      <TouchableOpacity style={styles.addDeviceButton} onPress={handleAddDevice}>
        <Ionicons name="add-circle-outline" size={32} color={COLORS.primary} />
        <Text style={styles.addDeviceText}>Add New Device</Text>
      </TouchableOpacity>

      {/* NFC Settings */}
      <View style={styles.settingsSection}>
        <TouchableOpacity style={styles.settingButton} onPress={handleNFCSettings}>
          <Ionicons name="settings-outline" size={24} color={COLORS.primary} />
          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>NFC Settings</Text>
            <Text style={styles.settingSubtitle}>Configure NFC preferences and security</Text>
          </View>
          <Ionicons name="chevron-forward" size={24} color={COLORS.gray400} />
        </TouchableOpacity>
      </View>

      {/* Info Section */}
      <View style={styles.infoSection}>
        <Ionicons name="information-circle" size={20} color={COLORS.primary} />
        <Text style={styles.infoText}>
          Only active devices can be used for payments. Make sure NFC is enabled on your phone.
        </Text>
      </View>
    </ScrollView>

    <Modal
      visible={showActionsModal}
      transparent
      animationType="fade"
      onRequestClose={closeAllModals}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{selectedDevice?.name || 'Device'}</Text>
            <TouchableOpacity onPress={closeAllModals} disabled={budgetLoading}>
              <Ionicons name="close" size={24} color={COLORS.gray600} />
            </TouchableOpacity>
          </View>

          <View style={styles.modalBody}>
            <Text style={styles.modalSubtitle}>Offline budget controls</Text>

            <TouchableOpacity style={styles.actionRow} onPress={openLoadBudget} disabled={budgetLoading}>
              <Ionicons name="download-outline" size={22} color={COLORS.primary} />
              <Text style={styles.actionText}>Load offline budget</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionRow} onPress={openUnloadBudget} disabled={budgetLoading}>
              <Ionicons name="arrow-up-outline" size={22} color={COLORS.primary} />
              <Text style={styles.actionText}>Unload offline budget</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionRow, styles.actionRowSecondary]}
              onPress={() => {
                setShowActionsModal(false);
                setSelectedDevice(null);
              }}
              disabled={budgetLoading}
            >
              <Ionicons name="information-circle-outline" size={22} color={COLORS.gray600} />
              <Text style={[styles.actionText, { color: COLORS.gray700 }]}>View details</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>

    <Modal
      visible={showLoadBudgetModal}
      transparent
      animationType="fade"
      onRequestClose={closeAllModals}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Load Offline Budget</Text>
            <TouchableOpacity onPress={closeAllModals} disabled={budgetLoading}>
              <Ionicons name="close" size={24} color={COLORS.gray600} />
            </TouchableOpacity>
          </View>

          <View style={styles.modalBody}>
            <Text style={styles.inputLabel}>Amount</Text>
            <TextInput
              style={styles.input}
              value={budgetAmount}
              onChangeText={setBudgetAmount}
              placeholder="0.00"
              keyboardType="decimal-pad"
            />

            <Text style={styles.inputLabel}>Currency</Text>
            <TextInput
              style={styles.input}
              value={budgetCurrency}
              onChangeText={setBudgetCurrency}
              placeholder="USD"
              autoCapitalize="characters"
              maxLength={3}
            />

            <Text style={styles.inputLabel}>Transaction PIN</Text>
            <TextInput
              style={styles.input}
              value={pin}
              onChangeText={setPin}
              placeholder="Enter PIN"
              keyboardType="numeric"
              secureTextEntry
              maxLength={8}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonSecondary]}
                onPress={closeAllModals}
                disabled={budgetLoading}
              >
                <Text style={styles.modalButtonSecondaryText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonPrimary]}
                onPress={submitLoadBudget}
                disabled={budgetLoading}
              >
                {budgetLoading ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Text style={styles.modalButtonPrimaryText}>Load</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </Modal>

    <Modal
      visible={showUnloadBudgetModal}
      transparent
      animationType="fade"
      onRequestClose={closeAllModals}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Unload Offline Budget</Text>
            <TouchableOpacity onPress={closeAllModals} disabled={budgetLoading}>
              <Ionicons name="close" size={24} color={COLORS.gray600} />
            </TouchableOpacity>
          </View>

          <View style={styles.modalBody}>
            <Text style={styles.modalSubtitle}>This returns any remaining reserved funds to your wallet.</Text>

            <Text style={styles.inputLabel}>Transaction PIN</Text>
            <TextInput
              style={styles.input}
              value={pin}
              onChangeText={setPin}
              placeholder="Enter PIN"
              keyboardType="numeric"
              secureTextEntry
              maxLength={8}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonSecondary]}
                onPress={closeAllModals}
                disabled={budgetLoading}
              >
                <Text style={styles.modalButtonSecondaryText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonPrimary]}
                onPress={submitUnloadBudget}
                disabled={budgetLoading}
              >
                {budgetLoading ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Text style={styles.modalButtonPrimaryText}>Unload</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background},
  header: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xl},
  title: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.gray900,
    marginBottom: SPACING.sm},
  subtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray600,
    lineHeight: 22},
  devicesSection: {
    paddingHorizontal: SPACING.lg},
  deviceCard: {
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.sm,
    ...SHADOWS.sm},
  deviceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm},
  deviceIcon: {
    width: 50,
    height: 50,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md},
  deviceInfo: {
    flex: 1},
  deviceName: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
    color: COLORS.gray900,
    marginBottom: SPACING.xs},
  deviceType: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600},
  deviceDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between'},
  deleteIconButton: {
    marginLeft: SPACING.sm,
    padding: SPACING.xs},
  lastUsed: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray500},
  balance: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.success,
    fontWeight: '500'},
  addDeviceButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    margin: SPACING.lg,
    padding: SPACING.xl,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 2,
    borderColor: COLORS.gray200,
    borderStyle: 'dashed',
    ...SHADOWS.sm},
  addDeviceText: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.primary,
    fontWeight: '500',
    marginLeft: SPACING.md},
  settingsSection: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.xl},
  settingButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm},
  settingInfo: {
    flex: 1,
    marginLeft: SPACING.md},
  settingTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
    color: COLORS.gray900,
    marginBottom: SPACING.xs},
  settingSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600},
  infoSection: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.primary + '10',
    margin: SPACING.lg,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary},
  infoText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray700,
    marginLeft: SPACING.sm,
    lineHeight: 18,
    flex: 1},
  modalOverlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg},
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.lg},
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray200},
  modalTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.gray900},
  modalSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600,
    marginBottom: SPACING.md},
  modalBody: {
    padding: SPACING.lg},
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md},
  actionRowSecondary: {
    borderTopWidth: 1,
    borderTopColor: COLORS.gray200,
    marginTop: SPACING.md},
  actionText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray900,
    marginLeft: SPACING.sm,
    fontWeight: '500'},
  inputLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray600,
    marginBottom: SPACING.xs,
    marginTop: SPACING.sm},
  input: {
    backgroundColor: COLORS.gray100,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: FONT_SIZES.md},
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.lg},
  modalButton: {
    flex: 1,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center'},
  modalButtonSecondary: {
    backgroundColor: COLORS.gray300,
    marginRight: SPACING.sm},
  modalButtonPrimary: {
    backgroundColor: COLORS.primary,
    marginLeft: SPACING.sm},
  modalButtonSecondaryText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray700,
    fontWeight: '600'},
  modalButtonPrimaryText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.white,
    fontWeight: '600'}});


