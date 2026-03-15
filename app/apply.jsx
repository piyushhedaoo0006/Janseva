// app/apply.jsx — Apply & Certificates Page — FIXED
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { addDoc, collection, doc, getDoc, serverTimestamp } from 'firebase/firestore';
import { useEffect, useRef, useState } from 'react';
import {
    Alert, Animated, Dimensions, Modal, ScrollView, StatusBar,
    StyleSheet, Text, TouchableOpacity, View
} from 'react-native';
import { BounceDot, FadeSlide, usePressAnim } from '../components/AnimatedPrimitives';
import BottomNav from '../components/BottomNav';
import { db } from '../lib/firebaseConfig';

const { width } = Dimensions.get('window');

const CERTIFICATES = [
  { id: 'birth',    label: 'Birth',    icon: 'happy-outline',   color: '#E3F2FD', accent: '#1565C0', desc: 'Birth Certificate',    eta: '3-5 days',  fee: 'Free' },
  { id: 'income',   label: 'Income',   icon: 'wallet-outline',  color: '#FFF3E0', accent: '#E65100', desc: 'Income Certificate',   eta: '5-7 days',  fee: '₹20'  },
  { id: 'domicile', label: 'Domicile', icon: 'home-outline',    color: '#E8F5E9', accent: '#2E7D32', desc: 'Domicile Certificate', eta: '7-10 days', fee: '₹30'  },
  { id: 'caste',    label: 'Caste',    icon: 'people-outline',  color: '#F3E5F5', accent: '#6A1B9A', desc: 'Caste Certificate',    eta: '7-10 days', fee: '₹50'  },
  { id: 'death',    label: 'Death',    icon: 'sad-outline',     color: '#FFEBEE', accent: '#B71C1C', desc: 'Death Certificate',    eta: '3-5 days',  fee: 'Free' },
  { id: 'marriage', label: 'Marriage', icon: 'heart-outline',   color: '#FCE4EC', accent: '#880E4F', desc: 'Marriage Certificate', eta: '10-15 days',fee: '₹100' },
];

const SERVICES = [
  { id: 'aaple',    name: 'Aaple Sarkar', icon: 'globe-outline',    color: '#0052CC', desc: 'Maharashtra e-Gov portal'  },
  { id: 'ration',   name: 'Ration Card',  icon: 'receipt-outline',  color: '#10b981', desc: 'Apply / update ration card' },
  { id: 'metro',    name: 'Metro Pass',   icon: 'train-outline',    color: '#F59E0B', desc: 'Nagpur Metro monthly pass'  },
  { id: 'water',    name: 'Water Bill',   icon: 'water-outline',    color: '#3B82F6', desc: 'Pay NMC water bill online'  },
  { id: 'property', name: 'Property Tax', icon: 'business-outline', color: '#8B5CF6', desc: 'NMC property tax payment'   },
  { id: 'birth2',   name: 'Birth Cert',   icon: 'happy-outline',    color: '#EC4899', desc: 'Quick birth cert apply'     },
];

