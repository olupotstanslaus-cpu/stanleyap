
// Audio decoding
export function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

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

// Audio encoding
export function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function createBlob(data: Float32Array): { data: string; mimeType: string; } {
    const l = data.length;
    const int16 = new Int16Array(l);
    for (let i = 0; i < l; i++) {
        int16[i] = data[i] * 32768;
    }
    return {
        data: encode(new Uint8Array(int16.buffer)),
        mimeType: 'audio/pcm;rate=16000',
    };
}

// File to Base64
export const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      // remove "data:mime/type;base64," prefix
      resolve(result.split(',')[1]);
    };
    reader.onerror = (error) => reject(error);
  });

// WhatsApp Link Formatter
export const formatWhatsAppLink = (phone: string, message: string = ''): string => {
  // Remove all non-digit characters from the phone number
  const cleanedPhone = phone.replace(/\D/g, '');
  const encodedMessage = encodeURIComponent(message);
  return `https://wa.me/${cleanedPhone}?text=${encodedMessage}`;
};

// Delivery Fee Calculation
export const ZONES = [
  { keywords: ['downtown', 'central', 'main st'], fee: 2.50 },
  { keywords: ['suburb', 'heights', 'village'], fee: 5.00 },
  { keywords: ['outskirts', 'rural', 'county'], fee: 8.00 },
];
export const DEFAULT_DELIVERY_FEE = 4.00;

export const calculateDeliveryFee = (address: string): number => {
  const lowerCaseAddress = address.toLowerCase();
  for (const zone of ZONES) {
    if (zone.keywords.some(keyword => lowerCaseAddress.includes(keyword))) {
      return zone.fee;
    }
  }
  return DEFAULT_DELIVERY_FEE;
};