import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  TextField,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Chip,
  Stack,
  Skeleton,
} from '@mui/material';
import { FileDownload, FilterAlt, Clear } from '@mui/icons-material';
import FileSaver from 'file-saver';

import ThemedLayout from '../layout/ThemedLayout';
import axiosService, { getBaseURL } from '../../helpers/axios';
import type { LogData } from '../../types';

const levelColors: Record<string, 'error' | 'warning' | 'info' | 'success' | 'default'> = {
  ERROR: 'error',
  WARNING: 'warning',
  INFO: 'info',
  DEBUG: 'default',
  SUCCESS: 'success',
};

const glassPanel = {
  background: 'rgba(18, 18, 42, 0.5)',
  backdropFilter: 'blur(12px)',
  border: '1px solid rgba(99, 102, 241, 0.1)',
  borderRadius: 3,
};

function Logging() {
  const [data, setData] = useState<LogData[]>([]);
  const [filteredData, setFilteredData] = useState<LogData[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterDate, setFilterDate] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 100;

  useEffect(() => { fetchData(); }, [currentPage, filterDate]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (!filterDate) {
        const resp = await axiosService.get(`${getBaseURL()}/account/api/logging/?page=${currentPage}`);
        setData(resp.data.logs || []);
        setFilteredData([]);
      } else {
        const resp = await axiosService.get(`${getBaseURL()}/account/api/logging/?filterdate=${filterDate}&pages=${currentPage}`);
        setFilteredData(resp.data.filtered_loggings || []);
      }
    } catch (error) {
      console.error('Error fetching logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const displayData = filterDate ? filteredData : data;

  const downloadLogs = () => {
    axiosService
      .get(`${getBaseURL()}/account/api/download_logs/`, { responseType: 'blob' })
      .then((resp) => {
        const blob = new Blob([resp.data], { type: 'application/zip' });
        FileSaver.saveAs(blob, 'logs.zip');
      })
      .catch((err) => console.error('Download error:', err));
  };

  return (
    <ThemedLayout backTo={{ label: 'Dashboard', path: '/dashboard' }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" fontWeight={700} className="gradient-text" gutterBottom sx={{ fontSize: { xs: '1.3rem', sm: '1.5rem' } }}>
          Activity Logs
        </Typography>
        <Typography variant="body2" sx={{ color: '#94a3b8' }}>
          View and export your system activity logs
        </Typography>
      </Box>

      {/* Controls */}
      <Paper elevation={0} sx={{ p: { xs: 1.5, sm: 2 }, mb: 3, ...glassPanel }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
          <TextField
            type="date"
            size="small"
            label="Filter by date"
            InputLabelProps={{ shrink: true }}
            value={filterDate}
            onChange={(e) => { setFilterDate(e.target.value); setCurrentPage(1); }}
            sx={{ minWidth: { xs: '100%', sm: 180 } }}
          />
          {filterDate && (
            <Button variant="outlined" size="small" startIcon={<Clear />} onClick={() => { setFilterDate(''); setCurrentPage(1); }}>
              Clear
            </Button>
          )}
          <Box sx={{ flexGrow: 1 }} />
          <Button variant="contained" size="small" startIcon={<FileDownload />} onClick={downloadLogs}>
            Export Logs
          </Button>
        </Stack>
      </Paper>

      {/* Table */}
      <Paper elevation={0} sx={{ ...glassPanel, overflow: 'hidden' }}>
        <TableContainer sx={{ maxHeight: 'calc(100vh - 340px)', overflowX: 'auto' }}>
          <Table stickyHeader size="small" sx={{ minWidth: 600 }}>
            <TableHead>
              <TableRow>
                {['Level', 'Activity', 'Data', 'Details'].map(h => (
                  <TableCell key={h} sx={{ fontWeight: 600, background: 'rgba(18,18,42,0.9)', color: '#94a3b8', borderColor: 'rgba(99,102,241,0.06)' }}>
                    {h}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <TableRow key={i}>
                    {[1, 2, 3, 4].map((c) => (
                      <TableCell key={c} sx={{ borderColor: 'rgba(99,102,241,0.04)' }}>
                        <Skeleton width={c === 1 ? 60 : '80%'} sx={{ bgcolor: 'rgba(99,102,241,0.06)' }} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : displayData.length > 0 ? (
                displayData.map((row, i) => (
                  <TableRow key={i} sx={{ '&:hover': { background: 'rgba(99,102,241,0.03)' } }}>
                    <TableCell sx={{ borderColor: 'rgba(99,102,241,0.04)' }}>
                      <Chip
                        label={row.LogLevel}
                        size="small"
                        color={levelColors[row.LogLevel?.toUpperCase()] || 'default'}
                        variant="outlined"
                        sx={{ fontSize: '0.7rem' }}
                      />
                    </TableCell>
                    <TableCell sx={{ borderColor: 'rgba(99,102,241,0.04)', color: '#e2e8f0' }}>{row.LogActivity}</TableCell>
                    <TableCell sx={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', borderColor: 'rgba(99,102,241,0.04)', color: '#94a3b8' }}>
                      {row.LogData}
                    </TableCell>
                    <TableCell sx={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', borderColor: 'rgba(99,102,241,0.04)', color: '#94a3b8' }}>
                      {row.LogDetails}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} align="center" sx={{ py: 6, borderColor: 'rgba(99,102,241,0.04)' }}>
                    <FilterAlt sx={{ fontSize: 36, mb: 1, color: '#475569' }} />
                    <Typography variant="body2" sx={{ color: '#64748b' }}>No logs found</Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Pagination */}
        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, p: 1.5, borderTop: '1px solid rgba(99,102,241,0.06)' }}>
          <Button size="small" disabled={currentPage <= 1} onClick={() => setCurrentPage(p => p - 1)} sx={{ color: '#94a3b8' }}>
            Previous
          </Button>
          <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', color: '#64748b' }}>
            Page {currentPage}
          </Typography>
          <Button size="small" disabled={displayData.length < itemsPerPage} onClick={() => setCurrentPage(p => p + 1)} sx={{ color: '#94a3b8' }}>
            Next
          </Button>
        </Box>
      </Paper>
    </ThemedLayout>
  );
}

export default Logging;
