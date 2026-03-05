import { useState, useEffect, useRef } from 'react';
import {
  Button,
  CircularProgress,
  FormControl,
  InputLabel,
  MenuItem,
  TextField,
  Typography,
  Snackbar,
  Alert,
  Stack,
  Paper,
  Box,
  Divider,
  IconButton,
  Tooltip,
  LinearProgress,
  Avatar,
  List,
  ListItem,
  Select,
  Collapse,
} from '@mui/material';
import {
  ContentCopy,
  Send,
  Refresh,
  PersonOutline,
  SmartToy,
  Settings,
  Chat,
} from '@mui/icons-material';

import ThemedLayout from '../layout/ThemedLayout';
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

interface ModelOption {
  value: string;
  label: string;
  description: string;
}

const glassPanel = {
  background: 'rgba(18, 18, 42, 0.5)',
  backdropFilter: 'blur(12px)',
  border: '1px solid rgba(99, 102, 241, 0.1)',
};

const ChatInterface: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(800);
  const [showSettings, setShowSettings] = useState(false);
  const [models, setModels] = useState<ModelOption[]>([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [copySnack, setCopySnack] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    axiosService
      .get(`${getBaseURL()}/ai/groq_powered_models/`)
      .then((resp) => {
        const data: ModelOption[] = resp.data.models;
        setModels(data);
        if (data.length > 0) setSelectedModel(data[0].value);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!loading) return;
    setProgress(0);
    const timer = setInterval(() => {
      setProgress(prev => Math.min(prev + (prev < 30 ? 10 : prev < 60 ? 5 : 1), 90));
    }, 500);
    return () => clearInterval(timer);
  }, [loading]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    if (!inputText.trim()) return;
    const userMsg: Message = { role: 'user', content: inputText, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setLoading(true);
    setError('');
    try {
      const resp = await axiosService.post<ChatResponse>(
        `${getBaseURL()}/ai/groq_powered_chat/`,
        {
          model: selectedModel,
          messages: [...messages, userMsg].map(m => ({ role: m.role, content: m.content })),
          temperature,
          max_tokens: maxTokens,
        },
      );
      setMessages(prev => [...prev, { role: 'assistant', content: resp.data.response, timestamp: new Date() }]);
    } catch {
      setError('Failed to get a response. Please try again.');
    } finally {
      setLoading(false);
      setProgress(100);
      setTimeout(() => setProgress(0), 600);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopySnack(true);
  };

  const formatTime = (d: Date) => d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  const renderContent = (text: string) => {
    const parts = text.split('```');
    return parts.map((part, i) => {
      if (i % 2 === 0) {
        const decoded = part.replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
        return (
          <Typography
            key={i}
            variant="body2"
            component="span"
            sx={{ whiteSpace: 'pre-wrap', display: 'inline' }}
            dangerouslySetInnerHTML={{
              __html: decoded
                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                .replace(
                  /`([^`]+)`/g,
                  '<code style="background:rgba(99,102,241,0.12);padding:2px 6px;border-radius:4px;font-size:0.85em;color:#a5b4fc;">$1</code>',
                ),
            }}
          />
        );
      }
      const code = part.trim().replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
      return (
        <Box key={i} sx={{ my: 1.5, borderRadius: 2, overflow: 'hidden', border: '1px solid rgba(99,102,241,0.1)' }}>
          <Box sx={{ px: 1.5, py: 0.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(0,0,0,0.3)' }}>
            <Typography variant="caption" fontWeight={600} sx={{ color: '#64748b' }}>Code</Typography>
            <Button size="small" onClick={() => copyToClipboard(code)} sx={{ minWidth: 'auto', fontSize: '0.7rem', color: '#64748b', '&:hover': { color: '#22d3ee' } }}>
              Copy
            </Button>
          </Box>
          <Box
            component="pre"
            sx={{
              p: 2,
              m: 0,
              fontFamily: '"JetBrains Mono", "Fira Code", monospace',
              fontSize: '0.82rem',
              overflowX: 'auto',
              whiteSpace: 'pre-wrap',
              background: 'rgba(0,0,0,0.4)',
              color: '#22d3ee',
              lineHeight: 1.6,
            }}
          >
            {code}
          </Box>
        </Box>
      );
    });
  };

  return (
    <ThemedLayout maxWidth={false} noPadding>
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', px: { xs: 1.5, sm: 2, md: 4 }, py: { xs: 2, md: 3 }, overflow: 'hidden', maxWidth: 960, mx: 'auto', width: '100%' }}>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box
              sx={{
                width: 40,
                height: 40,
                minWidth: 40,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(168,85,247,0.2))',
                color: '#a855f7',
              }}
            >
              <Chat fontSize="small" />
            </Box>
            <Box>
              <Typography variant="h6" fontWeight={700} className="gradient-text" sx={{ fontSize: { xs: '1.1rem', sm: '1.25rem' } }}>
                Groq Chat
              </Typography>
              <Typography variant="caption" sx={{ color: '#64748b' }}>
                {models.find(m => m.value === selectedModel)?.label || selectedModel}
              </Typography>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', gap: 0.5 }}>
            <Tooltip title="Settings">
              <IconButton onClick={() => setShowSettings(!showSettings)} size="small" sx={{ color: showSettings ? '#a855f7' : '#64748b' }}>
                <Settings fontSize="small" />
              </IconButton>
            </Tooltip>
            {messages.length > 0 && (
              <Tooltip title="Clear">
                <IconButton onClick={() => setMessages([])} size="small" sx={{ color: '#64748b' }}>
                  <Refresh fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
          </Box>
        </Box>

        {/* Settings */}
        <Collapse in={showSettings}>
          <Paper elevation={0} sx={{ p: 2, mb: 2, ...glassPanel, borderRadius: 2 }}>
            <Stack spacing={2}>
              <FormControl fullWidth size="small">
                <InputLabel>Model</InputLabel>
                <Select value={selectedModel} label="Model" onChange={(e) => setSelectedModel(e.target.value)}>
                  {models.map((m) => (
                    <MenuItem key={m.value} value={m.value}>
                      <Box>
                        <Typography variant="body2">{m.label}</Typography>
                        <Typography variant="caption" sx={{ color: '#64748b' }}>{m.description}</Typography>
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', sm: 'row' } }}>
                <TextField
                  label="Temperature"
                  type="number"
                  size="small"
                  fullWidth
                  value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value))}
                  inputProps={{ min: 0, max: 1, step: 0.1 }}
                  helperText="Creativity (0-1)"
                />
                <TextField
                  label="Max Tokens"
                  type="number"
                  size="small"
                  fullWidth
                  value={maxTokens}
                  onChange={(e) => setMaxTokens(parseInt(e.target.value))}
                  inputProps={{ min: 100, max: 4000, step: 100 }}
                  helperText="Response length"
                />
              </Box>
            </Stack>
          </Paper>
        </Collapse>

        {/* Messages */}
        <Paper
          elevation={0}
          sx={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            mb: 2,
            ...glassPanel,
            borderRadius: 2,
          }}
        >
          <List sx={{ flex: 1, overflow: 'auto', p: { xs: 1.5, sm: 2 } }}>
            {messages.length === 0 ? (
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', py: 8 }}>
                <SmartToy sx={{ fontSize: 40, mb: 1.5, color: '#6366f1' }} className="pulse-icon" />
                <Typography variant="subtitle1" fontWeight={600} sx={{ color: '#94a3b8' }}>Start a conversation</Typography>
                <Typography variant="body2" align="center" sx={{ mt: 0.5, maxWidth: 280, color: '#475569' }}>
                  Send a message to begin chatting with the AI
                </Typography>
              </Box>
            ) : (
              messages.map((msg, i) => (
                <ListItem key={i} sx={{ display: 'flex', flexDirection: 'column', alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start', px: 0, py: 0.5 }}>
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', maxWidth: { xs: '95%', sm: '85%' } }}>
                    <Avatar
                      sx={{
                        width: 30,
                        height: 30,
                        fontSize: '0.8rem',
                        background: msg.role === 'user'
                          ? 'linear-gradient(135deg, #6366f1, #a855f7)'
                          : 'rgba(18,18,42,0.8)',
                        border: msg.role === 'assistant' ? '1px solid rgba(99,102,241,0.15)' : 'none',
                        order: msg.role === 'user' ? 1 : 0,
                        [msg.role === 'user' ? 'ml' : 'mr']: 1,
                      }}
                    >
                      {msg.role === 'user' ? <PersonOutline sx={{ fontSize: 16 }} /> : <SmartToy sx={{ fontSize: 16 }} />}
                    </Avatar>
                    <Paper
                      elevation={0}
                      sx={{
                        p: { xs: 1.5, sm: 2 },
                        borderRadius: 2,
                        ...(msg.role === 'user' ? {
                          background: 'linear-gradient(135deg, #6366f1, #7c3aed)',
                          color: '#fff',
                          border: 'none',
                        } : {
                          background: 'rgba(18,18,42,0.6)',
                          border: '1px solid rgba(99,102,241,0.08)',
                          color: '#e2e8f0',
                        }),
                        position: 'relative',
                        '&:hover .copy-btn': { opacity: 1 },
                      }}
                    >
                      <Box sx={{ fontSize: '0.875rem' }}>{renderContent(msg.content)}</Box>
                      {msg.role === 'assistant' && (
                        <Tooltip title="Copy">
                          <IconButton
                            className="copy-btn"
                            size="small"
                            onClick={() => copyToClipboard(msg.content)}
                            sx={{ position: 'absolute', top: 4, right: 4, opacity: 0, transition: 'opacity 0.15s', color: '#64748b' }}
                          >
                            <ContentCopy sx={{ fontSize: 13 }} />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Paper>
                  </Box>
                  <Typography variant="caption" sx={{ mt: 0.25, color: '#475569', fontSize: '0.7rem', [msg.role === 'user' ? 'mr' : 'ml']: 5 }}>
                    {formatTime(msg.timestamp)}
                  </Typography>
                </ListItem>
              ))
            )}
            <div ref={messagesEndRef} />
          </List>

          {loading && (
            <Box>
              <LinearProgress variant="determinate" value={progress} />
              <Typography variant="caption" align="center" display="block" sx={{ py: 0.5, color: '#64748b' }}>
                {progress < 30 ? 'Processing...' : progress < 60 ? 'Generating...' : 'Finalizing...'}
              </Typography>
            </Box>
          )}

          <Divider sx={{ borderColor: 'rgba(99,102,241,0.06)' }} />

          <Box sx={{ p: { xs: 1, sm: 1.5 }, display: 'flex', alignItems: 'flex-end', gap: 1 }}>
            <TextField
              fullWidth
              multiline
              maxRows={4}
              placeholder="Type your message..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyPress}
              disabled={loading}
              size="small"
            />
            <Tooltip title="Send (Enter)">
              <span>
                <Button
                  variant="contained"
                  disabled={loading || !inputText.trim()}
                  onClick={sendMessage}
                  sx={{ minWidth: 44, width: 44, height: 40, p: 0 }}
                >
                  {loading ? <CircularProgress size={18} /> : <Send fontSize="small" />}
                </Button>
              </span>
            </Tooltip>
          </Box>
        </Paper>

        {error && (
          <Alert severity="error" sx={{ mb: 1 }} onClose={() => setError('')}>{error}</Alert>
        )}

        <Snackbar open={copySnack} autoHideDuration={2000} onClose={() => setCopySnack(false)}>
          <Alert severity="success" variant="filled">Copied to clipboard!</Alert>
        </Snackbar>
      </Box>
    </ThemedLayout>
  );
};

export default ChatInterface;
