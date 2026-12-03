import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TurnlyText as Text } from '../../src/components/TurnlyText';
import { TurnlyTouchableOpacity as TouchableOpacity } from '../../src/components/TurnlyTouchable';
import { useT } from '../../src/config/LanguageContext';
import { useAppTheme } from '../../src/theme/ThemeContext';
import { ITEM_BY_ID, UNIT_BY_ID } from '../../src/learning/khan/course';
import { isItemDone, itemHref } from '../../src/learning/khan/progress';
import { useKhan } from '../../src/learning/khan/useKhan';
import { KindBadge, formatBytes, formatClock, styles as ui } from '../../src/learning/khan/KhanUI';

type Tab = 'bookmarks' | 'downloads';

/** Bookmarks tab: saved items and the downloads list with sizes and settings. */
export default function SavedScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useAppTheme();
  const { isAr } = useT();
  const khan = useKhan();
  const [tab, setTab] = useState<Tab>('bookmarks');
  const [editing, setEditing] = useState(false);

  const bookmarks = khan.state.bookmarks.map(bookmark => ITEM_BY_ID.get(bookmark.itemId)).filter((item): item is NonNullable<typeof item> => !!item);
  const downloads = Object.keys(khan.state.downloads).map(id => ITEM_BY_ID.get(id)).filter((item): item is NonNullable<typeof item> => !!item);
  const list = tab === 'bookmarks' ? bookmarks : downloads;
  const totalBytes = downloads.reduce((sum, item) => sum + (item.video?.bytes ?? 0), 0);

  return (
    <View style={[s.root, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={[s.content, { paddingTop: insets.top + 14, paddingBottom: insets.bottom + 130 }]} showsVerticalScrollIndicator={false}>
        <View style={s.head}>
          <Text style={[s.title, { color: theme.text }]}>{isAr ? 'المحفوظات' : 'Bookmarks'}</Text>
          <View style={{ flex: 1 }} />
          {list.length ? (
            <TouchableOpacity testID="saved-edit" onPress={() => setEditing(value => !value)}>
              <Text style={[s.link, { color: theme.accent }]}>{editing ? (isAr ? 'تم' : 'Done') : (isAr ? 'تعديل' : 'Edit')}</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity testID="saved-settings" accessibilityLabel={isAr ? 'إعدادات التنزيل' : 'Download settings'} onPress={() => router.push('/learn/download-settings' as never)} style={[s.iconBtn, { backgroundColor: theme.surface }]}>
            <Ionicons name="settings-outline" size={18} color={theme.text} />
          </TouchableOpacity>
        </View>

        <View style={[s.segment, { backgroundColor: theme.surface }]}>
          {(['bookmarks', 'downloads'] as Tab[]).map(option => (
            <TouchableOpacity key={option} testID={`saved-tab-${option}`} onPress={() => { setTab(option); setEditing(false); }}
              style={[s.segBtn, tab === option && { backgroundColor: theme.accent }]}>
              <Text style={[s.segText, { color: tab === option ? theme.primaryInk : theme.text }]}>
                {option === 'bookmarks' ? (isAr ? `المحفوظة (${bookmarks.length})` : `Saved (${bookmarks.length})`) : (isAr ? `التنزيلات (${downloads.length})` : `Downloads (${downloads.length})`)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {tab === 'downloads' ? (
          <View style={[s.note, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Ionicons name="cloud-done-outline" size={18} color={theme.accent} />
            <Text style={[s.noteText, { color: theme.muted }, isAr && ui.rtl]}>
              {isAr
                ? `كل فيديوهات الدروس مضمّنة بالتطبيق وتشتغل بدون إنترنت. المساحة: ${formatBytes(totalBytes, isAr)}.`
                : `All lesson videos are built into the app and play offline. Space: ${formatBytes(totalBytes, isAr)}.`}
            </Text>
          </View>
        ) : null}

        {list.length === 0 ? (
          <View style={[s.empty, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Ionicons name={tab === 'bookmarks' ? 'bookmark-outline' : 'download-outline'} size={34} color={theme.muted} />
            <Text style={[s.emptyTitle, { color: theme.text }]}>{tab === 'bookmarks' ? (isAr ? 'ما حفظت إشي بعد' : 'Nothing saved yet') : (isAr ? 'ما في تنزيلات' : 'No downloads')}</Text>
            <Text style={[s.noteText, { color: theme.muted, textAlign: 'center' }]}>
              {tab === 'bookmarks'
                ? (isAr ? 'اضغط على أيقونة الحفظ بأي فيديو أو مقالة لترجعله بسرعة.' : 'Tap the bookmark on any video or article to come back to it quickly.')
                : (isAr ? 'اضغط "تنزيل" تحت أي فيديو لتضيفه هون.' : 'Tap “Download” under any video to add it here.')}
            </Text>
            <TouchableOpacity testID="saved-explore" onPress={() => router.push('/(tabs)/explore' as never)} style={[s.cta, { backgroundColor: theme.accent }]}>
              <Text style={[s.ctaText, { color: theme.primaryInk }]}>{isAr ? 'استكشف الدروس' : 'Explore lessons'}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={[s.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            {list.map(item => (
              <TouchableOpacity key={item.id} testID={`saved-item-${item.id}`} disabled={editing} onPress={() => router.push(itemHref(item) as never)} style={s.row}>
                <KindBadge kind={item.kind} size={36} done={item.kind !== 'exercise' && isItemDone(khan.state, item)} />
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={2} style={[s.rowTitle, { color: theme.text }, isAr && ui.rtl]}>{isAr ? item.titleAr : item.titleEn}</Text>
                  <Text style={[s.meta, { color: theme.muted }, isAr && ui.rtl]}>
                    {`${isAr ? 'الوحدة' : 'Unit'} ${UNIT_BY_ID.get(item.unitId)?.number ?? ''}`}
                    {item.durationSec ? ` · ${formatClock(item.durationSec)}` : ''}
                    {item.video ? ` · ${formatBytes(item.video.bytes, isAr)}` : ''}
                  </Text>
                </View>
                {editing ? (
                  <TouchableOpacity testID={`saved-remove-${item.id}`} accessibilityLabel={isAr ? 'إزالة' : 'Remove'}
                    onPress={() => void (tab === 'bookmarks' ? khan.toggleBookmark(item.id) : khan.setDownloaded(item.id, null, false))}>
                    <Ionicons name="remove-circle" size={24} color={theme.coral} />
                  </TouchableOpacity>
                ) : tab === 'downloads' || khan.state.downloads[item.id] ? (
                  <Ionicons name="checkmark-done-circle" size={20} color={theme.accent} />
                ) : null}
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 12 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontSize: 30, fontWeight: '800' },
  link: { fontSize: 15, fontWeight: '700' },
  iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  segment: { flexDirection: 'row', borderRadius: 16, padding: 4 },
  segBtn: { flex: 1, borderRadius: 12, paddingVertical: 10, alignItems: 'center' },
  segText: { fontSize: 14, fontWeight: '700' },
  note: { flexDirection: 'row', gap: 10, alignItems: 'center', borderWidth: 1, borderRadius: 16, padding: 12 },
  noteText: { flex: 1, fontSize: 13, lineHeight: 19 },
  empty: { alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 20, padding: 24 },
  emptyTitle: { fontSize: 17, fontWeight: '800' },
  cta: { borderRadius: 14, paddingHorizontal: 18, paddingVertical: 11, marginTop: 4 },
  ctaText: { fontSize: 14, fontWeight: '800' },
  card: { borderWidth: 1, borderRadius: 20, padding: 14, gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  rowTitle: { fontSize: 15, fontWeight: '700' },
  meta: { fontSize: 12, marginTop: 2 },
});
