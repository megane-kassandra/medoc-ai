import React, { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Modal, Platform, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Activity, AlertTriangle, ArrowUpRight, BadgeCheck, Bell, Camera, Check, ChevronDown, ChevronRight, CircleHelp, ClipboardList, FlaskConical, HeartPulse, KeyRound, LogOut, Plus, Search, Send, ShieldCheck, Sparkles, Users, X } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { useApp } from '../context/AppContext';
import { Medicine, patients, plans } from '../data/mockData';
import { askGemini, listAvailableGeminiModels, type AvailableGeminiModel } from '../services/gemini';
import { Brand } from './Brand';
import { AuthScreen } from './AuthScreen';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const C = { primary: '#0D9488', mint: '#CCFBF1', bg: '#F8FAFC', ink: '#0F172A', muted: '#475569', line: '#E2E8F0', white: '#FFFFFF', amber: '#F59E0B', red: '#EF4444' };
type ChatMessage = { role: 'user' | 'assistant'; text: string };

export function AppScreen() {
  const app = useApp();
  const insets = useSafeAreaInsets();
  const chatScroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [tab, setTab] = useState('Accueil');
  const [query, setQuery] = useState('');
  const [reportText, setReportText] = useState('');
  const [settings, setSettings] = useState(false);
  const [profilePicker, setProfilePicker] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([{ role: 'assistant', text: 'Bonjour 👋 Je peux vous aider à comprendre les informations générales du catalogue. Je ne peux pas poser de diagnostic.' }]);
  const [busy, setBusy] = useState(false);
  const [lastScan, setLastScan] = useState('');
  const [medicineName, setMedicineName] = useState('');
  const [medicineDetails, setMedicineDetails] = useState('');
  const [patientReview, setPatientReview] = useState('');
  const [showReview, setShowReview] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('Tous');
  const [availableModels, setAvailableModels] = useState<AvailableGeminiModel[]>([]);
  const [modelsLoading, setModelsLoading] = useState(false);
  const [modelsError, setModelsError] = useState('');

  const categories = useMemo(() => ['Tous', ...new Set(app.medicines.map((medicine) => medicine.category))], [app.medicines]);
  const filtered = app.medicines.filter((medicine) =>
    (tab !== 'Trousse' || app.kit.includes(medicine.id))
    && (selectedCategory === 'Tous' || medicine.category === selectedCategory)
    && (medicine.name + medicine.ingredient + medicine.category).toLowerCase().includes(query.toLowerCase()),
  );

  const sendMessage = async (text = chatInput, image?: { base64: string; mimeType: string }) => {
    if ((!text.trim() && !image) || busy) return;
    setMessages((current) => [...current, { role: 'user', text: text || 'Que voyez-vous sur cette boîte ?' }]);
    setChatInput('');
    setBusy(true);
    let streamed = false;
    try {
      const answer = await askGemini(
        text || 'Décris les éléments visibles de cette boîte sans conclure sur son authenticité.',
        app.apiKey,
        image,
        app.model,
        (fragment) => {
          streamed = true;
          setMessages((current) => {
            const last = current[current.length - 1];
            if (last?.role === 'assistant') return [...current.slice(0, -1), { role: 'assistant', text: last.text + fragment }];
            return [...current, { role: 'assistant', text: fragment }];
          });
        },
      );
      setMessages((current) => {
        if (!streamed) return [...current, { role: 'assistant', text: answer }];
        const last = current[current.length - 1];
        if (last?.role === 'assistant') return [...current.slice(0, -1), { role: 'assistant', text: answer }];
        return [...current, { role: 'assistant', text: answer }];
      });
    } catch (error) {
      const errorText = error instanceof Error ? error.message : 'Une erreur est survenue.';
      setMessages((current) => {
        const last = current[current.length - 1];
        if (streamed && last?.role === 'assistant') return [...current.slice(0, -1), { role: 'assistant', text: errorText }];
        return [...current, { role: 'assistant', text: errorText }];
      });
    } finally {
      setBusy(false);
    }
  };

  const loadModels = async () => {
    setModelsLoading(true);
    setModelsError('');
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
    } finally {
      setModelsLoading(false);
    }
  };

  const scan = async (source: 'camera' | 'gallery') => {
    try {
      const permission = source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Autorisation requise', 'Autorisez l’accès à la caméra ou à la galerie dans les réglages de votre appareil.');
        return;
      }
      const result = source === 'camera'
        ? await ImagePicker.launchCameraAsync({ base64: true, quality: 0.6 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], base64: true, quality: 0.6 });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!asset.base64) return;
      setLastScan(asset.uri);
      setTab('Assistant');
      await sendMessage(
        'Identifie les éléments lisibles et résume uniquement les informations visibles. Précise que la photo ne permet pas de confirmer l’authenticité ni la posologie et recommande de vérifier la notice avec un pharmacien.',
        { base64: asset.base64, mimeType: asset.mimeType ?? 'image/jpeg' },
      );
    } catch {
      Alert.alert('Scan indisponible', 'La photo n’a pas pu être analysée. Réessayez.');
    }
  };

  const addCatalogMedicine = () => {
    if (!medicineName.trim()) {
      Alert.alert('Nom requis', 'Saisissez le nom du médicament.');
      return;
    }
    const medicine: Medicine = {
      id: 'local-' + Date.now(),
      name: medicineName.trim(),
      ingredient: medicineDetails.trim() || 'À compléter par un professionnel',
      category: 'À vérifier',
      description: medicineDetails.trim() || 'Fiche ajoutée localement, informations à vérifier.',
      dosage: '—',
      effects: 'Consultez la notice et un pharmacien.',
      color: C.mint,
    };
    app.addMedicine(medicine);
    setMedicineName('');
    setMedicineDetails('');
    Alert.alert('Fiche ajoutée', 'La fiche est enregistrée localement et reste à valider.');
  };

  const submitReport = () => {
    if (!reportText.trim()) {
      Alert.alert('Description requise', 'Décrivez brièvement le produit ou le problème observé.');
      return;
    }
    app.addReport();
    setReportText('');
    Alert.alert('Signalement enregistré', 'Merci. Votre signalement est stocké dans cette démonstration locale.');
  };

  if (!app.session) return <AuthScreen />;

  const destinations = [
    { name: 'Accueil', label: 'Accueil', icon: HeartPulse },
    app.profile === 'Usager'
      ? { name: 'Catalogue', label: 'Catalogue', icon: Search }
      : app.profile === 'Professionnel de santé'
        ? { name: 'Espace professionnel', label: 'Espace pro', icon: FlaskConical }
        : { name: 'Tableau de bord', label: 'Admin', icon: Activity },
    ...(app.profile === 'Usager' ? [{ name: 'Scanner', label: 'Scanner', icon: Camera }] : []),
    { name: 'Assistant', label: 'Assistant', icon: Sparkles },
  ];

  return <View className="flex-1 bg-medoc-canvas">
    <View style={[header, { paddingTop: Math.max(insets.top, 10) }]}>
      <View style={headerTop}>
        <Brand />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {app.profile === 'Administrateur' ? <TouchableOpacity accessibilityLabel="Demandes à valider" onPress={() => setTab('Tableau de bord')} style={[iconButton, { position: 'relative' }]}><Bell size={18} color={C.primary} />{app.pendingProfessionals.length > 0 ? <View style={badge}><Text style={badgeText}>{app.pendingProfessionals.length}</Text></View> : null}</TouchableOpacity> : null}
          <TouchableOpacity accessibilityLabel="Réglages Gemini" onPress={() => setSettings(true)} style={iconButton}><KeyRound size={18} color={C.primary} /></TouchableOpacity>
          <TouchableOpacity accessibilityLabel="Se déconnecter" onPress={app.logout} style={iconButton}><LogOut size={18} color={C.muted} /></TouchableOpacity>
        </View>
      </View>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Changer de profil de démonstration" onPress={() => setProfilePicker(true)} style={accountPill}>
        <View style={accountAvatar}><Text style={{ color: C.primary, fontWeight: '800', fontSize: 12 }}>{app.session.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</Text></View>
        <View style={{ flex: 1 }}><Text numberOfLines={1} style={accountName}>{app.session.name}</Text><Text style={accountRole}>{app.profile}</Text></View>
        {app.profile === 'Professionnel de santé' && !app.session.id.startsWith('admin') ? <View style={pendingPill}><Text style={pendingPillText}>Compte vérifié</Text></View> : null}
        <ChevronDown size={16} color={C.muted} />
      </TouchableOpacity>
    </View>

    {tab === 'Assistant' ? <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView ref={chatScroll} onContentSizeChange={() => chatScroll.current?.scrollToEnd({ animated: false })} keyboardShouldPersistTaps="handled" contentContainerStyle={pageContent}>
        <Text style={title}>Assistant MedocAI</Text>
        <Text style={subtitle}>Des informations générales, pas un diagnostic.</Text>
        <View style={warning}><CircleHelp size={17} color="#B45309" /><Text style={warningText}>Confirmez toujours une information de santé auprès d’un médecin ou d’un pharmacien.</Text></View>
        {lastScan ? <View style={scanNote}><Image accessibilityLabel="Photo envoyée pour lecture" source={{ uri: lastScan }} style={scanThumbnail} /><Text style={scanNoteText}>Photo analysée · l’IA ne confirme pas l’authenticité du produit.</Text></View> : null}
        <View style={{ gap: 10, marginTop: 8 }}>
          {messages.map((message, index) => <ChatBubble key={index} message={message} />)}
          {busy ? <View style={typing}><ActivityIndicator size="small" color={C.primary} /><Text style={smallText}>MedocAI rédige…</Text></View> : null}
        </View>
        {!busy && messages.length === 1 ? <View style={suggestionWrap}>{['À quoi sert le paracétamol ?', 'Quels effets secondaires ?', 'Comment lire une notice ?'].map((suggestion) => <TouchableOpacity key={suggestion} onPress={() => sendMessage(suggestion)} style={suggestionChip}><Text style={suggestionText}>{suggestion}</Text></TouchableOpacity>)}</View> : null}
      </ScrollView>
      <View style={composerWrap}>
        <TextInput
          value={chatInput}
          onChangeText={setChatInput}
          onSubmitEditing={() => sendMessage()}
          placeholder="Écrivez votre question…"
          placeholderTextColor="#94A3B8"
          returnKeyType="send"
          multiline
          style={composerInput}
        />
        <TouchableOpacity accessibilityLabel="Envoyer la question" disabled={busy || !chatInput.trim()} onPress={() => sendMessage()} style={[sendButton, (busy || !chatInput.trim()) && { opacity: 0.45 }]}><Send size={18} color={C.white} /></TouchableOpacity>
      </View>
    </KeyboardAvoidingView> : <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={pageContent} showsVerticalScrollIndicator={false}>
      {tab === 'Accueil' ? <>
        <View style={welcomeCard}><Text style={welcomeEyebrow}>VOTRE ESPACE SANTÉ</Text><Text style={welcomeTitle}>Bonjour, {app.session.name.split(' ')[0]} 👋</Text><Text style={welcomeDescription}>Comment pouvons-nous vous aider aujourd’hui ?</Text></View>
        {app.profile === 'Usager' ? <>
          <Text style={sectionTitle}>Accès rapide</Text>
          <ActionCard icon={<Search size={20} color={C.primary} />} tint="#F0FDFA" title="Explorer le catalogue" description="Fiches d’information sur les médicaments" onPress={() => setTab('Catalogue')} />
          <ActionCard icon={<Camera size={20} color="#EA580C" />} tint="#FFF7ED" title="Scanner une boîte" description="Lire les informations visibles sur une photo" onPress={() => setTab('Scanner')} />
          <ActionCard icon={<HeartPulse size={20} color="#7C3AED" />} tint="#F5F3FF" title="Ma trousse" description={app.kit.length + ' médicament(s) enregistré(s)'} onPress={() => setTab('Trousse')} />
          <TouchableOpacity onPress={() => setTab('Vérification')} style={secondaryAction}><ShieldCheck size={17} color={C.primary} /><Text style={{ color: C.primary, fontSize: 13, fontWeight: '700' }}>Vérifier ou signaler un produit</Text><ChevronRight size={17} color={C.primary} /></TouchableOpacity>
        </> : app.profile === 'Professionnel de santé' ? <>
          <Text style={sectionTitle}>Vos outils</Text>
          <ActionCard icon={<FlaskConical size={20} color={C.primary} />} tint="#F0FDFA" title="Espace professionnel" description="Fiches, patients et évaluations" onPress={() => setTab('Espace professionnel')} />
          <View style={warning}><CircleHelp size={17} color="#B45309" /><Text style={warningText}>Les données patients affichées sont fictives et réservées à la démonstration.</Text></View>
        </> : <>
          <Text style={sectionTitle}>Vue d’ensemble</Text>
          <ActionCard icon={<Activity size={20} color={C.primary} />} tint="#F0FDFA" title="Tableau de bord" description="Comptes, demandes et abonnements" onPress={() => setTab('Tableau de bord')} />
          {app.pendingProfessionals.length > 0 ? <ActionCard icon={<Bell size={20} color="#B45309" />} tint="#FFFBEB" title="Demandes à valider" description={app.pendingProfessionals.length + ' compte(s) professionnel(s) en attente'} onPress={() => setTab('Tableau de bord')} /> : null}
        </>}
        <View style={healthNotice}><AlertTriangle size={17} color="#B45309" /><Text style={healthNoticeText}>MedocAI informe, mais ne remplace pas l’avis d’un professionnel de santé.</Text></View>
      </> : tab === 'Catalogue' || tab === 'Trousse' ? <>
        <View style={warning}><AlertTriangle size={17} color="#B45309" /><Text style={warningText}>Information éducative uniquement. Demandez conseil à un médecin ou pharmacien.</Text></View>
        <Text style={title}>{tab === 'Trousse' ? 'Ma trousse' : 'Catalogue'}</Text>
        <Text style={subtitle}>{tab === 'Trousse' ? 'Vos médicaments enregistrés' : 'Informations générales sur des médicaments courants.'}</Text>
        <View style={searchBox}><Search size={18} color="#94A3B8" /><TextInput placeholder="Rechercher un médicament…" placeholderTextColor="#94A3B8" value={query} onChangeText={setQuery} style={{ flex: 1, color: C.ink, fontSize: 14 }} /><TouchableOpacity onPress={() => setQuery('')} accessibilityLabel="Effacer la recherche">{query ? <X size={17} color={C.muted} /> : null}</TouchableOpacity></View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={categoryRow}>{categories.map((category) => <TouchableOpacity key={category} onPress={() => setSelectedCategory(category)} style={[categoryChip, selectedCategory === category && categoryChipActive]}><Text style={[categoryText, selectedCategory === category && categoryTextActive]}>{category}</Text></TouchableOpacity>)}</ScrollView>
        <View style={listHeading}><Text style={sectionTitle}>{tab === 'Trousse' ? 'Dans votre trousse' : 'Médicaments courants'}</Text><Text style={countText}>{filtered.length} fiche(s)</Text></View>
        {filtered.length ? filtered.map((medicine) => <MedicineCard key={medicine.id} medicine={medicine} added={app.kit.includes(medicine.id)} onToggle={() => app.toggleKit(medicine.id)} />) : <EmptyState title={tab === 'Trousse' ? 'Votre trousse est vide' : 'Aucun résultat'} description={tab === 'Trousse' ? 'Ajoutez un médicament depuis le catalogue.' : 'Essayez un autre nom ou une autre catégorie.'} />}
        {tab === 'Catalogue' ? <TouchableOpacity onPress={() => setTab('Vérification')} style={[secondaryAction, { marginTop: 6 }]}><ShieldCheck size={17} color={C.primary} /><Text style={{ color: C.primary, fontSize: 13, fontWeight: '700', flex: 1 }}>Vérifier ou signaler un produit</Text><ChevronRight size={17} color={C.primary} /></TouchableOpacity> : null}
      </> : tab === 'Scanner' ? <>
        <Text style={title}>Scanner une boîte</Text><Text style={subtitle}>L’IA décrit les éléments visibles sur l’emballage.</Text>
        <View style={scanCard}><View style={scanIcon}><Camera size={27} color={C.primary} /></View><Text style={cardTitle}>Prenez une photo nette</Text><Text style={[smallText, { textAlign: 'center', marginTop: 7 }]}>Cadrez toute la boîte et évitez les reflets pour faciliter la lecture.</Text><TouchableOpacity onPress={() => scan('camera')} style={[primaryButton, { width: '100%', marginTop: 20 }]}><Camera size={17} color={C.white} /><Text style={primaryText}>Ouvrir la caméra</Text></TouchableOpacity><TouchableOpacity onPress={() => scan('gallery')} style={secondaryButton}><Text style={{ color: C.primary, fontWeight: '700' }}>Choisir depuis la galerie</Text></TouchableOpacity></View>
        <View style={warning}><AlertTriangle size={17} color="#B45309" /><Text style={warningText}>Une photo ne permet pas de confirmer l’authenticité d’un médicament ni de valider une posologie.</Text></View>
      </> : tab === 'Vérification' ? <>
        <Text style={title}>Signaler un produit</Text><Text style={subtitle}>Un signalement local aide à documenter votre doute.</Text>
        <View style={card}><Text style={cardTitle}>Que remarquez-vous ?</Text><Text style={[smallText, { marginTop: 5 }]}>N’indiquez aucune donnée personnelle. La vérification réelle doit être faite par un pharmacien.</Text><TextInput value={reportText} onChangeText={setReportText} placeholder="Nom du produit, lot ou anomalie observée…" placeholderTextColor="#94A3B8" multiline style={[input, reportInput]} /><TouchableOpacity onPress={submitReport} style={primaryButton}><Text style={primaryText}>Envoyer le signalement</Text></TouchableOpacity></View>
        <View style={warning}><AlertTriangle size={17} color="#B45309" /><Text style={warningText}>En cas de doute, ne consommez pas le produit et demandez conseil à un pharmacien.</Text></View>
      </> : app.profile === 'Professionnel de santé' ? <>
        <Text style={title}>Espace professionnel</Text><Text style={subtitle}>Outils de démonstration · données fictives</Text>
        <View style={warning}><FlaskConical size={17} color="#B45309" /><Text style={warningText}>Les fiches ajoutées ici restent locales et ne sont pas validées pour un usage clinique.</Text></View>
        <Text style={sectionTitle}>Ajouter une fiche</Text><View style={card}><TextInput value={medicineName} onChangeText={setMedicineName} placeholder="Nom du médicament" placeholderTextColor="#94A3B8" style={input} /><TextInput value={medicineDetails} onChangeText={setMedicineDetails} placeholder="Principe actif ou notes" placeholderTextColor="#94A3B8" style={[input, { marginTop: 10 }]} /><TouchableOpacity onPress={addCatalogMedicine} style={[primaryButton, { marginTop: 12 }]}><Plus size={17} color={C.white} /><Text style={primaryText}>Ajouter au catalogue local</Text></TouchableOpacity></View>
        <Text style={[sectionTitle, { marginTop: 14, marginBottom: 10 }]}>Patients fictifs</Text>{patients.map((patient) => <View key={patient.name} style={[card, rowCard]}><Avatar initials={patient.initials} /><View style={{ flex: 1 }}><Text style={cardTitle}>{patient.name}</Text><Text style={smallText}>{patient.detail}</Text></View><ChevronRight size={17} color={C.muted} /></View>)}
        <Text style={[sectionTitle, { marginTop: 14, marginBottom: 10 }]}>Évaluer une réponse IA</Text><View style={card}><Text style={smallText}>Notez une réponse de démonstration.</Text><View style={ratingRow}>{['1', '2', '3', '4', '5'].map((rating) => <TouchableOpacity accessibilityLabel={'Note ' + rating + ' sur 5'} key={rating} onPress={() => setPatientReview(rating)} style={[ratingButton, patientReview === rating && { backgroundColor: C.mint }]}><Text style={{ color: C.primary, fontWeight: '700' }}>{rating} ★</Text></TouchableOpacity>)}</View><TextInput value={patientReview.includes('|') ? patientReview.split('|')[1] : ''} onChangeText={(value) => setPatientReview((patientReview.split('|')[0] || '5') + '|' + value)} placeholder="Commentaire facultatif" placeholderTextColor="#94A3B8" style={[input, { marginTop: 12 }]} /><TouchableOpacity onPress={() => { setShowReview(true); Alert.alert('Évaluation enregistrée', 'Votre avis de démonstration a été enregistré.'); }} style={secondaryButton}><Text style={{ color: C.primary, fontWeight: '700' }}>{showReview ? 'Évaluation envoyée ✓' : 'Envoyer mon évaluation'}</Text></TouchableOpacity></View>
      </> : <>
        <Text style={title}>Tableau de bord</Text><Text style={subtitle}>Vue de démonstration · données fictives</Text>
        <View style={statsRow}><StatCard icon={<Users size={18} color={C.primary} />} value={String(app.accounts.length)} label="Comptes" /><StatCard icon={<Activity size={18} color={C.primary} />} value="326" label="Actifs / mois" /></View>
        <View style={statsRow}><StatCard icon={<ClipboardList size={18} color={C.primary} />} value={String(app.reports)} label="Signalements" /><StatCard icon={<Sparkles size={18} color={C.primary} />} value="92 %" label="Réponses utiles" /></View>
        <Text style={[sectionTitle, { marginTop: 14, marginBottom: 10 }]}>Professionnels à valider</Text>
        {app.pendingProfessionals.length ? app.pendingProfessionals.map((professional) => <View key={professional.id} style={[card, rowCard]}><Avatar initials={(professional.name.match(/[A-Z]/g) ?? ['P']).slice(0, 2).join('')} /><View style={{ flex: 1 }}><Text style={cardTitle}>{professional.name}</Text><Text style={smallText}>{professional.specialty ?? 'Professionnel'} · {professional.city ?? 'Ville non renseignée'}</Text></View><TouchableOpacity accessibilityLabel={'Valider le compte de ' + professional.name} onPress={() => app.approveProfessional(professional.id)} style={approveButton}><Check size={18} color={C.primary} /></TouchableOpacity></View>) : <EmptyState title="Aucune demande en attente" description="Les nouveaux comptes professionnels apparaîtront ici." />}
        <Text style={[sectionTitle, { marginTop: 14, marginBottom: 10 }]}>Comptes</Text>{app.accounts.filter((account) => account.profile !== 'Administrateur').map((account) => <View key={account.id} style={[card, accountRow]}><View style={{ flex: 1 }}><Text style={cardTitle}>{account.name}</Text><Text style={smallText}>{account.profile} · {app.suspended.includes(account.name) || account.suspended ? 'Suspendu' : account.approved ? 'Actif' : 'En attente'}</Text></View><TouchableOpacity onPress={() => app.toggleSuspended(account.name)} style={[statusButton, (app.suspended.includes(account.name) || account.suspended) ? { backgroundColor: C.mint } : { backgroundColor: '#FEF2F2' }]}><Text style={{ color: (app.suspended.includes(account.name) || account.suspended) ? C.primary : C.red, fontWeight: '700', fontSize: 11 }}>{(app.suspended.includes(account.name) || account.suspended) ? 'Réactiver' : 'Suspendre'}</Text></TouchableOpacity></View>)}
        <Text style={[sectionTitle, { marginTop: 14, marginBottom: 10 }]}>Abonnements</Text>{plans.map((plan) => <View key={plan.name} style={[card, rowCard]}><View style={{ width: 8, height: 38, borderRadius: 4, backgroundColor: plan.color }} /><View style={{ flex: 1 }}><Text style={cardTitle}>{plan.name}</Text><Text style={smallText}>{plan.detail}</Text></View><Text style={planPrice}>{plan.price}</Text></View>)}
      </>}
    </ScrollView>}

    <View style={[tabBar, { paddingBottom: Math.max(insets.bottom, 10) }]}>{destinations.map((destination) => {
      const Icon = destination.icon;
      const active = tab === destination.name || (destination.name === 'Catalogue' && tab === 'Trousse');
      return <TouchableOpacity key={destination.name} accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={() => setTab(destination.name)} style={tabItem}><Icon size={19} color={active ? C.primary : '#94A3B8'} strokeWidth={active ? 2.3 : 1.8} /><Text style={[tabLabel, active && { color: C.primary, fontWeight: '800' }]}>{destination.label}</Text></TouchableOpacity>;
    })}</View>

    <Modal visible={settings} transparent animationType="fade" onRequestClose={() => setSettings(false)}>
      <View style={modalBackdrop}><View style={settingsModal}>
        <View style={modalHeading}><View><Text style={cardTitle}>Gemini · réglages</Text><Text style={[smallText, { marginTop: 3 }]}>Clé API et modèle de réponse</Text></View><TouchableOpacity accessibilityLabel="Fermer les réglages" onPress={() => setSettings(false)} style={closeButton}><X size={19} color={C.muted} /></TouchableOpacity></View>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Text style={[smallText, { marginVertical: 10 }]}>{process.env.EXPO_PUBLIC_GEMINI_API_KEY ? 'Clé .env détectée pour cette compilation.' : app.apiKey ? 'Clé locale enregistrée sur cet appareil.' : 'Aucune clé détectée. Ajoutez-la ici ou dans .env.'} En mode démo, la clé reste sur cet appareil.</Text>
          <TextInput value={app.apiKey} onChangeText={app.setApiKey} placeholder="Clé Gemini API" placeholderTextColor="#94A3B8" autoCapitalize="none" secureTextEntry style={input} />
          <Text style={[smallText, { marginTop: 14 }]}>Modèle sélectionné</Text><Text style={selectedModel}>{app.model}</Text>
          <TouchableOpacity disabled={modelsLoading} onPress={loadModels} style={[secondaryButton, modelListButton]}>{modelsLoading ? <ActivityIndicator size="small" color={C.primary} /> : <Search size={16} color={C.primary} />}<Text style={{ color: C.primary, fontWeight: '700' }}>{modelsLoading ? 'Chargement des modèles…' : 'Afficher les modèles disponibles'}</Text></TouchableOpacity>
          {modelsError ? <Text style={modelError}>{modelsError}</Text> : null}
          {availableModels.map((model) => <TouchableOpacity key={model.id} onPress={() => app.setModel(model.id)} style={modelOption}><View style={{ flex: 1 }}><Text style={modelName}>{model.name}</Text><Text style={smallText}>{model.id}</Text></View>{app.model === model.id ? <BadgeCheck size={19} color={C.primary} /> : null}</TouchableOpacity>)}
        </ScrollView>
        <TouchableOpacity onPress={() => setSettings(false)} style={[primaryButton, { marginTop: 12 }]}><Text style={primaryText}>Terminé</Text></TouchableOpacity>
      </View></View>
    </Modal>

    <Modal visible={profilePicker} transparent animationType="fade" onRequestClose={() => setProfilePicker(false)}>
      <View style={modalBackdrop}><View style={settingsModal}>
        <View style={modalHeading}><View><Text style={cardTitle}>Profil de démonstration</Text><Text style={[smallText, { marginTop: 3 }]}>Changez d’espace pour explorer l’application.</Text></View><TouchableOpacity accessibilityLabel="Fermer le sélecteur de profil" onPress={() => setProfilePicker(false)} style={closeButton}><X size={19} color={C.muted} /></TouchableOpacity></View>
        {(['Usager', 'Professionnel de santé', 'Administrateur'] as const).map((profile) => {
          const available = app.accounts.some((account) => account.profile === profile && account.approved && !account.suspended && !app.suspended.includes(account.name));
          const selected = app.profile === profile;
          return <TouchableOpacity key={profile} disabled={!available} onPress={() => { app.setProfile(profile); setTab('Accueil'); setQuery(''); setSelectedCategory('Tous'); setProfilePicker(false); }} style={[profileOption, selected && profileOptionActive, !available && { opacity: 0.55 }]}>
            <View style={{ flex: 1 }}><Text style={[cardTitle, selected && { color: C.primary }]}>{profile}</Text><Text style={[smallText, { marginTop: 3 }]}>{available ? (selected ? 'Espace actuellement ouvert' : 'Compte de démonstration disponible') : 'Aucun compte validé pour ce profil'}</Text></View>
            {selected ? <BadgeCheck size={19} color={C.primary} /> : null}
          </TouchableOpacity>;
        })}
        <View style={[warning, { marginTop: 12, marginBottom: 0 }]}><CircleHelp size={16} color="#B45309" /><Text style={warningText}>Les changements de profil sont simulés et ne représentent pas un contrôle d’accès réel.</Text></View>
      </View></View>
    </Modal>
  </View>;
}