// ── Certificate Apply Modal ────────────────────────────────────────────────────
function CertModal({ visible, cert, user, onClose }) {
  const slide = useRef(new Animated.Value(700)).current;
  const [done, setDone]     = useState(false);
  const [loading, setLoad]  = useState(false);

  useEffect(() => {
    Animated.spring(slide, { toValue: visible ? 0 : 700, tension: 60, friction: 12, useNativeDriver: true }).start();
    if (!visible) setDone(false);
  }, [visible]);

  const apply = async () => {
    setLoad(true);
    const trackId = `CERT${Date.now().toString().slice(-6)}`;
    try {
      await addDoc(collection(db, 'certificates'), {
        type: cert?.id, label: cert?.label,
        userPhone: user?.phone, userName: user?.name,
        status: 'processing', trackingId: trackId,
        appliedAt: serverTimestamp(),
      });
    } catch {}
    setLoad(false);
    setDone(true);
    setTimeout(() => {
      onClose();
      Alert.alert('✅ Request Sent!', `${cert?.desc} की request submit हुई!\n\nTracking ID: ${trackId}\nETA: ${cert?.eta}`);
    }, 1400);
  };

  if (!cert) return null;

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={S.overlay} activeOpacity={1} onPress={onClose}>
        <Animated.View style={[S.sheet, { transform: [{ translateY: slide }] }]}>
          <View style={S.handle} />

          <View style={S.certModalHdr}>
            <View style={[S.certModalIcon, { backgroundColor: cert.color }]}>
              <Ionicons name={cert.icon} size={36} color={cert.accent} />
            </View>
            <Text style={S.certModalTitle}>{cert.desc}</Text>
            <Text style={S.certModalSub}>Online Application Form</Text>
          </View>

          <View style={S.certInfoGrid}>
            {[['ETA', cert.eta], ['Fee', cert.fee], ['Status', 'Online'], ['District', 'Nagpur']].map(([k, v], i) => (
              <View key={i} style={S.certInfoCell}>
                <Text style={S.certInfoKey}>{k}</Text>
                <Text style={[S.certInfoVal, { color: cert.accent }]}>{v}</Text>
              </View>
            ))}
          </View>

          {/* ✅ FIX: Shows real user name and phone */}
          <View style={S.userBox}>
            <Text style={S.userBoxTitle}>Applicant Details</Text>
            {[['Name', user?.name], ['Phone', `+91-${user?.phone}`], ['District', user?.district || 'Nagpur']].map(([k, v]) => (
              <View key={k} style={S.userRow}>
                <Text style={S.userKey}>{k}</Text>
                <Text style={S.userVal}>{v || '—'}</Text>
              </View>
            ))}
          </View>

          <TouchableOpacity onPress={apply} disabled={loading} style={{ borderRadius: 16, overflow: 'hidden' }}>
            <LinearGradient
              colors={done ? ['#10b981', '#059669'] : [cert.accent, cert.accent + 'BB']}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={S.submitGrad}
            >
              {loading ? <BounceDot delay={0} /> :
                <><Ionicons name={done ? 'checkmark-circle' : 'send-outline'} size={20} color="#fff" />
                  <Text style={S.submitTxt}>{done ? 'Request Submitted!' : 'Apply Now'}</Text></>
              }
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      </TouchableOpacity>
    </Modal>
  );
}

function CertCard({ cert, onPress, delay }) {
  const { sc, onIn, onOut } = usePressAnim();
  return (
    <FadeSlide delay={delay} direction="up">
      <Animated.View style={{ transform: [{ scale: sc }] }}>
        <TouchableOpacity activeOpacity={1} onPressIn={onIn} onPressOut={onOut} onPress={onPress}
          style={[S.certCard, { backgroundColor: cert.color, borderColor: cert.accent + '30' }]}>
          <View style={[S.certCardIcon, { backgroundColor: cert.accent + '20' }]}>
            <Ionicons name={cert.icon} size={28} color={cert.accent} />
          </View>
          <Text style={[S.certCardLabel, { color: cert.accent }]}>{cert.label}</Text>
          <Text style={S.certCardEta}>{cert.eta}</Text>
          <View style={[S.certCardFee, { backgroundColor: cert.accent }]}>
            <Text style={S.certCardFeeTxt}>{cert.fee}</Text>
          </View>
        </TouchableOpacity>
      </Animated.View>
    </FadeSlide>
  );
}

function ServiceCard({ svc, delay }) {
  const { sc, onIn, onOut } = usePressAnim();
  return (
    <FadeSlide delay={delay} direction="left">
      <Animated.View style={{ transform: [{ scale: sc }] }}>
        <TouchableOpacity activeOpacity={1} onPressIn={onIn} onPressOut={onOut}
          style={S.svcCard}
          onPress={() => Alert.alert(svc.name, `${svc.desc}\n\nयह feature जल्द उपलब्ध होगा।`)}
        >
          <LinearGradient colors={[svc.color, svc.color + 'BB']} style={S.svcIcon}>
            <Ionicons name={svc.icon} size={24} color="#fff" />
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <Text style={S.svcName}>{svc.name}</Text>
            <Text style={S.svcDesc}>{svc.desc}</Text>
          </View>
          <View style={[S.svcArrow, { backgroundColor: svc.color + '15' }]}>
            <Ionicons name="chevron-forward" size={16} color={svc.color} />
          </View>
        </TouchableOpacity>
      </Animated.View>
    </FadeSlide>
  );
}

