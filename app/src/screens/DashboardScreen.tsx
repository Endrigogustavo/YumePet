import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, ActivityIndicator, Dimensions, RefreshControl, Animated, Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import { ApiService, DashboardData, HistoryEvent } from '../services/api';
import { useAppStore } from '../hooks/useStore';
import { Colors, Typography, Spacing, Radius, Shadow, EMOTION_COLORS } from '../theme';

const { width } = Dimensions.get('window');
const CHART_W = width - Spacing.xl * 2;

const PERIODS = [
  { label: '24h',    hours: 24 },
  { label: '3 dias', hours: 72 },
  { label: '7 dias', hours: 168 },
];

// ── Animated circular ring ────────────────────────────────────────────────────
const RING_SIZE = 140;
const STROKE = 10;
const R = (RING_SIZE - STROKE * 2) / 2;
const CIRCUMFERENCE = 2 * Math.PI * R;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const ScoreRing: React.FC<{ score: number; color: string }> = ({ score, color }) => {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: score / 100,
      duration: 1100,
      useNativeDriver: false,
    }).start();
  }, [score, progress]);

  const strokeDashoffset = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [CIRCUMFERENCE, 0],
  });

  return (
    <View style={{ width: RING_SIZE, height: RING_SIZE, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={RING_SIZE} height={RING_SIZE} style={{ position: 'absolute' }}>
        {/* Track */}
        <Circle
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={R}
          stroke={Colors.borderLight}
          strokeWidth={STROKE}
          fill="none"
        />
        {/* Animated fill */}
        <AnimatedCircle
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={R}
          stroke={color}
          strokeWidth={STROKE}
          fill="none"
          strokeDasharray={`${CIRCUMFERENCE}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          rotation="-90"
          origin={`${RING_SIZE / 2}, ${RING_SIZE / 2}`}
        />
      </Svg>
      <Text style={[styles.ringScore, { color }]}>{Math.round(score)}</Text>
      <Text style={styles.ringMax}>/100</Text>
    </View>
  );
};

// ── Emotion bar ───────────────────────────────────────────────────────────────
const EmotionBar: React.FC<{ label: string; pct: number; color: string; lightColor: string }> = ({
  label, pct, color, lightColor,
}) => {
  const widthAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: pct,
      duration: 800,
      useNativeDriver: false,
    }).start();
  }, [pct, widthAnim]);

  const barWidth = widthAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={emoBarStyles.row}>
      <View style={[emoBarStyles.dot, { backgroundColor: color }]} />
      <Text style={emoBarStyles.label}>{label}</Text>
      <View style={emoBarStyles.track}>
        <Animated.View style={[emoBarStyles.fill, { width: barWidth, backgroundColor: color }]} />
      </View>
      <Text style={[emoBarStyles.pct, { color }]}>{pct.toFixed(0)}%</Text>
    </View>
  );
};

const emoBarStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  dot: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  label: { fontSize: Typography.xs, color: Colors.textSecondary, width: 62, fontWeight: Typography.medium },
  track: { flex: 1, height: 6, borderRadius: 3, backgroundColor: Colors.borderLight, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  pct: { fontSize: Typography.xs, fontWeight: Typography.semibold, width: 30, textAlign: 'right' },
});

// ── Stat chip ─────────────────────────────────────────────────────────────────
const StatChip: React.FC<{ icon: string; value: string; label: string; color: string; bg: string }> = ({
  icon, value, label, color, bg,
}) => (
  <View style={[statStyles.chip, { backgroundColor: bg }, Shadow.sm]}>
    <View style={[statStyles.iconWrap, { backgroundColor: color + '20' }]}>
      <MaterialCommunityIcons name={icon as any} size={18} color={color} />
    </View>
    <Text style={[statStyles.value, { color }]}>{value}</Text>
    <Text style={statStyles.label}>{label}</Text>
  </View>
);

const statStyles = StyleSheet.create({
  chip: {
    flex: 1, borderRadius: Radius.xl, padding: Spacing.base,
    alignItems: 'center', gap: 6,
  },
  iconWrap: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  value: { fontSize: Typography.lg, fontWeight: Typography.extrabold },
  label: { fontSize: Typography.xs, color: Colors.textTertiary, textAlign: 'center' },
});

// ── Timeline bar ─────────────────────────────────────────────────────────────
const TimelineBar: React.FC<{ hour: number; total: number; maxTotal: number }> = ({
  hour, total, maxTotal,
}) => {
  const h = maxTotal > 0 ? (total / maxTotal) * 60 : 0;
  const isNight = hour < 6 || hour >= 22;
  return (
    <View style={tlStyles.wrap}>
      <View style={tlStyles.barTrack}>
        <View style={[tlStyles.barFill, {
          height: h,
          backgroundColor: isNight ? Colors.anxious : '#3B82F6',
          opacity: isNight ? 0.5 : 1,
        }]} />
      </View>
      <Text style={tlStyles.label}>{hour}h</Text>
    </View>
  );
};

const formatRelativeTime = (timestamp: number) => {
  const diffMs = Date.now() - timestamp * 1000;
  const diffMinutes = Math.max(0, Math.floor(diffMs / 60000));
  if (diffMinutes < 1) return 'agora';
  if (diffMinutes < 60) return `${diffMinutes}m`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d`;
};

const formatAbsoluteTime = (timestamp: number) =>
  new Date(timestamp * 1000).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

type EmotionPeriod = {
  id: string;
  emotion: string;
  startTs: number;
  endTs: number;
  durationSeconds: number;
  count: number;
  avgConfidence: number;
  events: HistoryEvent[];
};

const formatPeriodTime = (ts: number) =>
  new Date(ts * 1000).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

const formatPeriodDate = (ts: number) =>
  new Date(ts * 1000).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' });

const formatDuration = (seconds: number) => {
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const m = Math.round(seconds / 60);
  if (m < 60) return `${m}min`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem > 0 ? `${h}h ${rem}min` : `${h}h`;
};

const tlStyles = StyleSheet.create({
  wrap: { alignItems: 'center', flex: 1 },
  barTrack: { width: 10, height: 60, borderRadius: 5, backgroundColor: Colors.borderLight, justifyContent: 'flex-end', overflow: 'hidden' },
  barFill: { width: '100%', borderRadius: 5 },
  label: { fontSize: 9, color: Colors.textTertiary, marginTop: 4 },
});

// ── Main Screen ──────────────────────────────────────────────────────────────
export const DashboardScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const sessionId = useAppStore((state) => state.sessionId);
  const userId = useAppStore((state) => state.settings.userId);
  const [data, setData] = useState<DashboardData | null>(null);
  const [historyEvents, setHistoryEvents] = useState<HistoryEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState(0);
  const [selectedEmotionPeriod, setSelectedEmotionPeriod] = useState<EmotionPeriod | null>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const fetchData = useCallback(async (hours: number) => {
    try {
      const historyLimit = Math.min(600, Math.max(80, Math.ceil(hours / 10) * 60));
      const [dashboardResult, historyResult] = await Promise.all([
        ApiService.getDashboard({ sessionId, userId: userId ?? undefined, hours }),
        ApiService.getHistory({ sessionId, userId: userId ?? undefined, limit: historyLimit }),
      ]);
      setData(dashboardResult);
      setHistoryEvents(historyResult.events || []);
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }).start();
    } catch (err) {
      console.warn('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [sessionId, userId, fadeAnim]);

  useEffect(() => {
    fadeAnim.setValue(0);
    setLoading(true);
    fetchData(PERIODS[selectedPeriod].hours);
  }, [selectedPeriod, fetchData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchData(PERIODS[selectedPeriod].hours);
  }, [fetchData, selectedPeriod]);

  const wellbeingColor = (score: number) => {
    if (score >= 70) return Colors.success;
    if (score >= 40) return Colors.warning;
    return Colors.error;
  };

  const wellbeingLabel = (score: number) => {
    if (score >= 80) return 'Excelente';
    if (score >= 60) return 'Bom';
    if (score >= 40) return 'Regular';
    return 'Atenção';
  };

  const sortedEmotions = useMemo(() => {
    if (!data) return [];
    return Object.entries(data.emotion_distribution)
      .filter(([, pct]) => pct > 0)
      .sort(([, a], [, b]) => b - a);
  }, [data]);

  const dominantEmotion = data?.peak_emotions?.[0]?.[0] ?? 'neutral';
  const dominantMeta = EMOTION_COLORS[dominantEmotion] ?? EMOTION_COLORS.neutral;

  const historyStats = useMemo(() => {
    const readableEvents = historyEvents.filter((event) => event.face_detected);
    const total = readableEvents.length;
    if (!total) {
      return {
        averageConfidence: 0,
        averageConfidenceLabel: '0%',
        readingCount: 0,
        dominantEmotion: 'neutral',
        dominantCount: 0,
      };
    }

    const confidenceSum = readableEvents.reduce((sum, event) => sum + (event.confidence || 0), 0);
    const counts = readableEvents.reduce<Record<string, number>>((acc, event) => {
      acc[event.emotion] = (acc[event.emotion] || 0) + 1;
      return acc;
    }, {});

    const dominant = Object.entries(counts).sort(([, a], [, b]) => b - a)[0] ?? ['neutral', 0];

    return {
      averageConfidence: (confidenceSum / total) * 100,
      averageConfidenceLabel: `${Math.round((confidenceSum / total) * 100)}%`,
      readingCount: total,
      dominantEmotion: dominant[0],
      dominantCount: dominant[1],
    };
  }, [historyEvents]);

  const emotionPeriods = useMemo((): EmotionPeriod[] => {
    const valid = historyEvents
      .filter((e) => e.face_detected && e.emotion)
      .sort((a, b) => a.timestamp - b.timestamp);
    if (!valid.length) return [];

    const periods: EmotionPeriod[] = [];
    let group: HistoryEvent[] = [valid[0]];

    for (let i = 1; i < valid.length; i++) {
      const curr = valid[i];
      const prev = valid[i - 1];
      const gapMin = (curr.timestamp - prev.timestamp) / 60;
      const emotionChanged = curr.emotion !== prev.emotion;

      if (emotionChanged || gapMin > 20) {
        const first = group[0];
        const last = group[group.length - 1];
        const avgConf = group.reduce((s, e) => s + (e.confidence || 0), 0) / group.length;
        periods.push({
          id: `${first.timestamp}`,
          emotion: first.emotion,
          startTs: first.timestamp,
          endTs: last.timestamp,
          durationSeconds: Math.max(30, last.timestamp - first.timestamp),
          count: group.length,
          avgConfidence: avgConf,
          events: [...group],
        });
        group = [curr];
      } else {
        group.push(curr);
      }
    }

    if (group.length > 0) {
      const first = group[0];
      const last = group[group.length - 1];
      const avgConf = group.reduce((s, e) => s + (e.confidence || 0), 0) / group.length;
      periods.push({
        id: `${first.timestamp}`,
        emotion: first.emotion,
        startTs: first.timestamp,
        endTs: last.timestamp,
        durationSeconds: Math.max(30, last.timestamp - first.timestamp),
        count: group.length,
        avgConfidence: avgConf,
        events: [...group],
      });
    }

    return periods.reverse();
  }, [historyEvents]);

  const timelineSlice = useMemo(() => {
    if (!data?.timeline.length) return [];
    return data.timeline.slice(-12);
  }, [data]);

  const maxTotal = useMemo(() =>
    Math.max(...timelineSlice.map((t) => t.total), 1),
    [timelineSlice]);

  const aiProviderLabel = (p?: string) => {
    if (p === 'anthropic') return 'Claude (Anthropic)';
    if (p === 'openai') return 'GPT (OpenAI)';
    return 'Modo offline';
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      {/* ── Header ── */}
      <View style={styles.headerGradient}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={22} color={Colors.textPrimary} />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Bem-Estar</Text>
            <Text style={styles.headerSub}>Seus dados emocionais</Text>
          </View>
          <View style={{ width: 40 }} />
        </View>

        {/* Period pills */}
        <View style={styles.periodWrap}>
          {PERIODS.map((p, i) => (
            <TouchableOpacity
              key={p.hours}
              style={[styles.periodBtn, i === selectedPeriod && styles.periodBtnActive]}
              onPress={() => setSelectedPeriod(i)}
            >
              <Text style={[styles.periodLabel, i === selectedPeriod && styles.periodLabelActive]}>
                {p.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
      >
        {loading ? (
          <View style={styles.loaderWrap}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loaderText}>Analisando seus dados...</Text>
          </View>
        ) : !data || data.total_events === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconWrap}>
              <MaterialCommunityIcons name="chart-areaspline" size={52} color={Colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>Sem dados ainda</Text>
            <Text style={styles.emptySubtitle}>
              Continue usando o YumePet para ver seus padrões emocionais e insights de bem-estar.
            </Text>
          </View>
        ) : (
          <Animated.View style={{ opacity: fadeAnim, gap: Spacing.md }}>

            {/* ── Local averages ── */}
            <View style={[styles.averageCard, Shadow.lg]}>
              <View style={styles.averageHeader}>
                <View style={styles.averageIconWrap}>
                  <MaterialCommunityIcons name="chart-line" size={18} color="#fff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.averageTitle}>Média calculada no app</Text>
                  <Text style={styles.averageSubtitle}>
                    O app consolida os eventos brutos antes de mostrar os resumos.
                  </Text>
                </View>
              </View>
              <View style={styles.averageStatsRow}>
                <View style={styles.averageStatBlock}>
                  <Text style={styles.averageStatValue}>{historyStats.averageConfidenceLabel}</Text>
                  <Text style={styles.averageStatLabel}>Confiança média</Text>
                </View>
                <View style={styles.averageStatDivider} />
                <View style={styles.averageStatBlock}>
                  <Text style={styles.averageStatValue}>{historyStats.readingCount}</Text>
                  <Text style={styles.averageStatLabel}>Leituras válidas</Text>
                </View>
                <View style={styles.averageStatDivider} />
                <View style={styles.averageStatBlock}>
                  <Text style={styles.averageStatValue}>
                    {historyStats.dominantEmotion === 'neutral'
                      ? 'Neutro'
                      : (EMOTION_COLORS[historyStats.dominantEmotion] ?? EMOTION_COLORS.neutral).label}
                  </Text>
                  <Text style={styles.averageStatLabel}>Mais frequente</Text>
                </View>
              </View>
            </View>

            {/* ── Score + Stats ── */}
            <View style={styles.scoreSection}>
              <View style={[styles.scoreCard, Shadow.md]}>
                <ScoreRing
                  score={data.wellbeing_score}
                  color={wellbeingColor(data.wellbeing_score)}
                />
                <View style={styles.scoreTextWrap}>
                  <Text style={[styles.scoreBadge, { color: wellbeingColor(data.wellbeing_score) }]}>
                    {wellbeingLabel(data.wellbeing_score)}
                  </Text>
                  <Text style={styles.scoreLabel}>Índice de Bem-Estar</Text>
                  <Text style={styles.scoreDesc}>
                    {data.total_events} leituras nos últimos {data.period_hours}h
                  </Text>
                </View>
              </View>

              <View style={styles.scoreStatsRow}>
                <StatChip
                  icon="pulse"
                  value={String(data.total_events)}
                  label="Leituras"
                  color="#3B82F6"
                  bg={Colors.surface}
                />
                <StatChip
                  icon={dominantMeta.icon as any}
                  value={dominantMeta.label}
                  label="Emoção top"
                  color={dominantMeta.bg}
                  bg={dominantMeta.light}
                />
                <StatChip
                  icon="clock-outline"
                  value={`${data.period_hours}h`}
                  label="Período"
                  color={Colors.info}
                  bg={Colors.surface}
                />
              </View>
            </View>

            {/* ── Emotion Timeline ── */}
            {emotionPeriods.length > 0 && (
              <View style={[styles.card, Shadow.sm]}>
                <View style={styles.sectionHeaderRow}>
                  <MaterialCommunityIcons name="timeline-clock-outline" size={16} color={Colors.textSecondary} />
                  <Text style={styles.sectionTitle}>Linha do tempo emocional</Text>
                </View>
                <Text style={styles.historyHint}>
                  Períodos contínuos detectados. Toque para ver os detalhes.
                </Text>
                {emotionPeriods.slice(0, 20).map((period, idx) => {
                  const meta = EMOTION_COLORS[period.emotion] ?? EMOTION_COLORS.neutral;
                  const isToday = new Date(period.startTs * 1000).toDateString() === new Date().toDateString();
                  return (
                    <TouchableOpacity
                      key={period.id}
                      style={styles.periodRow}
                      activeOpacity={0.82}
                      onPress={() => setSelectedEmotionPeriod(period)}
                    >
                      {/* Timeline connector */}
                      <View style={styles.periodConnector}>
                        <View style={[styles.periodDot, { backgroundColor: meta.bg }]} />
                        {idx < Math.min(emotionPeriods.length, 20) - 1 && (
                          <View style={styles.periodLine} />
                        )}
                      </View>

                      {/* Content */}
                      <View style={[styles.periodCard, { borderLeftColor: meta.bg + '40' }]}>
                        <View style={styles.periodCardHeader}>
                          <View style={[styles.periodIconWrap, { backgroundColor: meta.light }]}>
                            <MaterialCommunityIcons name={meta.icon as any} size={16} color={meta.bg} />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.periodEmotion, { color: meta.bg }]}>{meta.label}</Text>
                            <Text style={styles.periodTime}>
                              {isToday
                                ? `Hoje · ${formatPeriodTime(period.startTs)} – ${formatPeriodTime(period.endTs)}`
                                : `${formatPeriodDate(period.startTs)} · ${formatPeriodTime(period.startTs)} – ${formatPeriodTime(period.endTs)}`}
                            </Text>
                          </View>
                          <View style={styles.periodMeta}>
                            <Text style={styles.periodDuration}>{formatDuration(period.durationSeconds)}</Text>
                            <Text style={styles.periodConf}>{Math.round(period.avgConfidence * 100)}%</Text>
                          </View>
                        </View>
                        <View style={[styles.periodConfBar, { backgroundColor: meta.bg + '18' }]}>
                          <View
                            style={[
                              styles.periodConfFill,
                              { width: `${Math.round(period.avgConfidence * 100)}%`, backgroundColor: meta.bg },
                            ]}
                          />
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {/* ── AI Insight ── */}
            <LinearGradient
              colors={['#1E40AF', '#3B82F6']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.insightCard, Shadow.lg]}
            >
              <View style={styles.insightHeader}>
                <View style={styles.insightIconWrap}>
                  <MaterialCommunityIcons name="creation" size={20} color="#fff" />
                </View>
                <View>
                  <Text style={styles.insightTitle}>Insight da IA</Text>
                  <Text style={styles.insightProvider}>{aiProviderLabel(data.ai_provider)}</Text>
                </View>
              </View>
              <Text style={styles.insightText}>{data.ai_insight}</Text>
            </LinearGradient>

            {/* ── Top 3 Emotions ── */}
            {data.peak_emotions.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Emoções predominantes</Text>
                <View style={styles.topEmotionsRow}>
                  {data.peak_emotions.slice(0, 3).map(([emotion, count], idx) => {
                    const meta = EMOTION_COLORS[emotion] ?? EMOTION_COLORS.neutral;
                    return (
                      <View
                        key={emotion}
                        style={[
                          styles.topChip,
                          { backgroundColor: meta.light },
                          idx === 0 && { borderWidth: 2, borderColor: meta.bg + '60' },
                          Shadow.sm,
                        ]}
                      >
                        {idx === 0 && (
                          <View style={styles.crownWrap}>
                            <MaterialCommunityIcons name="crown" size={11} color={meta.bg} />
                          </View>
                        )}
                        <MaterialCommunityIcons name={meta.icon as any} size={28} color={meta.bg} />
                        <Text style={[styles.topChipLabel, { color: meta.bg }]}>{meta.label}</Text>
                        <Text style={[styles.topChipCount, { color: meta.bg }]}>
                          {Math.round(data.emotion_distribution[emotion] ?? 0)}%
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {/* ── Emotion Distribution ── */}
            {sortedEmotions.length > 0 && (
              <View style={[styles.card, Shadow.sm]}>
                <View style={styles.sectionHeaderRow}>
                  <MaterialCommunityIcons name="chart-bar" size={16} color={Colors.textSecondary} />
                  <Text style={styles.sectionTitle}>Distribuição emocional</Text>
                </View>
                {sortedEmotions.map(([emotion, pct]) => {
                  const meta = EMOTION_COLORS[emotion] ?? EMOTION_COLORS.neutral;
                  return (
                    <EmotionBar
                      key={emotion}
                      label={meta.label}
                      pct={pct}
                      color={meta.bg}
                      lightColor={meta.light}
                    />
                  );
                })}
              </View>
            )}

            {/* ── Timeline ── */}
            {timelineSlice.length > 0 && (
              <View style={[styles.card, Shadow.sm]}>
                <View style={styles.sectionHeaderRow}>
                  <MaterialCommunityIcons name="timeline-clock-outline" size={16} color={Colors.textSecondary} />
                  <Text style={styles.sectionTitle}>Atividade por hora</Text>
                </View>
                <View style={styles.timelineRow}>
                  {timelineSlice.map((t) => (
                    <TimelineBar key={t.hour} hour={t.hour} total={t.total} maxTotal={maxTotal} />
                  ))}
                </View>
                <Text style={styles.timelineLegend}>Barras mais altas = mais leituras naquele horário</Text>
              </View>
            )}

            <View style={{ height: Spacing.lg }} />
          </Animated.View>
        )}
      </ScrollView>

      <Modal
        visible={!!selectedPeriod}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedPeriod(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, Shadow.lg]}>
            {selectedPeriod && (() => {
              const meta = EMOTION_COLORS[selectedPeriod.emotion] ?? EMOTION_COLORS.neutral;
              const isToday = new Date(selectedPeriod.startTs * 1000).toDateString() === new Date().toDateString();
              return (
                <>
                  <View style={styles.modalHeader}>
                    <View style={[styles.modalIconWrap, { backgroundColor: meta.light }]}>
                      <MaterialCommunityIcons name={meta.icon as any} size={20} color={meta.bg} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.modalTitle}>{meta.label}</Text>
                      <Text style={styles.modalSubtitle}>
                        {isToday
                          ? `Hoje · ${formatPeriodTime(selectedPeriod.startTs)} – ${formatPeriodTime(selectedPeriod.endTs)}`
                          : `${formatPeriodDate(selectedPeriod.startTs)} · ${formatPeriodTime(selectedPeriod.startTs)} – ${formatPeriodTime(selectedPeriod.endTs)}`}
                      </Text>
                    </View>
                    <TouchableOpacity onPress={() => setSelectedPeriod(null)} style={styles.modalCloseBtn}>
                      <MaterialCommunityIcons name="close" size={20} color={Colors.textSecondary} />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.modalMetaRow}>
                    <View style={styles.modalMetaBlock}>
                      <Text style={styles.modalMetaValue}>{Math.round(selectedPeriod.avgConfidence * 100)}%</Text>
                      <Text style={styles.modalMetaLabel}>Confiança</Text>
                    </View>
                    <View style={styles.modalMetaBlock}>
                      <Text style={styles.modalMetaValue}>{selectedPeriod.count}</Text>
                      <Text style={styles.modalMetaLabel}>Leituras</Text>
                    </View>
                    <View style={styles.modalMetaBlock}>
                      <Text style={styles.modalMetaValue}>{formatDuration(selectedPeriod.durationSeconds)}</Text>
                      <Text style={styles.modalMetaLabel}>Duração</Text>
                    </View>
                  </View>

                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>Leituras do período</Text>
                    <ScrollView style={styles.modalEventsList} showsVerticalScrollIndicator={false}>
                      {selectedPeriod.events.length > 0 ? (
                        selectedPeriod.events.slice(0, 20).map((event) => {
                          const eventMeta = EMOTION_COLORS[event.emotion] ?? EMOTION_COLORS.neutral;
                          return (
                            <View key={`${event.timestamp}-${event.emotion}`} style={styles.modalEventRow}>
                              <View style={[styles.modalEventDot, { backgroundColor: eventMeta.bg }]} />
                              <View style={{ flex: 1 }}>
                                <Text style={styles.modalEventTitle}>{eventMeta.label}</Text>
                                <Text style={styles.modalEventSubtitle}>
                                  {formatAbsoluteTime(event.timestamp)} · {Math.round((event.confidence || 0) * 100)}% de confiança
                                </Text>
                              </View>
                            </View>
                          );
                        })
                      ) : (
                        <Text style={styles.modalEmptyText}>Nenhuma leitura nesse período.</Text>
                      )}
                    </ScrollView>
                  </View>
                </>
              );
            })()}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },

  // Header
  headerGradient: {
    paddingBottom: Spacing.md,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  headerRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl, paddingTop: Spacing.sm, paddingBottom: Spacing.base,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: Colors.background,
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: Typography.lg, fontWeight: Typography.bold, color: Colors.textPrimary, textAlign: 'center' },
  headerSub: { fontSize: Typography.xs, color: Colors.textTertiary, textAlign: 'center' },
  periodWrap: {
    flexDirection: 'row', gap: 8,
    paddingHorizontal: Spacing.xl, paddingBottom: 4,
  },
  periodBtn: {
    paddingHorizontal: Spacing.base, paddingVertical: 7,
    borderRadius: Radius.full, backgroundColor: Colors.background,
    borderWidth: 1, borderColor: Colors.borderLight,
  },
  periodBtnActive: { backgroundColor: '#EFF6FF', borderColor: '#3B82F6' },
  periodLabel: { fontSize: Typography.sm, color: Colors.textTertiary, fontWeight: Typography.medium },
  periodLabelActive: { color: '#3B82F6', fontWeight: Typography.semibold },

  // Scroll
  scroll: { padding: Spacing.xl, paddingTop: Spacing.base },

  // Loader
  loaderWrap: { alignItems: 'center', paddingTop: 80, gap: Spacing.md },
  loaderText: { fontSize: Typography.sm, color: Colors.textTertiary },

  // Empty
  emptyState: { alignItems: 'center', paddingTop: 60, paddingHorizontal: Spacing.xxl, gap: Spacing.md },
  emptyIconWrap: {
    width: 96, height: 96, borderRadius: 48,
    backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  emptyTitle: { fontSize: Typography.xl, fontWeight: Typography.bold, color: Colors.textPrimary },
  emptySubtitle: { fontSize: Typography.base, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22 },

  // Score section
  scoreSection: { gap: Spacing.md },
  averageCard: {
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    backgroundColor: '#0F172A',
  },
  averageHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.md },
  averageIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  averageTitle: { fontSize: Typography.base, fontWeight: Typography.bold, color: '#fff' },
  averageSubtitle: { fontSize: Typography.xs, color: 'rgba(255,255,255,0.72)', lineHeight: 17, marginTop: 2 },
  averageStatsRow: { flexDirection: 'row', alignItems: 'stretch', justifyContent: 'space-between', gap: Spacing.sm },
  averageStatBlock: { flex: 1, gap: 4 },
  averageStatDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.12)', marginVertical: 2 },
  averageStatValue: { fontSize: Typography.md, fontWeight: Typography.extrabold, color: '#fff' },
  averageStatLabel: { fontSize: Typography.xs, color: 'rgba(255,255,255,0.72)' },
  scoreCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
  },
  scoreTextWrap: { flex: 1, gap: 4 },
  ringScore: { fontSize: Typography.xxl, fontWeight: Typography.extrabold, lineHeight: 36 },
  ringMax: { fontSize: Typography.xs, color: Colors.textTertiary, marginTop: -4 },
  scoreBadge: { fontSize: Typography.xl, fontWeight: Typography.extrabold },
  scoreLabel: { fontSize: Typography.sm, color: Colors.textSecondary, fontWeight: Typography.medium },
  scoreDesc: { fontSize: Typography.xs, color: Colors.textTertiary, lineHeight: 17, marginTop: 2 },
  scoreStatsRow: { flexDirection: 'row', gap: Spacing.sm },

  // Insight
  insightCard: { borderRadius: Radius.xl, padding: Spacing.xl },
  insightHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.sm },
  insightIconWrap: {
    width: 38, height: 38, borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center',
  },
  insightTitle: { fontSize: Typography.base, fontWeight: Typography.semibold, color: '#fff' },
  insightProvider: { fontSize: Typography.xs, color: 'rgba(255,255,255,0.65)' },
  insightText: { fontSize: Typography.sm, color: 'rgba(255,255,255,0.92)', lineHeight: 22 },

  // Sections
  section: { gap: Spacing.sm },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: Spacing.sm },
  sectionTitle: { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.6 },

  // History
  historyHint: { fontSize: Typography.xs, color: Colors.textSecondary, marginBottom: Spacing.xs, lineHeight: 18 },

  // Period timeline
  periodRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm, marginBottom: 4 },
  periodConnector: { alignItems: 'center', width: 16, paddingTop: 10 },
  periodDot: { width: 10, height: 10, borderRadius: 5, flexShrink: 0 },
  periodLine: { width: 2, flex: 1, minHeight: 28, backgroundColor: Colors.borderLight, marginTop: 4 },
  periodCard: {
    flex: 1,
    borderRadius: Radius.lg,
    padding: Spacing.sm,
    backgroundColor: Colors.background,
    borderLeftWidth: 3,
    gap: 6,
    marginBottom: 6,
  },
  periodCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  periodIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  periodEmotion: { fontSize: Typography.sm, fontWeight: Typography.bold },
  periodTime: { fontSize: Typography.xs, color: Colors.textTertiary, marginTop: 1 },
  periodMeta: { alignItems: 'flex-end', gap: 1 },
  periodDuration: { fontSize: Typography.xs, fontWeight: Typography.semibold, color: Colors.textPrimary },
  periodConf: { fontSize: Typography.xs, color: Colors.textTertiary },
  periodConfBar: { height: 4, borderRadius: 2, overflow: 'hidden' },
  periodConfFill: { height: '100%', borderRadius: 2 },

  // Modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
    padding: Spacing.xl,
    justifyContent: 'center',
  },
  modalCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    gap: Spacing.md,
    maxHeight: '82%',
  },
  modalHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  modalIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: { fontSize: Typography.lg, fontWeight: Typography.bold, color: Colors.textPrimary },
  modalSubtitle: { fontSize: Typography.xs, color: Colors.textSecondary, marginTop: 2 },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalMetaRow: { flexDirection: 'row', gap: Spacing.sm },
  modalMetaBlock: {
    flex: 1,
    borderRadius: Radius.lg,
    backgroundColor: Colors.background,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.base,
    alignItems: 'center',
    gap: 2,
  },
  modalMetaValue: { fontSize: Typography.base, fontWeight: Typography.extrabold, color: Colors.textPrimary },
  modalMetaLabel: { fontSize: Typography.xs, color: Colors.textTertiary, textAlign: 'center' },
  modalSection: { gap: Spacing.sm },
  modalSectionTitle: { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.textSecondary },
  modalEventRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingVertical: 10,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.lg,
    backgroundColor: Colors.background,
  },
  modalEventDot: { width: 10, height: 10, borderRadius: 5, marginTop: 5 },
  modalEventTitle: { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.textPrimary },
  modalEventSubtitle: { fontSize: Typography.xs, color: Colors.textSecondary, marginTop: 2 },
  modalEventNote: { fontSize: Typography.xs, color: Colors.textTertiary, marginTop: 4, lineHeight: 17 },
  modalEmptyText: { fontSize: Typography.sm, color: Colors.textSecondary, lineHeight: 20 },
  modalEventsList: { maxHeight: 260 },

  // Top emotions
  topEmotionsRow: { flexDirection: 'row', gap: Spacing.sm },
  topChip: {
    flex: 1, borderRadius: Radius.xl, padding: Spacing.md,
    alignItems: 'center', gap: 4, position: 'relative', paddingTop: Spacing.xl,
  },
  crownWrap: {
    position: 'absolute', top: 8, right: 8,
  },
  topChipLabel: { fontSize: Typography.xs, fontWeight: Typography.semibold, textAlign: 'center' },
  topChipCount: { fontSize: Typography.sm, fontWeight: Typography.bold },

  // Card
  card: { backgroundColor: Colors.surface, borderRadius: Radius.xl, padding: Spacing.base },

  // Timeline
  timelineRow: { flexDirection: 'row', gap: 4, alignItems: 'flex-end', paddingBottom: 4 },
  timelineLegend: { fontSize: Typography.xs, color: Colors.textTertiary, textAlign: 'center', marginTop: Spacing.sm },
});
