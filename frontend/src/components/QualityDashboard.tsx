import React, { useState } from 'react';
import { QualityMetrics, QualityReport } from '../types/ScanTypes';
import './QualityDashboard.css';

interface QualityDashboardProps {
  qualityMetrics: QualityMetrics | null;
  qualityReport: QualityReport | null;
  onReset: () => void;
}

export const QualityDashboard: React.FC<QualityDashboardProps> = ({
  qualityMetrics,
  qualityReport,
  onReset
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'details' | 'report'>('overview');

  if (!qualityMetrics || !qualityReport) {
    return <div>Loading dashboard...</div>;
  }

  const getGradeColor = (grade: string) => {
    switch (grade) {
      case 'excellent': return '#22c55e';
      case 'good': return '#3b82f6';
      case 'acceptable': return '#f59e0b';
      case 'poor': return '#ef4444';
      default: return '#6b7280';
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return '#22c55e';
    if (score >= 75) return '#3b82f6';
    if (score >= 60) return '#f59e0b';
    return '#ef4444';
  };

  const exportReport = () => {
    const reportData = {
      ...qualityReport,
      exportedAt: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(reportData, null, 2)], {
      type: 'application/json'
    });
    
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `scan-quality-report-${qualityReport.fileName.replace(/\.[^/.]+$/, '')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="quality-dashboard">
      <div className="dashboard-header">
        <h2>Quality Analysis Dashboard</h2>
        <div className="header-actions">
          <button className="export-btn" onClick={exportReport}>
            📄 Export Report
          </button>
          <button className="reset-btn" onClick={onReset}>
            🔄 New Scan
          </button>
        </div>
      </div>

      <div className="dashboard-tabs">
        <button 
          className={`tab ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button 
          className={`tab ${activeTab === 'details' ? 'active' : ''}`}
          onClick={() => setActiveTab('details')}
        >
          Details
        </button>
        <button 
          className={`tab ${activeTab === 'report' ? 'active' : ''}`}
          onClick={() => setActiveTab('report')}
        >
          Report
        </button>
      </div>

      {activeTab === 'overview' && (
        <div className="overview-tab">
          <div className="overall-score">
            <h3>Overall Quality Score</h3>
            <div 
              className="score-circle"
              style={{ borderColor: getGradeColor(qualityReport.grade) }}
            >
              <span className="score-number">
                {qualityMetrics.overallScore.toFixed(1)}%
              </span>
              <span 
                className="score-grade"
                style={{ color: getGradeColor(qualityReport.grade) }}
              >
                {qualityReport.grade.toUpperCase()}
              </span>
            </div>
          </div>

          <div className="metrics-grid">
            <div className="metric-card">
              <h4>Point Density</h4>
              <div className="metric-value" style={{ color: getScoreColor((qualityMetrics.pointDensity.average / 500) * 100) }}>
                {qualityMetrics.pointDensity.average} pts/mm²
              </div>
              <div className="metric-range">
                Min: {qualityMetrics.pointDensity.minimum} | Max: {qualityMetrics.pointDensity.maximum}
              </div>
            </div>

            <div className="metric-card">
              <h4>Coverage</h4>
              <div className="metric-value" style={{ color: getScoreColor(qualityMetrics.coverage.percentage) }}>
                {qualityMetrics.coverage.percentage.toFixed(1)}%
              </div>
              <div className="metric-range">
                {qualityMetrics.coverage.gaps.length} gaps detected
              </div>
            </div>

            <div className="metric-card">
              <h4>Precision</h4>
              <div className="metric-value" style={{ color: getScoreColor(qualityMetrics.precision.accuracy) }}>
                {qualityMetrics.precision.accuracy.toFixed(1)}%
              </div>
              <div className="metric-range">
                ±{qualityMetrics.precision.standardDeviation.toFixed(3)}mm
              </div>
            </div>

            <div className="metric-card">
              <h4>Manufacturing</h4>
              <div className="metric-value" style={{ color: qualityMetrics.manufacturingReadiness.cad_compatible ? '#22c55e' : '#ef4444' }}>
                {qualityMetrics.manufacturingReadiness.cad_compatible ? '✅ Ready' : '⚠️ Issues'}
              </div>
              <div className="metric-range">
                {qualityMetrics.manufacturingReadiness.tolerance_met ? 'Tolerance OK' : 'Tolerance Issues'}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'details' && (
        <div className="details-tab">
          <div className="detail-section">
            <h4>Anatomical Completeness</h4>
            <div className="completeness-score">
              Score: {qualityMetrics.anatomicalCompleteness.score.toFixed(1)}%
            </div>
            {qualityMetrics.anatomicalCompleteness.missingRegions.length > 0 && (
              <div className="missing-regions">
                <h5>Missing Regions:</h5>
                <ul>
                  {qualityMetrics.anatomicalCompleteness.missingRegions.map((region, index) => (
                    <li key={index}>{region.replace('_', ' ')}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="detail-section">
            <h4>Coverage Gaps</h4>
            {qualityMetrics.coverage.gaps.length > 0 ? (
              <div className="gaps-list">
                {qualityMetrics.coverage.gaps.map((gap, index) => (
                  <div key={index} className={`gap-item ${gap.severity}`}>
                    <span className="gap-severity">{gap.severity}</span>
                    <span className="gap-size">Size: {gap.size.toFixed(2)}mm²</span>
                    <span className="gap-position">
                      Position: ({gap.position[0].toFixed(1)}, {gap.position[1].toFixed(1)}, {gap.position[2].toFixed(1)})
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="no-gaps">No significant coverage gaps detected</p>
            )}
          </div>

          <div className="detail-section">
            <h4>Precision Analysis</h4>
            <div className="precision-details">
              <div className="precision-item">
                <span>Standard Deviation:</span>
                <span>{qualityMetrics.precision.standardDeviation.toFixed(3)}mm</span>
              </div>
              <div className="precision-item">
                <span>Outliers:</span>
                <span>{qualityMetrics.precision.outliers}</span>
              </div>
              <div className="precision-item">
                <span>Accuracy:</span>
                <span>{qualityMetrics.precision.accuracy.toFixed(1)}%</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'report' && (
        <div className="report-tab">
          <div className="report-header">
            <h4>{qualityReport.fileName}</h4>
            <p className="report-timestamp">
              Generated: {new Date(qualityReport.timestamp).toLocaleString()}
            </p>
          </div>

          <div className="report-summary">
            <h5>Summary</h5>
            <p>{qualityReport.summary}</p>
          </div>

          <div className="recommendations-section">
            <h5>Recommendations</h5>
            {qualityReport.recommendations.length > 0 ? (
              <ul className="recommendations-list">
                {qualityReport.recommendations.map((rec, index) => (
                  <li key={index}>{rec}</li>
                ))}
              </ul>
            ) : (
              <p className="no-recommendations">No specific recommendations - scan quality is good!</p>
            )}
          </div>

          <div className="manufacturing-notes">
            <h5>Manufacturing Notes</h5>
            <ul className="notes-list">
              {qualityReport.manufacturingNotes.map((note, index) => (
                <li key={index} className={note.startsWith('✅') ? 'success' : 'warning'}>
                  {note}
                </li>
              ))}
            </ul>
          </div>

          {qualityMetrics.manufacturingReadiness.issues.length > 0 && (
            <div className="issues-section">
              <h5>Manufacturing Issues</h5>
              <ul className="issues-list">
                {qualityMetrics.manufacturingReadiness.issues.map((issue, index) => (
                  <li key={index} className="issue-item">⚠️ {issue}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};