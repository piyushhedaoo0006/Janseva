// components/Animated.js — Shared animation primitives
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

// ── FadeSlide ────────────────────────────────────────────────────────────────
export function FadeSlide({ children, delay = 0, direction = 'up', style }) {
  const op = useRef(new Animated.Value(0)).current;
  const ty = useRef(new Animated.Value(direction === 'up' ? 28 : direction === 'down' ? -28 : 0)).current;
  const tx = useRef(new Animated.Value(direction === 'left' ? 28 : direction === 'right' ? -28 : 0)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(op, { toValue:1, duration:550, delay, easing:Easing.out(Easing.cubic), useNativeDriver:true }),
      Animated.timing(ty, { toValue:0, duration:550, delay, easing:Easing.out(Easing.cubic), useNativeDriver:true }),
      Animated.timing(tx, { toValue:0, duration:550, delay, easing:Easing.out(Easing.cubic), useNativeDriver:true }),
    ]).start();
  }, []);
  return <Animated.View style={[{ opacity:op, transform:[{translateY:ty},{translateX:tx}] }, style]}>{children}</Animated.View>;
}

// ── ScaleIn ──────────────────────────────────────────────────────────────────
export function ScaleIn({ children, delay = 0, style }) {
  const op = useRef(new Animated.Value(0)).current;
  const sc = useRef(new Animated.Value(0.8)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(op, { toValue:1, duration:480, delay, easing:Easing.out(Easing.back(1.5)), useNativeDriver:true }),
      Animated.spring(sc, { toValue:1, tension:60, friction:9, delay, useNativeDriver:true }),
    ]).start();
  }, []);
  return <Animated.View style={[{ opacity:op, transform:[{scale:sc}] }, style]}>{children}</Animated.View>;
}

// ── PressScale ───────────────────────────────────────────────────────────────
export function usePressAnim() {
  const sc = useRef(new Animated.Value(1)).current;
  const onIn  = () => Animated.spring(sc, { toValue:0.96, useNativeDriver:true, tension:200 }).start();
  const onOut = () => Animated.spring(sc, { toValue:1,    useNativeDriver:true, tension:200 }).start();
  return { sc, onIn, onOut };
}

// ── PulseDot ─────────────────────────────────────────────────────────────────
export function PulseDot({ color = '#10b981', size = 10 }) {
  const sc = useRef(new Animated.Value(1)).current;
  const op = useRef(new Animated.Value(0.9)).current;
  useEffect(() => {
    Animated.loop(Animated.sequence([
      Animated.parallel([
        Animated.timing(sc, { toValue:1.8, duration:900, useNativeDriver:true }),
        Animated.timing(op, { toValue:0,   duration:900, useNativeDriver:true }),
      ]),
      Animated.parallel([
        Animated.timing(sc, { toValue:1, duration:0, useNativeDriver:true }),
        Animated.timing(op, { toValue:0.9, duration:0, useNativeDriver:true }),
      ]),
    ])).start();
  }, []);
  return (
    <View style={{ width:size*2, height:size*2, alignItems:'center', justifyContent:'center' }}>
      <Animated.View style={{ position:'absolute', width:size*2, height:size*2, borderRadius:size, borderWidth:2, borderColor:color, transform:[{scale:sc}], opacity:op }} />
      <View style={{ width:size, height:size, borderRadius:size/2, backgroundColor:color }} />
    </View>
  );
}

// ── BounceDot ────────────────────────────────────────────────────────────────
export function BounceDot({ delay = 0, color = '#fff' }) {
  const y = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(Animated.sequence([
      Animated.timing(y, { toValue:-10, duration:380, delay, useNativeDriver:true, easing:Easing.out(Easing.quad) }),
      Animated.timing(y, { toValue:0,   duration:380,        useNativeDriver:true, easing:Easing.in(Easing.quad)  }),
      Animated.delay(200),
    ])).start();
  }, []);
  return <Animated.View style={[styles.dot, { backgroundColor:color, transform:[{translateY:y}] }]} />;
}

// ── ShimmerBar ────────────────────────────────────────────────────────────────
export function ShimmerBar({ width: w = 120, height: h = 14, radius = 7, style }) {
  const tx = useRef(new Animated.Value(-w)).current;
  useEffect(() => {
    Animated.loop(
      Animated.timing(tx, { toValue:w, duration:1200, useNativeDriver:true, easing:Easing.inOut(Easing.ease) })
    ).start();
  }, []);
  return (
    <View style={[{ width:w, height:h, borderRadius:radius, backgroundColor:'#E2E8F0', overflow:'hidden' }, style]}>
      <Animated.View style={{ ...StyleSheet.absoluteFillObject, backgroundColor:'rgba(255,255,255,0.6)', transform:[{translateX:tx}], width:w/2 }} />
    </View>
  );
}

// ── NotifBell ────────────────────────────────────────────────────────────────
export function NotifBell({ count = 0, color = '#fff', onPress }) {
  const rot = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!count) return;
    Animated.loop(Animated.sequence([
      Animated.timing(rot, { toValue:1,  duration:120, useNativeDriver:true }),
      Animated.timing(rot, { toValue:-1, duration:120, useNativeDriver:true }),
      Animated.timing(rot, { toValue:1,  duration:120, useNativeDriver:true }),
      Animated.timing(rot, { toValue:0,  duration:120, useNativeDriver:true }),
      Animated.delay(3000),
    ])).start();
  }, [count]);
  const spin = rot.interpolate({ inputRange:[-1,1], outputRange:['-15deg','15deg'] });
  return (
    <Animated.View style={{ transform:[{rotate:spin}] }}>
      <Ionicons name="notifications" size={22} color={color} />
      {count > 0 && (
        <View style={{ position:'absolute', top:-3, right:-3, backgroundColor:'#EF4444', width:16, height:16, borderRadius:8, alignItems:'center', justifyContent:'center' }}>
          <View style={{ color:'#fff', fontSize:9 }} />
        </View>
      )}
    </Animated.View>
  );
}

// ── FloatingCard ──────────────────────────────────────────────────────────────
export function FloatingCard({ children, style }) {
  const y = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(Animated.sequence([
      Animated.timing(y, { toValue:-5, duration:2000, useNativeDriver:true, easing:Easing.inOut(Easing.sine) }),
      Animated.timing(y, { toValue:0,  duration:2000, useNativeDriver:true, easing:Easing.inOut(Easing.sine) }),
    ])).start();
  }, []);
  return <Animated.View style={[{ transform:[{translateY:y}] }, style]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  dot: { width:10, height:10, borderRadius:5 },
});