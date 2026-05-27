import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import mongoose from 'mongoose';
import Image from '../models/Image.js';

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const sanitizedOriginal = file.originalname.replace(/[^a-zA-Z0-9.]/g, '_');
    cb(null, `${uniqueSuffix}-${sanitizedOriginal}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedFileTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedFileTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedFileTypes.test(file.mimetype);

  if (extname && mimetype) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed! (jpg, jpeg, png, gif, webp)'), false);
  }
};

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: fileFilter
}).single('image');

router.use((req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      message: 'Database is currently offline',
      error: 'The Express server is running, but MongoDB connection is down. Please configure a correct connection string in backend/.env'
    });
  }
  next();
});

router.get('/', async (req, res) => {
  try {
    const images = await Image.find().sort({ createdAt: -1 });
    res.json(images);
  } catch (error) {
    res.status(500).json({ message: 'Server Error fetching images', error: error.message });
  }
});

router.post('/', (req, res) => {
  upload(req, res, async (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: 'File is too large. Maximum size allowed is 5MB' });
      }
      return res.status(400).json({ message: `Upload Error: ${err.message}` });
    } else if (err) {
      return res.status(400).json({ message: err.message });
    }

    try {
      const { title } = req.body;

      if (!title || !title.trim()) {
        if (req.file) {
          fs.unlinkSync(req.file.path);
        }
        return res.status(400).json({ message: 'Please provide a title for the image' });
      }

      if (!req.file) {
        return res.status(400).json({ message: 'Please select an image file to upload' });
      }

      const protocol = req.protocol;
      const host = req.get('host');
      const imageUrl = `${protocol}://${host}/uploads/${req.file.filename}`;

      const newImage = await Image.create({
        title: title.trim(),
        filename: req.file.filename,
        imageUrl: imageUrl,
        size: req.file.size
      });

      res.status(201).json(newImage);
    } catch (error) {
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }

      if (error.name === 'ValidationError') {
        const messages = Object.values(error.errors).map(val => val.message);
        return res.status(400).json({ message: 'Validation Error', errors: messages });
      }
      res.status(500).json({ message: 'Server Error saving image details', error: error.message });
    }
  });
});

router.delete('/:id', async (req, res) => {
  try {
    const image = await Image.findById(req.params.id);
    if (!image) {
      return res.status(404).json({ message: 'Image record not found' });
    }

    const filePath = path.join('uploads', image.filename);
    if (fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch (fileErr) {
        console.error(`Failed to delete physical file: ${filePath}`, fileErr);
      }
    } else {
      console.warn(`File not found on disk, skipping file delete: ${filePath}`);
    }

    await image.deleteOne();

    res.json({ message: 'Image removed successfully', id: req.params.id });
  } catch (error) {
    if (error.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Image record not found (Invalid ID format)' });
    }
    res.status(500).json({ message: 'Server Error deleting image', error: error.message });
  }
});

export default router;
