import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import dotenv from 'dotenv';

import { apiLimiter, aiLimiter } from './middleware/rateLimiter.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

import resumeRoutes from './routes/resume.js';
import questionRoutes from './routes/questions.js';
import interviewRoutes from './routes/interview.js';
import reportRoutes from './routes/reports.js';
import dashboardRoutes from './routes/dashboard.js';
import progressRoutes from './routes/progress.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet());
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(compression());
app.use(express.json({ limit: '2mb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(apiLimiter);

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'interviewace-backend' }));

// AI-heavy routes get the tighter limiter in addition to the global one
app.use('/api/resume', aiLimiter, resumeRoutes);
app.use('/api/questions', aiLimiter, questionRoutes);
app.use('/api/interview', interviewRoutes); // per-route aiLimiter would double-count /start; scored inline
app.use('/api/reports', reportRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/progress', progressRoutes);

app.use(notFound);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`InterviewAce API listening on port ${PORT} (${process.env.NODE_ENV || 'development'})`);
});

export default app;
