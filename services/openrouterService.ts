import OpenAI from 'openai';
import { Term, TermCategory } from '../types';

export class OpenRouterService {
  private client: OpenAI;

  constructor(apiKey: string) {
    this.client = new OpenAI({
      apiKey: apiKey,
      baseURL: 'https://openrouter.ai/api/v1',
      dangerouslyAllowBrowser: true // Allow browser usage
    });
  }

  /**
   * Extract terms from text using OpenRouter
   */
  async extractTermsFromText(textChunk: string): Promise<Partial<Term>[]> {
    // Limit text to fit within credit limits
    const limitedText = textChunk.slice(0, 2000); // Reduced from 30000 to 2000
    
    const prompt = `
      Analyze the following webnovel text. 
      Identify key proper nouns and recurring terminology that require consistent translation.
      Categorize them into: Person, Location, Martial Art/Skill, Item, Organization, Other.
      
      Return ONLY a JSON array where each object has:
      - original: the term in source language
      - category: one of the requested categories
      
      Focus on unique entities like character names, places, and special terms.
      
      Text:
      "${limitedText}"
    `;

    try {
      const response = await this.client.chat.completions.create({
        model: 'anthropic/claude-3-haiku',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 500, // Reduced from default to save credits
        temperature: 0.1
      });

      const content = response.choices[0]?.message?.content;
      console.log('OpenRouter raw response:', content);
      
      if (!content) {
        console.error('OpenRouter: No content in response');
        return [];
      }

      // Try to parse the JSON response
      let result;
      try {
        result = JSON.parse(content);
        console.log('OpenRouter parsed result:', result);
      } catch (parseError) {
        console.error('OpenRouter JSON parse error:', parseError);
        console.error('Raw content that failed to parse:', content);
        
        // Try to extract JSON from the response if it's wrapped in code blocks
        const jsonMatch = content.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          try {
            result = JSON.parse(jsonMatch[0]);
            console.log('OpenRouter extracted JSON from code blocks:', result);
          } catch (extractError) {
            console.error('OpenRouter: Could not extract JSON from code blocks');
            return [];
          }
        } else {
          return [];
        }
      }
      
      // Ensure we have an array
      if (Array.isArray(result)) {
        return result;
      } else if (result && typeof result === 'object' && result.terms) {
        return result.terms;
      } else {
        console.error('OpenRouter: Unexpected response format:', result);
        return [];
      }
    } catch (error) {
      console.error("OpenRouter extraction error:", error);
      
      // Handle credit limit errors specifically
      if (error.message?.includes('402') || error.message?.includes('credits')) {
        console.error('OpenRouter: Insufficient credits - please add more credits to your account');
      }
      
      return [];
    }
  }

  /**
   * Find Arabic translation for a term using OpenRouter
   */
  async findArabicTranslationForTerm(term: string, contextSnippet: string): Promise<string> {
    const prompt = `
      Find the established or most accurate Arabic translation/transliteration for the webnovel term: "${term}".
      Context of usage: "${contextSnippet}".
      
      If it is a famous anime/novel term (e.g., from Naruto, One Piece, Wuxia novels), find the community accepted Arabic term.
      If it is a generic name, transliterate it accurately to Arabic phonetics.
      
      Return ONLY the Arabic translation string. Nothing else.
    `;

    try {
      console.log('OpenRouter: Sending translation request for term:', term);
      console.log('OpenRouter: Using model:', this.client.baseURL);
      
      const response = await this.client.chat.completions.create({
        model: 'anthropic/claude-3-haiku', // Use a reliable model
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 100,
        temperature: 0.3
      });

      console.log('OpenRouter: Raw response:', response);
      
      let cleanText = response.choices[0]?.message?.content?.trim() || "";
      console.log('OpenRouter: Extracted text:', cleanText);
      
      cleanText = cleanText.replace(/^["']|["']$/g, '');
      console.log('OpenRouter: Cleaned text:', cleanText);
      
      return cleanText;
    } catch (error) {
      console.error(`OpenRouter search error for ${term}:`, error);
      console.error('OpenRouter: Error details:', {
        message: error.message,
        status: error.status,
        statusText: error.statusText,
        code: error.code,
        type: error.type
      });
      
      // Return empty string instead of the original term to avoid confusion
      return "";
    }
  }

  /**
   * Translate chapter content using glossary with OpenRouter
   */
  async translateChapterWithGlossary(
    content: string, 
    glossary: Term[]
  ): Promise<string> {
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
      const response = await this.client.chat.completions.create({
        model: 'anthropic/claude-3-haiku',
        messages: [{ role: 'user', content: prompt }]
      });

      return response.choices[0]?.message?.content || "Translation failed.";
    } catch (error) {
      console.error("OpenRouter translation error:", error);
      return "Error generating translation. Please check API Key or quota.";
    }
  }
}