function ChatBubble({ message }: { message: ChatMessage }) {
  const userMessage = message.role === 'user';
  return <View style={[chatBubble, userMessage ? userBubble : assistantBubble]}><Text style={[chatText, userMessage && { color: C.white }]}>{message.text}</Text></View>;
}

function ActionCard({ icon, tint, title, description, onPress }: { icon: React.ReactNode; tint: string; title: string; description: string; onPress: () => void }) {
  return <TouchableOpacity onPress={onPress} activeOpacity={0.8} style={actionCard}><View style={[actionIcon, { backgroundColor: tint }]}>{icon}</View><View style={{ flex: 1 }}><Text style={cardTitle}>{title}</Text><Text style={[smallText, { marginTop: 3 }]}>{description}</Text></View><ChevronRight size={18} color={C.muted} /></TouchableOpacity>;
}

function MedicineCard({ medicine, added, onToggle }: { medicine: Medicine; added: boolean; onToggle: () => void }) {
  return <View style={card}>
    <View style={medicineHeading}><View style={[medicineIcon, { backgroundColor: medicine.color }]}><HeartPulse size={20} color={C.primary} /></View><View style={{ flex: 1 }}><Text style={cardTitle}>{medicine.name}</Text><Text style={smallText}>{medicine.ingredient} · {medicine.category}</Text></View><View style={dosageContainer}><Text style={dosageLabel}>PRÉSENTATION</Text><Text style={dosage}>{medicine.dosage}</Text></View></View>
    <Text style={medicineDescription}>{medicine.description}</Text><Text style={dosageDisclaimer}>Dosage indiqué sur la présentation · ne constitue pas une posologie</Text><Text style={medicineEffects}>À connaître : {medicine.effects}</Text>
    <TouchableOpacity onPress={onToggle} style={[kitButton, added && kitButtonAdded]}><Text style={kitButtonText}>{added ? 'Retirer de ma trousse' : 'Ajouter à ma trousse'}</Text></TouchableOpacity>
  </View>;
}

