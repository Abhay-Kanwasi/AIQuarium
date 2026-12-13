import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Box,
  Button,
  CircularProgress,
  Collapse,
  Divider,
  Drawer,
  FormControl,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  MenuItem,
  Select,
  Snackbar,
  Alert,
  Stack,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  Add,
  Chat,
  ChevronLeft,
  ContentCopy,
  DeleteOutline,
  Menu as MenuIcon,
  PersonOutline,
  Replay,
  Send,
  Share,
  Settings,
  SmartToy,
} from '@mui/icons-material';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

import ThemedLayout from '../layout/ThemedLayout';
import MarkdownContent from '../common/MarkdownContent';
import axiosService, { getBaseURL } from '../../helpers/axios';

/* ── types ──────────────────────────────────────────────────── */

interface Message {
  id?: number;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

interface Conversation {
  id?: number;
  public_id: string;
  title: string;
  model: string;
  created_at: string;
  updated_at: string;
  message_count: number;
}

interface ConversationDetail {
  id: number;
  title: string;
  model: string;
  messages: Message[];
}

interface ModelOption {
  value: string;
  label: string;
  description: string;
}

/* ── constants ──────────────────────────────────────────────── */

const SIDEBAR_W = 280;

const glass = {
  background: 'rgba(18, 18, 42, 0.5)',
  backdropFilter: 'blur(12px)',
  border: '1px solid rgba(99, 102, 241, 0.1)',
};

const SUGGESTIONS = [
  'Explain how transformers work in NLP',
  'Write a Python script using LangChain',
  'Compare REST vs GraphQL APIs',
  'How does backpropagation work?',
];
const ACTIVE_CONVERSATION_KEY = 'groq_active_conversation_id';

/* ── helpers ────────────────────────────────────────────────── */

function relativeTime(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diff = now - then;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/* ── component ──────────────────────────────────────────────── */

const ChatInterface: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();
  const location = useLocation();
  const { conversationId } = useParams<{ conversationId?: string }>();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [snack, setSnack] = useState<{ open: boolean; message: string }>({
    open: false,
    message: '',
  });

  const [models, setModels] = useState<ModelOption[]>([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(800);
  const [showSettings, setShowSettings] = useState(false);

  const [sidebarOpen, setSidebarOpen] = useState(!isMobile);
  const [convoLoading, setConvoLoading] = useState(true);

  const [streamingText, setStreamingText] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const hasRestoredConversationRef = useRef(false);

  const busy = loading || streamingText !== null;

  /* ── data fetching ─────────────────────────────────────── */

  const fetchConversations = useCallback(async () => {
    try {
      const resp = await axiosService.get(`${getBaseURL()}/ai/conversations/`);
      setConversations(resp.data);
    } catch {
      /* silent */
    } finally {
      setConvoLoading(false);
    }
  }, []);

  const setActiveConversation = useCallback((id: string | null) => {
    setActiveId(id);
    const targetPath = id === null ? '/ai/groq-powered-chat' : `/ai/groq-powered-chat/${id}`;
    if (location.pathname !== targetPath) {
      navigate(targetPath, { replace: true });
    }
    if (id === null) {
      localStorage.removeItem(ACTIVE_CONVERSATION_KEY);
      return;
    }
    localStorage.setItem(ACTIVE_CONVERSATION_KEY, String(id));
  }, [location.pathname, navigate]);

  const loadConversation = useCallback(
    async (id: string) => {
      setStreamingText(null);
      setActiveConversation(id);
      setMessages([]);
      try {
        const resp = await axiosService.get<ConversationDetail>(
          `${getBaseURL()}/ai/conversations/${id}/`,
        );
        setMessages(resp.data.messages);
        if (resp.data.model) setSelectedModel(resp.data.model);
      } catch {
        setError('Failed to load conversation.');
      }
      if (isMobile) setSidebarOpen(false);
    },
    [isMobile, setActiveConversation],
  );

  useEffect(() => {
    fetchConversations();
    axiosService
      .get(`${getBaseURL()}/ai/groq_powered_models/`)
      .then((resp) => {
        const data: ModelOption[] = resp.data.models;
        setModels(data);
        if (data.length > 0) setSelectedModel(data[0].value);
      })
      .catch(() => {});
  }, [fetchConversations]);

  useEffect(() => {
    if (convoLoading) return;

    const parsedParamId = conversationId || null;
    if (conversationId) {
      if (!parsedParamId) {
        setError('Invalid conversation id in URL.');
        setStreamingText(null);
        setActiveConversation(null);
        setMessages([]);
        return;
      }
      const exists = conversations.some((c) => c.public_id === parsedParamId);
      if (!exists) {
        setError('Conversation not found.');
        setStreamingText(null);
        setActiveConversation(null);
        setMessages([]);
        return;
      }
      if (activeId !== parsedParamId) {
        loadConversation(parsedParamId);
      }
      return;
    }

    if (hasRestoredConversationRef.current) return;
    hasRestoredConversationRef.current = true;
    const raw = localStorage.getItem(ACTIVE_CONVERSATION_KEY);
    if (!raw) return;
    const storedId = raw;
    if (!storedId) {
      localStorage.removeItem(ACTIVE_CONVERSATION_KEY);
      return;
    }
    const exists = conversations.some((c) => c.public_id === storedId);
    if (exists) {
      loadConversation(storedId);
      return;
    }
    localStorage.removeItem(ACTIVE_CONVERSATION_KEY);
  }, [activeId, conversationId, conversations, convoLoading, loadConversation]);

  useEffect(() => {
    if (!activeId) return;
    const stillExists = conversations.some((c) => c.public_id === activeId);
    if (!stillExists && !convoLoading) {
      setActiveConversation(null);
      setMessages([]);
    }
  }, [activeId, conversations, convoLoading, setActiveConversation]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingText]);

  /* ── actions ───────────────────────────────────────────── */

  const startNewChat = () => {
    setStreamingText(null);
    setActiveConversation(null);
    setMessages([]);
    setError('');
    inputRef.current?.focus();
    if (isMobile) setSidebarOpen(false);
  };

  const deleteConversation = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await axiosService.delete(`${getBaseURL()}/ai/conversations/${id}/`);
      if (activeId === id) startNewChat();
      fetchConversations();
    } catch {
      setError('Failed to delete conversation.');
    }
  };

