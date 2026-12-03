import { router } from 'expo-router';
import { useCallback, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AudioRecorderBox } from '../../components/audio';
import { Banner, Button, Card, Chip, ChipGroup, FieldError, Input, Label } from '../../components/ui';
import { DIALECTS, ENTRY_TYPES, OTHER_DIALECT, REGIONS, type EntryType } from '../../lib/data';
import { confirmAsk, notify } from '../../lib/notify';
import { LOAD_FAILED_MESSAGE, saveErrorMessage, useStore } from '../../lib/store';
import { colors, page, radius } from '../../lib/theme';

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

type Field = 'dialect' | 'text' | 'meaning' | 'consent';
const MISSING: Record<Field, string> = {
  dialect: 'बोली निवडा.',
  text: 'बोलीतील शब्द / वाक्य लिहा.',
  meaning: 'प्रमाण मराठीतील अर्थ लिहा.',
  consent: 'पुढे जाण्यासाठी संमतीवर खूण करा.',
};

export default function Contribute() {
  const { add, loaded, loadFailed, online } = useStore();
  const consentText = online
    ? 'मी दिलेली माहिती, नाव, वय व आवाज महाबोलीच्या सार्वजनिक शब्दकोशात दाखवण्यास संमती देतो/देते.'
    : 'मी दिलेली माहिती व आवाज बोलींच्या जतनासाठी वापरण्यास संमती देतो/देते.';
  const [f, setF] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [audioBusy, setAudioBusy] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const sectionY = useRef<Partial<Record<Field, number>>>({});

  const set = <K extends keyof typeof EMPTY>(k: K, v: (typeof EMPTY)[K]) => {
    setF((p) => ({ ...p, [k]: v }));
    if (k in MISSING) setErrors((e) => ({ ...e, [k]: undefined }));
    if (k === 'otherDialect') setErrors((e) => ({ ...e, dialect: undefined }));
  };
  const onBusyChange = useCallback((b: boolean) => setAudioBusy(b), []);
  // Card positions inside the scroll view, used to jump to the first field that needs attention.
  const remember =
    (...keys: Field[]) =>
    (e: { nativeEvent: { layout: { y: number } } }) => {
      for (const k of keys) sectionY.current[k] = e.nativeEvent.layout.y;
    };

  const dialect = f.dialect === OTHER_DIALECT ? f.otherDialect.trim() : f.dialect;
  const blocked = saving || audioBusy || !loaded || loadFailed;

  const submit = async () => {
    if (blocked) return;
    const next: Partial<Record<Field, string>> = {};
    if (!dialect) next.dialect = MISSING.dialect;
    if (!f.text.trim()) next.text = MISSING.text;
    if (!f.meaning.trim()) next.meaning = MISSING.meaning;
    if (!f.consent) next.consent = MISSING.consent;
    const first = (['dialect', 'text', 'meaning', 'consent'] as Field[]).find((k) => next[k]);
    if (first) {
      setErrors(next);
      const y = sectionY.current[first];
      if (y !== undefined) scroller.current?.scrollTo({ y: Math.max(0, y - 12), animated: true });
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
      // Keep dialect/region/place/name for faster repeated entries.
      setF((p) => ({
        ...EMPTY,
        dialect: p.dialect,
        otherDialect: p.otherDialect,
        region: p.region,
        place: p.place,
        contributor: p.contributor,
        age: p.age,
        consent: p.consent,
      }));
      setErrors({});
      scroller.current?.scrollTo({ y: 0, animated: true });
      const view = await confirmAsk('धन्यवाद!', 'तुमची नोंद जतन झाली. ती आता पाहायची?', 'नोंद पहा', 'आणखी एक नोंद');
      if (view) router.push({ pathname: '/entry/[id]', params: { id: entry.id } });
    } catch (e) {
      notify('नोंद जतन झाली नाही', saveErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const submitTitle = saving
    ? 'जतन होत आहे…'
    : audioBusy
      ? 'आधी रेकॉर्डिंग थांबवा'
      : !loaded
        ? 'नोंदी लोड होत आहेत…'
        : 'नोंद सबमिट करा';

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView ref={scroller} contentContainerStyle={page} keyboardShouldPersistTaps="handled">
        {loadFailed ? <Banner>{LOAD_FAILED_MESSAGE}</Banner> : null}
        <Text style={s.intro}>
          तुमच्या बोलीतील शब्द, म्हण, वाक्य किंवा ओवी नोंदवा. <Text style={{ color: colors.danger }}>*</Text> असलेली
          माहिती आवश्यक आहे.
        </Text>

        <Card onLayout={remember('dialect')}>
          <Text style={s.cardTitle} accessibilityRole="header">
            १. बोली आणि ठिकाण
          </Text>
          <View>
            <Label required>बोली</Label>
            <ChipGroup label="बोली निवडा" invalid={!!errors.dialect}>
              {[...DIALECTS, OTHER_DIALECT].map((d) => (
                <Chip key={d} label={d} active={f.dialect === d} onPress={() => set('dialect', d)} />
              ))}
            </ChipGroup>
            {f.dialect === OTHER_DIALECT ? (
              <Input
                label="बोलीचे नाव"
                placeholder="बोलीचे नाव लिहा"
                value={f.otherDialect}
                onChangeText={(v) => set('otherDialect', v)}
                invalid={!!errors.dialect}
                maxLength={60}
              />
            ) : null}
            <FieldError>{errors.dialect}</FieldError>
          </View>

          <Label>प्रदेश</Label>
          <ChipGroup label="प्रदेश निवडा">
            {REGIONS.map((r) => (
              <Chip key={r} label={r} active={f.region === r} onPress={() => set('region', f.region === r ? '' : r)} />
            ))}
          </ChipGroup>

          <Label>गाव / तालुका / जिल्हा</Label>
          <Input
            label="गाव, तालुका किंवा जिल्हा"
            placeholder="उदा. कणकवली, सिंधुदुर्ग"
            value={f.place}
            onChangeText={(v) => set('place', v)}
            maxLength={120}
          />
        </Card>

        <Card style={s.gap} onLayout={remember('text', 'meaning')}>
          <Text style={s.cardTitle} accessibilityRole="header">
            २. नोंद
          </Text>
          <Label required>प्रकार</Label>
          <ChipGroup label="नोंदीचा प्रकार">
            {ENTRY_TYPES.map((t) => (
              <Chip key={t.key} label={t.label} active={f.type === t.key} onPress={() => set('type', t.key)} />
            ))}
          </ChipGroup>

          <View>
            <Label required>बोलीतील मजकूर</Label>
            <Input
              label="बोलीतील मजकूर"
              placeholder="उदा. काय बे, कुठी चालला?"
              value={f.text}
              onChangeText={(v) => set('text', v)}
              multiline={f.type !== 'word'}
              invalid={!!errors.text}
              maxLength={4000}
            />
            <FieldError>{errors.text}</FieldError>
          </View>

          <View>
            <Label required>प्रमाण मराठीतील अर्थ</Label>
            <Input
              label="प्रमाण मराठीतील अर्थ"
              placeholder="उदा. काय रे, कुठे चाललास?"
              value={f.meaning}
              onChangeText={(v) => set('meaning', v)}
              multiline={f.type !== 'word'}
              invalid={!!errors.meaning}
              maxLength={4000}
            />
            <FieldError>{errors.meaning}</FieldError>
          </View>

          <Label>इंग्रजी अर्थ (ऐच्छिक)</Label>
          <Input
            label="इंग्रजी अर्थ"
            placeholder="English meaning"
            value={f.english}
            onChangeText={(v) => set('english', v)}
            maxLength={1000}
          />

          {f.type === 'word' || f.type === 'phrase' ? (
            <>
              <Label>वापराचे उदाहरण</Label>
              <Input
                label="वापराचे उदाहरण"
                placeholder="हा शब्द वाक्यात कसा वापरतात?"
                value={f.example}
                onChangeText={(v) => set('example', v)}
                multiline
                maxLength={2000}
              />
            </>
          ) : null}
        </Card>

        <Card style={s.gap}>
          <Text style={s.cardTitle} accessibilityRole="header">
            ३. उच्चार (आवाज, ऐच्छिक)
          </Text>
          <View style={{ height: 10 }} />
          <AudioRecorderBox uri={f.audioUri} onChange={(u) => set('audioUri', u)} onBusyChange={onBusyChange} />
        </Card>

        <Card style={s.gap} onLayout={remember('consent')}>
          <Text style={s.cardTitle} accessibilityRole="header">
            ४. तुमची माहिती
          </Text>
          <Label>नाव (ऐच्छिक)</Label>
          <Input
            label="तुमचे नाव"
            placeholder="तुमचे नाव"
            value={f.contributor}
            onChangeText={(v) => set('contributor', v)}
            maxLength={80}
          />
          <Label>वय (ऐच्छिक)</Label>
          <Input
            label="वय"
            placeholder="उदा. ४५"
            keyboardType="number-pad"
            value={f.age}
            onChangeText={(v) => set('age', v.replace(/[^0-9०-९]/g, '').slice(0, 3))}
            maxLength={3}
          />

          <View>
            <Pressable
              style={s.consent}
              onPress={() => set('consent', !f.consent)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: f.consent }}
              accessibilityLabel={consentText}
            >
              <View style={[s.box, f.consent && s.boxOn, errors.consent && !f.consent && s.boxInvalid]}>
                {f.consent ? <Text style={s.tick}>✓</Text> : null}
              </View>
              <Text style={s.consentText}>
                {consentText}
                <Text style={{ color: colors.danger }}> *</Text>
              </Text>
            </Pressable>
            <FieldError>{errors.consent}</FieldError>
          </View>
        </Card>

        <Button title={submitTitle} onPress={submit} disabled={blocked} style={s.gap} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  intro: { fontSize: 16, color: colors.text, lineHeight: 25, marginBottom: 14 },
  cardTitle: { fontSize: 18, lineHeight: 27, fontWeight: '800', color: colors.primary },
  gap: { marginTop: 14 },
  consent: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 18, minHeight: 48, paddingVertical: 4 },
  box: {
    width: 28,
    height: 28,
    borderRadius: radius.sm - 2,
    borderWidth: 2,
    borderColor: colors.primary,
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  boxOn: { backgroundColor: colors.primary },
  boxInvalid: { borderColor: colors.danger, borderWidth: 2.5 },
  tick: { color: colors.white, fontWeight: '800', fontSize: 16 },
  consentText: { flex: 1, fontSize: 16, color: colors.text, lineHeight: 25 },
});
