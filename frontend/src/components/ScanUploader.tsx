import React, { useState, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { QualityMetrics, QualityReport, PointCloudData } from '../types/ScanTypes';
import './ScanUploader.css';

interface ScanUploaderProps {
  onScanProcessed: (data: {
    pointCloud: PointCloudData;
    qualityMetrics: QualityMetrics;
    report: QualityReport;
  }) => void;
  onProcessingUpdate: (stage: string) => void;
  onProcessingStart: () => void;
}

export const ScanUploader: React.FC<ScanUploaderProps> = ({
  onScanProcessed,
  onProcessingUpdate,
  onProcessingStart
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [processingQuality, setProcessingQuality] = useState<'fast' | 'balanced' | 'high' | 'full'>('fast');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const socketRef = useRef<Socket | null>(null);

  const initializeSocket = () => {
    if (!socketRef.current) {
      socketRef.current = io('http://localhost:3001');
      
      socketRef.current.on('processing-started', (data) => {
        onProcessingUpdate(`Processing ${data.fileName}...`);
      });

      socketRef.current.on('processing-update', (data) => {
        onProcessingUpdate(`${data.stage.replace('-', ' ')}: ${data.progress || 0}%`);
      });

      socketRef.current.on('processing-complete', (data) => {
        onScanProcessed(data);
        socketRef.current?.disconnect();
        socketRef.current = null;
      });

      socketRef.current.on('processing-error', (data) => {
        setUploadError(data.error);
        socketRef.current?.disconnect();
        socketRef.current = null;
      });
    }
  };

  const handleFileUpload = async (file: File) => {
    if (!file) return;

    const allowedTypes = ['.stl', '.ply', '.obj'];
    const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
    
    if (!allowedTypes.includes(fileExtension)) {
      setUploadError('Please upload an STL, PLY, or OBJ file');
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      setUploadError('File size must be less than 50MB');
      return;
    }

    setUploadError(null);
    onProcessingStart();
    
    try {
      initializeSocket();
      
      const formData = new FormData();
      formData.append('scanFile', file);
      formData.append('socketId', socketRef.current?.id || '');
      
      // Add processing quality parameter
      const maxPointsMap = {
        fast: 5000,
        balanced: 20000,
        high: 50000,
        full: 0 // 0 means no limit
      };
      formData.append('maxPoints', maxPointsMap[processingQuality].toString());

      const response = await fetch('http://localhost:3001/api/upload-scan', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Upload failed');
      }

      // Handle direct response as fallback if WebSocket doesn't work
      const responseData = await response.json();
      if (responseData.success) {
        onScanProcessed(responseData);
        if (socketRef.current) {
          socketRef.current.disconnect();
          socketRef.current = null;
        }
      }

    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Upload failed');
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileUpload(files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileUpload(files[0]);
    }
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="scan-uploader">
      <div 
        className={`upload-area ${isDragging ? 'dragging' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleClick}
      >
        <div className="upload-icon">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M7 10L12 5L17 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M12 5V19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M5 21H19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        
        <h3>Upload Intraoral Scan</h3>
        <p>Drag and drop your STL, PLY, or OBJ file here</p>
        <button className="upload-button">
          Choose File
        </button>
        
        <div className="file-info">
          <p>Supported formats: STL, PLY, OBJ</p>
          <p>Maximum file size: 50MB</p>
        </div>
      </div>
      
      <div className="processing-quality">
        <h4>Processing Quality</h4>
        <div className="quality-options">
          <label className={`quality-option ${processingQuality === 'fast' ? 'selected' : ''}`}>
            <input
              type="radio"
              name="processingQuality"
              value="fast"
              checked={processingQuality === 'fast'}
              onChange={(e) => setProcessingQuality(e.target.value as 'fast' | 'balanced' | 'high' | 'full')}
            />
            <div className="option-content">
              <span className="option-title">⚡ Fast</span>
              <span className="option-desc">5K points • Quick preview</span>
            </div>
          </label>
          
          <label className={`quality-option ${processingQuality === 'balanced' ? 'selected' : ''}`}>
            <input
              type="radio"
              name="processingQuality"
              value="balanced"
              checked={processingQuality === 'balanced'}
              onChange={(e) => setProcessingQuality(e.target.value as 'fast' | 'balanced' | 'high' | 'full')}
            />
            <div className="option-content">
              <span className="option-title">⚖️ Balanced</span>
              <span className="option-desc">20K points • Good detail</span>
            </div>
          </label>
          
          <label className={`quality-option ${processingQuality === 'high' ? 'selected' : ''}`}>
            <input
              type="radio"
              name="processingQuality"
              value="high"
              checked={processingQuality === 'high'}
              onChange={(e) => setProcessingQuality(e.target.value as 'fast' | 'balanced' | 'high' | 'full')}
            />
            <div className="option-content">
              <span className="option-title">🎯 High</span>
              <span className="option-desc">50K points • High detail</span>
            </div>
          </label>
          
          <label className={`quality-option ${processingQuality === 'full' ? 'selected' : ''}`}>
            <input
              type="radio"
              name="processingQuality"
              value="full"
              checked={processingQuality === 'full'}
              onChange={(e) => setProcessingQuality(e.target.value as 'fast' | 'balanced' | 'high' | 'full')}
            />
            <div className="option-content">
              <span className="option-title">🔬 Full Detail</span>
              <span className="option-desc">No limit • Maximum quality</span>
            </div>
          </label>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".stl,.ply,.obj"
        onChange={handleFileInputChange}
        style={{ display: 'none' }}
      />

      {uploadError && (
        <div className="error-message">
          <span className="error-icon">⚠️</span>
          {uploadError}
        </div>
      )}

      <div className="features-preview">
        <h4>Analysis Features</h4>
        <div className="features-grid">
          <div className="feature-item">
            <span className="feature-icon">🎯</span>
            <span>Point Density Analysis</span>
          </div>
          <div className="feature-item">
            <span className="feature-icon">📊</span>
            <span>Coverage Assessment</span>
          </div>
          <div className="feature-item">
            <span className="feature-icon">🔧</span>
            <span>Manufacturing Readiness</span>
          </div>
          <div className="feature-item">
            <span className="feature-icon">⚡</span>
            <span>Real-time Feedback</span>
          </div>
        </div>
      </div>
    </div>
  );
};