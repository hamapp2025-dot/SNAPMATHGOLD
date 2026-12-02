import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View, type PressableProps, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppTheme } from '../theme/ThemeContext';
import { useT } from '../config/LanguageContext';
import { TurnlyText } from './TurnlyText';
import { Ionicons } from '@expo/vector-icons';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function GlassCard({ children, style, testID }: { children: React.ReactNode; style?: ViewStyle | ViewStyle[]; testID?: string }) {
  const { theme } = useAppTheme();
  return (
    <View testID={testID} style={[ui.card, {
      backgroundColor: theme.glass,
      borderColor: theme.glassBorder,
    }, style]}>
      {Platform.OS === 'ios' ? <BlurView pointerEvents="none" intensity={theme.id === 'light' ? 16 : 18} tint={theme.id === 'light' ? 'light' : 'dark'} style={StyleSheet.absoluteFillObject} /> : null}
      <LinearGradient pointerEvents="none" colors={[theme.id === 'light' ? 'rgba(222,159,33,0.05)' : 'rgba(239,188,69,0.07)', 'transparent']} style={ui.cardSheen} />
      {children}
    </View>
  );
}

export function MidnightHero({ children, style, testID }: { children: React.ReactNode; style?: ViewStyle | ViewStyle[]; testID?: string }) {
  return (
    <View testID={testID} style={[ui.hero, style]}>
      <LinearGradient pointerEvents="none" colors={['#16244F', '#0A1129']} style={StyleSheet.absoluteFillObject} />
      <View pointerEvents="none" style={ui.heroGoldHalo} />
      <View pointerEvents="none" style={ui.heroBlueHalo} />
      <View pointerEvents="none" style={ui.heroLine} />
      {children}
    </View>
  );
}

type TurnlyButtonProps = PressableProps & {
  variant?: 'primary' | 'outline' | 'ghost' | 'danger' | 'glass';
  small?: boolean;
  label: string;
  children: React.ReactNode;
  style?: PressableProps['style'];
};

export function TurnlyButton({ variant = 'primary', small, label, children, onPress, onPressIn, onPressOut, onHoverIn, onHoverOut, style, disabled, ...props }: TurnlyButtonProps) {
  const { theme } = useAppTheme();
  const { isAr } = useT();
  const scale = useRef(new Animated.Value(1)).current;
  const [reduceMotion, setReduceMotion] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => { if (mounted) setReduceMotion(enabled); }).catch(() => {});
    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', setReduceMotion);
    return () => { mounted = false; sub?.remove(); };
  }, []);

  const animateTo = (toValue: number) => {
    Animated.spring(scale, { toValue: reduceMotion ? 1 : toValue, useNativeDriver: true, speed: 28, bounciness: 0 }).start();
  };
  const colors: readonly [string, string, ...string[]] = variant === 'primary' ? theme.primaryButtonGradient : ['transparent', 'transparent'];
  const foreground = variant === 'primary'
    ? theme.primaryButtonInk
    : variant === 'danger'
      ? (theme.id === 'midnight' ? '#070B17' : '#FBF7EE')
      : theme.text;
  const buttonChildren = React.Children.map(children, (child) => {
    if (typeof child === 'string' || typeof child === 'number') {
      return <TurnlyText style={{ color: foreground }}>{child}</TurnlyText>;
    }
    if (React.isValidElement(child) && child.type === TurnlyText) {
      const textChild = child as React.ReactElement<any>;
      return React.cloneElement(child as React.ReactElement<any>, {
        style: [textChild.props.style, { color: foreground }],
      });
    }
    return child;
  });
  // Animated components must receive resolved styles, not Pressable's callback.
  // Keep web hover state while remaining compatible with native-only RN types.
  const interactionState = { pressed, hovered };
  const requestedStyle = typeof style === 'function' ? style(interactionState) : style;
  const flattened = StyleSheet.flatten(requestedStyle) ?? {};
  const { transform: suppliedTransform, ...restStyle } = flattened;

  return (
      <AnimatedPressable
        {...props}
        disabled={disabled}
        accessibilityRole={props.accessibilityRole ?? 'button'}
        accessibilityLabel={label}
        onHoverIn={(event) => { setHovered(true); onHoverIn?.(event); }}
        onHoverOut={(event) => { setHovered(false); onHoverOut?.(event); }}
        onPressIn={(event) => {
          setPressed(true);
          if (!disabled) animateTo(0.97);
          onPressIn?.(event);
        }}
        onPressOut={(event) => {
          setPressed(false);
          animateTo(1);
          onPressOut?.(event);
        }}
        onPress={(event) => {
          if (!disabled && variant === 'primary') Haptics.selectionAsync().catch(() => {});
          onPress?.(event);
        }}
        style={[
            ui.button,
            { flexDirection: 'row' },
            small && ui.buttonSmall,
            restStyle,
            variant === 'outline' && { backgroundColor: 'transparent', borderColor: theme.border, borderWidth: 1 },
            variant === 'ghost' && { backgroundColor: 'transparent' },
            variant === 'danger' && { backgroundColor: theme.danger, borderColor: theme.danger },
            variant === 'glass' && { backgroundColor: theme.glass, borderColor: theme.glassBorder, borderWidth: 1 },
            variant === 'primary' && [ui.primaryButton, { backgroundColor: theme.primary, minHeight: small ? 44 : 52, borderRadius: 999 }],
            {
              transform: [{ scale: reduceMotion || disabled ? 1 : scale }, ...(Array.isArray(suppliedTransform) ? suppliedTransform : suppliedTransform ? [suppliedTransform] : [])],
            },
            disabled && { opacity: 0.5 },
             pressed && !reduceMotion && !disabled && { opacity: 0.92 },
         ]}>
        {variant === 'primary' ? <LinearGradient colors={colors} style={StyleSheet.absoluteFillObject} /> : null}
         {buttonChildren}
      </AnimatedPressable>
  );
}

