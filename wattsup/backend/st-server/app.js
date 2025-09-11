const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const smartthingsRoutes = require('./routes/smartthings');
const devicesRoutes = require('./routes/devices');
const oauthRoutes = require('./routes/oauth');

const app = express();
const PORT = process.env.PORT || 8083;

// 보안 설정
app.use(helmet());
app.use(cors({
  origin: ['https://j13a201a.p.ssafy.io'],
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15분
  max: 100 // 요청 제한
});
app.use(limiter);

// Body parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/smartthings', smartthingsRoutes);
app.use('/devices', devicesRoutes);
app.use('/oauth', oauthRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Error handling
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ error: 'Internal Server Error' });
});

app.listen(PORT, () => {
  console.log(`Watts Up SmartThings Server running on port ${PORT}`);
});
