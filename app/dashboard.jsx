import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import {
    onAuthStateChanged,
    signOut
} from 'firebase/auth';
import {
    collection,
    onSnapshot,
    query,
    where,
} from 'firebase/firestore';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Dimensions,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { auth, db } from '../lib/firebaseConfig';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function Dashboard() {
  const router = useRouter();
  const [userData, setUserData] = useState(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(true);
  const [initializing, setInitializing] = useState(true);
  const [fadeAnim] = useState(new Animated.Value(0));
  
  // Cleanup refs
  const authUnsubscribeRef = useRef(null);
  const firestoreUnsubscribeRef = useRef(null);

  // Complete Government Schemes Database
  const governmentSchemes = [
    {id: 'pmay', name: 'प्रधानमंत्री आवास योजना (PMAY)', icon: 'home-outline', color: '#10b981', ministry: 'आवास और शहरी कार्य मंत्रालय', incomeLimit: 400000, casteEligible: ['SC', 'ST', 'OBC', 'EWS'], eligible: false},
    {id: 'ayushman', name: 'आयुष्मान भारत योजना', icon: 'heart-outline', color: '#ef4444', ministry: 'स्वास्थ्य मंत्रालय', incomeLimit: 500000, casteEligible: [], eligible: false},
    {id: 'pmkisan', name: 'पीएम किसान सम्मान निधि', icon: 'trending-up-outline', color: '#3b82f6', ministry: 'कृषि मंत्रालय', incomeLimit: null, casteEligible: [], eligible: false},
    {id: 'ujjwala', name: 'उज्ज्वला योजना', icon: 'flame-outline', color: '#f59e0b', ministry: 'पेट्रोलियम मंत्रालय', incomeLimit: 100000, casteEligible: ['SC', 'ST'], eligible: false},
  ];

  // ✅ FIXED: Proper Auth State + Screen Focus Handling
  useEffect(() => {
    console.log('🚀 Dashboard: Initializing auth...');
    
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      console.log('🔥 Auth State Changed:', user ? user.uid.substring(0,6) : 'NULL');
      
      if (initializing) setInitializing(false);

      if (user) {
        console.log('✅ User authenticated in Dashboard!');
        
        // Get stored identifier
        const storedPhone = await AsyncStorage.getItem('userPhone');
        const storedEmail = await AsyncStorage.getItem('userEmail');
        const identifier = storedPhone || storedEmail || user.phoneNumber || user.email;
        
        setPhoneNumber(identifier || user.uid);
        loadUserData(identifier || user.email);
        setLoading(false);
        
      } else {
        console.log('❌ No user in Dashboard');
        setLoading(false);
        // Don't redirect immediately - let app handle it
      }
    });

    authUnsubscribeRef.current = unsubscribe;

    // Animation
    Animated.timing(fadeAnim, { 
      toValue: 1, 
      duration: 1200, 
      useNativeDriver: true 
    }).start();

    return () => {
      if (authUnsubscribeRef.current) {
        authUnsubscribeRef.current();
        authUnsubscribeRef.current = null;
      }
    };
  }, []);

  // ✅ FIXED: Proper screen focus handler
  useFocusEffect(
    useCallback(() => {
      console.log('👀 Dashboard screen focused');
      
      const task = setInterval(() => {
        const user = auth.currentUser;
        if (user && !userData) {
          console.log('🔄 Screen focus: Reloading user data...');
          loadUserData();
        }
      }, 2000);

      return () => clearInterval(task);
    }, [userData])
  );

  // ✅ FIXED: Load user data from Firestore
  const loadUserData = async (identifier = null) => {
    try {
      if (firestoreUnsubscribeRef.current) {
        firestoreUnsubscribeRef.current();
      }

      const storedPhone = await AsyncStorage.getItem('userPhone');
      const storedEmail = await AsyncStorage.getItem('userEmail');
      
      const queryField = storedPhone ? 'phone' : 'email';
      const queryValue = storedPhone || storedEmail || identifier;
      
      if (queryValue) {
        const q = query(collection(db, 'users'), where(queryField, '==', queryValue));
        
        firestoreUnsubscribeRef.current = onSnapshot(q, (snapshot) => {
          if (!snapshot.empty) {
            const userDoc = snapshot.docs[0].data();
            setUserData(userDoc);
            console.log('✅ User data loaded:', userDoc.name);
          }
        });
      }
    } catch (error) {
      console.error('❌ Load user data error:', error);
    }
  };

  // ✅ Eligibility calculation
  const calculateEligibility = (user, scheme) => {
    if (!user) return false;
    const incomeMatch = !scheme.incomeLimit || user.annualIncome <= scheme.incomeLimit;
    const casteMatch = !scheme.casteEligible.length || scheme.casteEligible.includes(user.caste);
    return incomeMatch && casteMatch;
  };

  const eligibleSchemes = governmentSchemes.filter(scheme => calculateEligibility(userData, scheme));

  const handleLogout = async () => {
    try {
      console.log('🚪 Logging out...');
      await signOut(auth);
      await AsyncStorage.multiRemove(['userPhone', 'userEmail', 'userPassword']);
      
      if (firestoreUnsubscribeRef.current) {
        firestoreUnsubscribeRef.current();
      }
      
      router.replace('/login');
    } catch (error) {
      Alert.alert('त्रुटि', 'लॉगआउट विफल');
    }
  };

  // Loading Screen
  if (loading || initializing) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#dc2626" />
        <LinearGradient colors={['#dc2626', '#b91c1c']} style={styles.header}>
          <View style={styles.headerContent}>
            <Text style={styles.govTitle}>🇮🇳 भारत सरकार</Text>
            <Text style={styles.portalTitle}>जनसेवा डैशबोर्ड</Text>
          </View>
        </LinearGradient>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#dc2626" />
          <Text style={styles.loadingText}>डैशबोर्ड लोड हो रहा है...</Text>
        </View>
      </View>
    );
  }

  // StatsCard Component
  const StatsCard = ({ icon, title, value, color, bgColor }) => (
    <TouchableOpacity style={[styles.statCard, { backgroundColor: bgColor }]} activeOpacity={0.8}>
      <View style={[styles.statIcon, { backgroundColor: color + '20' }]}>
        <Ionicons name={icon} size={32} color={color} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statTitle}>{title}</Text>
    </TouchableOpacity>
  );

  // SchemeCard Component
  const SchemeCard = ({ scheme }) => (
    <TouchableOpacity style={styles.schemeCard} activeOpacity={0.9}>
      <View style={[styles.schemeIcon, { backgroundColor: scheme.color + '20' }]}>
        <Ionicons name={scheme.icon} size={28} color={scheme.color} />
      </View>
      <View style={styles.schemeContent}>
        <Text style={styles.schemeName}>{scheme.name}</Text>
        <Text style={styles.schemeMinistry}>{scheme.ministry}</Text>
        <Text style={[styles.schemeStatus, { color: calculateEligibility(userData, scheme) ? '#10b981' : '#64748b' }]}>
          {calculateEligibility(userData, scheme) ? '✅ योग्य' : '❌ जाँच करें'}
        </Text>
      </View>
      {calculateEligibility(userData, scheme) && (
        <View style={styles.applyBadge}>
          <Ionicons name="add-circle-outline" size={16} color="#fff" />
          <Text style={styles.applyText}>आवेदन करें</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#dc2626" />
      
      {/* Header */}
      <LinearGradient colors={['#dc2626', '#b91c1c', '#991b1b']} style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
            <Ionicons name="log-out-outline" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={styles.headerText}>
            <Text style={styles.govTitle}>🇮🇳 भारत सरकार</Text>
            <Text style={styles.portalTitle}>जनसेवा डैशबोर्ड</Text>
          </View>
        </View>
      </LinearGradient>
      
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <Animated.View style={{ opacity: fadeAnim }}>
          
          {/* Profile Card */}
          <View style={styles.profileCard}>
            <View style={styles.avatarContainer}>
              <View style={styles.avatar}>
                <Ionicons name="person" size={64} color="#64748b" />
              </View>
              <View style={styles.onlineIndicator} />
            </View>
            <Text style={styles.profileName}>{userData?.name || 'उपयोगकर्ता'}</Text>
            <Text style={styles.profilePhone}>{phoneNumber}</Text>
          </View>

          {/* Eligibility Summary */}
          <View style={styles.eligibilitySummary}>
            <View style={[styles.eligibilityItem, styles.incomeCard]}>
              <Ionicons name="cash-outline" size={28} color="#10b981" />
              <Text style={styles.eligibilityValue}>
                ₹{userData?.annualIncome?.toLocaleString() || '0'}
              </Text>
              <Text style={styles.eligibilityLabel}>वार्षिक आय</Text>
            </View>
            <View style={[styles.eligibilityItem, styles.casteCard]}>
              <Ionicons name="people-outline" size={28} color="#3b82f6" />
              <Text style={styles.eligibilityValue}>{userData?.caste || 'N/A'}</Text>
              <Text style={styles.eligibilityLabel}>जाति</Text>
            </View>
          </View>

          {/* Stats Row */}
          <View style={styles.statsRow}>
            <StatsCard 
              icon="document-text-outline" 
              title="योग्य योजनाएँ" 
              value={eligibleSchemes.length.toString()}
              color="#10b981" 
              bgColor="#ecfdf5" 
            />
            <StatsCard 
              icon="layers-outline" 
              title="कुल योजनाएँ" 
              value={governmentSchemes.length.toString()}
              color="#3b82f6" 
              bgColor="#eff6ff" 
            />
          </View>

          {/* Eligible Schemes Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>योग्य सरकारी योजनाएँ</Text>
              <View style={styles.schemeStats}>
                <Text style={styles.schemeCount}>{eligibleSchemes.length}</Text>
              </View>
            </View>
            {eligibleSchemes.map(scheme => (
              <SchemeCard key={scheme.id} scheme={scheme} />
            ))}
          </View>

          {/* All Schemes Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>सभी सरकारी योजनाएँ</Text>
            </View>
            {governmentSchemes.map(scheme => (
              <SchemeCard key={scheme.id} scheme={scheme} />
            ))}
          </View>

          {/* Quick Actions */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>त्वरित कार्य</Text>
            <View style={styles.quickActionsRow}>
              <TouchableOpacity style={[styles.quickAction, styles.newApplication]}>
                <Ionicons name="add-circle-outline" size={32} color="#1d4ed8" />
                <Text style={styles.quickActionText}>नई आवेदन</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.quickAction, styles.myApplications]}>
                <Ionicons name="document-outline" size={32} color="#059669" />
                <Text style={styles.quickActionText}>मेरे आवेदन</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

// ✅ FIXED: Single, complete styles definition
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f5f9' },
  header: {
    paddingTop: StatusBar.currentHeight || 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 16
  },
  headerContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  logoutBtn: { padding: 8, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.2)' },
  headerText: { flex: 1, marginLeft: 12 },
  govTitle: { color: '#fff', fontSize: 22, fontWeight: '900', letterSpacing: 1 },
  portalTitle: { color: 'rgba(255,255,255,0.9)', fontSize: 16, fontWeight: '700', marginTop: 2 },
  scrollView: { flex: 1 },
  scrollContent: { paddingBottom: 40 },
  profileCard: {
    backgroundColor: '#fff', 
    margin: 20, 
    padding: 32, 
    borderRadius: 28, 
    alignItems: 'center',
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 12 }, 
    shadowOpacity: 0.1, 
    shadowRadius: 24, 
    elevation: 12
  },
  avatarContainer: { position: 'relative', marginBottom: 16 },
  avatar: {
    width: 80, 
    height: 80, 
    borderRadius: 40, 
    backgroundColor: '#f1f5f9',
    alignItems: 'center', 
    justifyContent: 'center'
  },
  onlineIndicator: { 
    position: 'absolute', 
    right: 0, 
    bottom: 0, 
    width: 24, 
    height: 24, 
    borderRadius: 12, 
    backgroundColor: '#10b981', 
    borderWidth: 3, 
    borderColor: '#fff' 
  },
  profileName: { 
    fontSize: 24, 
    fontWeight: '800', 
    color: '#1e293b', 
    marginBottom: 4, 
    textAlign: 'center' 
  },
  profilePhone: { 
    fontSize: 16, 
    color: '#64748b', 
    marginBottom: 24 
  },
  eligibilitySummary: { flexDirection: 'row', gap: 16, marginHorizontal: 20, marginBottom: 24 },
  eligibilityItem: { 
    flex: 1, 
    alignItems: 'center', 
    padding: 20, 
    borderRadius: 16, 
    backgroundColor: '#f8fafc' 
  },
  incomeCard: { borderWidth: 2, borderColor: '#10b98120' },
  casteCard: { borderWidth: 2, borderColor: '#3b82f620' },
  eligibilityValue: { 
    fontSize: 20, 
    fontWeight: '700', 
    color: '#1e293b', 
    marginTop: 8, 
    marginBottom: 4 
  },
  eligibilityLabel: { 
    fontSize: 12, 
    color: '#64748b', 
    fontWeight: '600' 
  },
  statsRow: { 
    flexDirection: 'row', 
    marginHorizontal: 20, 
    gap: 12, 
    marginBottom: 24 
  },
  statCard: { 
    flex: 1, 
    padding: 24, 
    borderRadius: 20, 
    alignItems: 'center', 
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 4 }, 
    shadowOpacity: 0.08, 
    shadowRadius: 12, 
    elevation: 8 
  },
  statIcon: { 
    width: 56, 
    height: 56, 
    borderRadius: 28, 
    alignItems: 'center', 
    justifyContent: 'center', 
    marginBottom: 12 
  },
  statValue: { 
    fontSize: 28, 
    fontWeight: '900', 
    color: '#1e293b', 
    marginBottom: 4 
  },
  statTitle: { 
    fontSize: 14, 
    color: '#64748b', 
    fontWeight: '600', 
    textAlign: 'center' 
  },
  section: { marginHorizontal: 20, marginBottom: 32 },
  sectionHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginBottom: 20 
  },
  sectionTitle: { 
    fontSize: 22, 
    fontWeight: '800', 
    color: '#1e293b' 
  },
  schemeStats: { 
    backgroundColor: '#10b98120', 
    paddingHorizontal: 12, 
    paddingVertical: 6, 
    borderRadius: 20 
  },
  schemeCount: { 
    fontSize: 14, 
    fontWeight: '700', 
    color: '#059669' 
  },
  schemeCard: { 
    flexDirection: 'row', 
    padding: 20, 
    marginBottom: 12, 
    backgroundColor: '#fff',
    borderRadius: 20, 
    shadowOffset: { width: 0, height: 4 }, 
    shadowOpacity: 0.1, 
    shadowRadius: 12, 
    elevation: 4 
  },
  schemeIcon: { 
    width: 56, 
    height: 56, 
    borderRadius: 28, 
    alignItems: 'center', 
    justifyContent: 'center', 
    marginRight: 16 
  },
  schemeContent: { 
    flex: 1, 
    justifyContent: 'space-between' 
  },
  schemeName: { 
    fontSize: 18, 
    fontWeight: '700', 
    color: '#1e293b', 
    marginBottom: 4 
  },
  schemeMinistry: { 
    fontSize: 14, 
    color: '#64748b', 
    marginBottom: 8 
  },
  schemeStatus: { 
    fontSize: 14, 
    fontWeight: '600' 
  },
  applyBadge: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 6, 
    backgroundColor: '#10b981', 
    paddingHorizontal: 12, 
    paddingVertical: 8, 
    borderRadius: 20 
  },
  applyText: { 
    color: '#fff', 
    fontSize: 12, 
    fontWeight: '700' 
  },
  quickActionsRow: { flexDirection: 'row', gap: 12 },
  quickAction: { 
    flex: 1, 
    flexDirection: 'row', 
    alignItems: 'center', 
    padding: 20, 
    borderRadius: 16, 
    marginTop: 12 
  },
  newApplication: { 
    backgroundColor: '#eff6ff', 
    borderWidth: 2, 
    borderColor: '#1d4ed820' 
  },
  myApplications: { 
    backgroundColor: '#ecfdf5', 
    borderWidth: 2, 
    borderColor: '#10b98120' 
  },
  quickActionText: { 
    fontSize: 16, 
    fontWeight: '700', 
    marginLeft: 12, 
    color: '#1e293b' 
  },
  loadingContainer: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center', 
    padding: 40 
  },
  loadingText: { 
    marginTop: 16, 
    fontSize: 16, 
    color: '#64748b', 
    textAlign: 'center' 
  }
});