export default function ApplyPage() {
  const router = useRouter();
  // ✅ FIX: No hardcoded default phone
  const params = useLocalSearchParams();
  const phone  = params.phone || null;

  const [user,  setUser]  = useState(null);
  const [certM, setCertM] = useState({ open: false, cert: null });

  useEffect(() => {
    if (!phone) { router.replace('/login'); return; }
    (async () => {
      try {
        const snap = await getDoc(doc(db, 'users', phone));
        if (snap.exists()) {
          // ✅ FIX: Always use real Firestore user data
          setUser({ ...snap.data(), phone });
        } else {
          router.replace('/login');
        }
      } catch (e) {
        console.error('Apply page load error:', e);
      }
    })();
  }, [phone]);

  return (
    <View style={S.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <LinearGradient colors={['#050D1F', '#0A1628', '#10b98118']} style={S.header}>
        <View style={S.hRow}>
          <TouchableOpacity onPress={() => router.back()} style={S.backBtn}>
            <Ionicons name="arrow-back" size={20} color="#fff" />
          </TouchableOpacity>
          <View>
            <Text style={S.hTitle}>Apply & Services</Text>
            <Text style={S.hSub}>Certificates, services & more</Text>
          </View>
          <View style={S.applyIcon}>
            <Ionicons name="add-circle" size={26} color="#10b981" />
          </View>
        </View>

        <View style={S.stepsRow}>
          {[['1', 'Choose', 'options-outline'], ['2', 'Fill Form', 'create-outline'], ['3', 'Submit', 'checkmark-circle-outline']].map(([n, lbl, icon], i) => (
            <View key={i} style={S.step}>
              <View style={S.stepCircle}>
                <Ionicons name={icon} size={14} color="#10b981" />
              </View>
              <Text style={S.stepLbl}>{lbl}</Text>
              {i < 2 && <Ionicons name="chevron-forward" size={12} color="rgba(255,255,255,0.3)" style={S.stepArrow} />}
            </View>
          ))}
        </View>
      </LinearGradient>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        <FadeSlide delay={0}>
          <View style={S.sectionHdr}>
            <View>
              <Text style={S.sectionTitle}>Quick Certificates</Text>
              <Text style={S.sectionSub}>Apply online in minutes</Text>
            </View>
            <View style={S.sectionBadge}>
              <Text style={S.sectionBadgeTxt}>{CERTIFICATES.length} types</Text>
            </View>
          </View>
          <View style={S.certGrid}>
            {CERTIFICATES.map((c, i) => (
              <CertCard key={c.id} cert={c} delay={i * 60} onPress={() => setCertM({ open: true, cert: c })} />
            ))}
          </View>
        </FadeSlide>

        <FadeSlide delay={100}>
          <View style={[S.sectionHdr, { marginTop: 8 }]}>
            <View>
              <Text style={S.sectionTitle}>Online Services</Text>
              <Text style={S.sectionSub}>Nagpur Municipal & State</Text>
            </View>
          </View>
          {SERVICES.map((svc, i) => (
            <ServiceCard key={svc.id} svc={svc} delay={i * 60} />
          ))}
        </FadeSlide>

        <FadeSlide delay={200}>
          <LinearGradient colors={['#4527A0', '#7C3AED']} style={S.helpdeskBanner}>
            <View style={S.hbDeco} />
            <Ionicons name="headset-outline" size={32} color="#fff" style={{ marginBottom: 8 }} />
            <Text style={S.hbTitle}>Helpdesk Support</Text>
            <Text style={S.hbSub}>Monday–Saturday, 9AM–6PM</Text>
            <View style={S.hbRow}>
              <TouchableOpacity style={S.hbBtn} onPress={() => Alert.alert('Helpdesk', '1800-XXX-XXXX\n(Toll Free)')}>
                <Ionicons name="call-outline" size={16} color="#7C3AED" />
                <Text style={S.hbBtnTxt}>Call Now</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[S.hbBtn, { backgroundColor: 'rgba(255,255,255,0.15)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' }]}>
                <Ionicons name="mail-outline" size={16} color="#fff" />
                <Text style={[S.hbBtnTxt, { color: '#fff' }]}>Email</Text>
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </FadeSlide>
      </ScrollView>

      <CertModal visible={certM.open} cert={certM.cert} user={user} onClose={() => setCertM({ open: false, cert: null })} />
      {/* ✅ FIX: Pass phone to BottomNav */}
      <BottomNav active="apply" phone={phone} />
    </View>
  );
}

