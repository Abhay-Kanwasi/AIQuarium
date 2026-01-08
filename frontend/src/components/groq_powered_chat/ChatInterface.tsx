import { useState, useEffect, useMemo, useRef } from 'react';
import {
    Button,
    CircularProgress,
  Container,
  FormControl,
  InputLabel,
  MenuItem,
  TextField,
  Typography,
  Snackbar,
  Alert,
  Stack,
  Paper,
  ThemeProvider,
  CssBaseline,
  Box,
  useMediaQuery,
  Divider,
  IconButton,
  Tooltip,
  LinearProgress,
  Fade,
  Avatar,
  List,
  ListItem,
  Select
} from '@mui/material';

import { 
  ContentCopy, 
  Send, 
  Refresh, 
  LightbulbOutlined,
  FormatQuote,
  PersonOutline,
  SmartToy,
} from '@mui/icons-material';

import { useNavigate } from 'react-router-dom';
import HeaderBar from '../header/Header';
import { createAppTheme } from '../../themes/CustomTheme';
import axiosService, { getBaseURL } from '../../helpers/axios';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface ChatResponse {
  response: string;
  model: string;
}

type ModelOption = {
  value: string;
  label: string;
  description: string;
};

// Tips for effective chatting
const chatTips = [
  "Ask clear, specific questions for better responses",
  "Try different models for different types of tasks",
  "Use LLaMa models for creative or reasoning tasks",
  "Qwen Coder works best for programming tasks",
  "You can reset the conversation at any time"
];

type ThemeMode = 'light' | 'dark';

