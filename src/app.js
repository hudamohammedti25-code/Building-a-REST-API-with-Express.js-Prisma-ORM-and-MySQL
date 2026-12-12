import express from 'express';
import bookRoutes from './routes/book.routes.js';
import memberRoutes from './routes/member.routes.js';
import loanRoutes from './routes/loan.routes.js';
import { errorHandler } from './middlewares/error.js';

export const app = express();

app.use(express.json());
app.use('/api/books', bookRoutes);
app.use('/api/members', memberRoutes);
app.use('/api/loans', loanRoutes);
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
app.use(errorHandler);