import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { createServer } from 'http';
import { Server } from 'socket.io';
import path from 'path';
import fs from 'fs';

import { QualityAnalyzer } from './services/QualityAnalyzer';
import { PointCloudProcessor } from './services/PointCloudProcessor';

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const upload = multer({
  dest: 'uploads/',
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.stl', '.ply', '.obj'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only STL, PLY, and OBJ files are allowed.'));
    }
  },
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB limit
  }
});

const qualityAnalyzer = new QualityAnalyzer();
const pointCloudProcessor = new PointCloudProcessor();

app.post('/api/upload-scan', upload.single('scanFile'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const filePath = req.file.path;
    const originalName = req.file.originalname;
    const fileExtension = path.extname(originalName).toLowerCase();

    console.log(`Processing scan file: ${originalName}`);

    const socketId = req.body.socketId;
    if (socketId) {
      io.to(socketId).emit('processing-started', { 
        fileName: originalName,
        stage: 'parsing'
      });
    }

    // Handle maxPoints properly - 0 means no limit (full detail)
    const maxPointsParam = req.body.maxPoints;
    const maxPoints = maxPointsParam !== undefined ? parseInt(maxPointsParam) : 5000;
    const pointCloud = await pointCloudProcessor.parseFile(filePath, fileExtension, maxPoints);
    
    if (socketId) {
      io.to(socketId).emit('processing-update', { 
        stage: 'analyzing',
        progress: 30
      });
    }

    const qualityMetrics = await qualityAnalyzer.analyzeQuality(pointCloud);

    if (socketId) {
      io.to(socketId).emit('processing-update', { 
        stage: 'generating-report',
        progress: 80
      });
    }

    const report = await qualityAnalyzer.generateReport(qualityMetrics, originalName);

    fs.unlinkSync(filePath);

    if (socketId) {
      io.to(socketId).emit('processing-complete', { 
        pointCloud: {
          vertices: pointCloud.vertices.slice(0, 10000), // Limit for demo
          colors: pointCloud.colors?.slice(0, 30000) || []
        },
        qualityMetrics,
        report
      });
    }

    res.json({
      success: true,
      pointCloud: {
        vertices: pointCloud.vertices.slice(0, 10000),
        colors: pointCloud.colors?.slice(0, 30000) || []
      },
      qualityMetrics,
      report
    });

  } catch (error) {
    console.error('Error processing scan:', error);
    
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    const socketId = req.body.socketId;
    if (socketId) {
      io.to(socketId).emit('processing-error', { 
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }

    res.status(500).json({ 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

app.get('/api/metrics/standards', (req, res) => {
  res.json({
    precisionThreshold: 0.1, // ±0.1mm for dental precision
    minimumPointDensity: 500, // points per mm²
    coverageThreshold: 95, // 95% minimum coverage
    qualityGrades: {
      excellent: { min: 90, color: '#22c55e' },
      good: { min: 75, color: '#3b82f6' },
      acceptable: { min: 60, color: '#f59e0b' },
      poor: { min: 0, color: '#ef4444' }
    }
  });
});

io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);

  socket.on('join-processing', (data) => {
    socket.join(data.processingId);
    console.log(`Socket ${socket.id} joined processing room: ${data.processingId}`);
  });

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
});

if (!fs.existsSync('uploads')) {
  fs.mkdirSync('uploads');
}

server.listen(PORT, () => {
  console.log(`🚀 Intraoral Scan Quality Validator server running on port ${PORT}`);
  console.log(`📊 Quality analysis endpoints ready`);
  console.log(`🔌 WebSocket server ready for real-time feedback`);
});