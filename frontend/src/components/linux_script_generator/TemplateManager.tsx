import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,  
  Typography,
  Button,
  Tab,
  Tabs,
  Alert,
  Dialog,
  DialogTitle,  
  DialogContent,
  DialogActions,
  IconButton,
  Paper,
  Container,
} from '@mui/material';

import {
  Upload as UploadIcon,
  Add as AddIcon,
  Visibility as VisibilityIcon,
  Close as CloseIcon,
  Description as DescriptionIcon,
} from '@mui/icons-material';

import axiosService, { getBaseURL } from '../../helpers/axios';

import ThemedLayout from '../layout/ThemedLayout';

import CreateOSForm from './CreateOSForm';
import UploadTemplate from './UploadTemplate';
import BrowseTemplates from './BrowserTemplate';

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
      const response = await axiosService.get<OS[]>(`${getBaseURL()}/ai/linux-script-generator/os/`);
      setOsList(response.data || []);
    } catch (error) {
      console.error('Error fetching OS list:', error);
      showMessage('error', 'Network error while fetching OS list');
      setOsList([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchPackages = async (osId: string) => {
    try {
      setLoading(true);
      const response = await axiosService.get<PackageListResponse>(`${getBaseURL()}/ai/linux-script-generator/packages`, {
        params: { os: osId }
      });
      setPackages(response.data?.packages || []);
    } catch (error) {
      console.error('Error fetching packages:', error);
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
      const response = await axiosService.post(`${getBaseURL()}/ai/linux-script-generator/templates/upload/`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      showMessage('success', `Template uploaded successfully: ${response.data.package_name}`);
      setUploadFile(null);
      setUploadOS('');
      
      // Refresh data
      await fetchOSList();
      if (selectedOS === uploadOS) {
        await fetchPackages(uploadOS);
      }
    } catch (error: any) {
      console.error('Error uploading template:', error);
      const errorMessage = error.response?.data?.error || 'Upload failed';
      showMessage('error', errorMessage);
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
      const response = await axiosService.post(`${getBaseURL()}/ai/linux-script-generator/templates/os/create/`, {
        os_id: newOSId,
        os_name: newOSName || newOSId,
      });

      showMessage('success', `OS directory created: ${response.data.os_name}`);
      setNewOSId('');
      setNewOSName('');
      
      // Refresh OS list
      await fetchOSList();
    } catch (error: any) {
      console.error('Error creating OS:', error);
      const errorMessage = error.response?.data?.error || 'Failed to create OS';
      showMessage('error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const viewTemplate = async (osId: string, packageId: string) => {
    try {
      const response = await axiosService.get(`${getBaseURL()}/ai/linux-script-generator/templates/details/`, {
        params: { os: osId, package: packageId }
      });
      
      setSelectedTemplate({
        os: osId,
        package: packageId,
        content: response.data.content
      });
    } catch (error) {
      console.error('Error loading template:', error);
      showMessage('error', 'Network error while loading template');
    }
  };

  const deleteTemplate = async (osId: string, packageId: string) => {
    if (!confirm(`Are you sure you want to delete ${packageId} template for ${osId}?`)) {
      return;
    }

    try {
      await axiosService.delete(`${getBaseURL()}/ai/linux-script-generator/templates/delete/`, {
        params: { os: osId, package: packageId }
      });

      showMessage('success', `Template ${packageId} deleted successfully`);
      
      // Refresh data
      await fetchOSList();
      if (selectedOS === osId) {
        await fetchPackages(osId);
      }
    } catch (error: any) {
      console.error('Error deleting template:', error);
      const errorMessage = error.response?.data?.error || 'Failed to delete template';
      showMessage('error', errorMessage);
    }
  };

  const downloadTemplate = async (osId: string, packageId: string, filename: string) => {
    try {
      const response = await axiosService.get(`${getBaseURL()}/ai/linux-script-generator/templates/download/`, {
        params: { os: osId, package: packageId },
        responseType: 'blob'
      });
      
      const blob = new Blob([response.data]);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      showMessage('success', `Template ${filename} downloaded successfully`);
    } catch (error) {
      console.error('Error downloading template:', error);
      showMessage('error', 'Network error while downloading template');
    }
  };

  const renderBrowseTab = () => (
    <BrowseTemplates
      selectedOS={selectedOS}
      setSelectedOS={setSelectedOS}
      osList={osList}
      packages={packages}
      loading={loading}
      fetchOSList={fetchOSList}
      viewTemplate={viewTemplate}
      downloadTemplate={downloadTemplate}
      deleteTemplate={deleteTemplate}
    />
  );

  const renderUploadTab = () => (
    <UploadTemplate
      osList={osList}
      uploadFile={uploadFile}
      uploadOS={uploadOS}
      setUploadFile={setUploadFile}
      setUploadOS={setUploadOS}
      handleFileUpload={handleFileUpload}
      loading={loading}
    />
  );

  const renderCreateOSTab = () => (
    <CreateOSForm
      newOSId={newOSId}
      newOSName={newOSName}
      setNewOSId={setNewOSId}
      setNewOSName={setNewOSName}
      handleCreateOS={handleCreateOS}
      loading={loading}
    />
  );


  return (
    <ThemedLayout>
      <Box sx={{ minHeight: '100vh', bgcolor: 'inherit' }}>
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
    </ThemedLayout>
  );
};

export default TemplateManager;