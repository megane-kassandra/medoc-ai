import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { medicines as initialMedicines, Medicine } from '../data/mockData';

export type Profile = 'Usager' | 'Professionnel de santé' | 'Administrateur';
type AppState = { profile: Profile; setProfile: (value: Profile) => void; medicines: Medicine[]; addMedicine: (medicine: Medicine) => void; kit: string[]; toggleKit: (id: string) => void; apiKey: string; setApiKey: (key: string) => void; model: string; setModel: (model: string) => void; approved: string[]; approve: (name: string) => void; suspended: string[]; toggleSuspended: (name: string) => void; reports: number; addReport: () => void };
const Context = createContext<AppState | null>(null);

export function AppProvider({ children }: React.PropsWithChildren) {
  const [profile, setProfileState] = useState<Profile>('Usager');
  const [medicines, setMedicines] = useState(initialMedicines);
  const [kit, setKit] = useState<string[]>(['para', 'smecta']);
  const [apiKey, setApiKeyState] = useState(process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '');
  const [model, setModelState] = useState(process.env.EXPO_PUBLIC_GEMINI_MODEL ?? 'gemini-3.8-flash');
  const [approved, setApproved] = useState<string[]>([]);
  const [suspended, setSuspended] = useState<string[]>([]);
  const [reports, setReports] = useState(3);

  useEffect(() => { AsyncStorage.multiGet(['profile','kit','medicines','apiKey','model','approved','suspended','reports']).then((entries) => {
    const values = Object.fromEntries(entries);
    if (values.profile) setProfileState(JSON.parse(values.profile));
    if (values.kit) setKit(JSON.parse(values.kit));
    if (values.medicines) setMedicines(JSON.parse(values.medicines));
    // An environment key added for this build takes precedence over any older
    // key left in AsyncStorage. A key entered in Settings still works live.
    if (values.apiKey && !process.env.EXPO_PUBLIC_GEMINI_API_KEY) setApiKeyState(JSON.parse(values.apiKey));
    if (values.model && !process.env.EXPO_PUBLIC_GEMINI_MODEL) setModelState(JSON.parse(values.model));
    if (values.approved) setApproved(JSON.parse(values.approved));
    if (values.suspended) setSuspended(JSON.parse(values.suspended));
    if (values.reports) setReports(JSON.parse(values.reports));
  }).catch(() => undefined); }, []);
  const persist = (key: string, value: unknown) => AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => undefined);
  const value = useMemo<AppState>(() => ({ profile, setProfile: (v) => { setProfileState(v); persist('profile', v); }, medicines,
    addMedicine: (m) => setMedicines((current) => { const next = [m, ...current]; persist('medicines', next); return next; }),
    kit, toggleKit: (id) => setKit((current) => { const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id]; persist('kit', next); return next; }),
    apiKey, setApiKey: (v) => { setApiKeyState(v); persist('apiKey', v); }, model, setModel: (v) => { setModelState(v); persist('model', v); }, approved, approve: (name) => setApproved((current) => { const next = [...current, name]; persist('approved', next); return next; }),
    suspended, toggleSuspended: (name) => setSuspended((current) => { const next = current.includes(name) ? current.filter((item) => item !== name) : [...current, name]; persist('suspended', next); return next; }),
    reports, addReport: () => setReports((n) => { persist('reports', n + 1); return n + 1; }),
  }), [profile, medicines, kit, apiKey, model, approved, suspended, reports]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useApp() { const context = useContext(Context); if (!context) throw new Error('useApp doit être utilisé dans AppProvider'); return context; }
