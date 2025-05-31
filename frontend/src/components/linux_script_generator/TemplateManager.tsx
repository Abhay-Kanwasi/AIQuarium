import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  CardActions,
  Typography,
  Button,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Tab,
  Tabs,
  Grid,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Chip,
  CircularProgress,
  Paper,
  Container,
  AppBar,
  Toolbar
} from '@mui/material';
import {
  Upload as UploadIcon,
  Add as AddIcon,
  Delete as DeleteIcon,
  Visibility as VisibilityIcon,
  Folder as FolderIcon,
  Inventory as InventoryIcon,
  Refresh as RefreshIcon,
  Close as CloseIcon,
  Description as DescriptionIcon,
  Download as DownloadIcon,
} from '@mui/icons-material';
import axiosService, { getBaseURL } from '../../helpers/axios';

interface OS {
  id: string;
  name: string;
  package_count: number;
}

interface Package {
  id: string;
  display_name: string;
  description: string;
  version_options: string[];
  default_version: string;
  filename: string;
  error?: string;
}

interface TemplateContent {
  display_name?: string;
  description?: string;
  version_options?: string[];
  steps: Array<{
    comment?: string;
    cmd?: string;
  }>;
}

export interface PackageVersion {
  id: string;
  display_name: string;
  description: string;
  version_options: string[];
  default_version: string;
  filename: string;
}

export interface PackageListResponse {
  os_id: string;
  packages: PackageVersion[];
  total_count: number;
}

