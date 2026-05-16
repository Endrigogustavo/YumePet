import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Colors, Typography, Radius, Shadow } from '../../theme';

interface Props {
  onBack: () => void;
}

interface Question {
  question: string;
  options: string[];
  correct: number;
  explanation: string;
}

const QUESTIONS: Question[] = [
  {
    question:
      'Qual parte do cérebro é mais associada ao processamento de emoções?',
    options: ['Cerebelo', 'Amígdala', 'Hipocampo', 'Córtex visual'],
    correct: 1,
    explanation:
      'A amígdala é a principal responsável por processar emoções como medo e prazer.',
  },
  {
    question: 'Qual emoção básica nos ajuda a nos proteger de perigos?',
    options: ['Tristeza', 'Alegria', 'Medo', 'Surpresa'],
    correct: 2,
    explanation:
      'O medo é uma emoção de proteção que nos prepara para lutar ou fugir. 🛡️',
  },
  {
    question: 'O que acontece no corpo quando sentimos alegria?',
    options: [
      'O coração desacelera',
      'Liberamos cortisol',
      'Liberamos endorfina e dopamina',
      'A pressão arterial sobe muito',
    ],
    correct: 2,
    explanation:
      'Alegria libera endorfinas e dopamina, os "hormônios da felicidade"! 😊',
  },
  {
    question:
      'Quantas emoções básicas universais existem segundo Paul Ekman?',
    options: ['4', '6', '8', '12'],
    correct: 1,
    explanation:
      'Ekman identificou 6: alegria, tristeza, medo, raiva, nojo e surpresa.',
  },
  {
    question: 'Qual técnica de respiração ajuda a acalmar a ansiedade?',
    options: [
      'Respirar rápido e curto',
      'Prender a respiração por 1 min',
      'Respiração 4-7-8 (inspira, segura, expira)',
      'Respirar apenas pela boca',
    ],
    correct: 2,
    explanation:
      'A técnica 4-7-8 ativa o sistema nervoso parassimpático e acalma o corpo. 🧘',
  },
  {
    question: 'O que é "inteligência emocional"?',
    options: [
      'Ser muito inteligente e não sentir nada',
      'Capacidade de reconhecer e gerenciar emoções',
      'Nunca ficar triste ou com raiva',
      'Saber esconder os sentimentos',
    ],
    correct: 1,
    explanation:
      'Inteligência emocional é saber identificar, entender e gerenciar suas emoções e as dos outros. 💡',
  },
  {
    question: 'Chorar quando está triste é:',
    options: [
      'Um sinal de fraqueza',
      'Algo que devemos evitar',
      'Uma resposta saudável e natural',
      'Prejudicial à saúde',
    ],
    correct: 2,
    explanation:
      'Chorar libera toxinas do estresse e ajuda o corpo a se regular. É totalmente saudável! 💙',
  },
  {
    question: 'Qual desses é um bom hábito para a saúde emocional?',
    options: [
      'Ignorar sentimentos difíceis',
      'Ficar sozinho o tempo todo',
      'Escrever sobre seus sentimentos',
      'Nunca pedir ajuda',
    ],
    correct: 2,
    explanation:
      'Escrever sobre sentimentos (journaling) ajuda a processar e entender emoções. ✍️',
  },
];

const PET_REACTIONS = [
  { minScore: 7, emoji: '🌟', message: 'Incrível! Você é um mestre das emoções!' },
  { minScore: 5, emoji: '🎉', message: 'Muito bem! Você sabe bastante sobre emoções!' },
  { minScore: 3, emoji: '💜', message: 'Bom trabalho! Continue aprendendo!' },
  { minScore: 0, emoji: '🤗', message: 'Não desanime! Cada dia aprendemos mais!' },
];

