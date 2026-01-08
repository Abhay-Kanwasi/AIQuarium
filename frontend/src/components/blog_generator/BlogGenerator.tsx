import { useState, useEffect, useMemo } from 'react';
import {
  Button,
  CircularProgress,
  Container,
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
  ThemeProvider,
  CssBaseline,
  Box,
  useMediaQuery,
  Chip,
  Divider,
  IconButton,
  Tooltip,
  LinearProgress,
  Fade
} from '@mui/material';

import { 
  ContentCopy, 
  Save, 
  Refresh, 
  ArrowUpward, 
  LightbulbOutlined,
  FormatQuote
} from '@mui/icons-material';

import HeaderBar from '../header/Header';
import { useNavigate } from 'react-router-dom';
import { createAppTheme } from '../../themes/CustomTheme';
import axiosService, { getBaseURL } from '../../helpers/axios';

interface BlogResponse {
  content: string;
  status: string;
}

const tones = [
  { value: 'formal', color: 'primary', icon: '🧐' },
  { value: 'casual', color: 'success', icon: '😊' },
  { value: 'professional', color: 'info', icon: '👔' },
  { value: 'friendly', color: 'warning', icon: '👋' },
  { value: 'technical', color: 'error', icon: '🔧' }
];

const providers = [
  { value: 'groq', label: 'Groq', description: 'Fast LLM with excellent output quality' },
  { value: 'huggingface', label: 'Hugging Face', description: 'Open-source model with diverse capabilities' }
];

// Topic suggestions to inspire users
const topicSuggestions = [
  "Sustainable Living Tips",
  "Future of Remote Work",
  "Digital Privacy Guide",
  "Mindfulness Practices",
  "AI in Healthcare",
  "Personal Finance Basics"
];

type ThemeMode = 'light' | 'dark';

