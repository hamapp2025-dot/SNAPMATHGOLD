import React, { useCallback, useEffect, useRef } from 'react';
import { WebView } from 'react-native-web-webview';
import type { WorkbookPdfProps } from './WorkbookPdf.types';

export default function WorkbookPdf({ sourceUri, style, onLoad, onError }: WorkbookPdfProps) {
  const loadTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  useEffect(() => {
    loadTimeoutRef.current = setTimeout(() => onErrorRef.current(), 20_000);
    return () => {
      if (loadTimeoutRef.current) clearTimeout(loadTimeoutRef.current);
    };
  }, [sourceUri]);

  const handleLoad = useCallback(() => {
    if (loadTimeoutRef.current) clearTimeout(loadTimeoutRef.current);
    onLoad();
  }, [onLoad]);

  return (
    <WebView
      source={{ uri: sourceUri }}
      title="Workbook PDF"
      onLoad={handleLoad}
      style={style}
    />
  );
}
