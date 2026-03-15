// app/dashboard.jsx — Main Dashboard — FIXED
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { collection, doc, getDoc, getDocs, onSnapshot, query, where } from 'firebase/firestore';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated, Dimensions, Easing, RefreshControl,
  ScrollView, StatusBar, StyleSheet, Text,
  TouchableOpacity, View,
} from 'react-native';
import { BounceDot, FadeSlide, PulseDot, ScaleIn, usePressAnim } from '../components/AnimatedPrimitives';
import { db } from '../lib/firebaseConfig';
import { CASTE_CONFIG, DEMO_APPLICATIONS, DEMO_NOTIFICATIONS, DEMO_SCHEMES, fmtIncome } from '../lib/theme';
import BottomNav from '../components/BottomNav';

const { width } = Dimensions.get('window');

// ── Animated Number Counter ───────────────────────────────────────────────────
function AnimCounter({ to, duration = 1200, style }) {
  const val = useRef(new Animated.Value(0)).current;
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const animation = Animated.timing(val, {
      toValue: to, duration, useNativeDriver: false, easing: Easing.out(Easing.cubic),
    });
    animation.start();
    const listener = val.addListener(({ value }) => setDisplay(Math.floor(value)));
    return () => { val.removeAllListeners(listener); animation.stop(); };
  }, [to, duration, val]);

  return <Text style={style}>{display.toLocaleString()}</Text>;
}

// ── Stat Card ─────────────────────────────────────────────────────────────────
function StatCard({ icon, value, label, color, delay, index }) {
  const { sc, onIn, onOut } = usePressAnim();
  return (
    <FadeSlide delay={delay} direction={index % 2 === 0 ? 'left' : 'right'}>
      <Animated.View style={[{ transform: [{ scale: sc }] }]}>
        <TouchableOpacity onPressIn={onIn} onPressOut={onOut} activeOpacity={1}>
          <LinearGradient colors={[color + '20', color + '08']} style={S.statCard}>
            <View style={[S.statIconBox, { backgroundColor: color + '25' }]}>
              <Ionicons name={icon} size={22} color={color} />
            </View>
            <Text style={[S.statVal, { color }]}>{value}</Text>
            <Text style={S.statLbl}>{label}</Text>
            <View style={[S.statBar, { backgroundColor: color + '30' }]}>
              <Animated.View style={[S.statBarFill, { backgroundColor: color, width: '70%' }]} />
            </View>
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    </FadeSlide>
  );
}

// ── Scheme Mini Card ───────────────────────────────────────────────────────────
function SchemeMiniCard({ scheme, user, onPress, delay }) {
  const eligible = !scheme.eligibleCastes?.length ||
    scheme.eligibleCastes.includes('All') ||
    scheme.eligibleCastes.includes(user?.caste);
  const { sc, onIn, onOut } = usePressAnim();

  return (
    <FadeSlide delay={delay} direction="up">
      <Animated.View style={{ transform: [{ scale: sc }] }}>
        <TouchableOpacity onPressIn={onIn} onPressOut={onOut} activeOpacity={1} onPress={onPress} style={S.schemeMini}>
          <LinearGradient colors={[scheme.color + '22', scheme.color + '08']} style={S.schemeMiniGrad}>
            <View style={[S.schemeMiniIcon, { backgroundColor: scheme.color + '25' }]}>
              <Ionicons name={scheme.icon || 'star'} size={20} color={scheme.color} />
            </View>
            {eligible && (
              <View style={S.eligPip}>
                <Ionicons name="checkmark-circle" size={14} color="#10b981" />
              </View>
            )}
            <Text style={S.schemeMiniName} numberOfLines={2}>{scheme.name}</Text>
            <Text style={S.schemeMiniBenefit}>{scheme.benefit}</Text>
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    </FadeSlide>
  );
}

