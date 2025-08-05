import { PointCloud } from './QualityAnalyzer';
export declare class PointCloudProcessor {
    parseFile(filePath: string, extension: string, maxPoints?: number): Promise<PointCloud>;
    private parseSTL;
    private isAsciiSTL;
    private parseAsciiSTL;
    private parseBinarySTL;
    private parsePLY;
    private parseAsciiPLY;
    private parseBinaryPLY;
    private parseOBJ;
    private createPointCloudWithMetadata;
    private generateQualityColors;
    private calculateLocalDensity;
    private densityToColor;
}
//# sourceMappingURL=PointCloudProcessor.d.ts.map