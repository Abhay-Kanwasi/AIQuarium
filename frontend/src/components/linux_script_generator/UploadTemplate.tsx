import React, { useState } from 'react';
import {
  Box,
  Button,
  CircularProgress,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
  ToggleButton,
  ToggleButtonGroup,
  Paper,
  IconButton,
  Tooltip,
} from '@mui/material';
import { Upload as UploadIcon, ContentCopy } from '@mui/icons-material';

interface OS {
  id: string;
  name: string;
}

interface UploadTemplateProps {
  osList: OS[];
  loading: boolean;
  handleFileUpload: (osId: string, file: File) => Promise<void>;
  handlePasteUpload: (osId: string, packageName: string, yamlContent: string) => Promise<void>;
}

const EXAMPLE_YAML = `display_name: "Redis"
description: "In-memory data store for caching and message brokering"
version_options: ["latest", "7.2", "7.0", "6.2"]
default_version: "latest"

steps:
  - comment: "Update package index"
    cmd: "sudo apt update"

  - comment: "Install Redis server"
    cmd: "sudo apt install -y redis-server"

  - comment: "Enable Redis to start on boot"
    cmd: "sudo systemctl enable redis-server"

  - comment: "Start Redis service"
    cmd: "sudo systemctl start redis-server"

  - comment: "Verify Redis is running"
    cmd: "redis-cli ping"`;

const UploadTemplate: React.FC<UploadTemplateProps> = ({
  osList, loading, handleFileUpload, handlePasteUpload,
}) => {
  const [mode, setMode] = useState<'file' | 'paste'>('file');
  const [selectedOS, setSelectedOS] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [packageName, setPackageName] = useState('');
  const [yamlContent, setYamlContent] = useState('');
  const [copied, setCopied] = useState(false);

  const copyExample = () => {
    navigator.clipboard.writeText(EXAMPLE_YAML);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const loadExample = () => {
    setYamlContent(EXAMPLE_YAML);
    if (!packageName) setPackageName('redis');
  };

  const submit = async () => {
    if (!selectedOS) return;
    if (mode === 'file' && file) {
      await handleFileUpload(selectedOS, file);
      setFile(null);
    } else if (mode === 'paste' && yamlContent.trim() && packageName.trim()) {
      await handlePasteUpload(selectedOS, packageName.trim(), yamlContent.trim());
      setYamlContent('');
      setPackageName('');
    }
  };

  const canSubmit =
    !!selectedOS &&
    (mode === 'file' ? !!file : !!(yamlContent.trim() && packageName.trim()));

  return (
    <Box>
      <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1, color: '#e2e8f0' }}>
        <UploadIcon />
        Add New Template
      </Typography>

      {/* ── Example ────────────────────────────────── */}
      <Paper
        elevation={0}
        sx={{
          p: 2, mb: 3,
          background: 'rgba(15,15,35,0.5)',
          border: '1px solid rgba(99,102,241,0.12)',
          borderRadius: 2,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
          <Typography variant="subtitle2" sx={{ color: '#94a3b8' }}>
            Example template (YAML)
          </Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Tooltip title={copied ? 'Copied!' : 'Copy example'}>
              <IconButton size="small" onClick={copyExample} sx={{ color: '#818cf8' }}>
                <ContentCopy fontSize="small" />
              </IconButton>
            </Tooltip>
            {mode === 'paste' && (
              <Button size="small" variant="text" onClick={loadExample} sx={{ fontSize: '0.75rem' }}>
                Load into editor
              </Button>
            )}
          </Box>
        </Box>
        <Box
          component="pre"
          sx={{
            p: 1.5,
            borderRadius: 1.5,
            background: 'rgba(0,0,0,0.3)',
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: '0.78rem',
            lineHeight: 1.6,
            color: '#cbd5e1',
            overflow: 'auto',
            maxHeight: 260,
            m: 0,
          }}
        >
          {EXAMPLE_YAML}
        </Box>
        <Typography variant="caption" sx={{ display: 'block', mt: 1, color: '#64748b' }}>
          Root must be a dictionary with a "steps" list. Each step has "cmd" (required) and "comment" (optional).
          Fields like display_name, description, version_options, and default_version are used in the UI.
        </Typography>
      </Paper>

      {/* ── Mode toggle ────────────────────────────── */}
      <ToggleButtonGroup
        value={mode}
        exclusive
        onChange={(_, v) => { if (v) setMode(v); }}
        size="small"
        sx={{ mb: 3 }}
      >
        <ToggleButton value="file">Upload File</ToggleButton>
        <ToggleButton value="paste">Paste YAML</ToggleButton>
      </ToggleButtonGroup>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, maxWidth: 640 }}>
        <FormControl fullWidth>
          <InputLabel>Target Operating System</InputLabel>
          <Select
            value={selectedOS}
            label="Target Operating System"
            onChange={(e) => setSelectedOS(e.target.value)}
          >
            {osList.map((os) => (
              <MenuItem key={os.id} value={os.id}>{os.name}</MenuItem>
            ))}
          </Select>
        </FormControl>

        {mode === 'file' ? (
          <TextField
            type="file"
            label="Template File"
            InputLabelProps={{ shrink: true }}
            inputProps={{ accept: '.yaml,.yml' }}
            onChange={(e) => {
              const t = e.target as HTMLInputElement;
              setFile(t.files?.[0] || null);
            }}
            helperText={file ? `Selected: ${file.name}` : 'Choose a .yaml or .yml file'}
          />
        ) : (
          <>
            <TextField
              label="Package Name"
              value={packageName}
              onChange={(e) => setPackageName(e.target.value)}
              placeholder="e.g. redis"
              helperText="Used as the filename (redis.yaml) and package identifier"
            />
            <TextField
              label="YAML Content"
              multiline
              minRows={10}
              maxRows={24}
              value={yamlContent}
              onChange={(e) => setYamlContent(e.target.value)}
              placeholder="Paste your YAML template here..."
              InputProps={{
                sx: { fontFamily: '"JetBrains Mono", monospace', fontSize: '0.82rem' },
              }}
            />
          </>
        )}

        <Button
          variant="contained"
          startIcon={loading ? <CircularProgress size={16} /> : <UploadIcon />}
          onClick={submit}
          disabled={loading || !canSubmit}
          size="large"
        >
          {loading ? 'Uploading...' : mode === 'file' ? 'Upload Template' : 'Create Template'}
        </Button>
      </Box>
    </Box>
  );
};

export default UploadTemplate;
