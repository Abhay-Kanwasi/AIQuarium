import { useState, useEffect } from 'react';
import {
  Button,
  CircularProgress,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
  Snackbar,
  Alert,
  Stack,
  Paper,
  Box,
  Chip,
  Divider,
  IconButton,
  Tooltip,
  LinearProgress,
  Fade,
} from '@mui/material';
import { ContentCopy, Save, Refresh, Article, ArrowUpward } from '@mui/icons-material';

import ThemedLayout from '../layout/ThemedLayout';
import axiosService, { getBaseURL } from '../../helpers/axios';

interface BlogResponse {
  content: string;
  status: string;
}

const tones = [
  { value: 'formal', label: 'Formal' },
  { value: 'casual', label: 'Casual' },
  { value: 'professional', label: 'Professional' },
  { value: 'friendly', label: 'Friendly' },
  { value: 'technical', label: 'Technical' },
];

const providers = [
  { value: 'groq', label: 'Groq', description: 'Fast LLM — high output quality' },
  { value: 'huggingface', label: 'Hugging Face', description: 'Open-source models' },
];

const topicSuggestions = [
  'Sustainable Living Tips',
  'Future of Remote Work',
  'Digital Privacy Guide',
  'Mindfulness Practices',
  'AI in Healthcare',
  'Personal Finance Basics',
];

