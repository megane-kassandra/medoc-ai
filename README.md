# MedocAI

Application mobile de démonstration Expo pour explorer des informations générales sur des médicaments sans ordonnance. L’interface est en français, pensée mobile et fonctionne avec un catalogue local; une clé Gemini active les réponses IA et l’analyse descriptive d’une photo.

> **Information santé :** MedocAI ne pose aucun diagnostic, ne prescrit pas et ne remplace pas un médecin ou un pharmacien. Les fiches et réponses de démonstration ne sont pas une notice médicale. Respectez la notice du produit et demandez conseil à un professionnel de santé. Une photo ne permet pas d’authentifier un médicament.

## Prérequis et démarrage

- Node.js 22.13 ou ultérieur (le projet actuel utilise Expo SDK 58).
- npm et Expo Go récent ou un simulateur / appareil avec un development build pour les modules natifs.

```bash
npm install
npx expo start
```

Scannez le QR code avec Expo Go. Pour un lancement ciblé, utilisez `npx expo start --android` ou `npx expo start --ios`.

## Clé Gemini (facultative)

Copiez `.env.example` vers `.env`, puis renseignez la valeur de `EXPO_PUBLIC_GEMINI_API_KEY`. Expo charge automatiquement les variables préfixées `EXPO_PUBLIC_`; redémarrez le serveur après une modification du fichier `.env`. La même clé peut être collée via l’icône clé dans l’en-tête. Sans clé, le catalogue, les profils et le stockage local restent utilisables en mode démo.

L’intégration utilise `@google/genai` avec l’API Gemini `v1beta`. Dans les réglages de l’icône clé, touchez **Afficher les modèles disponibles** pour charger les modèles retournés par votre clé et ne garder que ceux qui prennent en charge `generateContent`, puis choisissez celui à utiliser pour le chat et le scan. Le modèle initial est `gemini-3.8-flash`; vous pouvez aussi définir `EXPO_PUBLIC_GEMINI_MODEL`. **Toute variable `EXPO_PUBLIC_` et toute clé saisie dans l’app sont accessibles dans le bundle ou sur l’appareil.** Utilisez uniquement une clé de test limitée, surveillez son usage et ne distribuez pas ainsi une clé de production. Une app publique devrait passer par un serveur qui protège la clé et applique des limites d’usage.

## Parcours de démonstration

Le sélecteur de profil sous le logo permet de basculer entre :

- **Usager** : catalogue, recherche, trousse locale, scan caméra/galerie, assistant Gemini et signalement simulé.
- **Professionnel de santé** : ajout local de fiches, patients fictifs et évaluation simulée d’une réponse IA.
- **Administrateur** : statistiques fictives, validation de comptes, suspension/réactivation d’usagers et aperçu des abonnements.

Les données catalogue, trousse, clé, profil et actions de démonstration sont conservées dans AsyncStorage sur l’appareil. Les validations et signalements n’envoient aucune notification et ne contactent aucun service métier.

## Stack et structure

- Expo SDK 58, React Native, TypeScript et Expo Router (`src/app/`).
- NativeWind / Tailwind CSS, Lucide React Native et polices Plus Jakarta Sans, Inter et JetBrains Mono.
- AsyncStorage pour les données locales; Expo ImagePicker pour caméra et galerie; `@google/genai` est disponible et les requêtes Gemini transitent par `src/services/gemini.ts`.

```text
src/
  app/                 Routes Expo Router
  components/          Interface et composants
  context/             État de l’application et persistance locale
  data/                Catalogue et profils fictifs
  services/gemini.ts   Appel Gemini et consignes de sécurité
```

## Commandes utiles

```bash
npx expo lint
npx tsc --noEmit
npx expo-doctor
```

Les scans caméra/galerie nécessitent les autorisations correspondantes. Après modification de dépendances natives, utilisez un development build si Expo Go ne fournit pas le module requis.