export function TurnlySheet({ visible, onClose, children, footer }: { visible: boolean; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode }) {
  const { theme } = useAppTheme();
  const { isAr } = useT();
  return (
    <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
      {/* Modals render outside the app root, so they set their own writing direction. */}
      <View style={[ui.sheetBackdrop, { direction: isAr ? 'rtl' : 'ltr' }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close dialog" onPress={onClose} style={StyleSheet.absoluteFillObject} />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[ui.sheet, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <SafeAreaView edges={['bottom']} style={{ flex: 1 }}>
            <View style={ui.grabber} />
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={ui.sheetContent}>{children}</ScrollView>
            {footer ? <View style={[ui.sheetFooter, { borderColor: theme.border }]}>{footer}</View> : null}
          </SafeAreaView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

export function TurnlySkeleton({ style }: { style?: ViewStyle | ViewStyle[] }) {
  const { theme } = useAppTheme();
  const opacity = React.useRef(new Animated.Value(0.42)).current;
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
  }, []);
  useEffect(() => {
    if (reduceMotion) {
      opacity.setValue(0.55);
      return;
    }
    const pulse = Animated.loop(Animated.sequence([
      Animated.timing(opacity, { toValue: 0.82, duration: 720, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 0.42, duration: 720, useNativeDriver: true }),
    ]));
    pulse.start();
    return () => pulse.stop();
  }, [opacity, reduceMotion]);
  return <Animated.View style={[{ backgroundColor: theme.id === 'light' ? 'rgba(222,159,33,0.12)' : 'rgba(239,188,69,0.10)', borderRadius: 14, opacity }, style]} />;
}

export function TurnlyEmptyState({ title, detail, icon = 'sparkles-outline' }: { title: string; detail?: string; icon?: keyof typeof Ionicons.glyphMap }) {
  const { theme } = useAppTheme();
  return (
    <View style={ui.emptyState}>
      <View style={[ui.emptyIcon, { borderColor: theme.accent, backgroundColor: theme.id === 'light' ? 'rgba(222,159,33,0.08)' : 'rgba(239,188,69,0.08)' }]}>
        <Ionicons name={icon} size={22} color={theme.accent} />
      </View>
      <TurnlyText variant="heading" style={{ color: theme.text, textAlign: 'center', fontSize: 21 }}>{title}</TurnlyText>
      {detail ? <TurnlyText style={{ color: theme.muted, textAlign: 'center', maxWidth: 290 }}>{detail}</TurnlyText> : null}
    </View>
  );
}

export function TurnlyChip({ children, tone = 'muted' }: { children: React.ReactNode; tone?: 'muted' | 'gold' | 'success' | 'danger' | 'navy' }) {
  const { theme } = useAppTheme();
  const tokens = {
    muted: { bg: theme.surfaceSoft, fg: theme.muted, border: theme.border },
    gold: { bg: theme.id === 'light' ? '#FAEDCC' : '#3F3217', fg: theme.id === 'light' ? '#71480F' : '#F5CE73', border: theme.accent },
    success: { bg: theme.id === 'light' ? 'rgba(39,124,96,0.1)' : 'rgba(64,191,141,0.12)', fg: theme.id === 'light' ? '#277C60' : '#40BF8D', border: theme.id === 'light' ? '#277C60' : '#40BF8D' },
    danger: { bg: theme.id === 'light' ? 'rgba(208,52,42,0.1)' : 'rgba(227,93,75,0.12)', fg: theme.danger, border: theme.danger },
    navy: { bg: theme.id === 'light' ? '#152451' : '#142049', fg: '#F3EEE2', border: theme.id === 'light' ? '#152451' : '#213059' },
  }[tone];
  return <View style={[ui.chip, { backgroundColor: tokens.bg, borderColor: tokens.border }]}><TurnlyText style={{ color: tokens.fg, fontSize: 13 }}>{children}</TurnlyText></View>;
}

const ui = StyleSheet.create({
  card: { borderRadius: 26, borderWidth: 1, padding: 18, overflow: 'hidden', shadowColor: '#070B17', shadowOpacity: 0.18, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 5 },
  cardSheen: { position: 'absolute', top: 0, left: 0, right: 0, height: 86 },
  hero: { borderRadius: 30, padding: 20, overflow: 'hidden', minHeight: 205 },
  heroGoldHalo: { position: 'absolute', top: -42, right: -24, width: 112, height: 112, borderRadius: 56, backgroundColor: 'rgba(222,159,33,0.16)' },
  heroBlueHalo: { position: 'absolute', bottom: -100, left: -70, width: 220, height: 180, borderRadius: 100, backgroundColor: 'rgba(52,84,180,0.28)' },
  heroLine: { position: 'absolute', top: 0, left: 20, right: 20, height: 1, backgroundColor: 'rgba(239,188,69,0.42)' },
  button: { minHeight: 52, borderRadius: 999, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center', gap: 8, overflow: 'hidden', position: 'relative' },
  buttonSmall: { minHeight: 44, paddingHorizontal: 16 },
  primaryButton: { backgroundColor: '#DE9F21', shadowColor: '#BF7D22', shadowOpacity: 0.24, shadowRadius: 13, shadowOffset: { width: 0, height: 5 }, elevation: 4 },
  sheetBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(4,8,18,0.62)' },
  sheet: { maxHeight: '92%', borderTopLeftRadius: 30, borderTopRightRadius: 30, borderWidth: 1, overflow: 'hidden' },
  grabber: { width: 42, height: 4, borderRadius: 2, backgroundColor: '#969CAE', opacity: 0.52, alignSelf: 'center', marginTop: 10, marginBottom: 10 },
  sheetContent: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 20 },
  sheetFooter: { padding: 16, borderTopWidth: 1, paddingBottom: Platform.OS === 'ios' ? 10 : 16 },
  emptyState: { alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 20, paddingVertical: 28 },
  emptyIcon: { width: 54, height: 54, borderWidth: 1, borderStyle: 'dashed', borderRadius: 27, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  chip: { minHeight: 30, borderWidth: 1, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 4, alignItems: 'center', justifyContent: 'center' },
});