const BlogGenerator: React.FC = () => {
  const [topic, setTopic] = useState('');
  const [generatedTopic, setGeneratedTopic] = useState('');
  const [tone, setTone] = useState('formal');
  const [apiProvider, setApiProvider] = useState('groq');
  const [blog, setBlog] = useState('');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!loading) return;
    setProgress(0);
    const timer = setInterval(() => {
      setProgress(prev => {
        const inc = prev < 30 ? 10 : prev < 60 ? 5 : 1;
        return Math.min(prev + inc, 90);
      });
    }, 500);
    return () => clearInterval(timer);
  }, [loading]);

  const generateBlog = async () => {
    if (!topic.trim()) { setError('Please enter a topic'); return; }
    setLoading(true);
    setError('');
    setBlog('');
    try {
      const resp = await axiosService.post<BlogResponse>(
        `${getBaseURL()}/ai/blog_generator/`,
        { topic, tone, apiProvider },
      );
      setBlog(resp.data.content);
      setGeneratedTopic(topic);
    } catch {
      setError('Failed to generate blog. Please try again.');
    } finally {
      setLoading(false);
      setProgress(100);
      setTimeout(() => setProgress(0), 800);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(blog);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const saveToFile = () => {
    const blob = new Blob([blog], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `blog-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const glassPanel = {
    background: 'rgba(18, 18, 42, 0.5)',
    backdropFilter: 'blur(12px)',
    border: '1px solid rgba(99, 102, 241, 0.1)',
    borderRadius: 3,
  };

  return (
    <ThemedLayout maxWidth="md">
      <Box sx={{ mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
          <Box
            sx={{
              width: 44,
              height: 44,
              minWidth: 44,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(168,85,247,0.2))',
              color: '#a855f7',
            }}
          >
            <Article />
          </Box>
          <Typography variant="h5" fontWeight={700} className="gradient-text" sx={{ fontSize: { xs: '1.3rem', sm: '1.5rem' } }}>
            Blog Generator
          </Typography>
        </Box>
        <Typography variant="body2" sx={{ color: '#94a3b8' }}>
          Generate polished blog posts on any topic with AI
        </Typography>
      </Box>

      <Paper elevation={0} sx={{ p: { xs: 2, sm: 3 }, mb: 3, ...glassPanel }}>
        <Stack spacing={2.5}>
          <TextField
            label="Blog Topic"
            fullWidth
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g., 'Sustainable Gardening'"
          />

          <Box>
            <Typography variant="caption" sx={{ mb: 1, display: 'block', color: '#64748b' }}>
              Suggestions
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
              {topicSuggestions.map((s) => (
                <Chip
                  key={s}
                  label={s}
                  size="small"
                  onClick={() => setTopic(s)}
                  sx={topic === s ? {
                    background: 'linear-gradient(135deg, rgba(99,102,241,0.25), rgba(168,85,247,0.2))',
                    color: '#f1f5f9',
                    borderColor: 'transparent',
                    fontWeight: 500,
                  } : {
                    borderColor: 'rgba(99,102,241,0.15)',
                    color: '#94a3b8',
                    '&:hover': { borderColor: 'rgba(99,102,241,0.3)', background: 'rgba(99,102,241,0.05)' },
                  }}
                  variant={topic === s ? 'filled' : 'outlined'}
                />
              ))}
            </Box>
          </Box>

          <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', sm: 'row' } }}>
            <FormControl fullWidth size="small">
              <InputLabel>Tone</InputLabel>
              <Select value={tone} label="Tone" onChange={(e) => setTone(e.target.value)}>
                {tones.map((t) => (
                  <MenuItem key={t.value} value={t.value}>{t.label}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl fullWidth size="small">
              <InputLabel>AI Provider</InputLabel>
              <Select value={apiProvider} label="AI Provider" onChange={(e) => setApiProvider(e.target.value)}>
                {providers.map((p) => (
                  <MenuItem key={p.value} value={p.value}>
                    <Box>
                      <Typography variant="body2">{p.label}</Typography>
                      <Typography variant="caption" sx={{ color: '#64748b' }}>{p.description}</Typography>
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>

          <Box sx={{ display: 'flex', gap: 1.5 }}>
            <Button
              variant="contained"
              onClick={generateBlog}
              disabled={loading || !topic.trim()}
              startIcon={loading ? <CircularProgress size={18} /> : <ArrowUpward />}
              sx={{ flex: 1 }}
            >
              {loading ? 'Generating...' : 'Generate Blog'}
            </Button>
            <Button
              variant="outlined"
              onClick={() => setTopic('')}
              disabled={loading || !topic}
              startIcon={<Refresh />}
            >
              Reset
            </Button>
          </Box>

          {loading && (
            <Box>
              <LinearProgress variant="determinate" value={progress} />
              <Typography variant="caption" align="center" display="block" sx={{ mt: 0.5, color: '#64748b' }}>
                {progress < 30 ? 'Brainstorming...' : progress < 60 ? 'Crafting content...' : 'Polishing...'}
              </Typography>
            </Box>
          )}
        </Stack>
      </Paper>

      {error && (
        <Fade in>
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>{error}</Alert>
        </Fade>
      )}

      {blog && (
        <Fade in>
          <Paper elevation={0} sx={{ ...glassPanel, overflow: 'hidden' }}>
            <Box sx={{ px: { xs: 2, sm: 3 }, py: 1.5, background: 'linear-gradient(90deg, rgba(99,102,241,0.08), rgba(168,85,247,0.05))', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
              <Box>
                <Typography variant="subtitle1" fontWeight={600} sx={{ color: '#f1f5f9' }}>{generatedTopic}</Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.25 }}>
                  <Typography variant="caption" sx={{ color: '#64748b' }}>
                    {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                  </Typography>
                  <Chip
                    size="small"
                    label={tone.charAt(0).toUpperCase() + tone.slice(1)}
                    sx={{ height: 20, fontSize: '0.7rem', background: 'rgba(99,102,241,0.15)', color: '#a5b4fc' }}
                  />
                </Box>
              </Box>
              <Box sx={{ display: 'flex', gap: 0.5 }}>
                <Tooltip title="Copy">
                  <IconButton size="small" onClick={copyToClipboard} sx={{ color: '#94a3b8', '&:hover': { color: '#a855f7' } }}>
                    <ContentCopy fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Save">
                  <IconButton size="small" onClick={saveToFile} sx={{ color: '#94a3b8', '&:hover': { color: '#a855f7' } }}>
                    <Save fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Box>
            </Box>
            <Divider sx={{ borderColor: 'rgba(99,102,241,0.08)' }} />
            <Box sx={{ p: { xs: 2, sm: 3 } }}>
              <Typography
                variant="body2"
                sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.8, color: '#cbd5e1' }}
                dangerouslySetInnerHTML={{
                  __html: blog
                    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                    .replace(/^\* /gm, '&bull; ')
                    .replace(/^### /gm, ''),
                }}
              />
            </Box>
          </Paper>
        </Fade>
      )}

      <Snackbar open={copied} autoHideDuration={2000} onClose={() => setCopied(false)}>
        <Alert severity="success" variant="filled">Blog copied to clipboard!</Alert>
      </Snackbar>
      <Snackbar open={saved} autoHideDuration={2000} onClose={() => setSaved(false)}>
        <Alert severity="success" variant="filled">Blog saved to file!</Alert>
      </Snackbar>
    </ThemedLayout>
  );
};

export default BlogGenerator;
