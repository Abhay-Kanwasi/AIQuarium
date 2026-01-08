import React, { useState, useEffect, useMemo } from 'react';
import {
  Container,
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
  SelectChangeEvent,
  CssBaseline,
  ThemeProvider,
  useMediaQuery,
} from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import linuxScriptGeneratorApi, {
  OS,
  PackageVersion,
  SelectedPackage,
  ScriptGeneratorRequest
} from './api';
import HeaderBar from '../../components/header/Header';
import { useNavigate } from 'react-router-dom';
import { createAppTheme } from '../../themes/CustomTheme';


type ThemeMode = 'light' | 'dark';

const LinuxScriptGenerator: React.FC = () => {
  // States for OS and packages
  const [osOptions, setOsOptions] = useState<OS[]>([]);
  const [selectedOs, setSelectedOs] = useState<string>('');
  const [packages, setPackages] = useState<PackageVersion[]>([]);
  const [selectedPackages, setSelectedPackages] = useState<Record<string, boolean>>({});
  const [packageVersions, setPackageVersions] = useState<Record<string, string>>({});
  
  // State for engine selection (stable vs beta)
  const [engineTab, setEngineTab] = useState<number>(0);
  
  // State for the generated script
  const [generatedScript, setGeneratedScript] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  
  // State for notifications
  const [notification, setNotification] = useState<{open: boolean, message: string, severity: 'success' | 'error'}>({
    open: false,
    message: '',
    severity: 'success'
  });

  const navigate = useNavigate();
  const prefersDarkMode = useMediaQuery('(prefers-color-scheme: dark)');
  const [mode, setMode] = useState<ThemeMode>(prefersDarkMode ? 'dark' : 'light');
  const theme = useMemo(() => createAppTheme(mode), [mode]);

  useEffect(() => {
    const fetchOsOptions = async () => {
      try {
        const data = await linuxScriptGeneratorApi.getOSList();
        setOsOptions(data);
        
        if (data.length > 0) {
          setSelectedOs(data[0].id);
        }
      } catch (error) {
        console.error('Failed to fetch OS options:', error);
        showNotification('Failed to fetch OS options', 'error');
      }
    };
    
    fetchOsOptions();
  }, []);

  useEffect(() => {
    const fetchPackages = async () => {
      if (!selectedOs) return;
      
      try {
        setIsLoading(true);
        const data = await linuxScriptGeneratorApi.getPackages(selectedOs);
        setPackages(data);
        setSelectedPackages({});
        setPackageVersions({});
      } catch (error) {
        console.error(`Failed to fetch packages for OS ${selectedOs}:`, error);
        showNotification(`Failed to fetch packages for ${selectedOs}`, 'error');
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchPackages();
  }, [selectedOs]);

  // Handle OS selection change
  const handleOsChange = (event: SelectChangeEvent<string>) => {
    setSelectedOs(event.target.value);
    setGeneratedScript('');
  };

  // Handle package selection change
  const handlePackageChange = (packageId: string, checked: boolean) => {
    setSelectedPackages(prev => ({
      ...prev,
      [packageId]: checked
    }));
    
    // Initialize default version if package is selected
    if (checked) {
      const pkg = packages.find(p => p.id === packageId);
      if (pkg && pkg.version_options.length > 0) {
        setPackageVersions(prev => ({
          ...prev,
          [packageId]: pkg.version_options[0]
        }));
      }
    }
  };

  // Handle package version change
  const handleVersionChange = (packageId: string, version: string) => {
    setPackageVersions(prev => ({
      ...prev,
      [packageId]: version
    }));
  };

  // Handle engine tab change
  const handleEngineTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setEngineTab(newValue);
    setGeneratedScript('');
  };

  // Generate script based on selected options
  const handleGenerateScript = async () => {
    const packagesList: SelectedPackage[] = Object.entries(selectedPackages)
      .filter(([_, isSelected]) => isSelected)
      .map(([packageId]) => ({
        id: packageId,
        version: packageVersions[packageId]
      }));
    
    if (packagesList.length === 0) {
      showNotification('Please select at least one package', 'error');
      return;
    }
    
    const request: ScriptGeneratorRequest = {
      os: selectedOs,
      packages: packagesList
    };
    
    setIsLoading(true);
    setGeneratedScript('');
    
    try {
      let script: string;
      
      if (engineTab === 0) {
        script = await linuxScriptGeneratorApi.generateStableScript(request);
      } else {
        script = await linuxScriptGeneratorApi.generateBetaScript(request);
      }
      
      setGeneratedScript(script);
      showNotification('Script generated successfully', 'success');
    } catch (error) {
      console.error('Failed to generate script:', error);
      showNotification('Failed to generate script', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyScript = () => {
    navigator.clipboard.writeText(generatedScript);
    showNotification('Script copied to clipboard', 'success');
  };

  const handleDownloadScript = () => {
    const blob = new Blob([generatedScript], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    
    // Create filename based on OS and engine
    const engineName = engineTab === 0 ? 'stable' : 'beta';
    a.download = `${selectedOs}_install_${engineName}.sh`;
    
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showNotification('Script downloaded', 'success');
  };

  const showNotification = (message: string, severity: 'success' | 'error') => {
    setNotification({
      open: true,
      message,
      severity
    });
  };

  const handleCloseNotification = () => {
    setNotification(prev => ({
      ...prev,
      open: false
    }));
  };

  const toggleTheme = () => {
        setMode((prevMode) => (prevMode === 'light' ? 'dark' : 'light'));
    };

  const handleBackToHome = () => {
      navigate("/dashboard");
  };

  const handleTemplateManager = () => {
    console.log('')
    navigate("/ai/linux-script-generator/template-manager")
  }

  return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Box 
            sx={{ 
                minHeight: '100vh',
                width: '100%',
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
        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
          <Typography variant="h4" component="h1" gutterBottom>
            Linux Script Generator
          </Typography>
          
          {/* Engine Selection Tabs */}
          <Paper sx={{ mb: 3 }}>
            <Tabs
              value={engineTab}
              onChange={handleEngineTabChange}
              indicatorColor="primary"
              textColor="primary"
              centered
            >
              <Tab label="Stable Engine" />
              <Tab label="Beta Engine (AI-Powered)" />
            </Tabs>
          </Paper>
          
          <Paper sx={{ p: 3, mb: 3 }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h6" gutterBottom>
                {engineTab === 0 ? 'Template-Based Script Generator' : 'AI-Powered Script Generator'}
              </Typography>
              <Button variant="contained" onClick={handleTemplateManager}>Template Manager</Button>
            </Box>
            <Typography variant="body2" color="text.secondary" gutterBottom sx={{ mb: 3 }}>
              {engineTab === 0 
                ? 'Generate installation scripts using pre-defined templates for reliability and consistency.' 
                : 'Generate installation scripts using AI for more advanced and customized solutions.'}
            </Typography>
            
            {/* OS Selection */}
            <FormControl fullWidth sx={{ mb: 3 }}>
              <InputLabel id="os-select-label">Operating System</InputLabel>
              <Select
                labelId="os-select-label"
                id="os-select"
                value={selectedOs}
                label="Operating System"
                onChange={handleOsChange}
              >
                {osOptions.map((os) => (
                  <MenuItem key={os.id} value={os.id}>
                    {os.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            
            {/* Package Selection */}
            <Typography variant="subtitle1" gutterBottom>
              Select Packages to Install
            </Typography>
            
            {isLoading && !packages.length ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', my: 3 }}>
                <CircularProgress />
              </Box>
            ) : (
              <FormGroup sx={{ mb: 3 }}>
                {packages.map((pkg) => (
                  <Box key={pkg.id} sx={{ mb: 2, display: 'flex', alignItems: 'center' }}>
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={!!selectedPackages[pkg.id]}
                          onChange={(e) => handlePackageChange(pkg.id, e.target.checked)}
                        />
                      }
                      label={pkg.display_name}
                      sx={{ width: '200px' }}
                    />
                    
                    {selectedPackages[pkg.id] && pkg.version_options.length > 0 && (
                      <FormControl size="small" sx={{ ml: 2, minWidth: 120 }}>
                        <InputLabel id={`${pkg.id}-version-label`}>Version</InputLabel>
                        <Select
                          labelId={`${pkg.id}-version-label`}
                          id={`${pkg.id}-version-select`}
                          value={packageVersions[pkg.id] || ''}
                          label="Version"
                          onChange={(e) => handleVersionChange(pkg.id, e.target.value)}
                        >
                          {pkg.version_options.map((version) => (
                            <MenuItem key={version} value={version}>
                              {version}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    )}
                  </Box>
                ))}
              </FormGroup>
            )}
            
            {/* Generate Button */}
            <Button 
              variant="contained" 
              color="primary" 
              onClick={handleGenerateScript}
              disabled={isLoading || !selectedOs || Object.values(selectedPackages).filter(Boolean).length === 0}
              sx={{ mb: 3 }}
            >
              {isLoading ? (
                <>
                  <CircularProgress size={24} sx={{ mr: 1, color: 'white' }} />
                  Generating...
                </>
              ) : (
                'Generate Script'
              )}
            </Button>
            
            {/* Generated Script Display */}
            {generatedScript && (
              <Box sx={{ mt: 4 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                  <Typography variant="h6">Generated Script</Typography>
                  <Box>
                    <IconButton 
                      onClick={handleCopyScript}
                      title="Copy to clipboard"
                      size="small"
                      sx={{ mr: 1 }}
                    >
                      <ContentCopyIcon />
                    </IconButton>
                    <IconButton 
                      onClick={handleDownloadScript}
                      title="Download script"
                      size="small"
                    >
                      <FileDownloadIcon />
                    </IconButton>
                  </Box>
                </Box>
                
                <Paper elevation={3}>
                  <Box 
                    component="pre" 
                    sx={{ 
                      p: 2, 
                      maxHeight: '400px', 
                      overflow: 'auto',
                      backgroundColor: mode === 'light' ? '#f5f5f5' : '#2d2d2d',
                      color: mode === 'light' ? '#000' : '#fff',
                      borderRadius: 1,
                      fontSize: '0.875rem',
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-all'
                    }}
                  >
                    {generatedScript}
                  </Box>
                </Paper>
              </Box>
            )}
          </Paper>
          
          {/* Notification */}
          <Snackbar
            open={notification.open}
            autoHideDuration={6000}
            onClose={handleCloseNotification}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
          > 
            <Alert onClose={handleCloseNotification} severity={notification.severity} sx={{ width: '100%' }}>
              {notification.message}
            </Alert>
          </Snackbar>
        </Container>
        </Box>
      </ThemeProvider>
  );
};

export default LinuxScriptGenerator;