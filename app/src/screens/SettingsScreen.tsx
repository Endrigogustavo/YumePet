import React, { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, Switch, Alert, Animated, Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppStore, AppState } from '../hooks/useStore';
import { Colors, Typography, Spacing, Radius, Shadow } from '../theme';

type BoolSettingKey = 'musicEnabled' | 'voiceAssistantEnabled' | 'alertsEnabled' | 'notificationsEnabled' | 'hapticsEnabled';

const PET_TYPES = [
  { id: 'dog',      icon: 'dog-side',        label: 'Cachorro', color: '#FFD166' },
  { id: 'cat',      icon: 'cat',             label: 'Gatinho',  color: '#A29BFE' },
  { id: 'bunny',    icon: 'rabbit',          label: 'Coelho',   color: '#FD79A8' },
  { id: 'bear',     icon: 'teddy-bear',      label: 'Urso',     color: '#74B9FF' },
  { id: 'fox',      icon: 'paw',             label: 'Raposa',   color: '#FF7675' },
  { id: 'panda',    icon: 'yin-yang',        label: 'Panda',    color: '#636E72' },
  { id: 'owl',      icon: 'owl',             label: 'Coruja',   color: '#FDCB6E' },
  { id: 'seal',     icon: 'seal',            label: 'Foca',     color: '#74B9FF' },
  { id: 'hamster',  icon: 'rodent',          label: 'Hamster',  color: '#E17055' },
  { id: 'penguin',  icon: 'penguin',         label: 'Pinguim',  color: '#636E72' },
  { id: 'capybara', icon: 'rodent',          label: 'Capivara', color: '#A0522D' },
  { id: 'unicorn',  icon: 'unicorn-variant', label: 'Unicórnio',color: '#6C63FF' },
] as const;

type ToggleItem = {
  key: BoolSettingKey;
  icon: string;
  iconColor: string;
  iconBg: string;
  label: string;
  sub: string;
};

const TOGGLES: ToggleItem[] = [
  {
    key: 'musicEnabled',
    icon: 'music-note',
    iconColor: '#6C63FF',
    iconBg: '#EEF0FF',
    label: 'Músicas de apoio',
    sub: 'Sugerir músicas conforme sua emoção',
  },
  {
    key: 'voiceAssistantEnabled',
    icon: 'account-voice',
    iconColor: '#10B981',
    iconBg: '#D1FAE5',
    label: 'Assistente por voz',
    sub: 'O pet fala com você baseado na emoção',
  },
  {
    key: 'alertsEnabled',
    icon: 'bell-ring',
    iconColor: '#F59E0B',
    iconBg: '#FEF3C7',
    label: 'Alertas de emoção',
    sub: 'Notificar contatos de emergência',
  },
  {
    key: 'notificationsEnabled',
    icon: 'cellphone-message',
    iconColor: '#3B82F6',
    iconBg: '#DBEAFE',
    label: 'Notificações push',
    sub: 'Avisos ao ficar mal por muito tempo',
  },
  {
    key: 'hapticsEnabled',
    icon: 'vibrate',
    iconColor: '#EF4444',
    iconBg: '#FEE2E2',
    label: 'Vibração de alerta',
    sub: 'Vibrar em fases emocionais críticas',
  },
];

const SectionHeader: React.FC<{ icon: string; label: string; color?: string }> = ({
  icon, label, color = Colors.textSecondary,
}) => (
  <View style={sectionHeaderStyles.row}>
    <View style={[sectionHeaderStyles.iconWrap, { backgroundColor: color + '20' }]}>
      <MaterialCommunityIcons name={icon as any} size={14} color={color} />
    </View>
    <Text style={sectionHeaderStyles.text}>{label}</Text>
  </View>
);

const sectionHeaderStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: Spacing.sm, marginTop: Spacing.xl },
  iconWrap: { width: 24, height: 24, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  text: { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.textTertiary, textTransform: 'uppercase', letterSpacing: 0.8 },
});

