import { Cross, Sparkles } from 'lucide-react-native';
import { Text, View } from 'react-native';
export function Brand() {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
    <View style={{ width: 36, height: 36, borderRadius: 13, backgroundColor: '#CCFBF1', alignItems: 'center', justifyContent: 'center' }}>
      <Cross size={21} color="#0D9488" strokeWidth={3} /><Sparkles size={12} color="#0D9488" style={{ position: 'absolute', top: 1, right: 1 }} />
    </View>
    <Text style={{ fontSize: 21, fontWeight: '800', letterSpacing: -0.8, fontFamily: 'PlusJakartaSans_800ExtraBold' }}><Text style={{ color: '#0F172A' }}>Medoc</Text><Text style={{ color: '#0D9488' }}>AI</Text></Text>
  </View>;
}
