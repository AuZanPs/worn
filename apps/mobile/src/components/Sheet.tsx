import { type ReactNode, useEffect, useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { motion, radius, space, useTheme } from "../theme";
import { IconButton } from "./IconButton";
import { Text } from "./Text";

export interface SheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  /** One line under the title, e.g. the piece the sheet acts on. */
  subtitle?: string;
  children: ReactNode;
  /** Pinned under the content, above the home indicator. Usually the confirm button. */
  footer?: ReactNode;
  scroll?: boolean;
  testID?: string;
}

const OFFSCREEN = 900;

/**
 * A bottom sheet in a transparent modal. It slides up on a calm spring, the
 * scrim fades, and it follows a downward drag from the grabber or title, so it
 * can be flicked away like the system sheets.
 */
export function Sheet({ visible, onClose, title, subtitle, children, footer, scroll = false, testID }: SheetProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(visible);
  const offset = useSharedValue(OFFSCREEN);
  const height = useSharedValue(OFFSCREEN);

  const open = () => {
    offset.value = reduced ? withTiming(0, { duration: 0 }) : withSpring(0, motion.spring);
  };

  useEffect(() => {
    if (visible) {
      // Reopened while still sliding out: the modal never hid, so onShow will not fire again.
      if (mounted) open();
      else setMounted(true);
      return;
    }
    if (!mounted) return;
    const done = () => setMounted(false);
    offset.value = withTiming(height.value, { duration: reduced ? 0 : motion.base, easing: Easing.in(Easing.quad) }, (finished) => {
      if (finished) scheduleOnRN(done);
    });
  }, [visible, mounted, reduced, offset, height]);

  const drag = Gesture.Pan()
    .activeOffsetY(8)
    .failOffsetX([-20, 20])
    .onChange((e) => {
      offset.value = Math.max(0, offset.value + e.changeY);
    })
    .onEnd((e) => {
      if (offset.value > height.value * 0.3 || e.velocityY > 900) {
        scheduleOnRN(onClose);
      } else {
        offset.value = withSpring(0, motion.spring);
      }
    });

  const panel = useAnimatedStyle(() => ({ transform: [{ translateY: offset.value }] }));
  const scrim = useAnimatedStyle(() => ({
    opacity: interpolate(offset.value, [0, Math.max(1, height.value)], [1, 0], "clamp"),
  }));

  const Body = scroll ? ScrollView : View;

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
      onShow={open}
      testID={testID}
    >
      <GestureHandlerRootView style={styles.fill}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }, scrim]}>
          <Pressable style={styles.fill} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" />
        </Animated.View>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.anchor} pointerEvents="box-none">
          <Animated.View
            accessibilityViewIsModal
            onLayout={(e) => {
              height.value = e.nativeEvent.layout.height;
            }}
            style={[
              styles.panel,
              { backgroundColor: colors.bgElevated, borderColor: colors.line, paddingBottom: Math.max(insets.bottom, space.md) },
              panel,
            ]}
          >
            <GestureDetector gesture={drag}>
              <View style={styles.head}>
                <View style={[styles.grabber, { backgroundColor: colors.lineStrong }]} />
                {title ? (
                  <View style={styles.titleRow}>
                    <View style={styles.titleText}>
                      <Text variant="section" accessibilityRole="header">
                        {title}
                      </Text>
                      {subtitle ? (
                        <Text variant="small" color="fgMuted" numberOfLines={1}>
                          {subtitle}
                        </Text>
                      ) : null}
                    </View>
                    <IconButton icon="close" accessibilityLabel="Close" onPress={onClose} color="fgMuted" />
                  </View>
                ) : null}
              </View>
            </GestureDetector>
            <Body
              style={scroll ? styles.scroll : undefined}
              contentContainerStyle={scroll ? styles.body : undefined}
              keyboardShouldPersistTaps="handled"
            >
              {scroll ? children : <View style={styles.body}>{children}</View>}
            </Body>
            {footer ? <View style={styles.footer}>{footer}</View> : null}
          </Animated.View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  anchor: { flex: 1, justifyContent: "flex-end" },
  panel: {
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    borderWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: 0,
    maxHeight: "88%",
    // The faintest lift, so the sheet separates from a white page in light mode.
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -2 },
    elevation: 8,
  },
  head: { paddingTop: space.sm, paddingHorizontal: space.lg },
  grabber: { alignSelf: "center", width: 36, height: 4, borderRadius: 2, marginBottom: space.sm, opacity: 0.6 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: space.sm, paddingBottom: space.sm },
  titleText: { flex: 1, gap: 2 },
  scroll: { flexGrow: 0 },
  body: { paddingHorizontal: space.lg, paddingBottom: space.md, gap: space.md },
  footer: { paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.sm },
});
