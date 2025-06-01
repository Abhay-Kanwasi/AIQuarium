import React from 'react';
import { Box, Button, CircularProgress, TextField, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';

interface CreateOSFormProps {
  newOSId: string;
  newOSName: string;
  setNewOSId: (id: string) => void;
  setNewOSName: (name: string) => void;
  handleCreateOS: () => void;
  loading: boolean;
}

const CreateOSForm: React.FC<CreateOSFormProps> = ({
  newOSId,
  newOSName,
  setNewOSId,
  setNewOSName,
  handleCreateOS,
  loading,
}) => {
  return (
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
};

export default CreateOSForm;