// ── Activity Item ─────────────────────────────────────────────────────────────
function ActivityItem({ app, delay }) {
  const STATUS = {
    approved:   { color: '#10b981', icon: 'checkmark-circle',  bg: '#ECFDF5' },
    pending:    { color: '#F59E0B', icon: 'time-outline',       bg: '#FFFBEB' },
    processing: { color: '#0052CC', icon: 'reload-circle',      bg: '#EFF6FF' },
    rejected:   { color: '#EF4444', icon: 'close-circle',       bg: '#FEF2F2' },
  };
  const cfg = STATUS[app.status] || STATUS.pending;

  return (
    <FadeSlide delay={delay} direction="left">
      <View style={S.actItem}>
        <View style={[S.actIcon, { backgroundColor: cfg.bg }]}>
          <Ionicons name={cfg.icon} size={20} color={cfg.color} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={S.actName}>{app.schemeName}</Text>
          <Text style={S.actId}>{app.trackingId}</Text>
        </View>
        <View style={[S.actBadge, { backgroundColor: cfg.bg }]}>
          <Text style={[S.actStatus, { color: cfg.color }]}>{app.status?.toUpperCase()}</Text>
        </View>
      </View>
    </FadeSlide>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
export default function Dashboard() {
  const router = useRouter();
  // ✅ FIX: No hardcoded default phone — use null so we know if it's missing
  const params = useLocalSearchParams();
  const phone = params.phone || null;

  const [user,       setUser]     = useState(null);
  const [schemes,    setSchemes]  = useState([]);
  const [apps,       setApps]     = useState([]);
  const [notifs,     setNotifs]   = useState([]);
  const [loading,    setLoading]  = useState(true);
  const [refreshing, setRefresh]  = useState(false);

  const scrollY = useRef(new Animated.Value(0)).current;
  const schemesUnsubscribeRef = useRef(null);

  const loadAll = useCallback(async () => {
    if (!phone) {
      // No phone param — redirect to login
      router.replace('/login');
      return;
    }

    try {
      setLoading(true);

      if (schemesUnsubscribeRef.current) {
        schemesUnsubscribeRef.current();
      }

      // ✅ FIX: Fetch real user from Firestore using the phone as document ID
      const snap = await getDoc(doc(db, 'users', phone));

      if (snap.exists()) {
        // Real user data — use it directly
        setUser({ ...snap.data(), phone });
      } else {
        // User not found in Firestore — go back to login
        router.replace('/login');
        return;
      }

      // Load schemes realtime
      schemesUnsubscribeRef.current = onSnapshot(
        query(collection(db, 'schemes'), where('status', '==', 'active')),
        (s) => {
          const schemeData = s.docs.map(d => ({ id: d.id, ...d.data() }));
          setSchemes(schemeData.length ? schemeData : DEMO_SCHEMES);
        },
        () => setSchemes(DEMO_SCHEMES)
      );

      // Load user apps
      const appSnap = await getDocs(query(collection(db, 'applications'), where('userPhone', '==', phone)));
      const appData = appSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      setApps(appData.length ? appData : DEMO_APPLICATIONS);

      setNotifs(DEMO_NOTIFICATIONS);

    } catch (error) {
      console.error('Dashboard load error:', error);
      // On network error, still try to show something
      setSchemes(DEMO_SCHEMES);
      setApps(DEMO_APPLICATIONS);
      setNotifs(DEMO_NOTIFICATIONS);
    } finally {
      setLoading(false);
    }
  }, [phone]);

  useEffect(() => {
    loadAll();
    return () => {
      if (schemesUnsubscribeRef.current) {
        schemesUnsubscribeRef.current();
      }
    };
  }, [loadAll]);

  const onRefresh = useCallback(async () => {
    setRefresh(true);
    await loadAll();
    setRefresh(false);
  }, [loadAll]);

  const eligible = schemes.filter(s =>
    !s.eligibleCastes?.length ||
    s.eligibleCastes.includes('All') ||
    s.eligibleCastes.includes(user?.caste)
  );
  const unread = notifs.filter(n => !n.read).length;
  const approvedCount = apps.filter(a => a.status === 'approved').length;
  const cc = CASTE_CONFIG[user?.caste] || CASTE_CONFIG.General;

  const headerScale = scrollY.interpolate({
    inputRange: [0, 100], outputRange: [1, 0.9], extrapolate: 'clamp',
  });

  if (loading) return (
    <View style={S.loadScreen}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <LinearGradient colors={['#050D1F', '#0A1628', '#0052CC']} style={StyleSheet.absoluteFill} />
      <ScaleIn>
        <View style={S.loadLogo}>
          <Ionicons name="globe" size={56} color="#fff" />
        </View>
      </ScaleIn>
      <FadeSlide delay={300}>
        <Text style={S.loadTitle}>Jan Seva Portal</Text>
        <Text style={S.loadSub}>Loading your personalized dashboard...</Text>
        <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'center', marginTop: 20 }}>
          <BounceDot delay={0} /><BounceDot delay={160} /><BounceDot delay={320} />
        </View>
      </FadeSlide>
    </View>
  );

  return (
    <View style={S.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      {/* ── HEADER ── */}
      <Animated.View style={[S.headerOuter, { transform: [{ scale: headerScale }] }]}>
        <LinearGradient
          colors={['#050D1F', '#0A1628', '#003580', '#0052CC']}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={S.header}
        >
          <View style={S.hDeco1} /><View style={S.hDeco2} /><View style={S.hDeco3} />

          <View style={S.hTopRow}>
            <View style={S.hLeft}>
              <View style={S.hLogoBox}>
                <Ionicons name="globe" size={20} color="#fff" />
              </View>
              <View>
                <Text style={S.hPortalName}>Jan Seva Portal</Text>
                <Text style={S.hDistrict}>📍 {user?.district || 'Nagpur'}</Text>
              </View>
            </View>
            <View style={S.hActions}>
              <TouchableOpacity style={S.hIconBtn} onPress={() => router.push({ pathname: '/notifications', params: { phone } })}>
                <Ionicons name="notifications" size={20} color="#fff" />
                {unread > 0 && (
                  <View style={S.unreadDot}>
                    <Text style={{ color: '#fff', fontSize: 8, fontWeight: '900' }}>{unread}</Text>
                  </View>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={[S.hIconBtn, { backgroundColor: 'rgba(239,68,68,0.25)' }]}
                onPress={() => router.replace('/login')}
              >
                <Ionicons name="log-out-outline" size={18} color="#FCA5A5" />
              </TouchableOpacity>
            </View>
          </View>

          {/* ✅ FIX: Pass phone to profile page */}
          <View style={S.greetRow}>
            <View>
              <Text style={S.greetTime}>
                {new Date().getHours() < 12 ? '🌅 सुप्रभात' :
                  new Date().getHours() < 17 ? '☀️ नमस्ते' : '🌙 शुभ संध्या'}
              </Text>
              {/* ✅ FIX: Shows real user's name */}
              <Text style={S.greetName}>{user?.name?.split(' ')[0] || 'Citizen'} 👋</Text>
              <Text style={S.greetPhone}>+91 {phone}</Text>
            </View>
            <TouchableOpacity
              onPress={() => router.push({ pathname: '/profile', params: { phone } })}
              style={S.avatarBox}
            >
              {/* ✅ FIX: Avatar initial from real user name */}
              <Text style={S.avatarInitial}>{(user?.name || 'U')[0].toUpperCase()}</Text>
              <View style={S.avatarRing} />
              <PulseDot color="#10b981" size={8} />
            </TouchableOpacity>
          </View>

          <View style={S.categoryRibbon}>
            <LinearGradient colors={cc.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={S.catBadge}>
              <Ionicons name="people" size={12} color="#fff" />
              <Text style={S.catTxt}>{user?.caste || '—'}</Text>
            </LinearGradient>
            <View style={S.catIncome}>
              <Ionicons name="cash-outline" size={12} color="rgba(255,255,255,0.7)" />
              <Text style={S.catIncomeTxt}>{fmtIncome(user?.annualIncome)}</Text>
            </View>
            <View style={S.catElig}>
              <Ionicons name="checkmark-circle" size={12} color="#10b981" />
              <Text style={S.catEligTxt}>{eligible.length} Eligible Schemes</Text>
            </View>
          </View>
        </LinearGradient>
      </Animated.View>

      {/* ── SCROLL ── */}
      <Animated.ScrollView
        style={S.scroll}
        contentContainerStyle={S.scrollCont}
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: false })}
        scrollEventThrottle={16}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#0052CC" />}
      >
        {/* Stats Grid */}
        <FadeSlide delay={0}>
          <Text style={S.sectionTitle}>Dashboard Overview</Text>
          <View style={S.statsGrid}>
            <StatCard icon="checkmark-circle-outline" value={<AnimCounter to={eligible.length} />} label="Eligible"      color="#10b981" delay={0}   index={0} />
            <StatCard icon="document-text-outline"    value={<AnimCounter to={apps.length} />}    label="Applications" color="#0052CC" delay={80}  index={1} />
            <StatCard icon="notifications-outline"    value={<AnimCounter to={unread} />}         label="Unread"       color="#F59E0B" delay={160} index={2} />
            <StatCard icon="trophy-outline"           value={<AnimCounter to={approvedCount} />}  label="Approved"     color="#8B5CF6" delay={240} index={3} />
          </View>
        </FadeSlide>

        {/* Quick Actions */}
        <FadeSlide delay={100}>
          <Text style={S.sectionTitle}>Quick Actions</Text>
          <View style={S.quickRow}>
            {[
              { label: 'Schemes', icon: 'grid-outline',       color: '#0052CC', bg: '#EFF6FF', route: '/schemes' },
              { label: 'Apply',   icon: 'add-circle-outline', color: '#10b981', bg: '#ECFDF5', route: '/apply'   },
              { label: 'Track',   icon: 'location-outline',   color: '#F59E0B', bg: '#FFFBEB', route: '/track'   },
              { label: 'Profile', icon: 'person-outline',     color: '#8B5CF6', bg: '#F5F3FF', route: '/profile' },
            ].map((q, i) => (
              <ScaleIn key={q.label} delay={i * 80}>
                {/* ✅ FIX: Pass phone param to all routes */}
                <TouchableOpacity style={[S.quickBtn, { backgroundColor: q.bg }]} onPress={() => router.push({ pathname: q.route, params: { phone } })}>
                  <View style={[S.quickIcon, { backgroundColor: q.color + '22' }]}>
                    <Ionicons name={q.icon} size={24} color={q.color} />
                  </View>
                  <Text style={[S.quickLbl, { color: q.color }]}>{q.label}</Text>
                </TouchableOpacity>
              </ScaleIn>
            ))}
          </View>
        </FadeSlide>

        {/* Personalised Banner */}
        <FadeSlide delay={150}>
          <TouchableOpacity activeOpacity={0.9} onPress={() => router.push({ pathname: '/schemes', params: { phone } })}>
            <LinearGradient colors={['#0052CC', '#0077FF', '#338FFF']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={S.banner}>
              <View style={S.bDeco1} /><View style={S.bDeco2} />
              <View style={{ flex: 1 }}>
                <View style={S.bBadge}><Text style={S.bBadgeTxt}>✨ PERSONALISED FOR YOU</Text></View>
                <Text style={S.bTitle}>{eligible.length} Schemes Available</Text>
                {/* ✅ FIX: Shows real user caste and income */}
                <Text style={S.bSub}>{user?.caste} · {fmtIncome(user?.annualIncome)} · {user?.district || 'Nagpur'}</Text>
              </View>
              <View style={S.bArrow}><Ionicons name="arrow-forward" size={20} color="#0052CC" /></View>
            </LinearGradient>
          </TouchableOpacity>
        </FadeSlide>

        {/* Eligible Schemes */}
        <View>
          <View style={S.rowHdr}>
            <Text style={S.sectionTitle}>Eligible Schemes</Text>
            <TouchableOpacity onPress={() => router.push({ pathname: '/schemes', params: { phone } })} style={S.seeAllBtn}>
              <Text style={S.seeAll}>See All</Text>
              <Ionicons name="chevron-forward" size={14} color="#0052CC" />
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingBottom: 6 }}>
            {eligible.slice(0, 6).map((s, i) => (
              <SchemeMiniCard
                key={s.id}
                scheme={s}
                user={user}
                delay={i * 80}
                onPress={() => router.push({ pathname: '/schemes', params: { highlight: s.id, phone } })}
              />
            ))}
          </ScrollView>
        </View>

        {/* Recent Activity */}
        <FadeSlide delay={200}>
          <View style={S.rowHdr}>
            <Text style={S.sectionTitle}>Recent Activity</Text>
            <TouchableOpacity onPress={() => router.push({ pathname: '/track', params: { phone } })} style={S.seeAllBtn}>
              <Text style={S.seeAll}>Track All</Text>
              <Ionicons name="chevron-forward" size={14} color="#0052CC" />
            </TouchableOpacity>
          </View>
          <View style={S.actList}>
            {apps.slice(0, 3).map((app, i) => (
              <ActivityItem key={app.id || i} app={app} delay={i * 80} />
            ))}
          </View>
        </FadeSlide>

        {/* Notifications Preview */}
        <FadeSlide delay={240}>
          <View style={[S.rowHdr, { marginTop: 4 }]}>
            <Text style={S.sectionTitle}>Notifications</Text>
            <TouchableOpacity onPress={() => router.push({ pathname: '/notifications', params: { phone } })} style={S.seeAllBtn}>
              <Text style={S.seeAll}>See All</Text>
              <Ionicons name="chevron-forward" size={14} color="#0052CC" />
            </TouchableOpacity>
          </View>
          {notifs.slice(0, 3).map((n, i) => {
            const cfg = {
              success: { icon: 'checkmark-circle',    color: '#10b981' },
              warning: { icon: 'warning',              color: '#F59E0B' },
              info:    { icon: 'information-circle',   color: '#0052CC' },
            };
            const c = cfg[n.type] || cfg.info;
            return (
              <FadeSlide key={n.id} delay={i * 80}>
                <View style={[S.notifItem, !n.read && S.notifUnread]}>
                  <View style={[S.notifIconBox, { backgroundColor: c.color + '18' }]}>
                    <Ionicons name={c.icon} size={18} color={c.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={S.notifTitle}>{n.title}</Text>
                    <Text style={S.notifBody} numberOfLines={1}>{n.body}</Text>
                    <Text style={S.notifTime}>{n.time}</Text>
                  </View>
                  {!n.read && <View style={S.unreadPip} />}
                </View>
              </FadeSlide>
            );
          })}
        </FadeSlide>

        <View style={{ height: 100 }} />
      </Animated.ScrollView>

      {/* ✅ FIX: Pass phone to BottomNav so it forwards it everywhere */}
      <BottomNav active="home" phone={phone} />
    </View>
  );
}

const S = StyleSheet.create({
  root:         { flex: 1, backgroundColor: '#F0F4FA' },
  loadScreen:   { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadLogo:     { width: 100, height: 100, borderRadius: 30, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)', marginBottom: 24 },
  loadTitle:    { color: '#fff', fontSize: 26, fontWeight: '900', textAlign: 'center', marginBottom: 6 },
  loadSub:      { color: 'rgba(255,255,255,0.5)', fontSize: 13, textAlign: 'center' },
  headerOuter:  { zIndex: 10 },
  header:       { paddingTop: StatusBar.currentHeight ? StatusBar.currentHeight + 16 : 54, paddingBottom: 24, paddingHorizontal: 20, overflow: 'hidden' },
  hDeco1:       { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.04)', top: -80, right: -40 },
  hDeco2:       { position: 'absolute', width: 150, height: 150, borderRadius: 75,  backgroundColor: 'rgba(255,255,255,0.03)', bottom: -50, left: -30 },
  hDeco3:       { position: 'absolute', width: 80,  height: 80,  borderRadius: 40,  backgroundColor: 'rgba(16,185,129,0.08)', top: 20, right: 80 },
  hTopRow:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  hLeft:        { flexDirection: 'row', alignItems: 'center', gap: 10 },
  hLogoBox:     { width: 36, height: 36, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  hPortalName:  { color: '#fff', fontSize: 15, fontWeight: '800' },
  hDistrict:    { color: 'rgba(255,255,255,0.5)', fontSize: 10, marginTop: 1 },
  hActions:     { flexDirection: 'row', gap: 8 },
  hIconBtn:     { width: 36, height: 36, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  unreadDot:    { position: 'absolute', top: -4, right: -4, width: 16, height: 16, borderRadius: 8, backgroundColor: '#EF4444', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#0A1628' },
  greetRow:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
  greetTime:    { color: 'rgba(255,255,255,0.6)', fontSize: 12, marginBottom: 2 },
  greetName:    { color: '#fff', fontSize: 26, fontWeight: '900' },
  greetPhone:   { color: 'rgba(255,255,255,0.5)', fontSize: 11, marginTop: 2 },
  avatarBox:    { width: 58, height: 58, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.25)', position: 'relative' },
  avatarInitial:{ fontSize: 26, fontWeight: '900', color: '#fff' },
  avatarRing:   { position: 'absolute', width: 66, height: 66, borderRadius: 22, borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)' },
  categoryRibbon: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  catBadge:     { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  catTxt:       { color: '#fff', fontSize: 12, fontWeight: '800' },
  catIncome:    { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.12)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  catIncomeTxt: { color: 'rgba(255,255,255,0.8)', fontSize: 12, fontWeight: '700' },
  catElig:      { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(16,185,129,0.2)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  catEligTxt:   { color: '#10b981', fontSize: 12, fontWeight: '700' },
  scroll:       { flex: 1 },
  scrollCont:   { paddingHorizontal: 16, paddingTop: 16 },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A', marginBottom: 12 },
  statsGrid:    { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  statCard:     { width: (width - 52) / 2, borderRadius: 18, padding: 14, borderWidth: 1, borderColor: 'rgba(0,0,0,0.05)' },
  statIconBox:  { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  statVal:      { fontSize: 22, fontWeight: '900', marginBottom: 2 },
  statLbl:      { fontSize: 11, color: '#64748B', fontWeight: '600', marginBottom: 8 },
  statBar:      { height: 4, borderRadius: 2, width: '100%' },
  statBarFill:  { height: 4, borderRadius: 2 },
  quickRow:     { flexDirection: 'row', gap: 10, marginBottom: 20 },
  quickBtn:     { flex: 1, borderRadius: 16, padding: 14, alignItems: 'center', gap: 8 },
  quickIcon:    { width: 46, height: 46, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  quickLbl:     { fontSize: 11, fontWeight: '700' },
  banner:       { borderRadius: 20, padding: 20, flexDirection: 'row', alignItems: 'center', marginBottom: 20, overflow: 'hidden', elevation: 6, shadowColor: '#0052CC', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 16 },
  bDeco1:       { position: 'absolute', width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(255,255,255,0.08)', right: -30, top: -40 },
  bDeco2:       { position: 'absolute', width: 80,  height: 80,  borderRadius: 40, backgroundColor: 'rgba(255,255,255,0.06)', right: 80, bottom: -30 },
  bBadge:       { alignSelf: 'flex-start', backgroundColor: '#10b981', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, marginBottom: 8 },
  bBadgeTxt:    { color: '#fff', fontSize: 9, fontWeight: '800', letterSpacing: 0.8 },
  bTitle:       { color: '#fff', fontSize: 18, fontWeight: '900', marginBottom: 4 },
  bSub:         { color: 'rgba(255,255,255,0.7)', fontSize: 12, lineHeight: 18 },
  bArrow:       { width: 44, height: 44, borderRadius: 13, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', marginLeft: 14, elevation: 3 },
  rowHdr:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, marginTop: 8 },
  seeAllBtn:    { flexDirection: 'row', alignItems: 'center', gap: 2 },
  seeAll:       { fontSize: 13, color: '#0052CC', fontWeight: '700' },
  schemeMini:      { width: 140, borderRadius: 16, overflow: 'hidden', elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8 },
  schemeMiniGrad:  { padding: 14, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(0,0,0,0.05)', minHeight: 130, justifyContent: 'space-between' },
  schemeMiniIcon:  { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  eligPip:         { position: 'absolute', top: 8, right: 8 },
  schemeMiniName:  { fontSize: 12, fontWeight: '800', color: '#0F172A', lineHeight: 16, marginBottom: 4 },
  schemeMiniBenefit:{ fontSize: 10, color: '#10b981', fontWeight: '700' },
  actList:      { gap: 8, marginBottom: 16 },
  actItem:      { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 16, padding: 14, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8 },
  actIcon:      { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  actName:      { fontSize: 13, fontWeight: '700', color: '#0F172A' },
  actId:        { fontSize: 11, color: '#0052CC', fontWeight: '600', marginTop: 2 },
  actBadge:     { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 7 },
  actStatus:    { fontSize: 9, fontWeight: '800' },
  notifItem:    { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 16, padding: 14, marginBottom: 8, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8 },
  notifUnread:  { borderLeftWidth: 3, borderLeftColor: '#0052CC' },
  notifIconBox: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  notifTitle:   { fontSize: 13, fontWeight: '700', color: '#0F172A' },
  notifBody:    { fontSize: 11, color: '#64748B', marginTop: 2 },
  notifTime:    { fontSize: 10, color: '#94A3B8', marginTop: 3 },
  unreadPip:    { width: 8, height: 8, borderRadius: 4, backgroundColor: '#0052CC' },
});