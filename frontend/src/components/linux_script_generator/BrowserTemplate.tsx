import React from 'react';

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
  IconButton
} from '@mui/material';

import {
  Folder as FolderIcon,
  Refresh as RefreshIcon,
  Visibility as VisibilityIcon,
  Download as DownloadIcon,
  Delete as DeleteIcon,
  Inventory as InventoryIcon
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
  error?: string;
}

interface BrowseTemplatesProps {
  selectedOS: string;
  osList: OS[];
  packages: Package[];
  loading: boolean;
  setSelectedOS: (value: string) => void;
  fetchOSList: () => void;
  viewTemplate: (osId: string, pkgId: string) => void;
  downloadTemplate: (osId: string, pkgId: string, filename: string) => void;
  deleteTemplate: (osId: string, pkgId: string) => void;
}

const BrowseTemplates: React.FC<BrowseTemplatesProps> = ({
  selectedOS, osList, packages, loading,
  setSelectedOS, fetchOSList, viewTemplate,
  downloadTemplate, deleteTemplate,
}) => (
  <Box sx={{ mt: 3 }}>
    <Box sx={{ display: 'flex', gap: 2, mb: 3, alignItems: 'flex-end' }}>
      <FormControl sx={{ flex: 1 }}>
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
          Available Templates for {osList.find((os) => os.id === selectedOS)?.name}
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
                    <Typography variant="h6" gutterBottom>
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
                          {pkg.version_options.map((v) => (
                            <Chip key={v} label={v} size="small" />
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
                    <IconButton color="primary" onClick={() => viewTemplate(selectedOS, pkg.id)} title="View">
                      <VisibilityIcon />
                    </IconButton>
                    <IconButton color="success" onClick={() => downloadTemplate(selectedOS, pkg.id, pkg.filename)} title="Download">
                      <DownloadIcon />
                    </IconButton>
                    <IconButton color="error" onClick={() => deleteTemplate(selectedOS, pkg.id)} title="Delete">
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

export default BrowseTemplates;
