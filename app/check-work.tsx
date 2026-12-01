import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { TurnlyText as Text, TurnlyTextInput as TextInput } from '../src/components/TurnlyText';
import { TurnlyTouchableOpacity as TouchableOpacity } from '../src/components/TurnlyTouchable';
import { TurnlyButton, TurnlySkeleton } from '../src/components/TurnlyUI';
import { useAppTheme } from '../src/theme/ThemeContext';
import { useT } from '../src/config/LanguageContext';
import { withAlpha } from '../src/theme/colorUtils';
import { canAccessFeature } from '../src/subscriptions/subscriptionAccess';
import { useSubscription } from '../src/subscriptions/SubscriptionContext';
import PremiumAccessScreen from '../components/PremiumAccessScreen';
import { LearningCard, LearningHeader, LearningNotice, LearningPrimaryAction, LearningScreen } from '../src/learning/LearningUI';
import { QUESTION_BY_ID } from '../src/learning/catalog';
import { checkStudentWork, transcribeStudentWork } from '../src/learning/workFeedback';

type Feedback = Awaited<ReturnType<typeof checkStudentWork>>;
type OcrLine = { text: string; uncertain: boolean };

export default function CheckWorkScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ questionId?: string | string[] }>();
  const { theme } = useAppTheme();
  const { isAr } = useT();
  const { currentTier } = useSubscription();
  const questionId = Array.isArray(params.questionId) ? params.questionId[0] : params.questionId;
  const prefilledQuestion = questionId ? QUESTION_BY_ID.get(questionId) : undefined;
  const [questionText, setQuestionText] = useState(prefilledQuestion ? (isAr ? prefilledQuestion.qAr : prefilledQuestion.qEn) : '');
  const [lines, setLines] = useState<string[]>(['']);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [busy, setBusy] = useState<'grading' | 'photo' | null>(null);
  const [error, setError] = useState<'grade' | 'photo' | 'permission' | 'sign-in' | 'premium-required' | 'invalid-input' | 'uncertain-response' | null>(null);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [ocrLines, setOcrLines] = useState<OcrLine[] | null>(null);
  const [ocrConfirmed, setOcrConfirmed] = useState(false);
  const visibleWorkLines = lines.filter(line => line.trim().length > 0);

  useEffect(() => {
    if (prefilledQuestion) {
      setQuestionText(isAr ? prefilledQuestion.qAr : prefilledQuestion.qEn);
      setFeedback(null);
    }
  }, [prefilledQuestion, isAr]);

  const clearFeedback = () => {
    setFeedback(null);
    setError(null);
  };

  const updateQuestion = (value: string) => {
    setQuestionText(value);
    clearFeedback();
    if (ocrLines) setOcrConfirmed(false);
  };

  const updateLine = (index: number, value: string) => {
    setLines(current => current.map((line, itemIndex) => itemIndex === index ? value : line));
    clearFeedback();
    if (ocrLines) setOcrConfirmed(false);
  };

  const addLine = () => {
    if (lines.length < 12) {
      setLines(current => [...current, '']);
      clearFeedback();
      if (ocrLines) setOcrConfirmed(false);
    }
  };

  const gradeWork = async () => {
    const trimmedLines = lines.map(line => line.trim()).filter(Boolean);
    if (!questionText.trim() || !trimmedLines.length || busy || (ocrLines && !ocrConfirmed)) return;
    setBusy('grading');
    setError(null);
    setFeedback(null);
    try {
      const result = await checkStudentWork({ questionText: questionText.trim(), lines: trimmedLines, isAr });
      setFeedback(result);
    } catch (failure) {
      const code = (failure as { code?: string })?.code;
      setError(code === 'sign-in' || code === 'premium-required' || code === 'invalid-input' || code === 'uncertain-response' ? code : 'grade');
    } finally {
      setBusy(null);
    }
  };

  const choosePhoto = async (source: 'camera' | 'library') => {
    if (busy) return;
    setError(null);
    try {
      let result: ImagePicker.ImagePickerResult;
      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          setError('permission');
          return;
        }
        result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'] as any, base64: true, quality: 0.62 });
      } else {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          setError('permission');
          return;
        }
        result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'] as any, base64: true, quality: 0.62 });
      }
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      if (!asset.base64) {
        setError('photo');
        return;
      }
      setBusy('photo');
      setFeedback(null);
      setPhotoUri(asset.uri);
      setOcrConfirmed(false);
      const transcription = await transcribeStudentWork({ base64Image: asset.base64, isAr });
      const recognized = transcription.lines.map(line => ({ text: line.text, uncertain: line.uncertain }));
      setQuestionText(transcription.questionText);
      setLines(recognized.length ? recognized.map(line => line.text) : ['']);
      setOcrLines(recognized);
      setBusy(null);
    } catch (failure) {
      setBusy(null);
      const code = (failure as { code?: string })?.code;
      setError(code === 'sign-in' || code === 'premium-required' ? code : 'photo');
    }
  };

  if (!canAccessFeature(currentTier, 'aiChat')) return <PremiumAccessScreen feature="aiChat" />;

  return (
    <LearningScreen contentStyle={styles.screenContent}>
      <LearningHeader title={isAr ? 'تحقق من الحل' : 'Check my work'} onBack={() => router.back()} />
      <Text style={[styles.intro, { color: theme.muted }, isAr && styles.rtl]}>
        {isAr ? 'أرسل خطواتك كما كتبتها. سنحدد أول خطوة تحتاج إلى مراجعة.' : 'Share your working as written. We’ll point out the first step to revisit.'}
      </Text>
      <Text style={{ color: theme.muted, fontSize: 13, textAlign: isAr ? 'right' : 'left' }}>
        {isAr ? 'تُرسل الصور المختارة لقراءة النص بالذكاء الاصطناعي؛ راجعه قبل فحص الحل.' : 'Selected photos are sent for AI transcription. Review the text before checking.'}
      </Text>

      <LearningCard>
        <View style={[styles.fieldTitle, isAr && styles.rowRtl]}>
          <Ionicons name="help-circle-outline" size={17} color={theme.accent} />
          <Text style={[styles.label, { color: theme.text }]}>{isAr ? 'السؤال' : 'Question'}</Text>
        </View>
        <TextInput
          maxLength={2000}
          value={questionText}
          onChangeText={updateQuestion}
          editable={!busy}
          multiline
          placeholder={isAr ? 'اكتب السؤال هنا' : 'Write the question here'}
          placeholderTextColor={theme.muted}
          style={[styles.input, styles.questionInput, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }, isAr && styles.rtl]}
          textAlign={isAr ? 'right' : 'left'}
        />
      </LearningCard>

      <LearningCard>
        <View style={[styles.sectionHead, isAr && styles.rowRtl]}>
          <View style={[styles.fieldTitle, isAr && styles.rowRtl]}>
            <Ionicons name="create-outline" size={17} color={theme.accent} />
            <Text style={[styles.label, { color: theme.text }]}>{isAr ? 'خطواتك' : 'Your steps'}</Text>
          </View>
          <View style={[styles.photoActions, isAr && styles.rowRtl]}>
            <TouchableOpacity disabled={!!busy} onPress={() => void choosePhoto('camera')} accessibilityRole="button" accessibilityLabel={isAr ? 'التقاط صورة للحل' : 'Take a photo of work'} style={[styles.iconAction, { borderColor: theme.border, opacity: busy ? 0.5 : 1 }]}>
              <Ionicons name="camera-outline" size={18} color={theme.accent} />
            </TouchableOpacity>
            <TouchableOpacity disabled={!!busy} onPress={() => void choosePhoto('library')} accessibilityRole="button" accessibilityLabel={isAr ? 'اختيار صورة من المكتبة' : 'Choose a photo'} style={[styles.iconAction, { borderColor: theme.border, opacity: busy ? 0.5 : 1 }]}>
              <Ionicons name="images-outline" size={18} color={theme.accent} />
            </TouchableOpacity>
          </View>
        </View>
        {lines.map((line, index) => (
          <View key={index} style={[styles.lineEntry, isAr && styles.rowRtl]}>
            <Text style={[styles.lineNumber, { color: theme.muted }]}>{index + 1}</Text>
            <TextInput
              maxLength={600}
              value={line}
              onChangeText={value => updateLine(index, value)}
              editable={!busy}
              multiline
              placeholder={isAr ? `الخطوة ${index + 1}` : `Step ${index + 1}`}
              placeholderTextColor={theme.muted}
              style={[styles.input, styles.stepInput, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }, isAr && styles.rtl]}
              textAlign={isAr ? 'right' : 'left'}
            />
          </View>
        ))}
        <TurnlyButton variant="ghost" label={isAr ? 'إضافة خطوة' : 'Add another step'} onPress={addLine} disabled={lines.length >= 12 || !!busy} style={[styles.addLine, isAr && styles.rowRtl]}>
          <Ionicons name="add-circle-outline" size={18} color={theme.accent} />
          <Text style={{ color: theme.accent }}>{isAr ? 'إضافة خطوة' : 'Add another step'}</Text>
        </TurnlyButton>
        {photoUri ? (
          <View style={[styles.photoPreview, { borderColor: theme.border }]}>
            <Image source={{ uri: photoUri }} style={styles.photo} resizeMode="cover" />
            <Text style={[styles.photoCaption, { color: theme.muted }]}>{isAr ? 'تُرسل الصورة لقراءة خطواتك بالذكاء الاصطناعي؛ لا تُحفظ في سجل تقدمك.' : 'Sent for AI transcription; not saved in your progress history.'}</Text>
          </View>
        ) : null}
      </LearningCard>

      {ocrLines ? (
        <LearningCard style={{ borderColor: theme.accent }}>
          <View style={[styles.fieldTitle, isAr && styles.rowRtl]}>
            <Ionicons name="text-outline" size={17} color={theme.accent} />
            <Text style={[styles.label, { color: theme.text }]}>{isAr ? 'راجع النص المستخرج' : 'Review extracted text'}</Text>
          </View>
          {ocrLines.some(line => line.uncertain) ? (
            <LearningNotice tone="danger">{isAr ? 'بعض الكلمات غير واضحة. راجعها قبل المتابعة.' : 'Some text is uncertain. Review it before continuing.'}</LearningNotice>
          ) : null}
          <TurnlyButton
            label={isAr ? 'أؤكد أن السؤال والخطوات صحيحة' : 'Confirm the question and steps'}
            onPress={() => { setOcrConfirmed(true); setError(null); }}
            disabled={!!busy}
            style={[styles.confirmButton, { backgroundColor: ocrConfirmed ? theme.success : theme.surfaceSoft, borderColor: ocrConfirmed ? theme.success : theme.border }]}>
            <Ionicons name={ocrConfirmed ? 'checkmark-circle' : 'checkmark-circle-outline'} size={18} color={ocrConfirmed ? theme.onPrimary : theme.accent} />
            <Text style={{ color: ocrConfirmed ? theme.onPrimary : theme.text }}>{ocrConfirmed ? (isAr ? 'تم التأكيد' : 'Confirmed') : (isAr ? 'تأكيد النص يدوياً' : 'Confirm text manually')}</Text>
          </TurnlyButton>
        </LearningCard>
      ) : null}

      {error ? (
        <LearningNotice tone="danger">
          {error === 'sign-in'
            ? (isAr ? 'سجّل الدخول للتحقق من خطواتك.' : 'Sign in to check your working.')
            : error === 'premium-required'
              ? (isAr ? 'تصحيح الحل جزء من اشتراك Premium، ولم نجد اشتراكاً فعّالاً لهذا الحساب. استعد مشترياتك أو اشترك ثم حاول مرة أخرى.' : 'Checking work is part of Premium, and we could not find an active subscription for this account. Restore purchases or subscribe, then try again.')
            : error === 'invalid-input'
              ? (isAr ? 'اكتب السؤال وما يصل إلى 12 خطوة واضحة، وصحّح أي نص غير مقروء.' : 'Enter the question and up to 12 clear steps; correct any unreadable text.')
              : error === 'uncertain-response'
                ? (isAr ? 'لم نتمكن من التحقق بثقة. وضّح الخطوات وحاول مجدداً.' : 'We could not check this confidently. Clarify the steps and retry.')
                : error === 'permission'
            ? (isAr ? 'لم يُمنح إذن الوصول. يمكنك كتابة خطواتك يدوياً.' : 'Access was not granted. You can enter your steps manually.')
            : error === 'photo'
              ? (isAr ? 'ميزة قراءة الصور غير متاحة مؤقتاً. اكتب خطواتك يدوياً.' : 'Photo reading is temporarily unavailable. Enter your work manually.')
              : (isAr ? 'تعذر فحص الحل الآن. حاول مرة أخرى.' : 'Work feedback is temporarily unavailable. Try again.')}
        </LearningNotice>
      ) : null}
      {error === 'sign-in' ? <TurnlyButton label={isAr ? 'تسجيل الدخول' : 'Sign in'} onPress={() => router.push('/auth')}>{isAr ? 'تسجيل الدخول' : 'Sign in'}</TurnlyButton> : null}

      {feedback ? (
        <LearningCard style={styles.feedbackCard}>
          <Text style={[styles.resultTitle, { color: theme.text }, isAr && styles.rtl]}>{feedback.summary}</Text>
          {visibleWorkLines.map((line, index) => {
            const stepIndex = index + 1;
            const step = feedback.steps.find(item => item.index === stepIndex);
            const wrong = feedback.firstWrongStep === stepIndex;
            const statusColor = step?.status === 'correct' ? theme.success : step?.status === 'incorrect' ? theme.danger : theme.muted;
            return (
              <View key={`${stepIndex}-${step?.status ?? 'pending'}`} style={[
                styles.feedbackStep,
                isAr && styles.rowRtl,
                { borderColor: wrong ? theme.danger : theme.border, backgroundColor: wrong ? withAlpha(theme.danger, 0.12) : theme.surfaceSoft },
              ]}>
                <View style={[styles.statusMark, { backgroundColor: withAlpha(statusColor, 0.12) }]}>
                  <Ionicons name={step?.status === 'correct' ? 'checkmark' : step?.status === 'incorrect' ? 'close' : 'help'} size={16} color={statusColor} />
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={[styles.stepText, { color: theme.text }, isAr && styles.rtl]}>{line}</Text>
                  {wrong ? <Text style={[styles.firstWrong, { color: theme.danger }]}>{isAr ? 'أول خطوة تحتاج مراجعة' : 'FIRST STEP TO REVISIT'}</Text> : null}
                  {step?.explanation ? <Text style={[styles.explanation, { color: theme.muted }, isAr && styles.rtl]}>{step.explanation}</Text> : null}
                </View>
              </View>
            );
          })}
          {feedback.hint ? <LearningNotice>{feedback.hint}</LearningNotice> : null}
          <TurnlyButton variant="outline" label={isAr ? 'تعديل خطواتي' : 'Edit my steps'} onPress={() => { setFeedback(null); setOcrConfirmed(false); }} style={styles.editButton}>
            <Ionicons name="create-outline" size={17} color={theme.accent} />
            <Text style={{ color: theme.accent }}>{isAr ? 'تعديل خطواتي' : 'Edit my steps'}</Text>
          </TurnlyButton>
        </LearningCard>
      ) : null}

      {busy ? (
        <View style={[styles.busyCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <TurnlySkeleton style={{ width: 92, height: 10 }} />
          <Text style={{ color: theme.muted }}>{busy === 'photo' ? (isAr ? 'يجري قراءة الصورة…' : 'Reading the photo…') : (isAr ? 'يجري فحص الخطوات…' : 'Checking your steps…')}</Text>
        </View>
      ) : (
        <LearningPrimaryAction
          label={isAr ? 'راجع خطواتي' : 'Review my work'}
          icon={isAr ? 'arrow-back' : 'arrow-forward'}
          onPress={gradeWork}
          disabled={!questionText.trim() || !lines.some(line => line.trim()) || (!!ocrLines && !ocrConfirmed)}
        />
      )}
      {ocrLines && !ocrConfirmed ? (
        <Text style={[styles.smallPrint, { color: theme.muted }, isAr && styles.rtl]}>{isAr ? 'لن نقيّم الصورة قبل تأكيد النص المستخرج.' : 'Nothing is graded until you confirm the extracted text.'}</Text>
      ) : null}
    </LearningScreen>
  );
}

