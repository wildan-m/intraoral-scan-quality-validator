import React, { useState } from 'react';
import { ScanUploader } from './components/ScanUploader';
import { PointCloudViewer } from './components/PointCloudViewer';
import { QualityDashboard } from './components/QualityDashboard';
import { RealtimeFeedback } from './components/RealtimeFeedback';
import { QualityMetrics, QualityReport, PointCloudData } from './types/ScanTypes';
import './App.css';

function App() {
  const [pointCloudData, setPointCloudData] = useState<PointCloudData | null>(null);
  const [qualityMetrics, setQualityMetrics] = useState<QualityMetrics | null>(null);
  const [qualityReport, setQualityReport] = useState<QualityReport | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStage, setProcessingStage] = useState<string>('');

  const handleScanProcessed = (data: {
    pointCloud: PointCloudData;
    qualityMetrics: QualityMetrics;
    report: QualityReport;
  }) => {
    setPointCloudData(data.pointCloud);
    setQualityMetrics(data.qualityMetrics);
    setQualityReport(data.report);
    setIsProcessing(false);
  };

  const handleProcessingUpdate = (stage: string) => {
    setProcessingStage(stage);
  };

  const handleReset = () => {
    setPointCloudData(null);
    setQualityMetrics(null);
    setQualityReport(null);
    setIsProcessing(false);
    setProcessingStage('');
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>Real-Time Intraoral Scan Quality Validator</h1>
        <p className="App-subtitle">
          Advanced 3D scan analysis for dental manufacturing precision
        </p>
      </header>

      <main className="App-main">
        {!pointCloudData ? (
          <div className="upload-section">
            <ScanUploader 
              onScanProcessed={handleScanProcessed}
              onProcessingUpdate={handleProcessingUpdate}
              onProcessingStart={() => setIsProcessing(true)}
            />
            
            {isProcessing && (
              <RealtimeFeedback 
                stage={processingStage}
                isProcessing={isProcessing}
              />
            )}
          </div>
        ) : (
          <div className="analysis-section">
            <div className="viewer-container">
              <PointCloudViewer 
                pointCloudData={pointCloudData}
                qualityMetrics={qualityMetrics}
              />
            </div>
            
            <div className="dashboard-container">
              <QualityDashboard 
                qualityMetrics={qualityMetrics}
                qualityReport={qualityReport}
                onReset={handleReset}
              />
            </div>
          </div>
        )}
      </main>

      <footer className="App-footer">
        <p>Demonstrating advanced 3D scanning and point cloud analysis capabilities</p>
        <p>Precision: ±0.1mm | Real-time processing | Manufacturing ready</p>
      </footer>
    </div>
  );
}

export default App;