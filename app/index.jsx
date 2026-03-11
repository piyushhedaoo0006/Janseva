import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  Line,
  Path,
  Polygon,
  Rect,
  Stop,
  LinearGradient as SvgGrad,
} from 'react-native-svg';
import { auth } from '../lib/firebaseConfig';

const { width: W, height: H } = Dimensions.get('window');

// ─────────────────────────────────────────────────────────────────────────────
// TAJ MAHAL  (pure SVG silhouette, white-glass on dark sky)
// ─────────────────────────────────────────────────────────────────────────────
function TajMahal({ opacity, scale, ty }) {
  const cx = W / 2;
  return (
    <Animated.View
      pointerEvents="none"
      style={{ position: 'absolute', bottom: 0, left: 0, right: 0, opacity, transform: [{ scale }, { translateY: ty }] }}
    >
      <Svg width={W} height={230} viewBox={`0 0 ${W} 230`}>
        <Defs>
          <SvgGrad id="g1" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#fff" stopOpacity="0.22" />
            <Stop offset="1" stopColor="#fff" stopOpacity="0.05" />
          </SvgGrad>
          <SvgGrad id="g2" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#fff" stopOpacity="0.07" />
            <Stop offset="1" stopColor="#fff" stopOpacity="0" />
          </SvgGrad>
        </Defs>

        {/* Ground */}
        <Rect x={0} y={200} width={W} height={30} fill="url(#g2)" />

        {/* Platform */}
        <Rect x={W * 0.16} y={178} width={W * 0.68} height={22} rx={3} fill="url(#g1)" />

        {/* Main body */}
        <Rect x={W * 0.29} y={118} width={W * 0.42} height={62} rx={4} fill="url(#g1)" />

        {/* Main iwan arch */}
        <Path d={`M${cx - W*0.12} 200 L${cx - W*0.12} 138 Q${cx} 108 ${cx + W*0.12} 138 L${cx + W*0.12} 200Z`} fill="rgba(255,255,255,0.09)" />
        <Path d={`M${cx - W*0.08} 200 L${cx - W*0.08} 145 Q${cx} 122 ${cx + W*0.08} 145 L${cx + W*0.08} 200Z`} fill="rgba(0,0,0,0.14)" />

        {/* Central dome */}
        <Path d={`M${cx - W*0.15} 118 Q${cx} 42 ${cx + W*0.15} 118Z`} fill="url(#g1)" />
        <Path d={`M${cx - W*0.08} 108 Q${cx} 68 ${cx + W*0.08} 108`} stroke="rgba(255,255,255,0.28)" strokeWidth={1.5} fill="none" />

        {/* Finial */}
        <Line x1={cx} y1={42} x2={cx} y2={18} stroke="rgba(255,255,255,0.5)" strokeWidth={2} />
        <Circle cx={cx} cy={16} r={4} fill="rgba(255,215,0,0.8)" />
        <Circle cx={cx} cy={16} r={7} fill="none" stroke="rgba(255,215,0,0.35)" strokeWidth={1} />

        {/* 4 Minarets */}
        {[0.19, 0.28, 0.72, 0.81].map((xr, i) => {
          const mx = W * xr;
          const mh = (i === 0 || i === 3) ? 100 : 85;
          const base = 200;
          return (
            <Svg key={i}>
              <Rect x={mx - 7} y={base - mh} width={14} height={mh} rx={3} fill="url(#g1)" />
              <Path d={`M${mx - 11} ${base - mh} Q${mx} ${base - mh - 22} ${mx + 11} ${base - mh}Z`} fill="url(#g1)" />
              <Line x1={mx} y1={base - mh - 22} x2={mx} y2={base - mh - 36} stroke="rgba(255,255,255,0.4)" strokeWidth={1.5} />
              <Circle cx={mx} cy={base - mh - 38} r={2.5} fill="rgba(255,215,0,0.65)" />
              <Rect x={mx - 9} y={base - mh + 22} width={18} height={4} rx={1} fill="rgba(255,255,255,0.1)" />
              {/* Minaret arch */}
              <Path d={`M${mx-5} ${base-15} L${mx-5} ${base-32} Q${mx} ${base-40} ${mx+5} ${base-32} L${mx+5} ${base-15}Z`} fill="rgba(0,0,0,0.14)" />
            </Svg>
          );
        })}

        {/* Corner chattris */}
        {[0.29, 0.71].map((xr, i) => {
          const bx = W * xr;
          return (
            <Svg key={i}>
              <Rect x={bx - 9} y={103} width={18} height={17} rx={2} fill="url(#g1)" />
              <Path d={`M${bx - 11} 103 Q${bx} 86 ${bx + 11} 103Z`} fill="url(#g1)" />
            </Svg>
          );
        })}

        {/* Arched windows */}
        {[0.32, 0.4, 0.6, 0.68].map((xr, i) => {
          const wx = W * xr;
          return <Path key={i} d={`M${wx-6} 178 L${wx-6} 158 Q${wx} 150 ${wx+6} 158 L${wx+6} 178Z`} fill="rgba(0,0,0,0.18)" />;
        })}

        {/* Cypress trees */}
        {[0.08, 0.14, 0.86, 0.92].map((xr, i) => {
          const tx = W * xr;
          return <Ellipse key={i} cx={tx} cy={170} rx={6} ry={26} fill="rgba(255,255,255,0.07)" />;
        })}

        {/* Reflecting pool */}
        <Rect x={W * 0.3} y={200} width={W * 0.4} height={16} rx={4} fill="rgba(255,255,255,0.05)" />
        <Line x1={W*0.3} y1={208} x2={W*0.7} y2={208} stroke="rgba(255,255,255,0.06)" strokeWidth={1} />
      </Svg>
    </Animated.View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// RED FORT  (warm saffron-amber silhouette)
// ─────────────────────────────────────────────────────────────────────────────
function RedFort({ opacity, scale }) {
  return (
    <Animated.View
      pointerEvents="none"
      style={{ position: 'absolute', bottom: 0, left: 0, right: 0, opacity, transform: [{ scale }] }}
    >
      <Svg width={W} height={170} viewBox={`0 0 ${W} 170`}>
        <Defs>
          <SvgGrad id="fg1" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FF8C42" stopOpacity="0.28" />
            <Stop offset="1" stopColor="#FF8C42" stopOpacity="0.07" />
          </SvgGrad>
        </Defs>

        {/* Long wall */}
        <Rect x={W*0.01} y={108} width={W*0.98} height={62} rx={3} fill="url(#fg1)" />

        {/* Merlons */}
        {Array.from({ length: 30 }).map((_, i) => (
          <Rect key={i} x={W*0.02 + i*(W*0.032)} y={96} width={W*0.017} height={14} rx={1} fill="rgba(255,140,66,0.22)" />
        ))}

        {/* Lahori Gate */}
        <Rect x={W*0.39} y={58} width={W*0.22} height={112} rx={4} fill="rgba(255,100,40,0.18)" />
        <Path d={`M${W*0.41} 168 L${W*0.41} 88 Q${W*0.5} 58 ${W*0.59} 88 L${W*0.59} 168Z`} fill="rgba(0,0,0,0.12)" />
        <Path d={`M${W*0.44} 168 L${W*0.44} 96 Q${W*0.5} 72 ${W*0.56} 96 L${W*0.56} 168Z`} fill="rgba(0,0,0,0.1)" />
        {/* Gate battlement */}
        {[0,1,2,3,4].map(i => (
          <Rect key={i} x={W*0.4 + i*(W*0.038)} y={48} width={W*0.022} height={12} rx={1} fill="rgba(255,140,66,0.28)" />
        ))}
        {/* Gate tower top */}
        <Path d={`M${W*0.44} 58 Q${W*0.5} 36 ${W*0.56} 58Z`} fill="rgba(255,140,66,0.22)" />
        <Line x1={W*0.5} y1={36} x2={W*0.5} y2={18} stroke="rgba(255,160,80,0.4)" strokeWidth={2} />
        <Polygon points={`${W*0.5},14 ${W*0.493},26 ${W*0.507},26`} fill="rgba(255,200,80,0.55)" />

        {/* Flanking towers */}
        {[0.11, 0.25, 0.75, 0.89].map((xr, i) => {
          const tx = W * xr;
          const th = (i===0||i===3) ? 70 : 56;
          return (
            <Svg key={i}>
              <Rect x={tx-15} y={170-th} width={30} height={th} rx={3} fill="rgba(255,120,50,0.16)" />
              <Path d={`M${tx-17} ${170-th} Q${tx} ${170-th-20} ${tx+17} ${170-th}Z`} fill="rgba(255,120,50,0.18)" />
              {[-1,0,1].map(j => (
                <Rect key={j} x={tx+j*10-4} y={170-th-5} width={7} height={9} rx={1} fill="rgba(255,120,50,0.2)" />
              ))}
              <Path d={`M${tx-7} 155 L${tx-7} 136 Q${tx} 127 ${tx+7} 136 L${tx+7} 155Z`} fill="rgba(0,0,0,0.14)" />
            </Svg>
          );
        })}
      </Svg>
    </Animated.View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// FLOATING STAR PARTICLES
// ─────────────────────────────────────────────────────────────────────────────
function StarParticles() {
  const stars = useRef(
    Array.from({ length: 38 }, (_, i) => ({
      x: Math.random() * W,
      y: Math.random() * H * 0.65,
      r: Math.random() * 2.2 + 0.6,
      anim: new Animated.Value(0),
      delay: i * 140,
      dur: 2400 + Math.random() * 2200,
      color: i % 4 === 0 ? '#FFD700' : i % 4 === 1 ? '#FF9933' : i % 4 === 2 ? '#FFFFFF' : '#B0C4FF',
    }))
  ).current;

  useEffect(() => {
    stars.forEach(s =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(s.anim, { toValue: 1, duration: s.dur, delay: s.delay, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(s.anim, { toValue: 0, duration: s.dur, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ])
      ).start()
    );
  }, []);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {stars.map((s, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute', left: s.x, top: s.y,
            width: s.r * 2, height: s.r * 2, borderRadius: s.r,
            backgroundColor: s.color,
            opacity: s.anim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 0.9, 0] }),
            transform: [{ translateY: s.anim.interpolate({ inputRange: [0, 1], outputRange: [0, -14] }) }],
          }}
        />
      ))}
    </View>
  );
}



