import 'dotenv/config';

function parseClientUrls(raw) {
  const value = raw || 'http://localhost:5173';
  return value
    .split(',')
    .map((entry) => entry.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

const clientUrls = parseClientUrls(process.env.CLIENT_URL);

export const env = {
  port: Number(process.env.PORT) || 5000,
  clientUrl: clientUrls[0] || 'http://localhost:5173',
  clientUrls,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/inventory_stock_control?replicaSet=rs0',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  nodeEnv: process.env.NODE_ENV || 'development',
};
