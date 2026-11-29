import React, { useState } from 'react';
import { Alert, Modal, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Activity, AlertTriangle, ArrowUpRight, BadgeCheck, Camera, Check, ChevronRight, CircleHelp, ClipboardList, FlaskConical, HeartPulse, KeyRound, Plus, Search, Send, ShieldCheck, Sparkles, Users, X } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { useApp } from '../context/AppContext';
import { Medicine, patients, pendingProfessionals, plans } from '../data/mockData';
import { askGemini, listAvailableGeminiModels, type AvailableGeminiModel } from '../services/gemini';
import { Brand } from './Brand';

const C = { primary: '#0D9488', mint: '#CCFBF1', bg: '#F8FAFC', ink: '#0F172A', muted: '#475569', line: '#E2E8F0', white: '#FFFFFF', amber: '#F59E0B', red: '#EF4444' };
const tabs = ['Catalogue', 'Scanner', 'Assistant', 'Trousse'];
const profiles = ['Usager', 'Professionnel de santé', 'Administrateur'] as const;
type ChatMessage = { role: 'user' | 'assistant'; text: string };

export function AppScreen() {
  const app = useApp();
  const [tab, setTab] = useState('Catalogue');
  const [query, setQuery] = useState('');
  const [settings, setSettings] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([{ role: 'assistant', text: 'Bonjour 👋 Je peux vous aider à comprendre les informations générales de notre catalogue. Je ne peux pas poser de diagnostic.' }]);
  const [busy, setBusy] = useState(false);
  const [lastScan, setLastScan] = useState('');
  const [medicineName, setMedicineName] = useState('');
  const [medicineDetails, setMedicineDetails] = useState('');
  const [patientReview, setPatientReview] = useState('');
  const [showReview, setShowReview] = useState(false);
  const [availableModels, setAvailableModels] = useState<AvailableGeminiModel[]>([]);
  const [modelsLoading, setModelsLoading] = useState(false);
  const [modelsError, setModelsError] = useState('');

  const filtered = app.medicines.filter((m) => (tab === 'Trousse' ? app.kit.includes(m.id) : true) && (m.name + m.ingredient + m.category).toLowerCase().includes(query.toLowerCase()));
  const sendMessage = async (text = chatInput, image?: { base64: string; mimeType: string }) => {
    if ((!text.trim() && !image) || busy) return;
    setMessages((current) => [...current, { role: 'user', text: text || 'Que voyez-vous sur cette boîte ?' }]); setChatInput(''); setBusy(true);
    let streamed = false;
    try {
      const answer = await askGemini(text || 'Décris les éléments visibles de cette boîte sans conclure sur son authenticité.', app.apiKey, image, app.model, (fragment) => {
        streamed = true;
        setMessages((current) => {
          const last = current[current.length - 1];
          if (last?.role === 'assistant') return [...current.slice(0, -1), { role: 'assistant', text: last.text + fragment }];
          return [...current, { role: 'assistant', text: fragment }];
        });
      });
      setMessages((current) => {
        if (!streamed) return [...current, { role: 'assistant', text: answer }];
        const last = current[current.length - 1];
        if (last?.role === 'assistant') return [...current.slice(0, -1), { role: 'assistant', text: answer }];
        return [...current, { role: 'assistant', text: answer }];
      });
    }
    catch (error) {
      const errorText = error instanceof Error ? error.message : 'Une erreur est survenue.';
      setMessages((current) => {
        const last = current[current.length - 1];
        if (streamed && last?.role === 'assistant') return [...current.slice(0, -1), { role: 'assistant', text: errorText }];
        return [...current, { role: 'assistant', text: errorText }];
      });
    }
    finally { setBusy(false); }
  };
  const loadModels = async () => {
    setModelsLoading(true); setModelsError('');
    try {
      const models = await listAvailableGeminiModels(app.apiKey);
      setAvailableModels(models);
      if (models.length === 0) setModelsError('Aucun modèle compatible avec generateContent n’a été renvoyé pour cette clé.');
      if (models.length > 0 && !models.some((model) => model.id === app.model)) {
        const recommended = models.find((model) => model.id === 'gemini-3.8-flash')
          || models.find((model) => model.id === 'gemini-flash-latest')
          || models[0];
        app.setModel(recommended.id);
      }
    } catch (error) {
      setModelsError(error instanceof Error ? error.message : 'Impossible de charger la liste.');
    } finally { setModelsLoading(false); }
  };
  const scan = async (source: 'camera' | 'gallery') => {
    try {
      const permission = source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) { Alert.alert('Autorisation requise', 'Autorisez l’accès à la caméra ou à la galerie dans les réglages de votre appareil.'); return; }
      const result = source === 'camera' ? await ImagePicker.launchCameraAsync({ base64: true, quality: 0.6 }) : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], base64: true, quality: 0.6 });
      if (result.canceled) return;
      const asset = result.assets[0];
      const base64 = asset.base64;
      if (!base64) return;
      setLastScan(asset.uri); setTab('Assistant');
      await sendMessage('Identifie les éléments lisibles, résume uniquement les informations visibles. Mentionne que l’image ne permet pas de valider authenticité ni posologie et demande de vérifier la notice avec un pharmacien.', { base64, mimeType: asset.mimeType ?? 'image/jpeg' });
    } catch { Alert.alert('Scan indisponible', 'La photo n’a pas pu être analysée. Réessayez.'); }
  };
  const addCatalogMedicine = () => {
    if (!medicineName.trim()) { Alert.alert('Nom requis', 'Saisissez le nom du médicament.'); return; }
    const m: Medicine = { id: 'local-' + Date.now(), name: medicineName.trim(), ingredient: medicineDetails.trim() || 'À compléter par un professionnel', category: 'À vérifier', description: medicineDetails.trim() || 'Fiche ajoutée localement, informations à vérifier.', dosage: '—', effects: 'Consultez la notice et un pharmacien.', color: C.mint };
    app.addMedicine(m); setMedicineName(''); setMedicineDetails(''); Alert.alert('Fiche ajoutée', 'La fiche est enregistrée localement et reste à valider.');
  };
  const submitReport = () => { app.addReport(); Alert.alert('Signalement enregistré', 'Merci. Votre signalement est stocké dans cette démonstration locale.'); };

  return <View className="flex-1 bg-medoc-canvas">
    <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 10, backgroundColor: C.white, borderBottomWidth: 1, borderBottomColor: C.line }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Brand /><TouchableOpacity onPress={() => setSettings(true)} style={iconButton}><KeyRound size={18} color={C.primary} /></TouchableOpacity></View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 14 }} contentContainerStyle={{ gap: 8 }}>
        {profiles.map((p) => <TouchableOpacity key={p} onPress={() => { app.setProfile(p); setTab(p === 'Usager' ? 'Catalogue' : p === 'Administrateur' ? 'Tableau de bord' : 'Espace pro'); }} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, backgroundColor: app.profile === p ? C.primary : '#F1F5F9' }}><Text style={{ color: app.profile === p ? 'white' : C.muted, fontSize: 12, fontWeight: '600' }}>{p}</Text></TouchableOpacity>)}
      </ScrollView>
    </View>
    {app.profile === 'Usager' ? <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 18, paddingBottom: 38 }}>
      {tab === 'Catalogue' || tab === 'Trousse' ? <>
        <View style={warning}><AlertTriangle size={18} color="#B45309" /><Text style={{ color: '#92400E', flex: 1, fontSize: 12, lineHeight: 18 }}>Information éducative uniquement. Pour votre santé, demandez conseil à un médecin ou pharmacien.</Text></View>
        <Text style={title}>{tab === 'Trousse' ? 'Ma trousse' : 'Bonjour, que cherchez-vous ?'}</Text><Text style={subtitle}>{tab === 'Trousse' ? 'Vos médicaments enregistrés' : 'Des informations simples, à portée de main.'}</Text>
        <View style={searchBox}><Search size={18} color="#94A3B8" /><TextInput placeholder="Rechercher un médicament..." placeholderTextColor="#94A3B8" value={query} onChangeText={setQuery} style={{ flex: 1, color: C.ink, fontSize: 14 }} /></View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 16 }}><Text style={sectionTitle}>{tab === 'Trousse' ? 'Dans votre trousse' : 'Médicaments courants'}</Text><Text style={{ color: C.muted, fontSize: 12 }}>{filtered.length} fiches</Text></View>
        {filtered.map((m) => <MedicineCard key={m.id} medicine={m} added={app.kit.includes(m.id)} onToggle={() => app.toggleKit(m.id)} />)}
        <TouchableOpacity onPress={() => setTab('Vérification')} style={[card, { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 }]}><View style={iconTile}><ShieldCheck size={20} color={C.primary} /></View><View style={{ flex: 1 }}><Text style={cardTitle}>Vérifier ou signaler</Text><Text style={smallText}>Un produit vous semble suspect ?</Text></View><ChevronRight size={18} color={C.muted} /></TouchableOpacity>
      </> : tab === 'Scanner' ? <><Text style={title}>Scanner une boîte</Text><Text style={subtitle}>L’IA décrit les éléments visibles, sans valider l’authenticité.</Text><View style={[card, { alignItems: 'center', padding: 28, marginTop: 22 }]}><View style={[iconTile, { width: 66, height: 66, borderRadius: 22 }]}><Camera size={30} color={C.primary} /></View><Text style={[cardTitle, { marginTop: 14 }]}>Une photo nette, boîte entière</Text><Text style={[smallText, { textAlign: 'center', marginTop: 6 }]}>Évitez les reflets. Ne vous fiez pas à l’image pour vérifier une contrefaçon.</Text><TouchableOpacity onPress={() => scan('camera')} style={[primaryButton, { marginTop: 20, width: '100%' }]}><Camera size={17} color="white" /><Text style={primaryText}>Ouvrir la caméra</Text></TouchableOpacity><TouchableOpacity onPress={() => scan('gallery')} style={secondaryButton}><Text style={{ color: C.primary, fontWeight: '700' }}>Choisir depuis la galerie</Text></TouchableOpacity></View></> : tab === 'Assistant' ? <><Text style={title}>Assistant MedocAI</Text><Text style={subtitle}>Posez une question générale sur un médicament.</Text><View style={warning}><CircleHelp size={17} color="#B45309" /><Text style={{ color: '#92400E', flex: 1, fontSize: 12 }}>Pas de diagnostic ni de prescription. Confirmez toujours auprès d’un professionnel.</Text></View>{lastScan ? <Text style={[smallText, { marginVertical: 8 }]}>Dernière image analysée. L’IA ne peut pas confirmer son authenticité.</Text> : null}<View style={{ gap: 10, marginVertical: 12 }}>{messages.map((message, index) => <View key={index} style={{ alignSelf: message.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '88%', padding: 13, borderRadius: 17, backgroundColor: message.role === 'user' ? C.primary : C.white, borderWidth: message.role === 'assistant' ? 1 : 0, borderColor: C.line }}><Text style={{ color: message.role === 'user' ? 'white' : C.ink, lineHeight: 21, fontSize: 14 }}>{message.text}</Text></View>)}</View>{busy ? <Text style={smallText}>MedocAI rédige une réponse…</Text> : null}<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginVertical: 8 }}>{['À quoi sert le paracétamol ?', 'Quels effets secondaires ?', 'Puis-je mélanger ces médicaments ?'].map((q) => <TouchableOpacity key={q} onPress={() => sendMessage(q)} style={{ borderWidth: 1, borderColor: C.line, backgroundColor: C.white, padding: 10, borderRadius: 16 }}><Text style={{ color: C.primary, fontSize: 12 }}>{q}</Text></TouchableOpacity>)}</ScrollView><View style={searchBox}><TextInput value={chatInput} onChangeText={setChatInput} placeholder="Votre question…" style={{ flex: 1, color: C.ink }} /><TouchableOpacity onPress={() => sendMessage()}><Send size={19} color={C.primary} /></TouchableOpacity></View></> : tab === 'Vérification' ? <><Text style={title}>Vérifier un produit</Text><Text style={subtitle}>Le contrôle visuel ne suffit pas à établir l’authenticité.</Text><View style={card}><Text style={cardTitle}>Signaler un produit suspect</Text><Text style={smallText}>Décrivez le produit et le point qui vous inquiète. Ne partagez pas de données personnelles.</Text><TextInput value={query} onChangeText={setQuery} placeholder="Nom du produit, numéro de lot, problème observé…" multiline style={[input, { minHeight: 105, textAlignVertical: 'top', marginTop: 14 }]} /><TouchableOpacity onPress={submitReport} style={primaryButton}><Text style={primaryText}>Envoyer un signalement</Text></TouchableOpacity></View><View style={warning}><AlertTriangle size={17} color="#B45309" /><Text style={{ color: '#92400E', flex: 1, fontSize: 12 }}>Ne consommez pas un produit douteux. Montrez-le à un pharmacien et contactez les autorités sanitaires locales si nécessaire.</Text></View></> : null}
    </ScrollView> : app.profile === 'Professionnel de santé' ? <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <Text style={title}>Espace professionnel</Text><Text style={subtitle}>Outils de démonstration, données fictives.</Text><View style={warning}><FlaskConical size={18} color="#B45309" /><Text style={{ color: '#92400E', flex: 1, fontSize: 12 }}>Les nouvelles fiches sont locales et non validées pour un usage clinique.</Text></View>
      <Text style={sectionTitle}>Ajouter au catalogue local</Text><View style={card}><TextInput value={medicineName} onChangeText={setMedicineName} placeholder="Nom du médicament" style={input} /><TextInput value={medicineDetails} onChangeText={setMedicineDetails} placeholder="Principe actif ou notes de vérification" style={[input, { marginTop: 10 }]} /><TouchableOpacity onPress={addCatalogMedicine} style={[primaryButton, { marginTop: 12 }]}><Plus size={17} color="white" /><Text style={primaryText}>Ajouter une fiche</Text></TouchableOpacity></View>
      <Text style={[sectionTitle, { marginTop: 20 }]}>Patients fictifs</Text>{patients.map((p) => <View key={p.name} style={[card, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}><Avatar initials={p.initials} /><View style={{ flex: 1 }}><Text style={cardTitle}>{p.name}</Text><Text style={smallText}>{p.detail}</Text></View><ChevronRight size={17} color={C.muted} /></View>)}
      <Text style={[sectionTitle, { marginTop: 20 }]}>Évaluer une réponse IA</Text><View style={card}><Text style={smallText}>Notez cette réponse de démonstration pour améliorer le suivi.</Text><View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>{['1','2','3','4','5'].map((n) => <TouchableOpacity onPress={() => setPatientReview(n + '/5')} key={n} style={{ padding: 10, borderRadius: 12, backgroundColor: patientReview.startsWith(n) ? C.mint : '#F1F5F9' }}><Text style={{ color: C.primary, fontWeight: '700' }}>{n} ★</Text></TouchableOpacity>)}</View><TextInput value={patientReview.includes('·') ? patientReview.split('·')[1] : ''} onChangeText={(v) => setPatientReview((patientReview.split('/')[0] || '5') + '/5·' + v)} placeholder="Commentaire facultatif" style={[input, { marginTop: 12 }]} /><TouchableOpacity onPress={() => { setShowReview(true); Alert.alert('Évaluation enregistrée', 'Votre avis de démonstration est conservé dans cette session.'); }} style={secondaryButton}><Text style={{ color: C.primary, fontWeight: '700' }}>{showReview ? 'Évaluation envoyée ✓' : 'Envoyer mon évaluation'}</Text></TouchableOpacity></View>
    </ScrollView> : <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <Text style={title}>Tableau de bord</Text><Text style={subtitle}>Vue de démonstration · données fictives</Text>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}><StatCard icon={<Users size={18} color={C.primary} />} value="1 284" label="Usagers" /><StatCard icon={<Activity size={18} color={C.primary} />} value="326" label="Actifs / mois" /></View><View style={{ flexDirection: 'row', gap: 10 }}><StatCard icon={<ClipboardList size={18} color={C.primary} />} value={String(app.reports)} label="Signalements" /><StatCard icon={<Sparkles size={18} color={C.primary} />} value="92 %" label="Réponses utiles" /></View>
      <Text style={[sectionTitle, { marginTop: 18 }]}>Professionnels à valider</Text>{pendingProfessionals.filter((p) => !app.approved.includes(p.name)).map((p) => <View key={p.name} style={[card, { flexDirection: 'row', alignItems: 'center', gap: 10 }]}><Avatar initials={p.initials} /><View style={{ flex: 1 }}><Text style={cardTitle}>{p.name}</Text><Text style={smallText}>{p.specialty}</Text></View><TouchableOpacity onPress={() => app.approve(p.name)} style={{ backgroundColor: C.mint, borderRadius: 12, padding: 10 }}><Check size={18} color={C.primary} /></TouchableOpacity></View>)}{pendingProfessionals.filter((p) => app.approved.includes(p.name)).map((p) => <Text key={p.name} style={[smallText, { color: C.primary, marginVertical: 5 }]}>✓ {p.name} · validé en démo</Text>)}
      <Text style={[sectionTitle, { marginTop: 18 }]}>Gestion des usagers</Text>{['Nadia E.', 'Marc B.', 'Estelle F.'].map((name) => <View key={name} style={[card, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}><View><Text style={cardTitle}>{name}</Text><Text style={smallText}>{app.suspended.includes(name) ? 'Compte suspendu' : 'Compte actif'}</Text></View><TouchableOpacity onPress={() => app.toggleSuspended(name)} style={{ padding: 9, backgroundColor: app.suspended.includes(name) ? C.mint : '#FEE2E2', borderRadius: 11 }}><Text style={{ fontSize: 12, fontWeight: '700', color: app.suspended.includes(name) ? C.primary : C.red }}>{app.suspended.includes(name) ? 'Réactiver' : 'Suspendre'}</Text></TouchableOpacity></View>)}
      <Text style={[sectionTitle, { marginTop: 18 }]}>Formules d’abonnement</Text>{plans.map((p) => <View key={p.name} style={[card, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}><View style={{ width: 10, height: 38, borderRadius: 5, backgroundColor: p.color }} /><View style={{ flex: 1 }}><Text style={cardTitle}>{p.name}</Text><Text style={smallText}>{p.detail}</Text></View><Text style={{ color: C.ink, fontWeight: '700', fontSize: 12 }}>{p.price}</Text></View>)}
    </ScrollView>}
    {app.profile === 'Usager' ? <View style={tabBar}>{tabs.map((name) => <TouchableOpacity onPress={() => setTab(name)} key={name} style={{ alignItems: 'center', flex: 1, gap: 3 }}><Text style={{ fontSize: 17, color: tab === name ? C.primary : '#94A3B8' }}>{name === 'Catalogue' ? '⌂' : name === 'Scanner' ? '▣' : name === 'Assistant' ? '✦' : '♡'}</Text><Text style={{ fontSize: 10, fontWeight: tab === name ? '700' : '500', color: tab === name ? C.primary : C.muted }}>{name}</Text></TouchableOpacity>)}</View> : null}
    <Modal visible={settings} transparent animationType="fade" onRequestClose={() => setSettings(false)}><View style={modalBackdrop}><View style={modal}><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={cardTitle}>Gemini · clé et modèle</Text><TouchableOpacity onPress={() => setSettings(false)}><X size={20} color={C.muted} /></TouchableOpacity></View><Text style={[smallText, { marginVertical: 10 }]}>{process.env.EXPO_PUBLIC_GEMINI_API_KEY ? 'Clé .env détectée pour cette compilation.' : app.apiKey ? 'Clé locale enregistrée sur cet appareil.' : 'Aucune clé détectée. Ajoutez-la ici ou dans .env.'} La clé est stockée sur cet appareil pour cette démo.</Text><TextInput value={app.apiKey} onChangeText={app.setApiKey} placeholder="Clé Gemini API" autoCapitalize="none" secureTextEntry style={input} /><Text style={[smallText, { marginTop: 12 }]}>Modèle sélectionné : <Text style={{ color: C.ink, fontWeight: '700' }}>{app.model}</Text></Text><TouchableOpacity disabled={modelsLoading} onPress={loadModels} style={[secondaryButton, { borderRadius: 12, borderWidth: 1, borderColor: C.line }]}><Text style={{ color: C.primary, fontWeight: '700' }}>{modelsLoading ? 'Chargement des modèles…' : 'Afficher les modèles disponibles'}</Text></TouchableOpacity>{modelsError ? <Text style={{ color: C.red, fontSize: 12, marginBottom: 8 }}>{modelsError}</Text> : null}<ScrollView style={{ maxHeight: 190 }} keyboardShouldPersistTaps="handled">{availableModels.map((model) => <TouchableOpacity key={model.id} onPress={() => app.setModel(model.id)} style={{ paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.line, flexDirection: 'row', gap: 8, alignItems: 'center' }}><View style={{ flex: 1 }}><Text style={{ color: C.ink, fontWeight: '700', fontSize: 13 }}>{model.name}</Text><Text style={smallText}>{model.id}</Text></View>{app.model === model.id ? <BadgeCheck size={18} color={C.primary} /> : null}</TouchableOpacity>)}</ScrollView><TouchableOpacity onPress={() => setSettings(false)} style={[primaryButton, { marginTop: 12 }]}><Text style={primaryText}>Terminé</Text></TouchableOpacity></View></View></Modal>
  </View>;
}

