import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { typeLabel } from '../lib/data';
import type { Entry } from '../lib/store';
import { colors, radius } from '../lib/theme';

export function EntryCard({ entry }: { entry: Entry }) {
  return (
    <Link href={{ pathname: '/entry/[id]', params: { id: entry.id } }} asChild>
      <Pressable style={({ pressed }) => [s.card, pressed && { opacity: 0.8 }]}>
        <View style={s.top}>
          <Text style={s.badge}>{entry.dialect}</Text>
          <Text style={s.type}>{typeLabel(entry.type)}</Text>
          {entry.audioUri ? <Text style={s.audio}>🔊</Text> : null}
        </View>
        <Text style={s.text} numberOfLines={2}>
          {entry.text}
        </Text>
        <Text style={s.meaning} numberOfLines={2}>
          अर्थ: {entry.meaning}
        </Text>
        {entry.place || entry.region ? (
          <Text style={s.place}>📍 {[entry.place, entry.region].filter(Boolean).join(', ')}</Text>
        ) : null}
      </Pressable>
    </Link>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 10,
  },
  top: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  badge: {
    backgroundColor: colors.primarySoft,
    color: colors.primaryDark,
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  type: { marginLeft: 8, fontSize: 12, color: colors.muted },
  audio: { marginLeft: 'auto', fontSize: 14 },
  text: { fontSize: 18, fontWeight: '700', color: colors.text },
  meaning: { fontSize: 14, color: colors.text, marginTop: 4 },
  place: { fontSize: 12, color: colors.muted, marginTop: 6 },
});
