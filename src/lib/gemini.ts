import { GoogleGenAI, Type, Modality } from "@google/genai";
import { Scene, AspectRatio, Resolution, VideoStyle, NarrationVoice } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function generateNarration(text: string, voice: NarrationVoice = 'Kore'): Promise<string> {
  const response = await ai.models.generateContent({
    model: "gemini-3.1-flash-tts-preview",
    contents: [{ parts: [{ text: `Say this naturally: ${text}` }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: voice },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) throw new Error("Audio generation failed");
  
  // Return a data URL that can be used directly in an <audio> tag
  return `data:audio/wav;base64,${base64Audio}`;
}

export async function generateScript(
  topic: string, 
  style: VideoStyle = 'cinematic',
  targetDuration: number = 10
): Promise<{ title: string; script: string; scenes: Scene[] }> {
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: `Transform this idea into a detailed video script with discrete scenes. 
    Topic: ${topic}
    Style: ${style}
    Target Scene Duration: ${targetDuration} seconds
    
    Return a JSON object with:
    - title: Creative title
    - script: Full narrative text
    - scenes: Array of objects with { id: string, title: string, description: string, narration: string, visualPrompt: string, duration: number }
    
    The 'narration' field should be the actual text to be spoken by a voiceover artist for that scene.
    The 'visualPrompt' MUST be heavily influenced by the chosen style (${style}). 
    - Cinematic: High-end film look, lighting, depth of field.
    - Cartoonish: Vibrant colors, stylized characters, animated feel.
    - Anime: High-quality Japanese animation style, cel-shading, dynamic lines, expressive lighting.
    - Vintage: Film grain, washed out colors, 8mm or 16mm look.
    - Abstract: Conceptual, geometric, metaphorical visuals.
    The prompt should be highly detailed for a video generation model (Veo), describing lighting, camera movement, and subjects.
    Ensure each scene duration is close to ${targetDuration} seconds.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          script: { type: Type.STRING },
          scenes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                narration: { type: Type.STRING },
                visualPrompt: { type: Type.STRING },
                duration: { type: Type.NUMBER },
              },
              required: ["id", "title", "description", "narration", "visualPrompt", "duration"],
            }
          }
        },
        required: ["title", "script", "scenes"],
      }
    }
  });

  const data = JSON.parse(response.text || "{}");
  return {
    title: (data.title as string) || "Untitled Project",
    script: (data.script as string) || "",
    scenes: (data.scenes || []).map((s: any) => ({
      ...s,
      status: 'draft' as const
    }))
  };
}

export async function generateVideo(
  prompt: string, 
  aspectRatio: AspectRatio = "16:9", 
  resolution: Resolution = "1080p",
  durationSeconds: number = 10
): Promise<{ operationName: string }> {
  // Using veo-3.1-lite-generate-preview as per skill instructions
  const modelToUse = resolution === '4k' ? 'veo-3.1-generate-preview' : 'veo-3.1-lite-generate-preview';
  
  const operation = await ai.models.generateVideos({
    model: modelToUse,
    prompt: prompt,
    config: {
      numberOfVideos: 1,
      resolution: resolution === '4k' ? '4k' : (resolution === '1080p' ? '1080p' : '720p'),
      aspectRatio: aspectRatio as any,
      // Some models might support durationSeconds in the config
      // @ts-ignore
      durationSeconds: durationSeconds
    }
  });

  return { operationName: operation.name };
}

export async function checkVideoStatus(operationName: string): Promise<{ done: boolean; videoUrl?: string; error?: string }> {
  const operation = await ai.operations.get(operationName as any);
  
  if (operation.done) {
    if (operation.error) {
      return { done: true, error: (operation.error as any).message || "Unknown error" };
    }
    const response = (operation as any).response;
    const videoUrl = response?.videos?.[0]?.uri;
    return { done: true, videoUrl };
  }
  
  return { done: false };
}
