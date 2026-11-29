import { ActivityIndicator, StyleSheet, View, type ViewStyle } from "react-native";
import { control, hairline, radius, space, useTheme } from "../theme";
import { Icon, type IconName } from "./Icon";
import { PressableScale } from "./PressableScale";
import { Text } from "./Text";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive";

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: "lg" | "sm";
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  /** Stretch to the container's width. Default for `lg`. */
  block?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
  style?: ViewStyle;
}

export function Button({
  label,
  onPress,
  variant = "primary",
  size = "lg",
  icon,
  loading = false,
  disabled = false,
  block = size === "lg",
  accessibilityLabel,
  accessibilityHint,
  testID,
  style,
}: ButtonProps) {
  const { colors } = useTheme();
  const inactive = disabled || loading;

  const surface: ViewStyle =
    variant === "primary"
      ? { backgroundColor: colors.accent }
      : variant === "secondary" || variant === "destructive"
        ? { borderWidth: hairline, borderColor: variant === "destructive" ? colors.error : colors.lineStrong }
        : {};
  const ink = variant === "primary" ? "onAccent" : variant === "destructive" ? "error" : "fg";

  return (
    <PressableScale
      testID={testID}
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: size === "lg" ? control.height : control.compactHeight,
          paddingHorizontal: size === "lg" ? space.md : 12,
          alignSelf: block ? "stretch" : "flex-start",
        },
        surface,
        pressed && variant === "primary" && { backgroundColor: colors.accentPressed },
        pressed && variant !== "primary" && { backgroundColor: colors.selection },
        disabled && !loading && { opacity: 0.4 },
        style,
      ]}
    >
      <View style={[styles.row, loading && styles.hidden]}>
        {icon ? <Icon name={icon} size={size === "lg" ? 20 : 18} color={ink} /> : null}
        <Text variant="label" color={ink} numberOfLines={1} maxFontSizeMultiplier={1.5}>
          {label}
        </Text>
      </View>
      {loading ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <View style={styles.spinner}>
            <ActivityIndicator size="small" color={colors[ink]} accessibilityLabel="Working" />
          </View>
        </View>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.control,
    alignItems: "center",
    justifyContent: "center",
  },
  row: { flexDirection: "row", alignItems: "center", gap: space.sm },
  hidden: { opacity: 0 },
  spinner: { flex: 1, alignItems: "center", justifyContent: "center" },
});
