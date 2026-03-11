import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

const { width: W, height: H } = Dimensions.get('window');

// ─── Tricolor Bar ─────────────────────────────────────────────────────────────
function TricolorBar({ w = 160, h = 3 }) {
  return (
    <View style={{ flexDirection: 'row', width: w, height: h, borderRadius: 2, overflow: 'hidden' }}>
      <View style={{ flex: 1, backgroundColor: '#FF9933' }} />
      <View style={{ flex: 1, backgroundColor: '#FFFFFF' }} />
      <View style={{ flex: 1, backgroundColor: '#138808' }} />
    </View>
  );
}

// ─── Floating particle dots ───────────────────────────────────────────────────
function FloatingDots() {
  const dots = useRef(
    Array.from({ length: 14 }, (_, i) => ({
      x: Math.random() * W,
      y: Math.random() * H * 0.5,
      r: Math.random() * 3 + 1,
      anim: new Animated.Value(0),
      delay: i * 300,
      dur: 3000 + Math.random() * 2000,
      color: i % 3 === 0 ? '#FF9933' : i % 3 === 1 ? '#138808' : 'rgba(0,56,168,0.5)',
    }))
  ).current;

  useEffect(() => {
    dots.forEach(d =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(d.anim, { toValue: 1, duration: d.dur, delay: d.delay, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(d.anim, { toValue: 0, duration: d.dur, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ])
      ).start()
    );
  }, []);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {dots.map((d, i) => (
        <Animated.View key={i} style={{
          position: 'absolute', left: d.x, top: d.y,
          width: d.r * 2, height: d.r * 2, borderRadius: d.r,
          backgroundColor: d.color,
          opacity: d.anim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 0.6, 0] }),
          transform: [{ translateY: d.anim.interpolate({ inputRange: [0, 1], outputRange: [0, -18] }) }],
        }} />
      ))}
    </View>
  );
}

