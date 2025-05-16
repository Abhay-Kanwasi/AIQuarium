import { useMemo, useState, MouseEvent, ChangeEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Box, Button, CircularProgress, Container, CssBaseline, IconButton, Paper, Stack, TextField, ThemeProvider, Typography, useMediaQuery } from "@mui/material";

import HeaderBar from "../header/Header";
import { createAppTheme } from "../../themes/CustomTheme";
import { ContentCopy, Save } from "@mui/icons-material";
import axiosService, { getBaseURL } from "../../helpers/axios";


type ThemeMode = 'light' | 'dark';

const TextSummarizer: React.FC = () => {
    const navigate = useNavigate();
    const prefersDarkMode = useMediaQuery('(prefers-color-scheme: dark)');
    const [mode, setMode] = useState<ThemeMode>(prefersDarkMode ? 'dark' : 'light');
    const theme = useMemo(() => createAppTheme(mode), [mode]);
    
    const [inputText, setInputText] = useState<string>('');
    const [summary, setSummary] = useState<string>('');
    const [loading, setLoading] = useState<boolean>(false);

    const toggleTheme = () => {
        setMode((prevMode) => (prevMode === 'light' ? 'dark' : 'light'));
    };

    const handleBackToHome = () => {
        navigate("/dashboard");
    };


    const handleSubmit = async (e: MouseEvent<HTMLButtonElement>) => {
        e.preventDefault();
        if (!inputText.trim()) {
        alert('Please enter some text to summarize.');
        return;
        }

        setLoading(true);
        try {
        const resp = await axiosService.post<{ summary: string }>(
            `${getBaseURL()}/ai/text_summarizer/`,
            { text: inputText }
        );
        setSummary(resp.data.summary);
        } catch (err) {
        console.error(err);
        alert('An error occurred while summarizing the text.');
        } finally {
        setLoading(false);
        }
    };

    const handleReset = (e: MouseEvent<HTMLButtonElement>) => {
        e.preventDefault();
        setInputText('');
        setSummary('');
    };

    const handleCopy = (e: MouseEvent<HTMLButtonElement>) => {
        e.preventDefault();
        navigator.clipboard.writeText(summary);
    };

    const handleSave = (e: MouseEvent<HTMLButtonElement>) => {
        e.preventDefault();
        const blob = new Blob([summary], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'summary.txt';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const onTextChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setInputText(e.target.value);
    };
    return(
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
                <Container maxWidth="sm" sx={{ mt: 4 }}>
                    <Typography variant="h4" align="center" gutterBottom>
                        Text Summarizer
                    </Typography>

                    <TextField
                        label="Enter text to summarize"
                        multiline
                        rows={6}
                        fullWidth
                        value={inputText}
                        onChange={onTextChange}
                        variant="outlined"
                    />

                    <Stack direction="row" spacing={2} justifyContent="center" sx={{ mt: 2 }}>
                        <Button
                        variant="contained"
                        color="primary"
                        onClick={handleSubmit}
                        disabled={loading}
                        startIcon={loading ? <CircularProgress size={20} /> : null}
                        >
                        {loading ? 'Summarizing...' : 'Summarize'}
                        </Button>
                        <Button variant="outlined" color="secondary" onClick={handleReset} disabled={loading}>
                        Reset
                        </Button>
                    </Stack>

                    {summary && (
                        <Paper elevation={3} sx={{ mt: 4, p: 2 }}>
                        <Box display="flex" justifyContent="space-between" alignItems="center">
                            <Typography variant="h6">Summary</Typography>
                            <Box>
                            <IconButton onClick={handleCopy} color="primary">
                                <ContentCopy />
                            </IconButton>
                            <IconButton onClick={handleSave} color="secondary">
                                <Save />
                            </IconButton>
                            </Box>
                        </Box>
                        <Typography variant="body1" sx={{ mt: 1, whiteSpace: 'pre-wrap' }}>
                            {summary}
                        </Typography>
                        </Paper>
                    )}
                </Container>
            </Box>
        </ThemeProvider>
    )
}

export default TextSummarizer;