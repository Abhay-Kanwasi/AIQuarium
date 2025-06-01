import React, { useState } from 'react';
import { IconButton, Popover, Typography, Box } from '@mui/material';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';

const TemplateUploadInstructions: React.FC = () => {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const open = Boolean(anchorEl);
  const id = open ? 'template-instructions-popover' : undefined;

  return (
    <Box display="flex" alignItems="center">
      <Typography variant="body1" sx={{ mr: 1 }}>
        Upload Template
      </Typography>
      <IconButton aria-describedby={id} onClick={handleClick}>
        <InfoOutlinedIcon />
      </IconButton>
      <Popover
        id={id}
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'left',
        }}
      >
        <Box p={2} maxWidth={300}>
          <Typography variant="subtitle1" gutterBottom>
            Upload Instructions
          </Typography>
          <Typography variant="body2" gutterBottom>
            • File must be in <strong>.yaml</strong> or <strong>.yml</strong> format.
          </Typography>
          <Typography variant="body2" gutterBottom>
            • Must be UTF-8 encoded.
          </Typography>
          <Typography variant="body2" gutterBottom>
            • Root of YAML must be a <strong>dictionary</strong>.
          </Typography>
          <Typography variant="body2">
            • Must contain a <code>"steps"</code> field as a <strong>list</strong>.
          </Typography>
        </Box>
      </Popover>
    </Box>
  );
};

export default TemplateUploadInstructions;
