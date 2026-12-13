import React, { useRef, useEffect, useState, useMemo, type ReactNode } from 'react';
import {
  AppBar,
  Box,
  Button,
  Container,
  Grid,
  Toolbar,
  Typography,
  IconButton,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { AutoAwesome, ArrowForward, LightMode, DarkMode } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { CARD_BUTTON, FOOTER_SUBHEADING } from '../../constants/CardMessages';
import { useThemeMode } from '../../context/ThemeContext';

/* ── Scroll-triggered fade ── */
function FadeIn({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [v, setV] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setV(true); io.disconnect(); } },
      { threshold: 0.1 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Box ref={ref} sx={{ opacity: v ? 1 : 0, transform: v ? 'none' : 'translateY(20px)', transition: `opacity 0.6s ease ${delay}ms, transform 0.6s ease ${delay}ms`, willChange: 'opacity, transform' }}>
      {children}
    </Box>
  );
}

/* ── Typing animation (fixed height to prevent layout shift) ── */
const phrases = ['text summarization', 'blog generation', 'LLM-powered chat', 'AI agents', 'LangChain workflows', 'computer vision', 'ML pipelines'];
const longestPhrase = phrases.reduce((a, b) => a.length > b.length ? a : b);

function TypingText() {
  const [idx, setIdx] = useState(0);
  const [ch, setCh] = useState(0);
  const [del, setDel] = useState(false);
  const p = phrases[idx];
  useEffect(() => {
    const t = setTimeout(() => {
      if (!del && ch < p.length) setCh(c => c + 1);
      else if (!del) setTimeout(() => setDel(true), 1600);
      else if (ch > 0) setCh(c => c - 1);
      else { setDel(false); setIdx(i => (i + 1) % phrases.length); }
    }, del ? 25 : 55);
    return () => clearTimeout(t);
  }, [ch, del, p]);
  return (
    <span style={{ display: 'inline-block', position: 'relative' }}>
      {/* Invisible text to reserve max width and prevent layout shift */}
      <span style={{ visibility: 'hidden' }}>{longestPhrase}</span>
      <span style={{ position: 'absolute', left: 0, top: 0, color: '#a855f7', whiteSpace: 'nowrap' }}>
        {p.slice(0, ch)}
        <span style={{ display: 'inline-block', width: 2, height: '0.85em', background: '#a855f7', marginLeft: 1, verticalAlign: 'baseline', animation: 'blink 1s step-end infinite' }} />
      </span>
      <style>{`@keyframes blink { 50% { opacity: 0 } }`}</style>
    </span>
  );
}

/* ── Cycling terminal ── */
type TLine = { type: 'comment' | 'cmd' | 'output' | 'empty'; text?: string };
const terminalSnippets: TLine[][] = [
  [
    { type: 'comment', text: '# summarize text with Groq' },
    { type: 'cmd', text: 'from langchain_groq import ChatGroq' },
    { type: 'cmd', text: 'llm = ChatGroq(model="llama-3.3-70b-versatile")' },
    { type: 'cmd', text: 'llm.invoke("Summarize: ...")' },
    { type: 'output', text: '✓ 847 tokens · 0.3s' },
  ],
  [
    { type: 'comment', text: '# generate a blog post' },
    { type: 'cmd', text: 'from ai_modules.blog import generate' },
    { type: 'cmd', text: 'post = generate(topic="RAG pipelines", tone="technical")' },
    { type: 'output', text: '✓ 1,204 words generated' },
  ],
  [
    { type: 'comment', text: '# multi-turn chat' },
    { type: 'cmd', text: 'chat = GroqChat(model="qwen-2.5-72b")' },
    { type: 'cmd', text: 'chat.send("Explain attention mechanisms")' },
    { type: 'output', text: '✓ streaming 512 tokens...' },
  ],
  [
    { type: 'comment', text: '# generate install script' },
    { type: 'cmd', text: 'from script_gen import build' },
    { type: 'cmd', text: 'build(os="ubuntu-24", pkgs=["docker","nginx"])' },
    { type: 'output', text: '✓ install.sh ready (23 lines)' },
  ],
];

