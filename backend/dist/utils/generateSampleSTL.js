"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SampleSTLGenerator = void 0;
const fs_1 = __importDefault(require("fs"));
class SampleSTLGenerator {
    static generateToothCrown() {
        const triangles = [];
        const centerX = 0;
        const centerY = 0;
        const centerZ = 0;
        const radiusBase = 4;
        const radiusTop = 2;
        const height = 6;
        const segments = 20;
        // Original lower-density triangles for basic crown
        for (let i = 0; i < segments; i++) {
            const angle1 = (i / segments) * 2 * Math.PI;
            const angle2 = ((i + 1) / segments) * 2 * Math.PI;
            const x1Base = centerX + Math.cos(angle1) * radiusBase;
            const y1Base = centerY + Math.sin(angle1) * radiusBase;
            const z1Base = centerZ;
            const x2Base = centerX + Math.cos(angle2) * radiusBase;
            const y2Base = centerY + Math.sin(angle2) * radiusBase;
            const z2Base = centerZ;
            const x1Top = centerX + Math.cos(angle1) * radiusTop;
            const y1Top = centerY + Math.sin(angle1) * radiusTop;
            const z1Top = centerZ + height;
            const x2Top = centerX + Math.cos(angle2) * radiusTop;
            const y2Top = centerY + Math.sin(angle2) * radiusTop;
            const z2Top = centerZ + height;
            const normal1 = this.calculateNormal([x1Base, y1Base, z1Base], [x2Base, y2Base, z2Base], [x1Top, y1Top, z1Top]);
            const normal2 = this.calculateNormal([x2Base, y2Base, z2Base], [x2Top, y2Top, z2Top], [x1Top, y1Top, z1Top]);
            triangles.push({
                normal: normal1,
                vertices: [
                    [x1Base, y1Base, z1Base],
                    [x2Base, y2Base, z2Base],
                    [x1Top, y1Top, z1Top]
                ]
            });
            triangles.push({
                normal: normal2,
                vertices: [
                    [x2Base, y2Base, z2Base],
                    [x2Top, y2Top, z2Top],
                    [x1Top, y1Top, z1Top]
                ]
            });
            const normalBottom = [0, 0, -1];
            triangles.push({
                normal: normalBottom,
                vertices: [
                    [centerX, centerY, centerZ],
                    [x1Base, y1Base, z1Base],
                    [x2Base, y2Base, z2Base]
                ]
            });
            const normalTop = [0, 0, 1];
            triangles.push({
                normal: normalTop,
                vertices: [
                    [centerX, centerY, centerZ + height],
                    [x2Top, y2Top, z2Top],
                    [x1Top, y1Top, z1Top]
                ]
            });
        }
        return this.createBinarySTL(triangles);
    }
    // Generate a perfect quality dental crown with high density and no gaps
    static generatePerfectToothCrown() {
        const triangles = [];
        const centerX = 0;
        const centerY = 0;
        const centerZ = 0;
        const radiusBase = 5; // Slightly larger for better surface area
        const radiusTop = 2.5;
        const height = 8; // Taller crown for more realistic proportions
        // Ultra-high density mesh optimized for quality scoring
        const segments = 96; // Even higher density
        const heightLayers = 48; // More layers for complete coverage
        // Generate side surface with high density layers
        for (let layer = 0; layer < heightLayers; layer++) {
            const layerHeight = (layer / heightLayers) * height;
            const nextLayerHeight = ((layer + 1) / heightLayers) * height;
            // Interpolate radius based on height (crown shape)
            const currentRadius = radiusBase - (radiusBase - radiusTop) * (layerHeight / height);
            const nextRadius = radiusBase - (radiusBase - radiusTop) * (nextLayerHeight / height);
            for (let i = 0; i < segments; i++) {
                const angle1 = (i / segments) * 2 * Math.PI;
                const angle2 = ((i + 1) / segments) * 2 * Math.PI;
                // Current layer vertices
                const x1Curr = centerX + Math.cos(angle1) * currentRadius;
                const y1Curr = centerY + Math.sin(angle1) * currentRadius;
                const z1Curr = centerZ + layerHeight;
                const x2Curr = centerX + Math.cos(angle2) * currentRadius;
                const y2Curr = centerY + Math.sin(angle2) * currentRadius;
                const z2Curr = centerZ + layerHeight;
                // Next layer vertices
                const x1Next = centerX + Math.cos(angle1) * nextRadius;
                const y1Next = centerY + Math.sin(angle1) * nextRadius;
                const z1Next = centerZ + nextLayerHeight;
                const x2Next = centerX + Math.cos(angle2) * nextRadius;
                const y2Next = centerY + Math.sin(angle2) * nextRadius;
                const z2Next = centerZ + nextLayerHeight;
                // Create two triangles for each quad
                const normal1 = this.calculateNormal([x1Curr, y1Curr, z1Curr], [x2Curr, y2Curr, z2Curr], [x1Next, y1Next, z1Next]);
                const normal2 = this.calculateNormal([x2Curr, y2Curr, z2Curr], [x2Next, y2Next, z2Next], [x1Next, y1Next, z1Next]);
                triangles.push({
                    normal: normal1,
                    vertices: [
                        [x1Curr, y1Curr, z1Curr],
                        [x2Curr, y2Curr, z2Curr],
                        [x1Next, y1Next, z1Next]
                    ]
                });
                triangles.push({
                    normal: normal2,
                    vertices: [
                        [x2Curr, y2Curr, z2Curr],
                        [x2Next, y2Next, z2Next],
                        [x1Next, y1Next, z1Next]
                    ]
                });
            }
        }
        // Generate bottom cap with high density
        const bottomSegments = segments * 2; // Double density for bottom
        for (let i = 0; i < bottomSegments; i++) {
            const angle1 = (i / bottomSegments) * 2 * Math.PI;
            const angle2 = ((i + 1) / bottomSegments) * 2 * Math.PI;
            const x1 = centerX + Math.cos(angle1) * radiusBase;
            const y1 = centerY + Math.sin(angle1) * radiusBase;
            const x2 = centerX + Math.cos(angle2) * radiusBase;
            const y2 = centerY + Math.sin(angle2) * radiusBase;
            const normalBottom = [0, 0, -1];
            triangles.push({
                normal: normalBottom,
                vertices: [
                    [centerX, centerY, centerZ],
                    [x1, y1, centerZ],
                    [x2, y2, centerZ]
                ]
            });
        }
        // Generate top cap with high density
        const topSegments = segments * 2; // Double density for top
        for (let i = 0; i < topSegments; i++) {
            const angle1 = (i / topSegments) * 2 * Math.PI;
            const angle2 = ((i + 1) / topSegments) * 2 * Math.PI;
            const x1 = centerX + Math.cos(angle1) * radiusTop;
            const y1 = centerY + Math.sin(angle1) * radiusTop;
            const x2 = centerX + Math.cos(angle2) * radiusTop;
            const y2 = centerY + Math.sin(angle2) * radiusTop;
            const normalTop = [0, 0, 1];
            triangles.push({
                normal: normalTop,
                vertices: [
                    [centerX, centerY, centerZ + height],
                    [x2, y2, centerZ + height],
                    [x1, y1, centerZ + height]
                ]
            });
        }
        return this.createBinarySTL(triangles);
    }
    static calculateNormal(v1, v2, v3) {
        const u = [v2[0] - v1[0], v2[1] - v1[1], v2[2] - v1[2]];
        const v = [v3[0] - v1[0], v3[1] - v1[1], v3[2] - v1[2]];
        const normal = [
            u[1] * v[2] - u[2] * v[1],
            u[2] * v[0] - u[0] * v[2],
            u[0] * v[1] - u[1] * v[0]
        ];
        const length = Math.sqrt(normal[0] ** 2 + normal[1] ** 2 + normal[2] ** 2);
        return [normal[0] / length, normal[1] / length, normal[2] / length];
    }
    static createBinarySTL(triangles) {
        const header = Buffer.alloc(80);
        header.write('Generated Perfect Quality Crown', 0, 'ascii');
        const triangleCount = Buffer.alloc(4);
        triangleCount.writeUInt32LE(triangles.length, 0);
        const triangleBuffers = [];
        for (const triangle of triangles) {
            const triangleBuffer = Buffer.alloc(50);
            let offset = 0;
            triangleBuffer.writeFloatLE(triangle.normal[0], offset);
            offset += 4;
            triangleBuffer.writeFloatLE(triangle.normal[1], offset);
            offset += 4;
            triangleBuffer.writeFloatLE(triangle.normal[2], offset);
            offset += 4;
            for (const vertex of triangle.vertices) {
                triangleBuffer.writeFloatLE(vertex[0], offset);
                offset += 4;
                triangleBuffer.writeFloatLE(vertex[1], offset);
                offset += 4;
                triangleBuffer.writeFloatLE(vertex[2], offset);
                offset += 4;
            }
            triangleBuffer.writeUInt16LE(0, offset);
            triangleBuffers.push(triangleBuffer);
        }
        return Buffer.concat([header, triangleCount, ...triangleBuffers]);
    }
    static saveSampleFile(filePath) {
        const stlData = this.generateToothCrown();
        fs_1.default.writeFileSync(filePath, stlData);
        console.log(`Sample STL file generated: ${filePath}`);
    }
    static savePerfectQualityFile(filePath) {
        const stlData = this.generatePerfectToothCrown();
        fs_1.default.writeFileSync(filePath, stlData);
        console.log(`Perfect quality STL file generated: ${filePath}`);
        console.log(`Features: High density mesh, complete coverage, no gaps`);
        console.log(`Triangle count: ${stlData.length > 84 ? (stlData.readUInt32LE(80)) : 0}`);
    }
}
exports.SampleSTLGenerator = SampleSTLGenerator;
//# sourceMappingURL=generateSampleSTL.js.map