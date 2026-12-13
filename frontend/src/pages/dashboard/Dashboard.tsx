import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  CardActions,
  Button,
  CardMedia,
  Chip,
  IconButton,
  TextField,
  Paper,
  Select,
  MenuItem,
  FormControl,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions as MuiDialogActions,
  InputAdornment,
  Skeleton,
  Tabs,
  Tab,
} from '@mui/material';
import { Search, FilterList, Star, FavoriteBorder, Favorite, AutoAwesome, Terminal, Psychology } from '@mui/icons-material';

import ThemedLayout from '../../components/layout/ThemedLayout';
import axiosService, { getBaseURL } from '../../helpers/axios';
import type { AITool } from '../../types';
import { useThemeMode } from '../../context/ThemeContext';

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { mode } = useThemeMode();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<'all' | 'api_tool' | 'ml_project'>('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('name');
  const [toolInfoDialogOpen, setToolInfoDialogOpen] = useState(false);
  const [selectedTool, setSelectedTool] = useState<AITool | null>(null);
  const [aiTools, setAiTools] = useState<AITool[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axiosService
      .get<AITool[]>(`${getBaseURL()}/ai/models/`)
      .then((resp) => { setAiTools(resp.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const handleFavoriteToggle = (id: string) => {
    setAiTools(prev =>
      prev.map(t => (t.id === id ? { ...t, is_favorite: !t.is_favorite } : t)),
    );
  };

  const normalize = (s: string) => s.toLowerCase().replace(/[-_\s]/g, '');
  const resolveToolRoute = (link: string) => {
    const trimmed = (link || '').trim();
    if (!trimmed) {
      return '/dashboard';
    }

    const withLeadingSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
    if (withLeadingSlash.includes('/ai/text-summarizer')) {
      return '/ai/text_summarizer/';
    }

    return withLeadingSlash;
  };

  const typeFiltered = useMemo(() => {
    if (selectedType === 'all') return aiTools;
    return aiTools.filter((t) => t.project_type === selectedType);
  }, [aiTools, selectedType]);

  const categories = useMemo(() => {
    const categorySet = new Set<string>();
    typeFiltered.forEach((tool) => {
      tool.categories.forEach((category) => categorySet.add(category));
    });
    return ['all', 'favorites', ...Array.from(categorySet).sort((a, b) => a.localeCompare(b))];
  }, [typeFiltered]);

  const filteredTools = useMemo(() => {
    return typeFiltered
      .filter((tool) => {
        const query = searchQuery.trim().toLowerCase();
        const matchesSearch =
          !query ||
          tool.name.toLowerCase().includes(query) ||
          tool.description.toLowerCase().includes(query);

        const matchesCategory =
          selectedCategory === 'all' ||
          (selectedCategory === 'favorites' && tool.is_favorite) ||
          tool.categories.some((c) => normalize(c) === normalize(selectedCategory));

        return matchesSearch && matchesCategory;
      })
      .sort((a, b) => (sortBy === 'rating' ? b.rating - a.rating : a.name.localeCompare(b.name)));
  }, [typeFiltered, searchQuery, selectedCategory, sortBy]);

  const stats = useMemo(() => {
    const total = aiTools.length;
    const favorites = aiTools.filter((tool) => tool.is_favorite).length;
    const averageRating = total
      ? (aiTools.reduce((sum, tool) => sum + tool.rating, 0) / total).toFixed(1)
      : '0.0';
    const topRated = total ? aiTools.reduce((best, tool) => (tool.rating > best.rating ? tool : best)) : null;

    return { total, favorites, averageRating, topRated };
  }, [aiTools]);

  return (
    <ThemedLayout backTo={{ label: 'Home', path: '/' }}>
      <Box
        sx={{
          mb: 3,
          p: { xs: 2, md: 3 },
          borderRadius: 3,
          border: '1px solid rgba(99, 102, 241, 0.16)',
          background: 'linear-gradient(135deg, rgba(99,102,241,0.16), rgba(168,85,247,0.08))',
          backdropFilter: 'blur(14px)',
        }}
      >
        <Typography variant="overline" sx={{ color: mode === 'dark' ? '#a5b4fc' : '#6366f1', letterSpacing: '0.08em' }}>
          Workspace Overview
        </Typography>
        <Typography variant="h4" fontWeight={800} className="gradient-text" sx={{ mb: 1 }}>
          Dashboard
        </Typography>
        <Typography variant="body1" sx={{ color: mode === 'dark' ? '#cbd5e1' : '#475569', mb: 2 }}>
          Discover tools faster, track your favorites, and jump into work with fewer clicks.
        </Typography>
        <Grid container spacing={1.5}>
          <Grid item xs={12} sm={4}>
            <Paper
              elevation={0}
              sx={{
                p: 1.5,
                background: mode === 'dark' ? 'rgba(10, 14, 34, 0.62)' : 'rgba(248, 250, 252, 0.9)',
                border: `1px solid rgba(99, 102, 241, ${mode === 'dark' ? '0.2' : '0.25'})`,
                borderRadius: 2,
              }}
            >
              <Typography variant="caption" sx={{ color: mode === 'dark' ? '#94a3b8' : '#64748b' }}>Total Tools</Typography>
              <Typography variant="h5" fontWeight={700} sx={{ color: mode === 'dark' ? '#f8fafc' : '#0f172a' }}>{stats.total}</Typography>
            </Paper>
          </Grid>
          <Grid item xs={12} sm={4}>
            <Paper
              elevation={0}
              sx={{
                p: 1.5,
                background: mode === 'dark' ? 'rgba(10, 14, 34, 0.62)' : 'rgba(248, 250, 252, 0.9)',
                border: `1px solid rgba(99, 102, 241, ${mode === 'dark' ? '0.2' : '0.25'})`,
                borderRadius: 2,
              }}
            >
              <Typography variant="caption" sx={{ color: mode === 'dark' ? '#94a3b8' : '#64748b' }}>Favorites</Typography>
              <Typography variant="h5" fontWeight={700} sx={{ color: mode === 'dark' ? '#f8fafc' : '#0f172a' }}>{stats.favorites}</Typography>
            </Paper>
          </Grid>
          <Grid item xs={12} sm={4}>
            <Paper
              elevation={0}
              sx={{
                p: 1.5,
                background: mode === 'dark' ? 'rgba(10, 14, 34, 0.62)' : 'rgba(248, 250, 252, 0.9)',
                border: `1px solid rgba(99, 102, 241, ${mode === 'dark' ? '0.2' : '0.25'})`,
                borderRadius: 2,
              }}
            >
              <Typography variant="caption" sx={{ color: mode === 'dark' ? '#94a3b8' : '#64748b' }}>Average Rating</Typography>
              <Typography variant="h5" fontWeight={700} sx={{ color: mode === 'dark' ? '#f8fafc' : '#0f172a' }}>{stats.averageRating}</Typography>
            </Paper>
          </Grid>
        </Grid>
      </Box>

      {/* ── Type tabs ──────────────────────────────── */}
      <Paper
        elevation={0}
        sx={{
          mb: 2,
          background: mode === 'dark' ? 'rgba(18, 18, 42, 0.5)' : 'rgba(255, 255, 255, 0.8)',
          border: `1px solid rgba(99, 102, 241, ${mode === 'dark' ? '0.1' : '0.15'})`,
          borderRadius: 2.5,
          overflow: 'hidden',
        }}
      >
        <Tabs
          value={selectedType}
          onChange={(_, v) => { setSelectedType(v); setSelectedCategory('all'); }}
          sx={{
            minHeight: 42,
            '& .MuiTab-root': {
              minHeight: 42,
              fontFamily: '"JetBrains Mono", monospace',
              fontSize: '0.8rem',
              textTransform: 'none',
              color: mode === 'dark' ? '#64748b' : '#64748b',
              '&.Mui-selected': { color: mode === 'dark' ? '#a5b4fc' : '#4f46e5' },
            },
            '& .MuiTabs-indicator': {
              background: 'linear-gradient(90deg, #6366f1, #a855f7)',
              height: 2,
            },
          }}
        >
          <Tab value="all" label="All Projects" icon={<AutoAwesome sx={{ fontSize: 16 }} />} iconPosition="start" />
          <Tab value="api_tool" label="API Tools" icon={<Terminal sx={{ fontSize: 16 }} />} iconPosition="start" />
          <Tab value="ml_project" label="ML Projects" icon={<Psychology sx={{ fontSize: 16 }} />} iconPosition="start" />
        </Tabs>
      </Paper>

      <Paper
        elevation={0}
        sx={{
          p: 2,
          mb: 3,
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          alignItems: 'center',
          gap: 2,
          background: mode === 'dark' ? 'rgba(18, 18, 42, 0.6)' : 'rgba(255, 255, 255, 0.75)',
          backdropFilter: 'blur(16px)',
          border: `1px solid rgba(99, 102, 241, ${mode === 'dark' ? '0.12' : '0.18'})`,
          borderRadius: 3,
        }}
      >
        <TextField
          fullWidth
          placeholder="Search by tool name or description..."
          size="small"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Search fontSize="small" sx={{ color: '#64748b' }} />
              </InputAdornment>
            ),
          }}
        />
        <Box sx={{ display: 'flex', gap: 1, width: { xs: '100%', md: 'auto' } }}>
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <Select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <MenuItem value="name">Name</MenuItem>
              <MenuItem value="rating">Rating</MenuItem>
            </Select>
          </FormControl>
        </Box>
      </Paper>

      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 3 }}>
        {categories.map((cat) => (
          <Chip
            key={cat}
            label={cat === 'all' ? 'All' : cat === 'favorites' ? 'Favorites' : cat}
            onClick={() => setSelectedCategory(cat)}
            variant={selectedCategory === cat ? 'filled' : 'outlined'}
            size="small"
            sx={selectedCategory === cat ? {
              background: 'linear-gradient(135deg, #6366f1, #a855f7)',
              color: '#fff',
              fontWeight: 600,
              borderColor: 'transparent',
            } : {
              borderColor: `rgba(99, 102, 241, ${mode === 'dark' ? '0.2' : '0.25'})`,
              color: mode === 'dark' ? '#94a3b8' : '#64748b',
              '&:hover': { borderColor: 'rgba(99, 102, 241, 0.4)', background: 'rgba(99, 102, 241, 0.06)' },
            }}
          />
        ))}
      </Box>

      <Paper
        elevation={0}
        sx={{
          p: 1.5,
          mb: 2.5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderRadius: 2,
          border: `1px solid rgba(99, 102, 241, ${mode === 'dark' ? '0.12' : '0.18'})`,
          background: mode === 'dark' ? 'rgba(18, 18, 42, 0.45)' : 'rgba(255, 255, 255, 0.7)',
        }}
      >
        <Typography variant="body2" sx={{ color: mode === 'dark' ? '#94a3b8' : '#64748b' }}>
          {loading ? 'Loading tools...' : `Showing ${filteredTools.length} of ${typeFiltered.length} projects`}
        </Typography>
        {stats.topRated && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, color: mode === 'dark' ? '#c4b5fd' : '#7c3aed' }}>
            <AutoAwesome sx={{ fontSize: 16 }} />
            <Typography variant="caption">
              Top rated: {stats.topRated.name} ({stats.topRated.rating})
            </Typography>
          </Box>
        )}
      </Paper>

      {loading ? (
        <Grid container spacing={3}>
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Grid item xs={12} sm={6} md={4} key={i}>
              <Card sx={{ height: 280, background: mode === 'dark' ? 'rgba(18,18,42,0.4)' : 'rgba(255,255,255,0.6)' }}>
                <CardContent>
                  <Skeleton variant="rectangular" width={48} height={48} sx={{ borderRadius: 2, mb: 2, bgcolor: 'rgba(99,102,241,0.08)' }} />
                  <Skeleton width="60%" height={28} sx={{ bgcolor: 'rgba(99,102,241,0.08)' }} />
                  <Skeleton width="100%" height={20} sx={{ mt: 1, bgcolor: 'rgba(99,102,241,0.06)' }} />
                  <Skeleton width="80%" height={20} sx={{ bgcolor: 'rgba(99,102,241,0.06)' }} />
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      ) : filteredTools.length > 0 ? (
        <Grid container spacing={3}>
          {filteredTools.map((tool) => (
            <Grid item xs={12} sm={6} md={4} key={tool.id}>
              <Card
                sx={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  background: mode === 'dark' ? 'rgba(18, 18, 42, 0.6)' : 'rgba(255, 255, 255, 0.75)',
                  backdropFilter: 'blur(16px)',
                  border: `1px solid rgba(99, 102, 241, ${mode === 'dark' ? '0.1' : '0.18'})`,
                  transition: 'transform 0.3s, box-shadow 0.3s, border-color 0.3s',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    borderColor: 'rgba(99, 102, 241, 0.3)',
                    boxShadow: '0 0 30px rgba(99, 102, 241, 0.15)',
                  },
                }}
              >
                <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  {tool.image_url ? (
                    <CardMedia
                      component="img"
                      sx={{ height: 44, width: 44, objectFit: 'contain', borderRadius: 1.5, backgroundColor: 'rgba(99,102,241,0.08)', p: 0.5 }}
                      src={tool.image_url}
                      alt={tool.name}
                    />
                  ) : (
                    <Box
                      sx={{
                        width: 44,
                        height: 44,
                        borderRadius: 1.5,
                        background: 'linear-gradient(135deg, #6366f1, #a855f7)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#fff',
                        fontWeight: 700,
                      }}
                    >
                      {tool.name[0]}
                    </Box>
                  )}
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <Star sx={{ fontSize: 16, color: '#fbbf24' }} />
                    <Typography variant="body2" fontWeight={600} sx={{ color: mode === 'dark' ? '#f1f5f9' : '#0f172a' }}>{tool.rating}</Typography>
                    <IconButton size="small" onClick={() => handleFavoriteToggle(tool.id)} sx={{ color: mode === 'dark' ? '#94a3b8' : '#64748b' }}>
                      {tool.is_favorite ? <Favorite fontSize="small" sx={{ color: '#f87171' }} /> : <FavoriteBorder fontSize="small" />}
                    </IconButton>
                  </Box>
                </Box>
                <CardContent sx={{ flexGrow: 1, pt: 0 }}>
                  <Typography variant="h6" gutterBottom noWrap sx={{ color: mode === 'dark' ? '#f1f5f9' : '#0f172a' }}>{tool.name}</Typography>
                  <Typography
                    variant="body2"
                    sx={{
                      mb: 2,
                      color: mode === 'dark' ? '#94a3b8' : '#64748b',
                      display: '-webkit-box',
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {tool.description}
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {tool.categories.slice(0, 3).map((c) => (
                      <Chip
                        key={c}
                        size="small"
                        label={c}
                        variant="outlined"
                        sx={{ 
                          borderColor: `rgba(99,102,241,${mode === 'dark' ? '0.2' : '0.25'})`, 
                          color: mode === 'dark' ? '#94a3b8' : '#64748b', 
                          fontSize: '0.7rem' 
                        }}
                      />
                    ))}
                  </Box>
                </CardContent>
                <CardActions sx={{ px: 2, pb: 2, pt: 0, justifyContent: 'space-between' }}>
                  <Button size="small" onClick={() => { setSelectedTool(tool); setToolInfoDialogOpen(true); }} sx={{ color: mode === 'dark' ? '#818cf8' : '#4f46e5' }}>
                    Details
                  </Button>
                  <Button size="small" variant="contained" onClick={() => navigate(resolveToolRoute(tool.link))}>
                    Open
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      ) : (
        <Box sx={{ textAlign: 'center', py: 10 }}>
          <FilterList sx={{ fontSize: 48, mb: 2 }} className="pulse-icon" style={{ color: '#6366f1' }} />
          <Typography variant="h6" sx={{ color: mode === 'dark' ? '#94a3b8' : '#64748b' }}>No tools match your filters</Typography>
          <Button variant="outlined" sx={{ mt: 2 }} onClick={() => { setSearchQuery(''); setSelectedCategory('all'); }}>
            Reset filters
          </Button>
        </Box>
      )}

      {selectedTool && (
        <Dialog open={toolInfoDialogOpen} onClose={() => setToolInfoDialogOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle sx={{ pb: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Typography variant="h6" fontWeight={600} sx={{ color: mode === 'dark' ? '#f1f5f9' : '#0f172a' }}>{selectedTool.name}</Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Star sx={{ fontSize: 16, color: '#fbbf24' }} />
                <Typography variant="body2" fontWeight={600} sx={{ color: mode === 'dark' ? '#f1f5f9' : '#0f172a' }}>{selectedTool.rating}</Typography>
              </Box>
            </Box>
          </DialogTitle>
          <DialogContent>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 2 }}>
              {selectedTool.categories.map((c) => (
                <Chip key={c} size="small" label={c} variant="outlined" sx={{ borderColor: `rgba(99,102,241,${mode === 'dark' ? '0.2' : '0.25'})`, color: mode === 'dark' ? '#94a3b8' : '#64748b' }} />
              ))}
            </Box>
            <Typography variant="body2" sx={{ mb: 3, color: mode === 'dark' ? '#94a3b8' : '#64748b' }}>
              {selectedTool.description}
            </Typography>
            {selectedTool.features.length > 0 && (
              <>
                <Typography variant="subtitle2" fontWeight={600} gutterBottom sx={{ color: mode === 'dark' ? '#f1f5f9' : '#0f172a' }}>Key Features</Typography>
                <Box component="ul" sx={{ pl: 2, m: 0 }}>
                  {selectedTool.features.map((f, i) => (
                    <Typography component="li" variant="body2" key={i} sx={{ mb: 0.5, color: mode === 'dark' ? '#94a3b8' : '#64748b' }}>{f}</Typography>
                  ))}
                </Box>
              </>
            )}
          </DialogContent>
          <MuiDialogActions>
            <Button onClick={() => setToolInfoDialogOpen(false)} sx={{ color: mode === 'dark' ? '#94a3b8' : '#64748b' }}>Close</Button>
            <Button
              variant="contained"
              onClick={() => {
                setToolInfoDialogOpen(false);
                navigate(resolveToolRoute(selectedTool.link));
              }}
            >
              Open Tool
            </Button>
          </MuiDialogActions>
        </Dialog>
      )}
    </ThemedLayout>
  );
};

export default Dashboard;
