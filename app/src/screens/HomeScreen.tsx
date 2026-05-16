import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Animated, Dimensions, StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Camera, CameraView } from 'expo-camera';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { VirtualPet } from '../components/VirtualPet';
import { EmotionState, useAppStore } from '../hooks/useStore';
import { useEmotionDetection } from '../hooks/useEmotionDetection';
import { Colors, Typography, Spacing, Radius, Shadow, EMOTION_COLORS } from '../theme';

const { width, height } = Dimensions.get('window');
const PET_SIZE = Math.min(width * 0.60, 230);
const INTENSITY_LABEL: Record<string, string> = { mild: 'Leve', moderate: 'Médio', high: 'Alto' };

const HiddenCamera = React.memo(function HiddenCamera({
  cameraRef,
  onCameraReady,
  onMountError,
  cameraViewProps,
}: {
  cameraRef: any;
  onCameraReady: () => void;
  onMountError: (event: any) => void;
  cameraViewProps?: Record<string, any>;
}) {
  return (
    <CameraView
      ref={cameraRef}
      style={styles.hiddenCamera}
      facing="front"
      mode="picture"
      animateShutter={false}
      mute={true}
      active={true}
      onCameraReady={onCameraReady}
      onMountError={onMountError}
      {...(cameraViewProps as any)}
    />
  );
});

