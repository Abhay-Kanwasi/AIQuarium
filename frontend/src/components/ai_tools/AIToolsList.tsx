import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Chip,
  Skeleton,
  Grid,
} from '@mui/material';
import { Star } from '@mui/icons-material';

import axiosService, { getBaseURL } from '../../helpers/axios';
import type { AITool } from '../../types';
import { useThemeMode } from '../../context/ThemeContext';

const AiToolList: React.FC = () => {
  const { mode } = useThemeMode();
  const [aiTools, setAiTools] = useState<AITool[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    axiosService
      .get<AITool[]>(`${getBaseURL()}/ai/models/`)
      .then((resp) => { setAiTools(resp.data); setLoading(false); })
      .catch(() => { setError('Failed to load AI tools.'); setLoading(false); });
  }, []);

  if (loading) {
    return (
      <Grid container spacing={2}>
        {[1, 2, 3].map((i) => (
          <Grid item xs={12} sm={6} md={4} key={i}>
            <Card sx={{ 
              background: mode === 'dark' ? 'rgba(18,18,42,0.4)' : 'rgba(255,255,255,0.6)', 
              border: `1px solid rgba(99,102,241,${mode === 'dark' ? '0.08' : '0.12'})` 
            }}>
              <CardContent>
                <Skeleton width="60%" height={24} sx={{ bgcolor: 'rgba(99,102,241,0.08)' }} />
                <Skeleton width="100%" height={18} sx={{ mt: 1, bgcolor: 'rgba(99,102,241,0.06)' }} />
                <Skeleton width="40%" height={18} sx={{ bgcolor: 'rgba(99,102,241,0.06)' }} />
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    );
  }

  if (error) {
    return <Typography variant="body2" sx={{ color: '#f87171' }}>{error}</Typography>;
  }

  return (
    <Grid container spacing={2}>
      {aiTools.map((tool) => (
        <Grid item xs={12} sm={6} md={4} key={tool.id}>
          <Card
            sx={{
              height: '100%',
              background: mode === 'dark' ? 'rgba(18, 18, 42, 0.5)' : 'rgba(255, 255, 255, 0.75)',
              backdropFilter: 'blur(12px)',
              border: `1px solid rgba(99, 102, 241, ${mode === 'dark' ? '0.1' : '0.18'})`,
              transition: 'transform 0.3s, border-color 0.3s, box-shadow 0.3s',
              '&:hover': {
                transform: 'translateY(-3px)',
                borderColor: 'rgba(99, 102, 241, 0.25)',
                boxShadow: '0 0 24px rgba(99, 102, 241, 0.1)',
              },
            }}
          >
            <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="subtitle1" fontWeight={600} noWrap sx={{ color: mode === 'dark' ? '#f1f5f9' : '#0f172a' }}>{tool.name}</Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <Star sx={{ fontSize: 14, color: '#fbbf24' }} />
                  <Typography variant="caption" fontWeight={600} sx={{ color: mode === 'dark' ? '#f1f5f9' : '#0f172a' }}>{tool.rating}</Typography>
                </Box>
              </Box>
              <Typography variant="body2" sx={{ mb: 1.5, color: mode === 'dark' ? '#94a3b8' : '#64748b', lineHeight: 1.6 }}>
                {tool.description}
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                {tool.categories.map((cat) => (
                  <Chip key={cat} label={cat} size="small" variant="outlined" sx={{ borderColor: `rgba(99,102,241,${mode === 'dark' ? '0.15' : '0.22'})`, color: mode === 'dark' ? '#94a3b8' : '#64748b', fontSize: '0.7rem' }} />
                ))}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
};

export default AiToolList;
