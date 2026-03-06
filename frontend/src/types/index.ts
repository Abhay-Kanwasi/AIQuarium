export type ThemeMode = 'light' | 'dark';

export interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface ChatState {
  messages: Message[];
  isLoading: boolean;
  error: string | null;
}

export interface ChatSettings {
  model: string;
  temperature: number;
  maxTokens: number;
  stream: boolean;
}

export interface AITool {
  id: string;
  name: string;
  description: string;
  categories: string[];
  rating: number;
  image_url: string;
  link: string;
  features: string[];
  is_favorite: boolean;
  project_type: 'api_tool' | 'ml_project';
}

export interface LogData {
  LogLevel: string;
  LogActivity: string;
  LogData: string;
  LogDetails: string;
}