function AnimatedTerminal() {
  const [snippetIdx, setSnippetIdx] = useState(0);
  const [lineIdx, setLineIdx] = useState(0);
  const [fading, setFading] = useState(false);
  const snippet = terminalSnippets[snippetIdx];

  useEffect(() => {
    if (lineIdx < snippet.length) {
      const t = setTimeout(() => setLineIdx(l => l + 1), 350 + Math.random() * 200);
      return () => clearTimeout(t);
    }
    const pause = setTimeout(() => {
      setFading(true);
      setTimeout(() => {
        setSnippetIdx(i => (i + 1) % terminalSnippets.length);
        setLineIdx(0);
        setFading(false);
      }, 400);
    }, 2500);
    return () => clearTimeout(pause);
  }, [lineIdx, snippet.length]);

  return (
    <div className="terminal">
      <div className="terminal-bar">
        <div className="terminal-dot" style={{ background: '#f87171' }} />
        <div className="terminal-dot" style={{ background: '#fbbf24' }} />
        <div className="terminal-dot" style={{ background: '#10b981' }} />
        <span className="mono" style={{ marginLeft: 8, fontSize: '0.7rem', color: '#475569' }}>~/aiquarium</span>
      </div>
      <div className="terminal-body" style={{ minHeight: 140, transition: 'opacity 0.3s', opacity: fading ? 0 : 1 }}>
        {snippet.slice(0, lineIdx).map((line, i) => (
          <div key={`${snippetIdx}-${i}`}>
            {line.type === 'empty' && <br />}
            {line.type === 'comment' && <span className="comment">{line.text}</span>}
            {line.type === 'cmd' && <><span className="prompt">{'>>> '}</span><span className="cmd">{line.text}</span></>}
            {line.type === 'output' && <span className="output">{line.text}</span>}
          </div>
        ))}
        {lineIdx < snippet.length && (
          <span className="prompt" style={{ opacity: 0.5 }}>{'>>> '}</span>
        )}
      </div>
    </div>
  );
}

/* ── Floating node graph (pure CSS) ── */
const nodes = [
  { label: 'NLP', x: 10, y: 20, color: '#6366f1' },
  { label: 'LLMs', x: 38, y: 8, color: '#a855f7' },
  { label: 'Agents', x: 68, y: 18, color: '#22d3ee' },
  { label: 'Vision', x: 88, y: 35, color: '#10b981' },
  { label: 'LangChain', x: 22, y: 55, color: '#f59e0b' },
  { label: 'ML', x: 55, y: 45, color: '#ec4899' },
  { label: 'RAG', x: 78, y: 60, color: '#6366f1' },
  { label: 'Automation', x: 42, y: 72, color: '#22d3ee' },
];

const edges = [[0,1],[1,2],[2,3],[0,4],[4,5],[5,2],[5,6],[4,7],[7,5],[1,5],[6,3]];

