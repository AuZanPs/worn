import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from "react-native";
import { type ColorName, type, useTheme } from "../theme";

export type TextVariant = keyof typeof type;

export interface TextProps extends RNTextProps {
  variant?: TextVariant;
  color?: ColorName;
  /** Uppercase. On by default for `tag`, the hang-tag voice. */
  caps?: boolean;
  align?: TextStyle["textAlign"];
  tabular?: boolean;
}

/**
 * Figures and display lines are already large, so they stop growing a little
 * earlier than body copy when someone uses large text.
 */
const maxScale: Partial<Record<TextVariant, number>> = {
  figure: 1.3,
  figureSmall: 1.4,
  display: 1.4,
  wordmark: 1.4,
  title: 1.5,
  tag: 1.6,
};

export function Text({
  variant = "body",
  color = "fg",
  caps,
  align,
  tabular,
  style,
  maxFontSizeMultiplier,
  ...rest
}: TextProps) {
  const { colors } = useTheme();
  const upper = caps ?? variant === "tag";
  return (
    <RNText
      allowFontScaling
      maxFontSizeMultiplier={maxFontSizeMultiplier ?? maxScale[variant]}
      style={[
        type[variant],
        { color: colors[color] },
        upper && { textTransform: "uppercase" },
        align && { textAlign: align },
        tabular && { fontVariant: ["tabular-nums"] },
        style,
      ]}
      {...rest}
    />
  );
}
