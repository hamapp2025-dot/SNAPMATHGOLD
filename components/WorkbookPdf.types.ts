import type { StyleProp, ViewStyle } from 'react-native';

export type WorkbookPdfProps = {
  sourceUri: string;
  style?: StyleProp<ViewStyle>;
  onLoad: () => void;
  onError: () => void;
};
