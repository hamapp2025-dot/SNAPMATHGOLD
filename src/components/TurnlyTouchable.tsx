import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, TouchableOpacity as NativeTouchableOpacity, type TouchableOpacityProps, type ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useT } from '../config/LanguageContext';

function textFromChildren(children: React.ReactNode): string {
  if (typeof children === 'string' || typeof children === 'number') return String(children);
  if (Array.isArray(children)) return children.map(textFromChildren).filter(Boolean).join(' ');
  if (React.isValidElement<{ children?: React.ReactNode; name?: string }>(children)) {
    const nested = textFromChildren(children.props.children);
    if (nested) return nested;
    if (children.props.name) return children.props.name.replace(/-/g, ' ').replace(/outline|filled/g, '').trim();
  }
  return '';
}

function hasVisibleText(children: React.ReactNode): boolean {
  if (typeof children === 'string') return !!children.trim();
  if (typeof children === 'number') return true;
  if (Array.isArray(children)) return children.some(hasVisibleText);
  if (React.isValidElement<{ children?: React.ReactNode }>(children)) return hasVisibleText(children.props.children);
  return false;
}

const AnimatedTouchableOpacity = Animated.createAnimatedComponent(NativeTouchableOpacity);

export const TurnlyTouchableOpacity = React.forwardRef<React.ElementRef<typeof NativeTouchableOpacity>, TouchableOpacityProps>(
  function TurnlyTouchableOpacity({ children, onPress, onPressIn, onPressOut, accessibilityLabel, style, ...props }, ref) {
  const { isAr } = useT();
  const scale = useRef(new Animated.Value(1)).current;
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((value) => { if (mounted) setReduceMotion(value); }).catch(() => {});
    const listener = AccessibilityInfo.addEventListener?.('reduceMotionChanged', setReduceMotion);
    return () => { mounted = false; listener?.remove(); };
  }, []);

  const animate = (value: number) => {
    Animated.spring(scale, { toValue: reduceMotion ? 1 : value, useNativeDriver: true, speed: 30, bounciness: 0 }).start();
  };
  const label = accessibilityLabel || textFromChildren(children) || (isAr ? 'زر' : 'Action');
  const iconOnlyTarget = hasVisibleText(children) ? null : { minWidth: 44, minHeight: 44, alignItems: 'center' as const, justifyContent: 'center' as const };
  const flatStyle = StyleSheet.flatten(style as ViewStyle) ?? {};
  const transforms = Array.isArray(flatStyle.transform) ? flatStyle.transform : [];

  return (
    <AnimatedTouchableOpacity
      {...props}
      ref={ref}
      style={[style, iconOnlyTarget, { transform: [...transforms, { scale }] }]}
      accessibilityRole={props.accessibilityRole ?? 'button'}
      accessibilityLabel={label}
      hitSlop={props.hitSlop ?? 6}
      onPressIn={(event) => { animate(0.97); onPressIn?.(event); }}
      onPressOut={(event) => { animate(1); onPressOut?.(event); }}
      onPress={(event) => {
        if (onPress && !props.disabled) Haptics.selectionAsync().catch(() => {});
        onPress?.(event);
      }}
    >
      {children}
    </AnimatedTouchableOpacity>
  );
  },
);
