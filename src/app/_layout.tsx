import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { useFonts as useInter, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { useFonts as useJakarta, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans';
import { useFonts as useJetBrains, JetBrainsMono_500Medium } from '@expo-google-fonts/jetbrains-mono';
import * as SplashScreen from 'expo-splash-screen';
import { AppProvider } from '../context/AppContext';
import '../global.css';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const [interLoaded] = useInter({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  const [jakartaLoaded] = useJakarta({ PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold });
  const [monoLoaded] = useJetBrains({ JetBrainsMono_500Medium });
  useEffect(() => { if (interLoaded && jakartaLoaded && monoLoaded) SplashScreen.hideAsync().catch(() => undefined); }, [interLoaded, jakartaLoaded, monoLoaded]);
  if (!interLoaded || !jakartaLoaded || !monoLoaded) return null;
  return <AppProvider><Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#F8FAFC' } }} /></AppProvider>;
}
