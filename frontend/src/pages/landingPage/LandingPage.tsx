import React, { useState, useEffect, useMemo } from 'react';
import {
  AppBar,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Container,
  CssBaseline,
  Divider,
  Grid,
  IconButton,
  ThemeProvider,
  Toolbar,
  Typography,
  useMediaQuery,
  Avatar,
  Zoom,
  Fade
} from '@mui/material';
import {
  Menu as MenuIcon,
  LightMode,
  DarkMode,
  AutoAwesome,
  Psychology,
  BarChart,
  Code,
  ChatBubble,
  InsertPhoto,
  SentimentVerySatisfied,
  ArrowForward
} from '@mui/icons-material';
import { useNavigate } from "react-router-dom";
import { createAppTheme } from '../../themes/CustomTheme';
import { CARD_BUTTON ,FOOTER_HEADING,FOOTER_SUBHEADING,LANDING_PAGE_HEADING, LANDING_PAGE_SUBHEADING } from '../../constants/CardMessages';
// Define theme options type
type ThemeMode = 'light' | 'dark';

// Define types for our components
interface ToolCardProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  index: number;
}

interface FeatureProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  index: number;
}

interface TestimonialProps {
  quote: string;
  author: string;
  role: string;
  avatarUrl?: string;
  index: number;
}

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const prefersDarkMode = useMediaQuery('(prefers-color-scheme: dark)');
  const [mode, setMode] = useState<ThemeMode>(prefersDarkMode ? 'dark' : 'light');
  const [scrolled, setScrolled] = useState(false);
  const theme = useMemo(() => createAppTheme(mode), [mode]);
  
  // Track scrolling for animation effects
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Toggle theme
  const toggleTheme = () => {
    setMode((prevMode) => (prevMode === 'light' ? 'dark' : 'light'));
  };

  const handleSignIn = () => {
    navigate("/login")
  }

  // Tools data
  const toolsData = [
    {
      title: 'AI Text Generator',
      description: 'Create high-quality content with our advanced language model.',
      icon: <ChatBubble fontSize="large" color="primary" />,
    },
    {
      title: 'Image Creator',
      description: 'Generate stunning images from text descriptions.',
      icon: <InsertPhoto fontSize="large" color="primary" />,
    },
    {
      title: 'Code Assistant',
      description: 'Get help with coding tasks and problems.',
      icon: <Code fontSize="large" color="primary" />,
    },
    {
      title: 'Data Analyzer',
      description: 'Extract insights from your data with AI-powered analytics.',
      icon: <BarChart fontSize="large" color="primary" />,
    },
    {
      title: 'AI Chatbot',
      description: 'Build custom chatbots for your business needs.',
      icon: <SentimentVerySatisfied fontSize="large" color="primary" />,
    },
    {
      title: 'Research Assistant',
      description: 'Accelerate your research with AI summarization and insights.',
      icon: <Psychology fontSize="large" color="primary" />,
    },
  ];

  // Features data
  const featuresData = [
    {
      title: 'Cutting-Edge AI',
      description: 'Powered by the latest AI models for superior performance.',
      icon: <AutoAwesome fontSize="large" color="secondary" />,
    },
    {
      title: 'Easy Integration',
      description: 'Simple API access and SDKs for all major platforms.',
      icon: <Code fontSize="large" color="secondary" />,
    },
    {
      title: 'Advanced Analytics',
      description: 'Track usage and performance with detailed analytics.',
      icon: <BarChart fontSize="large" color="secondary" />,
    },
    {
      title: 'Continuous Learning',
      description: 'Our models improve over time with your feedback.',
      icon: <Psychology fontSize="large" color="secondary" />,
    },
  ];

  // Testimonials data
  const testimonialsData = [
    {
      quote: "AIQuarium has transformed how we create content. It's like having an extra team member.",
      author: "Sarah Johnson",
      role: "Marketing Director",
      avatarUrl: "/api/placeholder/40/40",
    },
    {
      quote: "The code assistant saved me countless hours debugging. It's now an essential part of my workflow.",
      author: "David Chen",
      role: "Senior Developer",
      avatarUrl: "/api/placeholder/40/40",
    },
    {
      quote: "We've seen a 40% increase in customer engagement since implementing AIQuarium's chatbot.",
      author: "Michael Rodriguez",
      role: "Customer Success Manager",
      avatarUrl: "/api/placeholder/40/40",
    },
  ];

  // Tool Card Component
  const ToolCard: React.FC<ToolCardProps> = ({ title, description, icon, index }) => {
  // const theme = useTheme();
    
    return (
      <Zoom in={true} style={{ transitionDelay: `${100 * index}ms` }}>
        <Card 
          sx={{ 
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            transition: 'transform 0.3s ease-in-out, box-shadow 0.3s ease-in-out',
            '&:hover': {
              transform: 'translateY(-8px)',
              boxShadow: theme.shadows[10],
            }
          }}
        >
          <CardContent sx={{ flexGrow: 1 }}>
            <Box 
              sx={{ 
                display: 'flex',
                justifyContent: 'center',
                mb: 2,
                p: 2,
                borderRadius: '50%',
                width: 64,
                height: 64,
                backgroundColor: theme.palette.mode === 'light' ? 'rgba(37, 99, 235, 0.1)' : 'rgba(96, 165, 250, 0.1)',
                alignItems: 'center',
              }}
            >
              {icon}
            </Box>
            <Typography variant="h5" component="h3" gutterBottom>
              {title}
            </Typography>
            <Typography variant="body1" color="text.secondary">
              {description}
            </Typography>
          </CardContent>
          <CardActions>
            <Button size="medium" endIcon={<ArrowForward />}>Try Now</Button>
          </CardActions>
        </Card>
      </Zoom>
    );
  };
  // Feature Component
  const Feature: React.FC<FeatureProps> = ({ title, description, icon, index }) => {
    return (
      <Fade in={true} style={{ transitionDelay: `${100 * index}ms` }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', px: 2 }}>
          <Box 
            sx={{ 
              mb: 2,
              p: 2,
              borderRadius: '50%',
              width: 80,
              height: 80,
              backgroundColor: theme.palette.mode === 'light' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(52, 211, 153, 0.1)',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            {icon}
          </Box>
          <Typography variant="h5" component="h3" gutterBottom>
            {title}
          </Typography>
          <Typography variant="body1" color="text.secondary">
            {description}
          </Typography>
        </Box>
      </Fade>
    );
  };

  // Testimonial Component
  const Testimonial: React.FC<TestimonialProps> = ({ quote, author, role, avatarUrl, index }) => {
    return (
      <Fade in={true} style={{ transitionDelay: `${100 * index}ms` }}>
        <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          <CardContent sx={{ flexGrow: 1 }}>
            <Typography variant="body1" paragraph sx={{ fontStyle: 'italic', mb: 2 }}>
              "{quote}"
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', mt: 2 }}>
              <Avatar src={avatarUrl} alt={author} sx={{ mr: 2 }} />
              <Box>
                <Typography variant="subtitle1" component="p" fontWeight={600}>
                  {author}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {role}
                </Typography>
              </Box>
            </Box>
          </CardContent>
        </Card>
      </Fade>
    );
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppBar 
        position="fixed" 
        color="default" 
        elevation={scrolled ? 4 : 0} 
        sx={{
          backdropFilter: 'blur(8px)',
          backgroundColor: scrolled 
            ? theme.palette.mode === 'light' ? 'rgba(255, 255, 255, 0.8)' : 'rgba(15, 23, 42, 0.8)' 
            : theme.palette.mode === 'light' ? 'rgba(255, 255, 255, 0.9)' : 'rgba(15, 23, 42, 0.9)',
          transition: 'all 0.3s',
        }}
      >
        <Toolbar>
          <Typography
            variant="h6"
            component="div"
            sx={{ 
              flexGrow: 1,
              display: 'flex',
              alignItems: 'center',
              fontWeight: 700,
              letterSpacing: '0.5px'
            }}
          >
            <AutoAwesome sx={{ mr: 1 }} />
            AIQuarium 
          </Typography>
          <Box sx={{ display: { xs: 'none', md: 'flex' }, gap: 2 }}>
            <Button color="inherit">Tools</Button>
            <Button color="inherit">About</Button>
            <Button color="inherit">Pricing</Button>
            <Button color="inherit">Contact</Button>
            <Button variant="contained" color="primary" onClick={handleSignIn}>{CARD_BUTTON.SIGN_IN}</Button>
          </Box>
          <IconButton
            size="large"
            edge="start"
            color="inherit"
            aria-label="menu"
            sx={{ ml: 2, display: { xs: 'flex', md: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          <IconButton sx={{ ml: 1 }} onClick={toggleTheme} color="inherit">
            {theme.palette.mode === 'dark' ? <LightMode /> : <DarkMode />}
          </IconButton>
        </Toolbar>
      </AppBar>

      {/* Hero Section */}
      <Box
        sx={{
          position: 'relative',
          pt: 12,
          pb: 8,
          backgroundImage: theme.palette.mode === 'light' 
            ? 'radial-gradient(circle at 50% 50%, rgba(37, 99, 235, 0.1), rgba(255, 255, 255, 0) 70%)'
            : 'radial-gradient(circle at 50% 50%, rgba(96, 165, 250, 0.05), rgba(15, 23, 42, 0) 70%)',
        }}
      >
        <Container maxWidth="lg">
          <Grid container spacing={4} alignItems="center">
            <Grid item xs={12} md={6}>
              <Fade in={true}>
                <Box sx={{ textAlign: { xs: 'center', md: 'left' } }}>
                  <Typography
                    component="h1"
                    variant="h2"
                    sx={{
                      fontWeight: 800,
                      mb: 2,
                      background: theme.palette.mode === 'light' 
                        ? 'linear-gradient(90deg, #2563eb 0%, #10b981 100%)' 
                        : 'linear-gradient(90deg, #60a5fa 0%, #34d399 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    }}
                  >
                    Unleash the Power of AI
                  </Typography>
                  <Typography
                    variant="h5"
                    color="text.secondary"
                    paragraph
                    sx={{ mb: 4 }}
                  >
                    A comprehensive suite of AI tools to supercharge your productivity and creativity
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 2, justifyContent: { xs: 'center', md: 'flex-start' } }}>
                    <Button
                      variant="contained"
                      size="large"
                      color="primary"
                      sx={{ 
                        px: 4,
                        py: 1.5,
                        fontSize: '1.1rem',
                        fontWeight: 600
                      }}
                    >
                      Get Started
                    </Button>
                    <Button
                      variant="outlined"
                      size="large"
                      sx={{ 
                        px: 4,
                        py: 1.5,
                        fontSize: '1.1rem',
                      }}
                    >
                      Learn More
                    </Button>
                  </Box>
                </Box>
              </Fade>
            </Grid>
            <Grid item xs={12} md={6}>
              <Fade in={true} style={{ transitionDelay: '300ms' }}>
                <Box 
                  component="img"
                  src="/LandingPage.png"
                  alt="AI Tools Illustration"
                  sx={{
                    width: '100%',
                    height: 'auto',
                    borderRadius: 4,
                    boxShadow: theme.shadows[5],
                  }}
                />
              </Fade>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Tools Showcase Section */}
      <Box sx={{ py: 10, backgroundColor: theme.palette.background.default }}>
        <Container maxWidth="lg">
          <Typography
            component="h2"
            variant="h3"
            align="center"
            sx={{ mb: 2 }}
          >
            {LANDING_PAGE_HEADING.HEADING1}
          </Typography>
          <Typography
            variant="h6"
            align="center"
            color="text.secondary"
            paragraph
            sx={{ mb: 6, maxWidth: 700, mx: 'auto' }}
          >
            {LANDING_PAGE_SUBHEADING.SUBHEADING1}
          </Typography>
          <Grid container spacing={4}>
            {toolsData.map((tool, index) => (
              <Grid item key={tool.title} xs={12} sm={6} md={4}>
                <ToolCard
                  title={tool.title}
                  description={tool.description}
                  icon={tool.icon}
                  index={index}
                />
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* Why Choose Us Section */}
      <Box 
        sx={{ 
          py: 10, 
          backgroundColor: theme.palette.mode === 'light' ? 'rgba(37, 99, 235, 0.03)' : 'rgba(30, 41, 59, 1)' 
        }}
      >
        <Container maxWidth="lg">
          <Typography
            component="h2"
            variant="h3"
            align="center"
            sx={{ mb: 2 }}
          >
            {LANDING_PAGE_HEADING.HEADING2}
          </Typography>
          <Typography
            variant="h6"
            align="center"
            color="text.secondary"
            paragraph
            sx={{ mb: 6, maxWidth: 700, mx: 'auto' }}
          >
            {LANDING_PAGE_SUBHEADING.SUBHEADING2}
          </Typography>
          <Grid container spacing={4} justifyContent="center">
            {featuresData.map((feature, index) => (
              <Grid item key={feature.title} xs={12} sm={6} md={3}>
                <Feature
                  title={feature.title}
                  description={feature.description}
                  icon={feature.icon}
                  index={index}
                />
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* Testimonials Section */}
      <Box sx={{ py: 10, backgroundColor: theme.palette.background.default }}>
        <Container maxWidth="lg">
          <Typography
            component="h2"
            variant="h3"
            align="center"
            sx={{ mb: 2 }}
          >
            {LANDING_PAGE_HEADING.HEADING3}
          </Typography>
          <Typography
            variant="h6"
            align="center"
            color="text.secondary"
            paragraph
            sx={{ mb: 6, maxWidth: 700, mx: 'auto' }}
          >
            {LANDING_PAGE_SUBHEADING.SUBHEADING3}
          </Typography>
          <Grid container spacing={4}>
            {testimonialsData.map((testimonial, index) => (
              <Grid item key={index} xs={12} md={4}>
                <Testimonial
                  quote={testimonial.quote}
                  author={testimonial.author}
                  role={testimonial.role}
                  avatarUrl={testimonial.avatarUrl}
                  index={index}
                />
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* CTA Section */}
      <Box 
        sx={{ 
          py: 10, 
          backgroundColor: theme.palette.mode === 'light' ? 'primary.main' : 'rgba(11, 23, 51, 0.9)',
          color: '#fff'
        }}
      >
        <Container maxWidth="md">
          <Grid container spacing={4} alignItems="center" justifyContent="center">
            <Grid item xs={12} textAlign="center">
              <Typography component="h2" variant="h3" gutterBottom>
                {LANDING_PAGE_HEADING.HEADING4}
              </Typography>
              <Typography variant="h6" paragraph sx={{ mb: 4, opacity: 0.9 }}>
                {LANDING_PAGE_SUBHEADING.SUBHEADING4}
              </Typography>
              <Button
                variant="contained"
                size="large"
                sx={{ 
                  backgroundColor: '#fff', 
                  color: 'primary.main',
                  px: 4,
                  py: 1.5,
                  fontSize: '1.1rem',
                  '&:hover': {
                    backgroundColor: 'rgba(255, 255, 255, 0.9)',
                  }
                }}
              >
                {CARD_BUTTON.GET_STARTED}
              </Button>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Footer */}
      <Box 
        sx={{ 
          py: 5, 
          backgroundColor: theme.palette.mode === 'light' ? 'rgba(248, 250, 252, 1)' : 'rgba(15, 23, 42, 1)' 
        }}
      >
        <Container>
          <Grid container spacing={4}>
            <Grid item xs={12} md={4}>
              <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
                <AutoAwesome sx={{ mr: 1 }} />
                {FOOTER_HEADING.AIQUARIUM}
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
               {FOOTER_SUBHEADING.AIQUARIUM_SUBHEADING}
              </Typography>
            </Grid>
            <Grid item xs={6} md={2}>
              <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                {FOOTER_HEADING.PRODUCTS}
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                {FOOTER_SUBHEADING.AI_TEXT_GENERATOR}<br />
                {FOOTER_SUBHEADING.IMAGE_CREATOR}<br />
                {FOOTER_SUBHEADING.CODE_ASSISTANT}<br />
                {FOOTER_SUBHEADING.DATA_ANALYZER}
              </Typography>
            </Grid>
            <Grid item xs={6} md={2}>
              <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                {FOOTER_HEADING.COMPANY}
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                {FOOTER_SUBHEADING.ABOUT_US}<br />
                {FOOTER_SUBHEADING.CAREERS}<br />
                {FOOTER_SUBHEADING.BLOG}<br />
                {FOOTER_SUBHEADING.CONTACT}
              </Typography>
            </Grid>
            <Grid item xs={6} md={2}>
              <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                {FOOTER_HEADING.RESOURCE}
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                {FOOTER_SUBHEADING.DOCUMENTATION}<br />
                {FOOTER_SUBHEADING.API_REFERENCE}<br />
                {FOOTER_SUBHEADING.TUTORIAL}<br />
                {FOOTER_SUBHEADING.SUPPORT}
              </Typography>
            </Grid>
            <Grid item xs={6} md={2}>
              <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                {FOOTER_HEADING.LEGAL}
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                {FOOTER_SUBHEADING.PRIVACY_POLICY}<br />
                {FOOTER_SUBHEADING.TERMS_OF_SERVICE}<br />
                {FOOTER_SUBHEADING.COOKIE_POLICY}<br />
              </Typography>
            </Grid>
          </Grid>
          <Divider sx={{ my: 3 }} />
          <Typography variant="body2" color="text.secondary" align="center">
            © {new Date().getFullYear()} {FOOTER_SUBHEADING.ALL_RIGHTS_RESERVED}
          </Typography>
        </Container>
      </Box>
    </ThemeProvider>
  );
};

export default LandingPage;