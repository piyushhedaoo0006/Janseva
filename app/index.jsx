import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { useEffect, useRef, useState } from 'react';
import {
  Animated, Dimensions, Easing, StatusBar, StyleSheet,
  Text, TouchableOpacity, View,
} from "react-native";
import { auth } from '../lib/firebaseConfig';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function Index() {
  const router = useRouter();
  const [progress, setProgress] = useState(0);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        router.replace('/dashboard');
        return;
      }
      startAnimations();
    });
    return () => unsubscribe();
  }, []);

  const startAnimations = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, tension: 100, friction: 8, useNativeDriver: true }),
    ]).start();

    setTimeout(() => {
      Animated.timing(slideAnim, { toValue: 0, duration: 800, useNativeDriver: true }).start();
    }, 500);

    Animated.timing(progressAnim, {
      toValue: 1, duration: 3000, easing: Easing.linear, useNativeDriver: false,
    }).start(() => router.replace('/login'));

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.05, duration: 1500, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1500, useNativeDriver: true }),
      ])
    );
    pulse.start();

    const interval = setInterval(() => {
      setProgress(prev => Math.min(prev + 0.1, 1));
    }, 300);

    return () => {
      clearInterval(interval);
      pulse.stop();
    };
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      <Animated.View style={[styles.govHeader, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
        <Animated.View style={[styles.govLogo, { transform: [{ scale: pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1.05] }) }] }]}>
          <Ionicons name="shield-checkmark-sharp" size={56} color="#d32f2f" />
        </Animated.View>
        <View>
          <Text style={styles.govTitle}>भारत सरकार</Text>
          <Text style={styles.govSubtitle}>जनसेवा पोर्टल</Text>
        </View>
      </Animated.View>

      <Animated.View style={[styles.logoContainer, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
        <Animated.View style={[styles.mainLogo, { 
          transform: [
            { scale: pulseAnim },
            { rotate: pulseAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }
          ] 
        }]}>
          <Ionicons name="home" size={72} color="#1976d2" />
        </Animated.View>
        <Text style={styles.title}>जनसेवा</Text>
        <Text style={styles.subtitle}>सेवा ही संगठन</Text>
      </Animated.View>

      <Animated.View style={[styles.taglineContainer, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
        <Text style={styles.tagline}>सभी सरकारी योजनाएं एक ही स्थान पर</Text>
        <Text style={styles.taglineEng}>All Government Schemes at One Place</Text>
      </Animated.View>

      <Animated.View style={styles.progressContainer}>
        <Animated.View style={[styles.progressBar, { opacity: progressAnim }]}>
          <Animated.View style={[styles.progressFill, { 
            width: progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) 
          }]} />
        </Animated.View>
        <Text style={styles.progressText}>लोड हो रहा है... {Math.round(progress * 100)}%</Text>
      </Animated.View>

      <Animated.View style={{ opacity: fadeAnim, transform: [{ scale: scaleAnim }] }}>
        <TouchableOpacity style={[styles.primaryButton, { 
          shadowOpacity: pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0.3, 0.5] }) 
        }]} onPress={() => router.replace('/login')}>
          <Ionicons name="arrow-forward" size={20} color="#fff" />
          <Text style={styles.buttonText}>लॉगिन करें</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryButton} onPress={() => router.push('/register')}>
          <Text style={styles.secondaryText}>नया उपयोगकर्ता? रजिस्ट्रेशन करें</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

// Styles same as your original...
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 28, paddingTop: 50 },
  govHeader: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', paddingHorizontal: 24, paddingVertical: 20, borderRadius: 20, marginBottom: 40, shadowColor: '#dc2626', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.15, shadowRadius: 16, elevation: 8, borderWidth: 1, borderColor: 'rgba(220, 38, 38, 0.1)' },
  govLogo: { backgroundColor: '#fef2f2', borderRadius: 24, marginRight: 20, shadowColor: '#d32f2f', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4, width: 72, height: 72, justifyContent: 'center', alignItems: 'center' },
  govTitle: { fontSize: 20, fontWeight: '900', color: '#dc2626', letterSpacing: 0.5 },
  govSubtitle: { fontSize: 15, color: '#64748b', fontWeight: '600', marginTop: 2 },
  logoContainer: { alignItems: 'center', marginBottom: 48 },
  mainLogo: { backgroundColor: '#e3f2fd', borderRadius: 40, marginBottom: 24, shadowColor: '#1976d2', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.25, shadowRadius: 20, elevation: 12, width: 140, height: 140, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 42, fontWeight: '900', color: '#1e293b', letterSpacing: 1, marginBottom: 8, textAlign: 'center' },
  subtitle: { fontSize: 20, color: '#f59e0b', fontWeight: '800', letterSpacing: 0.5 },
  taglineContainer: { alignItems: 'center', marginBottom: 56, paddingHorizontal: 24 },
  tagline: { fontSize: 20, fontWeight: '700', color: '#1e293b', textAlign: 'center', lineHeight: 28, marginBottom: 12, letterSpacing: 0.3 },
  taglineEng: { fontSize: 16, color: '#64748b', fontWeight: '600' },
  progressContainer: { alignItems: 'center', marginBottom: 40 },
  progressBar: { width: 240, height: 6, backgroundColor: 'rgba(226, 232, 240, 0.5)', borderRadius: 3, overflow: 'hidden', marginBottom: 16, shadowColor: '#1976d2', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4, elevation: 3 },
  progressFill: { height: '100%', backgroundColor: '#1976d2', borderRadius: 3 },
  progressText: { fontSize: 16, color: '#475569', fontWeight: '700' },
  primaryButton: { flexDirection: 'row', backgroundColor: '#1976d2', paddingHorizontal: 36, paddingVertical: 20, borderRadius: 16, alignItems: 'center', shadowColor: '#1976d2', shadowOffset: { width: 0, height: 8 }, shadowRadius: 16, elevation: 10, marginBottom: 24 },
  buttonText: { color: '#fff', fontSize: 20, fontWeight: '800', marginLeft: 12, letterSpacing: 0.5 },
  secondaryButton: { paddingVertical: 16 },
  secondaryText: { color: '#1976d2', fontSize: 18, fontWeight: '700', letterSpacing: 0.3 },
});