function NodeGraph() {
  const isMobile = useMediaQuery('(max-width:600px)');
  if (isMobile) {
    return (
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, justifyContent: 'center' }}>
        {nodes.map(n => (
          <Box
            key={n.label}
            sx={{
              px: 1.5, py: 0.5, borderRadius: 2,
              border: `1px solid ${n.color}30`,
              background: `${n.color}10`,
              fontSize: '0.75rem', fontWeight: 600,
              color: n.color,
              fontFamily: '"JetBrains Mono", monospace',
            }}
          >
            {n.label}
          </Box>
        ))}
      </Box>
    );
  }
  return (
    <Box sx={{ position: 'relative', width: '100%', height: { sm: 260, md: 300 }, userSelect: 'none' }}>
      <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
        {edges.map(([a, b], i) => (
          <line
            key={i}
            x1={`${nodes[a].x}%`} y1={`${nodes[a].y}%`}
            x2={`${nodes[b].x}%`} y2={`${nodes[b].y}%`}
            stroke="rgba(99,102,241,0.12)" strokeWidth="1"
          />
        ))}
      </svg>
      {nodes.map((n, i) => (
        <Box
          key={n.label}
          className="node-item"
          sx={{
            position: 'absolute',
            left: `${n.x}%`,
            top: `${n.y}%`,
            transform: 'translate(-50%, -50%)',
            px: 1.5, py: 0.75,
            borderRadius: 2,
            border: `1px solid ${n.color}25`,
            background: mode === 'dark' ? 'rgba(6,6,15,0.8)' : 'rgba(255,255,255,0.85)',
            backdropFilter: 'blur(8px)',
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: '0.78rem',
            fontWeight: 600,
            color: n.color,
            cursor: 'default',
            transition: 'border-color 0.3s, box-shadow 0.3s, transform 0.3s',
            zIndex: 1,
            '&:hover': {
              borderColor: `${n.color}60`,
              boxShadow: `0 0 20px ${n.color}20`,
              transform: 'translate(-50%, -50%) scale(1.1)',
              zIndex: 2,
            },
          }}
        >
          {n.label}
        </Box>
      ))}
    </Box>
  );
}

