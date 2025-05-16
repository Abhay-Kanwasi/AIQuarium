import { useState, FormEvent } from 'react';
import { TextField, IconButton, CircularProgress, Box, Paper } from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import { useChatStore } from '../../store/chatStore';
import { sendChatMessage } from '../../api/chatApi';

export function ChatInput() {
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);

  const { messages, settings, addMessage, setLoading, setError } = useChatStore();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isSending) return;

    addMessage({ role: 'user', content: input });
    setInput('');
    setIsSending(true);
    setLoading(true);

    try {
      const allMessages = [...messages, { role: 'user' as const, content: input }];
      const response = await sendChatMessage(allMessages, settings);
      addMessage({ role: 'assistant', content: response });
    } catch (error: any) {
      setError(error?.message || 'Something went wrong');
    } finally {
      setIsSending(false);
      setLoading(false);
    }
  };

  return (
    <Box sx={{ pb: 8, px: 2 }}>
      <Paper elevation={3} sx={{ maxWidth: '768px', mx: 'auto', p: 2 }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 8 }}>
          <TextField
            fullWidth
            placeholder="Type your message..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            variant="outlined"
            disabled={isSending}
            size="medium"
          />
          <IconButton
            type="submit"
            color="primary"
            disabled={!input.trim() || isSending}
            sx={{ alignSelf: 'center' }}
          >
            {isSending ? <CircularProgress size={24} /> : <SendIcon />}
          </IconButton>
        </form>
      </Paper>
    </Box>
  );
}
