import axios from 'axios';
import { Message, ChatSettings } from '../types'
import { getBaseURL } from '../helpers/axios';

const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000';

export const fetchModels = async (): Promise<string[]> => {
  const response = await axios.get(`${getBaseURL()}/ai/groq_powered_models`);
  return response.data.models;
};

export const sendChatMessage = async (
  messages: Message[],
  settings: ChatSettings
): Promise<string> => {
  const response = await axios.post(`${API_BASE_URL}/ai/groq_powered_chat`, {
    messages: messages.map(({ role, content }) => ({ role, content })),
    model: settings.model,
    temperature: settings.temperature,
    max_tokens: settings.maxTokens,
    stream: settings.stream,
  });
  
  return response.data.response;
};
