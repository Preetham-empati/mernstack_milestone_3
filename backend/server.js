import dns from 'dns';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import documentRoutes from './routes/documentRoutes.js';
import imageRoutes from './routes/imageRoutes.js';
import fs from 'fs';
import path from 'path';

dns.setDefaultResultOrder('ipv4first');
dotenv.config();
connectDB();

const uploadsDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
  console.log(`Created local upload directory: ${uploadsDir}`);
}

const app = express();

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(uploadsDir));

app.use('/api/documents', documentRoutes);
app.use('/api/images', imageRoutes);

app.get('/', (req, res) => {
  res.send('ZenDocs MERN REST API is running successfully.');
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running in development mode on port ${PORT}`);
});
