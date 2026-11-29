import React, { useEffect } from 'react';
import { Text, View } from 'react-native';
import type { WorkbookPdfProps } from './WorkbookPdf.types';

let Pdf: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  Pdf = require('react-native-pdf').default;
} catch {
  Pdf = null;
}

export default function WorkbookPdf({ sourceUri, style, onLoad, onError }: WorkbookPdfProps) {
  useEffect(() => {
    if (!Pdf) onError();
  }, [onError]);

  if (!Pdf) {
    return (
      <View style={[{ flex: 1, alignItems: 'center', justifyContent: 'center' }, style]}>
        <Text>PDF viewing is unavailable on this device.</Text>
      </View>
    );
  }

  return (
    <Pdf
      source={{ uri: sourceUri, cache: true }}
      trustAllCerts={false}
      onLoadComplete={onLoad}
      onError={onError}
      style={style}
    />
  );
}
