import { router, useLocalSearchParams } from 'expo-router';
import { Alert, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AudioPlayButton } from '../../components/audio';
import { Button, Card } from '../../components/ui';
import { typeLabel } from '../../lib/data';
import { useStore } from '../../lib/store';
import { colors, radius } from '../../lib/theme';

export default function EntryDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { get, remove } = useStore();
  const entry = get(id);

  if (!entry) {
    return (
      <View style={s.page}>
        <Text style={s.muted}>नोंद सापडली नाही.</Text>
      </View>
    );
  }

  const del = () => {
    const doDelete = async () => {
      await remove(entry.id);
      if (router.canGoBack()) router.back();
      else router.replace('/browse');
    };
    if (Platform.OS === 'web') {
      if (window.confirm('ही नोंद हटवायची?')) doDelete();
      return;
    }
    Alert.alert('नोंद हटवायची?', 'ही नोंद कायमची हटवली जाईल.', [
      { text: 'रद्द', style: 'cancel' },
      { text: 'हटवा', style: 'destructive', onPress: doDelete },
    ]);
  };

  return (
    <ScrollView contentContainerStyle={s.page}>
      <View style={s.tags}>
        <Text style={s.badge}>{entry.dialect}</Text>
        <Text style={s.type}>{typeLabel(entry.type)}</Text>
      </View>

      <Text style={s.text}>{entry.text}</Text>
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

      <Button title="नोंद हटवा" variant="danger" onPress={del} style={{ marginTop: 24 }} />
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
  page: { padding: 16, paddingBottom: 40, width: '100%', maxWidth: 760, alignSelf: 'center' },
  muted: { color: colors.muted, fontSize: 15 },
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
  type: { marginLeft: 10, color: colors.muted },
  text: { fontSize: 28, fontWeight: '800', color: colors.text, marginTop: 12, lineHeight: 40 },
  row: { paddingVertical: 10 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowL: { fontSize: 13, color: colors.muted, marginBottom: 3 },
  rowV: { fontSize: 16, color: colors.text, lineHeight: 23 },
});
