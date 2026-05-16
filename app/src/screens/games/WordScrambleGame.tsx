import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Colors, Typography, Radius, Shadow } from '../../theme';

interface Props {
  onBack: () => void;
}

interface WordEntry {
  word: string;
  hint: string;
  emoji: string;
}

const WORD_BANK: WordEntry[] = [
  { word: 'ALEGRIA', hint: 'Sentimento de felicidade', emoji: '😊' },
  { word: 'CORAGEM', hint: 'Força para enfrentar desafios', emoji: '💪' },
  { word: 'CALMA', hint: 'Estado de tranquilidade', emoji: '🧘' },
  { word: 'AMOR', hint: 'Sentimento de carinho profundo', emoji: '❤️' },
  { word: 'ESPERANÇA', hint: 'Crença em algo melhor', emoji: '🌟' },
  { word: 'GRATIDÃO', hint: 'Reconhecer o que é bom', emoji: '🙏' },
  { word: 'EMPATIA', hint: 'Sentir o que o outro sente', emoji: '🤝' },
  { word: 'RESPEITO', hint: 'Consideração pelo próximo', emoji: '🌸' },
  { word: 'BONDADE', hint: 'Querer o bem dos outros', emoji: '💜' },
  { word: 'TERNURA', hint: 'Carinho suave e delicado', emoji: '🥰' },
  { word: 'CONFIANÇA', hint: 'Acreditar em si mesmo', emoji: '🦋' },
  { word: 'SERENIDADE', hint: 'Paz interior profunda', emoji: '🌙' },
  { word: 'HARMONIA', hint: 'Equilíbrio e paz', emoji: '🌈' },
  { word: 'FELICIDADE', hint: 'Estado pleno de alegria', emoji: '🎉' },
  { word: 'PACIÊNCIA', hint: 'Saber esperar com calma', emoji: '🐢' },
];

const shuffle = (word: string): string => {
  const arr = word.split('');
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  const result = arr.join('');
  // If shuffle returned the same word, swap first two
  if (result === word && word.length > 1) {
    return word[1] + word[0] + word.slice(2);
  }
  return result;
};

const pickWord = (exclude: string[]): WordEntry => {
  const available = WORD_BANK.filter((w) => !exclude.includes(w.word));
  const pool = available.length > 0 ? available : WORD_BANK;
  return pool[Math.floor(Math.random() * pool.length)];
};