const PetTypeCard: React.FC<{
  item: typeof PET_TYPES[number];
  active: boolean;
  onPress: () => void;
}> = ({ item, active, onPress }) => {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    Animated.sequence([
      Animated.spring(scale, { toValue: 0.88, useNativeDriver: true, speed: 50 }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 20 }),
    ]).start();
    onPress();
  };

  return (
    <Animated.View style={{ transform: [{ scale }], width: '30%' }}>
      <Pressable
        onPress={handlePress}
        style={[
          petCardStyles.chip,
          active && { borderColor: item.color, borderWidth: 2, backgroundColor: item.color + '18' },
          !active && { borderWidth: 2, borderColor: 'transparent', backgroundColor: Colors.background },
        ]}
      >
        <View style={[petCardStyles.iconCircle, { backgroundColor: active ? item.color + '30' : Colors.borderLight }]}>
          <MaterialCommunityIcons
            name={item.icon as any}
            size={26}
            color={active ? item.color : Colors.textTertiary}
          />
        </View>
        <Text style={[petCardStyles.label, active && { color: item.color, fontWeight: Typography.semibold }]}>
          {item.label}
        </Text>
      </Pressable>
    </Animated.View>
  );
};

const petCardStyles = StyleSheet.create({
  chip: {
    alignItems: 'center', paddingVertical: Spacing.sm, paddingHorizontal: 4,
    borderRadius: Radius.lg,
  },
  iconCircle: {
    width: 48, height: 48, borderRadius: 24,
    alignItems: 'center', justifyContent: 'center', marginBottom: 6,
  },
  label: { fontSize: Typography.xs, color: Colors.textSecondary, textAlign: 'center' },
});

