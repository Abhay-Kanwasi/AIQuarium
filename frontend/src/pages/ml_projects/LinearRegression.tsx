import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  Box,
  Typography,
  Button,
  Slider,
  Paper,
  Grid,
  Chip,
  Tooltip,
  Tabs,
  Tab,
  TextField,
  CircularProgress,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  OutlinedInput,
} from '@mui/material';
import {
  Shuffle,
  RestartAlt,
  CloudUpload,
  TrendingUp,
  WarningAmber,
  Science,
} from '@mui/icons-material';
import ThemedLayout from '../../components/layout/ThemedLayout';
import axiosService, { getBaseURL } from '../../helpers/axios';

/* ── seeded PRNG (mulberry32) ─────────────────────────────────── */

function mulberry32(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function boxMuller(rng: () => number): number {
  let u = 0, v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

/* ── types ─────────────────────────────────────────────────────── */

interface DataSet { x: Float64Array; y: Float64Array }
interface TrainResult { learnedSlope: number; learnedIntercept: number; lossHistory: Float64Array }

interface MultiData {
  X: Float64Array; Y: Float64Array;
  n: number; d: number; k: number;
  inputCols: string[]; outputCols: string[];
}
interface MultiTrainResult { W: Float64Array; lossHistory: Float64Array }
interface OutputMetric { name: string; mse: number; rmse: number; mae: number; r2: number }

/* ── demo functions (1-D, unchanged) ──────────────────────────── */

function generateSyntheticData(
  n: number, noise: number, slope: number, intercept: number, seed: number,
): DataSet {
  const rng = mulberry32(seed);
  const x = new Float64Array(n), y = new Float64Array(n);
  for (let i = 0; i < n; i++) { x[i] = rng() * 2; y[i] = slope * x[i] + intercept + boxMuller(rng) * noise; }
  return { x, y };
}

function trainOnData(dx: Float64Array, dy: Float64Array, lr: number, epochs: number): TrainResult {
  const n = dx.length; let w = 0, b = 0;
  const lossHistory = new Float64Array(epochs);
  for (let ep = 0; ep < epochs; ep++) {
    let sErr = 0, gW = 0, gB = 0;
    for (let i = 0; i < n; i++) { const e = w * dx[i] + b - dy[i]; sErr += e * e; gW += e * dx[i]; gB += e; }
    lossHistory[ep] = sErr / n; w -= lr * (2 / n) * gW; b -= lr * (2 / n) * gB;
  }
  return { learnedSlope: w, learnedIntercept: b, lossHistory };
}

/* ── multi-column functions (N-D matrix GD) ───────────────────── */

function colStats(data: Float64Array, n: number, cols: number) {
  const mean = new Float64Array(cols), std = new Float64Array(cols);
  for (let j = 0; j < cols; j++) {
    let s = 0; for (let i = 0; i < n; i++) s += data[i * cols + j]; mean[j] = s / n;
    let v = 0; for (let i = 0; i < n; i++) v += (data[i * cols + j] - mean[j]) ** 2;
    std[j] = Math.sqrt(v / n) || 1;
  }
  return { mean, std };
}

function trainMulti(
  X: Float64Array, Y: Float64Array,
  n: number, d: number, k: number, lr: number, epochs: number,
): MultiTrainResult {
  const xS = colStats(X, n, d), yS = colStats(Y, n, k);

  const d1 = d + 1;
  const Xa = new Float64Array(n * d1);
  const Yn = new Float64Array(n * k);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < d; j++) Xa[i * d1 + j] = (X[i * d + j] - xS.mean[j]) / xS.std[j];
    Xa[i * d1 + d] = 1;
    for (let j = 0; j < k; j++) Yn[i * k + j] = (Y[i * k + j] - yS.mean[j]) / yS.std[j];
  }

  const Wn = new Float64Array(d1 * k);
  const lossHistory = new Float64Array(epochs);
  const Yp = new Float64Array(n * k);
  const Er = new Float64Array(n * k);
  const Gr = new Float64Array(d1 * k);

  for (let ep = 0; ep < epochs; ep++) {
    for (let i = 0; i < n; i++)
      for (let j = 0; j < k; j++) {
        let s = 0; for (let p = 0; p < d1; p++) s += Xa[i * d1 + p] * Wn[p * k + j]; Yp[i * k + j] = s;
      }
    let tot = 0;
    for (let i = 0; i < n * k; i++) { Er[i] = Yp[i] - Yn[i]; tot += Er[i] * Er[i]; }
    lossHistory[ep] = tot / (n * k);
    for (let i = 0; i < d1; i++)
      for (let j = 0; j < k; j++) {
        let s = 0; for (let p = 0; p < n; p++) s += Xa[p * d1 + i] * Er[p * k + j]; Gr[i * k + j] = (2 / n) * s;
      }
    for (let i = 0; i < d1 * k; i++) Wn[i] -= lr * Gr[i];
  }

  const W = new Float64Array(d1 * k);
  for (let i = 0; i < d; i++)
    for (let j = 0; j < k; j++) W[i * k + j] = Wn[i * k + j] * yS.std[j] / xS.std[i];
  for (let j = 0; j < k; j++) {
    let b = Wn[d * k + j] * yS.std[j] + yS.mean[j];
    for (let i = 0; i < d; i++) b -= W[i * k + j] * xS.mean[i];
    W[d * k + j] = b;
  }

  return { W, lossHistory };
}

