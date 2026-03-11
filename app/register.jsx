import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  collection,
  doc,
  getDocs,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Dimensions,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { db } from '../lib/firebaseConfig';

const { width: SW } = Dimensions.get('window');

// ─── Caste / Sub-caste data ───────────────────────────────────────────────────
const CASTE_DATA = {
  General: ['Brahmin', 'Rajput', 'Kayastha', 'Vaishya', 'Other General'],
  OBC: ['Yadav', 'Kurmi', 'Lodha', 'Teli', 'Mali', 'Gujar', 'Other OBC'],
  SC: ['Chamar', 'Dhobi', 'Pasi', 'Valmiki', 'Mahar', 'Other SC'],
  ST: ['Gond', 'Bhil', 'Santhal', 'Munda', 'Oraon', 'Other ST'],
  EWS: ['EWS - General', 'EWS - Other'],
};

// ─── Income brackets (for scheme eligibility) ────────────────────────────────
const INCOME_BRACKETS = [
  { label: 'Below ₹1 Lakh', value: '100000' },
  { label: '₹1L – ₹2.5L', value: '250000' },
  { label: '₹2.5L – ₹5L', value: '500000' },
  { label: '₹5L – ₹8L', value: '800000' },
  { label: 'Above ₹8L', value: '999999' },
];

