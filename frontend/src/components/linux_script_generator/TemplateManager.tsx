import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Tab,
  Tabs,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Paper,
} from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';

import axiosService, { getBaseURL } from '../../helpers/axios';
import ThemedLayout from '../layout/ThemedLayout';
import CreateOSForm from './CreateOSForm';
import UploadTemplate from './UploadTemplate';
import BrowseTemplates from './BrowserTemplate';

interface OS { id: string; name: string; }
interface Package { id: string; name: string; filename: string; }

const TemplateManager: React.FC = () => {
  const [tab, setTab] = useState(0);
  const [osList, setOsList] = useState<OS[]>([]);
  const [selectedOS, setSelectedOS] = useState('');
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [newOSId, setNewOSId] = useState('');
  const [newOSName, setNewOSName] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadOS, setUploadOS] = useState('');

  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [viewContent, setViewContent] = useState('');
  const [viewTitle, setViewTitle] = useState('');

  useEffect(() => { fetchOSList(); }, []);
  useEffect(() => { if (selectedOS) fetchPackages(selectedOS); }, [selectedOS]);

  const fetchOSList = async () => {
    try {
      const resp = await axiosService.get(`${getBaseURL()}/ai/linux-script-generator/os/`);
      setOsList(resp.data);
    } catch { setMessage({ type: 'error', text: 'Failed to fetch OS list' }); }
  };

  const fetchPackages = async (os: string) => {
    setLoading(true);
    try {
      const resp = await axiosService.get(`${getBaseURL()}/ai/linux-script-generator/packages`, { params: { os } });
      setPackages(resp.data.packages || []);
    } catch { setMessage({ type: 'error', text: 'Failed to fetch packages' }); }
    finally { setLoading(false); }
  };

  const handleCreateOS = async () => {
    if (!newOSId) return;
    setLoading(true);
    try {
      await axiosService.post(`${getBaseURL()}/ai/linux-script-generator/templates/os/create/`, { os_id: newOSId, os_name: newOSName || newOSId });
      setMessage({ type: 'success', text: `OS "${newOSId}" created` });
      setNewOSId(''); setNewOSName('');
      fetchOSList();
    } catch { setMessage({ type: 'error', text: 'Failed to create OS' }); }
    finally { setLoading(false); }
  };

  const handleFileUpload = async () => {
    if (!uploadFile || !uploadOS) return;
    setLoading(true);
    const formData = new FormData();
    formData.append('file', uploadFile);
    formData.append('os', uploadOS);
    try {
      await axiosService.post(`${getBaseURL()}/ai/linux-script-generator/templates/upload/`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setMessage({ type: 'success', text: 'Template uploaded!' });
      setUploadFile(null);
      if (uploadOS === selectedOS) fetchPackages(selectedOS);
    } catch { setMessage({ type: 'error', text: 'Upload failed' }); }
    finally { setLoading(false); }
  };

  const viewTemplate = async (pkg: Package) => {
    try {
      const resp = await axiosService.get(`${getBaseURL()}/ai/linux-script-generator/templates/details/`, { params: { os: selectedOS, package: pkg.id } });
      setViewContent(typeof resp.data === 'string' ? resp.data : JSON.stringify(resp.data, null, 2));
      setViewTitle(`${selectedOS} / ${pkg.name}`);
      setViewDialogOpen(true);
    } catch { setMessage({ type: 'error', text: 'Failed to load template' }); }
  };

  const downloadTemplate = async (pkg: Package) => {
    try {
      const resp = await axiosService.get(`${getBaseURL()}/ai/linux-script-generator/templates/download/`, { params: { os: selectedOS, package: pkg.id }, responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([resp.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = pkg.filename || `${pkg.id}.yaml`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch { setMessage({ type: 'error', text: 'Download failed' }); }
  };

  const deleteTemplate = async (pkg: Package) => {
    if (!confirm(`Delete template "${pkg.name}"?`)) return;
    try {
      await axiosService.delete(`${getBaseURL()}/ai/linux-script-generator/templates/delete/`, { params: { os: selectedOS, package: pkg.id } });
      setMessage({ type: 'success', text: 'Template deleted' });
      fetchPackages(selectedOS);
    } catch { setMessage({ type: 'error', text: 'Delete failed' }); }
  };

  return (
    <ThemedLayout>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" fontWeight={700} gutterBottom>Template Manager</Typography>
        <Typography variant="body1" color="text.secondary">
          Create OS directories, upload templates, and browse existing ones
        </Typography>
      </Box>

      {message && (
        <Alert severity={message.type} sx={{ mb: 2 }} onClose={() => setMessage(null)}>
          {message.text}
        </Alert>
      )}

      <Paper elevation={0} sx={{ mb: 3 }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)}>
          <Tab label="Browse" />
          <Tab label="Upload" />
          <Tab label="Create OS" />
        </Tabs>
      </Paper>

      {tab === 0 && (
        <BrowseTemplates
          selectedOS={selectedOS}
          osList={osList}
          packages={packages}
          loading={loading}
          setSelectedOS={setSelectedOS}
          fetchOSList={fetchOSList}
          viewTemplate={viewTemplate}
          downloadTemplate={downloadTemplate}
          deleteTemplate={deleteTemplate}
        />
      )}

      {tab === 1 && (
        <UploadTemplate
          osList={osList}
          uploadFile={uploadFile}
          uploadOS={uploadOS}
          setUploadFile={setUploadFile}
          setUploadOS={setUploadOS}
          handleFileUpload={handleFileUpload}
          loading={loading}
        />
      )}

      {tab === 2 && (
        <CreateOSForm
          newOSId={newOSId}
          newOSName={newOSName}
          setNewOSId={setNewOSId}
          setNewOSName={setNewOSName}
          handleCreateOS={handleCreateOS}
          loading={loading}
        />
      )}

      <Dialog open={viewDialogOpen} onClose={() => setViewDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {viewTitle}
          <IconButton onClick={() => setViewDialogOpen(false)} size="small"><CloseIcon /></IconButton>
        </DialogTitle>
        <DialogContent>
          <Box component="pre" sx={{ p: 2, fontFamily: 'monospace', fontSize: '0.85rem', whiteSpace: 'pre-wrap', overflow: 'auto', maxHeight: 500 }}>
            {viewContent}
          </Box>
        </DialogContent>
        <DialogActions>
          <button onClick={() => setViewDialogOpen(false)}>Close</button>
        </DialogActions>
      </Dialog>
    </ThemedLayout>
  );
};

export default TemplateManager;