export const SettingsScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { settings, updateSettings, resetSession } = useAppStore();
  const [petName, setPetName] = useState(settings.petName);
  const [newContactName, setNewContactName] = useState('');
  const [newContactEmail, setNewContactEmail] = useState('');
  const [nameEditing, setNameEditing] = useState(false);
  const nameRef = useRef<TextInput>(null);

  const currentPetType = PET_TYPES.find((p) => p.id === settings.petType) ?? PET_TYPES[0];

  const saveSettings = () => {
    updateSettings({ petName: petName.trim() || 'YumePet' });
    setNameEditing(false);
    nameRef.current?.blur();
  };

  const addContact = () => {
    if (!newContactName.trim() || !newContactEmail.trim()) {
      Alert.alert('Campos obrigatórios', 'Preencha nome e e-mail do contato.');
      return;
    }
    updateSettings({
      emergencyContacts: [
        ...settings.emergencyContacts,
        { name: newContactName.trim(), email: newContactEmail.trim(), phone: '' },
      ],
    });
    setNewContactName('');
    setNewContactEmail('');
  };

  const removeContact = (index: number) => {
    Alert.alert('Remover contato', 'Tem certeza?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover', style: 'destructive',
        onPress: () => updateSettings({
          emergencyContacts: settings.emergencyContacts.filter((_, i) => i !== index),
        }),
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      {/* ── Header ── */}
      <View style={styles.headerGradient}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={22} color={Colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Configurações</Text>
          <TouchableOpacity onPress={saveSettings} style={styles.saveBtn}>
            <Text style={styles.saveText}>Salvar</Text>
          </TouchableOpacity>
        </View>

        {/* Profile card */}
        <View style={styles.profileCard}>
          <View style={[styles.avatarRing, { borderColor: currentPetType.color + '80' }]}>
            <View style={[styles.avatar, { backgroundColor: currentPetType.color + '20' }]}>
              <MaterialCommunityIcons
                name={currentPetType.icon as any}
                size={40}
                color={currentPetType.color}
              />
            </View>
          </View>
          <View style={styles.profileInfo}>
            {nameEditing ? (
              <TextInput
                ref={nameRef}
                style={styles.nameInput}
                value={petName}
                onChangeText={setPetName}
                onBlur={saveSettings}
                onSubmitEditing={saveSettings}
                autoFocus
                maxLength={24}
                placeholder="Nome do pet"
                placeholderTextColor={Colors.textTertiary}
                selectionColor={Colors.primary}
              />
            ) : (
              <TouchableOpacity onPress={() => { setNameEditing(true); setTimeout(() => nameRef.current?.focus(), 50); }}>
                <View style={styles.nameRow}>
                  <Text style={styles.profileName}>{petName || 'YumePet'}</Text>
                  <MaterialCommunityIcons name="pencil-outline" size={14} color={Colors.textTertiary} />
                </View>
              </TouchableOpacity>
            )}
            <Text style={styles.profileSub}>{currentPetType.label} • Seu companheiro emocional</Text>
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Pet Type ── */}
        <SectionHeader icon="paw" label="Tipo de Pet" color="#FDCB6E" />
        <View style={[styles.card, Shadow.sm]}>
          <View style={styles.petGrid}>
            {PET_TYPES.map((p) => (
              <PetTypeCard
                key={p.id}
                item={p}
                active={settings.petType === p.id}
                onPress={() => updateSettings({ petType: p.id })}
              />
            ))}
          </View>
        </View>

        {/* ── Features ── */}
        <SectionHeader icon="tune" label="Funcionalidades" color={Colors.info} />
        <View style={[styles.card, Shadow.sm]}>
          {TOGGLES.map((t, i) => (
            <View key={t.key} style={[styles.toggleRow, i > 0 && styles.divider]}>
              <View style={[styles.toggleIconWrap, { backgroundColor: t.iconBg }]}>
                <MaterialCommunityIcons name={t.icon as any} size={18} color={t.iconColor} />
              </View>
              <View style={styles.toggleBody}>
                <Text style={styles.toggleLabel}>{t.label}</Text>
                <Text style={styles.toggleSub}>{t.sub}</Text>
              </View>
              <Switch
                value={settings[t.key]}
                onValueChange={(v) => updateSettings({ [t.key]: v } as Partial<AppState['settings']>)}
                trackColor={{ true: Colors.primary, false: Colors.border }}
                thumbColor={settings[t.key] ? '#fff' : '#f4f3f4'}
              />
            </View>
          ))}

          {/* No-face alert timing */}
          <View style={[styles.toggleRow, styles.divider]}>
            <View style={[styles.toggleIconWrap, { backgroundColor: '#FEE2E2' }]}>
              <MaterialCommunityIcons name="timer-outline" size={18} color="#EF4444" />
            </View>
            <View style={[styles.toggleBody, { flex: 1 }]}>
              <Text style={styles.toggleLabel}>Alerta sem rosto</Text>
              <Text style={styles.toggleSub}>Alertar após {settings.noFaceAlertMinutes} min</Text>
            </View>
            <View style={styles.minuteRow}>
              {[5, 10, 15, 20].map((m) => (
                <TouchableOpacity
                  key={m}
                  style={[
                    styles.minuteBtn,
                    settings.noFaceAlertMinutes === m && styles.minuteBtnActive,
                  ]}
                  onPress={() => updateSettings({ noFaceAlertMinutes: m })}
                >
                  <Text style={[
                    styles.minuteText,
                    settings.noFaceAlertMinutes === m && { color: Colors.primary, fontWeight: Typography.semibold },
                  ]}>
                    {m}m
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* ── Emergency Contacts ── */}
        <SectionHeader icon="account-multiple" label="Contatos de Emergência" color="#EF4444" />
        <View style={[styles.card, Shadow.sm]}>
          {settings.emergencyContacts.length === 0 ? (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons name="account-off-outline" size={36} color={Colors.textTertiary} />
              <Text style={styles.emptyText}>Nenhum contato ainda</Text>
              <Text style={styles.emptySubText}>Adicione alguém de confiança para emergências</Text>
            </View>
          ) : (
            settings.emergencyContacts.map((c, i) => (
              <View key={i} style={[styles.contactRow, i > 0 && styles.divider]}>
                <View style={styles.contactAvatar}>
                  <Text style={styles.contactAvatarText}>{c.name[0].toUpperCase()}</Text>
                </View>
                <View style={styles.contactInfo}>
                  <Text style={styles.contactName}>{c.name}</Text>
                  <Text style={styles.contactEmail}>{c.email}</Text>
                </View>
                <TouchableOpacity onPress={() => removeContact(i)} style={styles.removeBtn}>
                  <MaterialCommunityIcons name="close-circle-outline" size={22} color={Colors.textTertiary} />
                </TouchableOpacity>
              </View>
            ))
          )}

          <View style={[styles.addContactForm, settings.emergencyContacts.length > 0 && styles.divider]}>
            <Text style={styles.addFormLabel}>Novo contato</Text>
            <TextInput
              style={styles.textInput}
              value={newContactName}
              onChangeText={setNewContactName}
              placeholder="Nome completo"
              placeholderTextColor={Colors.textTertiary}
            />
            <TextInput
              style={[styles.textInput, { marginTop: Spacing.sm }]}
              value={newContactEmail}
              onChangeText={setNewContactEmail}
              placeholder="E-mail"
              keyboardType="email-address"
              autoCapitalize="none"
              placeholderTextColor={Colors.textTertiary}
            />
            <TouchableOpacity style={styles.addBtn} onPress={addContact} activeOpacity={0.8}>
              <LinearGradient
                colors={['#EF4444', '#F87171']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.addBtnGradient}
              >
                <MaterialCommunityIcons name="account-plus" size={18} color="#fff" />
                <Text style={styles.addBtnText}>Adicionar contato</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── About ── */}
        <SectionHeader icon="information-outline" label="Sobre o App" color={Colors.textTertiary} />
        <View style={[styles.card, Shadow.sm]}>
          <View style={styles.aboutRow}>
            <View style={[styles.toggleIconWrap, { backgroundColor: Colors.primaryLight }]}>
              <MaterialCommunityIcons name="heart-pulse" size={18} color={Colors.primary} />
            </View>
            <View style={styles.toggleBody}>
              <Text style={styles.toggleLabel}>YumePet</Text>
              <Text style={styles.toggleSub}>Seu companheiro de bem-estar emocional</Text>
            </View>
          </View>
          <View style={[styles.aboutRow, styles.divider]}>
            <View style={[styles.toggleIconWrap, { backgroundColor: '#D1FAE5' }]}>
              <MaterialCommunityIcons name="tag-outline" size={18} color="#10B981" />
            </View>
            <View style={styles.toggleBody}>
              <Text style={styles.toggleLabel}>Versão</Text>
              <Text style={styles.toggleSub}>1.0.0 — Build de produção</Text>
            </View>
          </View>
          <View style={[styles.aboutRow, styles.divider]}>
            <View style={[styles.toggleIconWrap, { backgroundColor: '#DBEAFE' }]}>
              <MaterialCommunityIcons name="robot-outline" size={18} color="#3B82F6" />
            </View>
            <View style={styles.toggleBody}>
              <Text style={styles.toggleLabel}>IA Integrada</Text>
              <Text style={styles.toggleSub}>Claude (Anthropic) • Detecção facial em tempo real</Text>
            </View>
          </View>
        </View>

        {/* ── Danger Zone ── */}
        <TouchableOpacity
          style={styles.resetBtn}
          activeOpacity={0.7}
          onPress={() => {
            Alert.alert(
              'Reiniciar sessão?',
              'Todo o histórico emocional local será apagado. Esta ação não pode ser desfeita.',
              [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Reiniciar', onPress: resetSession, style: 'destructive' },
              ]
            );
          }}
        >
          <MaterialCommunityIcons name="refresh" size={18} color={Colors.error} />
          <Text style={styles.resetText}>Reiniciar sessão</Text>
        </TouchableOpacity>

        <View style={{ height: Spacing.xxxl }} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },

  // Header
  headerGradient: {
    paddingBottom: Spacing.xl,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  headerTop: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl, paddingTop: Spacing.sm, paddingBottom: Spacing.base,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: Colors.background,
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: Typography.lg, fontWeight: Typography.bold, color: Colors.textPrimary },
  saveBtn: {
    paddingHorizontal: Spacing.md, paddingVertical: 7,
    backgroundColor: Colors.primaryLight, borderRadius: Radius.full,
  },
  saveText: { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.primary },

  // Profile card
  profileCard: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.base,
    paddingHorizontal: Spacing.xl, paddingTop: 4,
  },
  avatarRing: {
    width: 76, height: 76, borderRadius: 38,
    borderWidth: 3, padding: 3,
    alignItems: 'center', justifyContent: 'center',
  },
  avatar: {
    width: 66, height: 66, borderRadius: 33,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.background,
  },
  profileInfo: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  profileName: { fontSize: Typography.xl, fontWeight: Typography.bold, color: Colors.textPrimary },
  profileSub: { fontSize: Typography.sm, color: Colors.textTertiary, marginTop: 2 },
  nameInput: {
    fontSize: Typography.xl, fontWeight: Typography.bold, color: Colors.textPrimary,
    borderBottomWidth: 1.5, borderBottomColor: Colors.border,
    paddingBottom: 2, minWidth: 120,
  },

  // Scroll
  scroll: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.base },

  // Card
  card: {
    backgroundColor: Colors.surface, borderRadius: Radius.xl,
    padding: Spacing.base, overflow: 'hidden',
  },

  // Pet grid
  petGrid: {
    flexDirection: 'row', flexWrap: 'wrap',
    gap: Spacing.sm, justifyContent: 'flex-start',
  },

  // Toggle rows
  divider: { borderTopWidth: 1, borderTopColor: Colors.borderLight, marginTop: Spacing.sm, paddingTop: Spacing.sm },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: 4 },
  toggleIconWrap: {
    width: 38, height: 38, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  toggleBody: { flex: 1 },
  toggleLabel: { fontSize: Typography.base, fontWeight: Typography.medium, color: Colors.textPrimary },
  toggleSub: { fontSize: Typography.xs, color: Colors.textTertiary, marginTop: 1 },

  // Minute selector
  minuteRow: { flexDirection: 'row', gap: 4 },
  minuteBtn: {
    paddingHorizontal: 8, paddingVertical: 5,
    borderRadius: Radius.sm, backgroundColor: Colors.background,
    borderWidth: 1, borderColor: Colors.border,
  },
  minuteBtnActive: { backgroundColor: Colors.primaryLight, borderColor: Colors.primary + '40' },
  minuteText: { fontSize: Typography.xs, color: Colors.textSecondary },

  // Contacts
  emptyState: { alignItems: 'center', paddingVertical: Spacing.xl, gap: 8 },
  emptyText: { fontSize: Typography.base, fontWeight: Typography.medium, color: Colors.textSecondary },
  emptySubText: { fontSize: Typography.xs, color: Colors.textTertiary, textAlign: 'center' },
  contactRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: 6 },
  contactAvatar: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center',
  },
  contactAvatarText: { fontSize: Typography.md, fontWeight: Typography.bold, color: Colors.primary },
  contactInfo: { flex: 1 },
  contactName: { fontSize: Typography.base, fontWeight: Typography.semibold, color: Colors.textPrimary },
  contactEmail: { fontSize: Typography.xs, color: Colors.textTertiary, marginTop: 1 },
  removeBtn: { padding: 4 },

  // Add contact form
  addContactForm: { paddingTop: Spacing.base },
  addFormLabel: {
    fontSize: Typography.sm, fontWeight: Typography.semibold,
    color: Colors.textSecondary, marginBottom: Spacing.sm,
  },
  textInput: {
    backgroundColor: Colors.background, borderRadius: Radius.md,
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm + 2,
    fontSize: Typography.base, color: Colors.textPrimary,
    borderWidth: 1, borderColor: Colors.border,
  },
  addBtn: { marginTop: Spacing.sm, borderRadius: Radius.md, overflow: 'hidden' },
  addBtnGradient: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: Spacing.sm + 2,
  },
  addBtnText: { fontSize: Typography.base, fontWeight: Typography.semibold, color: '#fff' },

  // About
  aboutRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: 4 },

  // Reset
  resetBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    marginTop: Spacing.xl, padding: Spacing.base,
    borderRadius: Radius.xl, borderWidth: 1.5, borderColor: Colors.error + '35',
    backgroundColor: '#FEF2F2',
  },
  resetText: { fontSize: Typography.base, fontWeight: Typography.semibold, color: Colors.error },
});
