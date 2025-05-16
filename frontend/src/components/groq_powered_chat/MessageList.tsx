import { useEffect, useRef } from 'react';
import { Box, Typography } from '@mui/material';
import { MessageItem } from './MessageItem';
import { useChatStore } from '../../store/chatStore';

export function MessageList() {
  const { messages } = useChatStore();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          p: 6,
          textAlign: 'center',
          color: 'text.secondary',
        }}
      >
        <Box>
          <Typography variant="body1" gutterBottom>
            No messages yet
          </Typography>
          <Typography variant="body2">
            Start a conversation by sending a message below.
          </Typography>
        </Box>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        flex: 1,
        overflowY: 'auto',
        px: 1,
        py: 2,
      }}
    >
      {messages.map((message, index) => (
        <MessageItem key={index} message={message} />
      ))}
      <div ref={bottomRef} />
    </Box>
  );
}