const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F0F4FA' },
  header: { paddingTop: StatusBar.currentHeight ? StatusBar.currentHeight + 16 : 54, paddingBottom: 20, paddingHorizontal: 20 },
  hRow:   { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  backBtn:{ width: 36, height: 36, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  hTitle: { flex: 1, color: '#fff', fontSize: 18, fontWeight: '800' },
  hSub:   { color: 'rgba(255,255,255,0.5)', fontSize: 11, marginTop: 1 },
  applyIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(16,185,129,0.15)', alignItems: 'center', justifyContent: 'center' },
  stepsRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 14, padding: 12, gap: 0 },
  step:     { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepCircle:{ width: 26, height: 26, borderRadius: 8, backgroundColor: 'rgba(16,185,129,0.2)', borderWidth: 1.5, borderColor: 'rgba(16,185,129,0.4)', alignItems: 'center', justifyContent: 'center' },
  stepLbl:  { color: 'rgba(255,255,255,0.7)', fontSize: 11, fontWeight: '600' },
  stepArrow:{ marginLeft: 'auto' },
  sectionHdr:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  sectionSub:   { fontSize: 11, color: '#94A3B8', marginTop: 2 },
  sectionBadge: { backgroundColor: '#EFF6FF', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  sectionBadgeTxt: { fontSize: 12, fontWeight: '700', color: '#0052CC' },
  certGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
  certCard: { width: (width - 52) / 3, borderRadius: 18, padding: 14, alignItems: 'center', borderWidth: 1.5, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 6 },
  certCardIcon:  { width: 50, height: 50, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  certCardLabel: { fontSize: 12, fontWeight: '800', textAlign: 'center', marginBottom: 4 },
  certCardEta:   { fontSize: 9, color: '#94A3B8', marginBottom: 6, textAlign: 'center' },
  certCardFee:   { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  certCardFeeTxt:{ fontSize: 10, fontWeight: '700', color: '#fff' },
  svcCard:   { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 18, padding: 14, marginBottom: 10, gap: 14, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8 },
  svcIcon:   { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  svcName:   { fontSize: 14, fontWeight: '800', color: '#0F172A' },
  svcDesc:   { fontSize: 11, color: '#64748B', marginTop: 2 },
  svcArrow:  { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  helpdeskBanner: { borderRadius: 20, padding: 20, alignItems: 'center', marginTop: 8, overflow: 'hidden', elevation: 6, shadowColor: '#7C3AED', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 16 },
  hbDeco:    { position: 'absolute', width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(255,255,255,0.06)', top: -50, right: -50 },
  hbTitle:   { color: '#fff', fontSize: 18, fontWeight: '900', marginBottom: 4 },
  hbSub:     { color: 'rgba(255,255,255,0.6)', fontSize: 12, marginBottom: 16 },
  hbRow:     { flexDirection: 'row', gap: 12 },
  hbBtn:     { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12 },
  hbBtnTxt:  { fontSize: 13, fontWeight: '700', color: '#7C3AED' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  sheet:   { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 36 },
  handle:  { width: 40, height: 4, backgroundColor: '#E2E8F0', borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  certModalHdr:  { alignItems: 'center', marginBottom: 20 },
  certModalIcon: { width: 80, height: 80, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  certModalTitle:{ fontSize: 20, fontWeight: '900', color: '#0F172A' },
  certModalSub:  { fontSize: 12, color: '#94A3B8', marginTop: 4 },
  certInfoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  certInfoCell: { width: (width - 68) / 2, backgroundColor: '#F8FAFC', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#E2E8F0' },
  certInfoKey:  { fontSize: 10, color: '#94A3B8', fontWeight: '600', marginBottom: 4 },
  certInfoVal:  { fontSize: 15, fontWeight: '800' },
  userBox:   { backgroundColor: '#F8FAFC', borderRadius: 14, padding: 14, marginBottom: 16 },
  userBoxTitle:{ fontSize: 12, fontWeight: '700', color: '#94A3B8', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.8 },
  userRow:   { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  userKey:   { fontSize: 12, color: '#94A3B8', fontWeight: '600' },
  userVal:   { fontSize: 12, fontWeight: '700', color: '#0F172A' },
  submitGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, gap: 10, borderRadius: 16 },
  submitTxt:  { color: '#fff', fontSize: 16, fontWeight: '800' },
});