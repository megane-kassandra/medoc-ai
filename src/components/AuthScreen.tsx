import { ArrowRight, Camera, Check, Clock3, HeartPulse, LockKeyhole, Mail, MapPin, Search, ShieldCheck, Stethoscope, UserRound, X } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Profile, useApp } from '../context/AppContext';
import { Brand } from './Brand';

const C = { primary: '#0D9488', mint: '#CCFBF1', bg: '#F8FAFC', ink: '#0F172A', muted: '#475569', line: '#E2E8F0', white: '#FFFFFF', amber: '#F59E0B', blue: '#2563EB' };

export function AuthScreen() {
  const app = useApp();
  const [authOpen, setAuthOpen] = useState(false);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Profile>('Usager');
  const [specialty, setSpecialty] = useState('');
  const [city, setCity] = useState('');
  const [message, setMessage] = useState('');

  const openAuth = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    setMessage('');
    setAuthOpen(true);
  };

  const submit = () => {
    setMessage('');
    if (mode === 'login') {
      const result = app.login(email, password);
      if (!result.ok) setMessage(result.message);
      else setAuthOpen(false);
      return;
    }
    if (role === 'Professionnel de santé' && (!specialty.trim() || !city.trim())) {
      setMessage('Indiquez votre spécialité et votre ville pour la validation.');
      return;
    }
    const result = app.register({ name, email, password, profile: role, specialty: role === 'Professionnel de santé' ? specialty : undefined, city: role === 'Professionnel de santé' ? city : undefined });
    if (!result.ok) setMessage(result.message);
    else if (role === 'Professionnel de santé') {
      setMessage(result.message);
      setMode('login');
      setPassword('');
      Alert.alert('Demande enregistrée', result.message);
    } else setAuthOpen(false);
  };

  return <View style={{ flex: 1, backgroundColor: C.bg }}>
    <View style={landingHeader}>
      <Brand />
      <TouchableOpacity onPress={() => openAuth('login')} style={headerButton}><Text style={{ color: C.primary, fontWeight: '800', fontSize: 13 }}>Se connecter</Text></TouchableOpacity>
    </View>

    <ScrollView contentContainerStyle={{ paddingBottom: 36 }} showsVerticalScrollIndicator={false}>
      <View style={hero}>
        <View style={{ flex: 1 }}>
          <View style={eyebrow}><ShieldCheck size={14} color={C.primary} /><Text style={{ color: C.primary, fontWeight: '800', fontSize: 11 }}>REPÈRES SUR LES MÉDICAMENTS</Text></View>
          <Text style={heroTitle}>Comprendre les médicaments, avec plus de clarté.</Text>
          <Text style={heroSubtitle}>Recherchez une fiche, lisez les informations visibles d’une boîte et préparez vos questions pour un professionnel de santé.</Text>
          <TouchableOpacity onPress={() => openAuth('register')} style={heroButton}>
            <Text style={{ color: C.white, fontWeight: '800', fontSize: 14 }}>Créer mon espace</Text>
            <ArrowRight size={18} color={C.white} />
          </TouchableOpacity>
        </View>
        <View style={heroVisual}>
          <View style={visualRing}><View style={visualCenter}><HeartPulse size={46} color={C.primary} strokeWidth={1.8} /></View></View>
          <View style={floatingBadge}><View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center' }}><Check size={18} color={C.primary} /></View><View><Text style={{ color: C.ink, fontWeight: '800', fontSize: 12 }}>Repères de lecture</Text><Text style={{ color: C.muted, fontSize: 10, marginTop: 2 }}>À confirmer avec un pro</Text></View></View>
        </View>
      </View>

      <View style={{ paddingHorizontal: 20, marginTop: 24 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 12 }}>
          <View><Text style={sectionKicker}>NOS SERVICES</Text><Text style={sectionTitle}>Comment pouvons-nous vous aider ?</Text></View>
        </View>

        <TouchableOpacity onPress={() => openAuth('login')} activeOpacity={0.85} style={serviceCard}>
          <View style={[serviceIcon, { backgroundColor: C.mint }]}><Search size={23} color={C.primary} /></View>
          <View style={{ flex: 1 }}><Text style={cardTitle}>Catalogue des médicaments</Text><Text style={cardText}>Consultez des informations claires sur les produits courants.</Text></View>
          <ArrowRight size={18} color={C.primary} />
        </TouchableOpacity>

        <TouchableOpacity onPress={() => openAuth('login')} activeOpacity={0.85} style={serviceCard}>
          <View style={[serviceIcon, { backgroundColor: '#FFF4ED' }]}><Camera size={23} color="#EA580C" /></View>
          <View style={{ flex: 1 }}><Text style={cardTitle}>Scanner une boîte</Text><Text style={cardText}>Prenez une photo pour mieux lire les informations visibles.</Text></View>
          <ArrowRight size={18} color="#EA580C" />
        </TouchableOpacity>

        <TouchableOpacity onPress={() => openAuth('register')} activeOpacity={0.85} style={serviceCard}>
          <View style={[serviceIcon, { backgroundColor: '#EEF2FF' }]}><Stethoscope size={23} color={C.blue} /></View>
          <View style={{ flex: 1 }}><Text style={cardTitle}>Accès professionnel</Text><Text style={cardText}>Un espace dédié aux professionnels de santé validés.</Text></View>
          <ArrowRight size={18} color={C.blue} />
        </TouchableOpacity>

        <View style={trustPanel}>
          <View style={trustItem}><Text style={trustNumber}>Démo</Text><Text style={trustLabel}>Données locales</Text></View>
          <View style={trustDivider} />
          <View style={trustItem}><Text style={trustNumber}>3 profils</Text><Text style={trustLabel}>Usager · pro · admin</Text></View>
        </View>

        <View style={helpBanner}>
          <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' }}><Clock3 size={20} color={C.primary} /></View>
          <View style={{ flex: 1 }}><Text style={{ color: C.ink, fontWeight: '800', fontSize: 14 }}>Besoin d’une réponse urgente ?</Text><Text style={{ color: C.muted, fontSize: 12, marginTop: 3, lineHeight: 18 }}>Contactez un professionnel de santé ou les urgences.</Text></View>
        </View>
      </View>
    </ScrollView>

    <Modal visible={authOpen} animationType="slide" transparent onRequestClose={() => setAuthOpen(false)}>
      <KeyboardAvoidingView style={modalKeyboard} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={modalBackdrop}>
          <View style={authSheet}>
          <View style={sheetHandle} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <View><Text style={{ color: C.ink, fontWeight: '800', fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 20 }}>{mode === 'login' ? 'Bienvenue' : 'Créer un compte'}</Text><Text style={{ color: C.muted, fontSize: 12, marginTop: 3 }}>{mode === 'login' ? 'Accédez à votre espace MedocAI.' : 'Commencez simplement avec MedocAI.'}</Text></View>
            <TouchableOpacity onPress={() => setAuthOpen(false)} style={closeButton}><X size={19} color={C.muted} /></TouchableOpacity>
          </View>

          <View style={modeTabs}>
            {(['login', 'register'] as const).map((item) => <TouchableOpacity key={item} onPress={() => { setMode(item); setMessage(''); }} style={[modeTab, mode === item && modeTabActive]}><Text style={{ color: mode === item ? C.primary : C.muted, fontWeight: '800', fontSize: 13 }}>{item === 'login' ? 'Se connecter' : 'Créer un compte'}</Text></TouchableOpacity>)}
          </View>

          <ScrollView style={authFormScroll} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 12 }}>
            {mode === 'register' ? <><View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>{(['Usager', 'Professionnel de santé'] as const).map((item) => <TouchableOpacity key={item} onPress={() => setRole(item)} style={[roleCard, role === item && roleCardActive]}>{item === 'Usager' ? <UserRound size={19} color={role === item ? C.primary : C.muted} /> : <Stethoscope size={19} color={role === item ? C.primary : C.muted} />}<Text style={{ color: role === item ? C.primary : C.muted, fontWeight: '800', fontSize: 11, textAlign: 'center' }}>{item}</Text></TouchableOpacity>)}</View><TextInput value={name} onChangeText={setName} placeholder="Nom complet" placeholderTextColor="#94A3B8" style={authInput} /></> : null}
            <View style={inputRow}><Mail size={17} color="#94A3B8" /><TextInput value={email} onChangeText={setEmail} placeholder="Adresse électronique" placeholderTextColor="#94A3B8" autoCapitalize="none" keyboardType="email-address" style={inputFlex} /></View>
            <View style={[inputRow, { marginTop: 10 }]}><LockKeyhole size={17} color="#94A3B8" /><TextInput value={password} onChangeText={setPassword} placeholder="Mot de passe" placeholderTextColor="#94A3B8" secureTextEntry style={inputFlex} /></View>
            {mode === 'register' && role === 'Professionnel de santé' ? <><View style={[inputRow, { marginTop: 10 }]}><Stethoscope size={17} color="#94A3B8" /><TextInput value={specialty} onChangeText={setSpecialty} placeholder="Spécialité" placeholderTextColor="#94A3B8" style={inputFlex} /></View><View style={[inputRow, { marginTop: 10 }]}><MapPin size={17} color="#94A3B8" /><TextInput value={city} onChangeText={setCity} placeholder="Ville / établissement" placeholderTextColor="#94A3B8" style={inputFlex} /></View><View style={validationNotice}><ShieldCheck size={16} color="#B45309" /><Text style={{ flex: 1, color: '#92400E', fontSize: 11, lineHeight: 16 }}>Votre compte sera vérifié par un administrateur.</Text></View></> : null}
            {message ? <Text style={messageBox}>{message}</Text> : null}
            <TouchableOpacity onPress={submit} style={submitButton}><Check size={18} color="white" /><Text style={{ color: C.white, fontWeight: '800', fontSize: 14 }}>{mode === 'login' ? 'Se connecter' : 'Créer mon compte'}</Text></TouchableOpacity>
            {mode === 'login' ? <Text style={{ color: C.muted, textAlign: 'center', fontSize: 11, marginTop: 12 }}>Démo admin : admin@medoc.ai · admin123</Text> : null}
          </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  </View>;
}

