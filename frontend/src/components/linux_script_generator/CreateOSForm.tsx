import React, { useState } from 'react';
import {
  Box,
  Button,
  CircularProgress,
  TextField,
  Typography,
  IconButton,
  Tooltip,
  Divider,
  Paper,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Dns as DnsIcon,
  Check as CheckIcon,
  Close as CloseIcon,
} from '@mui/icons-material';

interface OS {
  id: string;
  name: string;
  package_count: number;
}

interface ManageOSProps {
  osList: OS[];
  newOSId: string;
  newOSName: string;
  setNewOSId: (id: string) => void;
  setNewOSName: (name: string) => void;
  handleCreateOS: () => void;
  editOS: (osId: string, newName: string) => Promise<void>;
  deleteOS: (osId: string) => Promise<void>;
  loading: boolean;
}

const ManageOS: React.FC<ManageOSProps> = ({
  osList, newOSId, newOSName, setNewOSId, setNewOSName,
  handleCreateOS, editOS, deleteOS, loading,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const startEdit = (os: OS) => {
    setEditingId(os.id);
    setEditName(os.name);
  };

  const confirmEdit = async () => {
    if (editingId && editName.trim()) {
      await editOS(editingId, editName.trim());
      setEditingId(null);
      setEditName('');
    }
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditName('');
  };

  const handleDelete = async (osId: string) => {
    await deleteOS(osId);
    setDeleteConfirm(null);
  };

  return (
    <Box>
      {/* ── Create section ───────────────────────────── */}
      <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1, color: '#e2e8f0' }}>
        <AddIcon />
        Add New OS
      </Typography>

      <Box sx={{ display: 'flex', gap: 2, mb: 4, flexWrap: 'wrap', maxWidth: 640 }}>
        <TextField
          label="OS ID"
          required
          size="small"
          value={newOSId}
          onChange={(e) => setNewOSId(e.target.value)}
          placeholder="e.g. ubuntu-24.04"
          helperText="Directory name / unique identifier"
          sx={{ flex: 1, minWidth: 180 }}
        />
        <TextField
          label="Display Name"
          size="small"
          value={newOSName}
          onChange={(e) => setNewOSName(e.target.value)}
          placeholder="e.g. Ubuntu 24.04 LTS"
          helperText="Human-readable name (defaults to OS ID)"
          sx={{ flex: 1, minWidth: 180 }}
        />
        <Button
          variant="contained"
          startIcon={loading ? <CircularProgress size={16} /> : <AddIcon />}
          onClick={handleCreateOS}
          disabled={loading || !newOSId.trim()}
          sx={{ height: 40, alignSelf: 'flex-start', mt: '2px' }}
        >
          Create
        </Button>
      </Box>

      <Divider sx={{ mb: 3, borderColor: 'rgba(99,102,241,0.1)' }} />

      {/* ── OS list ──────────────────────────────────── */}
      <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1, color: '#e2e8f0' }}>
        <DnsIcon />
        All Operating Systems
      </Typography>

      {osList.length === 0 ? (
        <Typography sx={{ color: '#64748b', py: 4, textAlign: 'center' }}>
          No operating systems found. Create one above.
        </Typography>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {osList.map((os) => (
            <Paper
              key={os.id}
              elevation={0}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 2,
                px: 2.5,
                py: 1.5,
                background: 'rgba(15,15,35,0.5)',
                border: '1px solid rgba(99,102,241,0.08)',
                borderRadius: 2,
                '&:hover': { borderColor: 'rgba(99,102,241,0.2)' },
                transition: 'border-color 0.2s',
              }}
            >
              {editingId === os.id ? (
                <>
                  <TextField
                    size="small"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    autoFocus
                    sx={{ flex: 1 }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') confirmEdit();
                      if (e.key === 'Escape') cancelEdit();
                    }}
                  />
                  <Tooltip title="Save">
                    <IconButton size="small" onClick={confirmEdit} sx={{ color: '#34d399' }}>
                      <CheckIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Cancel">
                    <IconButton size="small" onClick={cancelEdit} sx={{ color: '#94a3b8' }}>
                      <CloseIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </>
              ) : (
                <>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="subtitle1" sx={{ color: '#e2e8f0', fontWeight: 600 }}>
                      {os.name}
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#64748b' }}>
                      ID: {os.id}
                    </Typography>
                  </Box>
                  <Chip
                    label={`${os.package_count} package${os.package_count !== 1 ? 's' : ''}`}
                    size="small"
                    sx={{ fontSize: '0.72rem' }}
                  />
                  <Tooltip title="Rename">
                    <IconButton size="small" onClick={() => startEdit(os)} sx={{ color: '#818cf8' }}>
                      <EditIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Delete OS">
                    <IconButton size="small" onClick={() => setDeleteConfirm(os.id)} sx={{ color: '#ef4444' }}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </>
              )}
            </Paper>
          ))}
        </Box>
      )}

      {/* ── Delete confirmation ──────────────────────── */}
      <Dialog open={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Delete OS</DialogTitle>
        <DialogContent>
          <Typography>
            This will permanently delete <strong>{deleteConfirm}</strong> and{' '}
            <strong>all templates</strong> inside it. This cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteConfirm(null)}>Cancel</Button>
          <Button
            variant="contained"
            color="error"
            onClick={() => deleteConfirm && handleDelete(deleteConfirm)}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ManageOS;