export const EmotionQuizGame: React.FC<Props> = ({ onBack }) => {
  const [currentQ, setCurrentQ] = useState(0);
  const [score, setScore] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [finished, setFinished] = useState(false);

  const question = QUESTIONS[currentQ];

  const handleOption = useCallback(
    (index: number) => {
      if (selectedOption !== null) return;
      setSelectedOption(index);
      setShowExplanation(true);

      if (index === question.correct) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setScore((s) => s + 1);
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    },
    [selectedOption, question],
  );

  const nextQuestion = () => {
    if (currentQ + 1 >= QUESTIONS.length) {
      setFinished(true);
    } else {
      setCurrentQ((q) => q + 1);
      setSelectedOption(null);
      setShowExplanation(false);
    }
  };

  const restart = () => {
    setCurrentQ(0);
    setScore(0);
    setSelectedOption(null);
    setShowExplanation(false);
    setFinished(false);
  };

  const reaction =
    PET_REACTIONS.find((r) => score >= r.minScore) ||
    PET_REACTIONS[PET_REACTIONS.length - 1];

  // ── Result screen ────────────────────────────────────────────────────────
  if (finished) {
    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.backBtn}>
            <MaterialCommunityIcons
              name="arrow-left"
              size={24}
              color={Colors.textPrimary}
            />
          </TouchableOpacity>
          <Text style={styles.title}>Resultado</Text>
        </View>

        <View style={styles.resultContainer}>
          <Text style={styles.resultEmoji}>{reaction.emoji}</Text>
          <Text style={styles.resultScore}>
            {score}/{QUESTIONS.length}
          </Text>
          <Text style={styles.resultMessage}>{reaction.message}</Text>

          <View style={styles.resultActions}>
            <TouchableOpacity style={styles.primaryBtn} onPress={restart}>
              <Text style={styles.primaryBtnText}>Jogar novamente</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryBtn} onPress={onBack}>
              <Text style={styles.secondaryBtnText}>Voltar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // ── Quiz screen ──────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <MaterialCommunityIcons
            name="arrow-left"
            size={24}
            color={Colors.textPrimary}
          />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Quiz dos Sentimentos</Text>
          <Text style={styles.progress}>
            Pergunta {currentQ + 1} de {QUESTIONS.length} • ⭐ {score}
          </Text>
        </View>
      </View>

      {/* Progress bar */}
      <View style={styles.progressBar}>
        <View
          style={[
            styles.progressFill,
            { width: `${((currentQ + 1) / QUESTIONS.length) * 100}%` },
          ]}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.questionCard, Shadow.sm]}>
          <Text style={styles.questionText}>{question.question}</Text>
        </View>

        {question.options.map((option, i) => {
          const isSelected = selectedOption === i;
          const isCorrect = i === question.correct;

          let cardStyle: any[] = [styles.option];
          let labelStyle: any[] = [styles.optionText];

          if (showExplanation) {
            if (isCorrect) {
              cardStyle.push(styles.optionCorrect);
              labelStyle.push(styles.optionTextCorrect);
            } else if (isSelected) {
              cardStyle.push(styles.optionWrong);
              labelStyle.push(styles.optionTextWrong);
            }
          }

          return (
            <TouchableOpacity
              key={i}
              style={cardStyle}
              onPress={() => handleOption(i)}
              disabled={showExplanation}
              activeOpacity={0.7}
            >
              <Text style={labelStyle}>{option}</Text>
              {showExplanation && isCorrect && (
                <MaterialCommunityIcons
                  name="check-circle"
                  size={20}
                  color={Colors.success}
                />
              )}
              {showExplanation && isSelected && !isCorrect && (
                <MaterialCommunityIcons
                  name="close-circle"
                  size={20}
                  color={Colors.error}
                />
              )}
            </TouchableOpacity>
          );
        })}

        {showExplanation && (
          <View style={styles.explanationCard}>
            <Text style={styles.explanationText}>
              {question.explanation}
            </Text>
            <TouchableOpacity style={styles.nextBtn} onPress={nextQuestion}>
              <Text style={styles.nextBtnText}>
                {currentQ + 1 >= QUESTIONS.length
                  ? 'Ver resultado'
                  : 'Próxima'}
              </Text>
              <MaterialCommunityIcons
                name="arrow-right"
                size={18}
                color="#fff"
              />
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    gap: 8,
    paddingBottom: 8,
  },
  backBtn: { padding: 8, marginLeft: -8 },
  title: {
    fontSize: Typography.xl,
    fontWeight: Typography.bold,
    color: Colors.textPrimary,
  },
  progress: {
    fontSize: Typography.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  progressBar: {
    height: 4,
    backgroundColor: Colors.border,
    marginHorizontal: 20,
    borderRadius: 2,
    marginBottom: 16,
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 2,
  },
  content: { paddingHorizontal: 20, paddingBottom: 40, gap: 12 },
  questionCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: 20,
    marginBottom: 8,
  },
  questionText: {
    fontSize: Typography.md,
    fontWeight: Typography.semibold,
    color: Colors.textPrimary,
    lineHeight: 24,
  },
  option: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: 16,
    borderWidth: 1.5,
    borderColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  optionText: {
    fontSize: Typography.base,
    color: Colors.textPrimary,
    flex: 1,
  },
  optionCorrect: {
    borderColor: Colors.success,
    backgroundColor: Colors.success + '12',
  },
  optionTextCorrect: {
    color: Colors.success,
    fontWeight: Typography.semibold,
  },
  optionWrong: {
    borderColor: Colors.error,
    backgroundColor: Colors.error + '12',
  },
  optionTextWrong: { color: Colors.error },
  explanationCard: {
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.lg,
    padding: 16,
    marginTop: 8,
    gap: 12,
  },
  explanationText: {
    fontSize: Typography.base,
    color: Colors.textPrimary,
    lineHeight: 22,
  },
  nextBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
    paddingVertical: 12,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    alignSelf: 'flex-end',
  },
  nextBtnText: {
    color: '#fff',
    fontSize: Typography.base,
    fontWeight: Typography.bold,
  },
  // Result
  resultContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  resultEmoji: { fontSize: 64, marginBottom: 16 },
  resultScore: {
    fontSize: Typography.xxxl,
    fontWeight: Typography.extrabold,
    color: Colors.primary,
    marginBottom: 8,
  },
  resultMessage: {
    fontSize: Typography.md,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: 32,
  },
  resultActions: { gap: 12, width: '100%' },
  primaryBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#fff',
    fontSize: Typography.base,
    fontWeight: Typography.bold,
  },
  secondaryBtn: {
    borderRadius: Radius.full,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  secondaryBtnText: {
    color: Colors.textSecondary,
    fontSize: Typography.base,
    fontWeight: Typography.semibold,
  },
});
