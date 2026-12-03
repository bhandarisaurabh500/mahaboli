import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type LayoutChangeEvent, type TextInputProps, type ViewStyle } from 'react-native';
import { colors, radius, TOUCH } from '../lib/theme';

export function Card({
  children,
  style,
  onLayout,
}: {
  children: ReactNode;
  style?: ViewStyle;
  onLayout?: (e: LayoutChangeEvent) => void;
}) {
  return (
    <View style={[s.card, style]} onLayout={onLayout}>
      {children}
    </View>
  );
}

export function Label({ children, required }: { children: ReactNode; required?: boolean }) {
  return (
    <Text style={s.label}>
      {children}
      {required ? <Text style={{ color: colors.danger }}> *</Text> : null}
    </Text>
  );
}

/** Red helper line under a field that needs attention. */
export function FieldError({ children }: { children?: string }) {
  if (!children) return null;
  return (
    <Text style={s.fieldError} accessibilityLiveRegion="polite">
      {children}
    </Text>
  );
}

export function Input({ label, invalid, ...props }: TextInputProps & { label?: string; invalid?: boolean }) {
  return (
    <TextInput
      placeholderTextColor={colors.muted}
      accessibilityLabel={label ?? props.placeholder}
      {...props}
      style={[
        s.input,
        props.multiline && { minHeight: 96, textAlignVertical: 'top' },
        invalid && { borderColor: colors.danger, borderWidth: 2 },
        props.style,
      ]}
    />
  );
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: !!active, checked: !!active }}
      accessibilityLabel={label}
      style={({ pressed }) => [s.chip, active && s.chipActive, pressed && { opacity: 0.85 }]}
    >
      <Text style={[s.chipText, active && s.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

/** A labelled group of chips that screen readers announce as one choice. */
export function ChipGroup({ label, children, invalid }: { label: string; children: ReactNode; invalid?: boolean }) {
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={[s.chips, invalid && s.chipsInvalid]}
    >
      {children}
    </View>
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
  style,
  accessibilityHint,
}: {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'outline' | 'danger' | 'dangerOutline';
  disabled?: boolean;
  style?: ViewStyle;
  accessibilityHint?: string;
}) {
  const bg = variant === 'primary' ? colors.primary : variant === 'danger' ? colors.danger : 'transparent';
  const fg =
    variant === 'outline' ? colors.primary : variant === 'dangerOutline' ? colors.danger : colors.white;
  const edge = variant === 'outline' ? colors.primary : variant === 'dangerOutline' ? colors.danger : undefined;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [
        s.btn,
        { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
        edge && { borderWidth: 1.5, borderColor: edge },
        style,
      ]}
    >
      <Text style={[s.btnText, { color: fg }]}>{title}</Text>
    </Pressable>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <Text style={s.section} accessibilityRole="header">
      {children}
    </Text>
  );
}

/** Notice strip for problems the user must know about before acting. */
export function Banner({ children }: { children: string }) {
  return (
    <View style={s.banner} accessibilityRole="alert" accessibilityLiveRegion="assertive">
      <Text style={s.bannerText}>{children}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  label: { fontSize: 16, fontWeight: '600', color: colors.text, marginBottom: 8, marginTop: 16, lineHeight: 24 },
  fieldError: { color: colors.danger, fontSize: 14, marginTop: 6, lineHeight: 21 },
  input: {
    minHeight: TOUCH,
    borderWidth: 1.5,
    borderColor: colors.line,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 17,
    lineHeight: 26,
    color: colors.text,
    backgroundColor: colors.white,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  chipsInvalid: { borderLeftWidth: 3, borderLeftColor: colors.danger, paddingLeft: 8 },
  chip: {
    minHeight: TOUCH - 4,
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.white,
    marginRight: 8,
    marginBottom: 8,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 16, lineHeight: 24, color: colors.text },
  chipTextActive: { color: colors.white, fontWeight: '700' },
  btn: {
    minHeight: TOUCH + 4,
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: radius.sm,
    alignItems: 'center',
  },
  btnText: { fontSize: 17, lineHeight: 26, fontWeight: '700' },
  section: { fontSize: 19, lineHeight: 28, fontWeight: '700', color: colors.text, marginTop: 24, marginBottom: 10 },
  banner: {
    backgroundColor: colors.dangerSoft,
    borderLeftWidth: 4,
    borderLeftColor: colors.danger,
    borderRadius: radius.sm,
    padding: 12,
    marginBottom: 14,
  },
  bannerText: { color: colors.danger, fontSize: 15, lineHeight: 23, fontWeight: '600' },
});
