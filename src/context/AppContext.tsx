import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { medicines as initialMedicines, Medicine } from '../data/mockData';

export type Profile = 'Usager' | 'Professionnel de santé' | 'Administrateur';
export type Account = {
  id: string;
  name: string;
  email: string;
  password: string;
  profile: Profile;
  specialty?: string;
  city?: string;
  approved: boolean;
  suspended: boolean;
};
export type Session = { id: string; name: string; email: string; profile: Profile } | null;

type AppState = {
  profile: Profile;
  setProfile: (value: Profile) => void;
  session: Session;
  accounts: Account[];
  register: (account: Omit<Account, 'id' | 'approved' | 'suspended'>) => { ok: boolean; message: string };
  login: (email: string, password: string) => { ok: boolean; message: string };
  logout: () => void;
  approveProfessional: (id: string) => void;
  toggleSuspended: (name: string) => void;
  suspended: string[];
  pendingProfessionals: Account[];
  medicines: Medicine[];
  addMedicine: (medicine: Medicine) => void;
  kit: string[];
  toggleKit: (id: string) => void;
  apiKey: string;
  setApiKey: (key: string) => void;
  model: string;
  setModel: (model: string) => void;
  approved: string[];
  approve: (name: string) => void;
  reports: number;
  addReport: () => void;
};

const Context = createContext<AppState | null>(null);

const demoAccounts: Account[] = [
  { id: 'admin', name: 'Administrateur MedocAI', email: 'admin@medoc.ai', password: 'admin123', profile: 'Administrateur', approved: true, suspended: false },
  { id: 'user', name: 'Amina Diallo', email: 'amina@medoc.ai', password: 'medoc123', profile: 'Usager', approved: true, suspended: false },
  { id: 'pro-pending', name: 'Dr. Mireille Tchoumi', email: 'mireille@medoc.ai', password: 'medoc123', profile: 'Professionnel de santé', specialty: 'Pharmacienne', city: 'Yaoundé', approved: false, suspended: false },
];

export function AppProvider({ children }: React.PropsWithChildren) {
  const [profile, setProfileState] = useState<Profile>('Usager');
  const [session, setSession] = useState<Session>(null);
  const [accounts, setAccounts] = useState<Account[]>(demoAccounts);
  const [medicines, setMedicines] = useState(initialMedicines);
  const [kit, setKit] = useState<string[]>(['para', 'smecta']);
  const [apiKey, setApiKeyState] = useState(process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '');
  const [model, setModelState] = useState(process.env.EXPO_PUBLIC_GEMINI_MODEL ?? 'gemini-3.8-flash');
  const [approved, setApproved] = useState<string[]>([]);
  const [suspended, setSuspended] = useState<string[]>([]);
  const [reports, setReports] = useState(3);

  useEffect(() => { AsyncStorage.multiGet(['session','accounts','profile','kit','medicines','apiKey','model','approved','suspended','reports']).then((entries) => {
    const values = Object.fromEntries(entries);
    if (values.session) setSession(JSON.parse(values.session));
    if (values.accounts) setAccounts(JSON.parse(values.accounts));
    if (values.profile) setProfileState(JSON.parse(values.profile));
    if (values.kit) setKit(JSON.parse(values.kit));
    if (values.medicines) setMedicines(JSON.parse(values.medicines));
    if (values.apiKey && !process.env.EXPO_PUBLIC_GEMINI_API_KEY) setApiKeyState(JSON.parse(values.apiKey));
    if (values.model && !process.env.EXPO_PUBLIC_GEMINI_MODEL) setModelState(JSON.parse(values.model));
    if (values.approved) setApproved(JSON.parse(values.approved));
    if (values.suspended) setSuspended(JSON.parse(values.suspended));
    if (values.reports) setReports(JSON.parse(values.reports));
  }).catch(() => undefined); }, []);

  const persist = (key: string, value: unknown) => AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => undefined);

  const register = (input: Omit<Account, 'id' | 'approved' | 'suspended'>) => {
    const email = input.email.trim().toLowerCase();
    if (!input.name.trim() || !email || !input.password) return { ok: false, message: 'Veuillez renseigner tous les champs requis.' };
    if (accounts.some((account) => account.email.toLowerCase() === email)) return { ok: false, message: 'Un compte existe déjà avec cette adresse.' };
    if (input.password.length < 6) return { ok: false, message: 'Le mot de passe doit contenir au moins 6 caractères.' };
    const account: Account = { ...input, id: 'account-' + Date.now(), email, approved: input.profile !== 'Professionnel de santé', suspended: false };
    const next = [account, ...accounts];
    setAccounts(next); persist('accounts', next);
    if (input.profile === 'Professionnel de santé') {
      return { ok: true, message: 'Votre demande est envoyée. Un administrateur doit valider votre compte.' };
    }
    const sessionValue: Session = { id: account.id, name: account.name, email: account.email, profile: account.profile };
    setSession(sessionValue); setProfileState(account.profile); persist('session', sessionValue); persist('profile', account.profile);
    return { ok: true, message: 'Votre compte est prêt.' };
  };

  const login = (email: string, password: string) => {
    const account = accounts.find((item) => item.email.toLowerCase() === email.trim().toLowerCase());
    if (!account || account.password !== password) return { ok: false, message: 'Adresse électronique ou mot de passe incorrect.' };
    if (account.suspended) return { ok: false, message: 'Ce compte est suspendu. Contactez l’administrateur.' };
    if (account.profile === 'Professionnel de santé' && !account.approved) return { ok: false, message: 'Votre compte professionnel est en attente de validation.' };
    const sessionValue: Session = { id: account.id, name: account.name, email: account.email, profile: account.profile };
    setSession(sessionValue); setProfileState(account.profile); persist('session', sessionValue); persist('profile', account.profile);
    return { ok: true, message: 'Connexion réussie.' };
  };

  const logout = () => { setSession(null); setProfileState('Usager'); persist('session', null); persist('profile', 'Usager'); };
  const approveProfessional = (id: string) => {
    const next = accounts.map((account) => account.id === id ? { ...account, approved: true } : account);
    setAccounts(next); persist('accounts', next);
  };

  const value: AppState = ({
    profile, session, accounts, register, login, logout, approveProfessional,
    setProfile: (v) => {
      const account = accounts.find((item) => item.profile === v && item.approved && !item.suspended && !suspended.includes(item.name));
      if (!account) return;
      const nextSession: Session = { id: account.id, name: account.name, email: account.email, profile: account.profile };
      setSession(nextSession);
      setProfileState(account.profile);
      persist('session', nextSession);
      persist('profile', account.profile);
    },
    pendingProfessionals: accounts.filter((account) => account.profile === 'Professionnel de santé' && !account.approved),
    medicines,
    addMedicine: (m) => setMedicines((current) => { const next = [m, ...current]; persist('medicines', next); return next; }),
    kit, toggleKit: (id) => setKit((current) => { const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id]; persist('kit', next); return next; }),
    apiKey, setApiKey: (v) => { setApiKeyState(v); persist('apiKey', v); },
    model, setModel: (v) => { setModelState(v); persist('model', v); },
    approved, approve: (name) => setApproved((current) => { const next = [...current, name]; persist('approved', next); return next; }),
    suspended, toggleSuspended: (name) => setSuspended((current) => { const next = current.includes(name) ? current.filter((item) => item !== name) : [...current, name]; persist('suspended', next); return next; }),
    reports, addReport: () => setReports((n) => { persist('reports', n + 1); return n + 1; }),
  });

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useApp() { const context = useContext(Context); if (!context) throw new Error('useApp doit être utilisé dans AppProvider'); return context; }
