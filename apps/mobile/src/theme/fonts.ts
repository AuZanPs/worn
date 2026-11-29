import { IBMPlexMono_400Regular, IBMPlexMono_500Medium, IBMPlexMono_600SemiBold } from "@expo-google-fonts/ibm-plex-mono";
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from "@expo-google-fonts/inter";
import { LibreCaslonText_400Regular, LibreCaslonText_400Regular_Italic } from "@expo-google-fonts/libre-caslon-text";
import { useFonts } from "expo-font";
import { fonts } from "./tokens";

/** Keys match `fonts` in tokens.ts, so a typo in either place fails loudly in dev. */
const sources: Record<(typeof fonts)[keyof typeof fonts], number> = {
  [fonts.sans]: Inter_400Regular,
  [fonts.sansMedium]: Inter_500Medium,
  [fonts.sansSemibold]: Inter_600SemiBold,
  [fonts.serif]: LibreCaslonText_400Regular,
  [fonts.serifItalic]: LibreCaslonText_400Regular_Italic,
  [fonts.mono]: IBMPlexMono_500Medium,
  [fonts.monoRegular]: IBMPlexMono_400Regular,
  [fonts.monoSemibold]: IBMPlexMono_600SemiBold,
};

/**
 * Loads the three families. Returns true once they are ready, or once loading
 * failed: system fonts are an acceptable fallback, a stuck splash is not.
 */
export function useWornFonts(): boolean {
  const [loaded, error] = useFonts(sources);
  return loaded || error !== null;
}
