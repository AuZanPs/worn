import { type ComponentRef, forwardRef } from "react";
import { Pressable, type PressableProps, type PressableStateCallbackType } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from "react-native-reanimated";
import { motion } from "../theme";
import { haptics } from "./haptics";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface PressableScaleProps extends PressableProps {
  /** How far it sinks when held. 0.98 for buttons, a touch more for tiles. */
  scaleTo?: number;
  haptic?: boolean;
}

/** A press that gives a little: scale and a light tap, both skipped with reduced motion where it matters. */
export const PressableScale = forwardRef<ComponentRef<typeof Pressable>, PressableScaleProps>(function PressableScale(
  { scaleTo = 0.98, haptic = true, onPressIn, onPressOut, onPress, style, disabled, ...rest },
  ref,
) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <AnimatedPressable
      ref={ref}
      disabled={disabled}
      onPressIn={(e) => {
        if (!reduced) scale.value = withSpring(scaleTo, motion.spring);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        if (!reduced) scale.value = withSpring(1, motion.spring);
        onPressOut?.(e);
      }}
      onPress={(e) => {
        if (haptic) haptics.tap();
        onPress?.(e);
      }}
      style={(state: PressableStateCallbackType) => [typeof style === "function" ? style(state) : style, animated]}
      {...rest}
    />
  );
});
