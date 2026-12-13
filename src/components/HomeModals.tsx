import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { tap } from '../lib/feedback';
import { useSound } from '../lib/sound';
import { COLORS, FONT } from '../theme';
import { ToyButton } from './ToyButton';

interface PremiumProps {
  visible: boolean;
  onClose: () => void;
  highlightTitle?: string | null;
}

/** Kilitli evrenlere veya "Tümünün Kilidini Aç" butonuna basıldığında açılan Premium penceresi. */
export function PremiumModal({ visible, onClose, highlightTitle }: PremiumProps) {
  const { height } = useWindowDimensions();
  const [notice, setNotice] = useState(false);

  useEffect(() => {
    if (!visible) setNotice(false);
  }, [visible]);

  const compact = height < 500;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
      supportedOrientations={['landscape']}
    >
      <View style={styles.backdrop}>
        <Animated.View entering={ZoomIn.springify()} style={[styles.card, compact && styles.cardCompact]}>
          <View style={styles.closePos}>
            <ToyButton color={COLORS.red} round height={46} depth={4} onPress={onClose} accessibilityLabel="Kapat">
              <Ionicons name="close" size={26} color="#fff" />
            </ToyButton>
          </View>

          <View style={styles.crownRow}>
            <Text style={{ fontSize: compact ? 34 : 44 }}>👑</Text>
            <Text style={{ fontSize: compact ? 24 : 30 }}>✨</Text>
          </View>

          <Text style={[styles.title, compact && { fontSize: 23 }]}>Tüm Evrenlerin Kilidini Aç!</Text>
          {highlightTitle ? (
            <Text style={styles.subtitle}>{highlightTitle} paketi ve tüm özellikler Premium'da!</Text>
          ) : (
            <Text style={styles.subtitle}>Tüm çizimler, özel araçlar ve sınırsız sürprizler seninle!</Text>
          )}

          <View style={styles.perksRow}>
            <View style={[styles.perkChip, { backgroundColor: '#DCFCE7', borderColor: '#86EFAC' }]}>
              <Text style={styles.perkText}>🦖 6 Evren & Yeni Çizimler</Text>
            </View>
            <View style={[styles.perkChip, { backgroundColor: '#FEF3C7', borderColor: '#FDE047' }]}>
              <Text style={styles.perkText}>🎨 Tüm Desen, Gradyan & Çıkartmalar</Text>
            </View>
            <View style={[styles.perkChip, { backgroundColor: '#EDE9FE', borderColor: '#C4B5FD' }]}>
              <Text style={styles.perkText}>☁️ Sınırsız Sihirli Kazı-Kazan</Text>
            </View>
          </View>

          {notice && (
            <View style={styles.noticePill}>
              <Text style={styles.noticeText}>Premium paket çok yakında aktif olacak!</Text>
            </View>
          )}

          <ToyButton
            color={COLORS.green}
            height={compact ? 52 : 62}
            depth={6}
            radius={32}
            onPress={() => setNotice(true)}
            accessibilityLabel="Çok Yakında"
          >
            <Text style={[styles.ctaText, compact && { fontSize: 20 }]}>Çok Yakında! 🌟</Text>
          </ToyButton>
        </Animated.View>
      </View>
    </Modal>
  );
}

interface GateProblem {
  a: number;
  b: number;
  options: number[];
}

function makeProblem(): GateProblem {
  const a = 5 + Math.floor(Math.random() * 5); // 5..9
  const b = 4 + Math.floor(Math.random() * 6); // 4..9
  const ans = a + b;
  const set = new Set<number>([ans]);
  while (set.size < 3) {
    const delta = (Math.floor(Math.random() * 5) + 1) * (Math.random() > 0.5 ? 1 : -1);
    const cand = ans + delta;
    if (cand > 0 && cand !== ans) set.add(cand);
  }
  const options = Array.from(set).sort(() => Math.random() - 0.5);
  return { a, b, options };
}