export const WordScrambleGame: React.FC<Props> = ({ onBack }) => {
  const [usedWords, setUsedWords] = useState<string[]>([]);
  const [entry, setEntry] = useState<WordEntry>(() => pickWord([]));
  const [scrambled, setScrambled] = useState(() => shuffle(entry.word));
  const [guess, setGuess] = useState('');
  const [score, setScore] = useState(0);
  const [round, setRound] = useState(1);
  const [hintUsed, setHintUsed] = useState(false);
  const [showResult, setShowResult] = useState<'correct' | 'wrong' | null>(null);
  const [finished, setFinished] = useState(false);

  const shakeAnim = useRef(new Animated.Value(0)).current;
  const bounceAnim = useRef(new Animated.Value(1)).current;

  const MAX_ROUNDS = 8;

  const nextWord = useCallback(() => {
    if (round >= MAX_ROUNDS) {
      setFinished(true);
      return;
    }
    const newUsed = [...usedWords, entry.word];
    setUsedWords(newUsed);
    const next = pickWord(newUsed);
    setEntry(next);
    setScrambled(shuffle(next.word));
    setGuess('');
    setHintUsed(false);
    setShowResult(null);
    setRound((r) => r + 1);
  }, [round, usedWords, entry]);

  const checkGuess = () => {
    const clean = guess.trim().toUpperCase();
    if (clean === entry.word) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setScore((s) => s + (hintUsed ? 1 : 2));
      setShowResult('correct');
      Animated.sequence([
        Animated.timing(bounceAnim, { toValue: 1.15, duration: 120, useNativeDriver: true }),
        Animated.timing(bounceAnim, { toValue: 1, duration: 120, useNativeDriver: true }),
      ]).start();
      setTimeout(nextWord, 1200);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setShowResult('wrong');
      Animated.sequence([
        Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 6, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
      ]).start();
      setTimeout(() => setShowResult(null), 800);
    }
  };

  const revealHint = () => {
    setHintUsed(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const skipWord = () => {
    setShowResult(null);
    nextWord();
  };

  const restart = () => {
    setUsedWords([]);
    const next = pickWord([]);
    setEntry(next);
    setScrambled(shuffle(next.word));
    setGuess('');
    setScore(0);
    setRound(1);
    setHintUsed(false);
    setShowResult(null);
    setFinished(false);
  };

  // ── Finished screen ──────────────────────────────────────────────────────
  if (finished) {
    const maxScore = MAX_ROUNDS * 2;
    const pct = Math.round((score / maxScore) * 100);
    const msg =
      pct >= 80 ? 'Incrível! Vocabulário emocional nota 10! 🌟'
      : pct >= 50 ? 'Muito bom! Continue praticando! 🎉'
      : 'Bom começo! Cada palavra positiva importa 💜';

    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={24} color={Colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.title}>Resultado</Text>
        </View>
        <View style={styles.resultContainer}>
          <Text style={styles.resultEmoji}>🏆</Text>
          <Text style={styles.resultScore}>{score}/{maxScore}</Text>
          <Text style={styles.resultMsg}>{msg}</Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={restart}>
            <Text style={styles.primaryBtnText}>Jogar novamente</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryBtn} onPress={onBack}>
            <Text style={styles.secondaryBtnText}>Voltar</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ── Game screen ──────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Palavras Positivas</Text>
          <Text style={styles.headerSub}>
            Rodada {round}/{MAX_ROUNDS} • ⭐ {score}
          </Text>
        </View>
      </View>

      {/* Progress bar */}
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${(round / MAX_ROUNDS) * 100}%` }]} />
      </View>

      <View style={styles.content}>
        {/* Scrambled word */}
        <Animated.View style={[styles.scrambledCard, Shadow.md, { transform: [{ scale: bounceAnim }] }]}>
          <Text style={styles.scrambledEmoji}>{entry.emoji}</Text>
          <Text style={styles.scrambledText}>{scrambled}</Text>
          <Text style={styles.scrambledHint}>
            {hintUsed ? `Dica: ${entry.hint}` : `${entry.word.length} letras`}
          </Text>
        </Animated.View>

        {/* Input */}
        <Animated.View style={[styles.inputRow, { transform: [{ translateX: shakeAnim }] }]}>
          <TextInput
            style={[
              styles.input,
              showResult === 'correct' && styles.inputCorrect,
              showResult === 'wrong' && styles.inputWrong,
            ]}
            value={guess}
            onChangeText={setGuess}
            placeholder="Digite a palavra..."
            placeholderTextColor={Colors.textTertiary}
            autoCapitalize="characters"
            autoCorrect={false}
            onSubmitEditing={checkGuess}
            returnKeyType="done"
          />
        </Animated.View>

        {showResult === 'correct' && (
          <Text style={styles.feedbackCorrect}>Acertou! {entry.emoji}</Text>
        )}
        {showResult === 'wrong' && (
          <Text style={styles.feedbackWrong}>Tente novamente!</Text>
        )}

        {/* Action buttons */}
        <View style={styles.btnRow}>
          {!hintUsed && (
            <TouchableOpacity style={styles.hintBtn} onPress={revealHint}>
              <MaterialCommunityIcons name="lightbulb-on-outline" size={18} color={Colors.primary} />
              <Text style={styles.hintBtnText}>Dica</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.skipBtn} onPress={skipWord}>
            <MaterialCommunityIcons name="skip-next" size={18} color={Colors.textSecondary} />
            <Text style={styles.skipBtnText}>Pular</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.checkBtn} onPress={checkGuess}>
            <Text style={styles.checkBtnText}>Verificar</Text>
          </TouchableOpacity>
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
  progressBar: {
    height: 4, backgroundColor: Colors.border, marginHorizontal: 20, borderRadius: 2, marginBottom: 24,
  },
  progressFill: { height: '100%', backgroundColor: Colors.primary, borderRadius: 2 },
  content: { flex: 1, paddingHorizontal: 20, alignItems: 'center' },
  scrambledCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.xxl, padding: 28,
    alignItems: 'center', width: '100%', marginBottom: 24,
  },
  scrambledEmoji: { fontSize: 48, marginBottom: 12 },
  scrambledText: {
    fontSize: 32, fontWeight: Typography.extrabold, color: Colors.primary,
    letterSpacing: 8, textAlign: 'center',
  },
  scrambledHint: {
    fontSize: Typography.sm, color: Colors.textSecondary, marginTop: 12, textAlign: 'center',
  },
  inputRow: { width: '100%', marginBottom: 12 },
  input: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: 16,
    fontSize: Typography.lg, fontWeight: Typography.semibold, color: Colors.textPrimary,
    textAlign: 'center', borderWidth: 2, borderColor: Colors.border, letterSpacing: 4,
  },
  inputCorrect: { borderColor: Colors.success, backgroundColor: Colors.success + '10' },
  inputWrong: { borderColor: Colors.error, backgroundColor: Colors.error + '10' },
  feedbackCorrect: {
    fontSize: Typography.md, fontWeight: Typography.bold, color: Colors.success, marginBottom: 12,
  },
  feedbackWrong: {
    fontSize: Typography.md, fontWeight: Typography.bold, color: Colors.error, marginBottom: 12,
  },
  btnRow: { flexDirection: 'row', gap: 12, marginTop: 8 },
  hintBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: Colors.primaryLight, paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: Radius.full,
  },
  hintBtnText: { fontSize: Typography.base, fontWeight: Typography.semibold, color: Colors.primary },
  skipBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: Colors.surface, paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: Radius.full, borderWidth: 1.5, borderColor: Colors.border,
  },
  skipBtnText: { fontSize: Typography.base, fontWeight: Typography.semibold, color: Colors.textSecondary },
  checkBtn: {
    backgroundColor: Colors.primary, paddingHorizontal: 24, paddingVertical: 10,
    borderRadius: Radius.full,
  },
  checkBtnText: { fontSize: Typography.base, fontWeight: Typography.bold, color: '#fff' },
  // Result
  resultContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  resultEmoji: { fontSize: 64, marginBottom: 16 },
  resultScore: {
    fontSize: Typography.xxxl, fontWeight: Typography.extrabold, color: Colors.primary, marginBottom: 8,
  },
  resultMsg: {
    fontSize: Typography.md, color: Colors.textSecondary, textAlign: 'center', marginBottom: 32,
  },
  primaryBtn: {
    backgroundColor: Colors.primary, borderRadius: Radius.full,
    paddingVertical: 14, width: '100%', alignItems: 'center', marginBottom: 10,
  },
  primaryBtnText: { color: '#fff', fontSize: Typography.base, fontWeight: Typography.bold },
  secondaryBtn: {
    borderRadius: Radius.full, paddingVertical: 14, width: '100%',
    alignItems: 'center', borderWidth: 1.5, borderColor: Colors.border,
  },
  secondaryBtnText: { color: Colors.textSecondary, fontSize: Typography.base, fontWeight: Typography.semibold },
});