// ─── Fade + Slide wrapper ─────────────────────────────────────────────────────
function FadeIn({ children, delay = 0, style }) {
  const op = useRef(new Animated.Value(0)).current;
  const ty = useRef(new Animated.Value(30)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(op, { toValue: 1, duration: 550, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(ty, { toValue: 0, duration: 550, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, []);
  return <Animated.View style={[{ opacity: op, transform: [{ translateY: ty }] }, style]}>{children}</Animated.View>;
}

// ─── OTP Input Box ────────────────────────────────────────────────────────────
// FIX: scale uses useNativeDriver:true, borderColor uses useNativeDriver:false
// They CANNOT share the same Animated.View. Split into two nested views.
function OtpBox({ value, focused }) {
  const scale = useRef(new Animated.Value(1)).current;   // native driver ✅
  const borderAnim = useRef(new Animated.Value(0)).current; // JS driver ✅

  useEffect(() => {
    // Run independently — no Animated.parallel mixing drivers
    Animated.spring(scale, {
      toValue: value ? 1.08 : 1,
      tension: 120,
      friction: 6,
      useNativeDriver: true,   // only transform
    }).start();
  }, [value]);

  useEffect(() => {
    Animated.timing(borderAnim, {
      toValue: focused ? 1 : value ? 0.6 : 0,
      duration: 200,
      useNativeDriver: false,  // only borderColor (layout prop)
    }).start();
  }, [focused, value]);

  const borderColor = borderAnim.interpolate({
    inputRange: [0, 0.6, 1],
    outputRange: ['#E2E8F0', '#FF9933', '#0052CC'],
  });

  return (
    // Outer: JS driver (borderColor) — no transform here
    <Animated.View style={[s.otpBox, { borderColor }]}>
      {/* Inner: native driver (scale) — no borderColor here */}
      <Animated.View style={{ transform: [{ scale }], alignItems: 'center', justifyContent: 'center' }}>
        <Text style={[s.otpDigit, value && s.otpDigitFilled]}>
          {value ? '●' : ''}
        </Text>
        {focused && !value && <View style={s.cursor} />}
      </Animated.View>
    </Animated.View>
  );
}

// ─── MAIN LOGIN SCREEN ────────────────────────────────────────────────────────
export default function Login() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [step, setStep] = useState(1); // 1 = phone, 2 = otp
  const [loading, setLoading] = useState(false);
  const [focusedOtp, setFocusedOtp] = useState(0);
  const [otpStorage, setOtpStorage] = useState({});
  const [timer, setTimer] = useState(30);
  const [canResend, setCanResend] = useState(false);

  const otpRefs = useRef([]);
  const successAnim = useRef(new Animated.Value(0)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;

  // Countdown timer for resend
  useEffect(() => {
    if (step === 2) {
      setTimer(30);
      setCanResend(false);
      const iv = setInterval(() => {
        setTimer(t => {
          if (t <= 1) { clearInterval(iv); setCanResend(true); return 0; }
          return t - 1;
        });
      }, 1000);
      return () => clearInterval(iv);
    }
  }, [step]);

  const generateRandomOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

  // ── Send OTP ──────────────────────────────────────────────────────────────
  const sendOTP = async () => {
    if (phone.length !== 10) return;
    setLoading(true);
    try {
      const newOTP = generateRandomOTP();
      setOtpStorage(prev => ({ ...prev, [phone]: newOTP }));
      // OTP only shown in terminal, never on screen
      console.log('\n╔══════════════════════════════════╗');
      console.log('║       JAN SEVA PORTAL — OTP      ║');
      console.log('╠══════════════════════════════════╣');
      console.log(`║  📱 Phone  : +91 ${phone}     ║`);
      console.log(`║  🔑 OTP    : ${newOTP}               ║`);
      console.log('╚══════════════════════════════════╝\n');
      // Animate step transition
      setStep(2);
      setTimeout(() => otpRefs.current[0]?.focus(), 400);
    } finally {
      setLoading(false);
    }
  };

  // ── Verify OTP ────────────────────────────────────────────────────────────
  const verifyOTP = async () => {
    const entered = otp.join('');
    if (entered.length !== 6) return;
    setLoading(true);
    try {
      const stored = otpStorage[phone];
      console.log(`🔍 Verifying OTP: entered=${entered}, stored=${stored}`);

      if (entered === stored) {
        // Success animation
        Animated.spring(successAnim, { toValue: 1, tension: 80, friction: 6, useNativeDriver: true }).start();
        setOtpStorage({});
        console.log('✅ LOGIN SUCCESS — redirecting to dashboard');
        setTimeout(() => router.replace({ pathname: '/dashboard', params: { phone } }), 700);
      } else {
        // Shake animation
        Animated.sequence([
          Animated.timing(shakeAnim, { toValue: 10, duration: 60, useNativeDriver: true }),
          Animated.timing(shakeAnim, { toValue: -10, duration: 60, useNativeDriver: true }),
          Animated.timing(shakeAnim, { toValue: 8, duration: 60, useNativeDriver: true }),
          Animated.timing(shakeAnim, { toValue: -8, duration: 60, useNativeDriver: true }),
          Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
        ]).start();
        setOtp(['', '', '', '', '', '']);
        setTimeout(() => otpRefs.current[0]?.focus(), 100);
      }
    } finally {
      setLoading(false);
    }
  };

  const onOtpChange = (text, index) => {
    const newOtp = [...otp];
    newOtp[index] = text.replace(/\D/g, '').slice(-1);
    setOtp(newOtp);
    if (text && index < 5) {
      otpRefs.current[index + 1]?.focus();
      setFocusedOtp(index + 1);
    }
    // Auto-verify when all 6 filled
    if (index === 5 && text) {
      setTimeout(() => {
        const entered = [...newOtp.slice(0, 5), text.replace(/\D/g, '').slice(-1)].join('');
        if (entered.length === 6) verifyOTPDirect(entered);
      }, 200);
    }
  };

  const onOtpKeyPress = (key, index) => {
    if (key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
      setFocusedOtp(index - 1);
    }
  };

  const verifyOTPDirect = async (entered) => {
    setLoading(true);
    try {
      const stored = otpStorage[phone];
      if (entered === stored) {
        Animated.spring(successAnim, { toValue: 1, tension: 80, friction: 6, useNativeDriver: true }).start();
        setOtpStorage({});
        setTimeout(() => router.replace({ pathname: '/dashboard', params: { phone } }), 700);
      } else {
        Animated.sequence([
          Animated.timing(shakeAnim, { toValue: 10, duration: 60, useNativeDriver: true }),
          Animated.timing(shakeAnim, { toValue: -10, duration: 60, useNativeDriver: true }),
          Animated.timing(shakeAnim, { toValue: 8, duration: 60, useNativeDriver: true }),
          Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
        ]).start();
        setOtp(['', '', '', '', '', '']);
        setTimeout(() => otpRefs.current[0]?.focus(), 100);
      }
    } finally {
      setLoading(false);
    }
  };

  const resendOTP = () => {
    if (!canResend) return;
    const newOTP = generateRandomOTP();
    setOtpStorage(prev => ({ ...prev, [phone]: newOTP }));
    console.log('\n╔══════════════════════════════════╗');
    console.log('║     JAN SEVA PORTAL — RESEND     ║');
    console.log('╠══════════════════════════════════╣');
    console.log(`║  📱 Phone  : +91 ${phone}     ║`);
    console.log(`║  🔑 OTP    : ${newOTP}               ║`);
    console.log('╚══════════════════════════════════╝\n');
    setOtp(['', '', '', '', '', '']);
    setTimer(30);
    setCanResend(false);
    const iv = setInterval(() => {
      setTimer(t => { if (t <= 1) { clearInterval(iv); setCanResend(true); return 0; } return t - 1; });
    }, 1000);
    setTimeout(() => otpRefs.current[0]?.focus(), 300);
  };

  const goBack = () => {
    setStep(1);
    setOtp(['', '', '', '', '', '']);
  };

  const isPhoneValid = phone.length === 10;
  const isOtpFull = otp.join('').length === 6;

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor="#04091A" />

      {/* ── Background ── */}
      <View style={s.bgTop} />
      <View style={s.bgBottom} />

      {/* Decorative large chakra behind everything */}

      <FloatingDots />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

          {/* ── HEADER ── */}
          <FadeIn delay={0} style={s.header}>
            <View style={s.emblem}>
              <View style={s.emblemRing}>
                <Ionicons name="shield-checkmark" size={40} color="rgba(255,215,0,0.85)" />
              </View>
            </View>
            <Text style={s.govTitle}>भारत सरकार</Text>
            <View style={{ marginVertical: 8 }}><TricolorBar w={120} h={2.5} /></View>
            <Text style={s.portalTitle}>जनसेवा पोर्टल</Text>
            <Text style={s.portalSub}>Jan Seva Portal · Government of India</Text>
          </FadeIn>

          {/* ── CARD ── */}
          <Animated.View style={[s.card, { transform: [{ translateX: shakeAnim }] }]}>

            {/* Step indicator */}
            <FadeIn delay={100}>
              <View style={s.stepRow}>
                <View style={[s.stepDot, s.stepDotActive]} />
                <View style={[s.stepLine, step === 2 && s.stepLineActive]} />
                <View style={[s.stepDot, step === 2 && s.stepDotActive]} />
              </View>
              <View style={s.stepLabels}>
                <Text style={[s.stepLbl, s.stepLblActive]}>Mobile</Text>
                <Text style={[s.stepLbl, step === 2 && s.stepLblActive]}>OTP</Text>
              </View>
            </FadeIn>

            {step === 1 ? (
              /* ── STEP 1: PHONE ── */
              <FadeIn delay={160} key="phone">
                <Text style={s.cardTitle}>मोबाइल से लॉगिन</Text>
                <Text style={s.cardSub}>अपना 10 अंकों का मोबाइल नंबर दर्ज करें</Text>

                <View style={[s.phoneField, isPhoneValid && s.phoneFieldActive]}>
                  <View style={s.phonePrefix}>
                    <Text style={s.phonePrefixTxt}>🇮🇳 +91</Text>
                  </View>
                  <View style={s.phoneDivider} />
                  <TextInput
                    style={s.phoneInput}
                    placeholder="XXXXX XXXXX"
                    placeholderTextColor="#CBD5E1"
                    keyboardType="phone-pad"
                    maxLength={10}
                    value={phone}
                    onChangeText={setPhone}
                  />
                  {isPhoneValid && (
                    <View style={s.phoneCheck}>
                      <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                    </View>
                  )}
                </View>

                <Text style={s.otpNote}>
                  <Ionicons name="information-circle-outline" size={12} color="#94A3B8" />
                  {' '}OTP आपके VS Code terminal में दिखेगा
                </Text>

                <TouchableOpacity
                  style={[s.primaryBtn, (!isPhoneValid || loading) && s.primaryBtnDisabled]}
                  onPress={sendOTP}
                  disabled={!isPhoneValid || loading}
                  activeOpacity={0.85}
                >
                  {loading ? (
                    <View style={s.btnRow}>
                      <Ionicons name="hourglass-outline" size={20} color="#fff" />
                      <Text style={s.primaryBtnTxt}>OTP भेज रहे हैं...</Text>
                    </View>
                  ) : (
                    <View style={s.btnRow}>
                      <Ionicons name="paper-plane-outline" size={18} color="#fff" />
                      <Text style={s.primaryBtnTxt}>OTP भेजें</Text>
                    </View>
                  )}
                </TouchableOpacity>
              </FadeIn>

            ) : (
              /* ── STEP 2: OTP ── */
              <FadeIn delay={0} key="otp">
                <TouchableOpacity style={s.backRow} onPress={goBack}>
                  <Ionicons name="arrow-back" size={16} color="#0052CC" />
                  <Text style={s.backTxt}>+91 {phone}</Text>
                  <Ionicons name="pencil-outline" size={13} color="#94A3B8" />
                </TouchableOpacity>

                <Text style={s.cardTitle}>OTP दर्ज करें</Text>
                <Text style={s.cardSub}>Terminal में OTP देखें और यहाँ दर्ज करें</Text>

                {/* OTP Boxes */}
                <View style={s.otpRow}>
                  {otp.map((digit, i) => (
                    <View key={i} style={{ position: 'relative' }}>
                      <OtpBox value={digit} focused={focusedOtp === i} index={i} />
                      <TextInput
                        ref={r => otpRefs.current[i] = r}
                        style={s.otpHiddenInput}
                        maxLength={1}
                        keyboardType="number-pad"
                        value={digit}
                        onChangeText={t => onOtpChange(t, i)}
                        onKeyPress={({ nativeEvent }) => onOtpKeyPress(nativeEvent.key, i)}
                        onFocus={() => setFocusedOtp(i)}
                        onBlur={() => setFocusedOtp(-1)}
                        caretHidden
                      />
                    </View>
                  ))}
                </View>

                {/* Resend */}
                <View style={s.resendRow}>
                  {canResend ? (
                    <TouchableOpacity onPress={resendOTP} style={s.resendBtn}>
                      <Ionicons name="refresh" size={14} color="#0052CC" />
                      <Text style={s.resendActive}>OTP दोबारा भेजें</Text>
                    </TouchableOpacity>
                  ) : (
                    <Text style={s.resendTimer}>
                      <Ionicons name="time-outline" size={13} color="#94A3B8" />
                      {' '}{timer}s में दोबारा भेज सकते हैं
                    </Text>
                  )}
                </View>

                <TouchableOpacity
                  style={[s.primaryBtn, (!isOtpFull || loading) && s.primaryBtnDisabled]}
                  onPress={verifyOTP}
                  disabled={!isOtpFull || loading}
                  activeOpacity={0.85}
                >
                  <Animated.View style={[s.btnRow, {
                    transform: [{ scale: successAnim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.05, 1] }) }]
                  }]}>
                    {loading ? (
                      <>
                        <Ionicons name="hourglass-outline" size={20} color="#fff" />
                        <Text style={s.primaryBtnTxt}>Verify हो रहा है...</Text>
                      </>
                    ) : (
                      <>
                        <Ionicons name="shield-checkmark-outline" size={18} color="#fff" />
                        <Text style={s.primaryBtnTxt}>लॉगिन करें</Text>
                      </>
                    )}
                  </Animated.View>
                </TouchableOpacity>
              </FadeIn>
            )}

          </Animated.View>

          {/* ── REGISTER LINK ── */}
          <FadeIn delay={400} style={s.registerRow}>
            <Text style={s.registerPrompt}>पहली बार? </Text>
            <TouchableOpacity onPress={() => router.push('/register')}>
              <Text style={s.registerLink}>रजिस्ट्रेशन करें →</Text>
            </TouchableOpacity>
          </FadeIn>

          {/* Footer */}
          <FadeIn delay={500} style={s.footer}>
            <TricolorBar w={80} h={2} />
            <Text style={s.footerTxt}>Ministry of Electronics & IT · NIC · Secure Login</Text>
          </FadeIn>

        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

// ─── STYLES ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F0F4FA' },

  // Background layers
  bgTop: {
    position: 'absolute', top: 0, left: 0, right: 0, height: H * 0.42,
    backgroundColor: '#0A1628',
    borderBottomLeftRadius: 40, borderBottomRightRadius: 40,
  },
  bgBottom: { position: 'absolute', bottom: 0, left: 0, right: 0, height: H * 0.6, backgroundColor: '#F0F4FA' },

  // Scroll
  scroll: { paddingHorizontal: 22, paddingBottom: 40, paddingTop: StatusBar.currentHeight ? StatusBar.currentHeight + 12 : 50 },

  // Header
  header: { alignItems: 'center', marginBottom: 24, paddingTop: 8 },
  emblem: { marginBottom: 10 },
  emblemRing: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  govTitle: { fontSize: 22, fontWeight: '900', color: '#FFFFFF', letterSpacing: 0.5 },
  portalTitle: { fontSize: 16, fontWeight: '800', color: 'rgba(255,255,255,0.7)', marginTop: 4 },
  portalSub: { fontSize: 10, color: 'rgba(255,255,255,0.35)', letterSpacing: 1.2, marginTop: 3 },

  // Card
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 24,
    shadowColor: '#0052CC',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 10,
    marginBottom: 18,
  },

  // Step indicator
  stepRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  stepDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#E2E8F0', borderWidth: 2, borderColor: '#E2E8F0' },
  stepDotActive: { backgroundColor: '#0052CC', borderColor: '#0052CC' },
  stepLine: { width: 60, height: 2, backgroundColor: '#E2E8F0', marginHorizontal: 6 },
  stepLineActive: { backgroundColor: '#0052CC' },
  stepLabels: { flexDirection: 'row', justifyContent: 'center', gap: 60, marginBottom: 20 },
  stepLbl: { fontSize: 10, color: '#94A3B8', fontWeight: '600' },
  stepLblActive: { color: '#0052CC', fontWeight: '800' },

  // Card text
  cardTitle: { fontSize: 22, fontWeight: '900', color: '#0F172A', marginBottom: 5 },
  cardSub: { fontSize: 13, color: '#64748B', marginBottom: 22, lineHeight: 18 },

  // Phone field
  phoneField: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1.5, borderColor: '#E2E8F0',
    borderRadius: 16, overflow: 'hidden',
    marginBottom: 10, backgroundColor: '#FAFBFF',
    height: 58,
  },
  phoneFieldActive: { borderColor: '#0052CC' },
  phonePrefix: { paddingHorizontal: 14, paddingVertical: 16 },
  phonePrefixTxt: { fontSize: 14, fontWeight: '800', color: '#0F172A' },
  phoneDivider: { width: 1, height: 28, backgroundColor: '#E2E8F0' },
  phoneInput: { flex: 1, fontSize: 18, fontWeight: '700', color: '#0F172A', paddingHorizontal: 14, letterSpacing: 2 },
  phoneCheck: { paddingRight: 14 },
  otpNote: { fontSize: 11, color: '#94A3B8', marginBottom: 20, lineHeight: 16 },

  // OTP boxes
  otpRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  otpBox: {
    width: (W - 44 - 48 - 10) / 6,
    height: 56,
    borderWidth: 2,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAFBFF',
  },
  otpDigit: { fontSize: 22, color: '#0052CC', fontWeight: '900' },
  otpDigitFilled: { color: '#0052CC' },
  cursor: { width: 2, height: 22, backgroundColor: '#0052CC', borderRadius: 1 },
  otpHiddenInput: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    opacity: 0, fontSize: 20,
  },

  // Resend
  resendRow: { alignItems: 'center', marginBottom: 20 },
  resendBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 10, backgroundColor: '#EFF6FF' },
  resendActive: { fontSize: 13, color: '#0052CC', fontWeight: '700' },
  resendTimer: { fontSize: 12, color: '#94A3B8' },

  // Back row
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 18, alignSelf: 'flex-start', backgroundColor: '#EFF6FF', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 },
  backTxt: { fontSize: 13, color: '#0052CC', fontWeight: '700' },

  // Primary button
  primaryBtn: {
    backgroundColor: '#0052CC',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    shadowColor: '#0052CC',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 8,
  },
  primaryBtnDisabled: { backgroundColor: '#CBD5E1', shadowOpacity: 0 },
  btnRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  primaryBtnTxt: { color: '#fff', fontSize: 16, fontWeight: '800' },

  // Register link
  registerRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  registerPrompt: { fontSize: 14, color: '#64748B' },
  registerLink: { fontSize: 14, color: '#0052CC', fontWeight: '800' },

  // Footer
  footer: { alignItems: 'center', gap: 8 },
  footerTxt: { fontSize: 9, color: '#94A3B8', letterSpacing: 0.8, textAlign: 'center' },
});