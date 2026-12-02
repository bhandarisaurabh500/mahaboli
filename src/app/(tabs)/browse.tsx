import { useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, View } from 'react-native';
import { EntryCard } from '../../components/EntryCard';
import { Chip, Input } from '../../components/ui';
import { useStore } from '../../lib/store';
import { colors } from '../../lib/theme';

export default function Browse() {
  const { entries } = useStore();
  const [q, setQ] = useState('');
  const [dialect, setDialect] = useState<string | null>(null);

  const dialects = useMemo(() => Array.from(new Set(entries.map((e) => e.dialect))).sort(), [entries]);

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return entries.filter((e) => {
      if (dialect && e.dialect !== dialect) return false;
      if (!needle) return true;
      return [e.text, e.meaning, e.english, e.example, e.place]
        .filter(Boolean)
        .some((v) => v!.toLowerCase().includes(needle));
    });
  }, [entries, q, dialect]);

  return (
    <FlatList
      data={results}
      keyExtractor={(e) => e.id}
      contentContainerStyle={s.page}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View>
          <Input
            placeholder="🔍 शब्द, अर्थ किंवा गाव शोधा…"
            value={q}
            onChangeText={setQ}
            autoCorrect={false}
          />
          <Text style={s.hint}>
            भाषांतर: प्रमाण मराठी शब्द शोधा (उदा. "मुलगा") — वेगवेगळ्या बोलींतील त्याचे रूप दिसेल.
          </Text>
          {dialects.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
              <Chip label="सर्व" active={!dialect} onPress={() => setDialect(null)} />
              {dialects.map((d) => (
                <Chip key={d} label={d} active={dialect === d} onPress={() => setDialect(dialect === d ? null : d)} />
              ))}
            </ScrollView>
          ) : null}
          <Text style={s.count}>{results.length} नोंदी</Text>
        </View>
      }
      renderItem={({ item }) => <EntryCard entry={item} />}
      ListEmptyComponent={
        <Text style={s.empty}>
          {entries.length === 0 ? 'शब्दकोश अजून रिकामा आहे. "योगदान" मधून पहिली नोंद करा.' : 'काहीही सापडले नाही.'}
        </Text>
      }
    />
  );
}

const s = StyleSheet.create({
  page: { padding: 16, paddingBottom: 40, width: '100%', maxWidth: 760, alignSelf: 'center' },
  hint: { fontSize: 13, color: colors.muted, marginTop: 8, lineHeight: 19 },
  count: { fontSize: 13, color: colors.muted, marginVertical: 8 },
  empty: { textAlign: 'center', color: colors.muted, fontSize: 15, paddingVertical: 30 },
});