function predictAll(X: Float64Array, W: Float64Array, n: number, d: number, k: number): Float64Array {
  const out = new Float64Array(n * k);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < k; j++) {
      let s = W[d * k + j];
      for (let p = 0; p < d; p++) s += X[i * d + p] * W[p * k + j];
      out[i * k + j] = s;
    }
  return out;
}

function predictSingle(inputs: number[], W: Float64Array, d: number, k: number): number[] {
  const out: number[] = [];
  for (let j = 0; j < k; j++) {
    let s = W[d * k + j];
    for (let p = 0; p < d; p++) s += inputs[p] * W[p * k + j];
    out.push(s);
  }
  return out;
}

function computeMultiMetrics(
  Y: Float64Array, Yp: Float64Array, n: number, k: number, names: string[],
): OutputMetric[] {
  const metrics: OutputMetric[] = [];
  for (let j = 0; j < k; j++) {
    let sqE = 0, absE = 0, sumY = 0;
    for (let i = 0; i < n; i++) sumY += Y[i * k + j];
    const mean = sumY / n; let ssTot = 0;
    for (let i = 0; i < n; i++) {
      const e = Y[i * k + j] - Yp[i * k + j];
      sqE += e * e; absE += Math.abs(e); ssTot += (Y[i * k + j] - mean) ** 2;
    }
    const mse = sqE / n;
    metrics.push({ name: names[j], mse, rmse: Math.sqrt(mse), mae: absE / n, r2: ssTot === 0 ? 0 : 1 - sqE / ssTot });
  }
  return metrics;
}

/* ── canvas: demo scatter ─────────────────────────────────────── */

function drawScatter(
  canvas: HTMLCanvasElement, dataX: Float64Array, dataY: Float64Array,
  slope: number, intercept: number,
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  canvas.width = w * dpr; canvas.height = h * dpr;
  ctx.scale(dpr, dpr); ctx.clearRect(0, 0, w, h);

  const pad = 40;
  let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity;
  for (let i = 0; i < dataX.length; i++) {
    if (dataX[i] < xMin) xMin = dataX[i]; if (dataX[i] > xMax) xMax = dataX[i];
    if (dataY[i] < yMin) yMin = dataY[i]; if (dataY[i] > yMax) yMax = dataY[i];
  }
  xMin -= 0.15; xMax += 0.15; yMin -= 0.8; yMax += 0.8;
  const xR = xMax - xMin || 1, yR = yMax - yMin || 1;
  const toX = (v: number) => pad + ((v - xMin) / xR) * (w - 2 * pad);
  const toY = (v: number) => h - pad - ((v - yMin) / yR) * (h - 2 * pad);

  ctx.strokeStyle = 'rgba(99,102,241,0.12)'; ctx.lineWidth = 0.5;
  for (let i = 0; i <= 5; i++) { const g = pad + (i / 5) * (h - 2 * pad); ctx.beginPath(); ctx.moveTo(pad, g); ctx.lineTo(w - pad, g); ctx.stroke(); }
  for (let i = 0; i <= 5; i++) { const g = pad + (i / 5) * (w - 2 * pad); ctx.beginPath(); ctx.moveTo(g, pad); ctx.lineTo(g, h - pad); ctx.stroke(); }

  ctx.fillStyle = '#818cf8'; ctx.globalAlpha = 0.45;
  for (let i = 0; i < dataX.length; i++) { ctx.beginPath(); ctx.arc(toX(dataX[i]), toY(dataY[i]), 2.5, 0, Math.PI * 2); ctx.fill(); }
  ctx.globalAlpha = 1;

  ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 2.5; ctx.beginPath();
  ctx.moveTo(toX(xMin), toY(slope * xMin + intercept));
  ctx.lineTo(toX(xMax), toY(slope * xMax + intercept)); ctx.stroke();

  ctx.fillStyle = '#4b5563'; ctx.font = '10px "JetBrains Mono", monospace'; ctx.textAlign = 'center';
  ctx.fillText('X', w / 2, h - 6);
  ctx.save(); ctx.translate(10, h / 2); ctx.rotate(-Math.PI / 2); ctx.fillText('y', 0, 0); ctx.restore();
}

/* ── canvas: actual vs predicted ──────────────────────────────── */

const OUT_COLORS = ['#818cf8', '#f472b6', '#34d399', '#fbbf24', '#fb923c', '#22d3ee'];

