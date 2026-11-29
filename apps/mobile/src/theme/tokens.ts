/**
 * Worn design tokens. The system follows Bukulist: monochrome surfaces, ink
 * that acts, Inter for everything you operate, Libre Caslon for the wordmark
 * and display lines, IBM Plex Mono for hang tags and figures, hairlines
 * before containers, no gradients or glows.
 *
 * Worn's one colour is oxblood. It marks wear: today's fit, the activity
 * grid, streaks and a cost per wear that just dropped. It never fills a
 * button; ink does that.
 */
export const palette = {
  light: {
    bg: "#ffffff",
    bgElevated: "#ffffff",
    bgDeep: "#f7f7f8",
    fg: "#0f1216",
    fgMuted: "#4f5359",
    fgFaint: "#6a6d74",
    line: "#dee0e2",
    lineStrong: "#7e8085",
    accent: "#0f1216",
    accentStrong: "#2b2f36",
    accentPressed: "#444a52",
    onAccent: "#ffffff",
    selection: "#e9eaec",
    input: "#f1f2f4",
    error: "#b53700",
    /** Oxblood. 8.9:1 on canvas. */
    wear: "#7d1d2c",
    wearSoft: "#f4e6e8",
    onWear: "#ffffff",
    /** Hang tag paper. */
    tag: "#fdfdfb",
    cell0: "#dee0e2",
    cell1: "#e8c9ce",
    cell2: "#c98894",
    cell3: "#a2485a",
    cell4: "#7d1d2c",
    scrim: "rgba(15,18,22,0.45)",
  },
  dark: {
    bg: "#111316",
    bgElevated: "#1a1c20",
    bgDeep: "#1a1c20",
    fg: "#f0f2f4",
    fgMuted: "#b0b4bc",
    fgFaint: "#91959e",
    line: "#2b2e33",
    lineStrong: "#6b6f76",
    accent: "#f0f2f4",
    accentStrong: "#d5d8dd",
    accentPressed: "#b9bdc4",
    onAccent: "#111316",
    selection: "#2a2d32",
    input: "#24262b",
    error: "#fe825c",
    /** Pale oxblood. 7.4:1 on canvas. */
    wear: "#f2939f",
    wearSoft: "#3a2226",
    onWear: "#111316",
    tag: "#1d1f23",
    cell0: "#2b2e33",
    cell1: "#4a2a30",
    cell2: "#7a3a46",
    cell3: "#b8606f",
    cell4: "#f2939f",
    scrim: "rgba(0,0,0,0.6)",
  },
} as const;

export type ColorName = keyof typeof palette.light;
export type Colors = Record<ColorName, string>;

export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48, xxxl: 72 } as const;

/** Square photos with a crisp 1px edge, like Bukulist covers. Controls are soft. */
export const radius = { photo: 0, control: 16, navItem: 12, tile: 16, card: 20, sheet: 28, pill: 999 } as const;

export const fonts = {
  sans: "Inter_400Regular",
  sansMedium: "Inter_500Medium",
  sansSemibold: "Inter_600SemiBold",
  serif: "LibreCaslonText_400Regular",
  serifItalic: "LibreCaslonText_400Regular_Italic",
  mono: "IBMPlexMono_500Medium",
  monoRegular: "IBMPlexMono_400Regular",
  monoSemibold: "IBMPlexMono_600SemiBold",
} as const;

/** Type scale. No text under 12px. */
export const type = {
  display: { fontFamily: fonts.serif, fontSize: 40, lineHeight: 44, letterSpacing: -0.6 },
  wordmark: { fontFamily: fonts.serif, fontSize: 26, lineHeight: 30, letterSpacing: -0.3 },
  title: { fontFamily: fonts.sansSemibold, fontSize: 28, lineHeight: 34, letterSpacing: -0.4 },
  section: { fontFamily: fonts.sansSemibold, fontSize: 20, lineHeight: 26, letterSpacing: -0.2 },
  body: { fontFamily: fonts.sans, fontSize: 16, lineHeight: 24 },
  bodyMedium: { fontFamily: fonts.sansMedium, fontSize: 16, lineHeight: 24 },
  small: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 20 },
  label: { fontFamily: fonts.sansMedium, fontSize: 14, lineHeight: 17 },
  /** Hang tags, prices, counts, dates. Uppercase with tracking for labels. */
  tag: { fontFamily: fonts.mono, fontSize: 12, lineHeight: 16, letterSpacing: 0.6 },
  figure: { fontFamily: fonts.monoSemibold, fontSize: 32, lineHeight: 36, letterSpacing: -0.5 },
  figureSmall: { fontFamily: fonts.mono, fontSize: 16, lineHeight: 20 },
} as const;

export const hairline = 1;
export const targetMin = 44;
export const control = { height: 48, compactHeight: 36, inputHeight: 48 } as const;

export const motion = {
  /** Spring for sheets and presses. Calm, no bounce. */
  spring: { damping: 22, stiffness: 240, mass: 0.9 },
  fast: 140,
  base: 220,
  slow: 360,
} as const;