const TemplateManager: React.FC = () => {
  const [osList, setOsList] = useState<OS[]>([]);
  const [selectedOS, setSelectedOS] = useState<string>('');
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);
  const [activeTab, setActiveTab] = useState<number>(0);
  
  // Upload states
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadOS, setUploadOS] = useState<string>('');
  
  // Create OS states
  const [newOSId, setNewOSId] = useState<string>('');
  const [newOSName, setNewOSName] = useState<string>('');
  
  // Template details
  const [selectedTemplate, setSelectedTemplate] = useState<{os: string, package: string, content: TemplateContent} | null>(null);

  useEffect(() => {
    fetchOSList();
  }, []);

  useEffect(() => {
    if (selectedOS) {
      fetchPackages(selectedOS);
    }
  }, [selectedOS]);

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 5000);
  };

  const fetchOSList = async () => {
    try {
      setLoading(true);
      const response = await axiosService.get<OS[]>(`${getBaseURL()}/ai/linux/os/`);
      if (response.data) {
        const data = response.data;;
        setOsList(data);
      } else {
        showMessage('error', 'Failed to fetch OS list');
      }
    } catch (error) {
      showMessage('error', 'Network error while fetching OS list');
    } finally {
      setLoading(false);
    }
  };

  const fetchPackages = async (osId: string) => {
    try {
      setLoading(true);
       const response = await axiosService.get<PackageListResponse>(`${getBaseURL()}/ai/linux/packages/`, {
          params: { os: osId }
        });
      if (response.data) {
        const data = response.data.packages;
        setPackages(data || []);
      } else {
        showMessage('error', `Failed to fetch packages for ${osId}`);
        setPackages([]);
      }
    } catch (error) {
      showMessage('error', 'Network error while fetching packages');
      setPackages([]);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async () => {
    if (!uploadFile || !uploadOS) {
      showMessage('error', 'Please select a file and OS');
      return;
    }

    const formData = new FormData();
    formData.append('template_file', uploadFile);
    formData.append('os_id', uploadOS);

    try {
      setLoading(true);
      const response = axiosService.post(`${getBaseURL()}/templates/upload/`, formData)

      if (response.data) {
        const data = await response.data();
        showMessage('success', `Template uploaded successfully: ${data.package_name}`);
        setUploadFile(null);
        setUploadOS('');
        
        // Refresh data
        await fetchOSList();
        if (selectedOS === uploadOS) {
          await fetchPackages(uploadOS);
        }
      } else {
        const errorData = await response.data();
        showMessage('error', errorData.error || 'Upload failed');
      }
    } catch (error) {
      showMessage('error', 'Network error during upload');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateOS = async () => {
    if (!newOSId) {
      showMessage('error', 'OS ID is required');
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`${API_BASE}/templates/os/create/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          os_id: newOSId,
          os_name: newOSName || newOSId,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        showMessage('success', `OS directory created: ${data.os_name}`);
        setNewOSId('');
        setNewOSName('');
        
        // Refresh OS list
        await fetchOSList();
      } else {
        const errorData = await response.json();
        showMessage('error', errorData.error || 'Failed to create OS');
      }
    } catch (error) {
      showMessage('error', 'Network error while creating OS');
    } finally {
      setLoading(false);
    }
  };

  const viewTemplate = async (osId: string, packageId: string) => {
    try {
      const response = await fetch(`${API_BASE}/templates/details/?os=${osId}&package=${packageId}`);
      if (response.ok) {
        const data = await response.json();
        setSelectedTemplate({
          os: osId,
          package: packageId,
          content: data.content
        });
      } else {
        showMessage('error', 'Failed to load template details');
      }
    } catch (error) {
      showMessage('error', 'Network error while loading template');
    }
  };

  const deleteTemplate = async (osId: string, packageId: string) => {
    if (!confirm(`Are you sure you want to delete ${packageId} template for ${osId}?`)) {
      return;
    }

    try {
      const response = await fetch(`${API_BASE}/templates/delete/?os=${osId}&package=${packageId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        showMessage('success', `Template ${packageId} deleted successfully`);
        
        // Refresh data
        await fetchOSList();
        if (selectedOS === osId) {
          await fetchPackages(osId);
        }
      } else {
        const errorData = await response.json();
        showMessage('error', errorData.error || 'Failed to delete template');
      }
    } catch (error) {
      showMessage('error', 'Network error while deleting template');
    }
  };

  const downloadTemplate = async (osId: string, packageId: string, filename: string) => {
    try {
      const response = await fetch(`${API_BASE}/templates/download/?os=${osId}&package=${packageId}`);
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        showMessage('success', `Template ${filename} downloaded successfully`);
      } else {
        showMessage('error', 'Failed to download template');
      }
    } catch (error) {
      showMessage('error', 'Network error while downloading template');
    }
  };

  const renderBrowseTab = () => (
    <Box sx={{ mt: 3 }}>
      <Box sx={{ display: 'flex', gap: 2, mb: 3, alignItems: 'flex-end' }}>
        <FormControl sx={{ flex: 1 }}>
          <InputLabel>Select Operating System</InputLabel>
          <Select
            value={selectedOS}
            label="Select Operating System"
            onChange={(e) => setSelectedOS(e.target.value)}
          >
            {osList.map((os) => (
              <MenuItem key={os.id} value={os.id}>
                {os.name} ({os.package_count} packages)
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <Button
          variant="outlined"
          startIcon={loading ? <CircularProgress size={16} /> : <RefreshIcon />}
          onClick={fetchOSList}
          disabled={loading}
        >
          Refresh
        </Button>
      </Box>

      {selectedOS && (
        <Box>
          <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
            <FolderIcon />
            Available Templates for {osList.find(os => os.id === selectedOS)?.name}
          </Typography>
          
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : packages.length > 0 ? (
            <Grid container spacing={2}>
              {packages.map((pkg) => (
                <Grid item xs={12} md={6} lg={4} key={pkg.id}>
                  <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                    <CardContent sx={{ flex: 1 }}>
                      <Typography variant="h6" component="h3" gutterBottom>
                        {pkg.display_name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        {pkg.description}
                      </Typography>
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                        <Typography variant="caption">
                          <strong>Default Version:</strong> {pkg.default_version}
                        </Typography>
                        <Box>
                          <Typography variant="caption" sx={{ mb: 1, display: 'block' }}>
                            <strong>Versions:</strong>
                          </Typography>
                          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                            {pkg.version_options.map((version) => (
                              <Chip key={version} label={version} size="small" />
                            ))}
                          </Box>
                        </Box>
                        <Typography variant="caption">
                          <strong>File:</strong> {pkg.filename}
                        </Typography>
                        {pkg.error && (
                          <Alert severity="error" sx={{ mt: 1 }}>
                            {pkg.error}
                          </Alert>
                        )}
                      </Box>
                    </CardContent>
                    <CardActions>
                      <IconButton 
                        size="small" 
                        color="primary"
                        onClick={() => viewTemplate(selectedOS, pkg.id)}
                        title="View template"
                      >
                        <VisibilityIcon />
                      </IconButton>
                      <IconButton 
                        size="small" 
                        color="success"
                        onClick={() => downloadTemplate(selectedOS, pkg.id, pkg.filename)}
                        title="Download template"
                      >
                        <DownloadIcon />
                      </IconButton>
                      <IconButton 
                        size="small" 
                        color="error"
                        onClick={() => deleteTemplate(selectedOS, pkg.id)}
                        title="Delete template"
                      >
                        <DeleteIcon />
                      </IconButton>
                    </CardActions>
                  </Card>
                </Grid>
              ))}
            </Grid>
          ) : (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <InventoryIcon sx={{ fontSize: 64, color: 'text.disabled', mb: 2 }} />
              <Typography variant="h6" color="text.secondary">
                No templates found for this OS
              </Typography>
            </Box>
          )}
        </Box>
      )}
    </Box>
  );

  const renderUploadTab = () => (
    <Box sx={{ mt: 3, maxWidth: 600 }}>
      <Typography variant="h6" sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
        <UploadIcon />
        Upload New Template
      </Typography>
      
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        <TextField
          type="file"
          label="Select Template File"
          InputLabelProps={{ shrink: true }}
          inputProps={{ accept: '.json' }}
          onChange={(e) => {
            const target = e.target as HTMLInputElement;
            setUploadFile(target.files?.[0] || null);
          }}
          helperText={uploadFile ? `Selected: ${uploadFile.name}` : 'Choose a JSON template file'}
        />
        
        <FormControl>
          <InputLabel>Target Operating System</InputLabel>
          <Select
            value={uploadOS}
            label="Target Operating System"
            onChange={(e) => setUploadOS(e.target.value)}
          >
            {osList.map((os) => (
              <MenuItem key={os.id} value={os.id}>
                {os.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        
        <Button
          variant="contained"
          startIcon={loading ? <CircularProgress size={16} /> : <UploadIcon />}
          onClick={handleFileUpload}
          disabled={loading || !uploadFile || !uploadOS}
          size="large"
        >
          {loading ? 'Uploading...' : 'Upload Template'}
        </Button>
      </Box>
    </Box>
  );

  const renderCreateOSTab = () => (
    <Box sx={{ mt: 3, maxWidth: 600 }}>
      <Typography variant="h6" sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
        <AddIcon />
        Create New OS Directory
      </Typography>
      
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        <TextField
          label="OS ID"
          required
          value={newOSId}
          onChange={(e) => setNewOSId(e.target.value)}
          placeholder="e.g., ubuntu-22.04"
          helperText="Used as the directory name and unique identifier"
        />
        
        <TextField
          label="OS Display Name"
          value={newOSName}
          onChange={(e) => setNewOSName(e.target.value)}
          placeholder="e.g., Ubuntu 22.04 LTS"
          helperText="Optional: Human-readable name (defaults to OS ID)"
        />
        
        <Button
          variant="contained"
          color="success"
          startIcon={loading ? <CircularProgress size={16} /> : <AddIcon />}
          onClick={handleCreateOS}
          disabled={loading || !newOSId}
          size="large"
        >
          {loading ? 'Creating...' : 'Create OS Directory'}
        </Button>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'grey.50' }}>
      <AppBar position="static" elevation={1}>
        <Toolbar>
          <InventoryIcon sx={{ mr: 2 }} />
          <Typography variant="h6" component="h1">
            Template Manager
          </Typography>
        </Toolbar>
      </AppBar>

      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Paper sx={{ p: 3 }}>
          {/* Message */}
          {message && (
            <Alert 
              severity={message.type} 
              onClose={() => setMessage(null)}
              sx={{ mb: 3 }}
            >
              {message.text}
            </Alert>
          )}

          {/* Tabs */}
          <Tabs 
            value={activeTab} 
            onChange={(_, newValue) => setActiveTab(newValue)}
            sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}
          >
            <Tab 
              icon={<VisibilityIcon />} 
              label="Browse Templates" 
              iconPosition="start"
            />
            <Tab 
              icon={<UploadIcon />} 
              label="Upload Template" 
              iconPosition="start"
            />
            <Tab 
              icon={<AddIcon />} 
              label="Create OS" 
              iconPosition="start"
            />
          </Tabs>

          {/* Tab Content */}
          {activeTab === 0 && renderBrowseTab()}
          {activeTab === 1 && renderUploadTab()}
          {activeTab === 2 && renderCreateOSTab()}
        </Paper>

        {/* Template Details Dialog */}
        <Dialog 
          open={!!selectedTemplate} 
          onClose={() => setSelectedTemplate(null)}
          maxWidth="md"
          fullWidth
        >
          <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <DescriptionIcon />
              Template Details: {selectedTemplate?.package}
            </Box>
            <IconButton onClick={() => setSelectedTemplate(null)}>
              <CloseIcon />
            </IconButton>
          </DialogTitle>
          
          <DialogContent>
            {selectedTemplate && (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Basic Information
                    </Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                      <Typography variant="body2">
                        <strong>Display Name:</strong> {selectedTemplate.content.display_name || 'N/A'}
                      </Typography>
                      <Typography variant="body2">
                        <strong>Description:</strong> {selectedTemplate.content.description || 'N/A'}
                      </Typography>
                      <Typography variant="body2">
                        <strong>Available Versions:</strong> {selectedTemplate.content.version_options?.join(', ') || 'N/A'}
                      </Typography>
                    </Box>
                  </CardContent>
                </Card>
                
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Installation Steps
                    </Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      {selectedTemplate.content.steps.map((step, index) => (
                        <Paper key={index} variant="outlined" sx={{ p: 2 }}>
                          {step.comment && (
                            <Typography 
                              variant="body2" 
                              color="primary" 
                              sx={{ mb: 1, fontWeight: 'medium' }}
                            >
                              # {step.comment}
                            </Typography>
                          )}
                          {step.cmd && (
                            <Paper 
                              sx={{ 
                                p: 1.5, 
                                bgcolor: 'grey.900', 
                                color: 'success.light',
                                fontFamily: 'monospace',
                                fontSize: '0.875rem'
                              }}
                            >
                              {step.cmd}
                            </Paper>
                          )}
                        </Paper>
                      ))}
                    </Box>
                  </CardContent>
                </Card>
              </Box>
            )}
          </DialogContent>
          
          <DialogActions>
            <Button onClick={() => setSelectedTemplate(null)}>
              Close
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Box>
  );
};

export default TemplateManager;