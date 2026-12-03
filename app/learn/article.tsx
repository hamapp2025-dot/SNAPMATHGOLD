import React, { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import PremiumAccessScreen from '../../components/PremiumAccessScreen';
import { TurnlyText as Text } from '../../src/components/TurnlyText';
import { TurnlyTouchableOpacity as TouchableOpacity } from '../../src/components/TurnlyTouchable';
import { TurnlyButton } from '../../src/components/TurnlyUI';
import { useT } from '../../src/config/LanguageContext';
import { useAppTheme } from '../../src/theme/ThemeContext';
import { withAlpha } from '../../src/theme/colorUtils';
import { useSubscription } from '../../src/subscriptions/SubscriptionContext';
import { canOpenUnit } from '../../src/subscriptions/subscriptionAccess';
import { ITEM_BY_ID, UNIT_BY_ID, lessonSource, unitSequence } from '../../src/learning/khan/course';
import { itemHref } from '../../src/learning/khan/progress';
import { useKhan } from '../../src/learning/khan/useKhan';
import { MathText, ScreenHeader, styles as ui } from '../../src/learning/khan/KhanUI';
import { haptic } from '../../src/utils/haptics';

export default function ArticleScreen() {
  const { itemId } = useLocalSearchParams<{ itemId?: string }>();
  const { currentTier } = useSubscription();
  const item = itemId ? ITEM_BY_ID.get(itemId) : undefined;
  if (item && !canOpenUnit(currentTier, item.unitId)) return <PremiumAccessScreen feature="grade12Path" />;
  return <ArticleContent key={itemId} itemId={itemId ?? ''} />;
}

function ArticleContent({ itemId }: { itemId: string }) {
  const router = useRouter();
  const { theme } = useAppTheme();
  const { isAr } = useT();
  const khan = useKhan();
  const opened = useRef(Date.now());
  const item = ITEM_BY_ID.get(itemId);
  const source = item ? lessonSource(item.lessonId) : null;
  const [shown, setShown] = useState<Record<number, number>>({});
  if (!item || !source) {
    return <View style={[s.root, { backgroundColor: theme.bg }]}><ScreenHeader isAr={isAr} title={isAr ? 'المقالة غير موجودة' : 'Article not found'} /></View>;
  }
  const unit = UNIT_BY_ID.get(item.unitId);
  const { lesson } = source;
  const sequence = unitSequence(item.unitId);
  const next = sequence[sequence.findIndex(entry => entry.id === item.id) + 1];
  const read = !!khan.state.articles[item.id];

  const finish = async () => {
    await khan.recordArticle(item.id, (Date.now() - opened.current) / 1000);
    haptic.success();
    if (next) router.replace(itemHref(next) as never);
    else router.back();
  };

  return (
    <View style={[s.root, { backgroundColor: theme.bg }]}>
      <ScreenHeader isAr={isAr} subtitle={isAr ? `الوحدة ${unit?.number}` : `Unit ${unit?.number}`} title={isAr ? 'أمثلة محلولة' : 'Worked examples'}
        right={(
          <TouchableOpacity testID="article-bookmark" onPress={() => { haptic.select(); void khan.toggleBookmark(item.id); }} style={s.headerBtn}>
            <Ionicons name={khan.state.bookmarks.some(b => b.itemId === item.id) ? 'bookmark' : 'bookmark-outline'} size={22} color={theme.accent} />
          </TouchableOpacity>
        )} />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <MathText isAr={isAr} style={[s.title, { color: theme.text, fontFamily: isAr ? 'Cairo_700Bold' : 'CormorantGaramond_700Bold' }]}>{isAr ? lesson.titleAr : lesson.titleEn}</MathText>

        {lesson.keyFormulas.length ? (
          <View style={[s.card, { backgroundColor: withAlpha(theme.accent, 0.08), borderColor: withAlpha(theme.accent, 0.3) }]}>
            <Text style={[s.section, { color: theme.accent }, isAr && ui.rtl]}>{isAr ? 'القاعدة' : 'Key ideas'}</Text>
            {lesson.keyFormulas.map(formula => (
              <View key={formula.label} style={{ gap: 2 }}>
                <Text style={[s.label, { color: theme.muted }, isAr && ui.rtl]}>{formula.label}</Text>
                <MathText isAr={isAr} style={[s.formula, { color: theme.text }]}>{isAr ? formula.formulaAr ?? formula.formula : formula.formula}</MathText>
              </View>
            ))}
          </View>
        ) : null}

        {lesson.examples.map((example, index) => {
          const steps = (isAr ? example.answerAr : example.answerEn).split('\n').filter(Boolean);
          const visible = shown[index] ?? 0;
          return (
            <View key={index} testID={`article-example-${index}`} style={[s.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[s.section, { color: theme.muted }, isAr && ui.rtl]}>{isAr ? `مثال ${index + 1}` : `Example ${index + 1}`}</Text>
              <MathText isAr={isAr} style={[s.question, { color: theme.text }]}>{isAr ? example.qAr : example.qEn}</MathText>
              {steps.slice(0, visible).map((step, stepIndex) => (
                <View key={stepIndex} style={s.step}>
                  <View style={[s.stepDot, { backgroundColor: theme.accent }]}><Text style={[s.stepNum, { color: theme.primaryInk }]}>{stepIndex + 1}</Text></View>
                  <MathText isAr={isAr} style={[s.stepText, { color: theme.text }]}>{step}</MathText>
                </View>
              ))}
              {visible < steps.length ? (
                <TouchableOpacity testID={`article-step-${index}`} onPress={() => { haptic.light(); setShown(current => ({ ...current, [index]: visible + 1 })); }}
                  style={[s.reveal, { borderColor: theme.accent }]}>
                  <Text style={[s.revealText, { color: theme.accent }]}>
                    {visible === 0 ? (isAr ? 'اعرض الحل خطوة بخطوة' : 'Show the solution step by step') : (isAr ? 'الخطوة التالية' : 'Next step')}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          );
        })}

        <TurnlyButton testID="article-done" label="" onPress={() => { void finish(); }} style={s.cta}>
          <Text style={[s.ctaText, { color: theme.primaryButtonInk }]}>
            {read ? (isAr ? 'متابعة' : 'Continue') : (isAr ? 'خلّصت القراءة' : 'I’ve read this')}
          </Text>
        </TurnlyButton>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  headerBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 16, paddingBottom: 48, gap: 14 },
  title: { fontSize: 26, lineHeight: 36 },
  card: { borderWidth: 1, borderRadius: 20, padding: 16, gap: 10 },
  section: { fontSize: 12, fontWeight: '800', letterSpacing: 0.5, textTransform: 'uppercase' },
  label: { fontSize: 12 },
  formula: { fontSize: 16, fontWeight: '600', lineHeight: 24 },
  question: { fontSize: 16, fontWeight: '600', lineHeight: 25 },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  stepDot: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  stepNum: { fontSize: 12, fontWeight: '800' },
  stepText: { flex: 1, fontSize: 15, lineHeight: 24 },
  reveal: { borderWidth: 1.5, borderRadius: 14, paddingVertical: 10, alignItems: 'center' },
  revealText: { fontSize: 14, fontWeight: '700' },
  cta: { width: '100%', minHeight: 54, marginTop: 6 },
  ctaText: { fontSize: 16, fontWeight: '800' },
});
