import type { ViewStyle } from "react-native";
import { radius, targetMin, useTheme } from "../theme";
import { Icon, type IconName } from "./Icon";
import { PressableScale } from "./PressableScale";
import type { ColorName } from "../theme";

export interface IconButtonProps {
  icon: IconName;
  accessibilityLabel: string;
  onPress?: () => void;
  color?: ColorName;
  size?: number;
  direction?: "left" | "right" | "up" | "down";
  /** A filled ink square, for the one action on a bar. */
  filled?: boolean;
  disabled?: boolean;
  testID?: string;
  style?: ViewStyle;
}

export function IconButton({
  icon,
  accessibilityLabel,
  onPress,
  color = "fg",
  size = 22,
  direction,
  filled,
  disabled,
  testID,
  style,
}: IconButtonProps) {
  const { colors } = useTheme();
  return (
    <PressableScale
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      scaleTo={0.94}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        {
          width: targetMin,
          height: targetMin,
          borderRadius: radius.navItem,
          alignItems: "center",
          justifyContent: "center",
        },
        filled && { backgroundColor: colors.accent },
        pressed && { backgroundColor: filled ? colors.accentPressed : colors.selection },
        disabled && { opacity: 0.4 },
        style,
      ]}
    >
      <Icon name={icon} size={size} color={filled ? "onAccent" : color} direction={direction} />
    </PressableScale>
  );
}
