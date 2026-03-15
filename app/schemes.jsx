// app/schemes.jsx — Schemes Page — FIXED (real user, phone passed everywhere)
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { addDoc, collection, doc, getDoc, onSnapshot, query, serverTimestamp, where } from 'firebase/firestore';
import { useEffect, useRef, useState } from 'react';
import {
    Alert, Animated, Dimensions, Modal,
    ScrollView, StatusBar, StyleSheet, Text, TextInput,
    TouchableOpacity, View
} from 'react-native';
import { BounceDot, FadeSlide, ScaleIn, usePressAnim } from '../components/AnimatedPrimitives';
import BottomNav from '../components/BottomNav';
import { db } from '../lib/firebaseConfig';
import { DEMO_SCHEMES, fmtIncome } from '../lib/theme';

const { width } = Dimensions.get('window');
const FILTERS = ['All', 'Eligible', 'Housing', 'Education', 'Health', 'Agriculture'];

// ── Scheme Detail Sheet ────────────────────────────────────────────────────────
function SchemeSheet({ visible, scheme, user, onClose }) {
  const slide = useRef(new Animated.Value(700)).current;
  const [note, setNote]     = useState('');
  const [loading, setLoad]  = useState(false);
  const [done, setDone]     = useState(false);

  useEffect(() => {
    Animated.spring(slide, { toValue: visible ? 0 : 700, tension: 55, friction: 11, useNativeDriver: true }).start();
    if (!visible) { setNote(''); setDone(false); }
  }, [visible]);

  if (!scheme) return null;
  const eligible = !scheme.eligibleCastes?.length || scheme.eligibleCastes.includes('All') || scheme.eligibleCastes.includes(user?.caste);
  const incOk    = !scheme.maxIncome || (user?.annualIncome || 0) <= scheme.maxIncome;

  const submit = async () => {
    if (!eligible || !incOk) {
      Alert.alert('❌ Eligible नहीं', `Required:\nCaste: ${scheme.eligibleCastes?.join(', ') || 'All'}\nMax Income: ${fmtIncome(scheme.maxIncome)}`);
      return;
    }
    setLoad(true);
    const trackId = `JSP${Date.now().toString().slice(-6)}`;
    try {
      await addDoc(collection(db, 'applications'), {
        schemeId: scheme.id, schemeName: scheme.name,
        userPhone: user?.phone, userName: user?.name,
        caste: user?.caste, annualIncome: user?.annualIncome,
        note: note.trim(), trackingId: trackId,
        status: 'submitted', appliedAt: serverTimestamp(),
      });
    } catch {}
    setLoad(false);
    setDone(true);
    setTimeout(() => {
      onClose();
      Alert.alert('✅ आवेदन सफल!', `Tracking ID: ${trackId}`, [{ text: 'OK' }]);
    }, 1200);
  };

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={S.overlay} activeOpacity={1} onPress={onClose}>
        <Animated.View style={[S.sheet, { transform: [{ translateY: slide }] }]}>
          <View style={S.sheetHandle} />
          <LinearGradient colors={[scheme.color + '30', scheme.color + '08']} style={S.sheetHdr}>
            <View style={[S.sheetIcon, { backgroundColor: scheme.color + '25' }]}>
              <Ionicons name={scheme.icon || 'star'} size={30} color={scheme.color} />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={S.sheetTitle}>{scheme.name}</Text>
              <Text style={S.sheetMinistry}>{scheme.ministry}</Text>
            </View>
            <View style={[S.eligTag, { backgroundColor: eligible && incOk ? '#DCFCE7' : '#FEE2E2' }]}>
              <Ionicons name={eligible && incOk ? 'checkmark-circle' : 'close-circle'} size={12} color={eligible && incOk ? '#059669' : '#DC2626'} />
              <Text style={{ fontSize: 10, fontWeight: '800', color: eligible && incOk ? '#059669' : '#DC2626' }}>
                {eligible && incOk ? 'Eligible' : 'Ineligible'}
              </Text>
            </View>
          </LinearGradient>

          <View style={S.detailGrid}>
            {[
              { icon: 'gift-outline',     label: 'Benefit',       val: scheme.benefit || '—'          },
              { icon: 'people-outline',   label: 'Beneficiaries', val: scheme.beneficiaries || '—'    },
              { icon: 'calendar-outline', label: 'Deadline',      val: scheme.deadline || '—'         },
              { icon: 'cash-outline',     label: 'Max Income',    val: fmtIncome(scheme.maxIncome)    },
            ].map((d, i) => (
              <View key={i} style={S.detailCell}>
                <Ionicons name={d.icon} size={16} color={scheme.color} />
                <Text style={S.detailLbl}>{d.label}</Text>
                <Text style={S.detailVal}>{d.val}</Text>
              </View>
            ))}
          </View>

          {scheme.documents?.length > 0 && (
            <View style={S.docsBox}>
              <Text style={S.docsTitle}>📎 Required Documents</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                {scheme.documents.map((d, i) => (
                  <View key={i} style={S.docChip}>
                    <Ionicons name="document-text-outline" size={11} color="#0052CC" />
                    <Text style={S.docChipTxt}>{d}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          <View style={S.eligBox}>
            <Text style={S.eligTitle}>Eligibility Check</Text>
            <View style={S.eligRow}>
              <Ionicons name={eligible ? 'checkmark-circle' : 'close-circle'} size={16} color={eligible ? '#10b981' : '#EF4444'} />
              <Text style={S.eligTxt}>Caste: {user?.caste} — {eligible ? '✓ Match' : '✗ No Match'}</Text>
            </View>
            <View style={S.eligRow}>
              <Ionicons name={incOk ? 'checkmark-circle' : 'close-circle'} size={16} color={incOk ? '#10b981' : '#EF4444'} />
              <Text style={S.eligTxt}>Income: {fmtIncome(user?.annualIncome)} — Max {fmtIncome(scheme.maxIncome)}</Text>
            </View>
          </View>

          <TextInput
            style={S.noteInput}
            placeholder="अतिरिक्त जानकारी (Optional)..."
            placeholderTextColor="#CBD5E1"
            value={note} onChangeText={setNote}
            multiline numberOfLines={2}
          />

          <TouchableOpacity onPress={submit} disabled={loading} style={{ borderRadius: 16, overflow: 'hidden', marginTop: 8 }}>
            <LinearGradient
              colors={done ? ['#10b981', '#059669'] : eligible && incOk ? ['#0052CC', '#0077FF'] : ['#94A3B8', '#64748B']}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={S.submitGrad}
            >
              {loading ? <BounceDot delay={0} /> :
                <><Ionicons name={done ? 'checkmark-circle' : 'send-outline'} size={18} color="#fff" />
                  <Text style={S.submitTxt}>{done ? 'आवेदन हो गया!' : eligible && incOk ? 'आवेदन करें' : 'Not Eligible'}</Text></>
              }
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      </TouchableOpacity>
    </Modal>
  );
}

// ── Scheme Card ───────────────────────────────────────────────────────────────
function SchemeCard({ scheme, user, onPress, index }) {
  const { sc, onIn, onOut } = usePressAnim();
  const eligible = !scheme.eligibleCastes?.length || scheme.eligibleCastes.includes('All') || scheme.eligibleCastes.includes(user?.caste);
  const incOk    = !scheme.maxIncome || (user?.annualIncome || 0) <= scheme.maxIncome;
  const isElig   = eligible && incOk;

  return (
    <FadeSlide delay={index * 70} direction="up">
      <Animated.View style={{ transform: [{ scale: sc }] }}>
        <TouchableOpacity activeOpacity={1} onPressIn={onIn} onPressOut={onOut} onPress={onPress}
          style={[S.schemeCard, isElig && S.schemeCardElig]}>
          <View style={[S.cardBar, { backgroundColor: isElig ? '#10b981' : scheme.color }]} />
          <View style={[S.cardIcon, { backgroundColor: (isElig ? '#10b981' : scheme.color) + '20' }]}>
            <Ionicons name={scheme.icon || 'star'} size={24} color={isElig ? '#10b981' : scheme.color} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={S.cardName}>{scheme.name}</Text>
            <Text style={S.cardMin}>{scheme.ministry}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
              <View style={[S.eligPill, { backgroundColor: isElig ? '#DCFCE7' : '#FEE2E2' }]}>
                <Ionicons name={isElig ? 'checkmark-circle' : 'close-circle'} size={10} color={isElig ? '#059669' : '#DC2626'} />
                <Text style={[S.eligPillTxt, { color: isElig ? '#059669' : '#DC2626' }]}>
                  {isElig ? 'Eligible' : 'Ineligible'}
                </Text>
              </View>
              <Text style={S.benefitTxt}>{scheme.benefit}</Text>
            </View>
          </View>
          <View style={[S.cardArrow, { backgroundColor: isElig ? '#DCFCE7' : '#F1F5F9' }]}>
            <Ionicons name="chevron-forward" size={16} color={isElig ? '#10b981' : '#94A3B8'} />
          </View>
        </TouchableOpacity>
      </Animated.View>
    </FadeSlide>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
export default function SchemesPage() {
  const router = useRouter();
  // ✅ FIX: No hardcoded default phone
  const params = useLocalSearchParams();
  const phone  = params.phone || null;

  const [user,    setUser]    = useState(null);
  const [schemes, setSchemes] = useState([]);
  const [filter,  setFilter]  = useState('Eligible');
  const [search,  setSearch]  = useState('');
  const [sheet,   setSheet]   = useState({ open: false, scheme: null });

  useEffect(() => {
    if (!phone) { router.replace('/login'); return; }
    (async () => {
      try {
        const snap = await getDoc(doc(db, 'users', phone));
        if (snap.exists()) {
          setUser({ ...snap.data(), phone });
        } else {
          router.replace('/login');
          return;
        }
        onSnapshot(
          query(collection(db, 'schemes'), where('status', '==', 'active')),
          s => { const l = s.docs.map(d => ({ id: d.id, ...d.data() })); setSchemes(l.length ? l : DEMO_SCHEMES); },
          () => setSchemes(DEMO_SCHEMES)
        );
      } catch { setSchemes(DEMO_SCHEMES); }
    })();
  }, [phone]);

  const filtered = schemes.filter(s => {
    const elig  = !s.eligibleCastes?.length || s.eligibleCastes.includes('All') || s.eligibleCastes.includes(user?.caste);
    const incOk = !s.maxIncome || (user?.annualIncome || 0) <= s.maxIncome;
    const matchF = filter === 'All'        ? true
      : filter === 'Eligible'    ? elig && incOk
      : filter === 'Housing'     ? s.ministry?.includes('Housing')
      : filter === 'Education'   ? s.ministry?.includes('Education') || s.ministry?.includes('Social')
      : filter === 'Health'      ? s.ministry?.includes('Health')
      : filter === 'Agriculture' ? s.ministry?.includes('Agriculture')
      : true;
    const matchS = !search || s.name?.toLowerCase().includes(search.toLowerCase()) || s.ministry?.toLowerCase().includes(search.toLowerCase());
    return matchF && matchS;
  });

  const eligible = schemes.filter(s =>
    (!s.eligibleCastes?.length || s.eligibleCastes.includes('All') || s.eligibleCastes.includes(user?.caste)) &&
    (!s.maxIncome || (user?.annualIncome || 0) <= s.maxIncome)
  );

  return (
    <View style={S.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <LinearGradient colors={['#050D1F', '#0A1628', '#0052CC']} style={S.header}>
        <View style={S.hRow}>
          <TouchableOpacity onPress={() => router.back()} style={S.backBtn}>
            <Ionicons name="arrow-back" size={20} color="#fff" />
          </TouchableOpacity>
          <View>
            <Text style={S.hTitle}>Government Schemes</Text>
            <Text style={S.hSub}>{eligible.length} eligible for you</Text>
          </View>
          <View style={[S.catTag, { backgroundColor: '#10b98125' }]}>
            <Text style={{ color: '#10b981', fontSize: 11, fontWeight: '800' }}>{user?.caste}</Text>
          </View>
        </View>

        <View style={S.searchBox}>
          <Ionicons name="search" size={18} color="rgba(255,255,255,0.5)" />
          <TextInput
            style={S.searchInput}
            placeholder="Search schemes..."
            placeholderTextColor="rgba(255,255,255,0.35)"
            value={search} onChangeText={setSearch}
          />
          {search ? <TouchableOpacity onPress={() => setSearch('')}><Ionicons name="close-circle" size={18} color="rgba(255,255,255,0.5)" /></TouchableOpacity> : null}
        </View>
      </LinearGradient>

      <View style={S.filterWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={S.filterRow}>
          {FILTERS.map(f => (
            <TouchableOpacity key={f} onPress={() => setFilter(f)} style={[S.filterBtn, filter === f && S.filterBtnActive]}>
              {filter === f && f === 'Eligible' && <Ionicons name="checkmark-circle" size={12} color="#fff" />}
              <Text style={[S.filterTxt, filter === f && S.filterTxtActive]}>{f}{f === 'Eligible' ? ` (${eligible.length})` : ''}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={S.countBar}>
        <Text style={S.countTxt}>{filtered.length} schemes found</Text>
        {/* ✅ FIX: Shows real user caste & income */}
        <Text style={S.countSub}>{user?.caste} · {fmtIncome(user?.annualIncome)}</Text>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        {filtered.length === 0 ? (
          <ScaleIn delay={100}>
            <View style={S.empty}>
              <Ionicons name="search-outline" size={52} color="#CBD5E1" />
              <Text style={S.emptyTxt}>No schemes found</Text>
              <Text style={S.emptySub}>Try changing filters or search term</Text>
            </View>
          </ScaleIn>
        ) : (
          filtered.map((s, i) => (
            <SchemeCard key={s.id} scheme={s} user={user} index={i}
              onPress={() => setSheet({ open: true, scheme: s })} />
          ))
        )}
      </ScrollView>

      <SchemeSheet visible={sheet.open} scheme={sheet.scheme} user={user} onClose={() => setSheet({ open: false, scheme: null })} />
      {/* ✅ FIX: Pass phone to BottomNav */}
      <BottomNav active="schemes" phone={phone} />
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
  catTag: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  searchInput: { flex: 1, color: '#fff', fontSize: 15 },
  filterWrap: { backgroundColor: '#fff', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  filterRow:  { paddingHorizontal: 16, gap: 8 },
  filterBtn:  { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: '#F1F5F9', flexDirection: 'row', alignItems: 'center', gap: 5 },
  filterBtnActive: { backgroundColor: '#0052CC' },
  filterTxt:  { fontSize: 12, fontWeight: '700', color: '#64748B' },
  filterTxtActive: { color: '#fff' },
  countBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#EFF6FF', borderBottomWidth: 1, borderBottomColor: '#BFDBFE' },
  countTxt: { fontSize: 13, fontWeight: '700', color: '#0052CC' },
  countSub: { fontSize: 11, color: '#64748B' },
  schemeCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 18, marginBottom: 10, overflow: 'hidden', elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.07, shadowRadius: 10 },
  schemeCardElig: { backgroundColor: '#F0FDF4', borderWidth: 1.5, borderColor: '#BBF7D0' },
  cardBar:    { width: 4, alignSelf: 'stretch', borderRadius: 2 },
  cardIcon:   { width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', margin: 12 },
  cardName:   { fontSize: 14, fontWeight: '800', color: '#0F172A' },
  cardMin:    { fontSize: 11, color: '#64748B', marginTop: 2 },
  eligPill:   { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6 },
  eligPillTxt:{ fontSize: 10, fontWeight: '700' },
  benefitTxt: { fontSize: 10, color: '#0052CC', fontWeight: '700' },
  cardArrow:  { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', margin: 12 },
  empty:    { alignItems: 'center', paddingVertical: 60, gap: 10 },
  emptyTxt: { fontSize: 16, fontWeight: '700', color: '#94A3B8' },
  emptySub: { fontSize: 12, color: '#CBD5E1' },
  overlay:    { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  sheet:      { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: '90%' },
  sheetHandle:{ width: 40, height: 4, backgroundColor: '#E2E8F0', borderRadius: 2, alignSelf: 'center', marginTop: 12, marginBottom: 4 },
  sheetHdr:   { flexDirection: 'row', alignItems: 'center', padding: 20, borderRadius: 16, margin: 16, marginBottom: 8 },
  sheetIcon:  { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  sheetTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  sheetMinistry: { fontSize: 12, color: '#64748B', marginTop: 2 },
  eligTag:    { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  detailGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, gap: 10, marginBottom: 12 },
  detailCell: { width: (width - 52) / 2, backgroundColor: '#F8FAFF', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#E2E8F0' },
  detailLbl:  { fontSize: 10, color: '#94A3B8', fontWeight: '600', marginTop: 6, marginBottom: 2 },
  detailVal:  { fontSize: 13, fontWeight: '800', color: '#0F172A' },
  docsBox:    { marginHorizontal: 16, backgroundColor: '#FFFBEB', borderRadius: 12, padding: 12, marginBottom: 12 },
  docsTitle:  { fontSize: 12, fontWeight: '700', color: '#92400E' },
  docChip:    { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#FEF3C7', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 7 },
  docChipTxt: { fontSize: 11, fontWeight: '600', color: '#0052CC' },
  eligBox:    { marginHorizontal: 16, backgroundColor: '#F8FAFC', borderRadius: 12, padding: 12, marginBottom: 12 },
  eligTitle:  { fontSize: 12, fontWeight: '700', color: '#0F172A', marginBottom: 8 },
  eligRow:    { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  eligTxt:    { fontSize: 12, color: '#334155' },
  noteInput:  { marginHorizontal: 16, borderWidth: 1.5, borderColor: '#E2E8F0', borderRadius: 14, padding: 12, fontSize: 14, color: '#0F172A', marginBottom: 8, backgroundColor: '#FAFBFF', textAlignVertical: 'top' },
  submitGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, gap: 10, marginHorizontal: 16, marginBottom: 24, borderRadius: 16 },
  submitTxt:  { color: '#fff', fontSize: 16, fontWeight: '800' },
});