import React, { useState, useEffect, useCallback } from 'react';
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
  Button,
  TextField,
  Snackbar,
} from '@mui/material';
import { Close as CloseIcon, Save, ContentCopy } from '@mui/icons-material';

import axiosService, { getBaseURL } from '../../helpers/axios';
import ThemedLayout from '../layout/ThemedLayout';
import ManageOS from './CreateOSForm';
import UploadTemplate from './UploadTemplate';
import BrowseTemplates from './BrowserTemplate';

interface OS { id: string; name: string; package_count: number; }
interface Package {
  id: string;
  display_name: string;
  description: string;
  default_version: string;
  version_options: string[];
  filename: string;
}

const BASE = () => `${getBaseURL()}/ai/linux-script-generator`;

const TemplateManager: React.FC = () => {
  const [tab, setTab] = useState(0);
  const [osList, setOsList] = useState<OS[]>([]);
  const [selectedOS, setSelectedOS] = useState('');
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [newOSId, setNewOSId] = useState('');
  const [newOSName, setNewOSName] = useState('');

  const [viewOpen, setViewOpen] = useState(false);
  const [viewTitle, setViewTitle] = useState('');
  const [viewRaw, setViewRaw] = useState('');
  const [editMode, setEditMode] = useState(false);
  const [editBuffer, setEditBuffer] = useState('');
  const [editPkg, setEditPkg] = useState('');
  const [editOsId, setEditOsId] = useState('');

  const [snack, setSnack] = useState('');

  const flash = useCallback((type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
  }, []);

  /* ── data fetchers ──────────────────────────────── */

  const fetchOSList = useCallback(async () => {
    try {
      const r = await axiosService.get(`${BASE()}/os/`);
      setOsList(r.data);
    } catch { flash('error', 'Failed to fetch OS list'); }
  }, [flash]);

  const fetchPackages = useCallback(async (os: string) => {
    setLoading(true);
    try {
      const r = await axiosService.get(`${BASE()}/packages`, { params: { os } });
      setPackages(r.data.packages || []);
    } catch { flash('error', 'Failed to fetch packages'); }
    finally { setLoading(false); }
  }, [flash]);

  useEffect(() => { fetchOSList(); }, [fetchOSList]);
  useEffect(() => { if (selectedOS) fetchPackages(selectedOS); }, [selectedOS, fetchPackages]);

  /* ── OS actions ─────────────────────────────────── */

  const handleCreateOS = async () => {
    if (!newOSId.trim()) return;
    setLoading(true);
    try {
      await axiosService.post(`${BASE()}/os/create/`, {
        os_id: newOSId.trim(),
        os_name: newOSName.trim() || newOSId.trim(),
      });
      flash('success', `OS "${newOSId.trim()}" created`);
      setNewOSId('');
      setNewOSName('');
      fetchOSList();
    } catch { flash('error', 'Failed to create OS'); }
    finally { setLoading(false); }
  };

  const editOS = async (osId: string, newName: string) => {
    try {
      await axiosService.put(`${BASE()}/os/${osId}/`, { os_name: newName });
      flash('success', 'OS renamed');
      fetchOSList();
    } catch { flash('error', 'Failed to rename OS'); }
  };

  const deleteOS = async (osId: string) => {
    try {
      await axiosService.delete(`${BASE()}/os/${osId}/delete/`);
      flash('success', `OS "${osId}" deleted`);
      if (selectedOS === osId) { setSelectedOS(''); setPackages([]); }
      fetchOSList();
    } catch { flash('error', 'Failed to delete OS'); }
  };

  /* ── template actions ───────────────────────────── */

  const viewTemplate = async (osId: string, pkgId: string) => {
    try {
      const r = await axiosService.get(`${BASE()}/templates/details/`, {
        params: { os: osId, package: pkgId },
      });
      setViewRaw(r.data.raw || JSON.stringify(r.data.content, null, 2));
      setViewTitle(`${osId} / ${pkgId}`);
      setEditOsId(osId);
      setEditPkg(pkgId);
      setEditBuffer(r.data.raw || '');
      setEditMode(false);
      setViewOpen(true);
    } catch { flash('error', 'Failed to load template'); }
  };

  const saveEdit = async () => {
    try {
      await axiosService.put(`${BASE()}/templates/update/`, {
        os_id: editOsId,
        package_id: editPkg,
        yaml_content: editBuffer,
      });
      flash('success', 'Template updated');
      setViewOpen(false);
      if (editOsId === selectedOS) fetchPackages(selectedOS);
    } catch { flash('error', 'Failed to update template'); }
  };

  const downloadTemplate = async (osId: string, pkgId: string, filename: string) => {
    try {
      const r = await axiosService.get(`${BASE()}/templates/download/`, {
        params: { os: osId, package: pkgId },
        responseType: 'blob',
      });
      const url = URL.createObjectURL(new Blob([r.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || `${pkgId}.yaml`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch { flash('error', 'Download failed'); }
  };

  const deleteTemplate = async (osId: string, pkgId: string) => {
    if (!confirm(`Delete template "${pkgId}"?`)) return;
    try {
      await axiosService.delete(`${BASE()}/templates/delete/`, {
        params: { os: osId, package: pkgId },
      });
      flash('success', 'Template deleted');
      fetchPackages(osId);
      fetchOSList();
    } catch { flash('error', 'Delete failed'); }
  };

  /* ── upload handlers ────────────────────────────── */

  const handleFileUpload = async (osId: string, file: File) => {
    setLoading(true);
    const fd = new FormData();
    fd.append('template_file', file);
    fd.append('os_id', osId);
    try {
      await axiosService.post(`${BASE()}/templates/upload/`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      flash('success', 'Template uploaded');
      if (osId === selectedOS) fetchPackages(selectedOS);
      fetchOSList();
    } catch { flash('error', 'Upload failed'); }
    finally { setLoading(false); }
  };

  const handlePasteUpload = async (osId: string, packageName: string, yamlContent: string) => {
    setLoading(true);
    try {
      await axiosService.post(`${BASE()}/templates/upload/`, {
        os_id: osId,
        package_name: packageName,
        yaml_content: yamlContent,
      });
      flash('success', 'Template created');
      if (osId === selectedOS) fetchPackages(selectedOS);
      fetchOSList();
    } catch { flash('error', 'Failed to create template'); }
    finally { setLoading(false); }
  };

  /* ── render ─────────────────────────────────────── */

  return (
    <ThemedLayout backTo={{ label: 'Script Generator', path: '/ai/linux-script-generator/' }}>
      <Box sx={{ mb: 3 }}>
        <Typography
          variant="h4"
          fontWeight={700}
          gutterBottom
          sx={{ fontFamily: '"JetBrains Mono", monospace', color: '#e2e8f0' }}
        >
          Template Manager
        </Typography>
        <Typography variant="body1" sx={{ color: '#94a3b8' }}>
          Manage operating systems and their package templates
        </Typography>
      </Box>

      {message && (
        <Alert severity={message.type} sx={{ mb: 2 }} onClose={() => setMessage(null)}>
          {message.text}
        </Alert>
      )}

      <Paper
        elevation={0}
        sx={{
          mb: 3,
          background: 'rgba(15,15,35,0.4)',
          border: '1px solid rgba(99,102,241,0.08)',
        }}
      >
        <Tabs
          value={tab}
          onChange={(_, v) => setTab(v)}
          sx={{
            '& .MuiTab-root': { fontFamily: '"JetBrains Mono", monospace', fontSize: '0.82rem' },
          }}
        >
          <Tab label="Browse" />
          <Tab label="Add Template" />
          <Tab label="Manage OS" />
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
          fetchPackages={fetchPackages}
          viewTemplate={viewTemplate}
          downloadTemplate={downloadTemplate}
          deleteTemplate={deleteTemplate}
          editOS={editOS}
          deleteOS={deleteOS}
        />
      )}

      {tab === 1 && (
        <UploadTemplate
          osList={osList}
          loading={loading}
          handleFileUpload={handleFileUpload}
          handlePasteUpload={handlePasteUpload}
        />
      )}

      {tab === 2 && (
        <ManageOS
          osList={osList}
          newOSId={newOSId}
          newOSName={newOSName}
          setNewOSId={setNewOSId}
          setNewOSName={setNewOSName}
          handleCreateOS={handleCreateOS}
          editOS={editOS}
          deleteOS={deleteOS}
          loading={loading}
        />
      )}

      {/* ── View / Edit dialog ───────────────────────── */}
      <Dialog open={viewOpen} onClose={() => setViewOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {viewTitle}
          <Box sx={{ display: 'flex', gap: 0.5 }}>
            <IconButton
              size="small"
              onClick={() => { navigator.clipboard.writeText(editMode ? editBuffer : viewRaw); setSnack('Copied'); }}
              title="Copy"
            >
              <ContentCopy fontSize="small" />
            </IconButton>
            <IconButton size="small" onClick={() => setViewOpen(false)}><CloseIcon /></IconButton>
          </Box>
        </DialogTitle>
        <DialogContent>
          {editMode ? (
            <TextField
              fullWidth
              multiline
              minRows={14}
              maxRows={28}
              value={editBuffer}
              onChange={(e) => setEditBuffer(e.target.value)}
              InputProps={{
                sx: { fontFamily: '"JetBrains Mono", monospace', fontSize: '0.82rem' },
              }}
            />
          ) : (
            <Box
              component="pre"
              sx={{
                p: 2,
                fontFamily: '"JetBrains Mono", monospace',
                fontSize: '0.82rem',
                whiteSpace: 'pre-wrap',
                overflow: 'auto',
                maxHeight: 480,
                color: '#cbd5e1',
                background: 'rgba(0,0,0,0.2)',
                borderRadius: 1.5,
              }}
            >
              {viewRaw}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          {editMode ? (
            <>
              <Button onClick={() => { setEditMode(false); setEditBuffer(viewRaw); }}>Cancel</Button>
              <Button variant="contained" startIcon={<Save />} onClick={saveEdit}>Save</Button>
            </>
          ) : (
            <>
              <Button onClick={() => setViewOpen(false)}>Close</Button>
              <Button variant="outlined" onClick={() => setEditMode(true)}>Edit</Button>
            </>
          )}
        </DialogActions>
      </Dialog>

      <Snackbar
        open={!!snack}
        autoHideDuration={2000}
        onClose={() => setSnack('')}
        message={snack}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      />
    </ThemedLayout>
  );
};

export default TemplateManager;
