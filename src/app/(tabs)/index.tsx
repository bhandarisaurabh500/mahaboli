import Ionicons from '@expo/vector-icons/Ionicons';
import { Link } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { EntryCard } from '../../components/EntryCard';
import { SectionTitle } from '../../components/ui';
import { useStore } from '../../lib/store';
import { colors, page, radius, TOUCH } from '../../lib/theme';

export default function Home() {
  const { entries, loaded } = useStore();

  const stats = useMemo(
    () => ({
      total: entries.length,
      dialects: new Set(entries.map((e) => e.dialect)).size,
      audio: entries.filter((e) => e.audioUri).length,
    }),
    [entries],
  );

  return (
    <ScrollView contentContainerStyle={page}>
      <View style={s.hero}>
        <Text style={s.heroTitle} accessibilityRole="header">
          महाबोली
        </Text>
        <Text style={s.heroSub}>महाराष्ट्रातील बोलींचे जतन, संकलन व भाषांतर</Text>
        <Text style={s.heroBody}>
          प्रत्येक गावाची बोली वेगळी, प्रत्येक शब्दामागे एक संस्कृती. तुमच्या आजी-आजोबांचे शब्द, म्हणी, ओव्या
          इथे नोंदवा — पुढच्या पिढीसाठी जतन करूया.
        </Text>
        <Link href="/contribute" asChild>
          <Pressable style={s.cta} accessibilityRole="link">
            <Ionicons name="create-outline" size={20} color={colors.primary} />
            <Text style={s.ctaText}>आता योगदान द्या</Text>
          </Pressable>
        </Link>
      </View>

      <View style={s.stats}>
        <Stat n={stats.total} label="नोंदी" />
        <Stat n={stats.dialects} label="बोली" />
        <Stat n={stats.audio} label="ध्वनिमुद्रणे" />
      </View>

      <SectionTitle>कसे योगदान द्यावे?</SectionTitle>
      <Step n="१" title="बोली निवडा" body="तुमची बोली आणि गाव/जिल्हा निवडा." />
      <Step n="२" title="शब्द / वाक्य लिहा" body="बोलीतील शब्द आणि त्याचा प्रमाण मराठीतील अर्थ लिहा." />
      <Step n="३" title="आवाज नोंदवा" body="उच्चार तुमच्या आवाजात रेकॉर्ड करा (ऐच्छिक)." />

      <SectionTitle>अलीकडील नोंदी</SectionTitle>
      {!loaded ? (
        <Text style={s.empty}>नोंदी लोड होत आहेत…</Text>
      ) : entries.length === 0 ? (
        <Text style={s.empty}>अजून एकही नोंद नाही. पहिली नोंद तुमचीच असू द्या!</Text>
      ) : (
        entries.slice(0, 5).map((e) => <EntryCard key={e.id} entry={e} />)
      )}
    </ScrollView>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <View style={s.stat}>
      <Text style={s.statN}>{n.toLocaleString('mr-IN')}</Text>
      <Text style={s.statL}>{label}</Text>
    </View>
  );
}

function Step({ n, title, body }: { n: string; title: string; body: string }) {
  return (
    <View style={s.step}>
      <Text style={s.stepN}>{n}</Text>
      <View style={{ flex: 1 }}>
        <Text style={s.stepT}>{title}</Text>
        <Text style={s.stepB}>{body}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  hero: { backgroundColor: colors.primary, borderRadius: radius.lg, padding: 22 },
  heroTitle: { color: colors.white, fontSize: 34, lineHeight: 50, fontWeight: '800' },
  heroSub: { color: colors.white, fontSize: 16, lineHeight: 24, marginTop: 2, fontWeight: '600' },
  heroBody: { color: colors.white, fontSize: 16, lineHeight: 25, marginTop: 14 },
  cta: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.sm,
    minHeight: TOUCH + 4,
    alignItems: 'center',
    marginTop: 18,
  },
  ctaText: { color: colors.primary, fontSize: 17, lineHeight: 26, fontWeight: '800' },
  stats: { flexDirection: 'row', marginTop: 14, gap: 10 },
  stat: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 14,
    alignItems: 'center',
  },
  statN: { fontSize: 24, fontWeight: '800', color: colors.primary },
  statL: { fontSize: 14, lineHeight: 21, color: colors.muted, marginTop: 2 },
  step: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 8,
    alignItems: 'center',
  },
  stepN: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.accentSoft,
    color: colors.accent,
    textAlign: 'center',
    lineHeight: 36,
    fontSize: 18,
    fontWeight: '800',
    marginRight: 12,
    overflow: 'hidden',
  },
  stepT: { fontSize: 17, lineHeight: 26, fontWeight: '700', color: colors.text },
  stepB: { fontSize: 15, lineHeight: 23, color: colors.muted, marginTop: 2 },
  empty: { color: colors.muted, fontSize: 16, lineHeight: 24, textAlign: 'center', paddingVertical: 20 },
});
