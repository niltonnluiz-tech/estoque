import { GoogleGenAI, Type } from "@google/genai";
import { Department } from '../types';

export const suggestItemsForDepartment = async (department: Department): Promise<string[]> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.warn("API Key not found. Returning empty suggestions.");
    return [];
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    
    const prompt = `List 5 essential inventory items commonly found in the "${department}" department of a large organization. Return only a JSON array of strings containing the item names in Portuguese. Do not include quantities or markdown formatting.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.STRING
          }
        }
      }
    });

    const text = response.text;
    if (text) {
      return JSON.parse(text) as string[];
    }
    return [];
  } catch (error) {
    console.error("Gemini AI Error:", error);
    return [];
  }
};

export const analyzeStockStatus = async (items: any[], department: Department): Promise<string> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) return "API Key ausente. Não é possível gerar análise.";

  try {
    const ai = new GoogleGenAI({ apiKey });
    const itemsList = items.map(i => `${i.name}: ${i.quantity} ${i.unit}`).join(', ');
    
    const prompt = `Analise o seguinte estoque do departamento de ${department}: [${itemsList}]. 
    Identifique itens que podem estar em baixa quantidade ou em excesso (baseado no senso comum para este departamento) e dê 3 recomendações curtas de gestão. 
    Responda em Português, texto corrido, tom profissional. Máximo 50 palavras.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "Sem análise disponível.";

  } catch (error) {
    console.error("Gemini Analysis Error", error);
    return "Erro ao gerar análise.";
  }
}