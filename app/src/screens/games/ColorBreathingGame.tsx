import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Colors, Typography, Radius, Shadow } from '../../theme';

interface Props {
  onBack: () => void;
}

const { width: SCREEN_W } = Dimensions.get('window');
const ORB_SIZE = SCREEN_W * 0.55;

const PATTERNS = [
  { name: 'Calma', inhale: 4, hold1: 4, exhale: 4, hold2: 4, color1: '#A78BFA', color2: '#6C63FF', emoji: '🌙' },
  { name: 'Relaxar', inhale: 4, hold1: 7, exhale: 8, hold2: 0, color1: '#74B9FF', color2: '#0984E3', emoji: '🌊' },
  { name: 'Energia', inhale: 6, hold1: 0, exhale: 6, hold2: 0, color1: '#FFD166', color2: '#FDCB6E', emoji: '☀️' },
  { name: 'Foco', inhale: 5, hold1: 5, exhale: 5, hold2: 5, color1: '#55EFC4', color2: '#00B894', emoji: '🍃' },
];

type Phase = 'idle' | 'inhale' | 'hold1' | 'exhale' | 'hold2';

const PHASE_LABEL: Record<Phase, string> = {
  idle: 'Toque para começar',
  inhale: 'Inspire...',
  hold1: 'Segure...',
  exhale: 'Expire...',
  hold2: 'Segure...',
};

