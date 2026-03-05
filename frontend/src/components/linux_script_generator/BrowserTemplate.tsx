import React, { useState } from 'react';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Grid,
  Typography,
  Alert,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  SelectChangeEvent,
  Card,
  CardActions,
  CardContent,
  IconButton,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tooltip,
} from '@mui/material';
import {
  Folder as FolderIcon,
  Refresh as RefreshIcon,
  Visibility as VisibilityIcon,
  Download as DownloadIcon,
  Delete as DeleteIcon,
  Edit as EditIcon,
  Inventory as InventoryIcon,
} from '@mui/icons-material';

interface OS {
  id: string;
  name: string;
  package_count: number;
}

interface Package {
  id: string;
  display_name: string;
  description: string;
  default_version: string;
  version_options: string[];
  filename: string;
}

interface BrowseTemplatesProps {
  selectedOS: string;
  osList: OS[];
  packages: Package[];
  loading: boolean;
  setSelectedOS: (value: string) => void;
  fetchOSList: () => void;
  fetchPackages: (os: string) => void;
  viewTemplate: (osId: string, pkgId: string) => void;
  downloadTemplate: (osId: string, pkgId: string, filename: string) => void;
  deleteTemplate: (osId: string, pkgId: string) => void;
  editOS: (osId: string, newName: string) => Promise<void>;
  deleteOS: (osId: string) => Promise<void>;
}

const BrowseTemplates: React.FC<BrowseTemplatesProps> = ({
  selectedOS, osList, packages, loading,
  setSelectedOS, fetchOSList, fetchPackages, viewTemplate,
  downloadTemplate, deleteTemplate, editOS, deleteOS,
}) => {
  const [editingOS, setEditingOS] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  const startEditOS = (os: OS) => {
    setEditingOS(os.id);
    setEditName(os.name);
  };

  const confirmEditOS = async () => {
    if (editingOS && editName.trim()) {
      await editOS(editingOS, editName.trim());
      setEditingOS(null);
      setEditName('');
    }
  };

  const handleDeleteOS = async (osId: string) => {
    if (!confirm(`Delete OS "${osId}" and ALL its templates? This cannot be undone.`)) return;
    await deleteOS(osId);
    if (selectedOS === osId) setSelectedOS('');
  };

  const osObj = osList.find((o) => o.id === selectedOS);

  return (
    <Box>
      {/* ── OS Selector Row ─────────────────────────── */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <FormControl sx={{ flex: 1, minWidth: 220 }}>
          <InputLabel>Select Operating System</InputLabel>
          <Select
            value={selectedOS}
            label="Select Operating System"
            onChange={(e: SelectChangeEvent<string>) => setSelectedOS(e.target.value)}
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
          onClick={() => { fetchOSList(); if (selectedOS) fetchPackages(selectedOS); }}
          disabled={loading}
          sx={{ height: 40 }}
        >
          Refresh
        </Button>
      </Box>

      {/* ── OS Actions ──────────────────────────────── */}
      {selectedOS && osObj && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
          <FolderIcon sx={{ color: '#6366f1' }} />
          <Typography variant="h6" sx={{ flex: 1 }}>
            {osObj.name}
          </Typography>
          <Tooltip title="Rename OS">
            <IconButton size="small" onClick={() => startEditOS(osObj)} sx={{ color: '#818cf8' }}>
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete OS and all templates">
            <IconButton size="small" onClick={() => handleDeleteOS(selectedOS)} sx={{ color: '#ef4444' }}>
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      )}

      {/* ── Edit OS dialog ──────────────────────────── */}
      <Dialog open={!!editingOS} onClose={() => setEditingOS(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Rename OS</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Display Name"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            sx={{ mt: 1 }}
            autoFocus
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditingOS(null)}>Cancel</Button>
          <Button variant="contained" onClick={confirmEditOS} disabled={!editName.trim()}>Save</Button>
        </DialogActions>
      </Dialog>

      {/* ── Package Cards ───────────────────────────── */}
      {selectedOS && (
        loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        ) : packages.length > 0 ? (
          <Grid container spacing={2}>
            {packages.map((pkg) => (
              <Grid item xs={12} sm={6} lg={4} key={pkg.id}>
                <Card
                  sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    background: 'rgba(15,15,35,0.6)',
                    border: '1px solid rgba(99,102,241,0.08)',
                    backdropFilter: 'blur(12px)',
                  }}
                >
                  <CardContent sx={{ flex: 1 }}>
                    <Typography variant="subtitle1" fontWeight={600} gutterBottom sx={{ color: '#e2e8f0' }}>
                      {pkg.display_name}
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#94a3b8', mb: 1.5 }}>
                      {pkg.description}
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#64748b' }}>
                      Default: {pkg.default_version}
                    </Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 1 }}>
                      {pkg.version_options.map((v) => (
                        <Chip key={v} label={v} size="small" sx={{ fontSize: '0.7rem' }} />
                      ))}
                    </Box>
                  </CardContent>
                  <CardActions sx={{ justifyContent: 'flex-end', px: 1.5, pb: 1.5 }}>
                    <Tooltip title="View"><IconButton size="small" onClick={() => viewTemplate(selectedOS, pkg.id)} sx={{ color: '#818cf8' }}><VisibilityIcon fontSize="small" /></IconButton></Tooltip>
                    <Tooltip title="Download"><IconButton size="small" onClick={() => downloadTemplate(selectedOS, pkg.id, pkg.filename)} sx={{ color: '#34d399' }}><DownloadIcon fontSize="small" /></IconButton></Tooltip>
                    <Tooltip title="Delete"><IconButton size="small" onClick={() => deleteTemplate(selectedOS, pkg.id)} sx={{ color: '#ef4444' }}><DeleteIcon fontSize="small" /></IconButton></Tooltip>
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>
        ) : (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <InventoryIcon sx={{ fontSize: 64, color: 'text.disabled', mb: 2 }} />
            <Typography variant="h6" color="text.secondary">No templates found for this OS</Typography>
          </Box>
        )
      )}
    </Box>
  );
};

export default BrowseTemplates;
