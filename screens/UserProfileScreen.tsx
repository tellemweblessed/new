import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Image} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { userApi, UserProfile, UpdateProfileData } from '../services/userApi';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { COLORS, FONTS, SPACING, SHADOWS } from '../constants';
import { TYPOGRAPHY_CONFIG } from '../constants/typography';
import { DateTime } from 'luxon';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTranslation } from 'react-i18next';

export default function UserProfileScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const { user, refreshUser } = useAuth();
  const { t } = useTranslation();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<UpdateProfileData>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showDobPicker, setShowDobPicker] = useState(false);

  useEffect(() => {
    loadProfile();
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [user?.id])
  );

  const loadProfile = async () => {
    try {
      setLoading(true);
      if (user) {
        try {
          const serverProfile = await userApi.getProfile();
          if (serverProfile) {
            setProfile(serverProfile);
            setFormData({
              firstName: serverProfile.first_name || '',
              lastName: serverProfile.last_name || '',
              phoneNumber: serverProfile.phone_number || '',
              username: serverProfile.username || '',
              dateOfBirth: serverProfile.date_of_birth || '',
              gender: (serverProfile as any).gender || '',
              nationality: (serverProfile as any).nationality || '',
              timezone: (serverProfile as any).timezone || '',
              language: (serverProfile as any).language || ''});
            return;
          }
        } catch {
          // fall back to local user snapshot
        }

        const userProfile: any = {
          id: user.id,
          first_name: user.first_name || user.firstName || '',
          last_name: user.last_name || user.lastName || '',
          phone_number: user.phone_number || user.phoneNumber || '',
          email: user.email || '',
          username: (user as any).username || (user as any).user_name || user.name || '',
          date_of_birth: '',
          timezone: '',
          language: ''};

        setProfile(userProfile);
        setFormData({
          firstName: userProfile.first_name || '',
          lastName: userProfile.last_name || '',
          phoneNumber: userProfile.phone_number || '',
          username: userProfile.username || '',
          dateOfBirth: userProfile.date_of_birth || '',
          timezone: userProfile.timezone || '',
          language: userProfile.language || ''});
      } else {
        Alert.alert(t('common.error'), t('userProfile.userDataNotAvailable'));
      }
    } catch (error: any) {
      console.error('Error loading profile:', error);
      Alert.alert(t('common.error'), t('userProfile.loadFailed'));
    } finally {
      setLoading(false);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (formData.username && formData.username.length < 3) {
      newErrors.username = t('userProfile.errors.usernameMin');
    }

    if (formData.phoneNumber && !/^\+?[\d\s\-\(\)]+$/.test(formData.phoneNumber)) {
      newErrors.phoneNumber = t('userProfile.errors.phoneInvalid');
    }

    if (formData.dateOfBirth) {
      const birthDate = DateTime.fromISO(formData.dateOfBirth);
      const age = DateTime.now().diff(birthDate, 'years').years;
      if (Number.isFinite(age) && age < 13) {
        newErrors.dateOfBirth = t('userProfile.errors.ageMin');
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    setSaving(true);
    setErrors({});

    try {
      const updatedProfile = await userApi.updateProfile(formData);
      setProfile(updatedProfile);
      try {
        await refreshUser();
      } catch {
        // ignore
      }
      Alert.alert(t('common.success'), t('userProfile.updatedSuccess'));
    } catch (error: any) {
      console.error('Error updating profile:', error);

      let errorMessage = t('userProfile.updateFailed');

      if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.message) {
        errorMessage = error.message;
      }

      Alert.alert(t('common.error'), errorMessage);
    } finally {
      setSaving(false);
    }
  };

  const handleSecuritySettings = () => {
    navigation.navigate('SecuritySettings' as never);
  };

  const pickImage = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (permissionResult.granted === false) {
        Alert.alert(t('common.error'), t('userProfile.permissionsRequired'));
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'] as any,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8});

      if (!result.canceled && result.assets[0]) {
        // In a real app, you would upload this image to your server
        // For now, we'll just show it was selected
        Alert.alert(t('common.success'), t('userProfile.imageSelected'));
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert(t('common.error'), t('userProfile.imageSelectFailed'));
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[FONTS.body, { color: colors.textPrimary, marginTop: SPACING.md }]}>
          {t('userProfile.loading')}
        </Text>
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <Ionicons name="person-circle-outline" size={64} color={colors.textSecondary} />
        <Text style={[FONTS.h2, { color: colors.textPrimary, marginTop: SPACING.lg }]}>
          {t('userProfile.notFoundTitle')}
        </Text>
        <Text style={[FONTS.body, { color: colors.textSecondary, textAlign: 'center', marginTop: SPACING.sm }]}>
          {t('userProfile.notFoundMessage')}
        </Text>
        <TouchableOpacity
          style={{
            backgroundColor: colors.primary,
            borderRadius: 8,
            padding: SPACING.md,
            marginTop: SPACING.lg}}
          onPress={loadProfile}
        >
          <Text style={[FONTS.button, { color: colors.surface }]}>{t('common.retry')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView style={{ flex: 1 }}>
        {/* Header */}
        <View style={{
          backgroundColor: colors.surface,
          padding: SPACING.xl,
          alignItems: 'center',
          ...SHADOWS.sm}}>
          <TouchableOpacity onPress={pickImage}>
            <View style={{ position: 'relative' }}>
              {profile.profile_picture_url ? (
                <Image
                  source={{ uri: profile.profile_picture_url }}
                  style={{
                    width: 100,
                    height: 100,
                    borderRadius: 50,
                    borderWidth: 3,
                    borderColor: colors.primary}}
                />
              ) : (
                <View style={{
                  width: 100,
                  height: 100,
                  borderRadius: 50,
                  backgroundColor: colors.primary + '20',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 3,
                  borderColor: colors.primary}}>
                  <Ionicons name="person" size={40} color={colors.primary} />
                </View>
              )}
              <View style={{
                position: 'absolute',
                bottom: 0,
                right: 0,
                backgroundColor: colors.primary,
                borderRadius: 15,
                width: 30,
                height: 30,
                alignItems: 'center',
                justifyContent: 'center'}}>
                <Ionicons name="camera" size={16} color={colors.surface} />
              </View>
            </View>
          </TouchableOpacity>

          <Text style={[FONTS.h2, { color: colors.textPrimary, marginTop: SPACING.md }]}>
            {profile.first_name} {profile.last_name}
          </Text>
          <Text style={[FONTS.body, { color: colors.textSecondary, marginTop: SPACING.xs }]}>
            {profile.username ? `@${profile.username}` : profile.email}
          </Text>

          <View style={{
            flexDirection: 'row',
            marginTop: SPACING.md,
            gap: SPACING.sm}}>
            <View style={{
              backgroundColor: colors.success + '20',
              borderRadius: 12,
              paddingHorizontal: SPACING.sm,
              paddingVertical: SPACING.xs}}>
              <Text style={[FONTS.caption, { color: colors.success }]}>
                ✓ {t('profile.verified')}
              </Text>
            </View>
          </View>
        </View>

        {/* Profile Form */}
        <View style={{ padding: SPACING.xl }}>
          <Text style={[FONTS.h3, { color: colors.textPrimary, marginBottom: SPACING.lg }]}>
            {t('userProfile.personalInformation')}
          </Text>

          <View style={{ marginBottom: SPACING.md }}>
            <Text style={[FONTS.body, { color: colors.textPrimary, marginBottom: SPACING.xs }]}>
              {t('userProfile.firstName')}
            </Text>
            <TextInput
              style={{
                borderWidth: 1,
                borderColor: errors.firstName ? colors.error : colors.border,
                borderRadius: 8,
                padding: SPACING.md,
                fontSize: 16,
                color: colors.textPrimary,
                backgroundColor: colors.surface}}
              placeholder={t('userProfile.placeholders.firstName')}
              placeholderTextColor={colors.textSecondary}
              value={formData.firstName}
              onChangeText={(text) => setFormData({ ...formData, firstName: text })}
            />
            {errors.firstName && (
              <Text style={[FONTS.caption, { color: colors.error, marginTop: SPACING.xs }]}>
                {errors.firstName}
              </Text>
            )}
          </View>

          <View style={{ marginBottom: SPACING.md }}>
            <Text style={[FONTS.body, { color: colors.textPrimary, marginBottom: SPACING.xs }]}>
              {t('userProfile.lastName')}
            </Text>
            <TextInput
              style={{
                borderWidth: 1,
                borderColor: errors.lastName ? colors.error : colors.border,
                borderRadius: 8,
                padding: SPACING.md,
                fontSize: 16,
                color: colors.textPrimary,
                backgroundColor: colors.surface}}
              placeholder={t('userProfile.placeholders.lastName')}
              placeholderTextColor={colors.textSecondary}
              value={formData.lastName}
              onChangeText={(text) => setFormData({ ...formData, lastName: text })}
            />
            {errors.lastName && (
              <Text style={[FONTS.caption, { color: colors.error, marginTop: SPACING.xs }]}>
                {errors.lastName}
              </Text>
            )}
          </View>

          <View style={{ marginBottom: SPACING.md }}>
            <Text style={[FONTS.body, { color: colors.textPrimary, marginBottom: SPACING.xs }]}>
              {t('userProfile.username')}
            </Text>
            <TextInput
              style={{
                borderWidth: 1,
                borderColor: errors.username ? colors.error : colors.border,
                borderRadius: 8,
                padding: SPACING.md,
                fontSize: 16,
                color: colors.textPrimary,
                backgroundColor: colors.surface}}
              placeholder={t('userProfile.placeholders.username')}
              placeholderTextColor={colors.textSecondary}
              value={formData.username}
              onChangeText={(text) => setFormData({ ...formData, username: text.toLowerCase().replace(/[^a-z0-9_]/g, '') })}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {errors.username && (
              <Text style={[FONTS.caption, { color: colors.error, marginTop: SPACING.xs }]}>
                {errors.username}
              </Text>
            )}
          </View>

          <View style={{ marginBottom: SPACING.md }}>
            <Text style={[FONTS.body, { color: colors.textPrimary, marginBottom: SPACING.xs }]}>
              {t('userProfile.phoneNumber')}
            </Text>
            <TextInput
              style={{
                borderWidth: 1,
                borderColor: errors.phoneNumber ? colors.error : colors.border,
                borderRadius: 8,
                padding: SPACING.md,
                fontSize: 16,
                color: colors.textPrimary,
                backgroundColor: colors.surface}}
              placeholder={t('userProfile.placeholders.phoneNumber')}
              placeholderTextColor={colors.textSecondary}
              value={formData.phoneNumber || ''}
              onChangeText={(text) => setFormData({ ...formData, phoneNumber: text })}
              keyboardType="phone-pad"
            />
            {errors.phoneNumber && (
              <Text style={[FONTS.caption, { color: colors.error, marginTop: SPACING.xs }]}>
                {errors.phoneNumber}
              </Text>
            )}
          </View>

          <View style={{ marginBottom: SPACING.lg }}>
            <Text style={[FONTS.body, { color: colors.textPrimary, marginBottom: SPACING.xs }]}>
              {t('userProfile.dateOfBirth')}
            </Text>
            <TouchableOpacity
              onPress={() => setShowDobPicker(true)}
              style={{
                borderWidth: 1,
                borderColor: errors.dateOfBirth ? colors.error : colors.border,
                borderRadius: 8,
                padding: SPACING.md,
                backgroundColor: colors.surface,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between'}}
            >
              <Text style={{ fontSize: 16, color: formData.dateOfBirth ? colors.textPrimary : colors.textSecondary }}>
                {(() => {
                  if (!formData.dateOfBirth) return t('userProfile.selectDate');
                  const dt = DateTime.fromISO(formData.dateOfBirth);
                  return dt.isValid ? dt.toFormat('yyyy-LL-dd') : t('userProfile.selectDate');
                })()}
              </Text>
              <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} />
            </TouchableOpacity>

            {showDobPicker && (
              <DateTimePicker
                value={
                  formData.dateOfBirth
                    ? DateTime.fromISO(formData.dateOfBirth).toJSDate()
                    : new Date()
                }
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={(_event: any, selectedDate?: Date) => {
                  if (Platform.OS !== 'ios') {
                    setShowDobPicker(false);
                  }
                  if (!selectedDate) return;
                  const isoDate = DateTime.fromJSDate(selectedDate).toISODate();
                  setFormData(prev => ({ ...prev, dateOfBirth: isoDate || '' }));
                }}
              />
            )}
            {errors.dateOfBirth && (
              <Text style={[FONTS.caption, { color: colors.error, marginTop: SPACING.xs }]}>
                {errors.dateOfBirth}
              </Text>
            )}
          </View>

          {/* Account Actions */}
          <Text style={[FONTS.h3, { color: colors.textPrimary, marginBottom: SPACING.lg }]}>
            {t('userProfile.accountSettings')}
          </Text>

          <TouchableOpacity
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: colors.surface,
              borderRadius: 8,
              padding: SPACING.md,
              marginBottom: SPACING.md}}
            onPress={handleSecuritySettings}
          >
            <Ionicons name="shield-checkmark" size={24} color={colors.primary} style={{ marginRight: SPACING.md }} />
            <View style={{ flex: 1 }}>
              <Text style={[FONTS.body, { color: colors.textPrimary }]}>{t('security.title')}</Text>
              <Text style={[FONTS.caption, { color: colors.textSecondary }]}>
                {t('userProfile.securitySubtitle')}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
          </TouchableOpacity>

          {/* Save Button */}
          <TouchableOpacity
            style={{
              backgroundColor: colors.primary,
              borderRadius: 8,
              padding: SPACING.md,
              alignItems: 'center',
              marginBottom: SPACING.md,
              ...SHADOWS.sm}}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color={colors.surface} />
            ) : (
              <Text style={[FONTS.button, { color: colors.surface }]}>
                {t('userProfile.saveChanges')}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}