export const HomeScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const petName = useAppStore((state) => state.settings.petName);
  const petType = useAppStore((state) => state.settings.petType);
  const isConnected = useAppStore((state) => state.isConnected);
  const hapticsEnabled = useAppStore((state) => state.settings.hapticsEnabled);
  const { cameraRef, startDetection, stopDetection, cameraViewProps } = useEmotionDetection();

  const [cameraPermission, setCameraPermission] = useState<'granted' | 'denied' | 'pending'>('pending');
  const [cameraReady, setCameraReady] = useState(false);
  const [displayedEmotion, setDisplayedEmotion] = useState<EmotionState>(
    () => useAppStore.getState().currentEmotion as EmotionState
  );

  const displayedEmotionRef = useRef(displayedEmotion);
  const lastUiSwapRef = useRef(0);
  const scaleAnim = useRef(new Animated.Value(0.92)).current;
  const glowAnim = useRef(new Animated.Value(0.6)).current;

  const emotionMeta = useMemo(
    () => EMOTION_COLORS[displayedEmotion.emotion] ?? EMOTION_COLORS.neutral,
    [displayedEmotion.emotion]
  );

  const streakSec = Math.round((displayedEmotion.emotionStreakSeconds ?? 0) % 60);
  const streakMin = Math.floor((displayedEmotion.emotionStreakSeconds ?? 0) / 60);
  const intensityLabel = INTENSITY_LABEL[displayedEmotion.emotionIntensity ?? 'mild'] ?? 'Leve';
  const qualityPct = Math.round((displayedEmotion.faceQualityScore ?? 0) * 100);

  const triggerHaptic = useCallback(async () => {
    if (!hapticsEnabled) return;
    try { await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch { /* */ }
  }, [hapticsEnabled]);

  useEffect(() => {
    Camera.requestCameraPermissionsAsync().then((r) =>
      setCameraPermission(r.granted ? 'granted' : 'denied')
    );
    Animated.spring(scaleAnim, { toValue: 1, friction: 7, tension: 90, useNativeDriver: true }).start();
    return () => stopDetection();
  }, []);

  useEffect(() => {
    if (cameraPermission === 'granted' && cameraReady) startDetection();
  }, [cameraPermission, cameraReady, startDetection]);

  // Glow pulse tied to emotion
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, { toValue: 1, duration: 3500, useNativeDriver: true }),
        Animated.timing(glowAnim, { toValue: 0.5, duration: 3500, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [displayedEmotion.emotion]);

  // Subscribe to store for emotion updates
  useEffect(() => {
    const unsub = useAppStore.subscribe((state, prev) => {
      const cur = state.currentEmotion as EmotionState;
      if (prev.currentEmotion === cur) return;
      const now = Date.now();
      const emotionChanged = cur.emotion !== displayedEmotionRef.current.emotion;
      const faceChanged = cur.faceDetected !== displayedEmotionRef.current.faceDetected;
      const significantConfidence = Math.abs(cur.confidence - displayedEmotionRef.current.confidence) >= 0.04;
      const streakChanged = Math.abs((cur.emotionStreakSeconds ?? 0) - (displayedEmotionRef.current.emotionStreakSeconds ?? 0)) >= 1;
      if ((emotionChanged || faceChanged || significantConfidence || streakChanged) &&
          now - lastUiSwapRef.current >= 350) {
        lastUiSwapRef.current = now;
        displayedEmotionRef.current = cur;
        setDisplayedEmotion(cur);
      }
    });
    return () => unsub();
  }, []);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      {cameraPermission === 'granted' && (
        <HiddenCamera
          cameraRef={cameraRef}
          onCameraReady={() => setCameraReady(true)}
          onMountError={() => setCameraReady(false)}
          cameraViewProps={cameraViewProps}
        />
      )}

      {/* Soft emotion-tinted background */}
      <LinearGradient
        colors={[emotionMeta.light, Colors.background, Colors.background]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 0.5 }}
      />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>

        {/* ── Top bar ── */}
        <View style={styles.topBar}>
          <View style={styles.topLeft}>
            <Text style={styles.petName}>{petName}</Text>
            <View style={styles.statusRow}>
              <View style={[styles.dot, { backgroundColor: isConnected ? Colors.success : Colors.textTertiary }]} />
              <Text style={styles.statusText}>
                {isConnected
                  ? displayedEmotion.faceDetected ? 'detectando emoções' : 'aguardando rosto...'
                  : 'conectando...'}
              </Text>
            </View>
          </View>
          <View style={styles.topRight}>
            <View style={styles.cameraStatus}>
              <MaterialCommunityIcons
                name={cameraReady && cameraPermission === 'granted' ? 'camera-outline' : 'camera-off-outline'}
                size={16}
                color={cameraReady && cameraPermission === 'granted' ? Colors.success : Colors.textTertiary}
              />
            </View>
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={() => { triggerHaptic(); navigation.navigate('Chat'); }}
            >
              <MaterialCommunityIcons name="chat-processing-outline" size={22} color={Colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={() => { triggerHaptic(); navigation.navigate('Settings'); }}
            >
              <MaterialCommunityIcons name="account-cog-outline" size={22} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Pet stage ── */}
        <View style={styles.petStage}>
          {/* Emotion glow */}
          <Animated.View
            style={[
              styles.glow,
              {
                backgroundColor: emotionMeta.bg,
                opacity: glowAnim.interpolate({ inputRange: [0.5, 1], outputRange: [0.08, 0.18] }),
                transform: [{ scale: glowAnim.interpolate({ inputRange: [0.5, 1], outputRange: [0.9, 1.12] }) }],
              },
            ]}
          />
          <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
            <VirtualPet
              emotion={displayedEmotion.emotion}
              petType={petType}
              size={PET_SIZE}
              animate
              faceDetected={displayedEmotion.faceDetected}
            />
          </Animated.View>
        </View>

        {/* ── KPI cards ── */}
        <View style={styles.kpiRow}>
          <View style={[styles.kpiCard, Shadow.sm]}>
            <MaterialCommunityIcons name="crosshairs-gps" size={12} color={emotionMeta.bg} />
            <Text style={styles.kpiValue}>
              {displayedEmotion.faceDetected ? `${Math.round(displayedEmotion.confidence * 100)}%` : '—'}
            </Text>
            <Text style={styles.kpiLabel}>Precisão</Text>
          </View>
          <View style={[styles.kpiCard, Shadow.sm]}>
            <MaterialCommunityIcons name="thermometer" size={12} color="#F59E0B" />
            <Text style={styles.kpiValue}>
              {displayedEmotion.faceDetected ? intensityLabel : '—'}
            </Text>
            <Text style={styles.kpiLabel}>Intensidade</Text>
          </View>
          <View style={[styles.kpiCard, Shadow.sm]}>
            <MaterialCommunityIcons name="signal" size={12} color="#10B981" />
            <Text style={styles.kpiValue}>
              {displayedEmotion.faceDetected ? `${qualityPct}%` : '—'}
            </Text>
            <Text style={styles.kpiLabel}>Qualidade</Text>
          </View>
          <View style={[styles.kpiCard, Shadow.sm]}>
            <MaterialCommunityIcons name="timer-outline" size={12} color="#3B82F6" />
            <Text style={styles.kpiValue}>
              {streakMin > 0 ? `${streakMin}m` : streakSec > 0 ? `${streakSec}s` : '—'}
            </Text>
            <Text style={styles.kpiLabel}>Duração</Text>
          </View>
        </View>

        {/* ── Emotion info ── */}
        <View style={styles.infoSection}>
          {displayedEmotion.faceDetected ? (
            <>
              {/* Emotion + confidence */}
              <View style={[styles.emotionPill, { backgroundColor: emotionMeta.light }]}>
                <MaterialCommunityIcons
                  name={emotionMeta.icon as any}
                  size={18}
                  color={emotionMeta.bg}
                />
                <Text style={[styles.emotionName, { color: emotionMeta.bg }]}>
                  {emotionMeta.label}
                </Text>
                <View style={styles.emotionSep} />
                <Text style={[styles.emotionConf, { color: emotionMeta.bg }]}>
                  {Math.round(displayedEmotion.confidence * 100)}%
                </Text>
              </View>

              {/* Support tip */}
              {displayedEmotion.supportTip ? (
                <View style={[styles.tipCard, Shadow.sm]}>
                  <Text style={styles.tipText}>{displayedEmotion.supportTip}</Text>
                </View>
              ) : displayedEmotion.message ? (
                <View style={[styles.tipCard, Shadow.sm]}>
                  <Text style={styles.tipText}>{displayedEmotion.message}</Text>
                </View>
              ) : null}
            </>
          ) : (
            <View style={styles.noFacePill}>
              <MaterialCommunityIcons name="face-recognition" size={16} color={Colors.textTertiary} />
              <Text style={styles.noFaceText}>Aponte a câmera para seu rosto</Text>
            </View>
          )}
        </View>

        {/* ── Quick actions ── */}
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={[styles.quickBtn, Shadow.sm]}
            onPress={() => { triggerHaptic(); navigation.navigate('Chat'); }}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={[Colors.primary, '#8B83FF']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.quickBtnInner}
            >
              <MaterialCommunityIcons name="chat-processing" size={20} color="#fff" />
              <Text style={styles.quickBtnText}>Conversar</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.quickBtn, Shadow.sm]}
            onPress={() => { triggerHaptic(); navigation.navigate('Tools'); }}
            activeOpacity={0.8}
          >
            <View style={styles.quickBtnSecondary}>
              <MaterialCommunityIcons name="puzzle-outline" size={20} color={Colors.textSecondary} />
              <Text style={styles.quickBtnSecText}>Ferramentas</Text>
            </View>
          </TouchableOpacity>
        </View>

      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  safe: { flex: 1 },
  hiddenCamera: { position: 'absolute', width: 1, height: 1, opacity: 0 },

  // Top bar
  topBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.xl, paddingTop: Spacing.sm, paddingBottom: Spacing.md,
  },
  topLeft: { gap: 2 },
  petName: { fontSize: Typography.xl, fontWeight: Typography.extrabold, color: Colors.textPrimary, letterSpacing: -0.5 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: Typography.xs, color: Colors.textTertiary },
  topRight: { flexDirection: 'row', gap: 8 },
  iconBtn: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center',
    ...Shadow.sm,
  },

  // Pet stage
  petStage: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    minHeight: height * 0.26,
  },
  glow: {
    position: 'absolute',
    width: PET_SIZE * 1.3,
    height: PET_SIZE * 1.3,
    borderRadius: PET_SIZE * 0.65,
  },

  // Info section
  infoSection: {
    alignItems: 'center', paddingHorizontal: Spacing.xl, gap: Spacing.sm,
    paddingBottom: Spacing.base,
  },
  emotionPill: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
  },
  emotionName: { fontSize: Typography.base, fontWeight: Typography.bold },
  emotionSep: { width: 1, height: 14, backgroundColor: 'rgba(0,0,0,0.12)' },
  emotionConf: { fontSize: Typography.sm, fontWeight: Typography.semibold },
  streakRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  streakText: { fontSize: Typography.xs, color: Colors.textTertiary },
  tipCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg,
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm,
    maxWidth: width - Spacing.xl * 2,
  },
  tipText: { fontSize: Typography.sm, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20 },
  noFacePill: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: Colors.surface, borderRadius: Radius.full,
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm, ...Shadow.sm,
  },
  noFaceText: { fontSize: Typography.sm, color: Colors.textTertiary },

  // Quick actions
  quickActions: {
    flexDirection: 'row', gap: Spacing.sm,
    paddingHorizontal: Spacing.xl, paddingBottom: Spacing.base,
  },
  quickBtn: { flex: 1, borderRadius: Radius.xl, overflow: 'hidden' },
  quickBtnInner: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: Spacing.md,
  },
  quickBtnText: { fontSize: Typography.base, fontWeight: Typography.semibold, color: '#fff' },
  quickBtnSecondary: {
    backgroundColor: Colors.surface,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: Spacing.md,
    borderRadius: Radius.xl,
  },
  quickBtnSecText: { fontSize: Typography.base, fontWeight: Typography.medium, color: Colors.textSecondary },

  // Camera status indicator
  cameraStatus: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: Colors.surface,
    alignItems: 'center', justifyContent: 'center',
    ...Shadow.sm,
  },

  // KPI row
  kpiRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.xl,
    gap: 8,
    paddingBottom: Spacing.sm,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    paddingVertical: 10,
    paddingHorizontal: 4,
    alignItems: 'center',
    gap: 2,
  },
  kpiValue: {
    fontSize: Typography.sm,
    fontWeight: Typography.extrabold,
    color: Colors.textPrimary,
    lineHeight: 18,
  },
  kpiLabel: {
    fontSize: 9,
    color: Colors.textTertiary,
    fontWeight: Typography.medium,
    textAlign: 'center',
  },
});
