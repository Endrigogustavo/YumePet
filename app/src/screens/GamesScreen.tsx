import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, Radius, Shadow } from '../theme';
import { MemoryGame } from './games/MemoryGame';
import { BubblePopGame } from './games/BubblePopGame';
import { EmotionQuizGame } from './games/EmotionQuizGame';
import { ColorBreathingGame } from './games/ColorBreathingGame';
import { MoodColoringGame } from './games/MoodColoringGame';
import { WordScrambleGame } from './games/WordScrambleGame';

type ActiveGame = null | 'memory' | 'bubbles' | 'quiz' | 'breathing' | 'coloring' | 'words';

const GAMES = [
  {
    id: 'memory' as const,
    title: 'Jogo da Memória',
    subtitle: 'Encontre os pares de bichinhos fofos',
    icon: 'cards-outline',
    gradient: ['#FFD166', '#FFBA08'] as [string, string],
  },
  {
    id: 'bubbles' as const,
    title: 'Bolhas de Calma',
    subtitle: 'Toque nas bolhas coloridas para relaxar',
    icon: 'circle-multiple-outline',
    gradient: ['#6C63FF', '#A78BFA'] as [string, string],
  },
  {
    id: 'quiz' as const,
    title: 'Quiz dos Sentimentos',
    subtitle: 'Teste seus conhecimentos sobre emoções',
    icon: 'head-question-outline',
    gradient: ['#FD79A8', '#E84393'] as [string, string],
  },
  {
    id: 'breathing' as const,
    title: 'Respiração Colorida',
    subtitle: 'Siga o orbe e respire com calma',
    icon: 'meditation',
    gradient: ['#A78BFA', '#6C63FF'] as [string, string],
  },
  {
    id: 'coloring' as const,
    title: 'Pintura Relaxante',
    subtitle: 'Pinte pixels e relaxe a mente',
    icon: 'palette-outline',
    gradient: ['#55EFC4', '#00B894'] as [string, string],
  },
  {
    id: 'words' as const,
    title: 'Palavras Positivas',
    subtitle: 'Descubra a palavra embaralhada',
    icon: 'alphabetical-variant',
    gradient: ['#74B9FF', '#0984E3'] as [string, string],
  },
] as const;

export const GamesScreen: React.FC = () => {
  const [activeGame, setActiveGame] = useState<ActiveGame>(null);

  if (activeGame === 'memory') return <MemoryGame onBack={() => setActiveGame(null)} />;
  if (activeGame === 'bubbles') return <BubblePopGame onBack={() => setActiveGame(null)} />;
  if (activeGame === 'quiz') return <EmotionQuizGame onBack={() => setActiveGame(null)} />;
  if (activeGame === 'breathing') return <ColorBreathingGame onBack={() => setActiveGame(null)} />;
  if (activeGame === 'coloring') return <MoodColoringGame onBack={() => setActiveGame(null)} />;
  if (activeGame === 'words') return <WordScrambleGame onBack={() => setActiveGame(null)} />;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />
      <LinearGradient
        colors={['#F8F9FB', '#EEF2FF', '#F8F9FB'] as const}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      <SafeAreaView style={styles.container} edges={['top']}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <MaterialCommunityIcons name="gamepad-variant" size={22} color={Colors.primary} />
          </View>
          <View>
            <Text style={styles.title}>Diversão</Text>
            <Text style={styles.subtitle}>Joguinhos para relaxar e se distrair 🎮</Text>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {GAMES.map((game) => (
            <TouchableOpacity
              key={game.id}
              activeOpacity={0.85}
              onPress={() => setActiveGame(game.id)}
            >
              <LinearGradient
                colors={game.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.gameCard, Shadow.md]}
              >
                <View style={styles.gameCardIcon}>
                  <MaterialCommunityIcons name={game.icon as any} size={36} color="#fff" />
                </View>
                <View style={styles.gameCardText}>
                  <Text style={styles.gameCardTitle}>{game.title}</Text>
                  <Text style={styles.gameCardSubtitle}>{game.subtitle}</Text>
                </View>
                <MaterialCommunityIcons
                  name="chevron-right"
                  size={24}
                  color="rgba(255,255,255,0.7)"
                />
              </LinearGradient>
            </TouchableOpacity>
          ))}

          <View style={styles.tip}>
            <MaterialCommunityIcons
              name="lightbulb-on-outline"
              size={18}
              color={Colors.textTertiary}
            />
            <Text style={styles.tipText}>
              Jogos simples ajudam a acalmar a mente e reduzir o estresse 💜
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.base,
    gap: Spacing.md,
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  scrollContent: {
    padding: Spacing.lg,
    gap: Spacing.base,
  },
  gameCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    borderRadius: Radius.xl,
    gap: Spacing.base,
  },
  gameCardIcon: {
    width: 56,
    height: 56,
    borderRadius: Radius.lg,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gameCardText: { flex: 1 },
  gameCardTitle: {
    fontSize: Typography.md,
    fontWeight: Typography.bold,
    color: '#fff',
  },
  gameCardSubtitle: {
    fontSize: Typography.sm,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 2,
  },
  tip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingTop: Spacing.lg,
    paddingHorizontal: Spacing.sm,
  },
  tipText: {
    fontSize: Typography.sm,
    color: Colors.textTertiary,
    flex: 1,
  },
});
