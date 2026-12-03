import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AudioPlayButton } from '../../components/audio';
import { Button, Card } from '../../components/ui';
import { typeLabel } from '../../lib/data';
import { confirmAsk, notify } from '../../lib/notify';
import { useStore } from '../../lib/store';
import { colors, page, radius } from '../../lib/theme';

export default function EntryDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { get, remove, loaded } = useStore();
  const entry = get(id);

  if (!entry) {
    return (
      <View style={page}>
        <Text style={s.muted}>{loaded ? 'नोंद सापडली नाही.' : 'लोड होत आहे…'}</Text>
      </View>
    );
  }

  const del = async () => {
    const ok = await confirmAsk('नोंद हटवायची?', 'ही नोंद कायमची हटवली जाईल.', 'हटवा', 'रद्द', true);
    if (!ok) return;
    try {
      await remove(entry.id);
    } catch {
      notify('त्रुटी', 'नोंद हटवता आली नाही. पुन्हा प्रयत्न करा.');
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace('/browse');
  };

  return (
    <ScrollView contentContainerStyle={page}>
      <View style={s.tags}>
        <Text style={s.badge}>{entry.dialect}</Text>
        <Text style={s.type}>{typeLabel(entry.type)}</Text>
      </View>

      <Text style={s.text} accessibilityRole="header">
        {entry.text}
      </Text>
      {entry.audioUri ? (
        <View style={{ marginTop: 12 }}>
          <AudioPlayButton uri={entry.audioUri} />
        </View>
      ) : null}

      <Card style={{ marginTop: 18 }}>
        <Row label="प्रमाण मराठी" value={entry.meaning} />
        <Row label="English" value={entry.english} />
        <Row label="उदाहरण" value={entry.example} />
        <Row label="ठिकाण" value={[entry.place, entry.region].filter(Boolean).join(', ')} />
        <Row
          label="योगदानकर्ते"
          value={[entry.contributor, entry.age ? `वय ${entry.age}` : ''].filter(Boolean).join(', ')}
        />
        <Row label="दिनांक" value={new Date(entry.createdAt).toLocaleDateString('mr-IN')} last />
      </Card>

      <Button title="नोंद हटवा" variant="dangerOutline" onPress={del} style={{ marginTop: 32 }} />
    </ScrollView>
  );
}

function Row({ label, value, last }: { label: string; value?: string; last?: boolean }) {
  if (!value) return null;
  return (
    <View style={[s.row, !last && s.rowBorder]}>
      <Text style={s.rowL}>{label}</Text>
      <Text style={s.rowV}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  muted: { color: colors.muted, fontSize: 16 },
  tags: { flexDirection: 'row', alignItems: 'center' },
  badge: {
    backgroundColor: colors.primarySoft,
    color: colors.primaryDark,
    fontWeight: '700',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  type: { marginLeft: 10, fontSize: 15, color: colors.muted },
  text: { fontSize: 28, fontWeight: '800', color: colors.text, marginTop: 12, lineHeight: 40 },
  row: { paddingVertical: 10 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowL: { fontSize: 14, lineHeight: 21, color: colors.muted, marginBottom: 3 },
  rowV: { fontSize: 17, color: colors.text, lineHeight: 26 },
});