function Avatar({ initials }: { initials: string }) {
  return <View style={avatar}><Text style={{ color: C.primary, fontWeight: '800' }}>{initials}</Text></View>;
}

function StatCard({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return <View style={[card, statCard]}><View style={statIconRow}>{icon}<ArrowUpRight size={15} color="#94A3B8" /></View><Text style={statValue}>{value}</Text><Text style={smallText}>{label}</Text></View>;
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return <View style={emptyState}><View style={emptyIcon}><Search size={19} color={C.primary} /></View><Text style={cardTitle}>{title}</Text><Text style={[smallText, { textAlign: 'center', marginTop: 4 }]}>{description}</Text></View>;
}

const header = { paddingHorizontal: 18, paddingBottom: 10, backgroundColor: C.white, borderBottomWidth: 1, borderBottomColor: C.line };
const headerTop = { flexDirection: 'row' as const, justifyContent: 'space-between' as const, alignItems: 'center' as const };
const iconButton = { width: 40, height: 40, borderRadius: 14, backgroundColor: '#F1F5F9', alignItems: 'center' as const, justifyContent: 'center' as const };
const badge = { position: 'absolute' as const, top: -3, right: -3, minWidth: 17, height: 17, borderRadius: 9, backgroundColor: C.red, alignItems: 'center' as const, justifyContent: 'center' as const, paddingHorizontal: 4 };
const badgeText = { color: C.white, fontSize: 10, fontWeight: '800' as const };
const accountPill = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 9, marginTop: 9, paddingHorizontal: 9, paddingVertical: 7, backgroundColor: '#F8FAFC', borderRadius: 14 };
const profileOption = { flexDirection: 'row' as const, alignItems: 'center' as const, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 12, marginTop: 10, backgroundColor: C.white };
const profileOptionActive = { backgroundColor: '#F0FDFA', borderColor: '#99DCD0' };
const accountAvatar = { width: 30, height: 30, borderRadius: 10, backgroundColor: C.mint, alignItems: 'center' as const, justifyContent: 'center' as const };
const accountName = { color: C.ink, fontWeight: '800' as const, fontSize: 12 };
const accountRole = { color: C.muted, fontSize: 10, marginTop: 1 };
const pendingPill = { backgroundColor: C.mint, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 12 };
const pendingPillText = { color: C.primary, fontSize: 10, fontWeight: '700' as const };
const pageContent = { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 24, width: '100%' as const, maxWidth: 720, alignSelf: 'center' as const };
const title = { fontSize: 24, fontWeight: '800' as const, fontFamily: 'PlusJakartaSans_800ExtraBold', color: C.ink, letterSpacing: -0.6, marginTop: 4 };
const subtitle = { fontSize: 13, color: C.muted, lineHeight: 19, marginTop: 4, marginBottom: 15 };
const sectionTitle = { fontSize: 16, fontWeight: '800' as const, fontFamily: 'PlusJakartaSans_700Bold', color: C.ink, marginBottom: 10 };
const smallText = { fontSize: 12, color: C.muted, lineHeight: 18 };
const cardTitle = { fontSize: 14, fontWeight: '800' as const, fontFamily: 'PlusJakartaSans_700Bold', color: C.ink };
const card = { backgroundColor: C.white, borderRadius: 18, padding: 15, borderWidth: 1, borderColor: C.line, marginBottom: 10, shadowColor: '#0F172A', shadowOpacity: 0.035, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 1 };
const welcomeCard = { backgroundColor: '#EAF8F5', borderRadius: 22, padding: 20, marginBottom: 22, borderWidth: 1, borderColor: '#D8EFEA' };
const welcomeEyebrow = { color: C.primary, fontSize: 10, fontWeight: '800' as const, letterSpacing: 1.1 };
const welcomeTitle = { color: C.ink, fontSize: 25, fontFamily: 'PlusJakartaSans_800ExtraBold', marginTop: 7 };
const welcomeDescription = { color: C.muted, fontSize: 13, lineHeight: 19, marginTop: 5 };
const actionCard = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12, borderRadius: 17, padding: 13, marginBottom: 10, borderWidth: 1, borderColor: C.line, backgroundColor: C.white };
const actionIcon = { width: 44, height: 44, borderRadius: 15, alignItems: 'center' as const, justifyContent: 'center' as const };
const secondaryAction = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 9, minHeight: 46, paddingHorizontal: 12, borderRadius: 13, borderWidth: 1, borderColor: '#BFE8E0', backgroundColor: C.white, marginTop: 4 };
const warning = { flexDirection: 'row' as const, gap: 9, alignItems: 'flex-start' as const, padding: 12, borderRadius: 14, backgroundColor: '#FFFBEB', marginBottom: 15 };
const warningText = { color: '#92400E', flex: 1, fontSize: 12, lineHeight: 18 };
const healthNotice = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 9, backgroundColor: '#FFFBEB', padding: 12, borderRadius: 14, marginTop: 14 };
const healthNoticeText = { color: '#92400E', flex: 1, fontSize: 12, lineHeight: 18 };
const scanNote = { flexDirection: 'row' as const, gap: 7, alignItems: 'center' as const, backgroundColor: C.mint, padding: 10, borderRadius: 12, marginBottom: 8 };
const scanNoteText = { flex: 1, color: '#115E59', fontSize: 11, lineHeight: 16 };
const scanThumbnail = { width: 42, height: 42, borderRadius: 9, backgroundColor: '#D1FAE5' };
const searchBox = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10, borderRadius: 14, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, paddingHorizontal: 13, minHeight: 48 };
const categoryRow = { gap: 8, paddingVertical: 12 };
const categoryChip = { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: C.white, borderWidth: 1, borderColor: C.line };
const categoryChipActive = { backgroundColor: C.mint, borderColor: '#99DCD0' };
const categoryText = { color: C.muted, fontSize: 12, fontWeight: '600' as const };
const categoryTextActive = { color: C.primary, fontWeight: '800' as const };
const listHeading = { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const, marginTop: 6, marginBottom: 10 };
const countText = { color: C.muted, fontSize: 11 };
const medicineHeading = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 11 };
const medicineIcon = { width: 43, height: 43, borderRadius: 14, alignItems: 'center' as const, justifyContent: 'center' as const };
const dosageContainer = { alignItems: 'flex-end' as const, gap: 2 };
const dosageLabel = { color: '#64748B', fontSize: 8, fontWeight: '700' as const, letterSpacing: 0.4 };
const dosage = { color: C.primary, fontFamily: 'JetBrainsMono_500Medium', fontSize: 13 };
const medicineDescription = { marginTop: 12, color: C.muted, fontSize: 13, lineHeight: 19 };
const dosageDisclaimer = { marginTop: 8, color: '#64748B', fontSize: 10, lineHeight: 14 };
const medicineEffects = { marginTop: 7, color: '#64748B', fontSize: 12, lineHeight: 17 };
const kitButton = { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'center' as const, borderRadius: 12, backgroundColor: C.mint, paddingVertical: 10, marginTop: 12 };
const kitButtonAdded = { backgroundColor: '#F1F5F9' };
const kitButtonText = { color: C.primary, fontSize: 13, fontWeight: '700' as const };
const scanCard = { alignItems: 'center' as const, backgroundColor: C.white, borderRadius: 20, borderWidth: 1, borderColor: C.line, padding: 22, marginVertical: 8, shadowColor: '#0F172A', shadowOpacity: 0.04, shadowRadius: 12, elevation: 1 };
const scanIcon = { width: 62, height: 62, borderRadius: 21, backgroundColor: C.mint, alignItems: 'center' as const, justifyContent: 'center' as const, marginBottom: 14 };
const primaryButton = { minHeight: 46, borderRadius: 13, backgroundColor: C.primary, flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 8, paddingHorizontal: 14 };
const primaryText = { color: C.white, fontWeight: '800' as const, fontSize: 14 };
const secondaryButton = { minHeight: 44, alignItems: 'center' as const, justifyContent: 'center' as const, marginTop: 8 };
const input = { borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, color: C.ink, backgroundColor: C.white, fontSize: 14 };
const reportInput = { minHeight: 112, textAlignVertical: 'top' as const, marginTop: 13, marginBottom: 12 };
const rowCard = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 11 };
const avatar = { width: 40, height: 40, borderRadius: 14, backgroundColor: C.mint, alignItems: 'center' as const, justifyContent: 'center' as const };
const ratingRow = { flexDirection: 'row' as const, gap: 9, marginTop: 12 };
const ratingButton = { padding: 10, borderRadius: 12, backgroundColor: '#F1F5F9' };
const statsRow = { flexDirection: 'row' as const, gap: 10 };
const statCard = { flex: 1, marginBottom: 10 };
const statIconRow = { flexDirection: 'row' as const, justifyContent: 'space-between' as const };
const statValue = { fontSize: 22, fontWeight: '800' as const, color: C.ink, marginTop: 8 };
const emptyState = { alignItems: 'center' as const, paddingVertical: 25, paddingHorizontal: 22, backgroundColor: C.white, borderRadius: 18, borderWidth: 1, borderColor: C.line };
const emptyIcon = { width: 42, height: 42, backgroundColor: C.mint, borderRadius: 14, alignItems: 'center' as const, justifyContent: 'center' as const, marginBottom: 10 };
const chatBubble = { maxWidth: '90%' as const, paddingHorizontal: 14, paddingVertical: 11, borderRadius: 17, borderWidth: 1, borderColor: C.line };
const userBubble = { alignSelf: 'flex-end' as const, backgroundColor: C.primary, borderColor: C.primary, borderBottomRightRadius: 5 };
const assistantBubble = { alignSelf: 'flex-start' as const, backgroundColor: C.white, borderBottomLeftRadius: 5 };
const chatText = { color: C.ink, lineHeight: 21, fontSize: 14, fontFamily: 'Inter_400Regular' };
const typing = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8, paddingVertical: 7 };
const suggestionWrap = { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 8, marginTop: 14 };
const suggestionChip = { borderRadius: 18, borderWidth: 1, borderColor: '#BFE8E0', backgroundColor: C.white, paddingHorizontal: 11, paddingVertical: 8 };
const suggestionText = { color: C.primary, fontSize: 11, fontWeight: '600' as const };
const composerWrap = { flexDirection: 'row' as const, alignItems: 'flex-end' as const, gap: 9, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.line };
const composerInput = { flex: 1, minHeight: 44, maxHeight: 112, borderRadius: 14, paddingHorizontal: 13, paddingVertical: 11, backgroundColor: '#F8FAFC', color: C.ink, fontSize: 14, borderWidth: 1, borderColor: C.line };
const sendButton = { width: 44, height: 44, borderRadius: 14, backgroundColor: C.primary, alignItems: 'center' as const, justifyContent: 'center' as const };
const tabBar = { flexDirection: 'row' as const, paddingHorizontal: 8, paddingTop: 8, backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.line };
const tabItem = { alignItems: 'center' as const, justifyContent: 'center' as const, flex: 1, gap: 4, minHeight: 48 };
const tabLabel = { color: C.muted, fontSize: 10, fontWeight: '600' as const };
const accountRow = { flexDirection: 'row' as const, justifyContent: 'space-between' as const, alignItems: 'center' as const, gap: 10 };
const statusButton = { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 11 };
const approveButton = { backgroundColor: C.mint, borderRadius: 12, padding: 10 };
const planPrice = { color: C.ink, fontWeight: '700' as const, fontSize: 11, textAlign: 'right' as const, maxWidth: 112 };
const modalBackdrop = { flex: 1, backgroundColor: '#0F172A88', alignItems: 'center' as const, justifyContent: 'center' as const, padding: 18 };
const settingsModal = { width: '100%' as const, maxWidth: 520, maxHeight: '88%' as const, backgroundColor: C.white, padding: 18, borderRadius: 22 };
const modalHeading = { flexDirection: 'row' as const, justifyContent: 'space-between' as const, alignItems: 'center' as const, marginBottom: 8 };
const closeButton = { width: 36, height: 36, borderRadius: 13, backgroundColor: '#F1F5F9', alignItems: 'center' as const, justifyContent: 'center' as const };
const selectedModel = { color: C.ink, fontSize: 13, fontWeight: '700' as const, marginTop: 5 };
const modelListButton = { flexDirection: 'row' as const, gap: 7, borderRadius: 12, borderWidth: 1, borderColor: C.line, marginVertical: 10 };
const modelError = { color: C.red, fontSize: 12, lineHeight: 17, marginBottom: 7 };
const modelOption = { paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.line, flexDirection: 'row' as const, gap: 8, alignItems: 'center' as const };
const modelName = { color: C.ink, fontWeight: '700' as const, fontSize: 13 };
