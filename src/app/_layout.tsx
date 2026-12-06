import { useEffect } from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { AppProvider } from '../context/AppContext';
import '../global.css';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  useEffect(() => { SplashScreen.hideAsync().catch(() => undefined); }, []);
  return <AppProvider><Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#F8FAFC' } }} /></AppProvider>;
}
