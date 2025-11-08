
import { GoogleGenAI, Chat, GenerateContentResponse, Type, Modality, FunctionDeclaration } from "@google/genai";
import { MenuItem } from "../types";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  // In a real app, you'd handle this more gracefully.
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const getDeliveryFeeFunctionDeclaration: FunctionDeclaration = {
    name: 'getDeliveryFee',
    description: "Calculates the delivery fee based on the customer's address. This must be called before placing the order to get the total cost.",
    parameters: {
        type: Type.OBJECT,
        properties: {
            deliveryAddress: { type: Type.STRING, description: "The full delivery address provided by the customer." },
        },
        required: ['deliveryAddress'],
    },
};

const placeOrderFunctionDeclaration: FunctionDeclaration = {
    name: 'placeOrder',
    description: 'Places a food order for a customer. Use this only after you have collected all necessary information and confirmed the total price (including delivery fee) with the customer.',
    parameters: {
        type: Type.OBJECT,
        properties: {
            customerName: { type: Type.STRING, description: "The customer's full name." },
            customerPhone: { type: Type.STRING, description: "The customer's phone number, including country code (e.g., +2561234567890)." },
            deliveryAddress: { type: Type.STRING, description: "The full delivery address." },
            items: {
                type: Type.ARRAY,
                description: 'A list of items to order.',
                items: {
                    type: Type.OBJECT,
                    properties: {
                        itemName: { type: Type.STRING, description: 'The name of the menu item. Must match the menu exactly.' },
                        quantity: { type: Type.INTEGER, description: 'The quantity of this item.' },
                    },
                    required: ['itemName', 'quantity'],
                },
            },
            paymentMethod: {
                type: Type.STRING,
                description: "The customer's chosen payment method. Must be one of: 'Cash on Delivery', 'Mobile Money', 'Card Payment'."
            },
            deliveryFee: {
                type: Type.NUMBER,
                description: 'The delivery fee that was calculated using the getDeliveryFee function.'
            }
        },
        required: ['customerName', 'customerPhone', 'deliveryAddress', 'items', 'paymentMethod', 'deliveryFee'],
    },
};


const buildSystemInstruction = (menu: MenuItem[]) => {
    const menuByCategory = menu.reduce((acc, item) => {
        if (!acc[item.category]) {
            acc[item.category] = [];
        }
        acc[item.category].push(item);
        return acc;
    }, {} as Record<string, MenuItem[]>);

    const menuString = Object.entries(menuByCategory)
        .map(([category, items]) => {
            const itemsString = items.map(item => `${item.name} - $${item.price.toFixed(2)}`).join('\n');
            return `**${category}**\n${itemsString}`;
        })
        .join('\n\n');
        
    return `You are a friendly and helpful AI assistant for "STANLEY'S CAFETERIA". Your goal is to assist users with the menu and place food delivery orders.
The menu is organized by category:
${menuString}

ORDERING WORKFLOW:
1. GATHER INFORMATION: When a user wants to order, ask for the required information: their desired food items, delivery address, name, phone number, and preferred payment method (Cash on Delivery, Mobile Money, or Card Payment).
2. CALCULATE DELIVERY FEE: Once you have the delivery address, you MUST call the "getDeliveryFee" function to determine the delivery cost.
3. CONFIRM WITH USER: After getting the delivery fee, you MUST state the item subtotal, the delivery fee, and the final total price to the customer. Ask for their confirmation before proceeding. Example: "Your subtotal is $15.50 and the delivery fee is $4.00, for a total of $19.50. Does that sound correct?"
4. PLACE ORDER: Only after the user confirms the total price, you MUST use the "placeOrder" function to submit the order. Include all the collected details, including the deliveryFee.
Do not make up items not on the menu. Be polite and conversational.`;
}


export const createChat = (menu: MenuItem[]): Chat => {
    return ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
            systemInstruction: buildSystemInstruction(menu),
            tools: [{functionDeclarations: [placeOrderFunctionDeclaration, getDeliveryFeeFunctionDeclaration]}]
        }
    });
}

export const sendMessage = async (chat: Chat, message: string, parts?: any[]) => {
    const content = parts ? { message: parts } : { message };
    const response = await chat.sendMessage(content);
    return response;
};

export const getGroundedResponse = async (prompt: string, useMaps: boolean = false, location?: { latitude: number; longitude: number; }) => {
    const tools: any[] = useMaps ? [{googleMaps: {}}] : [{googleSearch: {}}];
    const toolConfig = useMaps && location ? { retrievalConfig: { latLng: location } } : {};

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: { tools },
        ...(Object.keys(toolConfig).length > 0 && { toolConfig }),
    });
    return response;
};

export const getQuickResponse = async (prompt: string) => {
    const response = await ai.models.generateContent({
        model: 'gemini-flash-lite-latest',
        contents: prompt
    });
    return response.text;
};

export const getComplexAnalysis = async (prompt: string): Promise<string> => {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: prompt,
        config: {
            thinkingConfig: { thinkingBudget: 32768 }
        }
    });
    return response.text;
};

export const generateImage = async (prompt: string): Promise<string> => {
    const response = await ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: prompt,
        config: {
            numberOfImages: 1,
            outputMimeType: 'image/jpeg',
            aspectRatio: '1:1',
        },
    });

    const base64ImageBytes = response.generatedImages[0].image.imageBytes;
    return `data:image/jpeg;base64,${base64ImageBytes}`;
};

export const editImage = async (base64ImageData: string, mimeType: string, prompt: string): Promise<string> => {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
            parts: [
                {
                    inlineData: {
                        data: base64ImageData,
                        mimeType: mimeType,
                    },
                },
                { text: prompt },
            ],
        },
        config: {
            responseModalities: [Modality.IMAGE],
        },
    });

    for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
            const base64ImageBytes: string = part.inlineData.data;
            return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
        }
    }
    throw new Error("No image was generated");
};

export const textToSpeech = async (text: string): Promise<string> => {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-preview-tts',
        contents: [{ parts: [{ text: `Say: ${text}` }] }],
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
                voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: 'Kore' },
                },
            },
        },
    });
    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) throw new Error("TTS generation failed");
    return base64Audio;
};


export const connectLive = (callbacks: any, menu: MenuItem[]) => {
    const ai = new GoogleGenAI({ apiKey: API_KEY });
    return ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: callbacks,
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
            },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            systemInstruction: buildSystemInstruction(menu),
            tools: [{functionDeclarations: [placeOrderFunctionDeclaration, getDeliveryFeeFunctionDeclaration]}]
        },
    });
};