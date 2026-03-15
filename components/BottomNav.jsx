// app/components/BottomNav.jsx — Shared Bottom Navigation
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useRef } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const TABS = [
  { key:'home',     icon:'home',       label:'Home',    route:'/dashboard'      },
  { key:'schemes',  icon:'grid',       label:'Schemes', route:'/schemes'        },
  { key:'apply',    icon:'add-circle', label:'Apply',   route:'/apply',  fab:true },
  { key:'track',    icon:'location',   label:'Track',   route:'/track'          },
  { key:'profile',  icon:'person',     label:'Profile', route:'/profile'        },
];

export default function BottomNav({ active, phone }) {
  const router = useRouter();

  return (
    <View style={S.nav}>
      <View style={S.navInner}>
        {TABS.map(tab => {
          const isActive = active === tab.key;
          if (tab.fab) return (
            // <TouchableOpacity key={tab.key} onPress={() => router.push(tab.route)} style={S.fabWrap}>
            <TouchableOpacity 
                key={tab.key} 
                onPress={() => router.push({ pathname: tab.route, params: { phone } })} 
                style={S.fabWrap}
              >
              <LinearGradient colors={['#10b981','#059669']} style={S.fab}>
                <Ionicons name={tab.icon} size={30} color="#fff" />
              </LinearGradient>
            </TouchableOpacity>
          );
          return (
            // <TabItem key={tab.key} tab={tab} active={isActive} onPress={() => router.push(tab.route)} />
            <TabItem 
                  key={tab.key} 
                  tab={tab} 
                  active={isActive} 
                  onPress={() => router.push({ pathname: tab.route, params: { phone } })} 
                />
          );
        })}
      </View>
    </View>
  );
}

function TabItem({ tab, active, onPress }) {
  const sc = useRef(new Animated.Value(1)).current;
  const tap = () => {
    Animated.sequence([
      Animated.timing(sc, { toValue:0.85, duration:100, useNativeDriver:true }),
      Animated.spring(sc,  { toValue:1,   tension:200, friction:8, useNativeDriver:true }),
    ]).start();
    onPress();
  };
  return (
    <Animated.View style={{ transform:[{scale:sc}] }}>
      <TouchableOpacity onPress={tap} style={S.navItem} activeOpacity={1}>
        <View style={[S.navIconWrap, active && S.navIconWrapActive]}>
          <Ionicons
            name={active ? tab.icon : tab.icon + '-outline'}
            size={22}
            color={active ? '#0052CC' : '#94A3B8'}
          />
        </View>
        <Text style={[S.navLbl, { color: active ? '#0052CC' : '#94A3B8' }]}>{tab.label}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

const S = StyleSheet.create({
  nav: {
    position:'absolute', bottom:0, left:0, right:0,
    backgroundColor:'#fff',
    shadowColor:'#000', shadowOffset:{width:0,height:-6}, shadowOpacity:0.1, shadowRadius:20, elevation:20,
    borderTopLeftRadius:24, borderTopRightRadius:24,
  },
  navInner: { flexDirection:'row', alignItems:'center', paddingHorizontal:8, paddingBottom:12, paddingTop:8 },
  navItem:  { flex:1, alignItems:'center', gap:2 },
  navIconWrap: { width:36, height:36, borderRadius:10, alignItems:'center', justifyContent:'center' },
  navIconWrapActive: { backgroundColor:'#EFF6FF' },
  navLbl:   { fontSize:9, fontWeight:'700' },
  fabWrap:  { flex:1, alignItems:'center', marginTop:-24 },
  fab:      { width:58, height:58, borderRadius:18, alignItems:'center', justifyContent:'center', shadowColor:'#10b981', shadowOffset:{width:0,height:6}, shadowOpacity:0.45, shadowRadius:14, elevation:12 },
});