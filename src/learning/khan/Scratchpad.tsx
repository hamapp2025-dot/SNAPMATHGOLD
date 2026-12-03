import React, { useRef, useState } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

/** Free drawing over the question. Coordinates are local to the pad. */
export default function Scratchpad({ color, clearKey }: { color: string; clearKey: number }) {
  const [paths, setPaths] = useState<string[]>([]);
  const current = useRef('');
  const [live, setLive] = useState('');
  const lastKey = useRef(clearKey);
  if (lastKey.current !== clearKey) {
    lastKey.current = clearKey;
    if (paths.length || live) { setPaths([]); setLive(''); }
  }
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: event => {
      const { locationX, locationY } = event.nativeEvent;
      current.current = `M${locationX.toFixed(1)},${locationY.toFixed(1)}`;
      setLive(current.current);
    },
    onPanResponderMove: event => {
      const { locationX, locationY } = event.nativeEvent;
      current.current += ` L${locationX.toFixed(1)},${locationY.toFixed(1)}`;
      setLive(current.current);
    },
    onPanResponderRelease: () => {
      const done = current.current;
      current.current = '';
      setLive('');
      if (done) setPaths(list => [...list, done]);
    },
  })).current;
  return (
    <View testID="scratchpad" style={StyleSheet.absoluteFill} {...pan.panHandlers}>
      <Svg width="100%" height="100%" pointerEvents="none">
        {paths.map((d, index) => <Path key={index} d={d} stroke={color} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
        {live ? <Path d={live} stroke={color} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null}
      </Svg>
    </View>
  );
}