function MedicineCard({ medicine, added, onToggle }: { medicine: Medicine; added: boolean; onToggle: () => void }) {
  return <View style={card}><View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}><View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: medicine.color, alignItems: 'center', justifyContent: 'center' }}><HeartPulse size={20} color={C.primary} /></View><View style={{ flex: 1 }}><Text style={cardTitle}>{medicine.name}</Text><Text style={smallText}>{medicine.ingredient} · {medicine.category}</Text></View><Text style={{ color: C.primary, fontFamily: 'JetBrainsMono_500Medium', fontSize: 13 }}>{medicine.dosage}</Text></View><Text style={{ marginTop: 12, color: C.muted, fontSize: 13, lineHeight: 19 }}>{medicine.description}</Text><Text style={{ marginTop: 8, color: '#64748B', fontSize: 12, lineHeight: 17 }}>À connaître : {medicine.effects}</Text><TouchableOpacity onPress={onToggle} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 12, backgroundColor: added ? '#F1F5F9' : C.mint, paddingVertical: 10, marginTop: 12 }}><Text style={{ color: C.primary, fontSize: 13, fontWeight: '700' }}>{added ? 'Retirer de ma trousse' : 'Ajouter à ma trousse'}</Text></TouchableOpacity></View>;
}
function Avatar({ initials }: { initials: string }) { return <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: C.primary, fontWeight: '800' }}>{initials}</Text></View>; }
function StatCard({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) { return <View style={[card, { flex: 1 }]}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>{icon}<ArrowUpRight size={16} color="#94A3B8" /></View><Text style={{ fontSize: 23, fontWeight: '800', color: C.ink, marginTop: 9 }}>{value}</Text><Text style={smallText}>{label}</Text></View>; }

const iconButton = { width: 38, height: 38, borderRadius: 13, backgroundColor: '#F0FDFA', alignItems: 'center' as const, justifyContent: 'center' as const };
const warning = { flexDirection: 'row' as const, gap: 9, alignItems: 'flex-start' as const, padding: 12, borderRadius: 14, backgroundColor: '#FFFBEB', marginBottom: 16 };
const title = { fontSize: 23, fontWeight: '800' as const, fontFamily: 'PlusJakartaSans_800ExtraBold', color: C.ink, letterSpacing: -0.5, marginTop: 6 };
const subtitle = { fontSize: 13, color: C.muted, marginTop: 4, marginBottom: 14 };
const sectionTitle = { fontSize: 16, fontWeight: '800' as const, color: C.ink };
const smallText = { fontSize: 12, color: C.muted, lineHeight: 18 };
const cardTitle = { fontSize: 14, fontWeight: '800' as const, fontFamily: 'PlusJakartaSans_700Bold', color: C.ink };
const card = { backgroundColor: C.white, borderRadius: 18, padding: 15, borderWidth: 1, borderColor: C.line, marginBottom: 10, shadowColor: '#0F172A', shadowOpacity: 0.035, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 1 };
const searchBox = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10, borderRadius: 14, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, paddingHorizontal: 13, minHeight: 48 };
const input = { borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, color: C.ink, backgroundColor: C.white, fontSize: 14 };
const primaryButton = { minHeight: 46, borderRadius: 13, backgroundColor: C.primary, flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 8, paddingHorizontal: 14 };
const primaryText = { color: 'white', fontWeight: '800' as const, fontSize: 14 };
const secondaryButton = { minHeight: 44, alignItems: 'center' as const, justifyContent: 'center' as const, marginTop: 8 };
const iconTile = { width: 42, height: 42, backgroundColor: C.mint, borderRadius: 14, alignItems: 'center' as const, justifyContent: 'center' as const };
const tabBar = { flexDirection: 'row' as const, paddingHorizontal: 8, paddingTop: 10, paddingBottom: 20, backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.line };
const modalBackdrop = { flex: 1, backgroundColor: '#0F172A88', alignItems: 'center' as const, justifyContent: 'center' as const, padding: 22 };
const modal = { width: '100%' as const, backgroundColor: C.white, padding: 20, borderRadius: 20 };
