// app/notifications.jsx — Notifications Page (Page 5)
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import {
    Animated, ScrollView, StatusBar, StyleSheet,
    Text, TouchableOpacity, View,
} from 'react-native';
import { FadeSlide, ScaleIn } from '../components/AnimatedPrimitives';
import { DEMO_NOTIFICATIONS } from '../lib/theme';

const TYPE_CFG = {
  success: { icon:'checkmark-circle',    color:'#10b981', bg:'#ECFDF5', gradients:['#ECFDF5','#D1FAE5'] },
  warning: { icon:'warning',             color:'#F59E0B', bg:'#FFFBEB', gradients:['#FFFBEB','#FEF3C7'] },
  info:    { icon:'information-circle',  color:'#0052CC', bg:'#EFF6FF', gradients:['#EFF6FF','#DBEAFE'] },
  error:   { icon:'close-circle',        color:'#EF4444', bg:'#FEF2F2', gradients:['#FEF2F2','#FEE2E2'] },
};

// ── Swipeable Notif Card ───────────────────────────────────────────────────────
function NotifCard({ notif, onMarkRead, delay }) {
  const cfg  = TYPE_CFG[notif.type] || TYPE_CFG.info;
  const tx   = useRef(new Animated.Value(0)).current;
  const op   = useRef(new Animated.Value(1)).current;
  const sc   = useRef(new Animated.Value(1)).current;

  const dismiss = () => {
    Animated.parallel([
      Animated.timing(tx, { toValue:-400, duration:350, useNativeDriver:true }),
      Animated.timing(op, { toValue:0,    duration:350, useNativeDriver:true }),
      Animated.timing(sc, { toValue:0.9,  duration:350, useNativeDriver:true }),
    ]).start(() => onMarkRead(notif.id));
  };

  return (
    <FadeSlide delay={delay} direction="right">
      <Animated.View style={[S.cardWrap, { transform:[{translateX:tx},{scale:sc}], opacity:op }]}>
        <LinearGradient colors={cfg.gradients} style={[S.notifCard, !notif.read && S.unreadCard]}>
          {/* Left color bar */}
          <View style={[S.colorBar, { backgroundColor:cfg.color }]}/>

          <View style={[S.iconBox, { backgroundColor:cfg.color+'25' }]}>
            <Ionicons name={cfg.icon} size={22} color={cfg.color}/>
          </View>

          <View style={{ flex:1 }}>
            <View style={S.notifTop}>
              <Text style={S.notifTitle}>{notif.title}</Text>
              {!notif.read && <View style={[S.pip, { backgroundColor:cfg.color }]}/>}
            </View>
            <Text style={S.notifBody}>{notif.body}</Text>
            <Text style={S.notifTime}>{notif.time}</Text>
          </View>

          <TouchableOpacity onPress={dismiss} style={S.dismissBtn}>
            <Ionicons name="close" size={14} color="#94A3B8"/>
          </TouchableOpacity>
        </LinearGradient>
      </Animated.View>
    </FadeSlide>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
export default function NotificationsPage() {
  const router = useRouter();
  const [notifs, setNotifs] = useState(DEMO_NOTIFICATIONS);
  const [filter, setFilter] = useState('All');

  const unread = notifs.filter(n => !n.read).length;

  const markRead = (id) => {
    setNotifs(prev => prev.filter(n => n.id !== id));
  };

  const markAllRead = () => {
    setNotifs(prev => prev.map(n => ({ ...n, read:true })));
  };

  const clearAll = () => setNotifs([]);

  const filtered = notifs.filter(n =>
    filter === 'All'    ? true :
    filter === 'Unread' ? !n.read :
    n.type === filter.toLowerCase()
  );

  return (
    <View style={S.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      {/* Header */}
      <LinearGradient colors={['#050D1F','#0A1628','#0052CC20']} style={S.header}>
        <View style={S.hRow}>
          <TouchableOpacity onPress={() => router.back()} style={S.backBtn}>
            <Ionicons name="arrow-back" size={20} color="#fff"/>
          </TouchableOpacity>
          <View style={{ flex:1 }}>
            <Text style={S.hTitle}>Notifications</Text>
            {unread > 0 && <Text style={S.hSub}>{unread} unread messages</Text>}
          </View>
          <TouchableOpacity onPress={markAllRead} style={S.markAllBtn}>
            <Ionicons name="checkmark-done" size={16} color="#10b981"/>
            <Text style={S.markAllTxt}>Mark All</Text>
          </TouchableOpacity>
        </View>

        {/* Summary pills */}
        <View style={S.summaryRow}>
          {[
            { label:'Total',   val:notifs.length,                              color:'#fff'     },
            { label:'Unread',  val:notifs.filter(n=>!n.read).length,           color:'#F59E0B'  },
            { label:'Success', val:notifs.filter(n=>n.type==='success').length, color:'#10b981'  },
            { label:'Info',    val:notifs.filter(n=>n.type==='info').length,    color:'#60A5FA'  },
          ].map((s,i) => (
            <View key={i} style={S.summaryPill}>
              <Text style={[S.summaryVal, { color:s.color }]}>{s.val}</Text>
              <Text style={S.summaryLbl}>{s.label}</Text>
            </View>
          ))}
        </View>
      </LinearGradient>

      {/* Filters */}
      <View style={S.filterWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap:8, paddingHorizontal:16, paddingVertical:12 }}>
          {['All','Unread','Success','Warning','Info'].map(f => (
            <TouchableOpacity key={f} onPress={() => setFilter(f)} style={[S.filterBtn, filter===f && S.filterActive]}>
              <Text style={[S.filterTxt, filter===f && S.filterTxtActive]}>{f}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity onPress={clearAll} style={[S.filterBtn, { backgroundColor:'#FEE2E2', borderColor:'#FECACA' }]}>
            <Ionicons name="trash-outline" size={12} color="#EF4444"/>
            <Text style={[S.filterTxt, { color:'#EF4444' }]}>Clear All</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* List */}
      <ScrollView style={{ flex:1 }} contentContainerStyle={{ padding:16, paddingBottom:100 }} showsVerticalScrollIndicator={false}>
        {filtered.length === 0 ? (
          <ScaleIn delay={100}>
            <View style={S.empty}>
              <View style={S.emptyIcon}>
                <Ionicons name="notifications-off-outline" size={48} color="#CBD5E1"/>
              </View>
              <Text style={S.emptyTxt}>No notifications</Text>
              <Text style={S.emptySub}>You're all caught up!</Text>
            </View>
          </ScaleIn>
        ) : (
          filtered.map((n,i) => (
            <NotifCard key={n.id} notif={n} onMarkRead={markRead} delay={i*70}/>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const S = StyleSheet.create({
  root: { flex:1, backgroundColor:'#F0F4FA' },

  header: { paddingTop:StatusBar.currentHeight?StatusBar.currentHeight+16:54, paddingBottom:20, paddingHorizontal:20 },
  hRow:   { flexDirection:'row', alignItems:'center', gap:12, marginBottom:16 },
  backBtn:{ width:36, height:36, borderRadius:10, backgroundColor:'rgba(255,255,255,0.12)', alignItems:'center', justifyContent:'center' },
  hTitle: { color:'#fff', fontSize:20, fontWeight:'900' },
  hSub:   { color:'rgba(255,255,255,0.5)', fontSize:11, marginTop:2 },
  markAllBtn:{ flexDirection:'row', alignItems:'center', gap:5, backgroundColor:'rgba(16,185,129,0.2)', paddingHorizontal:10, paddingVertical:7, borderRadius:10 },
  markAllTxt:{ color:'#10b981', fontSize:12, fontWeight:'700' },
  summaryRow:{ flexDirection:'row', backgroundColor:'rgba(255,255,255,0.08)', borderRadius:14, overflow:'hidden' },
  summaryPill:{ flex:1, alignItems:'center', paddingVertical:10, borderRightWidth:1, borderRightColor:'rgba(255,255,255,0.1)' },
  summaryVal: { fontSize:18, fontWeight:'900', color:'#fff' },
  summaryLbl: { fontSize:9, color:'rgba(255,255,255,0.5)', fontWeight:'600' },

  filterWrap: { backgroundColor:'#fff', borderBottomWidth:1, borderBottomColor:'#F1F5F9' },
  filterBtn:  { flexDirection:'row', alignItems:'center', gap:5, paddingHorizontal:14, paddingVertical:7, borderRadius:20, backgroundColor:'#F1F5F9', borderWidth:1.5, borderColor:'#E2E8F0' },
  filterActive: { backgroundColor:'#0052CC', borderColor:'#0052CC' },
  filterTxt:    { fontSize:12, fontWeight:'700', color:'#64748B' },
  filterTxtActive: { color:'#fff' },

  cardWrap:   { marginBottom:10 },
  notifCard:  { flexDirection:'row', alignItems:'flex-start', borderRadius:18, padding:14, gap:12, overflow:'hidden', elevation:2, shadowColor:'#000', shadowOffset:{width:0,height:2}, shadowOpacity:0.05, shadowRadius:8 },
  unreadCard: { borderWidth:1, borderColor:'rgba(0,82,204,0.15)' },
  colorBar:   { position:'absolute', left:0, top:0, bottom:0, width:4, borderTopLeftRadius:18, borderBottomLeftRadius:18 },
  iconBox:    { width:42, height:42, borderRadius:13, alignItems:'center', justifyContent:'center', marginLeft:4 },
  notifTop:   { flexDirection:'row', alignItems:'center', gap:6, marginBottom:4 },
  notifTitle: { fontSize:13, fontWeight:'800', color:'#0F172A', flex:1 },
  pip:        { width:8, height:8, borderRadius:4 },
  notifBody:  { fontSize:12, color:'#475569', lineHeight:18, marginBottom:4 },
  notifTime:  { fontSize:10, color:'#94A3B8', fontWeight:'600' },
  dismissBtn: { padding:4 },

  empty:      { alignItems:'center', paddingVertical:60, gap:12 },
  emptyIcon:  { width:80, height:80, borderRadius:24, backgroundColor:'#F1F5F9', alignItems:'center', justifyContent:'center' },
  emptyTxt:   { fontSize:18, fontWeight:'700', color:'#94A3B8' },
  emptySub:   { fontSize:13, color:'#CBD5E1' },
});