const BlogGenerator: React.FC = () => {
    const [topic, setTopic] = useState('');
    const [generatedTopic, setGeneratedTopic] = useState('');
    const [tone, setTone] = useState('formal');
    const [apiProvider, setApiProvider] = useState('groq');
    const [blog, setBlog] = useState('');
    const [loading, setLoading] = useState(false);
    const [progress, setProgress] = useState(0); // For progress animation
    const [error, setError] = useState('');
    const [copied, setCopied] = useState(false);
    const [saved, setSaved] = useState(false);
    const [showTips, setShowTips] = useState(false);
    const [selectedSuggestion, setSelectedSuggestion] = useState<string | null>(null);

    const navigate = useNavigate();
    const prefersDarkMode = useMediaQuery('(prefers-color-scheme: dark)');
    const [mode, setMode] = useState<ThemeMode>(prefersDarkMode ? 'dark' : 'light');
    const theme = useMemo(() => createAppTheme(mode), [mode]);

    useEffect(() => {
      if (copied) {
          const timer = setTimeout(() => setCopied(false), 2000);
          return () => clearTimeout(timer);
      }
    }, [copied]);

    useEffect(() => {
      if (saved) {
          const timer = setTimeout(() => setSaved(false), 2000);
          return () => clearTimeout(timer);
      }
    }, [saved]);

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

    const generateBlog = async () => {
      if (!topic.trim()) {
          setError('Please enter a topic for your blog post');
          return;
      }

      setLoading(true);
      setError('');
      setBlog('');

      try {
          const response = await axiosService.post<BlogResponse>(
              `${getBaseURL()}/ai/blog_generator/`,
              { topic, tone, apiProvider }
          );
          
          setBlog(response.data.content);
          setGeneratedTopic(topic);
      } catch (err) {
          console.error(err);
          setError('Network error. Please try again.');
      } finally {
          setLoading(false);
      }
    };

    const copyToClipboard = () => {
      navigator.clipboard.writeText(blog);
      setCopied(true);
    };

    const saveToFile = () => {
      const blob = new Blob([blog], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `blog-${formatDate().replace(/,\s/g, '-')}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setSaved(true);
    };

    const formatDate = () => new Date().toLocaleDateString('en-US', {
      year: 'numeric', month: 'long', day: 'numeric'
    });

    const toggleTheme = () => {
        setMode((prevMode) => (prevMode === 'light' ? 'dark' : 'light'));
    };

    const handleBackToHome = () => {
        navigate("/dashboard");
    };

    const handleSuggestionClick = (suggestion: string) => {
        setTopic(suggestion);
        setSelectedSuggestion(suggestion);
    };

    const getToneColor = (toneValue: string) => {
        const toneObj = tones.find(t => t.value === toneValue);
        return toneObj ? toneObj.color : 'primary';
    };

    const getToneIcon = (toneValue: string) => {
        const toneObj = tones.find(t => t.value === toneValue);
        return toneObj ? toneObj.icon : '';
    };

    const getRandomTip = () => {
        const tips = [
            "Use specific topics to get more targeted content",
            "Try different tones to match your audience",
            "Technical tone works best for instruction-based content",
            "Formal tone is great for business and academic blogs",
            "Friendly tone helps build connection with readers"
        ];
        return tips[Math.floor(Math.random() * tips.length)];
    };

  return (
    <ThemeProvider theme={theme}>
        <CssBaseline />
            <Box 
                sx={{ 
                minHeight: '100vh',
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
                <Container maxWidth="md" sx={{ mt: 4, mb: 8 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="h4" sx={{ fontWeight: 'bold' }}>AI Blog Generator</Typography>
                    <Tooltip title={showTips ? "Hide writing tips" : "Show writing tips"}>
                        <IconButton onClick={() => setShowTips(!showTips)} color={showTips ? "primary" : "default"}>
                            <LightbulbOutlined />
                        </IconButton>
                    </Tooltip>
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

                    <Paper 
                        elevation={3} 
                        sx={{ 
                            p: 3, 
                            mb: 4, 
                            borderRadius: 2,
                            transition: 'all 0.3s ease',
                            '&:hover': {
                                boxShadow: mode === 'light' ? '0 8px 16px rgba(0,0,0,0.1)' : '0 8px 16px rgba(0,0,0,0.3)'
                            }
                        }}
                    >
                        <Stack spacing={3}>
                            <TextField
                                label="Blog Topic"
                                fullWidth
                                value={topic}
                                onChange={(e) => setTopic(e.target.value)}
                                placeholder="Enter a topic (e.g., 'Sustainable Gardening')"
                                variant="outlined"
                                InputProps={{
                                    sx: { 
                                        borderRadius: 1.5,
                                        fontSize: '1.1rem'
                                    }
                                }}
                            />

                            <Box>
                                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                                    Need inspiration? Try one of these topics:
                                </Typography>
                                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                                    {topicSuggestions.map((suggestion) => (
                                        <Chip
                                            key={suggestion}
                                            label={suggestion}
                                            onClick={() => handleSuggestionClick(suggestion)}
                                            color={selectedSuggestion === suggestion ? "primary" : "default"}
                                            variant={selectedSuggestion === suggestion ? "filled" : "outlined"}
                                            sx={{ 
                                                borderRadius: 1.5, 
                                                transition: 'all 0.2s',
                                                '&:hover': { 
                                                    transform: 'translateY(-2px)',
                                                }
                                            }}
                                        />
                                    ))}
                                </Box>
                            </Box>

                            <Box sx={{ display: 'flex', gap: 2, flexWrap: { xs: 'wrap', md: 'nowrap' } }}>
                                <FormControl fullWidth>
                                    <InputLabel>Writing Tone</InputLabel>
                                    <Select 
                                        value={tone} 
                                        label="Writing Tone" 
                                        onChange={(e) => setTone(e.target.value)}
                                        sx={{ borderRadius: 1.5 }}
                                    >
                                        {tones.map((t) => (
                                            <MenuItem key={t.value} value={t.value}>
                                                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                                    <Typography sx={{ mr: 1 }}>{t.icon}</Typography>
                                                    {t.value.charAt(0).toUpperCase() + t.value.slice(1)}
                                                </Box>
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>

                                <FormControl fullWidth>
                                    <InputLabel>AI Provider</InputLabel>
                                    <Select 
                                        value={apiProvider} 
                                        label="AI Provider" 
                                        onChange={(e) => setApiProvider(e.target.value)}
                                        sx={{ borderRadius: 1.5 }}
                                    >
                                        {providers.map((p) => (
                                            <MenuItem key={p.value} value={p.value}>
                                                <Box>
                                                    <Typography variant="body1">{p.label}</Typography>
                                                    <Typography variant="caption" color="text.secondary">{p.description}</Typography>
                                                </Box>
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Box>

                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
                                <Button 
                                    variant="contained" 
                                    onClick={generateBlog} 
                                    disabled={loading}
                                    sx={{ 
                                        py: 1.2, 
                                        borderRadius: 1.5,
                                        flex: '1',
                                        transition: 'all 0.2s',
                                        '&:not(:disabled):hover': {
                                            transform: 'translateY(-2px)',
                                            boxShadow: 6
                                        }
                                    }}
                                    startIcon={loading ? <CircularProgress size={20} /> : <ArrowUpward />}
                                >
                                    {loading ? 'Generating...' : 'Generate Blog'}
                                </Button>
                                
                                <Button 
                                    variant="outlined" 
                                    color="secondary" 
                                    onClick={() => {
                                        setTopic('');
                                        setSelectedSuggestion(null);
                                    }}
                                    disabled={loading || !topic}
                                    startIcon={<Refresh />}
                                    sx={{ 
                                        borderRadius: 1.5,
                                        transition: 'all 0.2s',
                                        '&:not(:disabled):hover': {
                                            transform: 'translateY(-2px)',
                                        }
                                    }}
                                >
                                    Reset
                                </Button>
                            </Box>
                            
                            {loading && (
                                <Box sx={{ width: '100%', mt: 1 }}>
                                    <LinearProgress variant="determinate" value={progress} />
                                    <Typography variant="caption" align="center" display="block" sx={{ mt: 0.5 }}>
                                        {progress < 30 ? 'Brainstorming ideas...' : 
                                         progress < 60 ? 'Crafting content...' : 
                                         'Polishing the final draft...'}
                                    </Typography>
                                </Box>
                            )}
                        </Stack>
                    </Paper>

                    {error && (
                        <Fade in={!!error}>
                            <Alert 
                                severity="error" 
                                sx={{ 
                                    mb: 3,
                                    borderRadius: 1.5
                                }}
                                onClose={() => setError('')}
                            >
                                {error}
                            </Alert>
                        </Fade>
                    )}

                    {blog && (
                        <Fade in={!!blog}>
                            <Paper 
                                elevation={3} 
                                sx={{ 
                                    p: 3,
                                    borderRadius: 2,
                                    transition: 'all 0.3s ease',
                                    '&:hover': {
                                        boxShadow: mode === 'light' ? '0 8px 16px rgba(0,0,0,0.1)' : '0 8px 16px rgba(0,0,0,0.3)'
                                    }
                                }}
                            >
                                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                                        <Box>
                                            <Typography variant="h5" fontWeight="bold" gutterBottom>{generatedTopic}</Typography>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                                                <Typography variant="body2" color="text.secondary">
                                                    {formatDate()}
                                                </Typography>
                                                <Divider orientation="vertical" flexItem />
                                                <Chip 
                                                    size="small"
                                                    label={(
                                                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                                            <span style={{ marginRight: '4px' }}>{getToneIcon(tone)}</span>
                                                            <span>{tone.charAt(0).toUpperCase() + tone.slice(1)}</span>
                                                        </Box>
                                                    )} 
                                                    // @ts-ignore - MUI's type system doesn't properly handle dynamic colors
                                                    color={getToneColor(tone)}
                                                    variant="filled"
                                                />
                                            </Box>
                                        </Box>
                                        <Box sx={{ display: 'flex', gap: 1 }}>
                                            <Tooltip title="Copy to clipboard">
                                                <Button 
                                                    variant="outlined" 
                                                    size="small"
                                                    onClick={copyToClipboard}
                                                    startIcon={<ContentCopy />}
                                                    sx={{ borderRadius: 1.5 }}
                                                >
                                                    {copied ? 'Copied!' : 'Copy'}
                                                </Button>
                                            </Tooltip>
                                            <Tooltip title="Save as text file">
                                                <Button 
                                                    variant="outlined" 
                                                    color="secondary"
                                                    size="small"
                                                    onClick={saveToFile}
                                                    startIcon={<Save />}
                                                    sx={{ borderRadius: 1.5 }}
                                                >
                                                    {saved ? 'Saved!' : 'Save'}
                                                </Button>
                                            </Tooltip>
                                        </Box>
                                    </Box>
                                    
                                    <Divider />
                                    
                                    <Box 
                                        sx={{ 
                                            backgroundColor: mode === 'light' ? 'rgba(0,0,0,0.01)' : 'rgba(255,255,255,0.01)',
                                            p: 2,
                                            borderRadius: 1.5,
                                            '& *': {
                                                margin: 0,
                                                lineHeight: 1.6
                                            }
                                        }}
                                    >
                                        <Typography
                                            variant="body1"
                                            sx={{ whiteSpace: 'pre-wrap' }}
                                            dangerouslySetInnerHTML={{ 
                                                __html: blog
                                                    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                                                    .replace(/^\* /gm, '• ')
                                                    .replace(/^### /gm, '')
                                            }}
                                        />
                                    </Box>
                                </Box>
                            </Paper>
                        </Fade>
                    )}

                    <Snackbar open={copied} autoHideDuration={2000} onClose={() => setCopied(false)}>
                        <Alert severity="success" variant="filled" sx={{ borderRadius: 1.5 }}>
                            Blog copied to clipboard!
                        </Alert>
                    </Snackbar>
                    
                    <Snackbar open={saved} autoHideDuration={2000} onClose={() => setSaved(false)}>
                        <Alert severity="success" variant="filled" sx={{ borderRadius: 1.5 }}>
                            Blog saved to file!
                        </Alert>
                    </Snackbar>
                </Container>
            </Box>
    </ThemeProvider>
  );
}

export default BlogGenerator;