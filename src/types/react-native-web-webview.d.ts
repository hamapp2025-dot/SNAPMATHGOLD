declare module 'react-native-web-webview' {
  import type { ComponentType } from 'react';
  import type { StyleProp, ViewStyle } from 'react-native';

  type WebViewProps = {
    source: { uri: string };
    title?: string;
    onLoad?: () => void;
    style?: StyleProp<ViewStyle>;
  };

  export const WebView: ComponentType<WebViewProps>;
}
