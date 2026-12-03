import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { notify as alertMsg, persistableAudioUri } from '../lib/notify';
import { colors, radius } from '../lib/theme';

const MAX_WEB_MS = 2 * 60 * 1000;

function fmt(ms: number) {
  const t = Math.floor(ms / 1000);
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}

export function AudioRecorderBox({ uri, onChange }: { uri?: string; onChange: (uri?: string) => void }) {
  const recorder = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, directory: 'document' });
  const state = useAudioRecorderState(recorder, 250);
  const [busy, setBusy] = useState(false);
  const stopping = useRef(false);

  const start = async () => {
    setBusy(true);
    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) {
        alertMsg('परवानगी हवी', 'आवाज रेकॉर्ड करण्यासाठी मायक्रोफोनची परवानगी द्या.');
        return;
      }
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
    } catch (e) {
      alertMsg('त्रुटी', 'रेकॉर्डिंग सुरू करता आले नाही.');
    } finally {
      setBusy(false);
    }
  };

  const stop = async () => {
    if (stopping.current) return;
    stopping.current = true;
    try {
      await recorder.stop();
      setAudioModeAsync({ allowsRecording: false }).catch(() => {});
      if (!recorder.uri) {
        onChange(undefined);
        alertMsg('त्रुटी', 'आवाज जतन झाला नाही. पुन्हा रेकॉर्ड करा.');
        return;
      }
      onChange(await persistableAudioUri(recorder.uri));
    } catch {
      // On web a blob: URL would die on reload, so never keep it as a "saved" recording.
      onChange(undefined);
      alertMsg('त्रुटी', 'आवाज जतन झाला नाही. पुन्हा रेकॉर्ड करा.');
    } finally {
      stopping.current = false;
    }
  };

  // Browser storage is small (~5 MB), so cap web recordings at 2 minutes.
  useEffect(() => {
    if (Platform.OS === 'web' && state.isRecording && state.durationMillis >= MAX_WEB_MS) {
      stop();
      alertMsg('२ मिनिटे पूर्ण', 'वेबवर एका नोंदीसाठी जास्तीत जास्त २ मिनिटांचा आवाज जतन होतो.');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.isRecording, state.durationMillis]);

  if (state.isRecording) {
    return (
      <View style={s.box}>
        <View style={s.row}>
          <View style={s.dot} />
          <Text style={s.recText}>रेकॉर्डिंग चालू… {fmt(state.durationMillis)}</Text>
        </View>
        <Pressable style={[s.bigBtn, { backgroundColor: colors.danger }]} onPress={stop}>
          <Text style={s.bigBtnText}>■ थांबवा</Text>
        </Pressable>
      </View>
    );
  }

  if (uri) {
    return (
      <View style={s.box}>
        <AudioPlayButton uri={uri} />
        <Pressable onPress={() => onChange(undefined)} style={{ marginTop: 10 }}>
          <Text style={s.link}>✕ काढून टाका आणि पुन्हा रेकॉर्ड करा</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={s.box}>
      <Pressable style={[s.bigBtn, busy && { opacity: 0.6 }]} onPress={start} disabled={busy}>
        <Text style={s.bigBtnText}>🎙 आवाज रेकॉर्ड करा</Text>
      </Pressable>
      <Text style={s.hint}>बोलीतील उच्चार तुमच्या आवाजात नोंदवा — हे जतनासाठी खूप मोलाचे आहे.</Text>
    </View>
  );
}

export function AudioPlayButton({ uri }: { uri: string }) {
  const player = useAudioPlayer({ uri });
  const status = useAudioPlayerStatus(player);

  const toggle = () => {
    if (status.playing) {
      player.pause();
    } else {
      if (status.didJustFinish || (status.duration > 0 && status.currentTime >= status.duration - 0.05)) {
        player.seekTo(0);
      }
      player.play();
    }
  };

  return (
    <Pressable style={s.play} onPress={toggle}>
      <Text style={s.playIcon}>{status.playing ? '❚❚' : '▶'}</Text>
      <Text style={s.playText}>
        {status.playing ? 'ऐकत आहात' : 'ऐका'} · {fmt(status.currentTime * 1000)}
        {status.duration ? ` / ${fmt(status.duration * 1000)}` : ''}
      </Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  box: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    borderRadius: radius.md,
    padding: 14,
    backgroundColor: colors.primarySoft,
  },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.danger, marginRight: 8 },
  recText: { fontSize: 16, color: colors.text, fontWeight: '600' },
  bigBtn: { backgroundColor: colors.primary, borderRadius: radius.sm, paddingVertical: 14, alignItems: 'center' },
  bigBtnText: { color: colors.white, fontSize: 16, fontWeight: '700' },
  hint: { marginTop: 10, color: colors.muted, fontSize: 13, lineHeight: 19 },
  link: { color: colors.danger, fontSize: 14 },
  play: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignSelf: 'flex-start',
  },
  playIcon: { color: colors.white, fontSize: 16, marginRight: 10, fontWeight: '700' },
  playText: { color: colors.white, fontSize: 15, fontWeight: '600' },
});