export const ColorBreathingGame: React.FC<Props> = ({ onBack }) => {
  const [patternIdx, setPatternIdx] = useState(0);
  const [phase, setPhase] = useState<Phase>('idle');
  const [running, setRunning] = useState(false);
  const [cycles, setCycles] = useState(0);
  const [countdown, setCountdown] = useState(0);

  const scaleAnim = useRef(new Animated.Value(0.6)).current;
  const opacityAnim = useRef(new Animated.Value(0.5)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const phaseRef = useRef<Phase>('idle');
  const runningRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const pattern = PATTERNS[patternIdx];

  const clearTimers = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (countdownRef.current) clearInterval(countdownRef.current);
  };

  useEffect(() => () => clearTimers(), []);

  const animatePhase = (p: Phase, durationSec: number, onDone: () => void) => {
    phaseRef.current = p;
    setPhase(p);
    setCountdown(durationSec);

    const target = p === 'inhale' ? { scale: 1.0, opacity: 1.0, glow: 1 }
      : p === 'exhale' ? { scale: 0.6, opacity: 0.5, glow: 0 }
      : { scale: scaleAnim.__getValue?.() ?? 0.8, opacity: opacityAnim.__getValue?.() ?? 0.7, glow: glowAnim.__getValue?.() ?? 0.5 };

    Animated.parallel([
      Animated.timing(scaleAnim, { toValue: target.scale, duration: durationSec * 1000, useNativeDriver: true }),
      Animated.timing(opacityAnim, { toValue: target.opacity, duration: durationSec * 1000, useNativeDriver: true }),
      Animated.timing(glowAnim, { toValue: target.glow, duration: durationSec * 1000, useNativeDriver: true }),
    ]).start();

    countdownRef.current = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          if (countdownRef.current) clearInterval(countdownRef.current);
          return 0;
        }
        return c - 1;
      });
    }, 1000);

    timerRef.current = setTimeout(() => {
      if (countdownRef.current) clearInterval(countdownRef.current);
      if (runningRef.current) onDone();
    }, durationSec * 1000);
  };

  const runCycle = () => {
    if (!runningRef.current) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const doHold1 = () => {
      if (!runningRef.current) return;
      if (pattern.hold1 > 0) {
        animatePhase('hold1', pattern.hold1, doExhale);
      } else {
        doExhale();
      }
    };

    const doExhale = () => {
      if (!runningRef.current) return;
      animatePhase('exhale', pattern.exhale, doHold2);
    };

    const doHold2 = () => {
      if (!runningRef.current) return;
      if (pattern.hold2 > 0) {
        animatePhase('hold2', pattern.hold2, finishCycle);
      } else {
        finishCycle();
      }
    };

    const finishCycle = () => {
      if (!runningRef.current) return;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setCycles((c) => c + 1);
      runCycle();
    };

    animatePhase('inhale', pattern.inhale, doHold1);
  };

  const toggleRunning = () => {
    if (running) {
      clearTimers();
      runningRef.current = false;
      setRunning(false);
      setPhase('idle');
      setCountdown(0);
      Animated.parallel([
        Animated.timing(scaleAnim, { toValue: 0.6, duration: 400, useNativeDriver: true }),
        Animated.timing(opacityAnim, { toValue: 0.5, duration: 400, useNativeDriver: true }),
      ]).start();
    } else {
      runningRef.current = true;
      setRunning(true);
      setCycles(0);
      runCycle();
    }
  };

  const selectPattern = (idx: number) => {
    if (running) {
      clearTimers();
      runningRef.current = false;
      setRunning(false);
      setPhase('idle');
    }
    setPatternIdx(idx);
    setCycles(0);
    setCountdown(0);
    scaleAnim.setValue(0.6);
    opacityAnim.setValue(0.5);
  };

  const ringScale = glowAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.35] });
  const ringOpacity = glowAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.2] });

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Respiração Colorida</Text>
          <Text style={styles.headerSub}>Siga o orbe e respire junto 🌈</Text>
        </View>
      </View>

      {/* Pattern selector */}
      <View style={styles.patternRow}>
        {PATTERNS.map((p, i) => (
          <TouchableOpacity
            key={p.name}
            style={[styles.patternChip, i === patternIdx && { backgroundColor: pattern.color1 + '25', borderColor: pattern.color1 }]}
            onPress={() => selectPattern(i)}
          >
            <Text style={[styles.patternChipText, i === patternIdx && { color: pattern.color1 }]}>
              {p.emoji} {p.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Orb */}
      <View style={styles.orbContainer}>
        {/* Glow ring */}
        <Animated.View style={[
          styles.glowRing,
          { backgroundColor: pattern.color1 + '20', transform: [{ scale: ringScale }], opacity: ringOpacity },
        ]} />

        <TouchableOpacity activeOpacity={0.9} onPress={toggleRunning}>
          <Animated.View style={[
            styles.orb,
            { backgroundColor: pattern.color1, transform: [{ scale: scaleAnim }], opacity: opacityAnim },
          ]}>
            <Text style={styles.phaseLabel}>
              {PHASE_LABEL[phase]}
            </Text>
            {countdown > 0 && (
              <Text style={styles.countdown}>{countdown}</Text>
            )}
            {phase === 'idle' && (
              <MaterialCommunityIcons
                name={running ? 'pause' : 'play'}
                size={32}
                color="rgba(255,255,255,0.8)"
                style={{ marginTop: 8 }}
              />
            )}
          </Animated.View>
        </TouchableOpacity>
      </View>

      {/* Info */}
      <View style={styles.infoRow}>
        <View style={[styles.infoBadge, Shadow.sm]}>
          <Text style={styles.infoEmoji}>🔄</Text>
          <Text style={styles.infoValue}>{cycles}</Text>
          <Text style={styles.infoLabel}>ciclos</Text>
        </View>
        <View style={[styles.infoBadge, Shadow.sm]}>
          <Text style={styles.infoEmoji}>{pattern.emoji}</Text>
          <Text style={styles.infoValue}>
            {pattern.inhale}-{pattern.hold1}-{pattern.exhale}-{pattern.hold2}
          </Text>
          <Text style={styles.infoLabel}>padrão</Text>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 8, gap: 8,
  },
  backBtn: { padding: 8, marginLeft: -8 },
  title: { fontSize: Typography.xl, fontWeight: Typography.bold, color: Colors.textPrimary },
  headerSub: { fontSize: Typography.sm, color: Colors.textSecondary, marginTop: 2 },
  patternRow: {
    flexDirection: 'row', paddingHorizontal: 20, gap: 8, marginBottom: 8,
  },
  patternChip: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: Radius.full,
    borderWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.surface,
  },
  patternChipText: { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.textSecondary },
  orbContainer: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
  },
  glowRing: {
    position: 'absolute', width: ORB_SIZE * 1.5, height: ORB_SIZE * 1.5, borderRadius: ORB_SIZE * 0.75,
  },
  orb: {
    width: ORB_SIZE, height: ORB_SIZE, borderRadius: ORB_SIZE / 2,
    alignItems: 'center', justifyContent: 'center',
  },
  phaseLabel: {
    fontSize: Typography.lg, fontWeight: Typography.bold, color: '#fff', textAlign: 'center',
  },
  countdown: {
    fontSize: Typography.xxxl, fontWeight: Typography.extrabold, color: '#fff', marginTop: 4,
  },
  infoRow: {
    flexDirection: 'row', justifyContent: 'center', gap: 16, paddingBottom: 24,
  },
  infoBadge: {
    backgroundColor: Colors.surface, borderRadius: Radius.xl, paddingHorizontal: 20,
    paddingVertical: 12, alignItems: 'center', minWidth: 100,
  },
  infoEmoji: { fontSize: 20, marginBottom: 4 },
  infoValue: { fontSize: Typography.md, fontWeight: Typography.bold, color: Colors.textPrimary },
  infoLabel: { fontSize: Typography.xs, color: Colors.textTertiary, marginTop: 2 },
});
