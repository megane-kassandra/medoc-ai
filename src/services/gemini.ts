import { GoogleGenAI, ThinkingLevel, type Model, type Part } from '@google/genai';

const SYSTEM_PROMPT = 'Tu es MedocAI, assistant d’information pédagogique sur les médicaments sans ordonnance. Réponds en français, avec prudence et uniquement sur des informations générales vérifiables. Ne pose jamais de diagnostic, ne prescris pas et ne remplace jamais médecin ou pharmacien. Encourage systématiquement l’utilisateur à consulter un médecin ou un pharmacien pour tout doute, symptôme grave, grossesse, enfant, interaction ou maladie chronique. En cas d’urgence, conseille les services d’urgence locaux. Ne déduis pas une authenticité, une origine ou une sécurité depuis une image. Pour toute analyse visuelle, décris seulement des éléments visibles et précise que l’image ne permet pas de confirmer l’authenticité. Ne prétends pas avoir accès à une notice ou base fiable si elle n’est pas fournie.';
export type AvailableGeminiModel = { id: string; name: string; description?: string };
const API_KEY_MISSING = 'Aucune clé Gemini détectée. Renseignez EXPO_PUBLIC_GEMINI_API_KEY dans .env ou collez une clé dans les réglages.';

function safeError(error: unknown, key: string) {
  const rawMessage = error instanceof Error ? error.message : String(error);
  return rawMessage.replaceAll(key, '[clé masquée]').replace(/([?&]key=)[^&\s]+/gi, '$1[clé masquée]');
}

export async function listAvailableGeminiModels(apiKey: string): Promise<AvailableGeminiModel[]> {
  const key = (apiKey || process.env.EXPO_PUBLIC_GEMINI_API_KEY || '').trim();
  if (!key) throw new Error(API_KEY_MISSING);
  try {
    const ai = new GoogleGenAI({ apiKey: key, apiVersion: 'v1beta' });
    const pager = await ai.models.list({ config: { pageSize: 100 } });
    const models: Model[] = [];
    for await (const model of pager) models.push(model);
    return models
      .filter((model) => model.name && model.supportedActions?.includes('generateContent'))
      .map((model) => ({
        id: (model.name ?? '').replace(/^models\//, ''),
        name: model.displayName || (model.name ?? '').replace(/^models\//, ''),
        description: model.description,
      }))
      .filter((model) => model.id)
      .sort((a, b) => a.name.localeCompare(b.name));
  } catch (error) {
    throw new Error('Impossible de charger les modèles : ' + safeError(error, key).slice(0, 220));
  }
}

export async function askGemini(
  prompt: string,
  apiKey: string,
  image?: { base64: string; mimeType: string },
  model = 'gemini-3.8-flash',
  onText?: (text: string) => void,
) {
  const key = (apiKey || process.env.EXPO_PUBLIC_GEMINI_API_KEY || '').trim();
  if (!key) return API_KEY_MISSING + ' Le mode démo reste disponible. Demandez conseil à un médecin ou à un pharmacien.';
  const parts: Part[] = [{ text: prompt }];
  if (image) parts.push({ inlineData: { mimeType: image.mimeType, data: image.base64 } });
  try {
    const ai = new GoogleGenAI({ apiKey: key, apiVersion: 'v1beta' });
    const response = await ai.models.generateContentStream({
      model,
      contents: [{ role: 'user', parts }],
      config: {
        systemInstruction: SYSTEM_PROMPT,
        temperature: 0.25,
        maxOutputTokens: 400,
        ...(/^gemini-[34](?:\.|-)/.test(model) ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
      },
    });
    let text = '';
    for await (const chunk of response) {
      const fragment = chunk.text;
      if (fragment) {
        text += fragment;
        onText?.(fragment);
      }
    }
    return text || 'Je ne peux pas répondre pour le moment. Demandez conseil à un professionnel de santé.';
  } catch (error) {
    const message = safeError(error, key);
    if (/api.?key.*(invalid|not valid)|invalid api key|unauthenticated|401/i.test(message)) {
      throw new Error('Google a refusé la clé API. Vérifiez que c’est une clé Gemini API valide et que Gemini API est activée pour ce projet.');
    }
    if (/permission.?denied|403|forbidden/i.test(message)) {
      throw new Error('Accès Gemini refusé (403). Vérifiez les restrictions de la clé API et l’activation de Gemini API dans Google AI Studio.');
    }
    if (/resource.?exhausted|quota|429/i.test(message)) {
      throw new Error('Quota Gemini atteint (429). Vérifiez les limites et la facturation du projet Google.');
    }
    if (/network request failed|failed to fetch|network error|timeout|fetch/i.test(message)) {
      throw new Error('Connexion à Gemini impossible. Vérifiez Internet, puis relancez l’application.');
    }
    throw new Error('Erreur Gemini : ' + (message.slice(0, 220) || 'cause inconnue'));
  }
}
