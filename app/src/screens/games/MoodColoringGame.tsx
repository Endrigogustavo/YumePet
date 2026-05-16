import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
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
const GRID = 10;
const PADDING = 20;
const GAP = 2;
const CELL = (SCREEN_W - PADDING * 2 - GAP * (GRID - 1)) / GRID;

const PALETTES = [
  { name: 'Sunset', emoji: '🌅', colors: ['#FF6B6B', '#FFA07A', '#FFD93D', '#FF8C42', '#C9184A', '#FF5733'] },
  { name: 'Ocean', emoji: '🌊', colors: ['#74B9FF', '#0984E3', '#00CEC9', '#6C5CE7', '#81ECEC', '#0652DD'] },
  { name: 'Garden', emoji: '🌸', colors: ['#55EFC4', '#00B894', '#FFEAA7', '#FDCB6E', '#E17055', '#D63031'] },
  { name: 'Pastel', emoji: '🦋', colors: ['#DDA0DD', '#FFB6C1', '#B0E0E6', '#FFFACD', '#D8BFD8', '#F0E68C'] },
  { name: 'Aurora', emoji: '✨', colors: ['#A78BFA', '#6C63FF', '#EC4899', '#14B8A6', '#F59E0B', '#8B5CF6'] },
];

interface Cell {
  colorIdx: number;
  scaleAnim: Animated.Value;
}

const buildGrid = (): Cell[][] =>
  Array.from({ length: GRID }, () =>
    Array.from({ length: GRID }, () => ({
      colorIdx: -1,
      scaleAnim: new Animated.Value(1),
    })),
  );

export const MoodColoringGame: React.FC<Props> = ({ onBack }) => {
  const [paletteIdx, setPaletteIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState(0);
  const [grid, setGrid] = useState<Cell[][]>(buildGrid);
  const [painted, setPainted] = useState(0);
  const totalCells = GRID * GRID;

  const palette = PALETTES[paletteIdx];

  const paintCell = useCallback(
    (row: number, col: number) => {
      const cell = grid[row][col];
      if (cell.colorIdx === selectedColor) return;

      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      // Bounce animation
      Animated.sequence([
        Animated.timing(cell.scaleAnim, { toValue: 1.3, duration: 80, useNativeDriver: true }),
        Animated.timing(cell.scaleAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
      ]).start();

      setGrid((prev) => {
        const next = prev.map((r) => r.map((c) => ({ ...c })));
        const wasEmpty = next[row][col].colorIdx === -1;
        next[row][col].colorIdx = selectedColor;
        next[row][col].scaleAnim = cell.scaleAnim;
        if (wasEmpty) setPainted((p) => p + 1);
        return next;
      });
    },
    [grid, selectedColor],
  );

  const clearGrid = () => {
    setGrid(buildGrid());
    setPainted(0);
  };

  const fillRandom = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const next = grid.map((row) =>
      row.map((cell) => ({
        ...cell,
        colorIdx: Math.floor(Math.random() * palette.colors.length),
      })),
    );
    setGrid(next);
    setPainted(totalCells);
  };

  const progress = Math.round((painted / totalCells) * 100);

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Pintura Relaxante</Text>
          <Text style={styles.headerSub}>Pinte livremente para acalmar a mente 🎨</Text>
        </View>
      </View>

      {/* Palette selector */}
      <View style={styles.palRow}>
        {PALETTES.map((p, i) => (
          <TouchableOpacity
            key={p.name}
            style={[styles.palChip, i === paletteIdx && styles.palChipActive]}
            onPress={() => { setPaletteIdx(i); setSelectedColor(0); }}
          >
            <Text style={styles.palChipText}>{p.emoji}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Color picker */}
      <View style={styles.colorRow}>
        {palette.colors.map((color, i) => (
          <TouchableOpacity
            key={i}
            onPress={() => setSelectedColor(i)}
            style={[
              styles.colorBtn,
              { backgroundColor: color },
              i === selectedColor && styles.colorBtnActive,
            ]}
          />
        ))}
      </View>

      {/* Progress */}
      <View style={styles.progressRow}>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${progress}%`, backgroundColor: palette.colors[0] }]} />
        </View>
        <Text style={styles.progressLabel}>{progress}%</Text>
      </View>

      {/* Grid */}
      <ScrollView contentContainerStyle={styles.gridScroll}>
        <View style={styles.gridContainer}>
          {grid.map((row, r) => (
            <View key={r} style={styles.gridRow}>
              {row.map((cell, c) => (
                <TouchableOpacity
                  key={c}
                  activeOpacity={0.7}
                  onPress={() => paintCell(r, c)}
                >
                  <Animated.View
                    style={[
                      styles.cell,
                      {
                        backgroundColor:
                          cell.colorIdx >= 0
                            ? palette.colors[cell.colorIdx]
                            : Colors.surface,
                        transform: [{ scale: cell.scaleAnim }],
                      },
                    ]}
                  />
                </TouchableOpacity>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity style={styles.actionBtn} onPress={clearGrid}>
          <MaterialCommunityIcons name="eraser" size={20} color={Colors.textSecondary} />
          <Text style={styles.actionText}>Limpar</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={fillRandom}>
          <MaterialCommunityIcons name="dice-multiple-outline" size={20} color={Colors.primary} />
          <Text style={[styles.actionText, { color: Colors.primary }]}>Aleatório</Text>
        </TouchableOpacity>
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
  palRow: { flexDirection: 'row', paddingHorizontal: 20, gap: 10, marginBottom: 8 },
  palChip: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.surface,
    alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: Colors.border,
  },
  palChipActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  palChipText: { fontSize: 18 },
  colorRow: { flexDirection: 'row', paddingHorizontal: 20, gap: 8, marginBottom: 10 },
  colorBtn: {
    width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: 'transparent',
  },
  colorBtnActive: { borderColor: Colors.textPrimary, borderWidth: 3 },
  progressRow: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, gap: 8, marginBottom: 8,
  },
  progressBar: {
    flex: 1, height: 6, backgroundColor: Colors.border, borderRadius: 3, overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: 3 },
  progressLabel: { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.textSecondary, width: 36, textAlign: 'right' },
  gridScroll: { alignItems: 'center', paddingBottom: 8 },
  gridContainer: { gap: GAP },
  gridRow: { flexDirection: 'row', gap: GAP },
  cell: {
    width: CELL, height: CELL, borderRadius: 3,
    borderWidth: 0.5, borderColor: Colors.border,
  },
  actions: {
    flexDirection: 'row', justifyContent: 'center', gap: 24, paddingVertical: 12,
    borderTopWidth: 1, borderTopColor: Colors.border,
  },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8 },
  actionText: { fontSize: Typography.base, fontWeight: Typography.semibold, color: Colors.textSecondary },
});
