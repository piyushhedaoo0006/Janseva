// app/profile.jsx — Profile Page — FIXED
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { useEffect, useRef, useState } from 'react';
import {
  Alert, Animated, Dimensions, Modal, ScrollView,
  StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { FadeSlide, PulseDot, ScaleIn } from '../components/AnimatedPrimitives';
import BottomNav from '../components/BottomNav';
import { db } from '../lib/firebaseConfig';
import { CASTE_CONFIG, fmtIncome } from '../lib/theme';

const { width } = Dimensions.get('window');

function EditModal({ visible, user, onClose, onSave }) {
  const [name,   setName]   = useState('');
  const [caste,  setCaste]  = useState('');
  const [income, setIncome] = useState('');
  const slide = useRef(new Animated.Value(600)).current;

  useEffect(() => {
    Animated.spring(slide, { toValue: visible ? 0 : 600, tension: 60, friction: 12, useNativeDriver: true }).start();
    if (visible) {
      setName(user?.name || '');
      setCaste(user?.caste || '');
      setIncome(String(user?.annualIncome || ''));
    }
  }, [visible]);

  const CASTES = ['General', 'OBC', 'SC', 'ST', 'EWS'];

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={S.overlay} activeOpacity={1} onPress={onClose}>
        <Animated.View style={[S.editSheet, { transform: [{ translateY: slide }] }]}>
          <View style={S.sheetHandle} />
          <Text style={S.editTitle}>Edit Profile</Text>

          <Text style={S.fieldLabel}>पूरा नाम</Text>
          <TextInput style={S.field} value={name} onChangeText={setName} placeholder="Full Name" placeholderTextColor="#CBD5E1" />

          <Text style={S.fieldLabel}>Category</Text>
          <View style={S.casteRow}>
            {CASTES.map(c => (
              <TouchableOpacity key={c} onPress={() => setCaste(c)} style={[S.casteChip, caste === c && S.casteChipActive]}>
                <Text style={[S.casteChipTxt, caste === c && { color: '#fff' }]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={S.fieldLabel}>वार्षिक आय (₹)</Text>
          <TextInput style={S.field} value={income} onChangeText={setIncome} placeholder="250000" placeholderTextColor="#CBD5E1" keyboardType="number-pad" />

          <View style={S.editBtns}>
            <TouchableOpacity style={S.cancelBtn} onPress={onClose}>
              <Text style={S.cancelTxt}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={S.saveBtn} onPress={() => onSave({ name, caste, annualIncome: parseInt(income) || 0 })}>
              <LinearGradient colors={['#0052CC', '#0077FF']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={S.saveBtnGrad}>
                <Text style={S.saveTxt}>Save Changes</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </TouchableOpacity>
    </Modal>
  );
}

function InfoRow({ icon, label, value, color = '#0052CC', delay }) {
  return (
    <FadeSlide delay={delay} direction="left">
      <View style={S.infoRow}>
        <View style={[S.infoIcon, { backgroundColor: color + '18' }]}>
          <Ionicons name={icon} size={18} color={color} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={S.infoLabel}>{label}</Text>
          <Text style={S.infoValue}>{value || '—'}</Text>
        </View>
        <Ionicons name="chevron-forward" size={14} color="#CBD5E1" />
      </View>
    </FadeSlide>
  );
}

function AchieveBadge({ icon, label, color, delay }) {
  return (
    <ScaleIn delay={delay}>
      <View style={[S.achieveBadge, { borderColor: color + '40' }]}>
        <View style={[S.achieveIcon, { backgroundColor: color + '20' }]}>
          <Ionicons name={icon} size={20} color={color} />
        </View>
        <Text style={[S.achieveLbl, { color }]}>{label}</Text>
      </View>
    </ScaleIn>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  // ✅ FIX: No hardcoded default phone
  const params = useLocalSearchParams();
  const phone = params.phone || null;

  const [user,     setUser]     = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [logoutM,  setLogoutM]  = useState(false);

  const spinAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    loadUser();
    Animated.loop(Animated.timing(spinAnim, { toValue: 1, duration: 8000, useNativeDriver: true })).start();
  }, [phone]);

  const loadUser = async () => {
    if (!phone) {
      router.replace('/login');
      return;
    }
    try {
      const snap = await getDoc(doc(db, 'users', phone));
      if (snap.exists()) {
        // ✅ FIX: Always use real Firestore data
        setUser({ ...snap.data(), phone });
      } else {
        // User not found — back to login
        router.replace('/login');
        return;
      }
    } catch (e) {
      console.error('Profile load error:', e);
      router.replace('/login');
    }
    setLoading(false);
  };

  const handleSave = async (data) => {
    try {
      await updateDoc(doc(db, 'users', phone), {
        ...data,
        updatedAt: new Date().toISOString(),
      });
      setUser(prev => ({ ...prev, ...data }));
    } catch (e) {
      // Optimistic update even if offline
      setUser(prev => ({ ...prev, ...data }));
    }
    setEditOpen(false);
    Alert.alert('✅ Profile Updated', 'आपकी जानकारी save हो गई।');
  };

  const cc = CASTE_CONFIG[user?.caste] || CASTE_CONFIG.General;
  const spin = spinAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  const completionFields = ['name', 'phone', 'caste', 'annualIncome', 'district'];
  const filledCount = completionFields.filter(f => user?.[f]).length;
  const completion = Math.round((filledCount / completionFields.length) * 100);

  if (loading) return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F0F4FA' }}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <Text style={{ color: '#0052CC', fontSize: 16, fontWeight: '700' }}>Loading Profile...</Text>
    </View>
  );

  return (
    <View style={S.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      {/* ── HERO HEADER ── */}
      <LinearGradient colors={['#050D1F', '#0A1628', '#003580']} style={S.header}>
        <Animated.View style={[S.spinRing, { transform: [{ rotate: spin }] }]} />

        <View style={S.headerContent}>
          <View style={S.avatarWrap}>
            <LinearGradient colors={cc.gradient} style={S.avatar}>
              {/* ✅ FIX: Real user initial */}
              <Text style={S.avatarInitial}>{(user?.name || 'U')[0].toUpperCase()}</Text>
            </LinearGradient>
            <View style={S.avatarBadge}>
              <PulseDot color="#10b981" size={6} />
            </View>
          </View>

          {/* ✅ FIX: Real user name */}
          <Text style={S.userName}>{user?.name || 'Citizen'}</Text>
          <Text style={S.userPhone}>📞 +91-{phone}</Text>

          <LinearGradient colors={cc.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={S.catBadge}>
            <Ionicons name="people" size={13} color="#fff" />
            <Text style={S.catTxt}>{user?.caste || '—'} Category</Text>
            <View style={S.catDivider} />
            <Ionicons name="cash-outline" size={13} color="#fff" />
            <Text style={S.catTxt}>{fmtIncome(user?.annualIncome)}</Text>
          </LinearGradient>
        </View>

        <View style={S.headerActions}>
          <TouchableOpacity style={S.editBtn} onPress={() => setEditOpen(true)}>
            <Ionicons name="pencil" size={16} color="#fff" />
            <Text style={S.editBtnTxt}>Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[S.editBtn, { backgroundColor: 'rgba(239,68,68,0.3)' }]} onPress={() => setLogoutM(true)}>
            <Ionicons name="log-out-outline" size={16} color="#FCA5A5" />
            <Text style={[S.editBtnTxt, { color: '#FCA5A5' }]}>Logout</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Profile completion */}
      <FadeSlide delay={100}>
        <View style={S.completionCard}>
          <View style={S.completionHdr}>
            <Ionicons name="stats-chart" size={16} color="#0052CC" />
            <Text style={S.completionTitle}>Profile Completion</Text>
            <Text style={S.completionPct}>{completion}%</Text>
          </View>
          <View style={S.completionBar}>
            <View style={[S.completionFill, { width: `${completion}%` }]} />
          </View>
          {completion < 100 && (
            <Text style={S.completionHint}>Profile पूरी भरने से {5 - filledCount} और fields बाकी हैं</Text>
          )}
        </View>
      </FadeSlide>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>

        {/* Personal Info */}
        <FadeSlide delay={150}>
          <View style={S.section}>
            <Text style={S.sectionTitle}>Personal Information</Text>
            <View style={S.infoCard}>
              <InfoRow icon="person-outline"  label="Full Name"     value={user?.name}           color="#0052CC" delay={0}   />
              <InfoRow icon="call-outline"    label="Mobile Number" value={`+91-${phone}`}        color="#10b981" delay={60}  />
              <InfoRow icon="location-outline"label="District"      value={user?.district}        color="#F59E0B" delay={120} />
              <InfoRow icon="calendar-outline"label="Date of Birth" value={user?.dob}             color="#8B5CF6" delay={180} />
              <InfoRow icon="home-outline"    label="Address"       value={user?.address}         color="#EF4444" delay={240} />
            </View>
          </View>
        </FadeSlide>

        {/* Government Docs */}
        <FadeSlide delay={200}>
          <View style={S.section}>
            <Text style={S.sectionTitle}>Government Documents</Text>
            <View style={S.infoCard}>
              <InfoRow icon="card-outline"     label="Aadhaar Number" value={user?.aadhar ? `XXXX-XXXX-${user.aadhar.slice(-4)}` : '—'} color="#0052CC" delay={0}   />
              <InfoRow icon="receipt-outline"  label="Ration Card"    value={user?.rationCard || 'Not Added'}                          color="#10b981" delay={60}  />
              <InfoRow icon="business-outline" label="Category/Caste" value={user?.caste}                                              color="#8B5CF6" delay={120} />
              <InfoRow icon="cash-outline"     label="Annual Income"  value={fmtIncome(user?.annualIncome)}                            color="#F59E0B" delay={180} />
            </View>
          </View>
        </FadeSlide>

        {/* Achievements */}
        <FadeSlide delay={250}>
          <View style={S.section}>
            <Text style={S.sectionTitle}>Achievements</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingBottom: 4 }}>
              <AchieveBadge icon="star-outline"             label="Registered" color="#0052CC" delay={0}   />
              <AchieveBadge icon="checkmark-circle-outline" label="Verified"   color="#10b981" delay={80}  />
              <AchieveBadge icon="document-text-outline"    label="Applied"    color="#F59E0B" delay={160} />
              <AchieveBadge icon="trophy-outline"           label="Approved"   color="#8B5CF6" delay={240} />
            </ScrollView>
          </View>
        </FadeSlide>

        {/* Settings */}
        <FadeSlide delay={300}>
          <View style={S.section}>
            <Text style={S.sectionTitle}>Settings</Text>
            <View style={S.settingsCard}>
              {[
                { icon: 'notifications-outline', label: 'Notifications',  color: '#0052CC', action: () => router.push({ pathname: '/notifications', params: { phone } }) },
                { icon: 'language-outline',      label: 'Language',       color: '#10b981', action: () => Alert.alert('Coming Soon', 'Language change feature') },
                { icon: 'shield-outline',        label: 'Privacy Policy', color: '#8B5CF6', action: () => Alert.alert('Privacy', 'jansevaPortal.gov.in/privacy') },
                { icon: 'help-circle-outline',   label: 'Help & Support', color: '#F59E0B', action: () => Alert.alert('Helpdesk', '1800-XXX-XXXX') },
                { icon: 'log-out-outline',       label: 'Logout',         color: '#EF4444', action: () => setLogoutM(true) },
              ].map((item, i) => (
                <FadeSlide key={i} delay={i * 60} direction="right">
                  <TouchableOpacity style={S.settingRow} onPress={item.action}>
                    <View style={[S.settingIcon, { backgroundColor: item.color + '18' }]}>
                      <Ionicons name={item.icon} size={18} color={item.color} />
                    </View>
                    <Text style={S.settingLbl}>{item.label}</Text>
                    <Ionicons name="chevron-forward" size={16} color="#CBD5E1" />
                  </TouchableOpacity>
                </FadeSlide>
              ))}
            </View>
          </View>
        </FadeSlide>

        <View style={{ height: 20 }} />
      </ScrollView>

      <EditModal visible={editOpen} user={user} onClose={() => setEditOpen(false)} onSave={handleSave} />

      <Modal transparent visible={logoutM} animationType="fade" onRequestClose={() => setLogoutM(false)}>
        <TouchableOpacity style={S.overlay} activeOpacity={1} onPress={() => setLogoutM(false)}>
          <View style={S.logoutCard}>
            <View style={S.logoutIcon}><Ionicons name="log-out-outline" size={36} color="#EF4444" /></View>
            <Text style={S.logoutTitle}>Logout करें?</Text>
            <Text style={S.logoutSub}>क्या आप Jan Seva Portal से logout करना चाहते हैं?</Text>
            <View style={S.logoutBtns}>
              <TouchableOpacity style={S.lgCancelBtn} onPress={() => setLogoutM(false)}>
                <Text style={S.lgCancelTxt}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={S.lgConfirmBtn} onPress={() => { setLogoutM(false); router.replace('/login'); }}>
                <Text style={S.lgConfirmTxt}>Logout</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* ✅ FIX: Pass phone to BottomNav */}
      <BottomNav active="profile" phone={phone} />
    </View>
  );
}

