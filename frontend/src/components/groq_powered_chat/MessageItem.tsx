import {
  Box,
  Paper,
  Typography,
  Avatar,
  useTheme
} from '@mui/material';
import PersonIcon from '@mui/icons-material/Person';
import SmartToyIcon from '@mui/icons-material/SmartToy';

import { Message } from '../../types';

interface MessageItemProps {
  message: Message;
}

export function MessageItem({ message }: MessageItemProps) {
  const isUser = message.role === 'user';
  const theme = useTheme();

  const avatarBgColor = isUser
    ? theme.palette.primary.light
    : theme.palette.secondary.light;

  const avatarTextColor = isUser
    ? theme.palette.primary.main
    : theme.palette.secondary.main;

  return (
    <Box sx={{ py: 2, px: 3, backgroundColor: theme.palette.background.default }}>
      <Paper
        elevation={1}
        sx={{
          maxWidth: '768px',
          mx: 'auto',
          p: 2,
          display: 'flex',
          gap: 2,
          alignItems: 'flex-start',
        }}
      >
        <Avatar sx={{ bgcolor: avatarBgColor, color: avatarTextColor }}>
          {isUser ? <PersonIcon fontSize="small" /> : <SmartToyIcon fontSize="small" />}
        </Avatar>

        <Box flex={1}>
          <Typography variant="subtitle2" sx={{ fontWeight: 500 }}>
            {isUser ? 'You' : 'Assistant'}
          </Typography>

          <Typography
            variant="body2"
            sx={{ whiteSpace: 'pre-wrap', mt: 1 }}
          >
            {message.content}
          </Typography>

          {message.timestamp && (
            <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
              {message.timestamp.toLocaleTimeString()}
            </Typography>
          )}
        </Box>
      </Paper>
    </Box>
  );
}
