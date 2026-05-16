import React, { useState, useRef, useCallback } from 'react';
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

const EMOJIS = ['🐶', '🐱', '🐰', '🐻', '🦊', '🐼', '🦉', '🐧'];

interface Card {
  id: number;
  emoji: string;
  flipped: boolean;
  matched: boolean;
}

const shuffle = <T,>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const buildDeck = (): Card[] =>
  shuffle(
    [...EMOJIS, ...EMOJIS].map((emoji, i) => ({
      id: i,
      emoji,
      flipped: false,
      matched: false,
    })),
  );

const CARD_GAP = 10;
const GRID_COLS = 4;
const SCREEN_W = Dimensions.get('window').width;
const CARD_SIZE = (SCREEN_W - 40 - CARD_GAP * (GRID_COLS - 1)) / GRID_COLS;

export const MemoryGame: React.FC<Props> = ({ onBack }) => {
  const [cards, setCards] = useState<Card[]>(buildDeck);
  const [selected, setSelected] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [matchCount, setMatchCount] = useState(0);
  const [locked, setLocked] = useState(false);

  const flipAnims = useRef<Animated.Value[]>(
    Array.from({ length: 16 }, () => new Animated.Value(0)),
  ).current;

  const isComplete = matchCount === EMOJIS.length;

  const flipCard = useCallback(
    (index: number) => {
      Animated.timing(flipAnims[index], {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }).start();
    },
    [flipAnims],
  );

  const unflipCard = useCallback(
    (index: number) => {
      Animated.timing(flipAnims[index], {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }).start();
    },
    [flipAnims],
  );

  const handlePress = useCallback(
    (index: number) => {
      if (locked) return;
      const card = cards[index];
      if (card.flipped || card.matched) return;

      flipCard(index);
      const next = cards.map((c, i) =>
        i === index ? { ...c, flipped: true } : c,
      );
      setCards(next);
      const newSelected = [...selected, index];
      setSelected(newSelected);

      if (newSelected.length === 2) {
        setMoves((m) => m + 1);
        setLocked(true);
        const [a, b] = newSelected;

        if (next[a].emoji === next[b].emoji) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setCards((prev) =>
            prev.map((c, i) =>
              i === a || i === b ? { ...c, matched: true } : c,
            ),
          );
          setMatchCount((m) => m + 1);
          setSelected([]);
          setLocked(false);
        } else {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setTimeout(() => {
            unflipCard(a);
            unflipCard(b);
            setCards((prev) =>
              prev.map((c, i) =>
                i === a || i === b ? { ...c, flipped: false } : c,
              ),
            );
            setSelected([]);
            setLocked(false);
          }, 800);
        }
      }
    },
    [cards, selected, locked, flipCard, unflipCard],
  );

  const restart = () => {
    flipAnims.forEach((a) => a.setValue(0));
    setCards(buildDeck());
    setSelected([]);
    setMoves(0);
    setMatchCount(0);
    setLocked(false);
  };

  const getStars = () => {
    if (moves <= 10) return 3;
    if (moves <= 16) return 2;
    return 1;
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
          <Text style={styles.title}>Jogo da Memória</Text>
          <View style={styles.scoreRow}>
            <Text style={styles.scoreLabel}>Jogadas: {moves}</Text>
            <Text style={styles.scoreLabel}>
              Pares: {matchCount}/{EMOJIS.length}
            </Text>
          </View>
        </View>
        <TouchableOpacity onPress={restart} style={styles.restartHeaderBtn}>
          <MaterialCommunityIcons
            name="refresh"
            size={20}
            color={Colors.textSecondary}
          />
        </TouchableOpacity>
      </View>

      {/* Grid */}
      <View style={styles.grid}>
        {cards.map((card, index) => {
          const backOpacity = flipAnims[index].interpolate({
            inputRange: [0, 0.5, 0.5, 1],
            outputRange: [1, 1, 0, 0],
          });
          const frontOpacity = flipAnims[index].interpolate({
            inputRange: [0, 0.5, 0.5, 1],
            outputRange: [0, 0, 1, 1],
          });
          const rotateY = flipAnims[index].interpolate({
            inputRange: [0, 1],
            outputRange: ['0deg', '180deg'],
          });

          return (
            <TouchableOpacity
              key={card.id}
              activeOpacity={0.8}
              onPress={() => handlePress(index)}
              disabled={card.matched}
            >
              <Animated.View
                style={[
                  styles.cardOuter,
                  card.matched && styles.cardMatched,
                  { transform: [{ perspective: 800 }, { rotateY }] },
                ]}
              >
                {/* Back */}
                <Animated.View
                  style={[styles.card, styles.cardBack, { opacity: backOpacity }]}
                >
                  <MaterialCommunityIcons
                    name="help-circle-outline"
                    size={28}
                    color={Colors.primary}
                  />
                </Animated.View>
                {/* Front */}
                <Animated.View
                  style={[styles.card, styles.cardFront, { opacity: frontOpacity }]}
                >
                  <Text style={styles.emoji}>{card.emoji}</Text>
                </Animated.View>
              </Animated.View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Completion overlay */}
      {isComplete && (
        <View style={styles.overlay}>
          <View style={[styles.completeCard, Shadow.lg]}>
            <Text style={styles.completeTitle}>Parabéns! 🎉</Text>
            <View style={styles.starsRow}>
              {[1, 2, 3].map((s) => (
                <MaterialCommunityIcons
                  key={s}
                  name={s <= getStars() ? 'star' : 'star-outline'}
                  size={36}
                  color={s <= getStars() ? Colors.happy : Colors.border}
                />
              ))}
            </View>
            <Text style={styles.completeText}>
              Você completou em {moves} jogadas!
            </Text>
            <TouchableOpacity style={styles.restartBtn} onPress={restart}>
              <Text style={styles.restartBtnText}>Jogar novamente</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.backBtnSecondary}
              onPress={onBack}
            >
              <Text style={styles.backBtnSecondaryText}>Voltar</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 8,
  },
  backBtn: { padding: 8, marginLeft: -8 },
  restartHeaderBtn: { padding: 8 },
  title: {
    fontSize: Typography.xl,
    fontWeight: Typography.bold,
    color: Colors.textPrimary,
  },
  scoreRow: { flexDirection: 'row', gap: 16, marginTop: 4 },
  scoreLabel: {
    fontSize: Typography.sm,
    color: Colors.textSecondary,
    fontWeight: Typography.medium,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    gap: CARD_GAP,
    justifyContent: 'center',
  },
  cardOuter: {
    width: CARD_SIZE,
    height: CARD_SIZE,
    borderRadius: Radius.md,
  },
  cardMatched: { opacity: 0.45 },
  card: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.md,
    backfaceVisibility: 'hidden',
  },
  cardBack: {
    backgroundColor: Colors.primaryLight,
    borderWidth: 2,
    borderColor: Colors.primary + '30',
  },
  cardFront: {
    backgroundColor: Colors.surface,
    ...Shadow.sm,
  },
  emoji: { fontSize: 34 },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  completeCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xxl,
    padding: 32,
    alignItems: 'center',
    width: '80%',
  },
  completeTitle: {
    fontSize: Typography.xxl,
    fontWeight: Typography.bold,
    color: Colors.textPrimary,
    marginBottom: 12,
  },
  starsRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  completeText: {
    fontSize: Typography.base,
    color: Colors.textSecondary,
    marginBottom: 20,
    textAlign: 'center',
  },
  restartBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: Radius.full,
    width: '100%',
    alignItems: 'center',
    marginBottom: 10,
  },
  restartBtnText: {
    color: '#fff',
    fontSize: Typography.base,
    fontWeight: Typography.bold,
  },
  backBtnSecondary: {
    paddingVertical: 10,
  },
  backBtnSecondaryText: {
    color: Colors.textSecondary,
    fontSize: Typography.base,
    fontWeight: Typography.semibold,
  },
});