// ─────────────────────────────────────────────────────────────────────────────
// TRICOLOR BAR
// ─────────────────────────────────────────────────────────────────────────────
function TricolorBar({ w = 200, h = 3 }) {
  return (
    <View style={{ flexDirection: 'row', width: w, height: h, borderRadius: h / 2, overflow: 'hidden' }}>
      <View style={{ flex: 1, backgroundColor: '#FF9933' }} />
      <View style={{ flex: 1, backgroundColor: '#FFFFFF' }} />
      <View style={{ flex: 1, backgroundColor: '#138808' }} />
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN SPLASH SCREEN
// ─────────────────────────────────────────────────────────────────────────────
export default function Index() {
  const router = useRouter();
  const [progress, setProgress] = useState(0);

  // refs
  const masterFade  = useRef(new Animated.Value(0)).current;
  const skyPulse    = useRef(new Animated.Value(0)).current;
  const tajOp       = useRef(new Animated.Value(0)).current;
  const tajSc       = useRef(new Animated.Value(1.1)).current;
  const tajTy       = useRef(new Animated.Value(50)).current;
  const fortOp      = useRef(new Animated.Value(0)).current;
  const fortSc      = useRef(new Animated.Value(1.05)).current;
  const logoOp      = useRef(new Animated.Value(0)).current;
  const logoSc      = useRef(new Animated.Value(0.4)).current;
  const titleOp     = useRef(new Animated.Value(0)).current;
  const titleTy     = useRef(new Animated.Value(32)).current;
  const btnOp       = useRef(new Animated.Value(0)).current;
  const btnTy       = useRef(new Animated.Value(50)).current;
  const progressAnim= useRef(new Animated.Value(0)).current;
  const glowPulse   = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, user => {
      if (user) { router.replace('/dashboard'); return; }
      runSplash();
    });
    return () => unsub();
  }, []);

  const runSplash = () => {
    // fade entire screen in
    Animated.timing(masterFade, { toValue: 1, duration: 700, useNativeDriver: true }).start();

    // sky glow loop
    Animated.loop(
      Animated.sequence([
        Animated.timing(skyPulse, { toValue: 1, duration: 3500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(skyPulse, { toValue: 0, duration: 3500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();

    // glow pulse for emblem
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowPulse, { toValue: 1, duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(glowPulse, { toValue: 0, duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();

    // Taj rises (t+300)
    setTimeout(() =>
      Animated.parallel([
        Animated.timing(tajOp, { toValue: 1, duration: 1400, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.spring(tajSc, { toValue: 1, tension: 60, friction: 10, useNativeDriver: true }),
        Animated.timing(tajTy, { toValue: 0, duration: 1200, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]).start(),
    300);

    // After 2.8s → crossfade to Red Fort
    setTimeout(() =>
      Animated.parallel([
        Animated.timing(tajOp, { toValue: 0, duration: 900, useNativeDriver: true }),
        Animated.timing(fortOp, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.spring(fortSc, { toValue: 1, tension: 55, friction: 9, useNativeDriver: true }),
      ]).start(),
    2900);

    // Logo pops in (t+900)
    setTimeout(() =>
      Animated.parallel([
        Animated.spring(logoSc, { toValue: 1, tension: 90, friction: 6, useNativeDriver: true }),
        Animated.timing(logoOp, { toValue: 1, duration: 550, useNativeDriver: true }),
      ]).start(),
    900);

    // Title slides up (t+1300)
    setTimeout(() =>
      Animated.parallel([
        Animated.timing(titleOp, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(titleTy, { toValue: 0, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]).start(),
    1300);

    // Buttons appear (t+2000)
    setTimeout(() =>
      Animated.parallel([
        Animated.timing(btnOp, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.timing(btnTy, { toValue: 0, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]).start(),
    2000);

    // Progress bar (7s total → redirect)
    Animated.timing(progressAnim, {
      toValue: 1, duration: 7000, easing: Easing.out(Easing.cubic), useNativeDriver: false,
    }).start(() => router.replace('/login'));

    const iv = setInterval(() => setProgress(p => { if (p >= 0.99) { clearInterval(iv); return 1; } return p + 0.015; }), 100);
  };

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor="#04091A" />

      {/* ── ANIMATED SKY ── */}
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: masterFade }]}>

        {/* Deep night sky layers */}
        <View style={s.sky1} />
        <View style={s.sky2} />

        {/* Horizon glow — pulses saffron */}
        <Animated.View style={[s.horizonGlow, {
          opacity: skyPulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }),
        }]} />

        {/* Moon */}
        <View style={s.moonWrap}>
          <View style={s.moon} />
          <View style={s.moonHalo} />
        </View>

        {/* Stars */}
        <StarParticles />
      </Animated.View>

      {/* ── LANDMARKS ── */}
      <TajMahal opacity={tajOp} scale={tajSc} ty={tajTy} />
      <RedFort opacity={fortOp} scale={fortSc} />

      {/* ── GROUND MIST ── */}
      <View style={s.mist} />
      <View style={s.mist2} />

      {/* ── MAIN CONTENT ── */}
      <Animated.View style={[s.content, { opacity: masterFade }]}>

        {/* EMBLEM */}
        <Animated.View style={[s.emblemWrap, { opacity: logoOp, transform: [{ scale: logoSc }] }]}>
          <Animated.View style={[s.emblemGlow, {
            opacity: glowPulse.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0.9] }),
            transform: [{ scale: glowPulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.3] }) }],
          }]} />
          <View style={s.emblemRing}>
            <View style={s.emblemInner}>
              <Ionicons name="shield-checkmark" size={52} color="rgba(255,215,0,0.85)" />
            </View>
          </View>
          <Text style={s.satyamev}>सत्यमेव जयते</Text>
        </Animated.View>

        {/* TITLE */}
        <Animated.View style={[s.titleWrap, { opacity: titleOp, transform: [{ translateY: titleTy }] }]}>
          <Text style={s.govLabel}>भारत सरकार  ·  Government of India</Text>

          <View style={{ marginVertical: 10 }}>
            <TricolorBar w={180} h={3} />
          </View>

          <Text style={s.mainHindi}>जनसेवा पोर्टल</Text>
          <Text style={s.mainEng}>JAN SEVA PORTAL</Text>

          <Text style={s.tagLine}>
            सभी सरकारी योजनाएं — एक ही स्थान पर{'\n'}
            <Text style={s.tagLineEng}>All Government Schemes at One Place</Text>
          </Text>
        </Animated.View>

        {/* PROGRESS */}
        <Animated.View style={[s.progressWrap, { opacity: titleOp }]}>
          <View style={s.progressTrack}>
            <Animated.View style={[s.progressFill, {
              width: progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
            }]} />
          </View>
          <Text style={s.progressTxt}>लोड हो रहा है... {Math.round(progress * 100)}%</Text>
        </Animated.View>

        {/* BUTTONS */}
        <Animated.View style={[s.btnWrap, { opacity: btnOp, transform: [{ translateY: btnTy }] }]}>
          <TouchableOpacity style={s.loginBtn} onPress={() => router.replace('/login')} activeOpacity={0.85}>
            <View style={s.loginBtnInner}>
              <Ionicons name="log-in-outline" size={20} color="#fff" />
              <Text style={s.loginTxt}>लॉगिन करें</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={s.registerBtn} onPress={() => router.push('/register')} activeOpacity={0.8}>
            <Ionicons name="person-add-outline" size={15} color="rgba(255,255,255,0.7)" />
            <Text style={s.registerTxt}>नया उपयोगकर्ता? रजिस्ट्रेशन करें</Text>
          </TouchableOpacity>
        </Animated.View>

        {/* FOOTER */}
        <Animated.View style={[s.footer, { opacity: titleOp }]}>
          <TricolorBar w={100} h={2} />
          <Text style={s.footerTxt}>Ministry of Electronics & Information Technology · NIC</Text>
        </Animated.View>

      </Animated.View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#04091A' },

  // Sky layers
  sky1: { ...StyleSheet.absoluteFillObject, backgroundColor: '#04091A' },
  sky2: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
    backgroundImage: undefined,
    // React Native doesn't support CSS gradients; use View layers
  },

  horizonGlow: {
    position: 'absolute',
    bottom: 160,
    left: -W * 0.2,
    right: -W * 0.2,
    height: 180,
    backgroundColor: 'rgba(255,120,40,0.18)',
    borderTopLeftRadius: W,
    borderTopRightRadius: W,
  },

  // Moon
  moonWrap: { position: 'absolute', top: H * 0.055, right: W * 0.1 },
  moon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FFF5CC',
    shadowColor: '#FFF5CC',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 22,
    elevation: 12,
  },
  moonHalo: {
    position: 'absolute',
    top: -12,
    left: -12,
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: 'rgba(255,245,200,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,245,200,0.12)',
  },

  // Mist
  mist: { position: 'absolute', bottom: 0, left: -30, right: -30, height: 90, backgroundColor: 'rgba(180,200,255,0.04)', borderTopLeftRadius: 250, borderTopRightRadius: 250 },
  mist2: { position: 'absolute', bottom: 0, left: -60, right: -60, height: 50, backgroundColor: 'rgba(255,200,150,0.04)', borderTopLeftRadius: 300, borderTopRightRadius: 300 },

  // Content
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingBottom: 210,
    paddingTop: 50,
    gap: 0,
  },

  // Emblem
  emblemWrap: { alignItems: 'center', marginBottom: 22 },
  emblemGlow: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,215,0,0.14)',
    top: -12,
  },
  emblemRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  emblemInner: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center' },
  satyamev: { fontSize: 12, color: 'rgba(255,215,0,0.8)', fontWeight: '700', letterSpacing: 2.5 },

  // Title
  titleWrap: { alignItems: 'center', marginBottom: 26, gap: 6 },
  govLabel: { fontSize: 10, color: 'rgba(255,255,255,0.45)', letterSpacing: 1.8, fontWeight: '600', textAlign: 'center' },
  mainHindi: {
    fontSize: 42,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
    textAlign: 'center',
    marginTop: 6,
    textShadowColor: 'rgba(255,140,0,0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 14,
  },
  mainEng: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.55)',
    fontWeight: '800',
    letterSpacing: 5,
    textAlign: 'center',
  },
  tagLine: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.45)',
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 8,
  },
  tagLineEng: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.3)',
  },

  // Progress
  progressWrap: { alignItems: 'center', marginBottom: 26, width: '100%' },
  progressTrack: {
    width: W * 0.68,
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressFill: { height: '100%', backgroundColor: '#FF9933', borderRadius: 2 },
  progressTxt: { fontSize: 10, color: 'rgba(255,255,255,0.35)', letterSpacing: 1.2 },

  // Buttons
  btnWrap: { width: '100%', gap: 12, alignItems: 'center', marginBottom: 18 },
  loginBtn: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#FF6200',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 12,
  },
  loginBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 18,
    backgroundColor: '#D4460E',
    borderWidth: 1,
    borderColor: 'rgba(255,153,51,0.35)',
    borderRadius: 16,
  },
  loginTxt: { color: '#fff', fontSize: 18, fontWeight: '800', letterSpacing: 0.4 },
  registerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  registerTxt: { color: 'rgba(255,255,255,0.7)', fontSize: 14, fontWeight: '600' },

  // Footer
  footer: { alignItems: 'center', gap: 8, marginTop: 4 },
  footerTxt: { fontSize: 9, color: 'rgba(255,255,255,0.25)', letterSpacing: 0.8, textAlign: 'center' },
});