import React, { useState, useEffect } from 'react';
import {
  Typography,
  Box,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormGroup,
  FormControlLabel,
  Checkbox,
  Button,
  Paper,
  Tabs,
  Tab,
  CircularProgress,
  IconButton,
  Snackbar,
  Alert,
  Tooltip,
  type SelectChangeEvent,
} from '@mui/material';
import { ContentCopy, FileDownload, Terminal, Settings } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';

import ThemedLayout from '../../components/layout/ThemedLayout';
import linuxScriptGeneratorApi, {
  type OS,
  type PackageVersion,
  type SelectedPackage,
  type ScriptGeneratorRequest,
} from './api';

const glassPanel = {
  background: 'rgba(18, 18, 42, 0.5)',
  backdropFilter: 'blur(12px)',
  border: '1px solid rgba(99, 102, 241, 0.1)',
  borderRadius: 3,
};

const LinuxScriptGenerator: React.FC = () => {
  const navigate = useNavigate();

  const [osOptions, setOsOptions] = useState<OS[]>([]);
  const [selectedOs, setSelectedOs] = useState('');
  const [packages, setPackages] = useState<PackageVersion[]>([]);
  const [selectedPackages, setSelectedPackages] = useState<Record<string, boolean>>({});
  const [packageVersions, setPackageVersions] = useState<Record<string, string>>({});
  const [engineTab, setEngineTab] = useState(0);
  const [generatedScript, setGeneratedScript] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [notification, setNotification] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({ open: false, message: '', severity: 'success' });

  useEffect(() => {
    linuxScriptGeneratorApi.getOSList().then((data) => {
      setOsOptions(data);
      if (data.length > 0) setSelectedOs(data[0].id);
    }).catch(() => showNotification('Failed to fetch OS options', 'error'));
  }, []);

  useEffect(() => {
    if (!selectedOs) return;
    setIsLoading(true);
    linuxScriptGeneratorApi.getPackages(selectedOs).then((data) => {
      setPackages(data);
      setSelectedPackages({});
      setPackageVersions({});
    }).catch(() => showNotification(`Failed to fetch packages for ${selectedOs}`, 'error'))
      .finally(() => setIsLoading(false));
  }, [selectedOs]);

  const handleOsChange = (e: SelectChangeEvent<string>) => {
    setSelectedOs(e.target.value);
    setGeneratedScript('');
  };

  const handlePackageChange = (id: string, checked: boolean) => {
    setSelectedPackages(prev => ({ ...prev, [id]: checked }));
    if (checked) {
      const pkg = packages.find(p => p.id === id);
      if (pkg?.version_options?.length) {
        setPackageVersions(prev => ({ ...prev, [id]: pkg.version_options[0] }));
      }
    }
  };

  const handleGenerate = async () => {
    const pkgs: SelectedPackage[] = Object.entries(selectedPackages)
      .filter(([, v]) => v)
      .map(([id]) => ({ id, version: packageVersions[id] }));
    if (!pkgs.length) { showNotification('Select at least one package', 'error'); return; }

    const req: ScriptGeneratorRequest = { os: selectedOs, packages: pkgs };
    setIsLoading(true);
    setGeneratedScript('');
    try {
      const script = engineTab === 0
        ? await linuxScriptGeneratorApi.generateStableScript(req)
        : await linuxScriptGeneratorApi.generateBetaScript(req);
      setGeneratedScript(script);
      showNotification('Script generated!', 'success');
    } catch {
      showNotification('Failed to generate script', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const showNotification = (message: string, severity: 'success' | 'error') => setNotification({ open: true, message, severity });

  const handleCopy = () => { navigator.clipboard.writeText(generatedScript); showNotification('Copied!', 'success'); };

  const handleDownload = () => {
    const blob = new Blob([generatedScript], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedOs}_install_${engineTab === 0 ? 'stable' : 'beta'}.sh`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showNotification('Downloaded!', 'success');
  };

  const selectedCount = Object.values(selectedPackages).filter(Boolean).length;

  return (
    <ThemedLayout backTo={{ label: 'Dashboard', path: '/dashboard' }}>
      <Box sx={{ mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
          <Box
            sx={{
              width: 44,
              height: 44,
              minWidth: 44,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'linear-gradient(135deg, rgba(34,211,238,0.2), rgba(16,185,129,0.15))',
              color: '#22d3ee',
            }}
          >
            <Terminal />
          </Box>
          <Typography variant="h5" fontWeight={700} className="gradient-text" sx={{ fontSize: { xs: '1.3rem', sm: '1.5rem' } }}>
            Linux Script Generator
          </Typography>
        </Box>
        <Typography variant="body2" sx={{ color: '#94a3b8' }}>
          Generate installation scripts using templates or AI
        </Typography>
      </Box>

      {/* Engine Tabs */}
      <Paper elevation={0} sx={{ mb: 3, ...glassPanel, overflow: 'hidden' }}>
        <Tabs
          value={engineTab}
          onChange={(_, v) => { setEngineTab(v); setGeneratedScript(''); }}
          centered
          variant="fullWidth"
        >
          <Tab label="Stable (Template)" sx={{ py: 1.5, fontWeight: 500 }} />
          <Tab label="Beta (AI-Powered)" sx={{ py: 1.5, fontWeight: 500 }} />
        </Tabs>
      </Paper>

      <Paper elevation={0} sx={{ p: { xs: 2, sm: 3 }, mb: 3, ...glassPanel }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2.5, flexWrap: 'wrap', gap: 1 }}>
          <Box>
            <Typography variant="subtitle1" fontWeight={600} sx={{ color: '#f1f5f9' }}>
              {engineTab === 0 ? 'Template-Based Generator' : 'AI-Powered Generator'}
            </Typography>
            <Typography variant="body2" sx={{ color: '#64748b' }}>
              {engineTab === 0
                ? 'Reliable scripts from pre-defined templates'
                : 'AI-generated scripts for advanced customization'}
            </Typography>
          </Box>
          <Button
            variant="outlined"
            size="small"
            startIcon={<Settings />}
            onClick={() => navigate('/ai/linux-script-generator/template-manager')}
          >
            Templates
          </Button>
        </Box>

        <FormControl fullWidth sx={{ mb: 2.5 }} size="small">
          <InputLabel>Operating System</InputLabel>
          <Select value={selectedOs} label="Operating System" onChange={handleOsChange}>
            {osOptions.map((os) => (
              <MenuItem key={os.id} value={os.id}>{os.name}</MenuItem>
            ))}
          </Select>
        </FormControl>

        <Typography variant="caption" fontWeight={600} sx={{ mb: 1, display: 'block', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Packages {selectedCount > 0 && `(${selectedCount} selected)`}
        </Typography>

        {isLoading && !packages.length ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress size={28} /></Box>
        ) : (
          <FormGroup sx={{ mb: 2.5 }}>
            {packages.map((pkg) => (
              <Box
                key={pkg.id}
                sx={{
                  mb: 0.5,
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 1,
                  p: 1,
                  borderRadius: 1.5,
                  transition: 'background 0.2s',
                  '&:hover': { background: 'rgba(99,102,241,0.04)' },
                }}
              >
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={!!selectedPackages[pkg.id]}
                      onChange={(e) => handlePackageChange(pkg.id, e.target.checked)}
                      sx={{ '&.Mui-checked': { color: '#a855f7' } }}
                    />
                  }
                  label={
                    <Box>
                      <Typography variant="body2" fontWeight={500} sx={{ color: '#f1f5f9' }}>{pkg.display_name}</Typography>
                      {pkg.description && <Typography variant="caption" sx={{ color: '#64748b' }}>{pkg.description}</Typography>}
                    </Box>
                  }
                  sx={{ flex: 1, minWidth: { xs: '100%', sm: 240 } }}
                />
                {selectedPackages[pkg.id] && pkg.version_options.length > 0 && (
                  <FormControl size="small" sx={{ minWidth: 110 }}>
                    <InputLabel>Version</InputLabel>
                    <Select
                      value={packageVersions[pkg.id] || ''}
                      label="Version"
                      onChange={(e) => setPackageVersions(prev => ({ ...prev, [pkg.id]: e.target.value }))}
                    >
                      {pkg.version_options.map((v) => (
                        <MenuItem key={v} value={v}>{v}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                )}
              </Box>
            ))}
          </FormGroup>
        )}

        <Button
          variant="contained"
          onClick={handleGenerate}
          disabled={isLoading || !selectedOs || !selectedCount}
          startIcon={isLoading ? <CircularProgress size={18} /> : <Terminal />}
        >
          {isLoading ? 'Generating...' : 'Generate Script'}
        </Button>

        {generatedScript && (
          <Box sx={{ mt: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Typography variant="subtitle2" fontWeight={600} sx={{ color: '#f1f5f9' }}>Generated Script</Typography>
              <Box sx={{ display: 'flex', gap: 0.5 }}>
                <Tooltip title="Copy">
                  <IconButton size="small" onClick={handleCopy} sx={{ color: '#64748b', '&:hover': { color: '#22d3ee' } }}>
                    <ContentCopy fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Download">
                  <IconButton size="small" onClick={handleDownload} sx={{ color: '#64748b', '&:hover': { color: '#22d3ee' } }}>
                    <FileDownload fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Box>
            </Box>
            <Box sx={{ borderRadius: 2, overflow: 'hidden', border: '1px solid rgba(34,211,238,0.1)' }}>
              <Box
                component="pre"
                sx={{
                  p: 2,
                  maxHeight: { xs: 300, sm: 400 },
                  overflow: 'auto',
                  fontFamily: '"JetBrains Mono", "Fira Code", monospace',
                  fontSize: { xs: '0.78rem', sm: '0.82rem' },
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-all',
                  m: 0,
                  background: 'rgba(0, 0, 0, 0.4)',
                  color: '#22d3ee',
                  lineHeight: 1.6,
                }}
              >
                {generatedScript}
              </Box>
            </Box>
          </Box>
        )}
      </Paper>

      <Snackbar
        open={notification.open}
        autoHideDuration={4000}
        onClose={() => setNotification(p => ({ ...p, open: false }))}
      >
        <Alert severity={notification.severity} variant="filled" onClose={() => setNotification(p => ({ ...p, open: false }))}>
          {notification.message}
        </Alert>
      </Snackbar>
    </ThemedLayout>
  );
};

export default LinuxScriptGenerator;
