import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
    collection,
    doc,
    getDocs, query,
    setDoc,
    where
} from 'firebase/firestore';
import { useState } from 'react';
import {
    Alert,
    Dimensions,
    ScrollView,
    StyleSheet,
    Text, TextInput, TouchableOpacity,
    View
} from 'react-native';
import { db } from '../lib/firebaseConfig'; // ✅ Fixed path

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function Register() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: '',
    aadhar: '',
    phone: '',
    income: '',
    caste: 'General',
  });
  const [loading, setLoading] = useState(false);

  const castes = ['General', 'OBC', 'SC', 'ST', 'EWS'];

  const handleRegister = async () => {
    // 🔥 Validation
    if (!form.name || !form.aadhar || !form.phone || !form.income) {
      Alert.alert('❌ त्रुटि', 'सभी फील्ड भरें!');
      return;
    }
    if (form.aadhar.length !== 12) {
      Alert.alert('❌ त्रुटि', 'आधार नंबर 12 अंक का होना चाहिए!');
      return;
    }
    if (form.phone.length !== 10) {
      Alert.alert('❌ त्रुटि', 'मोबाइल नंबर 10 अंक का होना चाहिए!');
      return;
    }

    setLoading(true);
    
    try {
      // 🔥 Check if phone already registered
      const q = query(
        collection(db, 'users'), 
        where('phone', '==', form.phone)
      );
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        Alert.alert('❌ पहले से रजिस्टर्ड', 'यह मोबाइल नंबर पहले से रजिस्टर्ड है');
        setLoading(false);
        return;
      }

      // 🔥 Save to Firestore ✅
      const userData = {
        name: form.name.trim(),
        aadhar: form.aadhar,
        phone: form.phone,
        annualIncome: parseInt(form.income.replace(/,/g, '')),
        caste: form.caste,
        createdAt: new Date().toISOString(),
        status: 'active',
        updatedAt: new Date().toISOString(),
      };

      // Phone number को document ID बनाओ
      await setDoc(doc(db, 'users', form.phone), userData);
      
      Alert.alert(
        '✅ रजिस्ट्रेशन सफल!', 
        `स्वागत है ${form.name} जी!\nअभी लॉगिन करें।`,
        [{ text: 'लॉगिन', onPress: () => router.push('/login') }]
      );
      
    } catch (error) {
      console.error('Registration Error:', error);
      Alert.alert('❌ त्रुटि', 'रजिस्ट्रेशन विफल! फिर कोशिश करें');
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={['#f8fafc', '#e2e8f0']} style={styles.container}>
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Government Header */}
        <View style={styles.govHeader}>
          <Ionicons name="person-add-sharp" size={36} color="#10b981" />
          <View style={{ marginLeft: 16 }}>
            <Text style={styles.govTitle}>नया पंजीकरण</Text>
            <Text style={styles.govSubtitle}>जनसेवा पोर्टल</Text>
          </View>
        </View>

        <Text style={styles.title}>रजिस्ट्रेशन करें</Text>
        <Text style={styles.subtitle}>अपनी जानकारी सावधानी से भरें</Text>

        {/* Form Fields */}
        <View style={styles.formGroup}>
          {/* Name */}
          <View style={styles.inputWrapper}>
            <Ionicons name="person-outline" size={24} color="#64748b" />
            <TextInput
              style={styles.input}
              placeholder="पूर्ण नाम *"
              value={form.name}
              onChangeText={text => setForm({...form, name: text})}
            />
          </View>

          {/* Aadhar */}
          <View style={styles.inputWrapper}>
            <Ionicons name="card-outline" size={24} color="#64748b" />
            <TextInput
              style={styles.input}
              placeholder="आधार नंबर (12 अंक) *"
              keyboardType="number-pad"
              maxLength={12}
              value={form.aadhar}
              onChangeText={text => setForm({...form, aadhar: text})}
            />
          </View>

          {/* Phone */}
          <View style={styles.inputWrapper}>
            <Ionicons name="call-outline" size={24} color="#64748b" />
            <TextInput
              style={styles.input}
              placeholder="मोबाइल नंबर (10 अंक) *"
              keyboardType="phone-pad"
              maxLength={10}
              value={form.phone}
              onChangeText={text => setForm({...form, phone: text})}
            />
          </View>

          {/* Income */}
          <View style={styles.inputWrapper}>
            <Ionicons name="cash-outline" size={24} color="#64748b" />
            <TextInput
              style={styles.input}
              placeholder="वार्षिक आय (रुपये) *"
              keyboardType="number-pad"
              value={form.income}
              onChangeText={text => setForm({...form, income: text})}
            />
          </View>

          {/* Caste */}
          <View style={styles.inputWrapper}>
            <Ionicons name="list-outline" size={24} color="#64748b" />
            <TextInput
              style={[styles.input, {flex: 1}]}
              placeholder="जाति (General/OBC/SC/ST/EWS)"
              value={form.caste}
              onChangeText={text => setForm({...form, caste: text})}
            />
          </View>

          {/* Register Button */}
          <TouchableOpacity 
            style={[
              styles.primaryBtn, 
              (!form.name || !form.aadhar || !form.phone || !form.income || loading) && styles.disabledBtn
            ]} 
            onPress={handleRegister}
            disabled={loading}
          >
            <Ionicons name={loading ? "hourglass" : "checkmark-circle"} size={24} color="#fff" />
            <Text style={styles.btnText}>
              {loading ? 'रजिस्टर हो रहा है...' : 'रजिस्टर करें'}
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.linkBtn} onPress={() => router.push('/login')}>
          <Text style={styles.linkText}>पहले से रजिस्टर्ड? लॉगिन करें</Text>
        </TouchableOpacity>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { 
    flexGrow: 1, 
    justifyContent: 'center', 
    alignItems: 'center', 
    paddingHorizontal: 28, 
    paddingVertical: 40 
  },
  govHeader: {
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 20,
    marginBottom: 32,
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  govTitle: { fontSize: 22, fontWeight: '900', color: '#10b981' },
  govSubtitle: { fontSize: 15, color: '#64748b', fontWeight: '600', marginTop: 2 },
  title: { fontSize: 36, fontWeight: '900', color: '#1e293b', textAlign: 'center', marginBottom: 8 },
  subtitle: { fontSize: 18, color: '#64748b', textAlign: 'center', marginBottom: 40 },
  formGroup: { width: SCREEN_WIDTH * 0.9 },
  inputWrapper: {
    flexDirection: 'row', 
    alignItems: 'center',
    backgroundColor: '#fff', 
    borderRadius: 16, 
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 4 }, 
    shadowOpacity: 0.08, 
    shadowRadius: 12, 
    elevation: 5,
  },
  input: { 
    flex: 1, 
    marginLeft: 16, 
    fontSize: 18, 
    fontWeight: '600', 
    color: '#1e293b' 
  },
  primaryBtn: {
    flexDirection: 'row',
    backgroundColor: '#10b981',
    paddingVertical: 20,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
  },
  disabledBtn: { backgroundColor: '#94a3b8' },
  btnText: { 
    color: '#fff', 
    fontSize: 20, 
    fontWeight: '800', 
    marginLeft: 12 
  },
  linkBtn: { alignItems: 'center', paddingVertical: 24 },
  linkText: { color: '#10b981', fontSize: 18, fontWeight: '700' },
});