  const getAccessToken = () => {
    try {
      const auth = JSON.parse(localStorage.getItem('auth') || 'null');
      return auth?.access || '';
    } catch {
      return '';
    }
  };

  const streamResponse = async (
    text: string,
    modelValue: string,
    tempValue: number,
    maxTokenValue: number,
    options?: { conversationId?: string | null; retryLast?: boolean },
  ) => {
    const token = getAccessToken();
    const isRetry = Boolean(options?.retryLast);
    const requestBody: Record<string, unknown> = {
        conversation_id: options?.conversationId ?? activeId,
      retry_last: isRetry,
      model: modelValue,
      temperature: tempValue,
      max_tokens: maxTokenValue,
      stream: true,
    };
    if (!isRetry) {
      requestBody.message = text;
    }

    const response = await fetch(`${getBaseURL()}/ai/groq_powered_chat/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok || !response.body) {
      const errText = await response.text();
      try {
        const parsed = JSON.parse(errText);
        const detail = parsed?.detail || parsed?.message || parsed?.error || errText;
        throw new Error(detail || 'Streaming response failed');
      } catch {
        throw new Error(errText || 'Streaming response failed');
      }
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let finalText = '';
    let firstChunkSeen = false;

    setStreamingText('');

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) continue;
        let payload: any;
        try {
          payload = JSON.parse(line);
        } catch {
          continue;
        }

        if (payload.type === 'chunk' && typeof payload.content === 'string') {
          if (!firstChunkSeen) {
            setLoading(false);
            firstChunkSeen = true;
          }
          finalText += payload.content;
          setStreamingText((prev) => `${prev || ''}${payload.content}`);
        } else if (payload.type === 'done') {
          if (payload.conversation_id) setActiveConversation(payload.conversation_id);
          const assistantText =
            typeof payload.response === 'string' && payload.response.length > 0
              ? payload.response
              : finalText;

          setStreamingText(null);
          setMessages((prev) => [
            ...prev,
            { role: 'assistant', content: assistantText, created_at: new Date().toISOString() },
          ]);
          fetchConversations();
          return;
        } else if (payload.type === 'error') {
          throw new Error(payload.detail || payload.error || 'Streaming failed');
        }
      }
    }

    if (finalText) {
      setStreamingText(null);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: finalText, created_at: new Date().toISOString() },
      ]);
      fetchConversations();
      return;
    }

    throw new Error('No response from model');
  };

  const sendMessage = async (overrideText?: string) => {
    const text = overrideText || inputText;
    if (!text.trim() || busy) return;

    const userMsg: Message = {
      role: 'user',
      content: text,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setLoading(true);
    setError('');

    try {
      await streamResponse(text, selectedModel, temperature, maxTokens);
      setLoading(false);
    } catch (e: any) {
      setError(e?.message || 'Failed to get a response. Please try again.');
      setStreamingText(null);
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const showSnack = (message: string) => setSnack({ open: true, message });

  const copyText = async (text: string) => {
    await navigator.clipboard.writeText(text);
    showSnack('Copied to clipboard');
  };

  const shareText = async (text: string) => {
    try {
      const payload = {
        title: 'Groq Chat Response',
        text,
      };
      if (navigator.share) {
        await navigator.share(payload);
        showSnack('Shared successfully');
      } else {
        await navigator.clipboard.writeText(text);
        showSnack('Share not supported, copied instead');
      }
    } catch {
      showSnack('Share cancelled');
    }
  };

  const latestAssistantIndex = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === 'assistant') return i;
    }
    return -1;
  }, [messages]);

  const tryAgain = async () => {
    if (!activeId || busy || latestAssistantIndex < 0) return;
    const previousAssistant = messages[latestAssistantIndex];
    setMessages((prev) => prev.filter((_, idx) => idx !== latestAssistantIndex));
    setLoading(true);
    setError('');
    try {
      await streamResponse('', selectedModel, temperature, maxTokens, {
        conversationId: activeId,
        retryLast: true,
      });
      setLoading(false);
      showSnack('Regenerated response');
    } catch (e: any) {
      setMessages((prev) => {
        const next = [...prev];
        next.splice(latestAssistantIndex, 0, previousAssistant);
        return next;
      });
      setError(e?.message || 'Failed to regenerate response. Please try again.');
      setStreamingText(null);
      setLoading(false);
    }
  };

  /* ── sidebar ───────────────────────────────────────────── */

  const sidebarContent = (
    <Box
      sx={{
        width: SIDEBAR_W,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: 'rgba(6, 6, 15, 0.6)',
        backdropFilter: 'blur(12px)',
        borderRight: '1px solid rgba(99,102,241,0.08)',
      }}
    >
      <Box sx={{ p: 1.5, display: 'flex', gap: 1 }}>
        <Button
          fullWidth
          variant="outlined"
          startIcon={<Add />}
          onClick={startNewChat}
          sx={{
            borderColor: 'rgba(99,102,241,0.2)',
            color: '#e2e8f0',
            textTransform: 'none',
            fontWeight: 500,
            '&:hover': {
              borderColor: 'rgba(99,102,241,0.4)',
              background: 'rgba(99,102,241,0.06)',
            },
          }}
        >
          New Chat
        </Button>
        {isMobile && (
          <IconButton onClick={() => setSidebarOpen(false)} sx={{ color: '#64748b' }}>
            <ChevronLeft />
          </IconButton>
        )}
      </Box>

      <Divider sx={{ borderColor: 'rgba(99,102,241,0.06)' }} />

      <List sx={{ flex: 1, overflow: 'auto', px: 1, py: 0.5 }}>
        {convoLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress size={22} sx={{ color: '#6366f1' }} />
          </Box>
        ) : conversations.length === 0 ? (
          <Typography
            variant="caption"
            sx={{ display: 'block', textAlign: 'center', py: 4, color: '#475569' }}
          >
            No conversations yet
          </Typography>
        ) : (
          conversations.map((c) => (
            <ListItemButton
              key={c.public_id}
              selected={activeId === c.public_id}
              onClick={() => loadConversation(c.public_id)}
              sx={{
                borderRadius: 1.5,
                mb: 0.25,
                py: 1,
                px: 1.5,
                '&.Mui-selected': {
                  background: 'rgba(99,102,241,0.1)',
                  '&:hover': { background: 'rgba(99,102,241,0.15)' },
                },
                '&:hover': { background: 'rgba(255,255,255,0.03)' },
                '&:hover .delete-btn': { opacity: 1 },
              }}
            >
              <ListItemText
                primary={c.title}
                secondary={relativeTime(c.updated_at)}
                primaryTypographyProps={{
                  noWrap: true,
                  fontSize: '0.84rem',
                  fontWeight: activeId === c.public_id ? 600 : 400,
                  color: activeId === c.public_id ? '#e2e8f0' : '#94a3b8',
                }}
                secondaryTypographyProps={{
                  fontSize: '0.7rem',
                  color: '#475569',
                }}
              />
              <IconButton
                className="delete-btn"
                size="small"
                onClick={(e) => deleteConversation(c.public_id, e)}
                sx={{
                  opacity: 0,
                  transition: 'opacity 0.15s',
                  color: '#64748b',
                  '&:hover': { color: '#ef4444' },
                  ml: 0.5,
                }}
              >
                <DeleteOutline sx={{ fontSize: 16 }} />
              </IconButton>
            </ListItemButton>
          ))
        )}
      </List>
    </Box>
  );

  /* ── message bubble ────────────────────────────────────── */

  const renderBubble = (
    role: 'user' | 'assistant',
    content: string,
    key: string | number,
    isLatestAssistant: boolean,
  ) => (
    <Box
      key={key}
      sx={{
        display: 'flex',
        gap: 1.5,
        mb: 2.5,
        '&:hover .msg-actions': { opacity: 1 },
      }}
    >
      <Box
        sx={{
          width: 32,
          height: 32,
          minWidth: 32,
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          mt: 0.25,
          ...(role === 'user'
            ? { background: 'linear-gradient(135deg, #6366f1, #a855f7)' }
            : {
                background: 'rgba(18,18,42,0.8)',
                border: '1px solid rgba(99,102,241,0.15)',
              }),
        }}
      >
        {role === 'user' ? (
          <PersonOutline sx={{ fontSize: 16, color: '#fff' }} />
        ) : (
          <SmartToy sx={{ fontSize: 16, color: '#6366f1' }} />
        )}
      </Box>

      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          variant="caption"
          sx={{
            fontWeight: 600,
            color: role === 'user' ? '#e2e8f0' : '#a5b4fc',
            display: 'block',
            mb: 0.3,
          }}
        >
          {role === 'user' ? 'You' : 'Assistant'}
        </Typography>

        {role === 'assistant' ? (
          <MarkdownContent content={content} />
        ) : (
          <Typography
            variant="body2"
            sx={{ color: '#e2e8f0', whiteSpace: 'pre-wrap', lineHeight: 1.7 }}
          >
            {content}
          </Typography>
        )}

        {role === 'assistant' && (
          <Box
            className="msg-actions"
            sx={{ mt: 0.5, opacity: 0, transition: 'opacity 0.15s', display: 'flex', gap: 0.5 }}
          >
            <Tooltip title="Copy">
              <IconButton
                size="small"
                onClick={() => copyText(content)}
                sx={{ color: '#475569', '&:hover': { color: '#a5b4fc' } }}
              >
                <ContentCopy sx={{ fontSize: 14 }} />
              </IconButton>
            </Tooltip>
            <Tooltip title="Share">
              <IconButton
                size="small"
                onClick={() => shareText(content)}
                sx={{ color: '#475569', '&:hover': { color: '#a5b4fc' } }}
              >
                <Share sx={{ fontSize: 14 }} />
              </IconButton>
            </Tooltip>
            {isLatestAssistant && (
              <Tooltip title="Try again">
                <IconButton
                  size="small"
                  onClick={tryAgain}
                  disabled={busy || !activeId}
                  sx={{ color: '#475569', '&:hover': { color: '#a5b4fc' } }}
                >
                  <Replay sx={{ fontSize: 14 }} />
                </IconButton>
              </Tooltip>
            )}
          </Box>
        )}
      </Box>
    </Box>
  );

  /* ── empty state ───────────────────────────────────────── */

  const emptyState = (
    <Box
      sx={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        px: 3,
      }}
    >
      <Box
        sx={{
          width: 56,
          height: 56,
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background:
            'linear-gradient(135deg, rgba(99,102,241,0.15), rgba(168,85,247,0.15))',
          mb: 2,
        }}
      >
        <SmartToy sx={{ fontSize: 28, color: '#6366f1' }} />
      </Box>
      <Typography variant="h5" fontWeight={600} sx={{ color: '#f1f5f9', mb: 0.5 }}>
        How can I help?
      </Typography>
      <Typography
        variant="body2"
        sx={{ color: '#64748b', mb: 4, textAlign: 'center', maxWidth: 360 }}
      >
        Ask anything — code, ML concepts, debugging help, or just have a conversation.
      </Typography>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
          gap: 1.5,
          width: '100%',
          maxWidth: 520,
        }}
      >
        {SUGGESTIONS.map((s) => (
          <Button
            key={s}
            variant="outlined"
            onClick={() => sendMessage(s)}
            sx={{
              textTransform: 'none',
              textAlign: 'left',
              justifyContent: 'flex-start',
              borderColor: 'rgba(99,102,241,0.15)',
              color: '#94a3b8',
              fontSize: '0.82rem',
              px: 2,
              py: 1.5,
              borderRadius: 2,
              lineHeight: 1.4,
              '&:hover': {
                borderColor: 'rgba(99,102,241,0.3)',
                background: 'rgba(99,102,241,0.05)',
              },
            }}
          >
            {s}
          </Button>
        ))}
      </Box>
    </Box>
  );

  /* ── main render ───────────────────────────────────────── */

  const hasContent = messages.length > 0 || streamingText !== null;

  return (
    <ThemedLayout maxWidth={false} noPadding backTo={{ label: 'Dashboard', path: '/dashboard' }}>
      <Box sx={{ flex: 1, display: 'flex', overflow: 'hidden', minHeight: 0 }}>
        {/* Sidebar */}
        {isMobile ? (
          <Drawer
            open={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
            PaperProps={{
              sx: { background: 'transparent', border: 'none', boxShadow: 'none' },
            }}
          >
            {sidebarContent}
          </Drawer>
        ) : (
          <Box
            sx={{
              width: sidebarOpen ? SIDEBAR_W : 0,
              flexShrink: 0,
              overflow: 'hidden',
              transition: 'width 0.2s ease',
            }}
          >
            {sidebarOpen && sidebarContent}
          </Box>
        )}

        {/* Main chat area */}
        <Box
          sx={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            minWidth: 0,
          }}
        >
          {/* Header bar */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              px: { xs: 1.5, sm: 2 },
              py: 1,
              borderBottom: '1px solid rgba(99,102,241,0.06)',
              background: 'rgba(6,6,15,0.3)',
              backdropFilter: 'blur(8px)',
              flexShrink: 0,
            }}
          >
            <Tooltip title={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}>
              <IconButton
                size="small"
                onClick={() => setSidebarOpen((p) => !p)}
                sx={{ color: '#64748b' }}
              >
                <MenuIcon fontSize="small" />
              </IconButton>
            </Tooltip>

            <Chat sx={{ fontSize: 18, color: '#6366f1' }} />
            <Typography
              variant="subtitle2"
              fontWeight={600}
              sx={{ color: '#e2e8f0', mr: 'auto' }}
            >
              Groq Chat
            </Typography>

            <FormControl size="small" sx={{ minWidth: 160 }}>
              <Select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                sx={{
                  fontSize: '0.78rem',
                  color: '#94a3b8',
                  '.MuiOutlinedInput-notchedOutline': {
                    borderColor: 'rgba(99,102,241,0.12)',
                  },
                  '&:hover .MuiOutlinedInput-notchedOutline': {
                    borderColor: 'rgba(99,102,241,0.25)',
                  },
                  height: 34,
                }}
              >
                {models.map((m) => (
                  <MenuItem key={m.value} value={m.value} sx={{ fontSize: '0.82rem' }}>
                    {m.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <Tooltip title="Settings">
              <IconButton
                size="small"
                onClick={() => setShowSettings((p) => !p)}
                sx={{ color: showSettings ? '#a855f7' : '#64748b' }}
              >
                <Settings fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>

          {/* Settings panel */}
          <Collapse in={showSettings}>
            <Box
              sx={{
                px: { xs: 2, sm: 3 },
                py: 1.5,
                borderBottom: '1px solid rgba(99,102,241,0.06)',
                background: 'rgba(18,18,42,0.3)',
              }}
            >
              <Stack direction="row" spacing={2} sx={{ maxWidth: 400 }}>
                <TextField
                  label="Temperature"
                  type="number"
                  size="small"
                  fullWidth
                  value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value))}
                  inputProps={{ min: 0, max: 1, step: 0.1 }}
                  helperText="0 = focused, 1 = creative"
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
              </Stack>
            </Box>
          </Collapse>

          {/* Messages area */}
          {!hasContent ? (
            emptyState
          ) : (
            <Box sx={{ flex: 1, overflow: 'auto', px: { xs: 1.5, sm: 2 }, py: 2 }}>
              <Box sx={{ maxWidth: 780, mx: 'auto' }}>
                {messages.map((msg, i) =>
                  renderBubble(msg.role, msg.content, i, msg.role === 'assistant' && i === latestAssistantIndex),
                )}

                {/* Streaming bubble */}
                {streamingText !== null && renderBubble('assistant', streamingText, 'streaming', false)}

                {/* Typing indicator while waiting for API */}
                {loading && (
                  <Box sx={{ display: 'flex', gap: 1.5, mb: 2, alignItems: 'center' }}>
                    <Box
                      sx={{
                        width: 32,
                        height: 32,
                        minWidth: 32,
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: 'rgba(18,18,42,0.8)',
                        border: '1px solid rgba(99,102,241,0.15)',
                      }}
                    >
                      <SmartToy sx={{ fontSize: 16, color: '#6366f1' }} />
                    </Box>
                    <Box sx={{ display: 'flex', gap: '5px', pt: 0.5 }}>
                      <span className="typing-dot" />
                      <span className="typing-dot" />
                      <span className="typing-dot" />
                    </Box>
                  </Box>
                )}

                <div ref={bottomRef} />
              </Box>
            </Box>
          )}

          {/* Error */}
          {error && (
            <Alert
              severity="error"
              sx={{ mx: { xs: 1.5, sm: 2 }, mb: 1, borderRadius: 2 }}
              onClose={() => setError('')}
            >
              {error}
            </Alert>
          )}

          {/* Input area */}
          <Box
            sx={{
              px: { xs: 1.5, sm: 2 },
              py: 1.5,
              borderTop: '1px solid rgba(99,102,241,0.06)',
              background: 'rgba(6,6,15,0.3)',
              backdropFilter: 'blur(8px)',
              flexShrink: 0,
            }}
          >
            <Box
              sx={{
                maxWidth: 780,
                mx: 'auto',
                display: 'flex',
                alignItems: 'flex-end',
                gap: 1,
                ...glass,
                borderRadius: 3,
                p: 1,
              }}
            >
              <TextField
                inputRef={inputRef}
                fullWidth
                multiline
                maxRows={5}
                placeholder="Type your message..."
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={busy}
                size="small"
                sx={{
                  '& .MuiOutlinedInput-root': {
                    border: 'none',
                    '& fieldset': { border: 'none' },
                  },
                  '& .MuiInputBase-input': {
                    fontSize: '0.9rem',
                    color: '#e2e8f0',
                    '&::placeholder': { color: '#475569' },
                  },
                }}
              />
              <Tooltip title="Send (Enter)">
                <span>
                  <IconButton
                    disabled={busy || !inputText.trim()}
                    onClick={() => sendMessage()}
                    sx={{
                      background:
                        inputText.trim() && !busy
                          ? 'linear-gradient(135deg, #6366f1, #7c3aed)'
                          : 'rgba(99,102,241,0.1)',
                      color: '#fff',
                      width: 38,
                      height: 38,
                      '&:hover': {
                        background: 'linear-gradient(135deg, #7c3aed, #a855f7)',
                      },
                      '&.Mui-disabled': { color: '#475569' },
                    }}
                  >
                    {loading ? (
                      <CircularProgress size={18} sx={{ color: '#fff' }} />
                    ) : (
                      <Send sx={{ fontSize: 18 }} />
                    )}
                  </IconButton>
                </span>
              </Tooltip>
            </Box>
            <Typography
              variant="caption"
              sx={{
                display: 'block',
                textAlign: 'center',
                mt: 0.75,
                color: '#334155',
                fontSize: '0.68rem',
              }}
            >
              Responses are AI-generated. Verify important information.
            </Typography>
          </Box>
        </Box>
      </Box>

      <Snackbar
        open={snack.open}
        autoHideDuration={2200}
        onClose={() => setSnack((prev) => ({ ...prev, open: false }))}
      >
        <Alert severity="success" variant="filled">
          {snack.message}
        </Alert>
      </Snackbar>
    </ThemedLayout>
  );
};

export default ChatInterface;
