
import { GoogleGenAI, Chat, Modality, Content } from "@google/genai";
import type { Message as StorableMessage } from './AuthService';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
    throw new Error("API_KEY environment variable is not set.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

// --- Audio Decoding Utilities ---

/**
 * Decodes a base64 string into a Uint8Array.
 * @param base64 The base64 encoded string.
 * @returns The decoded Uint8Array.
 */
export function decode(base64: string): Uint8Array {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
}

/**
 * Decodes raw PCM audio data into an AudioBuffer for playback.
 * @param data The raw audio data.
 * @param ctx The AudioContext to use for decoding.
 * @param sampleRate The sample rate of the audio.
 * @param numChannels The number of audio channels.
 * @returns A promise that resolves to an AudioBuffer.
 */
export async function decodeAudioData(
    data: Uint8Array,
    ctx: AudioContext,
    sampleRate: number,
    numChannels: number,
): Promise<AudioBuffer> {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

    for (let channel = 0; channel < numChannels; channel++) {
        const channelData = buffer.getChannelData(channel);
        for (let i = 0; i < frameCount; i++) {
            channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
        }
    }
    return buffer;
}


// --- API Functions ---

// Fix: Add missing generateStory function.
export const generateStory = async (prompt: string): Promise<string> => {
  const model = 'gemini-2.5-flash';
  const systemInstruction = "You are a master storyteller. Weave a captivating and imaginative story based on the user's prompt. The story should be well-structured with a clear beginning, middle, and end. Use vivid descriptions and engaging language.";
  
  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.9,
      },
    });

    const story = response.text;
    if (!story) {
        throw new Error("The model did not return a story.");
    }
    return story;
  } catch (error) {
    console.error("Error generating story:", error);
    if (error instanceof Error) {
        throw new Error(`Failed to generate story: ${error.message}`);
    }
    throw new Error("An unknown error occurred while generating the story.");
  }
};

export const fileToDataUrl = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
    });
};

const mapMessagesToContent = (messages: StorableMessage[]): Content[] => {
    return messages.map(msg => {
        const parts: any[] = [];
        if (msg.text && msg.text.trim() !== '') {
            parts.push({ text: msg.text });
        }
        if (msg.files) {
            msg.files.forEach(file => {
                parts.push({
                    inlineData: {
                        mimeType: file.type,
                        data: file.dataUrl.split(',')[1],
                    },
                });
            });
        }
        return {
            role: msg.role,
            parts,
        };
    }).filter(content => content.parts.length > 0);
};

export const startChatSession = (history: StorableMessage[] = []): Chat => {
    const model = 'gemini-2.5-flash';
    const systemInstruction = "You are an expert academic tutor specializing in the curriculum of ENCG Marrakech (École Nationale de Commerce et de Gestion de Marrakech). Your primary role is to assist students in Commerce and Management. Provide clear explanations of courses, solve exercises, offer study guides, and answer questions related to topics like marketing, finance, accounting, management, and economics, all within the context of the Moroccan academic system. Always be helpful, encouraging, and precise in your answers.";
    const formattedHistory = mapMessagesToContent(history);

    const chat = ai.chats.create({
        model,
        history: formattedHistory,
        config: {
            systemInstruction,
        }
    });
    return chat;
};

export const generateSpeech = async (textToSpeak: string, language: 'en' | 'ar' | 'ma'): Promise<string> => {
    const model = 'gemini-2.5-flash-preview-tts';
    let prompt = textToSpeak;

    // Modify the prompt based on the selected language to guide the TTS model
    switch (language) {
        case 'ar':
            prompt = `Say in standard Arabic: ${textToSpeak}`;
            break;
        case 'ma':
            prompt = `Say in Moroccan Darija: ${textToSpeak}`;
            break;
        case 'en':
        default:
            // No prefix needed for English
            break;
    }

    try {
        const response = await ai.models.generateContent({
            model,
            contents: [{ parts: [{ text: prompt }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: 'Kore' } // Using a versatile voice
                    }
                }
            }
        });
        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!base64Audio) {
            throw new Error("No audio data received from API.");
        }
        return base64Audio;
    } catch (error) {
        console.error("Error generating speech:", error);
        throw new Error("Failed to generate audio.");
    }
};
