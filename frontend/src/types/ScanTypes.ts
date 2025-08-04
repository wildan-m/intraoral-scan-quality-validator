export interface PointCloudData {
  vertices: number[];
  colors?: number[];
  normals?: number[];
  metadata?: {
    pointCount: number;
    bounds: {
      min: [number, number, number];
      max: [number, number, number];
    };
  };
}

export interface QualityMetrics {
  overallScore: number;
  pointDensity: {
    average: number;
    minimum: number;
    maximum: number;
    distribution: number[];
  };
  coverage: {
    percentage: number;
    gaps: Array<{
      position: [number, number, number];
      size: number;
      severity: 'minor' | 'moderate' | 'critical';
    }>;
  };
  precision: {
    accuracy: number;
    standardDeviation: number;
    outliers: number;
  };
  anatomicalCompleteness: {
    score: number;
    missingRegions: string[];
    recommendations: string[];
  };
  manufacturingReadiness: {
    cad_compatible: boolean;
    tolerance_met: boolean;
    issues: string[];
  };
}

export interface QualityReport {
  fileName: string;
  timestamp: string;
  summary: string;
  grade: 'excellent' | 'good' | 'acceptable' | 'poor';
  metrics: QualityMetrics;
  recommendations: string[];
  manufacturingNotes: string[];
}

export interface ProcessingStage {
  stage: 'parsing' | 'analyzing' | 'generating-report' | 'complete';
  progress?: number;
  message?: string;
}