const styles = StyleSheet.create({
  screenContent: { gap: 13 },
  intro: { fontSize: 14, lineHeight: 22, marginTop: -5 },
  label: { fontSize: 15, fontFamily: 'Amiri_700Bold' },
  fieldTitle: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  photoActions: { flexDirection: 'row', gap: 7 },
  iconAction: { width: 38, height: 38, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  input: { borderWidth: 1, borderRadius: 13, paddingHorizontal: 12, paddingVertical: 10, fontFamily: 'Amiri_400Regular', fontSize: 15 },
  questionInput: { minHeight: 72, textAlignVertical: 'top' },
  lineEntry: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  lineNumber: { width: 22, paddingTop: 12, fontSize: 13 },
  stepInput: { flex: 1, minHeight: 48, textAlignVertical: 'top' },
  addLine: { alignSelf: 'flex-start', minHeight: 42, paddingHorizontal: 4, flexDirection: 'row', gap: 7 },
  photoPreview: { borderWidth: 1, borderRadius: 14, padding: 8, gap: 5, alignItems: 'flex-start' },
  photo: { width: 106, height: 80, borderRadius: 10 },
  photoCaption: { fontSize: 11 },
  confirmButton: { minHeight: 48, borderWidth: 1, borderRadius: 14, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  feedbackCard: { gap: 11 },
  resultTitle: { fontSize: 20, fontFamily: 'Amiri_700Bold' },
  feedbackStep: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, borderWidth: 1, borderRadius: 14, padding: 11 },
  statusMark: { width: 27, height: 27, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  stepText: { fontSize: 15, fontFamily: 'Amiri_700Bold', lineHeight: 23 },
  firstWrong: { fontSize: 10, fontFamily: 'Amiri_700Bold', letterSpacing: 0.4 },
  explanation: { fontSize: 13, lineHeight: 20 },
  editButton: { flexDirection: 'row', gap: 7 },
  busyCard: { minHeight: 54, borderWidth: 1, borderRadius: 16, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 11 },
  smallPrint: { fontSize: 12, textAlign: 'center' },
  rowRtl: { flexDirection: 'row-reverse' },
  rtl: { textAlign: 'right', writingDirection: 'rtl' },
});
