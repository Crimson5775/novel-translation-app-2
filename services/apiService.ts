import { GoogleGenAI } from "@google/genai";
import { OpenRouterService } from "./openrouterService";
import { Term, ApiSettings, ApiProvider } from "../types";

export class ApiService {
  private googleAi: GoogleGenAI | null = null;
  private openRouterService: OpenRouterService | null = null;
  private currentProvider: ApiProvider = 'google';

  constructor(settings: ApiSettings) {
    this.updateSettings(settings);
  }

  updateSettings(settings: ApiSettings) {
    this.currentProvider = settings.provider;

    // Initialize Google AI if key is provided
    if (settings.googleApiKey) {
      this.googleAi = new GoogleGenAI({ apiKey: settings.googleApiKey });
    }

    // Initialize OpenRouter if key is provided
    if (settings.openrouterApiKey) {
      this.openRouterService = new OpenRouterService(settings.openrouterApiKey);
    }
  }

  private getCurrentService() {
    if (this.currentProvider === 'google' && this.googleAi) {
      return 'google';
    } else if (this.currentProvider === 'openrouter' && this.openRouterService) {
      return 'openrouter';
    }
    throw new Error(`No API service configured for provider: ${this.currentProvider}`);
  }

  async extractTermsFromText(textChunk: string): Promise<Partial<Term>[]> {
    const service = this.getCurrentService();
    
    if (service === 'google') {
      return this.extractTermsFromTextGoogle(textChunk);
    } else {
      return this.openRouterService!.extractTermsFromText(textChunk);
    }
  }

  private async extractTermsFromTextGoogle(textChunk: string): Promise<Partial<Term>[]> {
    if (!this.googleAi) throw new Error('Google AI not initialized');

    const prompt = `
      Analyze the following webnovel text. 
      Identify key proper nouns and recurring terminology that require consistent translation.
      Categorize them into: Person, Location, Martial Art/Skill, Item, Organization.
      
      Return a JSON array where each object has:
      - original: the term in source language
      - category: one of the requested categories
      
      Ignore common words. Focus on unique entities.
      
      Text:
      "${textChunk.slice(0, 30000)}"
    `;

    try {
      const response = await this.googleAi.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'array' as any,
            items: {
              type: 'object' as any,
              properties: {
                original: { type: 'string' as any },
                category: { type: 'string' as any },
              }
            }
          }
        }
      });

      const result = JSON.parse(response.text || "[]");
      return result;
    } catch (error) {
      console.error("Google extraction error:", error);
      return [];
    }
  }

  async findArabicTranslationForTerm(term: string, contextSnippet: string): Promise<string> {
    const service = this.getCurrentService();
    
    if (service === 'google') {
      return this.findArabicTranslationForTermGoogle(term, contextSnippet);
    } else {
      return this.openRouterService!.findArabicTranslationForTerm(term, contextSnippet);
    }
  }

  private async findArabicTranslationForTermGoogle(term: string, contextSnippet: string): Promise<string> {
    if (!this.googleAi) throw new Error('Google AI not initialized');

    const prompt = `
      Find the established or most accurate Arabic translation/transliteration for the webnovel term: "${term}".
      Context of usage: "${contextSnippet}".
      
      If it is a famous anime/novel term (e.g., from Naruto, One Piece, Wuxia novels), find the community accepted Arabic term.
      If it is a generic name, transliterate it accurately to Arabic phonetics.
      
      Return ONLY the Arabic translation string. Nothing else.
    `;

    try {
      const response = await this.googleAi.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
        }
      });
      
      let cleanText = response.text?.trim() || "";
      cleanText = cleanText.replace(/^["']|["']$/g, '');
      return cleanText;
    } catch (error) {
      console.error(`Google search error for ${term}:`, error);
      return term;
    }
  }

  async translateChapterWithGlossary(
    content: string, 
    glossary: Term[]
  ): Promise<string> {
    const service = this.getCurrentService();
    
    if (service === 'google') {
      return this.translateChapterWithGlossaryGoogle(content, glossary);
    } else {
      return this.openRouterService!.translateChapterWithGlossary(content, glossary);
    }
  }

  private async translateChapterWithGlossaryGoogle(
    content: string, 
    glossary: Term[]
  ): Promise<string> {
    if (!this.googleAi) throw new Error('Google AI not initialized');

    const glossaryString = glossary.map(g => `${g.original} -> ${g.translation}`).join('\n');

    const prompt = `
      Translate the following webnovel chapter to Arabic.
      
      CRITICAL RULES:
      1. You MUST strictly adhere to the provided Glossary. If a term appears in the text, use the exact Arabic translation provided below.
      2. Maintain the tone and flow of a webnovel (engaging, dramatic where necessary).
      3. Output ONLY the translated Arabic text.
      
      GLOSSARY (Strict adherence required):
      ${glossaryString}
      
      CHAPTER CONTENT:
      ${content}
    `;

    try {
      const response = await this.googleAi.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
      });

      return response.text || "Translation failed.";
    } catch (error) {
      console.error("Google translation error:", error);
      return "Error generating translation. Please check API Key or quota.";
    }
  }
}

// Singleton instance for the app
let apiServiceInstance: ApiService | null = null;

export const getApiService = (settings?: ApiSettings): ApiService => {
  if (!apiServiceInstance && settings) {
    apiServiceInstance = new ApiService(settings);
  }
  if (!apiServiceInstance) {
    throw new Error('ApiService not initialized. Call getApiService(settings) first.');
  }
  return apiServiceInstance;
};

export const initializeApiService = (settings: ApiSettings): ApiService => {
  apiServiceInstance = new ApiService(settings);
  return apiServiceInstance;
};
