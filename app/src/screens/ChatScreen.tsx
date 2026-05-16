import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  FlatList, KeyboardAvoidingView, Platform, ActivityIndicator,
  Animated, Pressable, Alert, Clipboard,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import * as Speech from 'expo-speech';
import { ApiService } from '../services/api';
import { useAppStore } from '../hooks/useStore';
import { Colors, Typography, Spacing, Radius, Shadow, EMOTION_COLORS } from '../theme';

const QUICK_PROMPTS = [
  { icon: 'weather-windy', text: 'Me ajuda a respirar agora' },
  { icon: 'flash-outline', text: 'O que fazer em 5 minutos?' },
  { icon: 'calendar-today', text: 'Sugere uma rotina para hoje' },
  { icon: 'chart-line', text: 'Analisa meu padrão emocional' },
  { icon: 'heart-pulse', text: 'Estou ansioso(a), me ajuda' },
  { icon: 'sleep', text: 'Preciso de uma pausa' },
];

const PET_ICON_MAP: Record<string, string> = {
  dog: 'dog-side',
  cat: 'cat',
  bunny: 'rabbit',
  bear: 'teddy-bear',
  fox: 'paw',
  panda: 'yin-yang',
  owl: 'bird',
  seal: 'seal',
  hamster: 'rodent',
  penguin: 'penguin',
  capybara: 'rodent',
  unicorn: 'unicorn-variant',
};

function TypingDots() {
  const dot1 = useRef(new Animated.Value(0)).current;
  const dot2 = useRef(new Animated.Value(0)).current;
  const dot3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const makePulse = (anim: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(anim, { toValue: -5, duration: 300, useNativeDriver: true }),
          Animated.timing(anim, { toValue: 0, duration: 300, useNativeDriver: true }),
          Animated.delay(400),
        ])
      );
    const a = makePulse(dot1, 0);
    const b = makePulse(dot2, 160);
    const c = makePulse(dot3, 320);
    a.start(); b.start(); c.start();
    return () => { a.stop(); b.stop(); c.stop(); };
  }, []);

  const dotStyle = (anim: Animated.Value) => ({
    width: 7, height: 7, borderRadius: 4,
    backgroundColor: Colors.primary, opacity: 0.8,
    transform: [{ translateY: anim }],
  });

  return (
    <View style={typingStyles.row}>
      <Animated.View style={dotStyle(dot1)} />
      <Animated.View style={dotStyle(dot2)} />
      <Animated.View style={dotStyle(dot3)} />
    </View>
  );
}

const typingStyles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 5, alignItems: 'center', padding: 10 },
});

