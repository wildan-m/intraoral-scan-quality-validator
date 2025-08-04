"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PointCloudProcessor = void 0;
const fs_1 = __importDefault(require("fs"));
class PointCloudProcessor {
    async parseFile(filePath, extension) {
        console.log(`Parsing ${extension} file: ${filePath}`);
        switch (extension) {
            case '.stl':
                return this.parseSTL(filePath);
            case '.ply':
                return this.parsePLY(filePath);
            case '.obj':
                return this.parseOBJ(filePath);
            default:
                throw new Error(`Unsupported file format: ${extension}`);
        }
    }
    async parseSTL(filePath) {
        const buffer = fs_1.default.readFileSync(filePath);
        if (this.isAsciiSTL(buffer)) {
            return this.parseAsciiSTL(buffer.toString());
        }
        else {
            return this.parseBinarySTL(buffer);
        }
    }
    isAsciiSTL(buffer) {
        const header = buffer.toString('utf8', 0, 5).toLowerCase();
        return header === 'solid';
    }
    parseAsciiSTL(content) {
        const vertices = [];
        const normals = [];
        const lines = content.split('\n');
        let currentNormal = [];
        for (const line of lines) {
            const trimmed = line.trim().toLowerCase();
            if (trimmed.startsWith('facet normal')) {
                const parts = trimmed.split(/\s+/);
                currentNormal = [parseFloat(parts[2]), parseFloat(parts[3]), parseFloat(parts[4])];
            }
            else if (trimmed.startsWith('vertex')) {
                const parts = trimmed.split(/\s+/);
                const x = parseFloat(parts[1]);
                const y = parseFloat(parts[2]);
                const z = parseFloat(parts[3]);
                vertices.push(x, y, z);
                normals.push(...currentNormal);
            }
        }
        return this.createPointCloudWithMetadata(vertices, undefined, normals);
    }
    parseBinarySTL(buffer) {
        const vertices = [];
        const normals = [];
        let offset = 80; // Skip header
        const triangleCount = buffer.readUInt32LE(offset);
        offset += 4;
        for (let i = 0; i < triangleCount; i++) {
            const nx = buffer.readFloatLE(offset);
            const ny = buffer.readFloatLE(offset + 4);
            const nz = buffer.readFloatLE(offset + 8);
            offset += 12;
            for (let j = 0; j < 3; j++) {
                const x = buffer.readFloatLE(offset);
                const y = buffer.readFloatLE(offset + 4);
                const z = buffer.readFloatLE(offset + 8);
                offset += 12;
                vertices.push(x, y, z);
                normals.push(nx, ny, nz);
            }
            offset += 2; // Skip attribute byte count
        }
        return this.createPointCloudWithMetadata(vertices, undefined, normals);
    }
    async parsePLY(filePath) {
        const buffer = fs_1.default.readFileSync(filePath);
        const content = buffer.toString();
        const lines = content.split('\n');
        let isHeader = true;
        let vertexCount = 0;
        let hasColors = false;
        let isBinary = false;
        let headerEndIndex = 0;
        // Parse header
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (line === 'end_header') {
                isHeader = false;
                headerEndIndex = i + 1;
                break;
            }
            if (line.startsWith('element vertex')) {
                vertexCount = parseInt(line.split(' ')[2]);
            }
            if (line.includes('property uchar red') || line.includes('property uchar green') || line.includes('property uchar blue')) {
                hasColors = true;
            }
            if (line.includes('format binary')) {
                isBinary = true;
            }
        }
        if (isBinary) {
            return this.parseBinaryPLY(buffer, vertexCount, hasColors, headerEndIndex);
        }
        else {
            return this.parseAsciiPLY(lines, headerEndIndex, vertexCount, hasColors);
        }
    }
    parseAsciiPLY(lines, startIndex, vertexCount, hasColors) {
        const vertices = [];
        const colors = [];
        for (let i = startIndex; i < startIndex + vertexCount && i < lines.length; i++) {
            const parts = lines[i].trim().split(/\s+/);
            if (parts.length >= 3) {
                vertices.push(parseFloat(parts[0]), parseFloat(parts[1]), parseFloat(parts[2]));
                if (hasColors && parts.length >= 6) {
                    colors.push(parseInt(parts[3]) / 255, parseInt(parts[4]) / 255, parseInt(parts[5]) / 255);
                }
            }
        }
        return this.createPointCloudWithMetadata(vertices, hasColors ? colors : undefined);
    }
    parseBinaryPLY(buffer, vertexCount, hasColors, headerEndIndex) {
        const vertices = [];
        const colors = [];
        const headerText = buffer.toString('utf8', 0, buffer.indexOf('end_header'));
        const headerSize = Buffer.byteLength(headerText + 'end_header\n', 'utf8');
        let offset = headerSize;
        const vertexSize = hasColors ? 15 : 12; // 3 floats + 3 bytes for colors
        for (let i = 0; i < vertexCount; i++) {
            if (offset + vertexSize > buffer.length)
                break;
            const x = buffer.readFloatLE(offset);
            const y = buffer.readFloatLE(offset + 4);
            const z = buffer.readFloatLE(offset + 8);
            vertices.push(x, y, z);
            if (hasColors) {
                const r = buffer.readUInt8(offset + 12) / 255;
                const g = buffer.readUInt8(offset + 13) / 255;
                const b = buffer.readUInt8(offset + 14) / 255;
                colors.push(r, g, b);
            }
            offset += vertexSize;
        }
        return this.createPointCloudWithMetadata(vertices, hasColors ? colors : undefined);
    }
    async parseOBJ(filePath) {
        const content = fs_1.default.readFileSync(filePath, 'utf8');
        const lines = content.split('\n');
        const vertices = [];
        for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed.startsWith('v ')) {
                const parts = trimmed.split(/\s+/);
                if (parts.length >= 4) {
                    vertices.push(parseFloat(parts[1]), parseFloat(parts[2]), parseFloat(parts[3]));
                }
            }
        }
        return this.createPointCloudWithMetadata(vertices);
    }
    createPointCloudWithMetadata(vertices, colors, normals) {
        const pointCount = vertices.length / 3;
        if (pointCount === 0) {
            throw new Error('No valid vertices found in file');
        }
        let minX = Infinity, minY = Infinity, minZ = Infinity;
        let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
        for (let i = 0; i < vertices.length; i += 3) {
            const x = vertices[i];
            const y = vertices[i + 1];
            const z = vertices[i + 2];
            minX = Math.min(minX, x);
            minY = Math.min(minY, y);
            minZ = Math.min(minZ, z);
            maxX = Math.max(maxX, x);
            maxY = Math.max(maxY, y);
            maxZ = Math.max(maxZ, z);
        }
        if (!colors) {
            colors = this.generateQualityColors(vertices);
        }
        console.log(`Processed point cloud: ${pointCount} points, bounds: [${minX.toFixed(2)}, ${minY.toFixed(2)}, ${minZ.toFixed(2)}] to [${maxX.toFixed(2)}, ${maxY.toFixed(2)}, ${maxZ.toFixed(2)}]`);
        return {
            vertices,
            colors,
            normals,
            metadata: {
                pointCount,
                bounds: {
                    min: [minX, minY, minZ],
                    max: [maxX, maxY, maxZ]
                }
            }
        };
    }
    generateQualityColors(vertices) {
        const colors = [];
        const pointCount = vertices.length / 3;
        for (let i = 0; i < pointCount; i++) {
            const density = this.calculateLocalDensity(vertices, i * 3);
            const qualityColor = this.densityToColor(density);
            colors.push(qualityColor.r, qualityColor.g, qualityColor.b);
        }
        return colors;
    }
    calculateLocalDensity(vertices, pointIndex) {
        const x = vertices[pointIndex];
        const y = vertices[pointIndex + 1];
        const z = vertices[pointIndex + 2];
        const radius = 2.0;
        let neighborCount = 0;
        for (let i = 0; i < vertices.length; i += 3) {
            if (i === pointIndex)
                continue;
            const dx = vertices[i] - x;
            const dy = vertices[i + 1] - y;
            const dz = vertices[i + 2] - z;
            const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
            if (distance <= radius) {
                neighborCount++;
            }
        }
        return neighborCount / (Math.PI * radius * radius);
    }
    densityToColor(density) {
        const normalized = Math.min(1, density / 100);
        if (normalized < 0.25) {
            return { r: 1, g: 0, b: 0 }; // Red - poor quality
        }
        else if (normalized < 0.5) {
            return { r: 1, g: 0.5, b: 0 }; // Orange - acceptable
        }
        else if (normalized < 0.75) {
            return { r: 1, g: 1, b: 0 }; // Yellow - good
        }
        else {
            return { r: 0, g: 1, b: 0 }; // Green - excellent
        }
    }
}
exports.PointCloudProcessor = PointCloudProcessor;
//# sourceMappingURL=PointCloudProcessor.js.map