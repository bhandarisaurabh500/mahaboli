import Ionicons from '@expo/vector-icons/Ionicons';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { typeLabel } from '../lib/data';
import type { Entry } from '../lib/store';
import { colors, radius } from '../lib/theme';

export function EntryCard({ entry }: { entry: Entry }) {
  const where = [entry.place, entry.region].filter(Boolean).join(', ');
  const spoken = [
    `${entry.dialect}, ${typeLabel(entry.type)}`,
    entry.text,
    `अर्थ: ${entry.meaning}`,
    where,
    entry.audioUri ? 'आवाज उपलब्ध' : '',
  ]
    .filter(Boolean)
    .join('. ');

  return (
    <Link href={{ pathname: '/entry/[id]', params: { id: entry.id } }} asChild>
      <Pressable
        style={s.card}
        accessibilityRole="link"
        accessibilityLabel={spoken}
      >
        <View style={s.top}>
          <Text style={s.badge}>{entry.dialect}</Text>
          <Text style={s.type}>{typeLabel(entry.type)}</Text>
          {entry.audioUri ? (
            <Ionicons name="volume-high" size={18} color={colors.accent} style={s.audio} />
          ) : null}
        </View>
        <Text style={s.text} numberOfLines={2}>
          {entry.text}
        </Text>
        <Text style={s.meaning} numberOfLines={2}>
          अर्थ: {entry.meaning}
        </Text>
        {where ? (
          <View style={s.placeRow}>
            <Ionicons name="location-outline" size={15} color={colors.muted} />
            <Text style={s.place}>{where}</Text>
          </View>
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
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  type: { marginLeft: 8, fontSize: 14, lineHeight: 21, color: colors.muted },
  audio: { marginLeft: 'auto' },
  text: { fontSize: 19, lineHeight: 29, fontWeight: '700', color: colors.text },
  meaning: { fontSize: 16, lineHeight: 24, color: colors.text, marginTop: 2 },
  placeRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  place: { fontSize: 14, lineHeight: 21, color: colors.muted },
});