function MessageBubble({
  item,
  petIcon,
  onLongPress,
}: {
  item: { role: 'user' | 'assistant'; content: string; timestamp: number };
  petIcon: string;
  onLongPress: (content: string) => void;
}) {
  const fadeIn = useRef(new Animated.Value(0)).current;
  const slideY = useRef(new Animated.Value(8)).current;
  const isUser = item.role === 'user';

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeIn, { toValue: 1, duration: 220, useNativeDriver: true }),
      Animated.timing(slideY, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]).start();
  }, []);

  const formatTime = (ts: number) =>
    new Date(ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  return (
    <Animated.View
      style={[
        styles.bubbleRow,
        isUser && styles.bubbleRowUser,
        { opacity: fadeIn, transform: [{ translateY: slideY }] },
      ]}
    >
      {!isUser && (
        <View style={styles.avatar}>
          <MaterialCommunityIcons name={petIcon as any} size={17} color={Colors.primary} />
        </View>
      )}

      <Pressable
        onLongPress={() => onLongPress(item.content)}
        delayLongPress={420}
        style={({ pressed }) => [{ opacity: pressed ? 0.85 : 1 }]}
      >
        {isUser ? (
          <LinearGradient
            colors={[Colors.primary, '#5A52E8']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.bubble, styles.bubbleUser]}
          >
            <Text style={[styles.bubbleText, styles.bubbleTextUser]}>{item.content}</Text>
            <Text style={styles.bubbleTimeUser}>{formatTime(item.timestamp)}</Text>
          </LinearGradient>
        ) : (
          <View style={[styles.bubble, styles.bubbleBot, Shadow.sm]}>
            <Text style={styles.bubbleText}>{item.content}</Text>
            <Text style={styles.bubbleTimeBot}>{formatTime(item.timestamp)}</Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

export const ChatScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const petName = useAppStore((state) => state.settings.petName);
  const petType = useAppStore((state) => state.settings.petType);
  const voiceAssistantEnabled = useAppStore((state) => state.settings.voiceAssistantEnabled);
  const hapticsEnabled = useAppStore((state) => state.settings.hapticsEnabled);
  const chatHistory = useAppStore((state) => state.chatHistory);
  const addChatMessage = useAppStore((state) => state.addChatMessage);
  const clearChatHistory = useAppStore((state) => state.clearChatHistory);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [providerLabel, setProviderLabel] = useState<string>('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const listRef = useRef<FlatList>(null);
  const inputRef = useRef<TextInput>(null);

  const petIcon = PET_ICON_MAP[petType] || 'robot-outline';
  const currentEmotion = useAppStore.getState().currentEmotion;
  const emotionMeta = EMOTION_COLORS[currentEmotion.emotion] || EMOTION_COLORS.neutral;

  const triggerHaptic = useCallback(async () => {
    if (!hapticsEnabled) return;
    try { await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch { /* */ }
  }, [hapticsEnabled]);

  const sendMessage = useCallback(async (text?: string) => {
    const msg = (text ?? input).trim();
    if (!msg || loading) return;

    setInput('');
    addChatMessage({ role: 'user', content: msg });
    setLoading(true);
    triggerHaptic();

    try {
      const state = useAppStore.getState();
      const faceDetected = state.currentEmotion.faceDetected;
      const response = await ApiService.chat(
        msg,
        faceDetected ? state.currentEmotion.emotion : 'neutral',
        faceDetected ? state.currentEmotion.confidence : 0,
        chatHistory.map((m) => ({ role: m.role, content: m.content })),
      );
      setProviderLabel(response.provider);
      addChatMessage({ role: 'assistant', content: response.response });

      if (voiceAssistantEnabled) {
        setIsSpeaking(true);
        Speech.speak(response.response, {
          language: 'pt-BR',
          pitch: 1.05,
          rate: 0.94,
          onDone: () => setIsSpeaking(false),
          onStopped: () => setIsSpeaking(false),
        });
      }
    } catch {
      addChatMessage({
        role: 'assistant',
        content: 'Opa, tive um problema de conexão. Verifique se o servidor está rodando e tente novamente.',
      });
    } finally {
      setLoading(false);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 120);
    }
  }, [input, loading, chatHistory, addChatMessage, triggerHaptic, voiceAssistantEnabled]);

  const handleLongPress = useCallback((content: string) => {
    triggerHaptic();
    Alert.alert('Mensagem', undefined, [
      { text: 'Copiar', onPress: () => Clipboard.setString(content) },
      {
        text: isSpeaking ? 'Parar leitura' : 'Ouvir',
        onPress: () => {
          if (isSpeaking) { Speech.stop(); setIsSpeaking(false); return; }
          setIsSpeaking(true);
          Speech.speak(content, {
            language: 'pt-BR', pitch: 1.05, rate: 0.92,
            onDone: () => setIsSpeaking(false),
          });
        },
      },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  }, [triggerHaptic, isSpeaking]);

  const handleClear = useCallback(() => {
    Alert.alert('Limpar conversa', 'Deseja apagar todo o histórico?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Limpar', style: 'destructive', onPress: () => { clearChatHistory(); triggerHaptic(); } },
    ]);
  }, [clearChatHistory, triggerHaptic]);

  const providerBadge = useMemo(() => {
    if (!providerLabel) return null;
    const map: Record<string, { label: string; color: string }> = {
      anthropic: { label: 'Claude', color: '#E35B4A' },
      openai: { label: 'GPT', color: '#10A37F' },
      fallback: { label: 'Offline', color: Colors.textTertiary },
    };
    return map[providerLabel] || null;
  }, [providerLabel]);

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <LinearGradient
        colors={['#F0F2FF', '#F8F9FB', '#FFFFFF']}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => { triggerHaptic(); navigation.goBack(); }}
          style={styles.headerBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="chevron-back" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <View style={[styles.petAvatarSmall, { backgroundColor: emotionMeta.light }]}>
            <MaterialCommunityIcons name={petIcon as any} size={20} color={Colors.primary} />
          </View>
          <View style={styles.headerInfo}>
            <View style={styles.headerNameRow}>
              <Text style={styles.headerTitle}>{petName}</Text>
              {providerBadge && (
                <View style={[styles.providerPill, { backgroundColor: providerBadge.color + '18' }]}>
                  <View style={[styles.providerDot, { backgroundColor: providerBadge.color }]} />
                  <Text style={[styles.providerText, { color: providerBadge.color }]}>
                    {providerBadge.label}
                  </Text>
                </View>
              )}
            </View>
            <View style={styles.emotionPill}>
              <View style={[styles.emotionDot, { backgroundColor: emotionMeta.bg }]} />
              <Text style={styles.emotionPillText}>
                {currentEmotion.faceDetected
                  ? `${emotionMeta.label} · ${Math.round(currentEmotion.confidence * 100)}%`
                  : 'Sem rosto detectado'}
              </Text>
            </View>
          </View>
        </View>

        <TouchableOpacity onPress={handleClear} style={styles.headerBtn}>
          <MaterialCommunityIcons name="delete-sweep-outline" size={22} color={Colors.textTertiary} />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior='padding'
        keyboardVerticalOffset={Platform.select({ ios: 90, android: 0 })}
      >
        <FlatList
          ref={listRef}
          data={chatHistory}
          keyExtractor={(_, i) => String(i)}
          renderItem={({ item }) => (
            <MessageBubble item={item} petIcon={petIcon} onLongPress={handleLongPress} />
          )}
          contentContainerStyle={styles.messageList}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyChat}>
              <View style={[styles.emptyAvatar, { backgroundColor: emotionMeta.light }]}>
                <MaterialCommunityIcons name={petIcon as any} size={48} color={Colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>Olá! Sou o {petName} 🐾</Text>
              <Text style={styles.emptyText}>
                Estou aqui para te apoiar em tempo real, adaptando minhas respostas à sua emoção atual.
              </Text>
              <View style={styles.quickGrid}>
                {QUICK_PROMPTS.map((p) => (
                  <TouchableOpacity
                    key={p.text}
                    style={styles.quickChip}
                    onPress={() => { triggerHaptic(); sendMessage(p.text); }}
                    activeOpacity={0.8}
                  >
                    <MaterialCommunityIcons name={p.icon as any} size={14} color={Colors.primary} />
                    <Text style={styles.quickChipText}>{p.text}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          }
          ListFooterComponent={
            loading ? (
              <View style={styles.typingWrap}>
                <View style={[styles.avatar, { marginBottom: 2 }]}>
                  <MaterialCommunityIcons name={petIcon as any} size={17} color={Colors.primary} />
                </View>
                <View style={[styles.bubble, styles.bubbleBot, Shadow.sm, { paddingVertical: 4 }]}>
                  <TypingDots />
                </View>
              </View>
            ) : null
          }
        />

        {/* Input bar */}
        <View style={[styles.inputBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <View style={[styles.inputWrap, Shadow.sm]}>
            <TextInput
              ref={inputRef}
              style={styles.input}
              value={input}
              onChangeText={setInput}
              placeholder="Como você está se sentindo?"
              placeholderTextColor={Colors.textTertiary}
              multiline
              maxLength={1000}
            />
            {isSpeaking && (
              <TouchableOpacity
                style={styles.speakBtn}
                onPress={() => { Speech.stop(); setIsSpeaking(false); }}
              >
                <MaterialCommunityIcons name="volume-off" size={18} color={Colors.warning} />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[
                styles.sendBtn,
                { backgroundColor: input.trim() && !loading ? Colors.primary : Colors.borderLight },
              ]}
              onPress={() => sendMessage()}
              disabled={!input.trim() || loading}
            >
              {loading
                ? <ActivityIndicator size="small" color="#FFF" />
                : <Ionicons name="arrow-up" size={18} color="#FFF" />
              }
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    backgroundColor: 'rgba(248,249,251,0.95)',
    gap: Spacing.sm,
  },
  headerBtn: {
    width: 40, height: 40,
    alignItems: 'center', justifyContent: 'center',
    borderRadius: Radius.full,
  },
  headerCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  petAvatarSmall: {
    width: 40, height: 40,
    borderRadius: Radius.full,
    alignItems: 'center', justifyContent: 'center',
  },
  headerInfo: { flex: 1, gap: 2 },
  headerNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  headerTitle: {
    fontSize: Typography.base,
    fontWeight: Typography.bold,
    color: Colors.textPrimary,
  },
  providerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  providerDot: { width: 5, height: 5, borderRadius: 3 },
  providerText: { fontSize: 10, fontWeight: Typography.bold },
  emotionPill: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  emotionDot: { width: 6, height: 6, borderRadius: 3 },
  emotionPillText: { fontSize: Typography.xs, color: Colors.textTertiary },

  // Messages
  messageList: {
    padding: Spacing.base,
    paddingBottom: Spacing.xl,
    gap: 4,
  },
  bubbleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    marginVertical: 4,
  },
  bubbleRowUser: { flexDirection: 'row-reverse' },
  avatar: {
    width: 32, height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  bubble: {
    maxWidth: '86%',
    minWidth: 84,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    borderRadius: Radius.xl,
    gap: 4,
  },
  bubbleBot: {
    backgroundColor: Colors.surface,
    borderBottomLeftRadius: Radius.xs,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  bubbleUser: {
    borderBottomRightRadius: Radius.xs,
  },
  bubbleText: {
    fontSize: Typography.base,
    color: Colors.textPrimary,
    lineHeight: 22,
    flexShrink: 1,
  },
  bubbleTextUser: { color: '#FFFFFF' },
  bubbleTimeBot: {
    fontSize: 10,
    color: Colors.textTertiary,
    alignSelf: 'flex-end',
  },
  bubbleTimeUser: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.7)',
    alignSelf: 'flex-end',
  },
  typingWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 2,
    marginTop: 4,
  },

  // Empty state
  emptyChat: {
    alignItems: 'center',
    paddingTop: 40,
    paddingHorizontal: Spacing.xl,
    gap: Spacing.md,
  },
  emptyAvatar: {
    width: 96, height: 96,
    borderRadius: 48,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: Typography.xl,
    fontWeight: Typography.extrabold,
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: Typography.base,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  quickGrid: {
    width: '100%',
    gap: 8,
    marginTop: Spacing.sm,
  },
  quickChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    paddingVertical: 12,
    paddingHorizontal: Spacing.base,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    ...Shadow.sm,
  },
  quickChipText: {
    fontSize: Typography.sm,
    color: Colors.textSecondary,
    fontWeight: Typography.medium,
    flex: 1,
  },

  // Input
  inputBar: {
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.sm,
    backgroundColor: 'rgba(248,249,251,0.97)',
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingLeft: Spacing.base,
    paddingRight: 8,
    paddingVertical: 8,
  },
  input: {
    flex: 1,
    fontSize: Typography.base,
    color: Colors.textPrimary,
    maxHeight: 120,
    minHeight: 48,
    textAlignVertical: 'center',
    paddingTop: Platform.OS === 'ios' ? 12 : 10,
    paddingBottom: Platform.OS === 'ios' ? 12 : 10,
    includeFontPadding: false,
  },
  speakBtn: {
    width: 36, height: 36,
    alignItems: 'center', justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: Colors.warning + '20',
    marginBottom: 2,
  },
  sendBtn: {
    width: 44, height: 44,
    borderRadius: 22,
    alignItems: 'center', justifyContent: 'center',
  },
});
