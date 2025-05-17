import {
  Box,
  CssBaseline,
  ThemeProvider,
  useMediaQuery,
  Typography,
  Container,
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
  DialogActions,
  InputAdornment
} from "@mui/material";
import React, { useEffect, useMemo, useState } from "react";
import HeaderBar from "../../components/header/Header";
import { createAppTheme } from "../../themes/CustomTheme";
import { useNavigate } from "react-router-dom";
import axiosService, { getBaseURL } from "../../helpers/axios";

type ThemeMode = 'light' | 'dark';

interface AITool {
  id: string;
  name: string;
  description: string;
  categories: string[];
  rating: number;
  image_url: string;
  link: string;
  features: string[];
  isFavorite: boolean;
}

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const prefersDarkMode = useMediaQuery('(prefers-color-scheme: dark)');
  const [mode, setMode] = useState<ThemeMode>(prefersDarkMode ? 'dark' : 'light');
  const theme = useMemo(() => createAppTheme(mode), [mode]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('name');
  const [filterDialogOpen, setFilterDialogOpen] = useState<boolean>(false);
  const [toolInfoDialogOpen, setToolInfoDialogOpen] = useState<boolean>(false);
  const [selectedTool, setSelectedTool] = useState<AITool | null>(null);
  const [aiTools, setAiTools] = useState<AITool[]>([]);
  // const [loading, setLoading] = useState<boolean>(true);
  // const [error, setError] = useState<string|null>(null);

  useEffect(() => {
    axiosService
      .get<AITool[]>(`${getBaseURL()}/ai/models/`)
      .then(resp => {
        setAiTools(resp.data);
        // setLoading(false)
      })
      .catch(err => {
        console.error(err);
        // setError('Failed to load AI tools.');
        // setLoading(false);
      });
  }, []);

  const toggleTheme = () => {
    setMode((prevMode) => (prevMode === 'light' ? 'dark' : 'light'));
  };

  const handleBackToHome = () => {
    navigate("/dashboard");
  };

  const handleFavoriteToggle = (id: string) => {
    setAiTools(prevTools => 
      prevTools.map(tool => 
        tool.id === id ? { ...tool, isFavorite: !tool.isFavorite } : tool
      )
    );
  };

  const handleOpenToolInfo = (tool: AITool) => {
    setSelectedTool(tool);
    setToolInfoDialogOpen(true);
  };

  const handleCloseToolInfo = () => {
    setToolInfoDialogOpen(false);
  };

  const handleFilterDialogOpen = () => {
    setFilterDialogOpen(true);
  };

  const handleFilterDialogClose = () => {
    setFilterDialogOpen(false);
  };

  const handleCategorySelect = (category: string) => {
    setSelectedCategory(category);
    handleFilterDialogClose();
  };

  const filteredTools = aiTools.filter(tool => {
    // Apply search filter
    const matchesSearch = tool.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         tool.description.toLowerCase().includes(searchQuery.toLowerCase());

    // Apply category filter
    const normalize = (str: string) =>
      str.toLowerCase().replace(/[-_\s]/g, '');

    const matchesCategory =
      selectedCategory === 'all' ||
      (selectedCategory === 'favorites' && tool.isFavorite) ||
      tool.categories.some(cat => normalize(cat).includes(normalize(selectedCategory)));

      return matchesSearch && matchesCategory;
      }).sort((a, b) => {
        if (sortBy === 'name') {
          return a.name.localeCompare(b.name);
        } else if (sortBy === 'rating') {
          return b.rating - a.rating;
        }
        return 0;
      });

    // Animation for cards (subtle scale effect on hover)
    const cardHoverStyle = {
      transition: 'transform 0.3s ease, box-shadow 0.3s ease',
      '&:hover': {
        transform: 'translateY(-4px)',
        boxShadow: theme.shadows[8],
      }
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
        
        <Container maxWidth="lg" sx={{ mt: 4, mb: 8, flexGrow: 1 }}>
          {/* Page Title */}
          <Box sx={{ mb: 4, textAlign: 'center' }}>
            <Typography variant="h3" component="h1" gutterBottom fontWeight="bold">
              AI Tools Directory
            </Typography>
            <Typography variant="h6" color="text.secondary" sx={{ mb: 4 }}>
              Discover and explore the best AI-powered tools for your needs
            </Typography>
          </Box>

          {/* Search & Filter Bar */}
          <Paper 
            elevation={2}
            sx={{
              p: 2,
              mb: 4,
              display: 'flex',
              flexDirection: { xs: 'column', md: 'row' },
              alignItems: 'center',
              gap: 2,
              borderRadius: 2
            }}
          >
            <TextField
              fullWidth
              placeholder="Search AI tools..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              sx={{ flexGrow: 1 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    🔍
                  </InputAdornment>
                ),
              }}
            />
            
            <Box sx={{ display: 'flex', gap: 2 }}>
              <Button 
                variant="outlined"
                onClick={handleFilterDialogOpen}
                sx={{ whiteSpace: 'nowrap' }}
              >
                {selectedCategory === 'all' ? 'All Categories' : selectedCategory.charAt(0).toUpperCase() + selectedCategory.slice(1)}
              </Button>
              
              <FormControl sx={{ minWidth: 120 }}>
                <Select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  displayEmpty
                  size="small"
                >
                  <MenuItem value="name">Name</MenuItem>
                  <MenuItem value="rating">Rating</MenuItem>
                </Select>
              </FormControl>
            </Box>
          </Paper>

          {/* Category Quick Filters */}
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 4, justifyContent: 'center' }}>
            <Chip 
              label="All" 
              onClick={() => handleCategorySelect('all')}
              color={selectedCategory === 'all' ? 'primary' : 'default'}
              variant={selectedCategory === 'all' ? 'filled' : 'outlined'}
            />
            <Chip 
              label="Favorites" 
              onClick={() => handleCategorySelect('favorites')}
              color={selectedCategory === 'favorites' ? 'primary' : 'default'}
              variant={selectedCategory === 'favorites' ? 'filled' : 'outlined'}
            />
            <Chip 
              label="Chat" 
              onClick={() => handleCategorySelect('chat')}
              color={selectedCategory === 'chat' ? 'primary' : 'default'}
              variant={selectedCategory === 'chat' ? 'filled' : 'outlined'}
            />
            <Chip 
              label="Text" 
              onClick={() => handleCategorySelect('text')}
              color={selectedCategory === 'text' ? 'primary' : 'default'}
              variant={selectedCategory === 'text' ? 'filled' : 'outlined'}
            />
            <Chip 
              label="Image" 
              onClick={() => handleCategorySelect('image')}
              color={selectedCategory === 'image' ? 'primary' : 'default'}
              variant={selectedCategory === 'image' ? 'filled' : 'outlined'}
            />
            <Chip 
              label="Code" 
              onClick={() => handleCategorySelect('code')}
              color={selectedCategory === 'code' ? 'primary' : 'default'}
              variant={selectedCategory === 'code' ? 'filled' : 'outlined'}
            />
            <Chip 
              label="Audio" 
              onClick={() => handleCategorySelect('audio')}
              color={selectedCategory === 'audio' ? 'primary' : 'default'}
              variant={selectedCategory === 'audio' ? 'filled' : 'outlined'}
            />
          </Box>

          {/* Results Count */}
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Showing {filteredTools.length} tools
          </Typography>

          {/* AI Tools Grid */}
          {filteredTools.length > 0 ? (
            <Grid container spacing={3}>
              {filteredTools.map((tool) => (
                <Grid item xs={16} sm={8} md={6} lg={4} key={tool.id}>
                  <Card sx={{ ...cardHoverStyle, height: '100%', display: 'flex', flexDirection: 'column', borderRadius: 2 }}>
                    <Box sx={{ 
                      p: 2, 
                      display: 'flex', 
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}>
                    <CardMedia
                      component="img"
                      sx={{
                        height: 50,
                        width: 50,
                        objectFit: 'contain', 
                        borderRadius: 1,
                        backgroundColor: '#f5f5f5', 
                        padding: 1 
                      }}
                      src={tool.image_url}
                      alt={tool.name}
                    />
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', mr: 1 }}>
                          ⭐ {tool.rating}
                        </Typography>
                        <IconButton 
                          size="small" 
                          onClick={() => handleFavoriteToggle(tool.id)}
                          color={tool.isFavorite ? 'primary' : 'default'}
                        >
                          {tool.isFavorite ? "❤️" : "🤍"}
                        </IconButton>
                      </Box>
                    </Box>
                    <CardContent sx={{ flexGrow: 1, pt: 0 }}>
                      <Typography variant="h6" component="div" gutterBottom noWrap>
                        {tool.name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ 
                        mb: 2,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        display: '-webkit-box',
                        WebkitLineClamp: 3,
                        WebkitBoxOrient: 'vertical',
                        height: '4.5em'
                      }}>
                        {tool.description}
                      </Typography>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                        {tool.categories.map((category) => (
                          <Chip 
                            key={category}
                            size="small"
                            label={category}
                            variant="outlined"
                            sx={{ mr: 0.5, mb: 0.5 }}
                          />
                        ))}
                      </Box>
                    </CardContent>
                    <CardActions sx={{ justifyContent: 'space-between', p: 2, pt: 0 }}>
                      <Button 
                        size="small" 
                        onClick={() => handleOpenToolInfo(tool)}
                      >
                        Details
                      </Button>
                      <Button 
                        size="small" 
                        variant="contained" 
                        href={tool.link}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Open
                      </Button>
                    </CardActions>
                  </Card>
                </Grid>
              ))}
            </Grid>
          ) : (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <Typography variant="h6" color="text.secondary">
                No tools match your search criteria
              </Typography>
              <Button 
                variant="outlined" 
                sx={{ mt: 2 }}
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
              >
                Clear filters
              </Button>
            </Box>
          )}
        </Container>

        {/* Filter Dialog */}
        <Dialog open={filterDialogOpen} onClose={handleFilterDialogClose}>
          <DialogTitle>Filter AI Tools</DialogTitle>
          <DialogContent>
            <Typography variant="subtitle2" gutterBottom>Categories</Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, minWidth: 250 }}>
              <Button
                variant={selectedCategory === 'all' ? 'contained' : 'outlined'}
                onClick={() => handleCategorySelect('all')}
                fullWidth
                sx={{ justifyContent: 'flex-start' }}
              >
                All Categories
              </Button>
              <Button
                variant={selectedCategory === 'favorites' ? 'contained' : 'outlined'}
                onClick={() => handleCategorySelect('favorites')}
                fullWidth
                sx={{ justifyContent: 'flex-start' }}
              >
                Favorites
              </Button>
              <Button
                variant={selectedCategory === 'chat' ? 'contained' : 'outlined'}
                onClick={() => handleCategorySelect('chat')}
                fullWidth
                sx={{ justifyContent: 'flex-start' }}
              >
                Chat
              </Button>
              <Button
                variant={selectedCategory === 'text' ? 'contained' : 'outlined'}
                onClick={() => handleCategorySelect('text')}
                fullWidth
                sx={{ justifyContent: 'flex-start' }}
              >
                Text
              </Button>
              <Button
                variant={selectedCategory === 'image' ? 'contained' : 'outlined'}
                onClick={() => handleCategorySelect('image')}
                fullWidth
                sx={{ justifyContent: 'flex-start' }}
              >
                Image
              </Button>
              <Button
                variant={selectedCategory === 'code' ? 'contained' : 'outlined'}
                onClick={() => handleCategorySelect('code')}
                fullWidth
                sx={{ justifyContent: 'flex-start' }}
              >
                Code
              </Button>
              <Button
                variant={selectedCategory === 'audio' ? 'contained' : 'outlined'}
                onClick={() => handleCategorySelect('audio')}
                fullWidth
                sx={{ justifyContent: 'flex-start' }}
              >
                Audio
              </Button>
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleFilterDialogClose}>Close</Button>
          </DialogActions>
        </Dialog>

        {/* Tool Info Dialog */}
        {selectedTool && (
          <Dialog 
            open={toolInfoDialogOpen} 
            onClose={handleCloseToolInfo}
            maxWidth="sm"
            fullWidth
          >
            <DialogTitle sx={{ pb: 0 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Typography variant="h6">{selectedTool.name}</Typography>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', mr: 1 }}>
                    ⭐ {selectedTool.rating}
                  </Typography>
                  <IconButton 
                    size="small" 
                    onClick={() => handleFavoriteToggle(selectedTool.id)}
                    color={selectedTool.isFavorite ? 'primary' : 'default'}
                  >
                    {selectedTool.isFavorite ? "❤️" : "🤍"}
                  </IconButton>
                </Box>
              </Box>
            </DialogTitle>
            <DialogContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <CardMedia
                  component="img"
                  sx={{ 
                    height: 80, 
                    width: 80, 
                    objectFit: 'contain',
                    borderRadius: 1,
                    mr: 2
                  }}
                  image={selectedTool.image_url}
                  alt={selectedTool.name}
                />
                <Box>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 1 }}>
                    {selectedTool.categories.map((category) => (
                      <Chip 
                        key={category}
                        size="small"
                        label={category}
                        variant="outlined"
                      />
                    ))}
                  </Box>
                  <Typography variant="body2" color="text.secondary">
                    {selectedTool.description}
                  </Typography>
                </Box>
              </Box>
              
              <Typography variant="subtitle1" sx={{ mt: 3, mb: 1 }}>Key Features</Typography>
              <Box component="ul" sx={{ pl: 2 }}>
                {selectedTool.features.map((feature, index) => (
                  <Typography component="li" variant="body2" key={index} sx={{ mb: 0.5 }}>
                    {feature}
                  </Typography>
                ))}
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={handleCloseToolInfo}>Close</Button>
              <Button 
                variant="contained" 
                href={selectedTool.link}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open Tool
              </Button>
            </DialogActions>
          </Dialog>
        )}
      </Box>
    </ThemeProvider>
  );
};

export default LandingPage;