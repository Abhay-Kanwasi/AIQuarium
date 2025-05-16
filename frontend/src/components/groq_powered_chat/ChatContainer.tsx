
import { useEffect, useMemo, useState } from 'react';
import { ChatHeader } from './ChatHeader';
import { MessageList } from './MessageList';
import { ChatInput } from './ChatInput';
import { Error as ErrorIcon } from '@mui/icons-material';
import { useChatStore } from '../../store/chatStore';
import HeaderBar from '../header/Header';
import { 
  Box, 
  CssBaseline, 
  ThemeProvider, 
  useMediaQuery, 
  Alert, 
  AlertTitle,
  Typography,
  Paper
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { createAppTheme } from '../../themes/CustomTheme';

type ThemeMode = 'light' | 'dark';

// Define TypeScript interface for chat store
interface ChatStoreInterface {
  isLoading: boolean;
  error: string | null;
  setError: (error: string | null) => void;
}

const ChatContainer: React.FC = () => {
  const { isLoading, error, setError } = useChatStore() as ChatStoreInterface;
  const navigate = useNavigate();
  const prefersDarkMode = useMediaQuery('(prefers-color-scheme: dark)');
  const [mode, setMode] = useState<ThemeMode>(prefersDarkMode ? 'dark' : 'light');
  const theme = useMemo(() => createAppTheme(mode), [mode]);

  // Auto-dismiss error after 5 seconds
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [error, setError]);

  const toggleTheme = () => {
    setMode((prevMode) => (prevMode === 'light' ? 'dark' : 'light'));
  };

  const handleBackToHome = () => {
    navigate("/dashboard");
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
        
        <Paper 
          elevation={0}
          sx={{ 
            display: 'flex',
            flexDirection: 'column',
            flexGrow: 1,
            bgcolor: theme => theme.palette.mode === 'light' ? 'grey.50' : 'grey.900',
            color: theme => theme.palette.mode === 'light' ? 'grey.900' : 'grey.100'
          }}
        >
          <ChatHeader />
          
          {error && (
            <Alert 
              severity="error"
              variant="outlined"
              icon={<ErrorIcon />}
              sx={{
                borderLeftWidth: 4,
                borderRadius: 0,
                bgcolor: theme => theme.palette.mode === 'light' ? 'rgba(244, 67, 54, 0.1)' : 'rgba(244, 67, 54, 0.2)',
                mb: 0
              }}
            >
              <AlertTitle>Error</AlertTitle>
              {error}
            </Alert>
          )}
          
          <MessageList />
          
          {isLoading && (
            <Box 
              sx={{ 
                p: 2, 
                textAlign: 'center', 
                color: 'text.secondary' 
              }}
            >
              <Typography 
                variant="body2" 
                component="div" 
                sx={{ 
                  display: 'inline-block',
                  animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                  '@keyframes pulse': {
                    '0%, 100%': {
                      opacity: 1,
                    },
                    '50%': {
                      opacity: 0.5,
                    },
                  },
                }}
              >
                Thinking...
              </Typography>
            </Box>
          )}
          
          <ChatInput />
        </Paper>
      </Box>
    </ThemeProvider>
  );
}

export default ChatContainer;