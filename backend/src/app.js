import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { databaseStatus } from './config/db.js';
import authRoutes from './routes/auth.js';
import movementRoutes from './routes/movements.js';
import categoryRoutes from './routes/categories.js';
import locationRoutes from './routes/locations.js';
import itemRoutes from './routes/items.js';
import staffRoutes from './routes/staff.js';
import alertRoutes from './routes/alerts.js';
import dashboardRoutes from './routes/dashboard.js';
import importExportRoutes from './routes/importExport.js';
import { env } from './config/env.js';

const app = express();

const corsOptions = {
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    const normalized = origin.replace(/\/+$/, '');
    if (env.clientUrls.includes(normalized)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: false,
  optionsSuccessStatus: 204,
};

app.disable('x-powered-by');
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions));
app.use(express.json({ limit: '5mb' }));
if (env.nodeEnv !== 'test') app.use(morgan('dev'));

app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Stockroom Inventory Management API is running.',
    health: '/api/health',
  });
});

app.get('/api/health', (_req, res) => {
  const database = databaseStatus();
  res.status(database === 'connected' ? 200 : 503).json({
    status: database === 'connected' ? 'ok' : 'degraded', server: 'available', service: 'inventory-api', database,
  });
});

app.use('/api', (req, res, next) => {
  if (req.path === '/health' || databaseStatus() === 'connected') return next();
  return res.status(503).json({ message: 'Database is not ready' });
});

app.use('/api/auth', authRoutes);
app.use('/api/movements', movementRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/locations', locationRoutes);
app.use('/api/items', itemRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/import-export', importExportRoutes);

app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Stockroom Inventory Management API is running.',
    health: '/api/health',
  });
});

app.use((_req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

app.use((error, _req, res, _next) => {
  if (error?.name === 'ZodError') {
    return res.status(400).json({ message: 'Invalid request', issues: error.issues });
  }
  if (error?.code === 11000) {
    if (error?.keyPattern?.barcode) {
      return res.status(409).json({ message: 'An item with this barcode already exists' });
    }
    if (error?.keyPattern?.sku) {
      return res.status(409).json({ message: 'An item with this SKU already exists' });
    }
    return res.status(409).json({ message: 'A record with this value already exists' });
  }
  if (error?.name === 'ValidationError') {
    return res.status(400).json({ message: 'Validation failed', issues: Object.values(error.errors).map(({ path, message }) => ({ path, message })) });
  }
  if (error?.name === 'CastError') return res.status(400).json({ message: 'Invalid identifier or value' });
  const status = error.status || 500;
  res.status(status).json({
    message: status === 500 ? 'An unexpected server error occurred' : error.message,
    ...(error.missingHeaders ? { missingHeaders: error.missingHeaders } : {}),
  });
});

export default app;
