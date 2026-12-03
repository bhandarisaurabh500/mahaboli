import Ionicons from '@expo/vector-icons/Ionicons';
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
import { notify } from '../lib/notify';
import { deleteAudioFile } from '../lib/store';
import { colors, radius, TOUCH } from '../lib/theme';

/** Browser storage is small (~5 MB), so web recordings are capped and use a low, speech-friendly bitrate. */
const MAX_WEB_MS = 2 * 60 * 1000;
const RECORDING_OPTIONS = {
  ...RecordingPresets.HIGH_QUALITY,
  directory: 'document' as const,
  web: { mimeType: 'audio/webm;codecs=opus', bitsPerSecond: 32000 },
};

function fmt(ms: number) {
  const t = Math.floor(ms / 1000);
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}

/** On web the recorder gives a blob: URL that dies on reload, so turn it into a data URL we can store. */
async function persistableAudioUri(uri: string): Promise<string> {
  if (Platform.OS !== 'web' || !uri.startsWith('blob:')) return uri;
  const blob = await (await fetch(uri)).blob();
  URL.revokeObjectURL(uri);
  return await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}

const SAVE_FAILED = () => notify('त्रुटी', 'आवाज जतन झाला नाही. पुन्हा रेकॉर्ड करा.');

export function AudioRecorderBox({
  uri,
  onChange,
  onBusyChange,
}: {
  uri?: string;
  onChange: (uri?: string) => void;
  /** Lets the form block "submit" while a recording is running or being saved. */
  onBusyChange?: (busy: boolean) => void;
}) {
  const recorder = useAudioRecorder(RECORDING_OPTIONS);
  const state = useAudioRecorderState(recorder, 250);
  const [starting, setStarting] = useState(false);
  const [stopping, setStopping] = useState(false);
  const stopLock = useRef(false);

  const busy = starting || stopping || state.isRecording;
  useEffect(() => {
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);

  const start = async () => {
    setStarting(true);
    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) {
        notify('परवानगी हवी', 'आवाज रेकॉर्ड करण्यासाठी मायक्रोफोनची परवानगी द्या.');
        return;
      }
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
    } catch {
      notify('त्रुटी', 'रेकॉर्डिंग सुरू करता आले नाही.');
    } finally {
      setStarting(false);
    }
  };

  const stop = async (reason?: 'limit') => {
    if (stopLock.current) return;
    stopLock.current = true;
    setStopping(true);
    try {
      await recorder.stop();
      setAudioModeAsync({ allowsRecording: false }).catch(() => {});
      if (!recorder.uri) {
        onChange(undefined);
        SAVE_FAILED();
        return;
      }
      onChange(await persistableAudioUri(recorder.uri));
      if (reason === 'limit') {
        notify('२ मिनिटे पूर्ण', 'वेबवर एका नोंदीसाठी जास्तीत जास्त २ मिनिटांचा आवाज जतन होतो.');
      }
    } catch {
      // Never keep a web blob: URL as a "saved" recording — it would vanish on reload.
      onChange(undefined);
      SAVE_FAILED();
    } finally {
      stopLock.current = false;
      setStopping(false);
    }
  };

  useEffect(() => {
    if (Platform.OS === 'web' && state.isRecording && state.durationMillis >= MAX_WEB_MS) stop('limit');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.isRecording, state.durationMillis]);

  const discard = () => {
    deleteAudioFile(uri);
    onChange(undefined);
  };

  if (state.isRecording || stopping) {
    return (
      <View style={s.box}>
        <View style={s.row} accessibilityLiveRegion="polite">
          <View style={s.dot} />
          <Text style={s.recText}>
            {stopping ? 'आवाज जतन होत आहे…' : `रेकॉर्डिंग चालू… ${fmt(state.durationMillis)}`}
          </Text>
        </View>
        <Pressable
          style={[s.bigBtn, { backgroundColor: colors.danger }, stopping && { opacity: 0.6 }]}
          onPress={() => stop()}
          disabled={stopping}
          accessibilityRole="button"
          accessibilityLabel="रेकॉर्डिंग थांबवा"
        >
          <Ionicons name="stop" size={20} color={colors.white} />
          <Text style={s.bigBtnText}>थांबवा</Text>
        </Pressable>
      </View>
    );
  }

  if (uri) {
    return (
      <View style={s.box}>
        <AudioPlayButton uri={uri} />
        <Pressable
          onPress={discard}
          style={s.removeBtn}
          accessibilityRole="button"
          accessibilityLabel="आवाज काढून टाका आणि पुन्हा रेकॉर्ड करा"
        >
          <Ionicons name="refresh" size={18} color={colors.danger} />
          <Text style={s.removeText}>काढून टाका, पुन्हा रेकॉर्ड करा</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={s.box}>
      <Pressable
        style={[s.bigBtn, starting && { opacity: 0.6 }]}
        onPress={start}
        disabled={starting}
        accessibilityRole="button"
        accessibilityLabel="आवाज रेकॉर्ड करा"
      >
        <Ionicons name="mic" size={22} color={colors.white} />
        <Text style={s.bigBtnText}>आवाज रेकॉर्ड करा</Text>
      </Pressable>
      <Text style={s.hint}>बोलीतील उच्चार तुमच्या आवाजात नोंदवा. हे जतनासाठी खूप मोलाचे आहे.</Text>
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
    <Pressable
      style={({ pressed }) => [s.play, pressed && { opacity: 0.85 }]}
      onPress={toggle}
      accessibilityRole="button"
      accessibilityLabel={status.playing ? 'आवाज थांबवा' : 'आवाज ऐका'}
    >
      <Ionicons name={status.playing ? 'pause' : 'play'} size={20} color={colors.white} />
      <Text style={s.playText}>
        {status.playing ? 'ऐकत आहात' : 'ऐका'} · {fmt(status.currentTime * 1000)}
        {status.duration ? ` / ${fmt(status.duration * 1000)}` : ''}
      </Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  box: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    borderRadius: radius.md,
    padding: 14,
    backgroundColor: colors.primarySoft,
  },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.danger, marginRight: 8 },
  recText: { fontSize: 17, lineHeight: 26, color: colors.text, fontWeight: '600' },
  bigBtn: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: colors.primary,
    borderRadius: radius.sm,
    minHeight: TOUCH + 4,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigBtnText: { color: colors.white, fontSize: 17, lineHeight: 26, fontWeight: '700' },
  hint: { marginTop: 10, color: colors.text, fontSize: 15, lineHeight: 23 },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: TOUCH,
    marginTop: 8,
    alignSelf: 'flex-start',
    paddingRight: 8,
  },
  removeText: { color: colors.danger, fontSize: 15, lineHeight: 23, fontWeight: '600' },
  play: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
    minHeight: TOUCH,
    paddingHorizontal: 18,
    alignSelf: 'flex-start',
  },
  playText: { color: colors.white, fontSize: 16, lineHeight: 24, fontWeight: '600' },
});