function drawActualVsPredicted(
  canvas: HTMLCanvasElement,
  Y: Float64Array, Yp: Float64Array,
  n: number, k: number, names: string[],
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  canvas.width = w * dpr; canvas.height = h * dpr;
  ctx.scale(dpr, dpr); ctx.clearRect(0, 0, w, h);

  const pad = 40;
  let gMin = Infinity, gMax = -Infinity;
  for (let i = 0; i < n * k; i++) {
    if (Y[i] < gMin) gMin = Y[i]; if (Y[i] > gMax) gMax = Y[i];
    if (Yp[i] < gMin) gMin = Yp[i]; if (Yp[i] > gMax) gMax = Yp[i];
  }
  const rng = gMax - gMin || 1; gMin -= rng * 0.05; gMax += rng * 0.05;
  const range = gMax - gMin;
  const toX = (v: number) => pad + ((v - gMin) / range) * (w - 2 * pad);
  const toY = (v: number) => h - pad - ((v - gMin) / range) * (h - 2 * pad);

  ctx.strokeStyle = 'rgba(99,102,241,0.12)'; ctx.lineWidth = 0.5;
  for (let i = 0; i <= 5; i++) { const g = pad + (i / 5) * (h - 2 * pad); ctx.beginPath(); ctx.moveTo(pad, g); ctx.lineTo(w - pad, g); ctx.stroke(); }
  for (let i = 0; i <= 5; i++) { const g = pad + (i / 5) * (w - 2 * pad); ctx.beginPath(); ctx.moveTo(g, pad); ctx.lineTo(g, h - pad); ctx.stroke(); }

  ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.moveTo(toX(gMin), toY(gMin)); ctx.lineTo(toX(gMax), toY(gMax)); ctx.stroke();
  ctx.setLineDash([]);

  for (let j = 0; j < k; j++) {
    ctx.fillStyle = OUT_COLORS[j % OUT_COLORS.length]; ctx.globalAlpha = 0.5;
    for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(toX(Y[i * k + j]), toY(Yp[i * k + j]), 2.5, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.globalAlpha = 1;

  if (k > 1) {
    ctx.font = '9px "JetBrains Mono", monospace'; ctx.textAlign = 'right';
    let ly = pad + 12;
    for (let j = 0; j < k; j++) {
      const tw = ctx.measureText(names[j]).width;
      ctx.fillStyle = OUT_COLORS[j % OUT_COLORS.length];
      ctx.beginPath(); ctx.arc(w - pad - tw - 14, ly - 1, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#94a3b8'; ctx.fillText(names[j], w - pad - 6, ly + 2);
      ly += 14;
    }
  }

  ctx.fillStyle = '#4b5563'; ctx.font = '10px "JetBrains Mono", monospace'; ctx.textAlign = 'center';
  ctx.fillText('Actual', w / 2, h - 6);
  ctx.save(); ctx.translate(10, h / 2); ctx.rotate(-Math.PI / 2); ctx.fillText('Predicted', 0, 0); ctx.restore();
}

/* ── canvas: loss curve (shared) ──────────────────────────────── */

function drawLoss(canvas: HTMLCanvasElement, loss: Float64Array) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  canvas.width = w * dpr; canvas.height = h * dpr;
  ctx.scale(dpr, dpr); ctx.clearRect(0, 0, w, h);
  if (loss.length === 0) return;

  const pad = 40;
  let maxL = -Infinity, minL = Infinity;
  for (let i = 0; i < loss.length; i++) { if (loss[i] > maxL) maxL = loss[i]; if (loss[i] < minL) minL = loss[i]; }
  const range = maxL - minL || 1;
  const toX = (i: number) => pad + (i / (loss.length - 1)) * (w - 2 * pad);
  const toY = (v: number) => h - pad - ((v - minL) / range) * (h - 2 * pad);

  ctx.strokeStyle = 'rgba(99,102,241,0.12)'; ctx.lineWidth = 0.5;
  for (let i = 0; i <= 4; i++) { const g = pad + (i / 4) * (h - 2 * pad); ctx.beginPath(); ctx.moveTo(pad, g); ctx.lineTo(w - pad, g); ctx.stroke(); }

  const grad = ctx.createLinearGradient(pad, 0, w - pad, 0);
  grad.addColorStop(0, '#6366f1'); grad.addColorStop(1, '#a855f7');
  ctx.strokeStyle = grad; ctx.lineWidth = 2; ctx.beginPath();
  const step = Math.max(1, Math.floor(loss.length / 400));
  ctx.moveTo(toX(0), toY(loss[0]));
  for (let i = step; i < loss.length; i += step) ctx.lineTo(toX(i), toY(loss[i]));
  ctx.lineTo(toX(loss.length - 1), toY(loss[loss.length - 1])); ctx.stroke();

  ctx.fillStyle = '#4b5563'; ctx.font = '10px "JetBrains Mono", monospace'; ctx.textAlign = 'center';
  ctx.fillText('Epoch', w / 2, h - 6);
  ctx.save(); ctx.translate(10, h / 2); ctx.rotate(-Math.PI / 2); ctx.fillText('MSE', 0, 0); ctx.restore();
}

/* ── helpers ──────────────────────────────────────────────────── */

const parseCSVLine = (line: string) => line.split(',').map(s => s.trim().replace(/^["']|["']$/g, ''));
const panelSx = { p: 2.5, background: 'rgba(15,15,35,0.55)', border: '1px solid rgba(99,102,241,0.1)', borderRadius: 3, backdropFilter: 'blur(12px)' };
const mono = '"JetBrains Mono", monospace';
const selectSx = { fontFamily: mono, fontSize: '0.82rem' };

/* ── component ───────────────────────────────────────────────── */

const LinearRegression: React.FC = () => {
  const [mode, setMode] = useState<'demo' | 'upload'>('demo');

  const [nSamples, setNSamples] = useState(100);
  const [noise, setNoise] = useState(0.5);
  const [trueSlope, setTrueSlope] = useState(4.0);
  const [trueIntercept, setTrueIntercept] = useState(1.5);
  const [seed, setSeed] = useState(42);
  const [lr, setLr] = useState(0.1);
  const [epochs, setEpochs] = useState(300);

  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [csvPreview, setCsvPreview] = useState<string[][]>([]);
  const [inputCols, setInputCols] = useState<string[]>([]);
  const [outputCols, setOutputCols] = useState<string[]>([]);
  const [multiData, setMultiData] = useState<MultiData | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [predInputs, setPredInputs] = useState<Record<string, string>>({});

  const scatterRef = useRef<HTMLCanvasElement>(null);
  const lossRef = useRef<HTMLCanvasElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  const rafRef = useRef<number>();
  const fileRef = useRef<HTMLInputElement>(null);

  const isTrained = mode === 'upload' && multiData !== null;

  /* ── demo derived ─────────────────────────────────────── */

  const demoData = useMemo(
    () => generateSyntheticData(nSamples, noise, trueSlope, trueIntercept, seed),
    [nSamples, noise, trueSlope, trueIntercept, seed],
  );
  const demoTrain = useMemo(() => trainOnData(demoData.x, demoData.y, lr, epochs), [demoData, lr, epochs]);

  /* ── upload derived ───────────────────────────────────── */

  const multiTrain = useMemo(() => {
    if (!multiData) return null;
    return trainMulti(multiData.X, multiData.Y, multiData.n, multiData.d, multiData.k, lr, epochs);
  }, [multiData, lr, epochs]);

  const multiPred = useMemo(() => {
    if (!multiData || !multiTrain) return null;
    return predictAll(multiData.X, multiTrain.W, multiData.n, multiData.d, multiData.k);
  }, [multiData, multiTrain]);

  const multiMetrics = useMemo(() => {
    if (!multiData || !multiPred) return null;
    return computeMultiMetrics(multiData.Y, multiPred, multiData.n, multiData.k, multiData.outputCols);
  }, [multiData, multiPred]);

  const predOutputs = useMemo(() => {
    if (!multiData || !multiTrain) return null;
    const vals = multiData.inputCols.map(c => parseFloat(predInputs[c] || ''));
    if (vals.some(isNaN)) return null;
    return predictSingle(vals, multiTrain.W, multiData.d, multiData.k);
  }, [predInputs, multiData, multiTrain]);

  const featureRanges = useMemo(() => {
    if (!multiData) return null;
    const ranges: { min: number; max: number }[] = [];
    for (let j = 0; j < multiData.d; j++) {
      let min = Infinity, max = -Infinity;
      for (let i = 0; i < multiData.n; i++) {
        const v = multiData.X[i * multiData.d + j];
        if (v < min) min = v; if (v > max) max = v;
      }
      ranges.push({ min, max });
    }
    return ranges;
  }, [multiData]);

  const isExtrapolating = useMemo(() => {
    if (!featureRanges || !multiData) return false;
    return multiData.inputCols.some((col, i) => {
      const v = parseFloat(predInputs[col] || '');
      return !isNaN(v) && (v < featureRanges[i].min || v > featureRanges[i].max);
    });
  }, [featureRanges, predInputs, multiData]);

  const coeffs = useMemo(() => {
    if (!multiData || !multiTrain) return null;
    const { d, k, inputCols: ic, outputCols: oc } = multiData;
    const W = multiTrain.W;
    return oc.map((out, j) => ({
      output: out,
      terms: ic.map((inp, i) => ({ name: inp, value: W[i * k + j] })),
      intercept: W[d * k + j],
    }));
  }, [multiData, multiTrain]);

  /* ── painting ─────────────────────────────────────────── */

  const paint = useCallback(() => {
    if (mode === 'demo') {
      if (scatterRef.current) drawScatter(scatterRef.current, demoData.x, demoData.y, demoTrain.learnedSlope, demoTrain.learnedIntercept);
      if (lossRef.current) drawLoss(lossRef.current, demoTrain.lossHistory);
    } else if (multiData && multiTrain && multiPred) {
      if (scatterRef.current) drawActualVsPredicted(scatterRef.current, multiData.Y, multiPred, multiData.n, multiData.k, multiData.outputCols);
      if (lossRef.current) drawLoss(lossRef.current, multiTrain.lossHistory);
    }
  }, [mode, demoData, demoTrain, multiData, multiTrain, multiPred]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(paint);
    }, 30);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [paint]);

  useEffect(() => {
    const fn = () => requestAnimationFrame(paint);
    window.addEventListener('resize', fn); return () => window.removeEventListener('resize', fn);
  }, [paint]);

  /* ── demo logging ─────────────────────────────────────── */

  const logDemo = useCallback((p: {
    n_samples: number; noise: number; learning_rate: number;
    epochs: number; true_slope: number; true_intercept: number; seed: number;
  }) => { axiosService.post(`${getBaseURL()}/ai/ml/linear-regression/`, p).catch(() => {}); }, []);

  useEffect(() => {
    logDemo({ n_samples: nSamples, noise, learning_rate: lr, epochs, true_slope: trueSlope, true_intercept: trueIntercept, seed });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── handlers ─────────────────────────────────────────── */

  const newData = () => { const n = seed + 1; setSeed(n); logDemo({ n_samples: nSamples, noise, learning_rate: lr, epochs, true_slope: trueSlope, true_intercept: trueIntercept, seed: n }); };
  const resetDemo = () => { setNSamples(100); setNoise(0.5); setLr(0.1); setEpochs(300); setTrueSlope(4.0); setTrueIntercept(1.5); setSeed(42); };

  const clearUpload = () => {
    setCsvFile(null); setCsvHeaders([]); setCsvPreview([]);
    setInputCols([]); setOutputCols([]); setMultiData(null);
    setUploadError(''); setPredInputs({});
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    setCsvFile(file); setUploadError(''); setMultiData(null);
    setInputCols([]); setOutputCols([]); setPredInputs({});
    const reader = new FileReader();
    reader.onload = (ev) => {
      const lines = (ev.target?.result as string).split('\n').filter(l => l.trim());
      if (lines.length < 2) { setUploadError('CSV needs at least a header and one data row'); return; }
      setCsvHeaders(parseCSVLine(lines[0]));
      setCsvPreview(lines.slice(1, 6).map(parseCSVLine));
    };
    reader.readAsText(file);
  }, []);

  const handleTrain = useCallback(async () => {
    if (!csvFile || inputCols.length === 0 || outputCols.length === 0) return;
    setUploading(true); setUploadError('');
    const fd = new FormData();
    fd.append('file', csvFile);
    fd.append('input_columns', inputCols.join(','));
    fd.append('output_columns', outputCols.join(','));
    fd.append('learning_rate', String(lr));
    fd.append('epochs', String(epochs));
    try {
      const res = await axiosService.post(`${getBaseURL()}/ai/ml/linear-regression/upload/`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      const d = res.data;
      const ns = d.n_samples, nIn = d.columns.input.length, nOut = d.columns.output.length;
      const X = new Float64Array(ns * nIn), Y = new Float64Array(ns * nOut);
      for (let i = 0; i < ns; i++) {
        for (let j = 0; j < nIn; j++) X[i * nIn + j] = d.data_points.x[i][j];
        for (let j = 0; j < nOut; j++) Y[i * nOut + j] = d.data_points.y[i][j];
      }
      setMultiData({ X, Y, n: ns, d: nIn, k: nOut, inputCols: d.columns.input, outputCols: d.columns.output });
    } catch (err: any) { setUploadError(err.response?.data?.error || 'Upload failed'); }
    finally { setUploading(false); }
  }, [csvFile, inputCols, outputCols, lr, epochs]);

  /* ── column options (exclude already-selected from the other list) */

  const inputOptions = csvHeaders.filter(h => !outputCols.includes(h));
  const outputOptions = csvHeaders.filter(h => !inputCols.includes(h));

  /* ── JSX ─────────────────────────────────────────────── */

  return (
    <ThemedLayout backTo={{ label: 'Dashboard', path: '/dashboard' }}>
      <Box sx={{ mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
          <Box sx={{ width: 40, height: 40, borderRadius: 2, background: 'linear-gradient(135deg,#6366f1,#a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#fff', fontSize: '1.1rem' }}>LR</Box>
          <Box>
            <Typography variant="h5" fontWeight={700} sx={{ color: '#e2e8f0', fontFamily: mono }}>Linear Regression Explorer</Typography>
            <Typography variant="body2" sx={{ color: '#64748b' }}>
              {isTrained ? `Trained on ${multiData!.n} samples (${multiData!.d} features, ${multiData!.k} targets) -- adjust live` : 'Gradient descent from scratch -- tweak any slider and watch it learn'}
            </Typography>
          </Box>
        </Box>
        <Box sx={{ display: 'flex', gap: 0.5, mt: 1, flexWrap: 'wrap' }}>
          {(isTrained
            ? ['Supervised Learning', 'Regression', 'Your Data', `${multiData!.d} features`, `${multiData!.k} target${multiData!.k > 1 ? 's' : ''}`]
            : ['Supervised Learning', 'Regression', 'Gradient Descent', 'Client-side']
          ).map(t => <Chip key={t} label={t} size="small" variant="outlined" sx={{ fontSize: '0.7rem', borderColor: 'rgba(99,102,241,0.2)', color: '#94a3b8' }} />)}
        </Box>
      </Box>

      <Grid container spacing={2.5}>
        {/* ── Left ────────────────────────────────────── */}
        <Grid item xs={12} md={4}>
          <Paper elevation={0} sx={panelSx}>
            <Tabs value={mode} onChange={(_, v) => setMode(v)} sx={{
              minHeight: 36, mb: 2,
              '& .MuiTab-root': { minHeight: 36, fontFamily: mono, fontSize: '0.78rem', textTransform: 'none', color: '#64748b', '&.Mui-selected': { color: '#a5b4fc' } },
              '& .MuiTabs-indicator': { background: 'linear-gradient(90deg,#6366f1,#a855f7)', height: 2 },
            }}>
              <Tab value="demo" label="Demo" icon={<Science sx={{ fontSize: 15 }} />} iconPosition="start" />
              <Tab value="upload" label="Your Data" icon={<CloudUpload sx={{ fontSize: 15 }} />} iconPosition="start" />
            </Tabs>

            {mode === 'demo' ? (
              <>
                <Typography variant="subtitle2" sx={{ color: '#a5b4fc', mb: 2, fontFamily: mono }}>Hyperparameters</Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                  <SliderRow label="Samples" value={nSamples} set={setNSamples} min={20} max={500} step={10} />
                  <SliderRow label="Noise" value={noise} set={setNoise} min={0} max={3} step={0.1} />
                  <SliderRow label="Learning Rate" value={lr} set={setLr} min={0.001} max={1} step={0.001} />
                  <SliderRow label="Epochs" value={epochs} set={setEpochs} min={10} max={2000} step={10} />
                </Box>
                <Typography variant="subtitle2" sx={{ color: '#a5b4fc', mt: 2.5, mb: 1.5, fontFamily: mono }}>True Parameters</Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                  <SliderRow label="Slope (w)" value={trueSlope} set={setTrueSlope} min={-10} max={10} step={0.5} />
                  <SliderRow label="Intercept (b)" value={trueIntercept} set={setTrueIntercept} min={-10} max={10} step={0.5} />
                </Box>
                <Box sx={{ display: 'flex', gap: 1, mt: 3 }}>
                  <Tooltip title="Generate new random dataset"><Button variant="contained" fullWidth startIcon={<Shuffle />} onClick={newData}>New Data</Button></Tooltip>
                  <Tooltip title="Reset to defaults"><Button variant="outlined" onClick={resetDemo} sx={{ minWidth: 44 }}><RestartAlt /></Button></Tooltip>
                </Box>
              </>
            ) : !isTrained ? (
              <>
                <Typography variant="subtitle2" sx={{ color: '#a5b4fc', mb: 1.5, fontFamily: mono }}>Upload CSV</Typography>
                <Box sx={{ p: 1.5, mb: 1.5, borderRadius: 2, border: '1px dashed rgba(99,102,241,0.25)', background: 'rgba(99,102,241,0.04)' }}>
                  <Typography variant="caption" sx={{ color: '#64748b', display: 'block', mb: 0.5 }}>Comma-separated, numeric columns:</Typography>
                  <Box component="pre" sx={{ m: 0, p: 1, borderRadius: 1, fontSize: '0.7rem', fontFamily: mono, color: '#94a3b8', background: 'rgba(0,0,0,0.2)', overflow: 'auto' }}>
                    {`area,bedrooms,price\n1500,3,250000\n1200,2,200000\n1800,4,310000`}
                  </Box>
                  <Typography variant="caption" sx={{ color: '#64748b', mt: 0.5, display: 'block' }}>Max 1000 rows. Pick any columns as inputs/outputs.</Typography>
                </Box>
                <Button variant="outlined" component="label" fullWidth startIcon={<CloudUpload />} sx={{ mb: 1.5, textTransform: 'none', fontFamily: mono, fontSize: '0.8rem' }}>
                  {csvFile ? csvFile.name : 'Choose CSV file'}
                  <input ref={fileRef} type="file" accept=".csv" hidden onChange={handleFileSelect} />
                </Button>

                {csvHeaders.length > 0 && (
                  <>
                    <Typography variant="subtitle2" sx={{ color: '#a5b4fc', mb: 1, fontFamily: mono }}>Select Columns</Typography>

                    <FormControl fullWidth size="small" sx={{ mb: 1 }}>
                      <InputLabel sx={{ fontFamily: mono, fontSize: '0.82rem' }}>Input features (X)</InputLabel>
                      <Select multiple value={inputCols}
                        onChange={e => setInputCols(typeof e.target.value === 'string' ? e.target.value.split(',') : e.target.value)}
                        input={<OutlinedInput label="Input features (X)" />}
                        renderValue={sel => <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.25 }}>{(sel as string[]).map(v => <Chip key={v} label={v} size="small" sx={{ height: 20, fontSize: '0.68rem', fontFamily: mono }} />)}</Box>}
                        sx={selectSx}>
                        {inputOptions.map(h => <MenuItem key={h} value={h} sx={{ fontFamily: mono, fontSize: '0.82rem' }}>{h}</MenuItem>)}
                      </Select>
                    </FormControl>

                    <FormControl fullWidth size="small" sx={{ mb: 1.5 }}>
                      <InputLabel sx={{ fontFamily: mono, fontSize: '0.82rem' }}>Output targets (Y)</InputLabel>
                      <Select multiple value={outputCols}
                        onChange={e => setOutputCols(typeof e.target.value === 'string' ? e.target.value.split(',') : e.target.value)}
                        input={<OutlinedInput label="Output targets (Y)" />}
                        renderValue={sel => <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.25 }}>{(sel as string[]).map(v => <Chip key={v} label={v} size="small" sx={{ height: 20, fontSize: '0.68rem', fontFamily: mono }} />)}</Box>}
                        sx={selectSx}>
                        {outputOptions.map(h => <MenuItem key={h} value={h} sx={{ fontFamily: mono, fontSize: '0.82rem' }}>{h}</MenuItem>)}
                      </Select>
                    </FormControl>

                    {csvPreview.length > 0 && (
                      <TableContainer sx={{ mb: 1.5, borderRadius: 1.5, border: '1px solid rgba(99,102,241,0.1)' }}>
                        <Table size="small">
                          <TableHead><TableRow>{csvHeaders.map(h => (
                            <TableCell key={h} sx={{ fontFamily: mono, fontSize: '0.7rem', color: inputCols.includes(h) ? '#818cf8' : outputCols.includes(h) ? '#34d399' : '#a5b4fc', background: 'rgba(99,102,241,0.06)', py: 0.5, px: 1, borderColor: 'rgba(99,102,241,0.1)' }}>{h}</TableCell>
                          ))}</TableRow></TableHead>
                          <TableBody>{csvPreview.map((row, ri) => (
                            <TableRow key={ri}>{row.map((cell, ci) => (
                              <TableCell key={ci} sx={{ fontFamily: mono, fontSize: '0.68rem', color: '#94a3b8', py: 0.3, px: 1, borderColor: 'rgba(99,102,241,0.06)' }}>{cell}</TableCell>
                            ))}</TableRow>
                          ))}</TableBody>
                        </Table>
                      </TableContainer>
                    )}

                    <Button variant="contained" fullWidth
                      startIcon={uploading ? <CircularProgress size={16} /> : <TrendingUp />}
                      onClick={handleTrain} disabled={inputCols.length === 0 || outputCols.length === 0 || uploading}
                      sx={{ textTransform: 'none', fontFamily: mono }}>
                      {uploading ? 'Training...' : 'Train Model'}
                    </Button>
                  </>
                )}
                {uploadError && <Alert severity="error" sx={{ mt: 1.5, fontSize: '0.78rem' }}>{uploadError}</Alert>}
              </>
            ) : (
              <>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, p: 1, borderRadius: 1.5, background: 'rgba(52,211,153,0.08)', border: '1px solid rgba(52,211,153,0.2)' }}>
                  <TrendingUp sx={{ color: '#34d399', fontSize: 18 }} />
                  <Typography variant="caption" sx={{ color: '#34d399', fontFamily: mono }}>
                    {multiData!.n} samples, {multiData!.inputCols.join(', ')} &rarr; {multiData!.outputCols.join(', ')}
                  </Typography>
                </Box>

                <Typography variant="subtitle2" sx={{ color: '#a5b4fc', mb: 2, fontFamily: mono }}>Tune Hyperparameters</Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, mb: 2.5 }}>
                  <SliderRow label="Learning Rate" value={lr} set={setLr} min={0.001} max={1} step={0.001} />
                  <SliderRow label="Epochs" value={epochs} set={setEpochs} min={10} max={2000} step={10} />
                </Box>

                <Typography variant="subtitle2" sx={{ color: '#a5b4fc', mb: 1, fontFamily: mono }}>Predict</Typography>
                {multiData!.inputCols.map(col => (
                  <TextField key={col} label={col} size="small" fullWidth type="number"
                    value={predInputs[col] || ''} onChange={e => setPredInputs(p => ({ ...p, [col]: e.target.value }))}
                    sx={{ mb: 0.75, '& .MuiInputBase-root': { fontFamily: mono, fontSize: '0.85rem' } }} />
                ))}
                {predOutputs && (
                  <Box sx={{ p: 1.5, borderRadius: 1.5, mb: 1, background: 'rgba(34,211,238,0.06)', border: '1px solid rgba(34,211,238,0.15)' }}>
                    {multiData!.outputCols.map((col, i) => (
                      <Box key={col} sx={{ mb: i < multiData!.k - 1 ? 1 : 0 }}>
                        <Typography variant="caption" sx={{ color: '#64748b' }}>Predicted {col}</Typography>
                        <Typography variant="body1" fontWeight={700} sx={{ color: OUT_COLORS[i % OUT_COLORS.length], fontFamily: mono }}>{predOutputs[i].toFixed(4)}</Typography>
                      </Box>
                    ))}
                  </Box>
                )}
                {isExtrapolating && (
                  <Alert severity="warning" icon={<WarningAmber fontSize="small" />} sx={{ fontSize: '0.72rem', py: 0.25, mb: 1 }}>
                    One or more inputs are outside the training data range -- prediction may be unreliable
                  </Alert>
                )}
                <Button variant="outlined" fullWidth onClick={clearUpload} sx={{ mt: 1, textTransform: 'none', fontFamily: mono, fontSize: '0.8rem' }}>Upload Different Data</Button>
              </>
            )}
          </Paper>
        </Grid>

        {/* ── Right ───────────────────────────────────── */}
        <Grid item xs={12} md={8}>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <Paper elevation={0} sx={{ ...panelSx, p: 2 }}>
                <Typography variant="subtitle2" sx={{ color: '#a5b4fc', mb: 1, fontFamily: mono }}>
                  {isTrained ? 'Actual vs Predicted' : 'Data + Regression Line'}
                </Typography>
                <canvas ref={scatterRef} style={{ width: '100%', height: 320, display: 'block' }} />
              </Paper>
            </Grid>

            <Grid item xs={12} sm={7}>
              <Paper elevation={0} sx={{ ...panelSx, p: 2 }}>
                <Typography variant="subtitle2" sx={{ color: '#a5b4fc', mb: 1, fontFamily: mono }}>Loss Curve (MSE)</Typography>
                <canvas ref={lossRef} style={{ width: '100%', height: 240, display: 'block' }} />
              </Paper>
            </Grid>

            <Grid item xs={12} sm={5}>
              <Paper elevation={0} sx={{ ...panelSx, p: 2, height: '100%' }}>
                <Typography variant="subtitle2" sx={{ color: '#a5b4fc', mb: 2, fontFamily: mono }}>
                  {isTrained ? 'Metrics' : 'Results'}
                </Typography>

                {isTrained && multiMetrics && coeffs ? (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                    {coeffs.map((c, ci) => (
                      <Box key={c.output}>
                        {multiData!.k > 1 && (
                          <Typography variant="caption" fontWeight={700} sx={{ color: OUT_COLORS[ci % OUT_COLORS.length], display: 'block', mb: 0.5 }}>{c.output}</Typography>
                        )}
                        <Typography variant="caption" sx={{ color: '#34d399', fontFamily: mono, fontSize: '0.72rem', display: 'block', mb: 0.5, wordBreak: 'break-all' }}>
                          {c.output} = {c.terms.map((t, ti) => `${ti > 0 && t.value >= 0 ? '+ ' : ''}${t.value.toFixed(4)}*${t.name}`).join(' ')} {c.intercept >= 0 ? '+ ' : ''}{c.intercept.toFixed(4)}
                        </Typography>
                        <MetricRow label="R²" value={multiMetrics[ci].r2.toFixed(6)} good={multiMetrics[ci].r2 > 0.7} />
                        <MetricRow label="MSE" value={multiMetrics[ci].mse.toFixed(6)} />
                        <MetricRow label="RMSE" value={multiMetrics[ci].rmse.toFixed(6)} />
                        <MetricRow label="MAE" value={multiMetrics[ci].mae.toFixed(6)} />
                        {ci < coeffs.length - 1 && <Box sx={{ borderTop: '1px solid rgba(99,102,241,0.1)', mt: 1, mb: 0.5 }} />}
                      </Box>
                    ))}
                  </Box>
                ) : (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    <ResultRow label="True" value={`y = ${trueSlope}x + ${trueIntercept}`} color="#e2e8f0" />
                    <ResultRow label="Learned" value={`y = ${demoTrain.learnedSlope.toFixed(4)}x + ${demoTrain.learnedIntercept.toFixed(4)}`} color="#34d399" />
                    <Box>
                      <Typography variant="caption" sx={{ color: '#64748b' }}>Final MSE</Typography>
                      <Typography variant="h6" fontWeight={700} sx={{ color: '#f1f5f9', fontFamily: mono }}>{demoTrain.lossHistory[demoTrain.lossHistory.length - 1].toFixed(6)}</Typography>
                    </Box>
                    <ResultRow label="Slope Error" value={Math.abs(trueSlope - demoTrain.learnedSlope).toFixed(4)} color="#fbbf24" />
                    <ResultRow label="Intercept Error" value={Math.abs(trueIntercept - demoTrain.learnedIntercept).toFixed(4)} color="#fbbf24" />
                  </Box>
                )}
              </Paper>
            </Grid>
          </Grid>
        </Grid>
      </Grid>
    </ThemedLayout>
  );
};

