import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Dimensions,
  Easing,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { db } from '../lib/firebaseConfig';

const { width } = Dimensions.get('window');

// ─── Eligibility engine ───────────────────────────────────────────────────────
const filterSchemesForUser = (schemes, user) => {
  if (!user) return schemes;
  return schemes.filter(s => {
    const casteOk = !s.eligibleCastes?.length || s.eligibleCastes.includes(user.caste) || s.eligibleCastes.includes('All');
    const incomeOk = !s.maxIncome || (user.annualIncome || 0) <= s.maxIncome;
    return casteOk && incomeOk;
  });
};

const isEligible = (scheme, user) => {
  if (!user) return false;
  const casteOk = !scheme.eligibleCastes?.length || scheme.eligibleCastes.includes(user.caste) || scheme.eligibleCastes.includes('All');
  const incomeOk = !scheme.maxIncome || (user.annualIncome || 0) <= scheme.maxIncome;
  return casteOk && incomeOk;
};

// ─── Demo data ────────────────────────────────────────────────────────────────
const DEMO_SCHEMES = [
  { id: '1', name: 'PM Awas Yojana',    ministry: 'Housing Ministry',  status: 'active', color: '#0D47A1', icon: 'home',     beneficiaries: '2.1 Cr', eligibleCastes: ['All'],                      maxIncome: 500000 },
  { id: '2', name: 'PM Kisan Samman',   ministry: 'Agriculture',       status: 'active', color: '#1B5E20', icon: 'leaf',     beneficiaries: '8.5 Cr', eligibleCastes: ['All'],                      maxIncome: 800000 },
  { id: '3', name: 'Ayushman Bharat',   ministry: 'Health Ministry',   status: 'active', color: '#880E4F', icon: 'medical',  beneficiaries: '5.0 Cr', eligibleCastes: ['SC','ST','OBC','EWS'],      maxIncome: 300000 },
  { id: '4', name: 'SC/ST Scholarship', ministry: 'Social Justice',    status: 'active', color: '#4527A0', icon: 'school',   beneficiaries: '1.2 Cr', eligibleCastes: ['SC','ST'],                  maxIncome: 250000 },
  { id: '5', name: 'OBC Pre-Matric',    ministry: 'Education',         status: 'active', color: '#E65100', icon: 'book',     beneficiaries: '0.8 Cr', eligibleCastes: ['OBC'],                      maxIncome: 100000 },
  { id: '6', name: 'EWS Housing',       ministry: 'Housing Ministry',  status: 'active', color: '#00695C', icon: 'business', beneficiaries: '0.5 Cr', eligibleCastes: ['EWS','General'],            maxIncome: 800000 },
];

const DEMO_SERVICES = [
  { name: 'Aaple Sarkar',  icon: 'globe-outline',    color: '#0052CC' },
  { name: 'Ration Card',   icon: 'receipt-outline',  color: '#10B981' },
  { name: 'Metro Pass',    icon: 'train-outline',    color: '#F59E0B' },
  { name: 'Water Bill',    icon: 'water-outline',    color: '#3B82F6' },
  { name: 'Property Tax',  icon: 'business-outline', color: '#8B5CF6' },
];