const ChatInterface: React.FC = () => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [inputText, setInputText] = useState('');
    const [loading, setLoading] = useState(false);
    const [progress, setProgress] = useState(0); 
    const [error, setError] = useState('');
    const [copied, setCopied] = useState(false);
    const [showTips, setShowTips] = useState(false);
    const [temperature, setTemperature] = useState(0.7);
    const [maxTokens, setMaxTokens] = useState(800);
    const [showSettings, setShowSettings] = useState(false);
    const [models, setModels] = useState<ModelOption[]>([]);
    const [selectedModel, setSelectedModel] = useState<string>('');

    const navigate = useNavigate();
    const prefersDarkMode = useMediaQuery('(prefers-color-scheme: dark)');
    const [mode, setMode] = useState<ThemeMode>(prefersDarkMode ? 'dark' : 'light');
    const theme = useMemo(() => createAppTheme(mode), [mode]);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    
    const fetchModels = async () => {
        try {
            const resp = await axiosService.get(`${getBaseURL()}/ai/groq_powered_models/`);
            const modelData: ModelOption[] = resp.data.models;

            setModels(modelData);
            if (modelData.length > 0) {
            setSelectedModel(modelData[0].value); 
            }
        } catch (error) {
            console.error('Error fetching models:', error);
        }
    };

    useEffect(() => {
        fetchModels()
      if (copied) {
          const timer = setTimeout(() => setCopied(false), 2000);
          return () => clearTimeout(timer);
      }
    }, [copied]);

    // Simulate progress during loading
    useEffect(() => {
        let timer: ReturnType<typeof setTimeout> | ReturnType<typeof setInterval>;
        if (loading) {
            setProgress(0);
            timer = setInterval(() => {
                setProgress(prev => {
                    const increment = prev < 30 ? 10 : prev < 60 ? 5 : 1;
                    return Math.min(prev + increment, 90);
                });
            }, 500);
        } else {
            setProgress(100);
            timer = setTimeout(() => setProgress(0), 1000);
        }
        return () => clearInterval(timer as number);
    }, [loading]);

    // Scroll to bottom when new messages are added
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const sendMessage = async () => {
        if (!inputText.trim()) {
            setError('Please enter a message');
            return;
        }

        const userMessage: Message = {
            role: 'user',
            content: inputText,
            timestamp: new Date()
        };

        setMessages(prev => [...prev, userMessage]);
        setInputText('');
        setLoading(true);
        setError('');
        try {
            const payload = {
                model: selectedModel,
                messages: [...messages, userMessage].map(msg => ({
                    role: msg.role,
                    content: msg.content
                })),
                temperature: temperature,
                max_tokens: maxTokens
            };

            const response = await axiosService.post<ChatResponse>(
                `${getBaseURL()}/ai/groq_powered_chat/`,
                payload
            );
            
            const assistantMessage: Message = {
                role: 'assistant',
                content: response.data.response,
                timestamp: new Date()
            };

            setMessages(prev => [...prev, assistantMessage]);
        } catch (err) {
            console.error(err);
            setError('Network error. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        // Use a separate state or timeout to avoid affecting other states
        const timer = setTimeout(() => {
            // Just show a brief indication without affecting main copied state
        }, 100);
        return () => clearTimeout(timer);
    };

    const formatTime = (date: Date) => {
        return date.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const resetConversation = () => {
        setMessages([]);
    };

    const toggleTheme = () => {
        setMode((prevMode) => (prevMode === 'light' ? 'dark' : 'light'));
    };

    const handleBackToHome = () => {
        navigate("/dashboard");
    };

    const getRandomTip = () => {
        return chatTips[Math.floor(Math.random() * chatTips.length)];
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    return (
        <ThemeProvider theme={theme}>
            <CssBaseline />
            <Box 
                sx={{ 
                    minHeight: '100vh',
                    width: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    backgroundColor: theme.palette.background.default,
                    backgroundImage: mode === 'light' 
                        ? 'radial-gradient(circle at 50% 50%, rgba(37, 99, 235, 0.1), rgba(255, 255, 255, 0) 70%)'
                        : 'radial-gradient(circle at 50% 50%, rgba(96, 165, 250, 0.05), rgba(15, 23, 42, 0) 70%)',
                }}
            >
                <HeaderBar
                    mode={mode}
                    toggleTheme={toggleTheme}
                    handleBackToHome={handleBackToHome}
                />
                
                <Box sx={{ display: 'flex', flexDirection: 'row', flexGrow: 1, width: '100%' }}>
                    
                    {/* Main Content */}
                    <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', width: 'calc(100% - 40px)' }}>
                        <Container maxWidth="lg" sx={{ mt: 4, mb: 8, display: 'flex', flexDirection: 'column', flexGrow: 1, width: '100%' }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                                <Typography variant="h4" sx={{ fontWeight: 'bold' }}>Groq-Powered Chat</Typography>
                                <Box sx={{ display: 'flex', gap: 1 }}>
                                    <Tooltip title={showSettings ? "Hide model settings" : "Show model settings"}>
                                        <IconButton 
                                            onClick={() => setShowSettings(!showSettings)} 
                                            color={showSettings ? "primary" : "default"}
                                        >
                                            <SmartToy />
                                        </IconButton>
                                    </Tooltip>
                                    <Tooltip title={showTips ? "Hide chat tips" : "Show chat tips"}>
                                        <IconButton 
                                            onClick={() => setShowTips(!showTips)} 
                                            color={showTips ? "primary" : "default"}
                                        >
                                            <LightbulbOutlined />
                                        </IconButton>
                                    </Tooltip>
                                </Box>
                            </Box>

                            {showTips && (
                                <Paper elevation={1} sx={{ p: 2, mb: 3, borderLeft: `4px solid ${theme.palette.primary.main}` }}>
                                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                        <FormatQuote sx={{ mr: 1, transform: 'scaleX(-1)' }} color="primary" />
                                        <Typography variant="body1" fontStyle="italic">{getRandomTip()}</Typography>
                                        <FormatQuote sx={{ ml: 1 }} color="primary" />
                                    </Box>
                                </Paper>
                            )}

                            {showSettings && (
                                <Paper
                                    elevation={3}
                                    sx={{
                                        p: 3,
                                        mb: 3,
                                        borderRadius: 2,
                                        transition: 'all 0.3s ease',
                                        '&:hover': {
                                            boxShadow: mode === 'light' ? '0 8px 16px rgba(0,0,0,0.1)' : '0 8px 16px rgba(0,0,0,0.3)'
                                        }
                                    }}
                                >
                                    <Typography variant="h6" gutterBottom>Model Settings</Typography>
                                    <Stack spacing={3}>
                                         <FormControl fullWidth>
                                            <InputLabel id="model-select-label">AI Model</InputLabel>
                                            <Select
                                                labelId="model-select-label"
                                                value={selectedModel}
                                                label="AI Model"
                                                onChange={(e) => setSelectedModel(e.target.value)}
                                                sx={{ borderRadius: 1.5 }}
                                            >
                                                {models.map((m) => (
                                                <MenuItem key={m.value} value={m.value}>
                                                    <Box>
                                                    <Typography variant="body1">{m.label}</Typography>
                                                    <Typography variant="caption" color="text.secondary">
                                                        {m.description}
                                                    </Typography>
                                                    </Box>
                                                </MenuItem>
                                                ))}
                                            </Select>
                                            </FormControl>
                                        <Box sx={{ display: 'flex', gap: 2, flexWrap: { xs: 'wrap', md: 'nowrap' } }}>
                                            <TextField
                                                label="Temperature"
                                                type="number"
                                                fullWidth
                                                value={temperature}
                                                onChange={(e) => setTemperature(parseFloat(e.target.value))}
                                                inputProps={{ min: 0, max: 1, step: 0.1 }}
                                                helperText="Lower = more deterministic (0-1)"
                                                sx={{ borderRadius: 1.5 }}
                                            />
                                            <TextField
                                                label="Max Tokens"
                                                type="number"
                                                fullWidth
                                                value={maxTokens}
                                                onChange={(e) => setMaxTokens(parseInt(e.target.value))}
                                                inputProps={{ min: 100, max: 4000, step: 100 }}
                                                helperText="Response length limit"
                                                sx={{ borderRadius: 1.5 }}
                                            />
                                        </Box>
                                    </Stack>
                                </Paper>
                            )}

                            <Paper
                                elevation={3}
                                sx={{
                                    borderRadius: 2,
                                    flexGrow: 1,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    mb: 2,
                                    maxHeight: showSettings ? 'calc(100vh - 450px)' : 'calc(100vh - 300px)',
                                    transition: 'all 0.3s ease',
                                    '&:hover': {
                                        boxShadow: mode === 'light' ? '0 8px 16px rgba(0,0,0,0.1)' : '0 8px 16px rgba(0,0,0,0.3)'
                                    }
                                }}
                            >
                                <List
                                    sx={{
                                        p: 2,
                                        flexGrow: 1,
                                        overflow: 'auto',
                                        backgroundColor: mode === 'light' ? 'rgba(0,0,0,0.01)' : 'rgba(255,255,255,0.01)',
                                    }}
                                >
                                    {messages.length === 0 ? (
                                        <Box 
                                            sx={{ 
                                                display: 'flex', 
                                                flexDirection: 'column', 
                                                alignItems: 'center', 
                                                justifyContent: 'center',
                                                height: '100%',
                                                opacity: 0.7 
                                            }}
                                        >
                                            <SmartToy sx={{ fontSize: 60, mb: 2, opacity: 0.5 }} />
                                            <Typography variant="h6">Start a conversation</Typography>
                                            <Typography variant="body2" color="text.secondary" align="center" sx={{ mt: 1, maxWidth: '80%' }}>
                                                Send a message to begin chatting with the AI assistant
                                            </Typography>
                                        </Box>
                                    ) : (
                                        messages.map((message, index) => (
                                            <ListItem
                                                key={index}
                                                sx={{
                                                    display: 'flex',
                                                    flexDirection: 'column',
                                                    alignItems: message.role === 'user' ? 'flex-end' : 'flex-start',
                                                    px: 0,
                                                    py: 1
                                                }}
                                            >
                                                <Box
                                                    sx={{
                                                        display: 'flex',
                                                        alignItems: 'flex-start',
                                                        maxWidth: '95%'
                                                    }}
                                                >
                                                    <Avatar
                                                        sx={{
                                                            bgcolor: message.role === 'user' ? 'primary.main' : 'secondary.main',
                                                            width: 36,
                                                            height: 36,
                                                            mr: message.role === 'user' ? 0 : 1.5,
                                                            ml: message.role === 'user' ? 1.5 : 0,
                                                            order: message.role === 'user' ? 1 : 0
                                                        }}
                                                    >
                                                        {message.role === 'user' ? <PersonOutline /> : <SmartToy />}
                                                    </Avatar>
                                                    <Paper
                                                        elevation={1}
                                                        sx={{
                                                            p: 2,
                                                            borderRadius: 2,
                                                            backgroundColor: message.role === 'user'
                                                                ? theme.palette.primary.main
                                                                : mode === 'light' ? '#f5f5f5' : theme.palette.background.paper,
                                                            color: message.role === 'user' ? '#fff' : 'inherit',
                                                            position: 'relative',
                                                            '&:hover .message-actions': {
                                                                opacity: 1
                                                            }
                                                        }}
                                                    >
                                                        <Box sx={{ '& pre': { margin: 0 } }}>
                                                            {message.content.split('```').map((part, i) => {
                                                                if (i % 2 === 0) {
                                                                    // Regular text - decode HTML entities first
                                                                    const decodedText = part
                                                                        .replace(/&gt;/g, '>')
                                                                        .replace(/&lt;/g, '<')
                                                                        .replace(/&quot;/g, '"')
                                                                        .replace(/&#39;/g, "'")
                                                                        .replace(/&amp;/g, '&');
                                                                    
                                                                    return (
                                                                        <Typography
                                                                            key={i}
                                                                            variant="body1"
                                                                            component="div"
                                                                            sx={{ whiteSpace: 'pre-wrap', display: 'inline' }}
                                                                            dangerouslySetInnerHTML={{
                                                                                __html: decodedText
                                                                                    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                                                                                    .replace(/`([^`]+)`/g, `<code style="background-color: ${mode === 'light' ? '#f1f3f4' : '#374151'}; color: ${mode === 'light' ? '#d73a49' : '#f87171'}; padding: 2px 6px; border-radius: 4px; font-family: 'Consolas', monospace; font-size: 0.9em;">$1</code>`)
                                                                            }}
                                                                        />
                                                                    );
                                                                } else {
                                                                    // Code block - decode HTML entities
                                                                    const cleanCode = part.trim()
                                                                        .replace(/&gt;/g, '>')
                                                                        .replace(/&lt;/g, '<')
                                                                        .replace(/&quot;/g, '"')
                                                                        .replace(/&#39;/g, "'")
                                                                        .replace(/&amp;/g, '&');
                                                                    
                                                                    return (
                                                                        <Box
                                                                            key={i}
                                                                            sx={{
                                                                                backgroundColor: mode === 'light' ? '#f8f9fa' : '#2d3748',
                                                                                border: `1px solid ${mode === 'light' ? '#e9ecef' : '#4a5568'}`,
                                                                                borderRadius: 2,
                                                                                my: 1.5,
                                                                                overflow: 'hidden'
                                                                            }}
                                                                        >
                                                                            <Box
                                                                                sx={{
                                                                                    backgroundColor: mode === 'light' ? '#e9ecef' : '#4a5568',
                                                                                    px: 1.5,
                                                                                    py: 1,
                                                                                    display: 'flex',
                                                                                    justifyContent: 'space-between',
                                                                                    alignItems: 'center'
                                                                                }}
                                                                            >
                                                                                <Typography variant="caption">Code</Typography>
                                                                                <Button
                                                                                    size="small"
                                                                                    onClick={() => copyToClipboard(cleanCode)}
                                                                                    sx={{ minWidth: 'auto', p: 0.5, fontSize: '0.7rem' }}
                                                                                >
                                                                                    Copy
                                                                                </Button>
                                                                            </Box>
                                                                            <Box
                                                                                component="pre"
                                                                                sx={{
                                                                                    p: 2,
                                                                                    m: 0,
                                                                                    fontFamily: 'Consolas, Monaco, monospace',
                                                                                    fontSize: '0.875rem',
                                                                                    lineHeight: 1.4,
                                                                                    overflowX: 'auto',
                                                                                    color: mode === 'light' ? '#212529' : '#e2e8f0',
                                                                                    whiteSpace: 'pre-wrap'
                                                                                }}
                                                                            >
                                                                                {cleanCode}
                                                                            </Box>
                                                                        </Box>
                                                                    );
                                                                }
                                                            })}
                                                        </Box>
                                                        <Box
                                                            className="message-actions"
                                                            sx={{
                                                                position: 'absolute',
                                                                top: 0,
                                                                right: 0,
                                                                transform: 'translateY(-100%)',
                                                                opacity: 0,
                                                                transition: 'opacity 0.2s',
                                                                display: 'flex',
                                                                gap: 0.5,
                                                                p: 0.5
                                                            }}
                                                        >
                                                            <Tooltip title="Copy message">
                                                                <IconButton
                                                                    size="small"
                                                                    onClick={() => copyToClipboard(message.content)}
                                                                    sx={{ backgroundColor: mode === 'light' ? 'rgba(255,255,255,0.9)' : 'rgba(0,0,0,0.6)' }}
                                                                >
                                                                    <ContentCopy fontSize="small" />
                                                                </IconButton>
                                                            </Tooltip>
                                                        </Box>
                                                    </Paper>
                                                </Box>
                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                    sx={{
                                                        mt: 0.5,
                                                        alignSelf: message.role === 'user' ? 'flex-end' : 'flex-start',
                                                        mr: message.role === 'user' ? 7 : 0,
                                                        ml: message.role === 'user' ? 0 : 7,
                                                    }}
                                                >
                                                    {formatTime(message.timestamp)}
                                                </Typography>
                                            </ListItem>
                                        ))
                                    )}
                                    <div ref={messagesEndRef} />
                                </List>

                                {loading && (
                                    <Box sx={{ width: '100%' }}>
                                        <LinearProgress variant="determinate" value={progress} />
                                        <Typography variant="caption" align="center" display="block" sx={{ py: 0.5 }}>
                                            {progress < 30 ? 'Processing your message...' : 
                                            progress < 60 ? 'Generating response...' : 
                                            'Finalizing answer...'}
                                        </Typography>
                                    </Box>
                                )}

                                <Divider />

                                <Box sx={{ p: 2, display: 'flex', alignItems: 'flex-end', gap: 1 }}>
                                    <TextField
                                        fullWidth
                                        multiline
                                        maxRows={4}
                                        placeholder="Type your message here..."
                                        value={inputText}
                                        onChange={(e) => setInputText(e.target.value)}
                                        onKeyDown={handleKeyPress}
                                        disabled={loading}
                                        sx={{
                                            '& .MuiOutlinedInput-root': {
                                                borderRadius: 1.5,
                                            }
                                        }}
                                    />
                                    <Box sx={{ display: 'flex', gap: 1 }}>
                                        <Tooltip title="Send message">
                                            <span>
                                                <Button
                                                    variant="contained"
                                                    color="primary"
                                                    disabled={loading || !inputText.trim()}
                                                    onClick={sendMessage}
                                                    sx={{
                                                        borderRadius: 1.5,
                                                        height: 56,
                                                        minWidth: 56,
                                                        width: 56,
                                                        p: 0
                                                    }}
                                                >
                                                    {loading ? <CircularProgress size={24} /> : <Send />}
                                                </Button>
                                            </span>
                                        </Tooltip>
                                        {messages.length > 0 && (
                                            <Tooltip title="Reset conversation">
                                                <Button
                                                    variant="outlined"
                                                    color="secondary"
                                                    disabled={loading}
                                                    onClick={resetConversation}
                                                    sx={{
                                                        borderRadius: 1.5,
                                                        height: 56,
                                                        minWidth: 56,
                                                        width: 56,
                                                        p: 0
                                                    }}
                                                >
                                                    <Refresh />
                                                </Button>
                                            </Tooltip>
                                        )}
                                    </Box>
                                </Box>
                            </Paper>

                            {error && (
                                <Fade in={!!error}>
                                    <Alert
                                        severity="error"
                                        sx={{
                                            mb: 2,
                                            borderRadius: 1.5
                                        }}
                                        onClose={() => setError('')}
                                    >
                                        {error}
                                    </Alert>
                                </Fade>
                            )}

                            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 1 }}>
                                <Typography variant="caption" color="text.secondary">
                                    Currently using: {models.find(m => m.value === selectedModel)?.label || selectedModel}
                                </Typography>
                            </Box>
                        </Container>

                        <Snackbar open={copied} autoHideDuration={2000} onClose={() => setCopied(false)}>
                            <Alert severity="success" variant="filled" sx={{ borderRadius: 1.5 }}>
                                Message copied to clipboard!
                            </Alert>
                        </Snackbar>
                </Box>        
                </Box>
            </Box>
        </ThemeProvider>
    );
}

export default ChatInterface;