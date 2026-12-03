import React from 'react';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import { TurnlyText as Text } from '../../src/components/TurnlyText';
import { useT } from '../../src/config/LanguageContext';
import { useAppTheme } from '../../src/theme/ThemeContext';
import { ITEM_BY_ID } from '../../src/learning/khan/course';
import type { DownloadSettings } from '../../src/learning/khan/mastery';
import { useKhan } from '../../src/learning/khan/useKhan';
import { ScreenHeader, formatBytes, styles as ui } from '../../src/learning/khan/KhanUI';

/** Download settings. Lesson videos ship inside the app, so they always play offline. */
export default function DownloadSettingsScreen() {
  const { theme } = useAppTheme();
  const { isAr } = useT();
  const khan = useKhan();
  const saved = Object.keys(khan.state.downloads).map(id => ITEM_BY_ID.get(id)).filter(Boolean);
  const totalBytes = saved.reduce((sum, item) => sum + (item?.video?.bytes ?? 0), 0);
  const rows: { key: keyof DownloadSettings; en: string; ar: string; detailEn: string; detailAr: string }[] = [
    { key: 'autoDownload', en: 'Save bookmarked videos', ar: 'احفظ الفيديوهات المحفوظة', detailEn: 'Mark a video as downloaded when you bookmark it', detailAr: 'اعتبر الفيديو منزّل لما تحفظه' },
    { key: 'wifiOnly', en: 'Wi-Fi only', ar: 'على الواي فاي فقط', detailEn: 'For future downloadable content', detailAr: 'للمحتوى القابل للتنزيل مستقبلًا' },
    { key: 'hd', en: 'High quality video', ar: 'فيديو بجودة عالية', detailEn: 'Play lessons in their original quality', detailAr: 'شغّل الدروس بجودتها الأصلية' },
  ];

  return (
    <View style={[s.root, { backgroundColor: theme.bg }]}>
      <ScreenHeader isAr={isAr} title={isAr ? 'إعدادات التنزيل' : 'Download settings'} />
      <ScrollView contentContainerStyle={s.content}>
        <View style={[s.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[s.title, { color: theme.text }, isAr && ui.rtl]}>{isAr ? 'متاحة بدون إنترنت' : 'Available offline'}</Text>
          <Text style={[s.detail, { color: theme.muted }, isAr && ui.rtl]}>
            {isAr
              ? 'كل فيديوهات الدروس مضمّنة داخل التطبيق، فبتشتغل بدون إنترنت حتى لو ما نزّلتها.'
              : 'Every lesson video is built into the app, so it plays without internet even if you don’t download it.'}
          </Text>
          <Text style={[s.detail, { color: theme.text }, isAr && ui.rtl]}>
            {isAr ? `${saved.length} فيديو بقائمة التنزيلات · ${formatBytes(totalBytes, isAr)}` : `${saved.length} videos in Downloads · ${formatBytes(totalBytes, isAr)}`}
          </Text>
        </View>
        <View style={[s.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          {rows.map(row => (
            <View key={row.key} style={s.row}>
              <View style={{ flex: 1 }}>
                <Text style={[s.rowTitle, { color: theme.text }, isAr && ui.rtl]}>{isAr ? row.ar : row.en}</Text>
                <Text style={[s.detail, { color: theme.muted }, isAr && ui.rtl]}>{isAr ? row.detailAr : row.detailEn}</Text>
              </View>
              <Switch testID={`dl-${row.key}`} value={khan.state.settings[row.key]} onValueChange={value => void khan.setSettings({ [row.key]: value })}
                trackColor={{ true: theme.accent, false: theme.surfaceSoft }} />
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 48, gap: 14 },
  card: { borderWidth: 1, borderRadius: 20, padding: 16, gap: 8 },
  title: { fontSize: 16, fontWeight: '800' },
  detail: { fontSize: 13, lineHeight: 19 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  rowTitle: { fontSize: 15, fontWeight: '700' },
});
