// app/track.jsx — Track Applications Page — FIXED
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { useEffect, useRef, useState } from 'react';
import {
    Animated, Dimensions, Easing, ScrollView, StatusBar,
    StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { BounceDot, FadeSlide, ScaleIn, usePressAnim } from '../components/AnimatedPrimitives';
import BottomNav from '../components/BottomNav';
import { db } from '../lib/firebaseConfig';
import { DEMO_APPLICATIONS } from '../lib/theme';

const { width } = Dimensions.get('window');

const STATUS_CFG = {
  submitted:  { color: '#0052CC', icon: 'cloud-upload-outline', label: 'Submitted',  bg: '#EFF6FF', step: 1 },
  processing: { color: '#F59E0B', icon: 'reload-circle',         label: 'Processing', bg: '#FFFBEB', step: 2 },
  approved:   { color: '#10b981', icon: 'checkmark-circle',      label: 'Approved',   bg: '#ECFDF5', step: 3 },
  rejected:   { color: '#EF4444', icon: 'close-circle',          label: 'Rejected',   bg: '#FEF2F2', step: -1 },
  pending:    { color: '#64748B', icon: 'time-outline',          label: 'Pending',    bg: '#F8FAFC', step: 0 },
};

function ProgressStepper({ status }) {
  const cfg   = STATUS_CFG[status] || STATUS_CFG.pending;
  const steps = ['Submitted', 'Processing', 'Approved'];
  const anim  = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, { toValue: cfg.step > 0 ? (cfg.step / 3) * 100 : 0, duration: 900, useNativeDriver: false, easing: Easing.out(Easing.cubic) }).start();
  }, [status]);

  const barW = anim.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] });

  if (status === 'rejected') return (
    <View style={S.rejectedBox}>
      <Ionicons name="close-circle" size={28} color="#EF4444" />
      <Text style={S.rejectedTxt}>Application Rejected</Text>
      <Text style={S.rejectedSub}>For details, contact helpdesk</Text>
    </View>
  );

  return (
    <View style={S.stepper}>
      <View style={S.stepBar}>
        <View style={S.stepBarBg} />
        <Animated.View style={[S.stepBarFill, { width: barW }]} />
      </View>
      <View style={S.stepLabels}>
        {steps.map((s, i) => {
          const done    = cfg.step > i;
          const current = cfg.step === i + 1;
          return (
            <View key={s} style={S.stepLabelItem}>
              <View style={[S.stepCircle, done && S.stepDone, current && S.stepCurrent]}>
                {done
                  ? <Ionicons name="checkmark" size={12} color="#fff" />
                  : <Text style={[S.stepNum, current && { color: '#fff' }]}>{i + 1}</Text>
                }
              </View>
              <Text style={[S.stepLbl, (done || current) && S.stepLblActive]}>{s}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function AppCard({ app, expanded, onToggle }) {
  const cfg  = STATUS_CFG[app.status] || STATUS_CFG.pending;
  const anim = useRef(new Animated.Value(0)).current;
  const { sc, onIn, onOut } = usePressAnim();

  useEffect(() => {
    Animated.spring(anim, { toValue: expanded ? 1 : 0, tension: 80, friction: 12, useNativeDriver: false }).start();
  }, [expanded]);

  const expandH = anim.interpolate({ inputRange: [0, 1], outputRange: [0, 220] });

  return (
    <Animated.View style={{ transform: [{ scale: sc }] }}>
      <TouchableOpacity activeOpacity={1} onPressIn={onIn} onPressOut={onOut} onPress={onToggle}
        style={[S.appCard, { borderLeftColor: cfg.color, borderLeftWidth: 3 }]}>
        <View style={S.appCardTop}>
          <View style={[S.appStatusIcon, { backgroundColor: cfg.bg }]}>
            <Ionicons name={cfg.icon} size={20} color={cfg.color} />
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={S.appName}>{app.schemeName}</Text>
            <Text style={S.appId}>{app.trackingId}</Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 4 }}>
            <View style={[S.statusBadge, { backgroundColor: cfg.bg }]}>
              <Text style={[S.statusTxt, { color: cfg.color }]}>{cfg.label.toUpperCase()}</Text>
            </View>
            <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={14} color="#94A3B8" />
          </View>
        </View>
        <Animated.View style={[S.expandWrap, { height: expandH, overflow: 'hidden' }]}>
          <View style={S.expandInner}>
            <ProgressStepper status={app.status} />
            <View style={S.detailsBox}>
              {[
                ['Applied', app.appliedDate],
                ['Last Update', app.lastUpdate],
                ['Amount', app.amount],
                ['Tracking ID', app.trackingId],
              ].map(([k, v]) => (
                <View key={k} style={S.detailRow}>
                  <Text style={S.detailKey}>{k}</Text>
                  <Text style={S.detailValue}>{v}</Text>
                </View>
              ))}
            </View>
          </View>
        </Animated.View>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function TrackPage() {
  const router = useRouter();
  // ✅ FIX: No hardcoded default phone
  const params = useLocalSearchParams();
  const phone  = params.phone || null;

  const [apps,      setApps]      = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [trackId,   setTrackId]   = useState('');
  const [result,    setResult]    = useState(null);
  const [searching, setSearching] = useState(false);
  const [expanded,  setExpanded]  = useState(null);
  const [tab,       setTab]       = useState('my');

  useEffect(() => {
    if (!phone) { router.replace('/login'); return; }
    (async () => {
      try {
        const snap = await getDocs(query(collection(db, 'applications'), where('userPhone', '==', phone)));
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        // ✅ FIX: Only use DEMO_APPLICATIONS if truly no real apps found
        setApps(list.length ? list : DEMO_APPLICATIONS);
      } catch { setApps(DEMO_APPLICATIONS); }
      setLoading(false);
    })();
  }, [phone]);

  const doSearch = async () => {
    if (!trackId.trim()) return;
    setSearching(true); setResult(null);
    try {
      const snap = await getDocs(query(collection(db, 'applications'), where('trackingId', '==', trackId.trim().toUpperCase())));
      if (snap.empty) {
        const found = DEMO_APPLICATIONS.find(a => a.trackingId === trackId.trim().toUpperCase());
        setResult(found ? { found: true, ...found } : { found: false });
      } else {
        setResult({ found: true, ...snap.docs[0].data() });
      }
    } catch { setResult({ found: false }); }
    setSearching(false);
  };

  const statusCounts = {
    total:    apps.length,
    approved: apps.filter(a => a.status === 'approved').length,
    pending:  apps.filter(a => ['submitted', 'processing', 'pending'].includes(a.status)).length,
    rejected: apps.filter(a => a.status === 'rejected').length,
  };

  return (
    <View style={S.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <LinearGradient colors={['#050D1F', '#0A1628', '#F59E0B20', '#0A1628']} style={S.header}>
        <View style={S.hRow}>
          <TouchableOpacity onPress={() => router.back()} style={S.backBtn}>
            <Ionicons name="arrow-back" size={20} color="#fff" />
          </TouchableOpacity>
          <View>
            <Text style={S.hTitle}>Application Tracker</Text>
            <Text style={S.hSub}>{statusCounts.total} applications</Text>
          </View>
          <View style={S.trackIcon}>
            <Ionicons name="location" size={22} color="#F59E0B" />
          </View>
        </View>

        <View style={S.statsStrip}>
          {[
            { label: 'Total',    val: statusCounts.total,    color: '#fff'    },
            { label: 'Approved', val: statusCounts.approved, color: '#10b981' },
            { label: 'Pending',  val: statusCounts.pending,  color: '#F59E0B' },
            { label: 'Rejected', val: statusCounts.rejected, color: '#EF4444' },
          ].map((st, i) => (
            <View key={i} style={[S.statPill, i < 3 && S.statPillBorder]}>
              <Text style={[S.statVal, { color: st.color }]}>{st.val}</Text>
              <Text style={S.statLbl}>{st.label}</Text>
            </View>
          ))}
        </View>
      </LinearGradient>

      <View style={S.tabRow}>
        {[['my', 'My Applications'], ['search', 'Search by ID']].map(([key, lbl]) => (
          <TouchableOpacity key={key} onPress={() => setTab(key)} style={[S.tabBtn, tab === key && S.tabBtnActive]}>
            <Text style={[S.tabTxt, tab === key && S.tabTxtActive]}>{lbl}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        {tab === 'my' && (
          loading ? (
            <View style={S.center}>
              <BounceDot delay={0} /><BounceDot delay={160} /><BounceDot delay={320} />
            </View>
          ) : apps.length === 0 ? (
            <ScaleIn>
              <View style={S.empty}>
                <Ionicons name="document-text-outline" size={52} color="#CBD5E1" />
                <Text style={S.emptyTxt}>No applications yet</Text>
                <Text style={S.emptySub}>Apply for schemes to track them here</Text>
              </View>
            </ScaleIn>
          ) : (
            apps.map((app, i) => (
              <FadeSlide key={app.id || i} delay={i * 80}>
                <AppCard app={app} expanded={expanded === app.id} onToggle={() => setExpanded(expanded === app.id ? null : app.id)} />
              </FadeSlide>
            ))
          )
        )}

        {tab === 'search' && (
          <FadeSlide delay={0}>
            <View style={S.searchCard}>
              <Ionicons name="barcode-outline" size={40} color="#0052CC" style={{ alignSelf: 'center', marginBottom: 16 }} />
              <Text style={S.searchCardTitle}>Enter Tracking ID</Text>
              <Text style={S.searchCardSub}>Format: JSP followed by 6 digits (e.g. JSP100001)</Text>
              <View style={S.searchRow}>
                <TextInput
                  style={S.searchInput}
                  placeholder="JSP######"
                  placeholderTextColor="#CBD5E1"
                  value={trackId}
                  onChangeText={t => { setTrackId(t.toUpperCase()); setResult(null); }}
                  autoCapitalize="characters"
                />
                <TouchableOpacity style={S.searchBtn} onPress={doSearch} disabled={searching}>
                  {searching ? <BounceDot delay={0} color="#fff" /> : <Ionicons name="search" size={20} color="#fff" />}
                </TouchableOpacity>
              </View>
              {result && (
                <ScaleIn delay={0}>
                  {result.found ? (
                    <View style={S.resultCard}>
                      <View style={S.resultHdr}>
                        <Ionicons name="checkmark-circle" size={24} color="#10b981" />
                        <Text style={S.resultTitle}>{result.schemeName}</Text>
                      </View>
                      <ProgressStepper status={result.status} />
                      <View style={{ marginTop: 12 }}>
                        {[
                          ['Applicant', result.userName],
                          ['Tracking ID', result.trackingId],
                          ['Status', (STATUS_CFG[result.status] || STATUS_CFG.pending).label],
                          ['Amount', result.amount || '—'],
                        ].map(([k, v]) => (
                          <View key={k} style={S.detailRow}>
                            <Text style={S.detailKey}>{k}</Text>
                            <Text style={S.detailValue}>{v}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  ) : (
                    <View style={S.notFoundCard}>
                      <Ionicons name="search-outline" size={40} color="#CBD5E1" />
                      <Text style={S.notFoundTxt}>Application नहीं मिली</Text>
                      <Text style={S.notFoundSub}>Tracking ID check करें</Text>
                    </View>
                  )}
                </ScaleIn>
              )}
            </View>
          </FadeSlide>
        )}
      </ScrollView>

      {/* ✅ FIX: Pass phone to BottomNav */}
      <BottomNav active="track" phone={phone} />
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
  trackIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(245,158,11,0.2)', alignItems: 'center', justifyContent: 'center' },
  statsStrip: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 16, overflow: 'hidden' },
  statPill:   { flex: 1, alignItems: 'center', paddingVertical: 12, gap: 2 },
  statPillBorder: { borderRightWidth: 1, borderRightColor: 'rgba(255,255,255,0.15)' },
  statVal: { fontSize: 20, fontWeight: '900', color: '#fff' },
  statLbl: { fontSize: 9, color: 'rgba(255,255,255,0.5)', fontWeight: '600' },
  tabRow: { flexDirection: 'row', backgroundColor: '#fff', padding: 6, margin: 16, borderRadius: 16, gap: 4, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8 },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center' },
  tabBtnActive: { backgroundColor: '#0052CC' },
  tabTxt: { fontSize: 13, fontWeight: '700', color: '#64748B' },
  tabTxtActive: { color: '#fff' },
  center: { flexDirection: 'row', justifyContent: 'center', gap: 10, paddingVertical: 40 },
  empty:  { alignItems: 'center', paddingVertical: 60, gap: 10 },
  emptyTxt: { fontSize: 16, fontWeight: '700', color: '#94A3B8' },
  emptySub: { fontSize: 12, color: '#CBD5E1' },
  appCard:    { backgroundColor: '#fff', borderRadius: 18, marginBottom: 12, overflow: 'hidden', elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.07, shadowRadius: 10 },
  appCardTop: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  appStatusIcon: { width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  appName:    { fontSize: 14, fontWeight: '800', color: '#0F172A' },
  appId:      { fontSize: 11, color: '#0052CC', fontWeight: '600', marginTop: 2 },
  statusBadge:{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 7 },
  statusTxt:  { fontSize: 9, fontWeight: '800' },
  expandWrap: { borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  expandInner:{ padding: 16 },
  stepper:    { marginBottom: 12 },
  stepBar:    { position: 'relative', height: 4, backgroundColor: '#E2E8F0', borderRadius: 2, marginBottom: 12 },
  stepBarBg:  { ...StyleSheet.absoluteFillObject, backgroundColor: '#E2E8F0', borderRadius: 2 },
  stepBarFill:{ height: 4, backgroundColor: '#10b981', borderRadius: 2, position: 'absolute', top: 0, left: 0 },
  stepLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  stepLabelItem: { alignItems: 'center', gap: 4 },
  stepCircle: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#E2E8F0', alignItems: 'center', justifyContent: 'center' },
  stepDone:   { backgroundColor: '#10b981' },
  stepCurrent:{ backgroundColor: '#0052CC' },
  stepNum:    { fontSize: 11, fontWeight: '700', color: '#94A3B8' },
  stepLbl:    { fontSize: 9, color: '#94A3B8', fontWeight: '600' },
  stepLblActive: { color: '#0F172A' },
  rejectedBox:{ alignItems: 'center', paddingVertical: 16, gap: 6 },
  rejectedTxt:{ fontSize: 14, fontWeight: '700', color: '#EF4444' },
  rejectedSub:{ fontSize: 11, color: '#94A3B8' },
  detailsBox: { backgroundColor: '#F8FAFC', borderRadius: 12, overflow: 'hidden' },
  detailRow:  { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  detailKey:  { fontSize: 12, color: '#94A3B8', fontWeight: '600' },
  detailValue:{ fontSize: 12, fontWeight: '700', color: '#0F172A' },
  searchCard: { backgroundColor: '#fff', borderRadius: 20, padding: 20, elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.07, shadowRadius: 12 },
  searchCardTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A', textAlign: 'center', marginBottom: 6 },
  searchCardSub:   { fontSize: 12, color: '#94A3B8', textAlign: 'center', marginBottom: 20, lineHeight: 18 },
  searchRow:  { flexDirection: 'row', gap: 10, marginBottom: 20 },
  searchInput:{ flex: 1, borderWidth: 1.5, borderColor: '#E2E8F0', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 13, fontSize: 17, fontWeight: '800', color: '#0F172A', letterSpacing: 2 },
  searchBtn:  { width: 52, backgroundColor: '#0052CC', borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  resultCard: { backgroundColor: '#F0FDF4', borderRadius: 16, padding: 16, borderWidth: 1.5, borderColor: '#BBF7D0' },
  resultHdr:  { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  resultTitle:{ fontSize: 15, fontWeight: '800', color: '#0F172A', flex: 1 },
  notFoundCard:{ alignItems: 'center', paddingVertical: 28, gap: 10, backgroundColor: '#FEF2F2', borderRadius: 16 },
  notFoundTxt: { fontSize: 15, fontWeight: '700', color: '#EF4444' },
  notFoundSub: { fontSize: 12, color: '#94A3B8' },
});