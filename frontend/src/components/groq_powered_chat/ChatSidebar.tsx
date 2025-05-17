import React from 'react';
import {
  Paper,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Box,
  Typography,
  Avatar,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  ChatBubbleOutline,
  HistoryOutlined,
  SettingsOutlined,
  HelpOutlineOutlined,
  Person,
  Brightness4Outlined,
  Brightness7Outlined
} from '@mui/icons-material';

interface ChatSidebarProps {
  open: boolean;
  mode: 'light' | 'dark';
  toggleTheme: () => void;
  onClose: () => void;
}

const ChatSidebar: React.FC<ChatSidebarProps> = ({ open, mode, toggleTheme, onClose }) => {
  return (
    <Paper
      elevation={0}
      sx={{
        width: 240,
        height: '100%',
        borderRight: 1,
        borderColor: 'divider',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        overflowY: 'auto',
        transition: 'transform 0.3s ease',
        transform: open ? 'translateX(0)' : 'translateX(-100%)',
        position: { xs: 'absolute', md: 'relative' },
        zIndex: 1200,
        backgroundColor: mode === 'light' ? 'background.paper' : 'background.default',
      }}
    >
      {/* Top section */}
      <Box>
        <Box sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
            Groq Chat
          </Typography>
        </Box>
        
        <Divider />
        
        <List>
          <ListItem button selected>
            <ListItemIcon>
              <ChatBubbleOutline />
            </ListItemIcon>
            <ListItemText primary="New Chat" />
          </ListItem>
          
          <ListItem button>
            <ListItemIcon>
              <HistoryOutlined />
            </ListItemIcon>
            <ListItemText primary="History" />
          </ListItem>
          
          <ListItem button>
            <ListItemIcon>
              <SettingsOutlined />
            </ListItemIcon>
            <ListItemText primary="Settings" />
          </ListItem>
          
          <ListItem button>
            <ListItemIcon>
              <HelpOutlineOutlined />
            </ListItemIcon>
            <ListItemText primary="Help" />
          </ListItem>
        </List>
        
        <Divider />
        
        <Box sx={{ px: 2, py: 1 }}>
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
            Recent Chats
          </Typography>
          
          <List dense>
            <ListItem button>
              <Typography variant="body2" noWrap>
                Optimizing React Performance
              </Typography>
            </ListItem>
            <ListItem button>
              <Typography variant="body2" noWrap>
                TypeScript Tips & Tricks
              </Typography>
            </ListItem>
          </List>
        </Box>
      </Box>
      
      {/* Bottom section */}
      <Box>
        <Divider />
        <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Avatar sx={{ width: 32, height: 32, mr: 1 }}>
              <Person fontSize="small" />
            </Avatar>
            <Typography variant="body2">User</Typography>
          </Box>
          
          <Tooltip title={`Switch to ${mode === 'light' ? 'dark' : 'light'} mode`}>
            <IconButton onClick={toggleTheme} size="small">
              {mode === 'light' ? <Brightness4Outlined /> : <Brightness7Outlined />}
            </IconButton>
          </Tooltip>
        </Box>
      </Box>
    </Paper>
  );
};

export default ChatSidebar;