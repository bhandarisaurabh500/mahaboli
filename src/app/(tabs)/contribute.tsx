import { router } from 'expo-router';
import { useState } from 'react';
import { confirmAsk, notify } from '../../lib/notify';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AudioRecorderBox } from '../../components/audio';
import { Button, Card, Chip, Input, Label } from '../../components/ui';
import { DIALECTS, ENTRY_TYPES, REGIONS, type EntryType } from '../../lib/data';
import { saveErrorMessage, useStore } from '../../lib/store';
import { colors } from '../../lib/theme';

const EMPTY = {
  type: 'word' as EntryType,
  dialect: '',
  otherDialect: '',
  region: '',
  place: '',
  text: '',
  meaning: '',
  english: '',
  example: '',
  audioUri: undefined as string | undefined,
  contributor: '',
  age: '',
  consent: false,
};

export default function Contribute() {
  const { add } = useStore();
  const [f, setF] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof typeof EMPTY>(k: K, v: (typeof EMPTY)[K]) => setF((p) => ({ ...p, [k]: v }));

  const dialect = f.dialect === 'इतर' ? f.otherDialect.trim() : f.dialect;

  const submit = async () => {
    const missing: string[] = [];
    if (!dialect) missing.push('बोली');
    if (!f.text.trim()) missing.push('बोलीतील मजकूर');
    if (!f.meaning.trim()) missing.push('प्रमाण मराठी अर्थ');
    if (!f.consent) missing.push('संमती');
    if (missing.length) {
      notify('माहिती अपूर्ण', `कृपया भरा: ${missing.join(', ')}`);
      return;
    }
    setSaving(true);
    try {
      const entry = await add({
        type: f.type,
        dialect,
        region: f.region,
        place: f.place.trim(),
        text: f.text.trim(),
        meaning: f.meaning.trim(),
        english: f.english.trim() || undefined,
        example: f.example.trim() || undefined,
        audioUri: f.audioUri,
        contributor: f.contributor.trim() || undefined,
        age: f.age.trim() || undefined,
      });
      // keep dialect/region/place/name for faster repeated entries
      setF((p) => ({ ...EMPTY, dialect: p.dialect, otherDialect: p.otherDialect, region: p.region, place: p.place, contributor: p.contributor, age: p.age, consent: p.consent }));
      const view = await confirmAsk('धन्यवाद! 🙏', 'तुमची नोंद जतन झाली. ती आता पाहायची?', 'नोंद पहा', 'आणखी एक नोंद');
      if (view) router.push({ pathname: '/entry/[id]', params: { id: entry.id } });
    } catch (e) {
      notify('नोंद जतन झाली नाही', saveErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
        <Text style={s.intro}>
          तुमच्या बोलीतील शब्द, म्हण, वाक्य किंवा ओवी नोंदवा. <Text style={{ color: colors.danger }}>*</Text> असलेली
          माहिती आवश्यक आहे.
        </Text>

        <Card>
          <Text style={s.cardTitle}>१. बोली आणि ठिकाण</Text>
          <Label required>बोली</Label>
          <View style={s.chips}>
            {[...DIALECTS, 'इतर'].map((d) => (
              <Chip key={d} label={d} active={f.dialect === d} onPress={() => set('dialect', d)} />
            ))}
          </View>
          {f.dialect === 'इतर' ? (
            <Input placeholder="बोलीचे नाव लिहा" value={f.otherDialect} onChangeText={(v) => set('otherDialect', v)} />
          ) : null}

          <Label>प्रदेश</Label>
          <View style={s.chips}>
            {REGIONS.map((r) => (
              <Chip key={r} label={r} active={f.region === r} onPress={() => set('region', f.region === r ? '' : r)} />
            ))}
          </View>

          <Label>गाव / तालुका / जिल्हा</Label>
          <Input placeholder="उदा. कणकवली, सिंधुदुर्ग" value={f.place} onChangeText={(v) => set('place', v)} />
        </Card>

        <Card style={s.gap}>
          <Text style={s.cardTitle}>२. नोंद</Text>
          <Label required>प्रकार</Label>
          <View style={s.chips}>
            {ENTRY_TYPES.map((t) => (
              <Chip key={t.key} label={t.label} active={f.type === t.key} onPress={() => set('type', t.key)} />
            ))}
          </View>

          <Label required>बोलीतील मजकूर</Label>
          <Input
            placeholder="उदा. काय बे, कुठी चालला?"
            value={f.text}
            onChangeText={(v) => set('text', v)}
            multiline={f.type !== 'word'}
          />

          <Label required>प्रमाण मराठीतील अर्थ</Label>
          <Input
            placeholder="उदा. काय रे, कुठे चाललास?"
            value={f.meaning}
            onChangeText={(v) => set('meaning', v)}
            multiline={f.type !== 'word'}
          />

          <Label>इंग्रजी अर्थ (ऐच्छिक)</Label>
          <Input placeholder="English meaning" value={f.english} onChangeText={(v) => set('english', v)} />

          {f.type === 'word' || f.type === 'phrase' ? (
            <>
              <Label>वापराचे उदाहरण</Label>
              <Input
                placeholder="हा शब्द वाक्यात कसा वापरतात?"
                value={f.example}
                onChangeText={(v) => set('example', v)}
                multiline
              />
            </>
          ) : null}
        </Card>

        <Card style={s.gap}>
          <Text style={s.cardTitle}>३. उच्चार (आवाज)</Text>
          <View style={{ height: 10 }} />
          <AudioRecorderBox uri={f.audioUri} onChange={(u) => set('audioUri', u)} />
        </Card>

        <Card style={s.gap}>
          <Text style={s.cardTitle}>४. तुमची माहिती</Text>
          <Label>नाव (ऐच्छिक)</Label>
          <Input placeholder="तुमचे नाव" value={f.contributor} onChangeText={(v) => set('contributor', v)} />
          <Label>वय (ऐच्छिक)</Label>
          <Input placeholder="उदा. ४५" keyboardType="number-pad" value={f.age} onChangeText={(v) => set('age', v)} />

          <Pressable style={s.consent} onPress={() => set('consent', !f.consent)}>
            <View style={[s.box, f.consent && s.boxOn]}>{f.consent ? <Text style={s.tick}>✓</Text> : null}</View>
            <Text style={s.consentText}>
              मी दिलेली माहिती व आवाज बोलींच्या जतनासाठी सार्वजनिकरीत्या वापरण्यास संमती देतो/देते.
            </Text>
          </Pressable>
        </Card>

        <Button title={saving ? 'जतन होत आहे…' : 'नोंद सबमिट करा'} onPress={submit} disabled={saving} style={s.gap} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  page: { padding: 16, paddingBottom: 48, width: '100%', maxWidth: 760, alignSelf: 'center' },
  intro: { fontSize: 15, color: colors.text, lineHeight: 22, marginBottom: 14 },
  cardTitle: { fontSize: 17, fontWeight: '800', color: colors.primary },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  gap: { marginTop: 14 },
  consent: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 18 },
  box: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.primary,
    marginRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  boxOn: { backgroundColor: colors.primary },
  tick: { color: colors.white, fontWeight: '800' },
  consentText: { flex: 1, fontSize: 14, color: colors.text, lineHeight: 21 },
});