/* ── small helpers ────────────────────────────────────────────── */

function SliderRow({ label, value, set, min, max, step }: { label: string; value: number; set: (v: number) => void; min: number; max: number; step: number }) {
  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
        <Typography variant="caption" sx={{ color: '#94a3b8' }}>{label}</Typography>
        <Typography variant="caption" sx={{ color: '#e2e8f0', fontFamily: mono, fontWeight: 600 }}>
          {Number.isInteger(step) ? value : value.toFixed(String(step).split('.')[1]?.length || 1)}
        </Typography>
      </Box>
      <Slider value={value} onChange={(_, v) => set(v as number)} min={min} max={max} step={step} size="small" sx={{ py: 0.5 }} />
    </Box>
  );
}

function ResultRow({ label, value, color }: { label: string; value: string; color: string }) {
  return <Box><Typography variant="caption" sx={{ color: '#64748b' }}>{label}</Typography><Typography variant="body2" sx={{ color, fontFamily: mono }}>{value}</Typography></Box>;
}

function MetricRow({ label, value, good }: { label: string; value: string; good?: boolean }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <Typography variant="caption" sx={{ color: '#64748b' }}>{label}</Typography>
      <Typography variant="caption" fontWeight={600} sx={{ fontFamily: mono, color: good === true ? '#34d399' : good === false ? '#f87171' : '#e2e8f0' }}>{value}</Typography>
    </Box>
  );
}

export default LinearRegression;