const landingHeader = { height: 68, paddingHorizontal: 20, flexDirection: 'row' as const, justifyContent: 'space-between' as const, alignItems: 'center' as const, backgroundColor: C.white, borderBottomWidth: 1, borderBottomColor: C.line };
const headerButton = { height: 40, paddingHorizontal: 14, borderRadius: 12, backgroundColor: C.mint, alignItems: 'center' as const, justifyContent: 'center' as const };
const hero = { backgroundColor: '#EAF8F5', paddingHorizontal: 20, paddingTop: 32, paddingBottom: 22, overflow: 'hidden' as const };
const eyebrow = { alignSelf: 'flex-start' as const, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 7, backgroundColor: C.white, borderRadius: 20, paddingHorizontal: 11, height: 30, borderWidth: 1, borderColor: '#CDEBE5' };
const heroTitle = { marginTop: 14, maxWidth: 420, color: C.ink, fontSize: 32, lineHeight: 39, letterSpacing: -1.2, fontFamily: 'PlusJakartaSans_800ExtraBold' };
const heroSubtitle = { marginTop: 12, maxWidth: 430, color: C.muted, fontSize: 14, lineHeight: 22 };
const heroButton = { marginTop: 18, height: 50, alignSelf: 'flex-start' as const, borderRadius: 14, backgroundColor: C.primary, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10, paddingHorizontal: 18 };
const heroVisual = { height: 174, alignItems: 'center' as const, justifyContent: 'center' as const, marginTop: 18 };
const visualRing = { width: 150, height: 150, borderRadius: 75, backgroundColor: '#D9F3EE', alignItems: 'center' as const, justifyContent: 'center' as const, borderWidth: 18, borderColor: '#F5FCFA' };
const visualCenter = { width: 82, height: 82, borderRadius: 41, backgroundColor: C.white, alignItems: 'center' as const, justifyContent: 'center' as const, shadowColor: C.ink, shadowOpacity: 0.08, shadowRadius: 12, elevation: 3 };
const floatingBadge = { position: 'absolute' as const, right: 2, bottom: 12, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8, borderRadius: 16, backgroundColor: C.white, padding: 9, shadowColor: C.ink, shadowOpacity: 0.1, shadowRadius: 12, elevation: 4 };
const sectionKicker = { color: C.primary, fontSize: 10, fontWeight: '800' as const, letterSpacing: 1.2, marginBottom: 4 };
const sectionTitle = { color: C.ink, fontSize: 20, lineHeight: 26, fontFamily: 'PlusJakartaSans_800ExtraBold' };
const serviceCard = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12, minHeight: 92, backgroundColor: C.white, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 14, marginBottom: 10 };
const serviceIcon = { width: 48, height: 48, borderRadius: 16, alignItems: 'center' as const, justifyContent: 'center' as const };
const cardTitle = { color: C.ink, fontSize: 14, fontFamily: 'PlusJakartaSans_700Bold' };
const cardText = { color: C.muted, fontSize: 12, lineHeight: 18, marginTop: 4, paddingRight: 4 };
const trustPanel = { marginTop: 8, minHeight: 92, borderRadius: 18, backgroundColor: '#102A43', flexDirection: 'row' as const, alignItems: 'center' as const, paddingHorizontal: 18 };
const trustItem = { flex: 1, alignItems: 'center' as const };
const trustNumber = { color: C.white, fontSize: 17, fontWeight: '800' as const };
const trustLabel = { color: '#CDE3F0', fontSize: 10, marginTop: 5 };
const trustDivider = { width: 1, height: 42, backgroundColor: '#35516B', marginHorizontal: 10 };
const helpBanner = { marginTop: 12, borderRadius: 18, backgroundColor: '#EAF8F5', padding: 14, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12 };
const modalBackdrop = { flex: 1, backgroundColor: '#0F172A88', justifyContent: 'flex-end' as const };
const modalKeyboard = { flex: 1 };
const authSheet = { maxHeight: '92%', flexShrink: 1, backgroundColor: C.white, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 20, paddingTop: 9, paddingBottom: Platform.OS === 'ios' ? 20 : 12 };
const authFormScroll = { flexShrink: 1, minHeight: 0 };
const sheetHandle = { width: 42, height: 5, borderRadius: 3, backgroundColor: C.line, alignSelf: 'center' as const, marginBottom: 14 };
const closeButton = { width: 38, height: 38, borderRadius: 19, backgroundColor: '#F1F5F9', alignItems: 'center' as const, justifyContent: 'center' as const };
const modeTabs = { flexDirection: 'row' as const, backgroundColor: '#F1F5F9', borderRadius: 14, padding: 4, marginBottom: 12 };
const modeTab = { flex: 1, alignItems: 'center' as const, paddingVertical: 10, borderRadius: 11 };
const modeTabActive = { backgroundColor: C.white };
const roleCard = { flex: 1, minHeight: 68, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 5, borderRadius: 15, borderWidth: 1, borderColor: C.line, backgroundColor: C.white };
const roleCardActive = { borderColor: C.primary, backgroundColor: C.mint };
const authInput = { height: 48, borderWidth: 1, borderColor: C.line, borderRadius: 13, paddingHorizontal: 13, color: C.ink, backgroundColor: C.white, fontSize: 14, marginBottom: 10 };
const inputRow = { height: 48, borderWidth: 1, borderColor: C.line, borderRadius: 13, paddingHorizontal: 13, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 9, backgroundColor: C.white };
const inputFlex = { flex: 1, color: C.ink, fontSize: 14 };
const validationNotice = { flexDirection: 'row' as const, alignItems: 'flex-start' as const, gap: 8, backgroundColor: '#FFFBEB', padding: 10, borderRadius: 12, marginTop: 10 };
const messageBox = { color: C.ink, backgroundColor: '#FFF7ED', borderRadius: 10, padding: 10, marginTop: 12, fontSize: 12, lineHeight: 17 };
const submitButton = { height: 50, backgroundColor: C.primary, borderRadius: 14, alignItems: 'center' as const, justifyContent: 'center' as const, flexDirection: 'row' as const, gap: 8, marginTop: 14 };
