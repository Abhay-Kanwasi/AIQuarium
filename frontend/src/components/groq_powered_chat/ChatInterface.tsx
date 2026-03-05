import { useState, useEffect, useRef, useCallback } from 'react';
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
  Send,
  Settings,
  SmartToy,
} from '@mui/icons-material';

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
  id: number;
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

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copySnack, setCopySnack] = useState(false);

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
  const streamTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  const loadConversation = useCallback(
    async (id: number) => {
      if (streamTimerRef.current) {
        clearTimeout(streamTimerRef.current);
        streamTimerRef.current = null;
      }
      setStreamingText(null);
      setActiveId(id);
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
    [isMobile],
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
    return () => {
      if (streamTimerRef.current) clearTimeout(streamTimerRef.current);
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingText]);

  /* ── actions ───────────────────────────────────────────── */

  const startNewChat = () => {
    if (streamTimerRef.current) {
      clearTimeout(streamTimerRef.current);
      streamTimerRef.current = null;
    }
    setStreamingText(null);
    setActiveId(null);
    setMessages([]);
    setError('');
    inputRef.current?.focus();
    if (isMobile) setSidebarOpen(false);
  };

  const deleteConversation = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await axiosService.delete(`${getBaseURL()}/ai/conversations/${id}/`);
      if (activeId === id) startNewChat();
      fetchConversations();
    } catch {
      setError('Failed to delete conversation.');
    }
  };

  const streamResponse = (fullText: string) => {
    const sentences = fullText.split(/(?<=[.!?\n])\s+/);
    let shown = 0;

    setStreamingText('');

    const tick = () => {
      shown += 1;
      if (shown >= sentences.length) {
        setStreamingText(null);
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: fullText, created_at: new Date().toISOString() },
        ]);
        fetchConversations();
        return;
      }
      setStreamingText(sentences.slice(0, shown).join(' '));
      const delay = Math.min(60 + sentences[shown - 1].length * 1.2, 180);
      streamTimerRef.current = setTimeout(tick, delay);
    };
    tick();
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
      const resp = await axiosService.post(`${getBaseURL()}/ai/groq_powered_chat/`, {
        conversation_id: activeId,
        message: text,
        model: selectedModel,
        temperature,
        max_tokens: maxTokens,
      });

      if (!activeId && resp.data.conversation_id) {
        setActiveId(resp.data.conversation_id);
      }

      setLoading(false);
      streamResponse(resp.data.response);
    } catch {
      setError('Failed to get a response. Please try again.');
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const copyText = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopySnack(true);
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
              key={c.id}
              selected={activeId === c.id}
              onClick={() => loadConversation(c.id)}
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
                  fontWeight: activeId === c.id ? 600 : 400,
                  color: activeId === c.id ? '#e2e8f0' : '#94a3b8',
                }}
                secondaryTypographyProps={{
                  fontSize: '0.7rem',
                  color: '#475569',
                }}
              />
              <IconButton
                className="delete-btn"
                size="small"
                onClick={(e) => deleteConversation(c.id, e)}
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
            sx={{ mt: 0.5, opacity: 0, transition: 'opacity 0.15s' }}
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
                {messages.map((msg, i) => renderBubble(msg.role, msg.content, i))}

                {/* Streaming bubble */}
                {streamingText !== null && renderBubble('assistant', streamingText, 'streaming')}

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

      <Snackbar open={copySnack} autoHideDuration={2000} onClose={() => setCopySnack(false)}>
        <Alert severity="success" variant="filled">
          Copied to clipboard
        </Alert>
      </Snackbar>
    </ThemedLayout>
  );
};

export default ChatInterface;
