import type { ReactNode } from "react";
import { StyleSheet, View, type ViewStyle } from "react-native";
import { hairline, radius, useTheme } from "../theme";
import { haptics } from "./haptics";
import { Icon, type IconName } from "./Icon";
import { PressableScale } from "./PressableScale";
import { Text } from "./Text";

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
  leading?: ReactNode;
  /** Multi-select chips read as checkboxes to a screen reader. */
  role?: "button" | "checkbox" | "radio";
  accessibilityLabel?: string;
  style?: ViewStyle;
  testID?: string;
}

export function Chip({ label, selected = false, onPress, icon, leading, role = "button", accessibilityLabel, style, testID }: ChipProps) {
  const { colors } = useTheme();
  const content = (
    <>
      {leading}
      {icon ? <Icon name={icon} size={16} color={selected ? "onAccent" : "fgMuted"} /> : null}
      <Text variant="label" color={selected ? "onAccent" : "fg"} numberOfLines={1} maxFontSizeMultiplier={1.4}>
        {label}
      </Text>
    </>
  );
  const surface = [
    styles.chip,
    selected
      ? { backgroundColor: colors.accent, borderColor: colors.accent }
      : { backgroundColor: "transparent", borderColor: colors.line },
    style,
  ];

  if (!onPress) return <View style={surface}>{content}</View>;
  return (
    <PressableScale
      testID={testID}
      haptic={false}
      onPress={() => {
        haptics.select();
        onPress();
      }}
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={role === "button" ? { selected } : { checked: selected }}
      hitSlop={{ top: 4, bottom: 4 }}
      style={({ pressed }) => [surface, pressed && !selected && { backgroundColor: colors.selection }]}
    >
      {content}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: hairline,
  },
});
