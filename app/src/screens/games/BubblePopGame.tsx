import React, { useState, useEffect, useRef, useCallback } from 'react';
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
import { Colors, Typography, Radius } from '../../theme';

interface Props {
  onBack: () => void;
}

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

const BUBBLE_COLORS = [
  Colors.happy,
  Colors.sad,
  Colors.anxious,
  Colors.surprised,
  Colors.disgusted,
  Colors.primary,
  '#FFB3BA',
  '#BAFFC9',
  '#BAE1FF',
  '#E8BAFF',
  '#FFFBA0',
];

const BUBBLE_EMOJIS = [
  '🌸', '✨', '🦋', '🌈', '💜', '🌺',
  '⭐', '🍀', '🎈', '💫', '🌼', '🫧',
];

interface Bubble {
  id: number;
  x: number;
  size: number;
  color: string;
  emoji: string;
  translateY: Animated.Value;
  scaleAnim: Animated.Value;
  popped: boolean;
}

let bubbleIdCounter = 0;

export const BubblePopGame: React.FC<Props> = ({ onBack }) => {
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const spawnBubble = useCallback(() => {
    const size = 48 + Math.random() * 36;
    const bubble: Bubble = {
      id: ++bubbleIdCounter,
      x: Math.random() * (SCREEN_W - size - 20) + 10,
      size,
      color: BUBBLE_COLORS[Math.floor(Math.random() * BUBBLE_COLORS.length)],
      emoji: BUBBLE_EMOJIS[Math.floor(Math.random() * BUBBLE_EMOJIS.length)],
      translateY: new Animated.Value(0),
      scaleAnim: new Animated.Value(1),
      popped: false,
    };

    setBubbles((prev) => {
      const active = prev.filter((b) => !b.popped);
      return [...active.slice(-14), bubble]; // max 15
    });

    const duration = 5000 + Math.random() * 4000;
    Animated.timing(bubble.translateY, {
      toValue: 1,
      duration,
      useNativeDriver: true,
    }).start(() => {
      setBubbles((prev) => prev.filter((b) => b.id !== bubble.id));
    });
  }, []);

  useEffect(() => {
    // Spawn initial bubbles staggered
    for (let i = 0; i < 5; i++) {
      setTimeout(spawnBubble, i * 200);
    }
    timerRef.current = setInterval(spawnBubble, 900);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [spawnBubble]);

  const popBubble = useCallback((bubble: Bubble) => {
    if (bubble.popped) return;
    bubble.popped = true;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    setScore((s) => {
      const next = s + 1;
      setBestScore((prev) => Math.max(prev, next));
      return next;
    });

    Animated.timing(bubble.scaleAnim, {
      toValue: 2.5,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setBubbles((prev) => prev.filter((b) => b.id !== bubble.id));
    });
  }, []);

  const resetGame = () => {
    setScore(0);
    setBubbles([]);
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <MaterialCommunityIcons
            name="arrow-left"
            size={24}
            color={Colors.textPrimary}
          />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Bolhas de Calma</Text>
          <Text style={styles.subtitle}>
            Toque nas bolhas para estourá-las 🫧
          </Text>
        </View>
      </View>

      {/* Score bar */}
      <View style={styles.scoreBar}>
        <View style={styles.scoreBadge}>
          <Text style={styles.scoreLabel}>🫧 {score}</Text>
        </View>
        <View style={styles.scoreBadge}>
          <Text style={styles.scoreLabel}>⭐ {bestScore}</Text>
        </View>
        <TouchableOpacity onPress={resetGame} style={styles.resetBtn}>
          <MaterialCommunityIcons
            name="refresh"
            size={18}
            color={Colors.textSecondary}
          />
        </TouchableOpacity>
      </View>

      {/* Bubbles arena */}
      <View style={styles.arena} pointerEvents="box-none">
        {bubbles.map((bubble) => {
          const translateY = bubble.translateY.interpolate({
            inputRange: [0, 1],
            outputRange: [SCREEN_H * 0.55, -bubble.size - 20],
          });
          const opacity = bubble.scaleAnim.interpolate({
            inputRange: [1, 2.5],
            outputRange: [1, 0],
          });

          return (
            <Animated.View
              key={bubble.id}
              style={[
                styles.bubble,
                {
                  left: bubble.x,
                  width: bubble.size,
                  height: bubble.size,
                  borderRadius: bubble.size / 2,
                  backgroundColor: bubble.color + '30',
                  borderColor: bubble.color + '60',
                  transform: [{ translateY }, { scale: bubble.scaleAnim }],
                  opacity,
                },
              ]}
            >
              <TouchableOpacity
                style={styles.bubbleTouchable}
                onPress={() => popBubble(bubble)}
                activeOpacity={0.7}
              >
                <Text style={{ fontSize: bubble.size * 0.45, textAlign: 'center' }}>
                  {bubble.emoji}
                </Text>
              </TouchableOpacity>
            </Animated.View>
          );
        })}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 8,
    gap: 8,
  },
  backBtn: { padding: 8, marginLeft: -8 },
  title: {
    fontSize: Typography.xl,
    fontWeight: Typography.bold,
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: Typography.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  scoreBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    gap: 12,
    paddingBottom: 8,
  },
  scoreBadge: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  scoreLabel: {
    fontSize: Typography.base,
    fontWeight: Typography.semibold,
    color: Colors.textPrimary,
  },
  resetBtn: { marginLeft: 'auto', padding: 6 },
  arena: { flex: 1, overflow: 'hidden' },
  bubble: {
    position: 'absolute',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubbleTouchable: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
