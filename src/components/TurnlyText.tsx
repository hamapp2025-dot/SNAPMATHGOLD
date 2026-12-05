import React, { useMemo } from 'react';
import { InputAccessoryView, Keyboard, Platform, Pressable, StyleSheet, Text as NativeText, TextInput as NativeTextInput, View, type TextInputProps, type TextProps, type StyleProp, type TextStyle } from 'react-native';
import { useT } from '../config/LanguageContext';
import { useAppTheme } from '../theme/ThemeContext';
import { fontForWeight, TURNLY_FONTS, type TurnlyTextVariant } from '../theme/typography';
import { stabilizeMixedMathText } from '../utils/bidi';

function flattenStyles(style: StyleProp<TextStyle>) {
  return StyleSheet.flatten(style) ?? {};
}

function collectText(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(collectText).join('');
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return collectText(node.props.children);
  return '';
}

function containsArabic(text: string) {
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(text);
}

function looksMathematical(text: string) {
  return (/^[\s\d.,:%+\-−×÷/()]+(?:XP|xp)?$/.test(text) || /[=<>^√∫∑π∞±÷×]|\\frac|\\sqrt|[A-Za-z]\s*[\^_]\s*\{?[\dA-Za-z]/.test(text)) && !containsArabic(text);
}

function isDestructiveBorder(value: string) {
  const hex = value.match(/^#?([\da-f]{6})$/i);
  const rgb = value.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i);
  const channels = hex
    ? [Number.parseInt(hex[1].slice(0, 2), 16), Number.parseInt(hex[1].slice(2, 4), 16), Number.parseInt(hex[1].slice(4, 6), 16)]
    : rgb
      ? [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])]
      : null;
  return !!channels && channels[0] > channels[1] * 1.25 && channels[0] > channels[2] * 1.25;
}

function resolveFont(text: string, weight?: string | number, family?: string, variant: TurnlyTextVariant = 'body', size = 15) {
  const arabic = containsArabic(text);
  const explicitHeading = family?.startsWith('CormorantGaramond_') || family?.startsWith('Cairo_');
  const legacyWeight = family === 'Amiri_700Bold' ? '700' : weight;
  const semanticHeading = variant === 'heading' || !!explicitHeading || (family === 'Amiri_700Bold' && size >= 18);
  if (semanticHeading && !looksMathematical(text)) {
    return arabic
      ? (String(legacyWeight) === '800' || String(legacyWeight) === '900' ? TURNLY_FONTS.arabicHeadingHeavy : TURNLY_FONTS.arabicHeading)
      : String(legacyWeight) === '500'
        ? TURNLY_FONTS.latinHeadingMedium
        : String(legacyWeight) === '700' || String(legacyWeight) === '800'
          ? TURNLY_FONTS.latinHeadingBold
          : TURNLY_FONTS.latinHeadingSemibold;
  }
  return fontForWeight(legacyWeight, false);
}

export function TurnlyText({
  style,
  variant = 'body',
  children,
  ...props
}: TextProps & { variant?: TurnlyTextVariant }) {
  const { isAr } = useT();
  const flat = flattenStyles(style);
  const text = useMemo(() => collectText(children), [children]);
  const requestedSize = typeof flat.fontSize === 'number' ? flat.fontSize : 15;
  const family = resolveFont(text, flat.fontWeight, flat.fontFamily, variant, requestedSize);
  const isKicker = variant === 'kicker';
  const bodyLineHeight = Math.round(Math.max(13, requestedSize) * 1.45);
  const adjusted: TextStyle = {
    fontFamily: family,
    fontWeight: 'normal' as const,
    fontSize: Math.max(13, requestedSize),
    lineHeight: variant === 'heading'
      ? (typeof flat.lineHeight === 'number' ? flat.lineHeight : Math.round(Math.max(13, requestedSize) * 1.2))
      : Math.max(typeof flat.lineHeight === 'number' ? flat.lineHeight : bodyLineHeight, bodyLineHeight),
    writingDirection: isAr ? 'rtl' as const : 'ltr' as const,
    letterSpacing: isKicker && !containsArabic(text) ? 1.6 : containsArabic(text) ? 0 : flat.letterSpacing,
    textTransform: isKicker && !containsArabic(text) ? 'uppercase' as const : flat.textTransform,
    fontVariant: ['lining-nums', 'tabular-nums'],
  };

  // iOS (Fabric) mirrors 'left'/'right' for text laid out right-to-left. Screens
  // pass physical alignment ('right' for Arabic, as on web), so pre-swap it on
  // iOS to keep the result physical under the app-wide RTL direction.
  if (Platform.OS === 'ios' && isAr && (flat.textAlign === 'left' || flat.textAlign === 'right')) {
    adjusted.textAlign = flat.textAlign === 'left' ? 'right' : 'left';
  }

  return <NativeText {...props} style={[style, adjusted]}>{isolateFormulas(children, isAr)}</NativeText>;
}

