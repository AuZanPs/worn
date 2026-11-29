import { View, type ViewStyle } from "react-native";
import { hairline, useTheme } from "../theme";

export function Hairline({ strong, inset = 0, vertical, style }: { strong?: boolean; inset?: number; vertical?: boolean; style?: ViewStyle }) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        vertical ? { width: hairline, alignSelf: "stretch" } : { height: hairline, marginLeft: inset },
        { backgroundColor: strong ? colors.lineStrong : colors.line },
        style,
      ]}
    />
  );
}