/* ── Main page ── */
const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const { mode, toggleMode } = useThemeMode();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const auth = (() => {
    try { return JSON.parse(localStorage.getItem('auth') || 'null'); }
    catch { return null; }
  })();
  const isLoggedIn = Boolean(auth?.access);

  const experiments = useMemo(() => [
    {
      name: 'text-summarizer',
      link: '/ai/text_summarizer/',
      desc: 'Groq LLM inference for extractive summarization',
      status: 'live' as const,
      metrics: '~0.3s avg response',
      tags: ['groq', 'nlp'],
    },
    {
      name: 'blog-generator',
      link: '/ai/blog-generator',
      desc: 'Multi-provider blog generation with tone control',
      status: 'live' as const,
      metrics: '2 providers, 5 tones',
      tags: ['generation', 'huggingface'],
    },
    {
      name: 'groq-chat',
      link: '/ai/groq-powered-chat',
      desc: 'Multi-turn LLM chat with model selection and tuning',
      status: 'live' as const,
      metrics: '6+ models available',
      tags: ['llm', 'conversational'],
    },
    {
      name: 'linux-script-gen',
      link: '/ai/linux-script-generator/',
      desc: 'Template + AI hybrid script generation for Linux',
      status: 'live' as const,
      metrics: 'YAML templates + AI beta',
      tags: ['automation', 'devops'],
    },
  ], []);

  const goToExperiment = (link: string) => {
    if (isLoggedIn) {
      navigate(link);
    } else {
      navigate('/login', { state: { from: link } });
    }
  };

  const upcoming = [
    'AI agent framework with LangGraph',
    'RAG pipeline with vector search',
    'Image classification experiments',
    'Fine-tuning playground',
  ];

  return (
    <Box sx={{ minHeight: '100vh', position: 'relative', overflowX: 'hidden' }}>
      <div className="mesh-bg"><div className="mesh-orb3" /></div>
      <div className="dot-grid" />

      <Box sx={{ position: 'relative', zIndex: 1 }}>
        {/* ── Navbar ── */}
        <AppBar position="sticky" elevation={0} sx={{ 
          background: mode === 'dark' ? 'rgba(6, 6, 15, 0.75)' : 'rgba(248, 250, 252, 0.85)', 
          backdropFilter: 'blur(16px)', 
          borderBottom: `1px solid rgba(99, 102, 241, ${mode === 'dark' ? '0.08' : '0.15'})` 
        }}>
          <Container maxWidth="lg">
            <Toolbar disableGutters sx={{ minHeight: { xs: 56, sm: 64 } }}>
              <Box sx={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }} onClick={() => navigate('/')}>
                <AutoAwesome sx={{ mr: 0.75, fontSize: 20, color: '#a855f7' }} />
                <Typography sx={{ 
                  fontFamily: '"JetBrains Mono", monospace', 
                  fontWeight: 700, 
                  fontSize: { xs: '1rem', sm: '1.1rem' }, 
                  color: mode === 'dark' ? '#f1f5f9' : '#0f172a' 
                }}>
                  AIQuarium
                </Typography>
              </Box>
              <Box sx={{ flexGrow: 1 }} />
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                <IconButton
                  onClick={toggleMode}
                  size="small"
                  sx={{ color: mode === 'dark' ? '#94a3b8' : '#64748b' }}
                >
                  {mode === 'dark' ? <LightMode fontSize="small" /> : <DarkMode fontSize="small" />}
                </IconButton>
                {isLoggedIn ? (
                  <Button
                    variant="outlined"
                    size="small"
                    onClick={() => navigate('/dashboard')}
                    sx={{
                      fontFamily: '"JetBrains Mono", monospace',
                      fontSize: '0.8rem',
                      px: 2,
                      borderColor: 'rgba(99,102,241,0.3)',
                      '&:hover': { borderColor: '#6366f1' },
                    }}
                  >
                    Dashboard
                  </Button>
                ) : (<>
                <Button 
                  size="small" 
                  onClick={() => navigate('/login')} 
                  sx={{ 
                    color: '#64748b', 
                    fontFamily: '"JetBrains Mono", monospace', 
                    fontSize: '0.8rem', 
                    '&:hover': { color: mode === 'dark' ? '#f1f5f9' : '#0f172a' } 
                  }}
                >
                  {CARD_BUTTON.SIGN_IN}
                </Button>
                <Button variant="outlined" size="small" onClick={() => navigate('/register')} sx={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '0.8rem', px: 2, borderColor: 'rgba(99,102,241,0.3)', '&:hover': { borderColor: '#6366f1' } }}>
                  {CARD_BUTTON.SIGN_UP}
                </Button>
                </>)}
              </Box>
            </Toolbar>
          </Container>
        </AppBar>

        {/* ── Hero ── */}
        <Box sx={{ pt: { xs: 6, sm: 10, md: 12 }, pb: { xs: 4, sm: 6 } }}>
          <Container maxWidth="lg">
            <Grid container spacing={{ xs: 4, md: 6 }} alignItems="center">
              <Grid item xs={12} md={6}>
                <FadeIn>
                  <Typography
                    component="h1"
                    sx={{
                      fontWeight: 800,
                      mb: 2,
                      fontSize: { xs: '2rem', sm: '2.8rem', md: '3.4rem' },
                      lineHeight: 1.1,
                      letterSpacing: '-0.03em',
                      color: mode === 'dark' ? '#f1f5f9' : '#0f172a',
                    }}
                  >
                    Where I build<br />
                    <TypingText />
                  </Typography>
                  <Typography sx={{ mb: 3.5, color: '#64748b', maxWidth: 420, lineHeight: 1.7, fontSize: { xs: '0.92rem', sm: '1rem' } }}>
                    A growing collection of AI/ML experiments. Each project is a working tool — real APIs, real inference, real results. New experiments get added as I go deeper.
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                    {isLoggedIn ? (
                      <Button variant="contained" endIcon={<ArrowForward />} onClick={() => navigate('/dashboard')} sx={{ px: 3, py: 1.25 }}>
                        Go to Dashboard
                      </Button>
                    ) : (<>
                      <Button variant="contained" endIcon={<ArrowForward />} onClick={() => navigate('/register')} sx={{ px: 3, py: 1.25 }}>
                        Explore Projects
                      </Button>
                      <Button variant="text" onClick={() => navigate('/login')} sx={{ color: '#64748b', '&:hover': { color: '#f1f5f9' } }}>
                        Sign In
                      </Button>
                    </>)}
                  </Box>
                </FadeIn>
              </Grid>
              <Grid item xs={12} md={6}>
                <FadeIn delay={200}>
                  <AnimatedTerminal />
                </FadeIn>
              </Grid>
            </Grid>
          </Container>
        </Box>

        {/* ── Knowledge graph ── */}
        <Box sx={{ py: { xs: 4, sm: 8, md: 10 } }}>
          <Container maxWidth="md">
            <FadeIn>
              <Typography
                align="center"
                sx={{
                  fontFamily: '"JetBrains Mono", monospace',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  color: '#475569',
                  letterSpacing: '0.15em',
                  textTransform: 'uppercase',
                  mb: { xs: 3, md: 4 },
                }}
              >
                areas I'm exploring
              </Typography>
              <NodeGraph />
            </FadeIn>
          </Container>
        </Box>

        {/* ── Experiments ── */}
        <Box sx={{ py: { xs: 6, sm: 8, md: 10 } }}>
          <Container maxWidth="lg">
            <FadeIn>
              <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', mb: { xs: 3, md: 4 }, flexWrap: 'wrap', gap: 1 }}>
                <Box>
                  <Typography sx={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '0.75rem', fontWeight: 600, color: '#475569', letterSpacing: '0.15em', textTransform: 'uppercase', mb: 0.5 }}>
                    experiments
                  </Typography>
                  <Typography variant={isMobile ? 'h5' : 'h4'} fontWeight={700} sx={{ color: mode === 'dark' ? '#f1f5f9' : '#0f172a' }}>
                    {experiments.length} projects live
                  </Typography>
                </Box>
                <Box className="status-live">
                  <span className="status-dot" />
                  <Typography sx={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '0.75rem', color: '#10b981' }}>
                    all systems running
                  </Typography>
                </Box>
              </Box>
            </FadeIn>

            <Grid container spacing={{ xs: 1.5, md: 2 }}>
              {experiments.map((exp, i) => (
                <Grid item xs={12} sm={6} key={exp.name}>
                  <FadeIn delay={i * 80}>
                    <Box
                      onClick={() => goToExperiment(exp.link)}
                      sx={{
                        p: { xs: 2, sm: 2.5 },
                        borderRadius: 2.5,
                        border: `1px solid rgba(99, 102, 241, ${mode === 'dark' ? '0.08' : '0.15'})`,
                        background: mode === 'dark' ? 'rgba(6, 6, 15, 0.6)' : 'rgba(255, 255, 255, 0.75)',
                        cursor: 'pointer',
                        transition: 'all 0.3s',
                        '&:hover': {
                          borderColor: 'rgba(168, 85, 247, 0.3)',
                          background: mode === 'dark' ? 'rgba(18, 18, 42, 0.5)' : 'rgba(255, 255, 255, 0.9)',
                          transform: 'translateY(-2px)',
                          boxShadow: '0 8px 30px rgba(99, 102, 241, 0.08)',
                        },
                        '&:hover .exp-arrow': { opacity: 1, transform: 'translateX(0)' },
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                        <Typography sx={{ 
                          fontFamily: '"JetBrains Mono", monospace', 
                          fontSize: '0.85rem', 
                          fontWeight: 600, 
                          color: mode === 'dark' ? '#f1f5f9' : '#0f172a' 
                        }}>
                          {exp.name}
                        </Typography>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                          <span className="status-dot" />
                          <Typography
                            className="exp-arrow"
                            sx={{
                              fontFamily: '"JetBrains Mono", monospace',
                              fontSize: '0.7rem',
                              color: '#a855f7',
                              opacity: 0,
                              transform: 'translateX(4px)',
                              transition: 'all 0.3s',
                              display: { xs: 'none', sm: 'block' },
                            }}
                          >
                            try &rarr;
                          </Typography>
                        </Box>
                      </Box>
                      <Typography variant="body2" sx={{ 
                        color: mode === 'dark' ? '#94a3b8' : '#64748b', 
                        lineHeight: 1.5, 
                        mb: 1.5, 
                        fontSize: { xs: '0.82rem', sm: '0.85rem' } 
                      }}>
                        {exp.desc}
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 0.5 }}>
                        <Box sx={{ display: 'flex', gap: 0.5 }}>
                          {exp.tags.map(tag => (
                            <Typography
                              key={tag}
                              sx={{
                                fontFamily: '"JetBrains Mono", monospace',
                                fontSize: '0.65rem',
                                fontWeight: 500,
                                color: '#6366f1',
                                background: 'rgba(99, 102, 241, 0.08)',
                                px: 0.75,
                                py: 0.25,
                                borderRadius: 1,
                              }}
                            >
                              {tag}
                            </Typography>
                          ))}
                        </Box>
                        <Typography sx={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '0.65rem', color: '#475569' }}>
                          {exp.metrics}
                        </Typography>
                      </Box>
                    </Box>
                  </FadeIn>
                </Grid>
              ))}
            </Grid>
          </Container>
        </Box>

        {/* ── What's next ── */}
        <Box sx={{ py: { xs: 6, sm: 8 } }}>
          <Container maxWidth="md">
            <FadeIn>
              <Box
                sx={{
                  p: { xs: 2.5, sm: 3 },
                  borderRadius: 3,
                  border: `1px solid rgba(99, 102, 241, ${mode === 'dark' ? '0.08' : '0.15'})`,
                  background: mode === 'dark' ? 'rgba(6, 6, 15, 0.5)' : 'rgba(255, 255, 255, 0.75)',
                }}
              >
                <Typography sx={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '0.75rem', fontWeight: 600, color: '#475569', letterSpacing: '0.15em', textTransform: 'uppercase', mb: 2 }}>
                  # what's next
                </Typography>
                {upcoming.map((item, i) => (
                  <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 0.75 }}>
                    <Box sx={{ width: 4, height: 4, borderRadius: '50%', bgcolor: '#334155', flexShrink: 0 }} />
                    <Typography sx={{ fontFamily: '"JetBrains Mono", monospace', fontSize: { xs: '0.78rem', sm: '0.85rem' }, color: '#64748b' }}>
                      {item}
                    </Typography>
                  </Box>
                ))}
              </Box>
            </FadeIn>
          </Container>
        </Box>

        {/* ── CTA ── */}
        <Box sx={{ py: { xs: 6, sm: 8, md: 10 } }}>
          <Container maxWidth="sm">
            <FadeIn>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant={isMobile ? 'h5' : 'h4'} fontWeight={700} gutterBottom sx={{ color: mode === 'dark' ? '#f1f5f9' : '#0f172a' }}>
                  Real APIs. Real models.
                </Typography>
                <Typography sx={{ mb: 3, color: mode === 'dark' ? '#475569' : '#64748b', fontSize: { xs: '0.9rem', sm: '1rem' }, lineHeight: 1.6 }}>
                  Everything hits Groq, HuggingFace, and LangChain directly — no mocks.
                </Typography>
                <Button
                  variant="contained"
                  onClick={() => navigate(isLoggedIn ? '/dashboard' : '/register')}
                  endIcon={<ArrowForward />}
                  sx={{ px: 4, py: 1.25 }}
                >
                  {isLoggedIn ? 'Go to Dashboard' : 'Explore Projects'}
                </Button>
              </Box>
            </FadeIn>
          </Container>
        </Box>

        {/* ── Footer ── */}
        <Box sx={{ py: { xs: 3, sm: 4 }, borderTop: '1px solid rgba(99, 102, 241, 0.05)' }}>
          <Container maxWidth="lg">
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
              <Typography sx={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '0.75rem', color: '#334155' }}>
                AIQuarium
              </Typography>
              <Typography sx={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '0.7rem', color: '#1e293b' }}>
                &copy; {new Date().getFullYear()} {FOOTER_SUBHEADING.ALL_RIGHTS_RESERVED}
              </Typography>
            </Box>
          </Container>
        </Box>
      </Box>
    </Box>
  );
};

export default LandingPage;