/**
 * Arabic text: every formula / Latin run is wrapped in a left-to-right isolate so
 * math never reorders with the right-to-left sentence around it.
 */
function isolateFormulas(children: React.ReactNode, isAr: boolean): React.ReactNode {
  if (!isAr) return children;
  if (typeof children === 'string') return stabilizeMixedMathText(children, true);
  if (Array.isArray(children) && children.length && children.every((c) => typeof c === 'string' || typeof c === 'number')) {
    return stabilizeMixedMathText(children.join(''), true);
  }
  return children;
}

export function TurnlyTextInput({ style, ...props }: TextInputProps) {
  const { isAr } = useT();
  const { theme } = useAppTheme();
  const [focused, setFocused] = React.useState(false);
  const flat = flattenStyles(style);
  const family = fontForWeight(flat.fontWeight, false);
  const fontSize = Math.max(13, typeof flat.fontSize === 'number' ? flat.fontSize : 15);
  // IBM Plex Sans Arabic / Cairo need about 1.6em for Arabic dots and descenders
  // (ي ج غ ز), more than Latin text, so the field is sized from that, never squeezed.
  const lineBox = Math.ceil(fontSize * 1.6);
  const num = (value: unknown) => (typeof value === 'number' ? value : undefined);
  const padTop = num(flat.paddingTop) ?? num(flat.paddingVertical) ?? num(flat.padding) ?? (props.multiline ? 10 : 0);
  const padBottom = num(flat.paddingBottom) ?? num(flat.paddingVertical) ?? num(flat.padding) ?? (props.multiline ? 10 : 0);
  const border = typeof flat.borderWidth === 'number' ? flat.borderWidth : 1;
  const minHeight = Math.max(54, lineBox + padTop + padBottom + border * 2);
  const needsNumberDone = Platform.OS === 'ios' && ['number-pad', 'numeric', 'decimal-pad', 'phone-pad'].includes(props.keyboardType ?? '');
  const accessoryId = needsNumberDone ? 'turnly-numeric-done' : undefined;
  const explicitBorder = typeof flat.borderColor === 'string' ? flat.borderColor : undefined;
  const isErrorBorder = !!explicitBorder && (
    explicitBorder.toLowerCase() === theme.danger.toLowerCase() || isDestructiveBorder(explicitBorder)
  );
  return (
    <>
      <NativeTextInput
        {...props}
        accessibilityLabel={props.accessibilityLabel ?? (typeof props.placeholder === 'string' ? props.placeholder : undefined)}
        inputAccessoryViewID={props.inputAccessoryViewID ?? accessoryId}
        onFocus={(event) => { setFocused(true); props.onFocus?.(event); }}
        onBlur={(event) => { setFocused(false); props.onBlur?.(event); }}
        style={[
          style,
          {
            fontFamily: family,
            fontSize,
            // A fixed lineHeight on a single-line iOS field shifts and clips Arabic marks,
            // so only multiline inputs get one, and it is tall enough for them.
            lineHeight: props.multiline ? Math.max(typeof flat.lineHeight === 'number' ? flat.lineHeight : 0, lineBox) : undefined,
            paddingTop: padTop,
            paddingBottom: padBottom,
            textAlignVertical: props.multiline ? 'top' : 'center',
            writingDirection: isAr ? 'rtl' : 'ltr',
            textAlign: typeof flat.textAlign === 'string' ? flat.textAlign : isAr ? 'right' : 'left',
            height: typeof flat.height === 'number' ? Math.max(flat.height, minHeight) : flat.height,
            minHeight: Math.max(minHeight, typeof flat.minHeight === 'number' ? flat.minHeight : 0),
            minWidth: 0,
            outlineWidth: 0,
            borderRadius: 16,
            borderWidth: typeof flat.borderWidth === 'number' ? flat.borderWidth : 1,
            borderColor: isErrorBorder
              ? explicitBorder
              : focused
                ? theme.gold
                : theme.input,
          },
        ]}
      />
      {needsNumberDone ? (
        <InputAccessoryView nativeID={accessoryId}>
          <View style={[inputStyles.accessory, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Pressable accessibilityRole="button" accessibilityLabel={isAr ? 'تم' : 'Done'} onPress={() => Keyboard.dismiss()} hitSlop={10}>
              <NativeText style={{ color: theme.accent, fontFamily: TURNLY_FONTS.bodySemibold, fontSize: 15 }}>{isAr ? 'تم' : 'Done'}</NativeText>
            </Pressable>
          </View>
        </InputAccessoryView>
      ) : null}
    </>
  );
}

const inputStyles = StyleSheet.create({
  accessory: { height: 44, borderTopWidth: StyleSheet.hairlineWidth, alignItems: 'flex-end', justifyContent: 'center', paddingHorizontal: 18 },
});
