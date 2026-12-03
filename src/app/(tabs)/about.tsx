import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, SectionTitle } from '../../components/ui';
import { DIALECTS } from '../../lib/data';
import { notify } from '../../lib/notify';
import { useStore } from '../../lib/store';
import { colors, page } from '../../lib/theme';

const GOALS = [
  ['जतन', 'बोलींतील शब्द व उच्चार कायमस्वरूपी नोंदवणे'],
  ['संकलन', 'प्रदेशानुसार बोलींचा शब्दकोश तयार करणे'],
  ['भाषांतर', 'बोली, प्रमाण मराठी आणि इंग्रजी यांच्यातील दुवा'],
];

export default function About() {
  const { mine: entries, online } = useStore();

  const exportData = async () => {
    if (entries.length === 0) {
      notify('नोंदी नाहीत', 'निर्यात करण्यासाठी आधी काही नोंदी करा.');
      return;
    }
    // On web the recording is a self-contained data: URL, so it goes into the file and nothing is lost.
    // On a phone it is a file on the device, which a JSON file cannot carry.
    const json = JSON.stringify(
      entries.map(({ audioUri, ...rest }) => ({
        ...rest,
        hasAudio: !!audioUri,
        ...(audioUri?.startsWith('data:') ? { audio: audioUri } : {}),
      })),
      null,
      2,
    );
    try {
      if (Platform.OS === 'web') {
        const blob = new Blob([json], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'mahaboli-nondi.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        return;
      }
      const file = new File(Paths.cache, 'mahaboli-nondi.json');
      if (file.exists) file.delete();
      file.create();
      await file.write(json);
      await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'महाबोली नोंदी' });
    } catch {
      notify('त्रुटी', 'निर्यात करता आली नाही.');
    }
  };

  return (
    <ScrollView contentContainerStyle={page}>
      <Card>
        <Text style={s.title} accessibilityRole="header">
          महाबोली विषयी
        </Text>
        <Text style={s.p}>
          महाराष्ट्रात "दर बारा कोसांवर भाषा बदलते" असे म्हणतात. वऱ्हाडी, अहिराणी, मालवणी, झाडीबोली, आगरी अशा
          अनेक बोली आज हळूहळू लोप पावत आहेत. महाबोली हा या बोलींचे शब्द, म्हणी, गाणी आणि उच्चार लोकसहभागातून
          जतन करण्याचा उपक्रम आहे.
        </Text>
      </Card>

      <SectionTitle>उद्दिष्टे</SectionTitle>
      <Card>
        {GOALS.map(([k, v], i) => (
          <View key={k} style={[s.goal, i > 0 && s.goalGap]}>
            <Text style={s.goalK}>{k}</Text>
            <Text style={s.p}>{v}</Text>
          </View>
        ))}
      </Card>

      <SectionTitle>समाविष्ट बोली</SectionTitle>
      <Card>
        <Text style={s.p}>{DIALECTS.join(', ')} आणि इतर.</Text>
      </Card>

      <SectionTitle>तुमचा डेटा</SectionTitle>
      <Card>
        <Text style={s.p}>
          {Platform.OS === 'web' ? 'या ब्राउझरमध्ये' : 'या फोनवर'} {entries.length} तुमच्या नोंदी जतन आहेत.{' '}
          {online
            ? 'नवीन नोंदी तपासणीसाठी महाबोलीच्या ऑनलाइन शब्दकोशात पाठवल्या जातात. तपासणीनंतरच त्या सर्वांना दिसतात.'
            : 'त्या फक्त इथेच राहतात, कुठेही पाठवल्या जात नाहीत.'}{' '}
          स्वतःकडे प्रत ठेवण्यासाठी JSON फाईल म्हणून निर्यात करा.
        </Text>
        <Button title="नोंदी निर्यात करा" variant="outline" onPress={exportData} style={{ marginTop: 12 }} />
      </Card>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  title: { fontSize: 21, lineHeight: 31, fontWeight: '800', color: colors.primary, marginBottom: 8 },
  p: { fontSize: 16, color: colors.text, lineHeight: 25 },
  goal: {},
  goalGap: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
  goalK: { fontSize: 16, lineHeight: 24, fontWeight: '800', color: colors.primaryDark, marginBottom: 2 },
});
