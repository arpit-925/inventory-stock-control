import app from './app.js';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import { connectDatabase, databaseStatus } from './config/db.js';

app.listen(env.port, () => {
  console.log(`Inventory API listening on port ${env.port}`);
});

let reconnectTimer;
function scheduleConnectionRetry() {
  if (reconnectTimer) return;
  reconnectTimer = setTimeout(async () => {
    reconnectTimer = undefined;
    if (await connectDatabase() || databaseStatus() === 'connected') return;
    scheduleConnectionRetry();
  }, 5000);
  reconnectTimer.unref();
}

mongoose.connection.on('disconnected', scheduleConnectionRetry);
connectDatabase().then((connected) => { if (!connected) scheduleConnectionRetry(); });