const S = StyleSheet.create({
  root:   { flex: 1, backgroundColor: '#F0F4FA' },
  header: { paddingTop: StatusBar.currentHeight ? StatusBar.currentHeight + 12 : 50, paddingBottom: 24, paddingHorizontal: 20, overflow: 'hidden' },
  spinRing: { position: 'absolute', width: 280, height: 280, borderRadius: 140, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)', top: -100, right: -60, borderStyle: 'dashed' },
  headerContent: { alignItems: 'center' },
  avatarWrap: { position: 'relative', marginBottom: 12 },
  avatar:     { width: 80, height: 80, borderRadius: 24, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'rgba(255,255,255,0.3)' },
  avatarInitial: { fontSize: 36, fontWeight: '900', color: '#fff' },
  avatarBadge:   { position: 'absolute', bottom: -4, right: -4, backgroundColor: '#fff', borderRadius: 10, padding: 3 },
  userName:  { color: '#fff', fontSize: 22, fontWeight: '900', marginBottom: 4 },
  userPhone: { color: 'rgba(255,255,255,0.6)', fontSize: 13, marginBottom: 14 },
  catBadge:  { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12 },
  catTxt:    { color: '#fff', fontSize: 12, fontWeight: '700' },
  catDivider:{ width: 1, height: 14, backgroundColor: 'rgba(255,255,255,0.3)' },
  headerActions: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginTop: 16 },
  editBtn:    { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 16, paddingVertical: 9, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  editBtnTxt: { color: '#fff', fontSize: 13, fontWeight: '700' },
  completionCard: { backgroundColor: '#fff', marginHorizontal: 16, marginTop: -12, borderRadius: 20, padding: 16, elevation: 6, shadowColor: '#0052CC', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.12, shadowRadius: 16, marginBottom: 16 },
  completionHdr:  { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  completionTitle:{ flex: 1, fontSize: 14, fontWeight: '700', color: '#0F172A' },
  completionPct:  { fontSize: 18, fontWeight: '900', color: '#0052CC' },
  completionBar:  { height: 8, backgroundColor: '#E2E8F0', borderRadius: 4, overflow: 'hidden' },
  completionFill: { height: 8, backgroundColor: '#0052CC', borderRadius: 4 },
  completionHint: { fontSize: 11, color: '#94A3B8', marginTop: 8 },
  section:     { marginBottom: 20 },
  sectionTitle:{ fontSize: 16, fontWeight: '800', color: '#0F172A', marginBottom: 12 },
  infoCard:   { backgroundColor: '#fff', borderRadius: 20, overflow: 'hidden', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8 },
  infoRow:    { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F8FAFC' },
  infoIcon:   { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  infoLabel:  { fontSize: 10, color: '#94A3B8', fontWeight: '600', marginBottom: 2 },
  infoValue:  { fontSize: 13, fontWeight: '700', color: '#0F172A' },
  achieveBadge: { alignItems: 'center', gap: 8, backgroundColor: '#fff', borderRadius: 16, padding: 14, borderWidth: 1.5, width: 90, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 6 },
  achieveIcon:  { width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  achieveLbl:   { fontSize: 10, fontWeight: '700', textAlign: 'center' },
  settingsCard: { backgroundColor: '#fff', borderRadius: 20, overflow: 'hidden', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8 },
  settingRow:   { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#F8FAFC' },
  settingIcon:  { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  settingLbl:   { flex: 1, fontSize: 14, fontWeight: '600', color: '#0F172A' },
  overlay:    { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  editSheet:  { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 36 },
  sheetHandle:{ width: 40, height: 4, backgroundColor: '#E2E8F0', borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  editTitle:  { fontSize: 20, fontWeight: '800', color: '#0F172A', marginBottom: 20 },
  fieldLabel: { fontSize: 12, color: '#94A3B8', fontWeight: '700', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.8 },
  field:      { borderWidth: 1.5, borderColor: '#E2E8F0', borderRadius: 14, padding: 13, fontSize: 15, color: '#0F172A', marginBottom: 16, backgroundColor: '#FAFBFF' },
  casteRow:   { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  casteChip:  { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, backgroundColor: '#F1F5F9', borderWidth: 1.5, borderColor: '#E2E8F0' },
  casteChipActive: { backgroundColor: '#0052CC', borderColor: '#0052CC' },
  casteChipTxt:    { fontSize: 13, fontWeight: '700', color: '#64748B' },
  editBtns:   { flexDirection: 'row', gap: 10, marginTop: 4 },
  cancelBtn:  { flex: 1, paddingVertical: 14, backgroundColor: '#F1F5F9', borderRadius: 14, alignItems: 'center' },
  cancelTxt:  { fontSize: 14, fontWeight: '700', color: '#334155' },
  saveBtn:    { flex: 1.5, borderRadius: 14, overflow: 'hidden' },
  saveBtnGrad:{ paddingVertical: 14, alignItems: 'center' },
  saveTxt:    { fontSize: 14, fontWeight: '800', color: '#fff' },
  logoutCard:   { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 28, alignItems: 'center', marginTop: 'auto' },
  logoutIcon:   { width: 72, height: 72, borderRadius: 22, backgroundColor: '#FEE2E2', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  logoutTitle:  { fontSize: 20, fontWeight: '800', color: '#0F172A', marginBottom: 8 },
  logoutSub:    { fontSize: 13, color: '#64748B', textAlign: 'center', marginBottom: 24, lineHeight: 20 },
  logoutBtns:   { flexDirection: 'row', gap: 12, width: '100%' },
  lgCancelBtn:  { flex: 1, paddingVertical: 14, backgroundColor: '#F1F5F9', borderRadius: 14, alignItems: 'center' },
  lgCancelTxt:  { fontSize: 14, fontWeight: '700', color: '#334155' },
  lgConfirmBtn: { flex: 1, paddingVertical: 14, backgroundColor: '#EF4444', borderRadius: 14, alignItems: 'center' },
  lgConfirmTxt: { fontSize: 14, fontWeight: '700', color: '#fff' },
});