// ─── Animated fade-slide wrapper ─────────────────────────────────────────────
function FadeIn({ children, delay = 0, style }) {
  const op = useRef(new Animated.Value(0)).current;
  const ty = useRef(new Animated.Value(24)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(op, { toValue: 1, duration: 480, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(ty, { toValue: 0, duration: 480, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, []);
  return <Animated.View style={[{ opacity: op, transform: [{ translateY: ty }] }, style]}>{children}</Animated.View>;
}

// ─── Floating label input ─────────────────────────────────────────────────────
function FloatingInput({ label, icon, value, onChangeText, keyboardType, maxLength, secureTextEntry, hint }) {
  const [focused, setFocused] = useState(false);
  const borderAnim = useRef(new Animated.Value(0)).current;

  const handleFocus = () => {
    setFocused(true);
    Animated.timing(borderAnim, { toValue: 1, duration: 200, useNativeDriver: false }).start();
  };
  const handleBlur = () => {
    setFocused(false);
    Animated.timing(borderAnim, { toValue: 0, duration: 200, useNativeDriver: false }).start();
  };

  const borderColor = borderAnim.interpolate({ inputRange: [0, 1], outputRange: ['#E2E8F0', '#0052CC'] });
  const iconColor = focused ? '#0052CC' : '#94A3B8';

  return (
    <Animated.View style={[styles.floatField, { borderColor }]}>
      <View style={styles.floatIcon}>
        <Ionicons name={icon} size={18} color={iconColor} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.floatLabel, focused || value ? styles.floatLabelActive : {}]}>{label}</Text>
        <TextInput
          style={styles.floatInput}
          value={value}
          onChangeText={onChangeText}
          onFocus={handleFocus}
          onBlur={handleBlur}
          keyboardType={keyboardType || 'default'}
          maxLength={maxLength}
          secureTextEntry={secureTextEntry}
          placeholderTextColor="#CBD5E1"
        />
      </View>
      {hint ? <Text style={styles.floatHint}>{hint}</Text> : null}
    </Animated.View>
  );
}

// ─── Selector Sheet (Caste / Income) ─────────────────────────────────────────
function SelectorModal({ visible, title, options, selected, onSelect, onClose }) {
  const slideAnim = useRef(new Animated.Value(300)).current;

  useEffect(() => {
    if (visible) {
      Animated.spring(slideAnim, { toValue: 0, tension: 60, friction: 10, useNativeDriver: true }).start();
    } else {
      Animated.timing(slideAnim, { toValue: 300, duration: 220, useNativeDriver: true }).start();
    }
  }, [visible]);

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={onClose}>
        <Animated.View style={[styles.sheet, { transform: [{ translateY: slideAnim }] }]}>
          {/* Handle */}
          <View style={styles.sheetHandle} />
          <Text style={styles.sheetTitle}>{title}</Text>
          <ScrollView showsVerticalScrollIndicator={false}>
            {options.map((opt, i) => {
              const label = typeof opt === 'string' ? opt : opt.label;
              const val = typeof opt === 'string' ? opt : opt.value;
              const active = selected === val;
              return (
                <TouchableOpacity
                  key={i}
                  style={[styles.sheetOption, active && styles.sheetOptionActive]}
                  onPress={() => { onSelect(val); onClose(); }}
                >
                  <Text style={[styles.sheetOptionText, active && styles.sheetOptionTextActive]}>{label}</Text>
                  {active && <Ionicons name="checkmark-circle" size={20} color="#0052CC" />}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </Animated.View>
      </TouchableOpacity>
    </Modal>
  );
}

// ─── Progress Step indicator ──────────────────────────────────────────────────
function StepDots({ current, total }) {
  return (
    <View style={styles.stepRow}>
      {Array.from({ length: total }).map((_, i) => (
        <View key={i} style={[styles.stepDot, i <= current && styles.stepDotActive, i === current && styles.stepDotCurrent]} />
      ))}
    </View>
  );
}

// ─── MAIN REGISTER SCREEN ─────────────────────────────────────────────────────
export default function Register() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: '',
    aadhar: '',
    phone: '',
    income: '',
    caste: '',
    subCaste: '',
  });
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0); // 0 = personal, 1 = identity, 2 = income+caste
  const [casteModal, setCasteModal] = useState(false);
  const [incomeModal, setIncomeModal] = useState(false);

  const update = (key, val) => setForm(f => ({ ...f, [key]: val }));

  // Sub-castes for selected caste
  const subCastes = form.caste ? CASTE_DATA[form.caste] || [] : [];

  // ── Validation per step ────────────────────────────────────────────────────
  const stepValid = [
    form.name.trim().length >= 3,
    form.aadhar.length === 12 && form.phone.length === 10,
    !!form.income && !!form.caste,
  ];

  // ── Register handler ───────────────────────────────────────────────────────
  const handleRegister = async () => {
    setLoading(true);
    try {
      // Duplicate phone check
      const phoneSnap = await getDocs(query(collection(db, 'users'), where('phone', '==', form.phone)));
      if (!phoneSnap.empty) {
        Alert.alert('❌ पहले से रजिस्टर्ड', 'यह मोबाइल नंबर पहले से रजिस्टर्ड है।');
        setLoading(false);
        return;
      }
      // Duplicate Aadhar check
      const aadharSnap = await getDocs(query(collection(db, 'users'), where('aadhar', '==', form.aadhar)));
      if (!aadharSnap.empty) {
        Alert.alert('❌ Duplicate', 'यह आधार नंबर पहले से रजिस्टर्ड है।');
        setLoading(false);
        return;
      }

      const incomeNum = parseInt(form.income);
      const userData = {
        name: form.name.trim(),
        aadhar: form.aadhar,
        phone: form.phone,
        annualIncome: incomeNum,
        caste: form.caste,
        subCaste: form.subCaste || '',
        district: 'Nagpur',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        status: 'active',
        eligibleSchemes: [],
      };

      await setDoc(doc(db, 'users', form.phone), userData);

      Alert.alert(
        '✅ रजिस्ट्रेशन सफल!',
        `स्वागत है ${form.name} जी!\nDashboard पर redirect हो रहे हैं।`,
        [{ text: 'Dashboard खोलें', onPress: () => router.replace({ pathname: '/dashboard', params: { phone: form.phone } }) }]
      );
    } catch (err) {
      Alert.alert('❌ त्रुटि', err.message);
    } finally {
      setLoading(false);
    }
  };

  // ── Step content ───────────────────────────────────────────────────────────
  const renderStep = () => {
    if (step === 0) return (
      <FadeIn delay={0} key="step0">
        <Text style={styles.stepHeading}>Personal Info</Text>
        <Text style={styles.stepDesc}>अपना पूरा नाम दर्ज करें जैसा आधार पर है</Text>
        <FloatingInput label="पूर्ण नाम *" icon="person-outline" value={form.name} onChangeText={v => update('name', v)} />
      </FadeIn>
    );

    if (step === 1) return (
      <FadeIn delay={0} key="step1">
        <Text style={styles.stepHeading}>Identity Verification</Text>
        <Text style={styles.stepDesc}>आधार और मोबाइल नंबर दर्ज करें</Text>
        <FloatingInput
          label="आधार नंबर (12 अंक) *"
          icon="card-outline"
          value={form.aadhar}
          onChangeText={v => update('aadhar', v.replace(/\D/g, ''))}
          keyboardType="number-pad"
          maxLength={12}
          hint={form.aadhar.length > 0 ? `${form.aadhar.length}/12` : null}
        />
        <FloatingInput
          label="मोबाइल नंबर (10 अंक) *"
          icon="call-outline"
          value={form.phone}
          onChangeText={v => update('phone', v.replace(/\D/g, ''))}
          keyboardType="phone-pad"
          maxLength={10}
          hint={form.phone.length > 0 ? `${form.phone.length}/10` : null}
        />
      </FadeIn>
    );

    if (step === 2) return (
      <FadeIn delay={0} key="step2">
        <Text style={styles.stepHeading}>Income & Category</Text>
        <Text style={styles.stepDesc}>यह जानकारी scheme eligibility के लिए उपयोग होगी</Text>

        {/* Income Selector */}
        <TouchableOpacity style={styles.selector} onPress={() => setIncomeModal(true)}>
          <View style={styles.selectorLeft}>
            <Ionicons name="cash-outline" size={18} color={form.income ? '#0052CC' : '#94A3B8'} />
            <View style={{ marginLeft: 12 }}>
              <Text style={styles.selectorLbl}>वार्षिक आय *</Text>
              <Text style={[styles.selectorVal, !form.income && { color: '#94A3B8' }]}>
                {form.income ? INCOME_BRACKETS.find(b => b.value === form.income)?.label || form.income : 'Income bracket चुनें'}
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-down" size={18} color="#94A3B8" />
        </TouchableOpacity>

        {/* Caste Selector */}
        <TouchableOpacity style={styles.selector} onPress={() => setCasteModal(true)}>
          <View style={styles.selectorLeft}>
            <Ionicons name="people-outline" size={18} color={form.caste ? '#0052CC' : '#94A3B8'} />
            <View style={{ marginLeft: 12 }}>
              <Text style={styles.selectorLbl}>जाति वर्ग *</Text>
              <Text style={[styles.selectorVal, !form.caste && { color: '#94A3B8' }]}>
                {form.caste || 'Category चुनें (General / OBC / SC / ST / EWS)'}
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-down" size={18} color="#94A3B8" />
        </TouchableOpacity>

        {/* Sub-Caste input (appears when caste selected) */}
        {form.caste ? (
          <FadeIn delay={0}>
            <Text style={styles.subCasteLabel}>Sub-Caste / उपजाति</Text>
            <View style={styles.subCasteRow}>
              {subCastes.map((sc, i) => (
                <TouchableOpacity
                  key={i}
                  onPress={() => update('subCaste', sc)}
                  style={[styles.subChip, form.subCaste === sc && styles.subChipActive]}
                >
                  <Text style={[styles.subChipText, form.subCaste === sc && styles.subChipTextActive]}>{sc}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {/* Custom sub-caste text input */}
            <FloatingInput
              label="या खुद लिखें (Optional)"
              icon="create-outline"
              value={form.subCaste}
              onChangeText={v => update('subCaste', v)}
            />
          </FadeIn>
        ) : null}
      </FadeIn>
    );
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="#0A1628" />

      {/* Top gradient header */}
      <LinearGradient colors={['#0A1628', '#0D2144', '#0052CC']} style={styles.topBar}>
        <View style={styles.topBarInner}>
          <TouchableOpacity onPress={() => step > 0 ? setStep(s => s - 1) : router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={20} color="#fff" />
          </TouchableOpacity>
          <View style={{ alignItems: 'center' }}>
            <Text style={styles.topTitle}>Jan Seva Portal</Text>
            <Text style={styles.topSub}>नया पंजीकरण</Text>
          </View>
          <View style={{ width: 36 }} />
        </View>

        {/* Step progress */}
        <StepDots current={step} total={3} />

        {/* Step label */}
        <Text style={styles.stepLabel}>Step {step + 1} of 3</Text>
      </LinearGradient>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Card */}
          <View style={styles.card}>
            {renderStep()}
          </View>

          {/* Next / Register button */}
          <FadeIn delay={300}>
            <TouchableOpacity
              style={[styles.nextBtn, (!stepValid[step] || loading) && styles.nextBtnDisabled]}
              onPress={() => {
                if (step < 2) setStep(s => s + 1);
                else handleRegister();
              }}
              disabled={!stepValid[step] || loading}
            >
              <LinearGradient
                colors={stepValid[step] && !loading ? ['#0052CC', '#0066FF'] : ['#CBD5E1', '#CBD5E1']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.nextBtnGrad}
              >
                <Ionicons
                  name={loading ? 'hourglass' : step < 2 ? 'arrow-forward' : 'checkmark-circle'}
                  size={22}
                  color="#fff"
                />
                <Text style={styles.nextBtnText}>
                  {loading ? 'रजिस्टर हो रहा है...' : step < 2 ? 'Next' : 'रजिस्टर करें'}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          </FadeIn>

          <TouchableOpacity style={styles.loginLink} onPress={() => router.push('/login')}>
            <Text style={styles.loginLinkText}>पहले से रजिस्टर्ड? <Text style={{ color: '#0052CC', fontWeight: '800' }}>लॉगिन करें</Text></Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Modals */}
      <SelectorModal
        visible={casteModal}
        title="जाति वर्ग चुनें"
        options={Object.keys(CASTE_DATA)}
        selected={form.caste}
        onSelect={v => { update('caste', v); update('subCaste', ''); }}
        onClose={() => setCasteModal(false)}
      />
      <SelectorModal
        visible={incomeModal}
        title="वार्षिक आय चुनें"
        options={INCOME_BRACKETS}
        selected={form.income}
        onSelect={v => update('income', v)}
        onClose={() => setIncomeModal(false)}
      />
    </View>
  );
}

// ─── STYLES ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F0F4FA' },

  // Top bar
  topBar: {
    paddingTop: StatusBar.currentHeight ? StatusBar.currentHeight + 8 : 50,
    paddingBottom: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  topBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 20,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: { color: '#fff', fontSize: 16, fontWeight: '800', letterSpacing: 0.3 },
  topSub: { color: 'rgba(255,255,255,0.6)', fontSize: 11, marginTop: 2 },

  // Step dots
  stepRow: { flexDirection: 'row', gap: 8, marginBottom: 6 },
  stepDot: { width: 24, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.2)' },
  stepDotActive: { backgroundColor: 'rgba(255,255,255,0.5)' },
  stepDotCurrent: { backgroundColor: '#fff', width: 40 },
  stepLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 11 },

  // Scroll
  scroll: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 40 },

  // Card
  card: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 24,
    marginBottom: 16,
    shadowColor: '#0052CC',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 6,
  },

  // Step headings
  stepHeading: { fontSize: 20, fontWeight: '900', color: '#0F172A', marginBottom: 4 },
  stepDesc: { fontSize: 13, color: '#64748B', marginBottom: 24, lineHeight: 18 },

  // Floating input
  floatField: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 16,
    backgroundColor: '#FAFBFF',
  },
  floatIcon: { marginRight: 2, width: 28, alignItems: 'center' },
  floatLabel: { fontSize: 11, color: '#94A3B8', fontWeight: '600', marginBottom: 2 },
  floatLabelActive: { color: '#0052CC' },
  floatInput: { fontSize: 16, fontWeight: '700', color: '#0F172A', paddingVertical: 2 },
  floatHint: { fontSize: 10, color: '#94A3B8', fontWeight: '600', marginLeft: 4 },

  // Selector
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 16,
    backgroundColor: '#FAFBFF',
  },
  selectorLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  selectorLbl: { fontSize: 11, color: '#94A3B8', fontWeight: '600' },
  selectorVal: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginTop: 2 },

  // Sub caste chips
  subCasteLabel: { fontSize: 13, fontWeight: '700', color: '#334155', marginBottom: 10 },
  subCasteRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  subChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  subChipActive: { backgroundColor: '#EFF6FF', borderColor: '#0052CC' },
  subChipText: { fontSize: 12, fontWeight: '600', color: '#64748B' },
  subChipTextActive: { color: '#0052CC' },

  // Next button
  nextBtn: { borderRadius: 18, overflow: 'hidden', marginBottom: 16 },
  nextBtnDisabled: { opacity: 0.6 },
  nextBtnGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 10,
  },
  nextBtnText: { color: '#fff', fontSize: 17, fontWeight: '800' },

  // Login link
  loginLink: { alignItems: 'center', paddingVertical: 8 },
  loginLinkText: { fontSize: 14, color: '#64748B', fontWeight: '600' },

  // Modal / Sheet
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    maxHeight: '70%',
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E2E8F0',
    alignSelf: 'center',
    marginBottom: 16,
  },
  sheetTitle: { fontSize: 18, fontWeight: '900', color: '#0F172A', marginBottom: 16 },
  sheetOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    marginBottom: 6,
    backgroundColor: '#F8FAFC',
  },
  sheetOptionActive: { backgroundColor: '#EFF6FF' },
  sheetOptionText: { fontSize: 15, fontWeight: '600', color: '#334155' },
  sheetOptionTextActive: { color: '#0052CC', fontWeight: '800' },
});