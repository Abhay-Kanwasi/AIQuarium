// src/components/templates/UploadTemplate.tsx
import React from 'react';
import {
  Box, Button, CircularProgress, FormControl, InputLabel, MenuItem,
  Select, TextField, Typography
} from '@mui/material';
import UploadIcon from '@mui/icons-material/Upload';
import TemplateUploadInstructions from './TemplateUploadInstructions';

interface OS {
  id: string;
  name: string;
}

interface UploadTemplateProps {
  osList: OS[];
  uploadFile: File | null;
  uploadOS: string;
  setUploadFile: (file: File | null) => void;
  setUploadOS: (os: string) => void;
  handleFileUpload: () => void;
  loading: boolean;
}

const UploadTemplate: React.FC<UploadTemplateProps> = ({
  osList,
  uploadFile,
  uploadOS,
  setUploadFile,
  setUploadOS,
  handleFileUpload,
  loading,
}) => {
  return (
    <Box sx={{ mt: 3, maxWidth: 600 }}>
      <Typography variant="h6" sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
        <UploadIcon />
        Upload New Template
      </Typography>
      <TemplateUploadInstructions />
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
};

export default UploadTemplate;
