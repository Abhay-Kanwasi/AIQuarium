import { useState, type MouseEvent, type ChangeEvent } from 'react';
import {
  Box,
  Button,
  CircularProgress,
  IconButton,
  Paper,
  Stack,
  TextField,
  Typography,
  Snackbar,
  Alert,
  Tooltip,
} from '@mui/material';
import { ContentCopy, Save, Summarize } from '@mui/icons-material';

import ThemedLayout from '../layout/ThemedLayout';
import MarkdownContent from '../common/MarkdownContent';
import axiosService, { getBaseURL } from '../../helpers/axios';
import { useThemeMode } from '../../context/ThemeContext';

const TextSummarizer: React.FC = () => {
  const { mode } = useThemeMode();
  const [inputText, setInputText] = useState('');
  const [summary, setSummary] = useState('');
  const [loading, setLoading] = useState(false);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false,
    message: '',
    severity: 'success',
  });

  const handleSubmit = async (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (!inputText.trim()) {
      setSnackbar({ open: true, message: 'Please enter some text to summarize.', severity: 'error' });
      return;
    }
    setLoading(true);
    try {
      const resp = await axiosService.post<{ summary: string }>(
        `${getBaseURL()}/ai/text_summarizer/`,
        { text: inputText },
      );
      setSummary(resp.data.summary);
    } catch {
      setSnackbar({ open: true, message: 'Failed to summarize. Please try again.', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(summary);
    setSnackbar({ open: true, message: 'Copied to clipboard!', severity: 'success' });
  };

  const handleSave = () => {
    const blob = new Blob([summary], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'summary.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setSnackbar({ open: true, message: 'Saved to file!', severity: 'success' });
  };

  return (
    <ThemedLayout maxWidth="md" backTo={{ label: 'Dashboard', path: '/dashboard' }}>
      <Box sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(168,85,247,0.2))',
              color: '#a855f7',
            }}
          >
            <Summarize />
          </Box>
          <Typography variant="h4" fontWeight={700} className="gradient-text">Text Summarizer</Typography>
        </Box>
        <Typography variant="body1" sx={{ color: '#94a3b8' }}>
          Paste your text below and get a concise AI-generated summary
        </Typography>
      </Box>

      <Paper
        elevation={0}
        sx={{
          p: 3,
          mb: 3,
          background: mode === 'dark' ? 'rgba(18, 18, 42, 0.6)' : 'rgba(255, 255, 255, 0.75)',
          backdropFilter: 'blur(16px)',
          border: `1px solid rgba(99, 102, 241, ${mode === 'dark' ? '0.12' : '0.18'})`,
          borderRadius: 3,
        }}
      >
        <TextField
          label="Enter text to summarize"
          multiline
          rows={8}
          fullWidth
          value={inputText}
          onChange={(e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setInputText(e.target.value)}
          placeholder="Paste an article, essay, or any long text here..."
        />
        <Typography variant="caption" sx={{ mt: 1, display: 'block', color: '#64748b' }}>
          {inputText.length} characters &middot; ~{Math.ceil(inputText.split(/\s+/).filter(Boolean).length / 200)} min read
        </Typography>

        <Stack direction="row" spacing={2} sx={{ mt: 3 }}>
          <Button
            variant="contained"
            onClick={handleSubmit}
            disabled={loading || !inputText.trim()}
            startIcon={loading ? <CircularProgress size={18} /> : <Summarize />}
            sx={{ px: 3 }}
          >
            {loading ? 'Summarizing...' : 'Summarize'}
          </Button>
          <Button
            variant="outlined"
            onClick={() => { setInputText(''); setSummary(''); }}
            disabled={loading || (!inputText && !summary)}
          >
            Reset
          </Button>
        </Stack>
      </Paper>

      {summary && (
        <Paper
          elevation={0}
          sx={{
            p: 3,
            background: mode === 'dark' ? 'rgba(18, 18, 42, 0.6)' : 'rgba(255, 255, 255, 0.75)',
            backdropFilter: 'blur(16px)',
            border: `1px solid rgba(99, 102, 241, ${mode === 'dark' ? '0.12' : '0.18'})`,
            borderRadius: 3,
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Box
              sx={{
                px: 2,
                py: 0.5,
                borderRadius: 2,
                background: 'linear-gradient(90deg, rgba(99,102,241,0.15), rgba(168,85,247,0.1))',
              }}
            >
              <Typography variant="subtitle1" fontWeight={600} sx={{ color: '#f1f5f9' }}>Summary</Typography>
            </Box>
            <Box>
              <Tooltip title="Copy">
                <IconButton onClick={handleCopy} size="small" sx={{ color: '#94a3b8', '&:hover': { color: '#a855f7' } }}>
                  <ContentCopy fontSize="small" />
                </IconButton>
              </Tooltip>
              <Tooltip title="Save as file">
                <IconButton onClick={handleSave} size="small" sx={{ color: '#94a3b8', '&:hover': { color: '#a855f7' } }}>
                  <Save fontSize="small" />
                </IconButton>
              </Tooltip>
            </Box>
          </Box>
          <MarkdownContent content={summary} />
        </Paper>
      )}

      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
      >
        <Alert
          severity={snackbar.severity}
          variant="filled"
          onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </ThemedLayout>
  );
};

export default TextSummarizer;
