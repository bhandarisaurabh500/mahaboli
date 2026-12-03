export const colors = {
  bg: '#FFF8F0',
  card: '#FFFFFF',
  primary: '#B8460B',
  primaryDark: '#8A3306',
  primarySoft: '#FBE3D0',
  accent: '#0F766E',
  accentSoft: '#D5F0EC',
  text: '#2B1B0E',
  /** Secondary text: 5.9:1 on white, 5.0:1 on primarySoft. */
  muted: '#6A5546',
  /** Decorative card/divider edges. */
  border: '#EADCCD',
  /** Edges of things you interact with (inputs, chips): 3:1+ on white. */
  line: '#9C8573',
  danger: '#B91C1C',
  dangerSoft: '#FDECEC',
  white: '#FFFFFF',
};

export const radius = { sm: 8, md: 14, lg: 20, pill: 999 };

/** Minimum comfortable touch size (Android guideline is 48dp). */
export const TOUCH = 48;

/** Shared page container so every screen has the same width and gutters. */
export const page = { padding: 16, paddingBottom: 40, width: '100%', maxWidth: 760, alignSelf: 'center' } as const;
