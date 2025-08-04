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
export interface PointCloud {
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
export declare class QualityAnalyzer {
    private readonly PRECISION_THRESHOLD;
    private readonly MIN_POINT_DENSITY;
    private readonly COVERAGE_THRESHOLD;
    analyzeQuality(pointCloud: PointCloud): Promise<QualityMetrics>;
    private calculatePointDensity;
    private analyzeCoverage;
    private assessPrecision;
    private assessAnatomicalCompleteness;
    private assessManufacturingReadiness;
    private calculateOverallScore;
    generateReport(metrics: QualityMetrics, fileName: string): Promise<QualityReport>;
    private determineGrade;
    private generateSummary;
    private generateRecommendations;
    private generateManufacturingNotes;
    private calculateBounds;
    private estimateSurfaceArea;
    private calculateDensityDistribution;
    private detectCoverageGaps;
    private calculateSurfaceDeviations;
    private detectAnatomicalFeatures;
    private calculateBoundingBoxSize;
}
//# sourceMappingURL=QualityAnalyzer.d.ts.map