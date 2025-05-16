import { useState, useEffect } from 'react';
import { 
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Popover,
  Paper,
  Box,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Slider,
  FormControlLabel,
  Switch,
  SelectChangeEvent
} from '@mui/material';
import { Settings, Clear, Close } from '@mui/icons-material';
import { useChatStore } from '../../store/chatStore';

// Define TypeScript interfaces
interface ChatSettings {
  model: string;
  temperature: number;
  maxTokens: number;
  stream: boolean;
}

interface ChatStoreInterface {
  settings: ChatSettings;
  updateSettings: (newSettings: Partial<ChatSettings>) => void;
  clearMessages: () => void;
}

// Function to fetch models - replacing the React Query implementation
const fetchModels = async (): Promise<string[]> => {
  try {
    const response = await fetch('/api/models');
    if (!response.ok) {
      throw new Error('Failed to fetch models');
    }
    return await response.json();
  } catch (error) {
    console.error('Error fetching models:', error);
    return ['llama3-8b', 'mixtral-8x7b']; // Default fallback models
  }
};

export function ChatHeader() {
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
  const [models, setModels] = useState<string[]>([]);
  
  // Cast to our interface type
  const { settings, updateSettings, clearMessages } = useChatStore() as ChatStoreInterface;
  
  // Fetch models on component mount - replacing React Query
  useEffect(() => {
    const getModels = async () => {
      const fetchedModels = await fetchModels();
      setModels(fetchedModels);
    };
    
    getModels();
  }, []);

  const handleSettingsClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
    setShowSettings(true);
  };

  const handleClose = () => {
    setShowSettings(false);
    setAnchorEl(null);
  };

  const handleModelChange = (event: SelectChangeEvent) => {
    updateSettings({ model: event.target.value });
  };

  const handleTemperatureChange = (_event: Event, newValue: number | number[]) => {
    updateSettings({ temperature: newValue as number });
  };

  const handleMaxTokensChange = (_event: Event, newValue: number | number[]) => {
    updateSettings({ maxTokens: newValue as number });
  };

  const handleStreamToggle = (event: React.ChangeEvent<HTMLInputElement>) => {
    updateSettings({ stream: event.target.checked });
  };

  return (
    <AppBar position="sticky">
      <Toolbar sx={{ 
        background: 'linear-gradient(to right, #3f51b5, #2196f3)',
        justifyContent: 'space-between' 
      }}>
        <Typography variant="h6" component="h1" fontWeight="bold">
          Groq Chatbot
        </Typography>
        
        <Box sx={{ display: 'flex', gap: 1 }}>
          <IconButton 
            color="inherit" 
            onClick={clearMessages}
            title="Clear Chat"
          >
            <Clear />
          </IconButton>
          
          <IconButton
            color="inherit"
            onClick={handleSettingsClick}
            aria-label="Settings"
            sx={{ bgcolor: 'rgba(255, 255, 255, 0.2)', '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.3)' } }}
          >
            <Settings />
          </IconButton>
        </Box>
        
        <Popover
          open={showSettings}
          anchorEl={anchorEl}
          onClose={handleClose}
          anchorOrigin={{
            vertical: 'bottom',
            horizontal: 'right',
          }}
          transformOrigin={{
            vertical: 'top',
            horizontal: 'right',
          }}
        >
          <Paper 
            sx={{ 
              width: '360px', 
              p: 3,
              backdropFilter: 'blur(10px)',
              bgcolor: theme => theme.palette.mode === 'dark' ? 'rgba(33, 33, 33, 0.8)' : 'rgba(255, 255, 255, 0.8)',
            }}
          >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" fontWeight="medium">Settings</Typography>
              <IconButton size="small" onClick={handleClose} aria-label="Close">
                <Close fontSize="small" />
              </IconButton>
            </Box>
            
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <FormControl fullWidth variant="outlined" size="small">
                <InputLabel id="model-select-label">Model</InputLabel>
                <Select
                  labelId="model-select-label"
                  id="model-select"
                  value={settings.model || (models.length > 0 ? models[0] : '')}
                  onChange={handleModelChange}
                  label="Model"
                >
                  {models.map((model) => (
                    <MenuItem key={model} value={model}>
                      {model.charAt(0).toUpperCase() + model.slice(1)}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              
              <Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2">Temperature: {settings.temperature.toFixed(1)}</Typography>
                </Box>
                <Slider
                  min={0}
                  max={1}
                  step={0.1}
                  value={settings.temperature}
                  onChange={handleTemperatureChange}
                  valueLabelDisplay="auto"
                  aria-labelledby="temperature-slider"
                />
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
                  <Typography variant="caption" color="text.secondary">Precise</Typography>
                  <Typography variant="caption" color="text.secondary">Creative</Typography>
                </Box>
              </Box>
              
              <Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2">Max Tokens: {settings.maxTokens}</Typography>
                </Box>
                <Slider
                  min={100}
                  max={2000}
                  step={100}
                  value={settings.maxTokens}
                  onChange={handleMaxTokensChange}
                  valueLabelDisplay="auto"
                  aria-labelledby="max-tokens-slider"
                />
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
                  <Typography variant="caption" color="text.secondary">Short</Typography>
                  <Typography variant="caption" color="text.secondary">Long</Typography>
                </Box>
              </Box>
              
              <FormControlLabel
                control={<Switch checked={settings.stream} onChange={handleStreamToggle} />}
                label="Stream Response"
              />
            </Box>
          </Paper>
        </Popover>
      </Toolbar>
    </AppBar>
  );
}