import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import {
    Alert, Dimensions, KeyboardAvoidingView, Platform,
    ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View
} from 'react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function Login() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [currentOTP, setCurrentOTP] = useState('');
  const otpRefs = useRef([]);

  // 🔥 FIXED: useState में OTP storage
  const [otpStorage, setOtpStorage] = useState({});

  const generateRandomOTP = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
  };

  const sendOTP = async () => {
    if (phone.length !== 10) {
      Alert.alert('❌ त्रुटि', '10 अंक का मोबाइल नंबर डालें');
      return;
    }

    setLoading(true);
    try {
      const newOTP = generateRandomOTP();
      
      // 🔥 FIXED: useState update
      setOtpStorage(prev => ({ ...prev, [phone]: newOTP }));
      setCurrentOTP(newOTP);
      
      console.log(`🚀 NEW OTP GENERATED!`);
      console.log(`📱 Number: +91${phone}`);
      console.log(`🔑 OTP: ${newOTP}`);
      
      Alert.alert(
        '✅ OTP भेज दिया!', 
        `Number: ${phone}\nOTP: ${newOTP}\n\nVS Code Terminal check करें`,
        [{ text: 'OTP डालें', onPress: () => setStep(2) }]
      );
      
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const verifyOTP = async () => {
    const userOTP = otp.join('');
    
    if (userOTP.length !== 6) {
      Alert.alert('❌ त्रुटि', '6 अंक का OTP डालें');
      return;
    }

    setLoading(true);
    try {
      // 🔥 FIXED: useState से OTP check
      const storedOTP = otpStorage[phone];
      
      console.log(`🔍 Verifying... User OTP: ${userOTP}, Stored: ${storedOTP}`);
      
      if (userOTP === storedOTP) {
        console.log('✅ LOGIN SUCCESS!');
        
        // 🔥 Phone को localStorage में save (dashboard के लिए)
        // OTP use हो गया, clear करो
        setOtpStorage({});
        setOtp(['','','','','','']);
        
        Alert.alert('✅ लॉगिन सफल!', `स्वागत है ${phone}!`, 
          [{ text: 'Dashboard', onPress: () => router.replace('/dashboard') }]
        );
      } else {
        Alert.alert('❌ गलत OTP', `सही OTP: ${storedOTP}`);
      }
    } catch (error) {
      Alert.alert('❌ त्रुटि', 'लॉगिन विफल');
    } finally {
      setLoading(false);
    }
  };

  const onOtpChange = (text, index) => {
    const newOtp = [...otp];
    newOtp[index] = text;
    setOtp(newOtp);
    
    if (text && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  // 🔥 Current OTP show करने के लिए
  const currentStoredOTP = otpStorage[phone];

  return (
    <LinearGradient colors={['#f8fafc', '#e2e8f0']} style={styles.container}>
      <KeyboardAvoidingView style={styles.keyboardView} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Government Header */}
          <View style={styles.govHeader}>
            <Ionicons name="shield-checkmark-sharp" size={36} color="#dc2626" />
            <View style={{ marginLeft: 16 }}>
              <Text style={styles.govTitle}>भारत सरकार</Text>
              <Text style={styles.govSubtitle}>जनसेवा पोर्टल</Text>
            </View>
          </View>

          <Text style={styles.title}>लॉगिन करें</Text>
          <Text style={styles.subtitle}>Random OTP Verification</Text>

          {step === 1 ? (
            <>
              <View style={styles.inputWrapper}>
                <Ionicons name="call-outline" size={24} color="#64748b" />
                <TextInput
                  style={styles.input}
                  placeholder="Enter 10 digit number"
                  keyboardType="phone-pad"
                  maxLength={10}
                  value={phone}
                  onChangeText={setPhone}
                />
              </View>

              <TouchableOpacity 
                style={[
                  styles.primaryBtn, 
                  (phone.length !== 10 || loading) && styles.disabledBtn
                ]} 
                onPress={sendOTP}
                disabled={loading}
              >
                <Text style={styles.btnText}>
                  {loading ? 'OTP Generate कर रहे...' : 'OTP भेजें'}
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <View style={styles.otpContainer}>
                <Text style={styles.otpTitle}>OTP दर्ज करें</Text>
                <Text style={styles.otpSubtext}>
                  Number: {phone} | OTP: {currentStoredOTP || 'लोड हो रहा...'}
                </Text>
                
                <View style={styles.otpInputs}>
                  {otp.map((digit, index) => (
                    <TextInput
                      key={index}
                      ref={ref => otpRefs.current[index] = ref}
                      style={[styles.otpInput, digit && styles.otpInputFilled]}
                      maxLength={1}
                      keyboardType="number-pad"
                      value={digit}
                      onChangeText={text => onOtpChange(text, index)}
                    />
                  ))}
                </View>

                <TouchableOpacity 
                  style={[
                    styles.primaryBtn, 
                    (otp.join('').length !== 6 || loading) && styles.disabledBtn
                  ]} 
                  onPress={verifyOTP}
                  disabled={loading}
                >
                  <Text style={styles.btnText}>
                    {loading ? 'Verify कर रहे...' : 'लॉगिन करें'}
                  </Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity 
                style={styles.resendBtn}
                onPress={() => {
                  setStep(1);
                  setOtp(['','','','','','']);
                  setPhone('');
                }}
              >
                <Text style={styles.resendText}>← नया नंबर</Text>
              </TouchableOpacity>
            </>
          )}

          <TouchableOpacity style={styles.linkBtn} onPress={() => router.push('/register')}>
            <Text style={styles.linkText}>नया उपयोगकर्ता? रजिस्ट्रेशन करें</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  keyboardView: { flex: 1 },
  scrollContent: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 28, paddingVertical: 40 },
  govHeader: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 24, borderRadius: 20, marginBottom: 32, shadowColor: '#dc2626', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.15, shadowRadius: 16, elevation: 8 },
  govTitle: { fontSize: 20, fontWeight: '900', color: '#dc2626' },
  govSubtitle: { fontSize: 15, color: '#64748b', fontWeight: '600', marginTop: 2 },
  title: { fontSize: 36, fontWeight: '900', color: '#1e293b', textAlign: 'center', marginBottom: 8 },
  subtitle: { fontSize: 18, color: '#64748b', textAlign: 'center', marginBottom: 32 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 16, padding: 20, marginBottom: 24, width: SCREEN_WIDTH * 0.9, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 12, elevation: 5 },
  input: { flex: 1, marginLeft: 16, fontSize: 20, fontWeight: '600', color: '#1e293b' },
  otpContainer: { alignItems: 'center', marginBottom: 32 },
  otpTitle: { fontSize: 24, fontWeight: '900', color: '#1e293b', marginBottom: 8 },
  otpSubtext: { fontSize: 16, color: '#f59e0b', fontWeight: '700', marginBottom: 32 },
  otpInputs: { flexDirection: 'row', marginBottom: 24 },
  otpInput: { width: 50, height: 50, borderWidth: 2, borderColor: '#e2e8f0', borderRadius: 12, textAlign: 'center', fontSize: 24, fontWeight: '900', color: '#64748b', backgroundColor: '#fff', marginHorizontal: 4 },
  otpInputFilled: { borderColor: '#1976d2', color: '#1976d2' },
  primaryBtn: { backgroundColor: '#1976d2', paddingVertical: 20, borderRadius: 16, alignItems: 'center', width: SCREEN_WIDTH * 0.9, shadowColor: '#1976d2', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 16, elevation: 10 },
  disabledBtn: { backgroundColor: '#94a3b8' },
  btnText: { color: '#fff', fontSize: 20, fontWeight: '800' },
  resendBtn: { marginBottom: 24 },
  resendText: { color: '#64748b', fontSize: 16, fontWeight: '600' },
  linkBtn: { alignItems: 'center', paddingVertical: 24 },
  linkText: { color: '#1976d2', fontSize: 18, fontWeight: '700' },
});