/** Ebeveynler İçin: basit matematik kilidi + ses ayarları ve bilgi kartı. */
export function ParentModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { height } = useWindowDimensions();
  const { enabled, toggle } = useSound();
  const [unlocked, setUnlocked] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [prob, setProb] = useState<GateProblem>(() => makeProblem());

  useEffect(() => {
    if (!visible) {
      setUnlocked(false);
      setWrong(false);
      setProb(makeProblem());
    }
  }, [visible]);

  const answer = (val: number) => {
    tap();
    if (val === prob.a + prob.b) {
      setUnlocked(true);
      setWrong(false);
    } else {
      setWrong(true);
      setProb(makeProblem());
    }
  };

  const compact = height < 500;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
      supportedOrientations={['landscape']}
    >
      <View style={styles.backdrop}>
        <Animated.View entering={ZoomIn.springify()} style={[styles.card, styles.parentCard, compact && styles.cardCompact]}>
          <View style={styles.closePos}>
            <ToyButton color={COLORS.red} round height={46} depth={4} onPress={onClose} accessibilityLabel="Kapat">
              <Ionicons name="close" size={26} color="#fff" />
            </ToyButton>
          </View>

          {!unlocked ? (
            <>
              <Text style={{ fontSize: compact ? 36 : 44 }}>🛡️</Text>
              <Text style={[styles.title, compact && { fontSize: 22 }]}>Ebeveyn Kilidi</Text>
              <Text style={styles.subtitle}>Devam etmek için işlemi çözün:</Text>
              <View style={styles.questionBox}>
                <Text style={styles.questionText}>
                  {prob.a} + {prob.b} = ?
                </Text>
              </View>
              {wrong && <Text style={styles.wrongText}>Tekrar deneyin</Text>}
              <View style={styles.optionsRow}>
                {prob.options.map((opt) => (
                  <ToyButton
                    key={opt}
                    color={COLORS.skyDark}
                    height={56}
                    width={92}
                    depth={5}
                    radius={22}
                    onPress={() => answer(opt)}
                    accessibilityLabel={String(opt)}
                  >
                    <Text style={styles.optText}>{opt}</Text>
                  </ToyButton>
                ))}
              </View>
            </>
          ) : (
            <>
              <Text style={{ fontSize: compact ? 34 : 42 }}>👨‍👩‍👧‍👦</Text>
              <Text style={[styles.title, compact && { fontSize: 22 }]}>Ebeveyn Köşesi</Text>
              <View style={styles.settingRow}>
                <Text style={styles.settingLabel}>Ses Efektleri</Text>
                <ToyButton
                  color={enabled ? COLORS.green : '#94A3B8'}
                  height={50}
                  depth={5}
                  radius={25}
                  onPress={toggle}
                  accessibilityLabel={enabled ? 'Ses Açık' : 'Ses Kapalı'}
                >
                  <Ionicons name={enabled ? 'volume-high' : 'volume-mute'} size={22} color="#fff" />
                  <Text style={styles.soundBtnText}>{enabled ? 'Ses Açık' : 'Ses Kapalı'}</Text>
                </ToyButton>
              </View>
              <View style={styles.infoBox}>
                <Text style={styles.infoText}>
                  2-8 yaş çocukların ince motor ve renk gelişimi için reklamsız, güvenli boyama atölyesi.
                </Text>
              </View>
              <Pressable onPress={onClose} style={styles.okLink} accessibilityRole="button" accessibilityLabel="Tamam">
                <ToyButton color={COLORS.purple} height={52} depth={5} radius={26} onPress={onClose}>
                  <Text style={styles.ctaText}>Tamam</Text>
                </ToyButton>
              </Pressable>
            </>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(42, 28, 84, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 34,
    padding: 24,
    borderWidth: 4,
    borderBottomWidth: 10,
    borderColor: '#FFD23F',
    alignItems: 'center',
    gap: 10,
    maxWidth: 560,
    width: '100%',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  parentCard: {
    borderColor: '#93C5FD',
    maxWidth: 480,
  },
  cardCompact: {
    padding: 16,
    gap: 7,
  },
  closePos: {
    position: 'absolute',
    top: 14,
    right: 14,
    zIndex: 5,
  },
  crownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontFamily: FONT.bold,
    fontSize: 28,
    color: COLORS.ink,
    textAlign: 'center',
    paddingHorizontal: 36,
  },
  subtitle: {
    fontFamily: FONT.medium,
    fontSize: 17,
    color: '#4B5563',
    textAlign: 'center',
  },
  perksRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginVertical: 4,
  },
  perkChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 2,
  },
  perkText: {
    fontFamily: FONT.semi,
    fontSize: 15,
    color: COLORS.ink,
  },
  noticePill: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#4ADE80',
  },
  noticeText: {
    fontFamily: FONT.bold,
    fontSize: 15,
    color: '#15803D',
  },
  ctaText: {
    fontFamily: FONT.bold,
    fontSize: 22,
    color: '#FFFFFF',
  },
  questionBox: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 28,
    paddingVertical: 10,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#BFDBFE',
  },
  questionText: {
    fontFamily: FONT.bold,
    fontSize: 32,
    color: COLORS.ink,
  },
  wrongText: {
    fontFamily: FONT.bold,
    fontSize: 15,
    color: COLORS.red,
  },
  optionsRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 4,
  },
  optText: {
    fontFamily: FONT.bold,
    fontSize: 26,
    color: '#FFFFFF',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#E2E8F0',
  },
  settingLabel: {
    fontFamily: FONT.bold,
    fontSize: 20,
    color: COLORS.ink,
  },
  soundBtnText: {
    fontFamily: FONT.bold,
    fontSize: 17,
    color: '#FFFFFF',
  },
  infoBox: {
    backgroundColor: '#FFFBEB',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#FDE68A',
  },
  infoText: {
    fontFamily: FONT.medium,
    fontSize: 15,
    color: '#4B5563',
    textAlign: 'center',
  },
  okLink: {
    marginTop: 2,
  },
});
