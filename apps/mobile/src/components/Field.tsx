import { type ComponentRef, forwardRef, type ReactNode, useState } from "react";
import { StyleSheet, TextInput, type TextInputProps, View, type ViewStyle } from "react-native";
import { control, fonts, hairline, radius, space, useTheme } from "../theme";
import { Text } from "./Text";

export interface FieldProps extends Omit<TextInputProps, "style"> {
  label?: string;
  hint?: string;
  error?: string | null;
  /** Sits inside the box before the text, e.g. a currency code. */
  prefix?: ReactNode;
  suffix?: ReactNode;
  mono?: boolean;
  style?: ViewStyle;
  inputStyle?: TextInputProps["style"];
}

export const Field = forwardRef<ComponentRef<typeof TextInput>, FieldProps>(function Field(
  { label, hint, error, prefix, suffix, mono, style, inputStyle, multiline, onFocus, onBlur, editable = true, ...rest },
  ref,
) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const borderColor = error ? colors.error : focused ? colors.fg : colors.lineStrong;

  return (
    <View style={[styles.wrap, style]}>
      {label ? (
        <Text variant="label" color="fg" importantForAccessibility="no" accessibilityElementsHidden>
          {label}
        </Text>
      ) : null}
      <View
        style={[
          styles.box,
          {
            borderColor,
            borderWidth: focused || error ? 1.5 : hairline,
            backgroundColor: editable ? colors.bg : colors.bgDeep,
            minHeight: multiline ? 112 : control.inputHeight,
            alignItems: multiline ? "flex-start" : "center",
          },
        ]}
      >
        {prefix ? <View style={styles.affix}>{prefix}</View> : null}
        <TextInput
          ref={ref}
          editable={editable}
          multiline={multiline}
          placeholderTextColor={colors.fgFaint}
          selectionColor={colors.fg}
          cursorColor={colors.fg}
          accessibilityLabel={rest.accessibilityLabel ?? label}
          accessibilityHint={error ?? hint}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            styles.input,
            {
              color: colors.fg,
              fontFamily: mono ? fonts.monoRegular : fonts.sans,
              paddingTop: multiline ? 12 : 0,
              textAlignVertical: multiline ? "top" : "center",
            },
            inputStyle,
          ]}
          {...rest}
        />
        {suffix ? <View style={styles.affix}>{suffix}</View> : null}
      </View>
      {error ? (
        <Text variant="small" color="error" accessibilityLiveRegion="polite" accessibilityRole="alert">
          {error}
        </Text>
      ) : hint ? (
        <Text variant="small" color="fgMuted">
          {hint}
        </Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  box: {
    flexDirection: "row",
    borderRadius: radius.control,
    paddingHorizontal: 14,
  },
  input: {
    flex: 1,
    fontSize: 16,
    minHeight: 44,
    paddingVertical: 10,
  },
  affix: { paddingVertical: 12 },
});
