import React from 'react';
import './RealtimeFeedback.css';

interface RealtimeFeedbackProps {
  stage: string;
  isProcessing: boolean;
}

export const RealtimeFeedback: React.FC<RealtimeFeedbackProps> = ({
  stage,
  isProcessing
}) => {
  const getStageIcon = (stage: string) => {
    if (stage.includes('parsing')) return '📄';
    if (stage.includes('analyzing')) return '🔍';
    if (stage.includes('generating')) return '📊';
    if (stage.includes('complete')) return '✅';
    return '⚡';
  };

  const getProgressValue = (stage: string) => {
    if (stage.includes('parsing')) return 25;
    if (stage.includes('analyzing')) return 50;
    if (stage.includes('generating')) return 75;
    if (stage.includes('complete')) return 100;
    
    const match = stage.match(/(\d+)%/);
    return match ? parseInt(match[1]) : 0;
  };

  return (
    <div className="realtime-feedback">
      <div className="feedback-card">
        <div className="processing-header">
          <h3>Processing Scan...</h3>
          <div className="processing-spinner">
            <div className="spinner"></div>
          </div>
        </div>

        <div className="stage-info">
          <div className="stage-icon">
            {getStageIcon(stage)}
          </div>
          <div className="stage-text">
            {stage || 'Initializing...'}
          </div>
        </div>

        <div className="progress-container">
          <div className="progress-bar">
            <div 
              className="progress-fill"
              style={{ width: `${getProgressValue(stage)}%` }}
            ></div>
          </div>
          <div className="progress-text">
            {getProgressValue(stage)}%
          </div>
        </div>

        <div className="processing-steps">
          <div className={`step ${stage.includes('parsing') ? 'active' : stage.includes('analyzing') || stage.includes('generating') || stage.includes('complete') ? 'completed' : ''}`}>
            <div className="step-icon">📄</div>
            <div className="step-label">Parse File</div>
          </div>
          
          <div className={`step ${stage.includes('analyzing') ? 'active' : stage.includes('generating') || stage.includes('complete') ? 'completed' : ''}`}>
            <div className="step-icon">🔍</div>
            <div className="step-label">Analyze Quality</div>
          </div>
          
          <div className={`step ${stage.includes('generating') ? 'active' : stage.includes('complete') ? 'completed' : ''}`}>
            <div className="step-icon">📊</div>
            <div className="step-label">Generate Report</div>
          </div>
          
          <div className={`step ${stage.includes('complete') ? 'completed' : ''}`}>
            <div className="step-icon">✅</div>
            <div className="step-label">Complete</div>
          </div>
        </div>

        <div className="processing-info">
          <div className="info-item">
            <span className="info-label">Analysis:</span>
            <span className="info-value">Point cloud processing & quality metrics</span>
          </div>
          <div className="info-item">
            <span className="info-label">Precision:</span>
            <span className="info-value">±0.1mm accuracy verification</span>
          </div>
          <div className="info-item">
            <span className="info-label">Manufacturing:</span>
            <span className="info-value">CAD/CAM compatibility check</span>
          </div>
        </div>
      </div>

      <div className="technical-details">
        <h4>Real-Time Analysis</h4>
        <div className="tech-grid">
          <div className="tech-item">
            <span className="tech-icon">🎯</span>
            <span>Point Density Calculation</span>
          </div>
          <div className="tech-item">
            <span className="tech-icon">📐</span>
            <span>Surface Normal Computation</span>
          </div>
          <div className="tech-item">
            <span className="tech-icon">🔍</span>
            <span>Coverage Gap Detection</span>
          </div>
          <div className="tech-item">
            <span className="tech-icon">⚙️</span>
            <span>Manufacturing Validation</span>
          </div>
        </div>
      </div>
    </div>
  );
};