const CERTIFICATES = [
  { label: 'Birth',    icon: 'happy-outline',   color: '#E3F2FD', accent: '#1565C0', desc: 'Birth Certificate'    },
  { label: 'Income',   icon: 'wallet-outline',  color: '#FFF3E0', accent: '#E65100', desc: 'Income Certificate'   },
  { label: 'Domicile', icon: 'home-outline',    color: '#E8F5E9', accent: '#2E7D32', desc: 'Domicile Certificate' },
  { label: 'Caste',    icon: 'people-outline',  color: '#F3E5F5', accent: '#6A1B9A', desc: 'Caste Certificate'    },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmtIncome = n => !n ? '—' : n >= 100000 ? `₹${(n/100000).toFixed(1)}L` : `₹${n.toLocaleString('en-IN')}`;

const CASTE_COLORS = {
  General: { bg: '#EFF6FF', text: '#1D4ED8' },
  OBC:     { bg: '#FFF7ED', text: '#C2410C' },
  SC:      { bg: '#FDF4FF', text: '#7E22CE' },
  ST:      { bg: '#ECFDF5', text: '#065F46' },
  EWS:     { bg: '#FFFBEB', text: '#92400E' },
};

// ─── Animation helpers ────────────────────────────────────────────────────────
function FadeIn({ children, delay = 0, style }) {
  const op = useRef(new Animated.Value(0)).current;
  const ty = useRef(new Animated.Value(22)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(op, { toValue: 1, duration: 480, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(ty, { toValue: 0, duration: 480, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, []);
  return <Animated.View style={[{ opacity: op, transform: [{ translateY: ty }] }, style]}>{children}</Animated.View>;
}

function PulseDot({ color = '#10b981' }) {
  const sc = useRef(new Animated.Value(1)).current;
  const op = useRef(new Animated.Value(0.8)).current;
  useEffect(() => {
    Animated.loop(Animated.sequence([
      Animated.parallel([
        Animated.timing(sc, { toValue: 1.7, duration: 900, useNativeDriver: true }),
        Animated.timing(op, { toValue: 0,   duration: 900, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(sc, { toValue: 1, duration: 0, useNativeDriver: true }),
        Animated.timing(op, { toValue: 0.8, duration: 0, useNativeDriver: true }),
      ]),
    ])).start();
  }, []);
  return (
    <View style={S.pulseWrap}>
      <Animated.View style={[S.pulseRing, { borderColor: color, transform: [{ scale: sc }], opacity: op }]} />
      <View style={[S.pulseDot, { backgroundColor: color }]} />
    </View>
  );
}

function BounceDot({ delay }) {
  const y = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(Animated.sequence([
      Animated.timing(y, { toValue: -10, duration: 380, delay, useNativeDriver: true }),
      Animated.timing(y, { toValue: 0,   duration: 380,        useNativeDriver: true }),
      Animated.delay(200),
    ])).start();
  }, []);
  return <Animated.View style={[S.bounceDot, { transform: [{ translateY: y }] }]} />;
}

// ─── Scheme Card ──────────────────────────────────────────────────────────────
function SchemeCard({ scheme, index, user, onApply }) {
  const press = useRef(new Animated.Value(1)).current;
  const eligible = isEligible(scheme, user);

  return (
    <FadeIn delay={80 * index}>
      <Animated.View style={{ transform: [{ scale: press }] }}>
        <TouchableOpacity
          activeOpacity={1}
          onPressIn={() => Animated.spring(press, { toValue: 0.97, useNativeDriver: true }).start()}
          onPressOut={() => Animated.spring(press, { toValue: 1,    useNativeDriver: true }).start()}
          style={[S.schemeCard, eligible && S.schemeCardEligible]}
          onPress={() => onApply(scheme)}
        >
          {/* Left accent bar — green if eligible */}
          <View style={[S.schemeAccent, { backgroundColor: eligible ? '#10b981' : scheme.color }]} />

          {/* Icon box */}
          <View style={[S.schemeIconBox, { backgroundColor: (eligible ? '#10b981' : scheme.color) + '18' }]}>
            <Ionicons name={scheme.icon || 'star'} size={22} color={eligible ? '#10b981' : scheme.color} />
          </View>

          {/* Content */}
          <View style={S.schemeContent}>
            <Text style={S.schemeName}>{scheme.name}</Text>
            <Text style={S.schemeMinistry}>{scheme.ministry}</Text>
            <View style={S.schemeRow}>
              {eligible ? (
                <View style={S.eligBadge}>
                  <Ionicons name="checkmark-circle" size={10} color="#059669" />
                  <Text style={S.eligText}>आप Eligible हैं!</Text>
                </View>
              ) : (
                <View style={S.ineligBadge}>
                  <Ionicons name="close-circle" size={10} color="#DC2626" />
                  <Text style={S.ineligText}>Eligible नहीं</Text>
                </View>
              )}
              {scheme.beneficiaries && <Text style={S.benefText}>👥 {scheme.beneficiaries}</Text>}
            </View>
          </View>

          {/* Action button */}
          <TouchableOpacity
            style={[S.applyBtn, { backgroundColor: eligible ? '#10b981' : '#94A3B8' }]}
            onPress={() => eligible
              ? onApply(scheme)
              : Alert.alert(
                  '❌ Eligible नहीं',
                  `Required:\nCaste: ${scheme.eligibleCastes?.join(', ') || 'All'}\nMax Income: ${fmtIncome(scheme.maxIncome)}\n\nYour Profile:\nCaste: ${user?.caste || '—'} · Income: ${fmtIncome(user?.annualIncome)}`
                )
            }
          >
            <Text style={S.applyBtnTxt}>{eligible ? 'Apply' : 'Info'}</Text>
            <Ionicons name={eligible ? 'arrow-forward' : 'information-circle-outline'} size={11} color="#fff" />
          </TouchableOpacity>
        </TouchableOpacity>
      </Animated.View>
    </FadeIn>
  );
}

// ─── Apply Modal ──────────────────────────────────────────────────────────────
function ApplyModal({ visible, scheme, user, onClose, onSuccess }) {
  const [note, setNote]     = useState('');
  const [loading, setLoad]  = useState(false);
  const slide = useRef(new Animated.Value(500)).current;

  useEffect(() => {
    Animated.spring(slide, {
      toValue: visible ? 0 : 500,
      tension: 65, friction: 11, useNativeDriver: true,
    }).start();
  }, [visible]);

  const submit = async () => {
    setLoad(true);
    const trackId = `JSP${Date.now().toString().slice(-6)}`;
    try {
      await addDoc(collection(db, 'applications'), {
        schemeId: scheme?.id, schemeName: scheme?.name,
        userPhone: user?.phone, userName: user?.name,
        caste: user?.caste, annualIncome: user?.annualIncome,
        note: note.trim(), trackingId: trackId,
        status: 'submitted', appliedAt: serverTimestamp(),
      });
    } catch { /* offline / demo — still show success */ }
    setNote('');
    setLoad(false);
    onSuccess(trackId);
  };

  if (!scheme) return null;
  const cc = CASTE_COLORS[user?.caste] || { bg: '#F1F5F9', text: '#334155' };

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={S.overlay} activeOpacity={1} onPress={onClose}>
        <Animated.View style={[S.sheet, { transform: [{ translateY: slide }] }]}>
          <View style={S.sheetHandle} />

          <View style={S.sheetRow}>
            <View style={[S.sheetIcon, { backgroundColor: '#10b98118' }]}>
              <Ionicons name={scheme.icon || 'star'} size={28} color="#10b981" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={S.sheetTitle}>{scheme.name}</Text>
              <Text style={S.sheetSub}>{scheme.ministry}</Text>
            </View>
            <View style={S.eligBadgeLg}>
              <Ionicons name="checkmark-circle" size={13} color="#059669" />
              <Text style={S.eligBadgeLgTxt}>Eligible</Text>
            </View>
          </View>

          <View style={S.applyUserBox}>
            <Text style={S.applyUserLabel}>Applying as</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
              <Text style={S.applyName}>{user?.name}</Text>
              <View style={[S.tag, { backgroundColor: cc.bg }]}>
                <Text style={[S.tagTxt, { color: cc.text }]}>{user?.caste}</Text>
              </View>
              <View style={[S.tag, { backgroundColor: '#ECFDF5' }]}>
                <Text style={[S.tagTxt, { color: '#065F46' }]}>{fmtIncome(user?.annualIncome)}</Text>
              </View>
            </View>
          </View>

          <Text style={S.noteLabel}>Additional Note (Optional)</Text>
          <TextInput
            style={S.noteInput}
            placeholder="कोई अतिरिक्त जानकारी..."
            placeholderTextColor="#CBD5E1"
            value={note}
            onChangeText={setNote}
            multiline numberOfLines={3}
          />

          <TouchableOpacity style={[S.submitBtn, loading && { opacity: 0.7 }]} onPress={submit} disabled={loading}>
            <LinearGradient colors={['#10b981','#059669']} start={{x:0,y:0}} end={{x:1,y:0}} style={S.submitGrad}>
              <Ionicons name={loading ? 'hourglass-outline' : 'checkmark-circle-outline'} size={20} color="#fff" />
              <Text style={S.submitTxt}>{loading ? 'Submit हो रहा है...' : 'आवेदन Submit करें'}</Text>
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      </TouchableOpacity>
    </Modal>
  );
}

// ─── My Applications Modal ────────────────────────────────────────────────────
function MyAppsModal({ visible, user, onClose }) {
  const [apps, setApps]       = useState([]);
  const [loading, setLoad]    = useState(true);

  useEffect(() => {
    if (!visible || !user?.phone) return;
    setLoad(true);
    getDocs(query(collection(db, 'applications'), where('userPhone', '==', user.phone)))
      .then(snap => { setApps(snap.docs.map(d => ({ id: d.id, ...d.data() }))); setLoad(false); })
      .catch(() => setLoad(false));
  }, [visible]);

  const STATUS_COLOR = { submitted: '#F59E0B', approved: '#10b981', rejected: '#EF4444', pending: '#64748B' };

  return (
    <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={S.fullModal}>
        <View style={S.fullHdr}>
          <TouchableOpacity onPress={onClose} style={S.backBtn}>
            <Ionicons name="arrow-back" size={20} color="#0F172A" />
          </TouchableOpacity>
          <Text style={S.fullTitle}>My Applications</Text>
          <View style={{ width: 36 }} />
        </View>
        {loading ? (
          <View style={S.center}><BounceDot delay={0} /><BounceDot delay={160} /><BounceDot delay={320} /></View>
        ) : apps.length === 0 ? (
          <View style={S.center}>
            <Ionicons name="document-text-outline" size={52} color="#CBD5E1" />
            <Text style={S.emptyTxt}>कोई आवेदन नहीं मिला</Text>
            <Text style={{ fontSize: 12, color: '#94A3B8', marginTop: 4 }}>अभी apply करें और यहाँ track करें</Text>
          </View>
        ) : (
          <ScrollView contentContainerStyle={{ padding: 16 }}>
            {apps.map((app, i) => (
              <FadeIn key={app.id} delay={i * 80}>
                <View style={S.appCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={S.appName}>{app.schemeName}</Text>
                    <Text style={S.appId}>Tracking ID: {app.trackingId}</Text>
                    <Text style={S.appDate}>{app.appliedAt?.toDate?.()?.toLocaleDateString('hi-IN') || 'Applied'}</Text>
                  </View>
                  <View style={[S.statusBadge, { backgroundColor: (STATUS_COLOR[app.status] || '#64748B') + '20' }]}>
                    <Text style={[S.statusTxt, { color: STATUS_COLOR[app.status] || '#64748B' }]}>
                      {(app.status || 'submitted').toUpperCase()}
                    </Text>
                  </View>
                </View>
              </FadeIn>
            ))}
          </ScrollView>
        )}
      </View>
    </Modal>
  );
}

// ─── Track Modal ──────────────────────────────────────────────────────────────
function TrackModal({ visible, onClose }) {
  const [id, setId]         = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoad]  = useState(false);

  const doTrack = async () => {
    if (!id.trim()) return;
    setLoad(true);
    try {
      const snap = await getDocs(query(collection(db, 'applications'), where('trackingId', '==', id.trim().toUpperCase())));
      setResult(snap.empty ? { found: false } : { found: true, ...snap.docs[0].data() });
    } catch { setResult({ found: false }); }
    setLoad(false);
  };

  return (
    <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={S.fullModal}>
        <View style={S.fullHdr}>
          <TouchableOpacity onPress={onClose} style={S.backBtn}><Ionicons name="arrow-back" size={20} color="#0F172A" /></TouchableOpacity>
          <Text style={S.fullTitle}>Track Application</Text>
          <View style={{ width: 36 }} />
        </View>
        <View style={{ padding: 20 }}>
          <Text style={S.inputLabel}>Tracking ID दर्ज करें</Text>
          <View style={S.trackRow}>
            <TextInput
              style={S.trackInput}
              placeholder="JSP######"
              placeholderTextColor="#CBD5E1"
              value={id}
              onChangeText={t => { setId(t.toUpperCase()); setResult(null); }}
              autoCapitalize="characters"
            />
            <TouchableOpacity style={S.trackSearchBtn} onPress={doTrack} disabled={loading}>
              <Ionicons name={loading ? 'hourglass-outline' : 'search'} size={20} color="#fff" />
            </TouchableOpacity>
          </View>

          {result && (
            <FadeIn>
              {result.found ? (
                <View style={S.resultBox}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                    <Ionicons name="checkmark-circle" size={22} color="#10b981" />
                    <Text style={S.resultTitle}>{result.schemeName}</Text>
                  </View>
                  {[['Applicant', result.userName], ['Tracking ID', result.trackingId], ['Status', (result.status || '').toUpperCase()]].map(([k, v]) => (
                    <View key={k} style={S.resultRow}>
                      <Text style={S.resultKey}>{k}</Text>
                      <Text style={S.resultVal}>{v}</Text>
                    </View>
                  ))}
                </View>
              ) : (
                <View style={[S.resultBox, { alignItems: 'center', paddingVertical: 28 }]}>
                  <Ionicons name="search-outline" size={40} color="#CBD5E1" />
                  <Text style={[S.emptyTxt, { marginTop: 8 }]}>Application नहीं मिली</Text>
                  <Text style={{ fontSize: 12, color: '#94A3B8', marginTop: 4 }}>Tracking ID check करें</Text>
                </View>
              )}
            </FadeIn>
          )}
        </View>
      </View>
    </Modal>
  );
}

// ─── Helpdesk Modal ───────────────────────────────────────────────────────────
function HelpdeskModal({ visible, onClose }) {
  const [msg, setMsg]   = useState('');
  const [sent, setSent] = useState(false);

  const send = async () => {
    if (!msg.trim()) return;
    try { await addDoc(collection(db, 'helpdesk'), { message: msg.trim(), createdAt: serverTimestamp() }); } catch {}
    setSent(true); setMsg('');
    setTimeout(() => { setSent(false); onClose(); }, 1800);
  };

  return (
    <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={S.fullModal}>
        <View style={S.fullHdr}>
          <TouchableOpacity onPress={onClose} style={S.backBtn}><Ionicons name="arrow-back" size={20} color="#0F172A" /></TouchableOpacity>
          <Text style={S.fullTitle}>Helpdesk</Text>
          <View style={{ width: 36 }} />
        </View>
        <View style={{ padding: 20 }}>
          {[
            { icon: 'call-outline',  label: 'Toll Free', value: '1800-XXX-XXXX',       color: '#10b981' },
            { icon: 'mail-outline',  label: 'Email',     value: 'help@janseva.gov.in', color: '#0052CC' },
            { icon: 'time-outline',  label: 'Hours',     value: 'Mon–Sat, 9AM–6PM',   color: '#F59E0B' },
          ].map((r, i) => (
            <View key={i} style={S.hdRow}>
              <View style={[S.hdIcon, { backgroundColor: r.color + '18' }]}>
                <Ionicons name={r.icon} size={20} color={r.color} />
              </View>
              <View>
                <Text style={S.hdLabel}>{r.label}</Text>
                <Text style={S.hdValue}>{r.value}</Text>
              </View>
            </View>
          ))}

          <Text style={[S.inputLabel, { marginTop: 20 }]}>Message भेजें</Text>
          <TextInput
            style={[S.noteInput, { height: 100 }]}
            placeholder="अपनी समस्या लिखें..."
            placeholderTextColor="#CBD5E1"
            value={msg} onChangeText={setMsg} multiline
          />
          <TouchableOpacity style={[S.submitBtn, { marginTop: 12 }]} onPress={send}>
            <LinearGradient
              colors={sent ? ['#10b981','#059669'] : ['#0052CC','#0066FF']}
              start={{x:0,y:0}} end={{x:1,y:0}} style={S.submitGrad}
            >
              <Ionicons name={sent ? 'checkmark-circle' : 'send-outline'} size={18} color="#fff" />
              <Text style={S.submitTxt}>{sent ? 'Message भेज दिया!' : 'Send करें'}</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

// ─── Certificate Modal ────────────────────────────────────────────────────────
function CertModal({ visible, cert, user, onClose }) {
  const [done, setDone] = useState(false);

  const apply = async () => {
    try {
      await addDoc(collection(db, 'certificates'), {
        type: cert?.label, userPhone: user?.phone,
        userName: user?.name, status: 'processing', appliedAt: serverTimestamp(),
      });
    } catch {}
    setDone(true);
    setTimeout(() => { setDone(false); onClose(); }, 1800);
  };

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={S.overlay} activeOpacity={1} onPress={onClose}>
        <View style={[S.sheet, { alignItems: 'center' }]}>
          <View style={S.sheetHandle} />
          <View style={[S.certIconBig, { backgroundColor: cert?.color }]}>
            <Ionicons name={cert?.icon || 'document'} size={36} color={cert?.accent} />
          </View>
          <Text style={S.sheetTitle}>{cert?.desc}</Text>
          <Text style={[S.sheetSub, { textAlign: 'center', marginBottom: 16 }]}>Apply for {cert?.label} Certificate</Text>

          <View style={[S.applyUserBox, { width: '100%' }]}>
            {[['Name', user?.name], ['Phone', user?.phone], ['District', 'Nagpur']].map(([k, v]) => (
              <View key={k} style={S.resultRow}>
                <Text style={S.resultKey}>{k}</Text>
                <Text style={S.resultVal}>{v}</Text>
              </View>
            ))}
          </View>

          <TouchableOpacity style={[S.submitBtn, { width: '100%', marginTop: 8 }]} onPress={apply}>
            <LinearGradient
              colors={done ? ['#10b981','#059669'] : [cert?.accent || '#0052CC', cert?.accent || '#0052CC']}
              start={{x:0,y:0}} end={{x:1,y:0}} style={S.submitGrad}
            >
              <Ionicons name={done ? 'checkmark-circle' : 'download-outline'} size={18} color="#fff" />
              <Text style={S.submitTxt}>{done ? 'Request भेज दी!' : 'Certificate Apply करें'}</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

// ─── Logout Confirm ───────────────────────────────────────────────────────────
function LogoutModal({ visible, onConfirm, onCancel }) {
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onCancel}>
      <TouchableOpacity style={S.overlay} activeOpacity={1} onPress={onCancel}>
        <View style={[S.sheet, { alignItems: 'center', paddingBottom: 36 }]}>
          <View style={S.sheetHandle} />
          <View style={S.logoutIcon}>
            <Ionicons name="log-out-outline" size={36} color="#EF4444" />
          </View>
          <Text style={S.sheetTitle}>Logout करें?</Text>
          <Text style={[S.sheetSub, { textAlign: 'center', marginBottom: 28 }]}>
            क्या आप Jan Seva Portal से logout करना चाहते हैं?
          </Text>
          <View style={S.logoutBtns}>
            <TouchableOpacity style={S.cancelBtn} onPress={onCancel}>
              <Text style={S.cancelTxt}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={S.confirmBtn} onPress={onConfirm}>
              <Text style={S.confirmTxt}>Logout</Text>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

// ─── MAIN DASHBOARD ───────────────────────────────────────────────────────────
export default function Dashboard({ route }) {
  const router = useRouter();
  const phone  = route?.params?.phone || '9876543210';

  const [user,       setUser]       = useState(null);
  const [allSchemes, setAll]        = useState([]);
  const [filtered,   setFiltered]   = useState([]);
  const [services,   setServices]   = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [showAll,    setShowAll]    = useState(false);
  const [activeTab,  setActiveTab]  = useState('home');

  // Modal states
  const [applyM,   setApplyM]   = useState({ open: false, scheme: null });
  const [myAppsM,  setMyAppsM]  = useState(false);
  const [trackM,   setTrackM]   = useState(false);
  const [helpM,    setHelpM]    = useState(false);
  const [certM,    setCertM]    = useState({ open: false, cert: null });
  const [logoutM,  setLogoutM]  = useState(false);

  useEffect(() => { loadData(); }, [phone]);

  useEffect(() => {
    if (user) setFiltered(filterSchemesForUser(allSchemes, user));
    else      setFiltered(allSchemes);
  }, [user, allSchemes]);

  // ── Firebase loaders ──────────────────────────────────────────────────────
  const loadData = async () => {
    try {
      setLoading(true);
      const snap = await getDoc(doc(db, 'users', phone));
      const u = snap.exists() ? { ...snap.data(), phone } : null;
      setUser(u);
      loadSchemes(u);
      loadServices();
    } catch {
      setUser(null);
      setAll(DEMO_SCHEMES);
      setServices(DEMO_SERVICES);
      setLoading(false);
    }
  };

  const loadSchemes = (u) => {
    const q = query(collection(db, 'schemes'), where('status', '==', 'active'));
    onSnapshot(q,
      snap => {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        const src  = list.length ? list : DEMO_SCHEMES;
        setAll(src);
        setFiltered(filterSchemesForUser(src, u));
        setLoading(false);
      },
      () => {
        setAll(DEMO_SCHEMES);
        setFiltered(filterSchemesForUser(DEMO_SCHEMES, u));
        setLoading(false);
      }
    );
  };

  const loadServices = async () => {
    try {
      const snap = await getDocs(query(collection(db, 'services'), where('district', '==', 'Nagpur')));
      const list = snap.docs.map(d => d.data());
      setServices(list.length ? list : DEMO_SERVICES);
    } catch { setServices(DEMO_SERVICES); }
  };

  // ── Handlers ─────────────────────────────────────────────────────────────
  const onApplySuccess = (trackId) => {
    setApplyM({ open: false, scheme: null });
    Alert.alert(
      '✅ आवेदन सफल!',
      `आवेदन submit हो गया!\n\nTracking ID: ${trackId}`,
      [{ text: 'Track करें', onPress: () => setTrackM(true) }, { text: 'OK' }]
    );
  };

  const handleQuickAction = (key) => {
    if (key === 'new')    { filtered.length ? setApplyM({ open: true, scheme: filtered[0] }) : Alert.alert('ℹ️', 'आपके profile के लिए कोई eligible scheme नहीं है।'); }
    if (key === 'myapps') setMyAppsM(true);
    if (key === 'track')  setTrackM(true);
    if (key === 'help')   setHelpM(true);
  };

  const doLogout = () => { setLogoutM(false); router.replace('/login'); };

  const displaySchemes = showAll ? allSchemes : filtered;
  const cc = CASTE_COLORS[user?.caste] || { bg: '#F1F5F9', text: '#334155' };

  // ── Loading screen ────────────────────────────────────────────────────────
  if (loading) return (
    <View style={S.loadScreen}>
      <StatusBar barStyle="light-content" backgroundColor="#0A1628" />
      <LinearGradient colors={['#0A1628','#0D2144','#0052CC']} style={StyleSheet.absoluteFill} />
      <View style={S.loadLogo}><Ionicons name="globe" size={52} color="#fff" /></View>
      <Text style={S.loadTitle}>Jan Seva Portal</Text>
      <Text style={S.loadSub}>आपकी योजनाएं लोड हो रही हैं...</Text>
      <View style={{ flexDirection:'row', gap:10 }}>{[0,1,2].map(i=><BounceDot key={i} delay={i*160}/>)}</View>
    </View>
  );

  return (
    <View style={S.root}>
      <StatusBar barStyle="light-content" backgroundColor="#0A1628" />

      {/* ── HEADER ── */}
      <LinearGradient colors={['#0A1628','#0D2144','#0052CC']} start={{x:0,y:0}} end={{x:1,y:1}} style={S.header}>
        <View style={S.hCircle1}/><View style={S.hCircle2}/>

        <View style={S.hRow}>
          <TouchableOpacity style={S.menuBtn}>
            <Ionicons name="menu" size={22} color="#fff" />
          </TouchableOpacity>
          <View style={{ flex:1, marginLeft:12 }}>
            <Text style={S.hTitle}>Jan Seva Portal</Text>
            <Text style={S.hSub}>Government of India · Nagpur</Text>
          </View>
          {/* Notification bell */}
          <TouchableOpacity style={S.iconBtn} onPress={() => setMyAppsM(true)}>
            <Ionicons name="notifications-outline" size={20} color="#fff" />
            <View style={S.notifDot} />
          </TouchableOpacity>
          {/* Logout button — visible in header */}
          <TouchableOpacity style={[S.iconBtn, { backgroundColor:'rgba(239,68,68,0.25)', marginLeft:8 }]} onPress={() => setLogoutM(true)}>
            <Ionicons name="log-out-outline" size={18} color="#FCA5A5" />
          </TouchableOpacity>
        </View>

        {/* Greeting + avatar */}
        <View style={S.greetRow}>
          <View style={S.greetAvatar}>
            <Text style={S.greetInitial}>{(user?.name||'U')[0].toUpperCase()}</Text>
          </View>
          <View style={{ flex:1, marginLeft:12 }}>
            <Text style={S.greetHi}>नमस्ते, {user?.name?.split(' ')[0] || 'Citizen'} 👋</Text>
            <Text style={S.greetSub}>+91 {user?.phone || phone}</Text>
          </View>
          <PulseDot color="#10b981" />
        </View>

        {/* Stats */}
        <View style={S.statsRow}>
          {[
            { icon:'checkmark-circle-outline', val: filtered.length, lbl:'Eligible' },
            { icon:'people-outline',           val: user?.caste||'—', lbl:'Category' },
            { icon:'cash-outline',             val: fmtIncome(user?.annualIncome), lbl:'Income' },
          ].map((st,i) => (
            <View key={i} style={[S.statCell, i<2 && S.statBorder]}>
              <Ionicons name={st.icon} size={13} color="rgba(255,255,255,0.65)" />
              <Text style={S.statVal}>{st.val}</Text>
              <Text style={S.statLbl}>{st.lbl}</Text>
            </View>
          ))}
        </View>
      </LinearGradient>

      {/* ── SCROLL ── */}
      <ScrollView style={S.scroll} contentContainerStyle={S.scrollCont} showsVerticalScrollIndicator={false}>

        {/* Profile Card */}
        <FadeIn delay={0}>
          <View style={S.profileCard}>
            <View style={S.profileAvatar}>
              <Text style={S.profileInitial}>{(user?.name||'U')[0].toUpperCase()}</Text>
            </View>
            <View style={{ flex:1, marginLeft:14 }}>
              <Text style={S.profileName}>{user?.name || 'Citizen'}</Text>
              <Text style={S.profilePhone}>📞 +91-{user?.phone || phone}</Text>
              <View style={{ flexDirection:'row', gap:6, marginTop:6 }}>
                <View style={[S.tag, { backgroundColor: cc.bg }]}>
                  <Text style={[S.tagTxt, { color: cc.text }]}>{user?.caste||'—'}</Text>
                </View>
                <View style={[S.tag, { backgroundColor:'#ECFDF5' }]}>
                  <Text style={[S.tagTxt, { color:'#065F46' }]}>{fmtIncome(user?.annualIncome)}</Text>
                </View>
              </View>
            </View>
            <PulseDot color="#10b981" />
          </View>
        </FadeIn>

        {/* Search */}
        <FadeIn delay={60}>
          <TouchableOpacity style={S.searchBar}>
            <View style={{ flexDirection:'row', alignItems:'center', gap:10 }}>
              <Ionicons name="search" size={18} color="#0052CC" />
              <Text style={S.searchPH}>Search schemes, services...</Text>
            </View>
            <View style={S.searchMic}><Ionicons name="mic" size={15} color="#0052CC" /></View>
          </TouchableOpacity>
        </FadeIn>

        {/* Eligibility Banner */}
        <FadeIn delay={100}>
          <TouchableOpacity activeOpacity={0.9} onPress={() => setShowAll(false)}>
            <LinearGradient colors={['#0052CC','#0066FF','#338FFF']} start={{x:0,y:0}} end={{x:1,y:1}} style={S.banner}>
              <View style={S.bDecor1}/><View style={S.bDecor2}/>
              <View style={{ flex:1 }}>
                <View style={S.bBadge}><Text style={S.bBadgeTxt}>PERSONALISED</Text></View>
                <Text style={S.bTitle}>Schemes for You</Text>
                <Text style={S.bDesc}>{filtered.length} schemes eligible · {user?.caste} · {fmtIncome(user?.annualIncome)}</Text>
              </View>
              <View style={S.bArrow}><Ionicons name="arrow-forward" size={18} color="#0052CC" /></View>
            </LinearGradient>
          </TouchableOpacity>
        </FadeIn>

        {/* Services */}
        <FadeIn delay={140}>
          <View style={S.section}>
            <View style={S.secHdr}>
              <View>
                <Text style={S.secTitle}>Services · Nagpur</Text>
                <Text style={S.secSub}>{services.length} available</Text>
              </View>
              <TouchableOpacity style={S.seeAllRow} onPress={() => Alert.alert('Services', 'All Nagpur services coming soon!')}>
                <Text style={S.seeAll}>See All</Text>
                <Ionicons name="chevron-forward" size={13} color="#0052CC" />
              </TouchableOpacity>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop:12 }}>
              {services.map((svc,i) => (
                <TouchableOpacity key={i} style={S.svcChip}
                  onPress={() => Alert.alert(svc.name, `${svc.name} — Nagpur\nयह feature जल्द उपलब्ध होगा।`)}>
                  <LinearGradient colors={[svc.color||'#0052CC', (svc.color||'#0052CC')+'BB']} style={S.svcIcon}>
                    <Ionicons name={svc.icon||'document-text-outline'} size={20} color="#fff" />
                  </LinearGradient>
                  <Text style={S.svcLbl} numberOfLines={2}>{svc.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </FadeIn>

        {/* Certificates */}
        <FadeIn delay={175}>
          <View style={S.section}>
            <View style={S.secHdr}>
              <View>
                <Text style={S.secTitle}>Quick Certificates</Text>
                <Text style={S.secSub}>Apply in minutes</Text>
              </View>
            </View>
            <View style={S.certGrid}>
              {CERTIFICATES.map((c,i) => (
                <TouchableOpacity key={i} style={S.certCard} activeOpacity={0.8}
                  onPress={() => setCertM({ open:true, cert:c })}>
                  <View style={[S.certIcon, { backgroundColor:c.color }]}>
                    <Ionicons name={c.icon} size={24} color={c.accent} />
                  </View>
                  <Text style={S.certLbl}>{c.label}</Text>
                  <Text style={S.certSub}>Certificate</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </FadeIn>

        {/* Schemes */}
        <FadeIn delay={210}>
          <View style={S.section}>
            <View style={S.secHdr}>
              <View>
                <Text style={S.secTitle}>{showAll ? 'All Schemes' : 'Recommended Schemes'}</Text>
                <Text style={S.secSub}>
                  {user ? `${displaySchemes.length} schemes · ${user.caste} · ${fmtIncome(user.annualIncome)}` : `${displaySchemes.length} schemes`}
                </Text>
              </View>
              <TouchableOpacity style={S.seeAllRow} onPress={() => setShowAll(v => !v)}>
                <Text style={S.seeAll}>{showAll ? `Eligible (${filtered.length})` : `All (${allSchemes.length})`}</Text>
                <Ionicons name="options-outline" size={13} color="#0052CC" />
              </TouchableOpacity>
            </View>

            {/* Filter pills */}
            {user && !showAll && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop:10, marginBottom:4 }}>
                {[
                  { icon:'people', txt: user.caste },
                  { icon:'cash',   txt: fmtIncome(user.annualIncome) },
                  ...(user.subCaste ? [{ icon:'person', txt: user.subCaste }] : []),
                ].map((p,i) => (
                  <View key={i} style={S.pill}>
                    <Ionicons name={p.icon} size={11} color="#0052CC" />
                    <Text style={S.pillTxt}>{p.txt}</Text>
                  </View>
                ))}
                <View style={[S.pill, { backgroundColor:'#ECFDF5', borderColor:'#6EE7B7' }]}>
                  <Ionicons name="checkmark-circle" size={11} color="#10b981" />
                  <Text style={[S.pillTxt, { color:'#059669' }]}>{filtered.length} Eligible</Text>
                </View>
              </ScrollView>
            )}

            <View style={{ marginTop:12 }}>
              {displaySchemes.length === 0 ? (
                <View style={S.emptyBox}>
                  <Ionicons name="search" size={36} color="#CBD5E1" />
                  <Text style={S.emptyTxt}>No schemes match your profile</Text>
                </View>
              ) : (
                displaySchemes.map((sc,i) => (
                  <SchemeCard key={sc.id} scheme={sc} index={i} user={user}
                    onApply={scheme => setApplyM({ open:true, scheme })} />
                ))
              )}
            </View>
          </View>
        </FadeIn>

        {/* Quick Actions */}
        <FadeIn delay={250}>
          <View style={[S.section, { marginBottom:100 }]}>
            <Text style={S.secTitle}>Quick Actions</Text>
            <Text style={[S.secSub, { marginBottom:14 }]}>Manage your applications</Text>
            <View style={S.quickGrid}>
              {[
                { label:'New Application', icon:'add-circle-outline',    color:'#0052CC', bg:'#EFF6FF', key:'new'    },
                { label:'My Applications', icon:'document-text-outline', color:'#10b981', bg:'#ECFDF5', key:'myapps' },
                { label:'Track Status',   icon:'location-outline',      color:'#F59E0B', bg:'#FFFBEB', key:'track'  },
                { label:'Helpdesk',       icon:'headset-outline',        color:'#8B5CF6', bg:'#F5F3FF', key:'help'   },
              ].map(a => (
                <TouchableOpacity key={a.key} style={[S.quickCard, { backgroundColor:a.bg }]} onPress={() => handleQuickAction(a.key)}>
                  <View style={[S.quickIcon, { backgroundColor:a.color+'20' }]}>
                    <Ionicons name={a.icon} size={26} color={a.color} />
                  </View>
                  <Text style={[S.quickLbl, { color:a.color }]}>{a.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </FadeIn>
      </ScrollView>

      {/* ── BOTTOM NAV ── */}
      <View style={S.nav}>
        {[
          { key:'home',    icon:'home',     label:'Home',    action:() => setActiveTab('home') },
          { key:'schemes', icon:'grid',     label:'Schemes', action:() => { setActiveTab('schemes'); setShowAll(true); } },
          { key:'apply',   icon:'add-circle', label:'Apply', fab:true, action:() => handleQuickAction('new') },
          { key:'track',   icon:'location', label:'Track',   action:() => { setActiveTab('track'); setTrackM(true); } },
          { key:'profile', icon:'person',   label:'Profile', action:() => { setActiveTab('profile'); setMyAppsM(true); } },
        ].map(tab => tab.fab ? (
          <TouchableOpacity key={tab.key} onPress={tab.action} style={S.fabWrap}>
            <LinearGradient colors={['#10b981','#059669']} style={S.fab}>
              <Ionicons name={tab.icon} size={28} color="#fff" />
            </LinearGradient>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity key={tab.key} onPress={tab.action} style={S.navItem}>
            <Ionicons
              name={activeTab===tab.key ? tab.icon : tab.icon+'-outline'}
              size={22}
              color={activeTab===tab.key ? '#0052CC' : '#94a3b8'}
            />
            <Text style={[S.navLbl, { color:activeTab===tab.key ? '#0052CC' : '#94a3b8' }]}>{tab.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ── ALL MODALS ── */}
      <ApplyModal
        visible={applyM.open} scheme={applyM.scheme} user={user}
        onClose={() => setApplyM({ open:false, scheme:null })}
        onSuccess={onApplySuccess}
      />
      <MyAppsModal   visible={myAppsM} user={user}    onClose={() => setMyAppsM(false)} />
      <TrackModal    visible={trackM}                  onClose={() => setTrackM(false)} />
      <HelpdeskModal visible={helpM}                   onClose={() => setHelpM(false)} />
      <CertModal     visible={certM.open} cert={certM.cert} user={user} onClose={() => setCertM({ open:false, cert:null })} />
      <LogoutModal   visible={logoutM}   onConfirm={doLogout}           onCancel={() => setLogoutM(false)} />
    </View>
  );
}

// ─── STYLES ───────────────────────────────────────────────────────────────────
const S = StyleSheet.create({
  root: { flex:1, backgroundColor:'#F0F4FA' },

  // Loading
  loadScreen: { flex:1, alignItems:'center', justifyContent:'center' },
  loadLogo: { width:90, height:90, borderRadius:26, backgroundColor:'rgba(255,255,255,0.12)', alignItems:'center', justifyContent:'center', marginBottom:18, borderWidth:1.5, borderColor:'rgba(255,255,255,0.25)' },
  loadTitle: { fontSize:24, fontWeight:'800', color:'#fff' },
  loadSub: { fontSize:13, color:'rgba(255,255,255,0.6)', marginTop:6, marginBottom:28 },
  bounceDot: { width:10, height:10, borderRadius:5, backgroundColor:'#fff', opacity:0.8 },

  // Header
  header: { paddingTop: StatusBar.currentHeight ? StatusBar.currentHeight+12 : 54, paddingBottom:22, paddingHorizontal:20, overflow:'hidden' },
  hCircle1: { position:'absolute', width:220, height:220, borderRadius:110, backgroundColor:'rgba(255,255,255,0.04)', top:-60, right:-60 },
  hCircle2: { position:'absolute', width:140, height:140, borderRadius:70,  backgroundColor:'rgba(255,255,255,0.05)', bottom:-40, left:-20 },
  hRow:  { flexDirection:'row', alignItems:'center' },
  menuBtn: { width:38, height:38, borderRadius:12, backgroundColor:'rgba(255,255,255,0.12)', alignItems:'center', justifyContent:'center' },
  hTitle: { color:'#fff', fontSize:17, fontWeight:'800', letterSpacing:0.2 },
  hSub:   { color:'rgba(255,255,255,0.55)', fontSize:10, marginTop:1 },
  iconBtn: { width:36, height:36, borderRadius:10, backgroundColor:'rgba(255,255,255,0.12)', alignItems:'center', justifyContent:'center' },
  notifDot: { position:'absolute', top:7, right:7, width:8, height:8, borderRadius:4, backgroundColor:'#EF4444', borderWidth:1.5, borderColor:'#0A1628' },
  greetRow: { flexDirection:'row', alignItems:'center', marginTop:18, marginBottom:16 },
  greetAvatar: { width:44, height:44, borderRadius:14, backgroundColor:'rgba(255,255,255,0.15)', alignItems:'center', justifyContent:'center', borderWidth:1.5, borderColor:'rgba(255,255,255,0.25)' },
  greetInitial: { fontSize:20, fontWeight:'900', color:'#fff' },
  greetHi:  { color:'#fff', fontSize:17, fontWeight:'800' },
  greetSub: { color:'rgba(255,255,255,0.6)', fontSize:11, marginTop:2 },
  statsRow: { flexDirection:'row', backgroundColor:'rgba(255,255,255,0.1)', borderRadius:14, paddingVertical:11, borderWidth:1, borderColor:'rgba(255,255,255,0.14)' },
  statCell: { flex:1, alignItems:'center', gap:2 },
  statBorder: { borderRightWidth:1, borderRightColor:'rgba(255,255,255,0.18)' },
  statVal: { color:'#fff', fontSize:14, fontWeight:'800' },
  statLbl: { color:'rgba(255,255,255,0.55)', fontSize:9 },

  // Pulse
  pulseWrap: { width:20, height:20, alignItems:'center', justifyContent:'center' },
  pulseRing: { position:'absolute', width:18, height:18, borderRadius:9, borderWidth:2 },
  pulseDot:  { width:9, height:9, borderRadius:4.5 },

  // Scroll
  scroll: { flex:1 },
  scrollCont: { paddingHorizontal:14, paddingTop:14 },

  // Profile card
  profileCard: { flexDirection:'row', alignItems:'center', backgroundColor:'#fff', borderRadius:20, padding:16, marginBottom:12, shadowColor:'#0052CC', shadowOffset:{width:0,height:4}, shadowOpacity:0.07, shadowRadius:14, elevation:4 },
  profileAvatar: { width:52, height:52, borderRadius:16, backgroundColor:'#EFF6FF', alignItems:'center', justifyContent:'center', borderWidth:2, borderColor:'#BFDBFE' },
  profileInitial: { fontSize:24, fontWeight:'900', color:'#0052CC' },
  profileName:  { fontSize:16, fontWeight:'800', color:'#0F172A' },
  profilePhone: { fontSize:12, color:'#64748B', marginTop:2 },

  // Search
  searchBar: { flexDirection:'row', alignItems:'center', justifyContent:'space-between', backgroundColor:'#fff', borderRadius:14, paddingHorizontal:14, paddingVertical:12, marginBottom:12, shadowColor:'#0052CC', shadowOffset:{width:0,height:3}, shadowOpacity:0.06, shadowRadius:10, elevation:3 },
  searchPH: { color:'#94A3B8', fontSize:14 },
  searchMic: { backgroundColor:'#EFF6FF', padding:7, borderRadius:9 },

  // Banner
  banner: { borderRadius:18, padding:18, flexDirection:'row', alignItems:'center', marginBottom:18, overflow:'hidden' },
  bDecor1: { position:'absolute', width:130, height:130, borderRadius:65, backgroundColor:'rgba(255,255,255,0.07)', right:-30, top:-35 },
  bDecor2: { position:'absolute', width:80,  height:80,  borderRadius:40, backgroundColor:'rgba(255,255,255,0.05)', right:65, bottom:-30 },
  bBadge:  { alignSelf:'flex-start', backgroundColor:'#10b981', paddingHorizontal:7, paddingVertical:3, borderRadius:5, marginBottom:7 },
  bBadgeTxt: { color:'#fff', fontSize:9, fontWeight:'800', letterSpacing:1 },
  bTitle: { color:'#fff', fontSize:16, fontWeight:'800' },
  bDesc:  { color:'rgba(255,255,255,0.75)', fontSize:11, marginTop:3, lineHeight:16 },
  bArrow: { width:40, height:40, borderRadius:11, backgroundColor:'#fff', alignItems:'center', justifyContent:'center', marginLeft:14 },

  // Section
  section: { marginBottom:22 },
  secHdr: { flexDirection:'row', justifyContent:'space-between', alignItems:'flex-end' },
  secTitle: { fontSize:16, fontWeight:'800', color:'#0F172A' },
  secSub:   { fontSize:11, color:'#94A3B8', marginTop:2 },
  seeAllRow: { flexDirection:'row', alignItems:'center', gap:3 },
  seeAll: { fontSize:12, color:'#0052CC', fontWeight:'700' },

  // Services
  svcChip: { alignItems:'center', marginRight:14, width:68 },
  svcIcon: { width:50, height:50, borderRadius:15, alignItems:'center', justifyContent:'center', marginBottom:6 },
  svcLbl:  { fontSize:10, color:'#334155', textAlign:'center', fontWeight:'600', lineHeight:14 },

  // Certificates
  certGrid: { flexDirection:'row', gap:10, marginTop:12 },
  certCard: { flex:1, backgroundColor:'#fff', borderRadius:14, padding:12, alignItems:'center', shadowColor:'#000', shadowOffset:{width:0,height:2}, shadowOpacity:0.05, shadowRadius:6, elevation:2 },
  certIcon: { width:44, height:44, borderRadius:12, alignItems:'center', justifyContent:'center', marginBottom:7 },
  certLbl:  { fontSize:11, fontWeight:'700', color:'#0F172A', textAlign:'center' },
  certSub:  { fontSize:9, color:'#94A3B8', marginTop:2 },

  // Pills
  pill: { flexDirection:'row', alignItems:'center', gap:5, backgroundColor:'#EFF6FF', borderWidth:1, borderColor:'#BFDBFE', paddingHorizontal:10, paddingVertical:5, borderRadius:20, marginRight:8 },
  pillTxt: { fontSize:11, fontWeight:'700', color:'#0052CC' },

  // Scheme cards
  schemeCard: { backgroundColor:'#fff', borderRadius:16, padding:13, flexDirection:'row', alignItems:'center', marginBottom:10, shadowColor:'#000', shadowOffset:{width:0,height:2}, shadowOpacity:0.06, shadowRadius:8, elevation:3, overflow:'hidden' },
  schemeCardEligible: { backgroundColor:'#F0FDF4', borderWidth:1, borderColor:'#BBF7D0' },
  schemeAccent: { width:4, alignSelf:'stretch', borderRadius:3, marginRight:11 },
  schemeIconBox: { width:44, height:44, borderRadius:13, alignItems:'center', justifyContent:'center', marginRight:11 },
  schemeContent: { flex:1 },
  schemeName:    { fontSize:13, fontWeight:'800', color:'#0F172A' },
  schemeMinistry:{ fontSize:11, color:'#64748B', marginTop:2 },
  schemeRow: { flexDirection:'row', alignItems:'center', gap:8, marginTop:5 },
  eligBadge: { flexDirection:'row', alignItems:'center', backgroundColor:'#DCFCE7', paddingHorizontal:6, paddingVertical:3, borderRadius:5, gap:3 },
  eligText:  { fontSize:9, fontWeight:'800', color:'#059669' },
  ineligBadge: { flexDirection:'row', alignItems:'center', backgroundColor:'#FEE2E2', paddingHorizontal:6, paddingVertical:3, borderRadius:5, gap:3 },
  ineligText:  { fontSize:9, fontWeight:'700', color:'#DC2626' },
  benefText: { fontSize:9, color:'#94A3B8' },
  applyBtn:  { flexDirection:'row', alignItems:'center', gap:4, paddingHorizontal:10, paddingVertical:7, borderRadius:9 },
  applyBtnTxt: { color:'#fff', fontSize:11, fontWeight:'700' },
  emptyBox: { alignItems:'center', paddingVertical:32, gap:8 },
  emptyTxt: { fontSize:14, color:'#94A3B8', fontWeight:'600' },

  // Quick actions
  quickGrid: { flexDirection:'row', flexWrap:'wrap', gap:10 },
  quickCard: { width:(width-48)/2, borderRadius:16, padding:16, shadowColor:'#000', shadowOffset:{width:0,height:2}, shadowOpacity:0.04, shadowRadius:6, elevation:2 },
  quickIcon: { width:48, height:48, borderRadius:13, alignItems:'center', justifyContent:'center', marginBottom:10 },
  quickLbl:  { fontSize:12, fontWeight:'700' },

  // Bottom nav
  nav: { position:'absolute', bottom:0, left:0, right:0, height:78, backgroundColor:'#fff', flexDirection:'row', alignItems:'center', paddingHorizontal:8, paddingBottom:10, shadowColor:'#000', shadowOffset:{width:0,height:-4}, shadowOpacity:0.08, shadowRadius:14, elevation:20, borderTopLeftRadius:22, borderTopRightRadius:22 },
  navItem: { flex:1, alignItems:'center', gap:3 },
  navLbl:  { fontSize:9, fontWeight:'600' },
  fabWrap: { flex:1, alignItems:'center', marginTop:-26 },
  fab: { width:56, height:56, borderRadius:17, alignItems:'center', justifyContent:'center', shadowColor:'#10b981', shadowOffset:{width:0,height:6}, shadowOpacity:0.4, shadowRadius:12, elevation:10 },

  // Shared modal
  overlay: { flex:1, backgroundColor:'rgba(0,0,0,0.5)', justifyContent:'flex-end' },
  sheet:   { backgroundColor:'#fff', borderTopLeftRadius:28, borderTopRightRadius:28, padding:24, paddingBottom:36 },
  sheetHandle: { width:40, height:4, borderRadius:2, backgroundColor:'#E2E8F0', alignSelf:'center', marginBottom:20 },
  sheetRow: { flexDirection:'row', alignItems:'center', marginBottom:18, gap:12 },
  sheetIcon: { width:52, height:52, borderRadius:16, alignItems:'center', justifyContent:'center' },
  sheetTitle: { fontSize:18, fontWeight:'800', color:'#0F172A' },
  sheetSub:   { fontSize:12, color:'#64748B', marginTop:2 },
  eligBadgeLg: { flexDirection:'row', alignItems:'center', backgroundColor:'#DCFCE7', paddingHorizontal:8, paddingVertical:4, borderRadius:8, gap:4 },
  eligBadgeLgTxt: { fontSize:11, fontWeight:'800', color:'#059669' },
  applyUserBox: { backgroundColor:'#F8FAFC', borderRadius:14, padding:14, marginBottom:16 },
  applyUserLabel: { fontSize:10, color:'#94A3B8', fontWeight:'600', marginBottom:4, textTransform:'uppercase', letterSpacing:0.8 },
  applyName: { fontSize:14, fontWeight:'800', color:'#0F172A' },
  tag:    { paddingHorizontal:8, paddingVertical:3, borderRadius:6 },
  tagTxt: { fontSize:11, fontWeight:'700' },
  noteLabel: { fontSize:13, fontWeight:'700', color:'#334155', marginBottom:8 },
  noteInput: { borderWidth:1.5, borderColor:'#E2E8F0', borderRadius:14, padding:12, fontSize:14, color:'#0F172A', marginBottom:16, backgroundColor:'#FAFBFF', textAlignVertical:'top' },
  submitBtn:  { borderRadius:16, overflow:'hidden' },
  submitGrad: { flexDirection:'row', alignItems:'center', justifyContent:'center', paddingVertical:16, gap:10 },
  submitTxt:  { color:'#fff', fontSize:16, fontWeight:'800' },

  // Full modals
  fullModal: { flex:1, backgroundColor:'#F0F4FA' },
  fullHdr:   { flexDirection:'row', alignItems:'center', justifyContent:'space-between', paddingHorizontal:16, paddingVertical:16, paddingTop: StatusBar.currentHeight ? StatusBar.currentHeight+16 : 50, backgroundColor:'#fff', borderBottomWidth:1, borderBottomColor:'#F1F5F9' },
  backBtn:   { width:36, height:36, borderRadius:10, backgroundColor:'#F1F5F9', alignItems:'center', justifyContent:'center' },
  fullTitle: { fontSize:17, fontWeight:'800', color:'#0F172A' },
  center:    { flex:1, alignItems:'center', justifyContent:'center', gap:10 },

  // App cards
  appCard: { flexDirection:'row', alignItems:'center', justifyContent:'space-between', backgroundColor:'#fff', borderRadius:16, padding:16, marginBottom:10, shadowColor:'#000', shadowOffset:{width:0,height:2}, shadowOpacity:0.05, shadowRadius:8, elevation:2 },
  appName: { fontSize:14, fontWeight:'800', color:'#0F172A' },
  appId:   { fontSize:11, color:'#0052CC', fontWeight:'700', marginTop:3 },
  appDate: { fontSize:10, color:'#94A3B8', marginTop:2 },
  statusBadge: { paddingHorizontal:10, paddingVertical:5, borderRadius:8 },
  statusTxt:   { fontSize:10, fontWeight:'800' },

  // Track
  inputLabel:  { fontSize:14, fontWeight:'700', color:'#334155', marginBottom:10 },
  trackRow:    { flexDirection:'row', gap:10, marginBottom:20 },
  trackInput:  { flex:1, borderWidth:1.5, borderColor:'#E2E8F0', borderRadius:14, paddingHorizontal:14, paddingVertical:13, fontSize:16, fontWeight:'700', color:'#0F172A', backgroundColor:'#FAFBFF', letterSpacing:2 },
  trackSearchBtn: { width:52, backgroundColor:'#0052CC', borderRadius:14, alignItems:'center', justifyContent:'center' },
  resultBox:   { backgroundColor:'#fff', borderRadius:18, padding:18, shadowColor:'#000', shadowOffset:{width:0,height:2}, shadowOpacity:0.05, shadowRadius:8, elevation:2 },
  resultTitle: { fontSize:15, fontWeight:'800', color:'#0F172A', flex:1 },
  resultRow:   { flexDirection:'row', justifyContent:'space-between', alignItems:'center', paddingVertical:9, borderBottomWidth:1, borderBottomColor:'#F1F5F9' },
  resultKey:   { fontSize:12, color:'#94A3B8', fontWeight:'600' },
  resultVal:   { fontSize:13, fontWeight:'700', color:'#0F172A' },

  // Helpdesk
  hdRow:   { flexDirection:'row', alignItems:'center', backgroundColor:'#fff', borderRadius:14, padding:14, marginBottom:10, gap:14, elevation:1 },
  hdIcon:  { width:44, height:44, borderRadius:12, alignItems:'center', justifyContent:'center' },
  hdLabel: { fontSize:11, color:'#94A3B8', fontWeight:'600' },
  hdValue: { fontSize:14, fontWeight:'700', color:'#0F172A', marginTop:2 },

  // Certificate sheet
  certIconBig: { width:80, height:80, borderRadius:24, alignItems:'center', justifyContent:'center', marginBottom:14 },

  // Logout
  logoutIcon: { width:72, height:72, borderRadius:22, backgroundColor:'#FEE2E2', alignItems:'center', justifyContent:'center', marginBottom:16 },
  logoutBtns: { flexDirection:'row', gap:12, width:'100%' },
  cancelBtn:  { flex:1, paddingVertical:15, borderRadius:14, backgroundColor:'#F1F5F9', alignItems:'center' },
  cancelTxt:  { fontSize:15, fontWeight:'700', color:'#334155' },
  confirmBtn: { flex:1, paddingVertical:15, borderRadius:14, backgroundColor:'#EF4444', alignItems:'center' },
  confirmTxt: { fontSize:15, fontWeight:'700', color:'#fff' },
});