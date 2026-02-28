import axios from "axios";

const TTS_API = "https://googlespeak.netlify.app/api/tts";
const AI_API = "https://groqprompt.netlify.app/api/ai";

export const generateAudio = async (
  text: string,
  lang: string = "es-ES",
): Promise<string> => {
  try {
    const response = await axios.get(TTS_API, {
      params: { text, lang },
    });
    // Trả về chuỗi base64 của audio
    return response.data.audioContent;
  } catch (error) {
    console.error("Lỗi khi gọi API TTS:", error);
    throw error;
  }
};

export const generateAIResponse = async (prompt: string): Promise<string> => {
  try {
    const response = await axios.post(AI_API, { prompt });
    return response.data.result;
  } catch (error) {
    console.error("Lỗi khi gọi API AI:", error);
    throw error;
  }
};

export const playAudioBase64 = (base64String: string) => {
  const audio = new Audio(base64String);
  audio.play();
};
