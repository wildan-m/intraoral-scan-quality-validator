import React, { useRef, useEffect, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { PerspectiveCamera, CameraControls } from '@react-three/drei';
import * as THREE from 'three';
import { PointCloudData, QualityMetrics } from '../types/ScanTypes';
import './PointCloudViewer.css';

interface PointCloudProps {
  pointCloudData: PointCloudData;
  qualityMetrics: QualityMetrics | null;
  showQualityOverlay: boolean;
  showMeshOverlay: boolean;
}

const calculateBounds = (vertices: number[]) => {
  if (!vertices || vertices.length === 0) return null;
  
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  
  for (let i = 0; i < vertices.length; i += 3) {
    const x = vertices[i];
    const y = vertices[i + 1];
    const z = vertices[i + 2];
    
    if (!isNaN(x) && isFinite(x)) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
    }
    if (!isNaN(y) && isFinite(y)) {
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    if (!isNaN(z) && isFinite(z)) {
      minZ = Math.min(minZ, z);
      maxZ = Math.max(maxZ, z);
    }
  }
  
  if (minX === Infinity) return null;
  
  return {
    min: [minX, minY, minZ] as [number, number, number],
    max: [maxX, maxY, maxZ] as [number, number, number]
  };
};

const normalizeAndPositionObject = (vertices: number[], bounds: { min: [number, number, number]; max: [number, number, number] }) => {
  const normalizedVertices: number[] = [];
  
  // Calculate object dimensions and center
  const width = bounds.max[0] - bounds.min[0];
  const height = bounds.max[1] - bounds.min[1];
  const depth = bounds.max[2] - bounds.min[2];
  
  const centerX = (bounds.max[0] + bounds.min[0]) / 2;
  const centerY = (bounds.max[1] + bounds.min[1]) / 2;
  const centerZ = (bounds.max[2] + bounds.min[2]) / 2;
  
  // Calculate scale factor to fit object in a standard size (e.g., 10 units)
  const maxDimension = Math.max(width, height, depth);
  const targetSize = 10; // Standard size for all objects
  const scaleFactor = targetSize / maxDimension;
  
  console.log('Object normalization:', {
    originalBounds: bounds,
    dimensions: { width, height, depth },
    maxDimension,
    scaleFactor,
    targetSize
  });
  
  // Transform each vertex: center, scale, and position on ground plane
  for (let i = 0; i < vertices.length; i += 3) {
    const x = vertices[i];
    const y = vertices[i + 1];
    const z = vertices[i + 2];
    
    // Center the object (translate to origin)
    let normalizedX = (x - centerX) * scaleFactor;
    let normalizedY = (y - centerY) * scaleFactor;
    let normalizedZ = (z - centerZ) * scaleFactor;
    
    // Position object on ground plane (Y=0 is ground)
    // Move object so its bottom touches Y=0
    const minYScaled = (bounds.min[1] - centerY) * scaleFactor;
    normalizedY -= minYScaled; // Lift object so bottom is at Y=0
    
    normalizedVertices.push(normalizedX, normalizedY, normalizedZ);
  }
  
  return normalizedVertices;
};

const CameraController: React.FC<{ 
  viewMode: string;
  pointCloudData: PointCloudData;
  controlsRef: React.RefObject<any>;
}> = ({ viewMode, pointCloudData, controlsRef }) => {
  
  useEffect(() => {
    console.log('CameraController useEffect triggered');
    console.log('- controlsRef.current exists:', !!controlsRef.current);
    console.log('- viewMode:', viewMode);
    
    if (!controlsRef.current) {
      console.log('Early return - missing controls');
      return;
    }
    
    // Get bounds from metadata or calculate from vertices
    let bounds = pointCloudData.metadata?.bounds;
    if (!bounds && pointCloudData.vertices) {
      console.log('Calculating bounds from vertices');
      const calculatedBounds = calculateBounds(pointCloudData.vertices);
      if (calculatedBounds) {
        bounds = calculatedBounds;
      }
    }
    
    if (!bounds) {
      console.log('Early return - no bounds available');
      return;
    }
    
    // For normalized objects, use standard positioning
    // All objects are now scaled to fit within 10 units and positioned on ground plane
    const normalizedSize = 10; // Standard size for all normalized objects
    const center = [0, 5, 0]; // Center of normalized object (ground at Y=0, object height ~10)
    
    console.log('CameraController viewMode changed to:', viewMode);
    console.log('Using normalized coordinates - center:', center, 'size:', normalizedSize);

    const controls = controlsRef.current;
    
    // Calculate optimal distance for normalized objects
    const calculateOptimalDistance = (objectSize: number, fov: number = 60) => {
      const fovRad = (fov * Math.PI) / 180;
      const padding = 1.5; // More padding for better view
      return (objectSize * padding) / (2 * Math.tan(fovRad / 2));
    };

    try {
      // Calculate optimal distance for screen filling
      const optimalDistance = calculateOptimalDistance(normalizedSize);
      console.log('Calculated optimal distance for normalized object:', optimalDistance);
      
      // Position camera directly at the desired view with optimal distance
      let newPosition: [number, number, number];
      
      switch (viewMode) {
        case 'top':
          newPosition = [center[0], center[1] + optimalDistance, center[2]];
          break;
        case 'side':
          newPosition = [center[0] + optimalDistance, center[1], center[2]];
          break;
        case 'front':
          newPosition = [center[0], center[1], center[2] + optimalDistance];
          break;
        default:
          // For 3D view, use a diagonal position at optimal distance
          const diagonalFactor = optimalDistance / Math.sqrt(3);
          newPosition = [
            center[0] + diagonalFactor, 
            center[1] + diagonalFactor, 
            center[2] + diagonalFactor
          ];
      }

      console.log('Camera movement to normalized position:', newPosition);
      console.log('Looking at normalized center:', center);
      
      // Single smooth movement to the desired position
      controls.setLookAt(
        newPosition[0], newPosition[1], newPosition[2], // camera position
        center[0], center[1], center[2], // target position  
        true // enable smooth transition
      );
      
      // Debug final camera state
      setTimeout(() => {
        console.log('Final camera position:', controls.camera.position);
        console.log('Final camera target:', controls.getTarget(new THREE.Vector3()));
        console.log('Final distance from target:', controls.distance);
      }, 1000);
      
      console.log('Camera positioned successfully with single smooth movement');
    } catch (error) {
      console.error('Error positioning camera:', error);
    }
    
  }, [viewMode, pointCloudData, controlsRef]);

  return null;
};

const PointCloud: React.FC<PointCloudProps> = ({ 
  pointCloudData, 
  qualityMetrics, 
  showQualityOverlay,
  showMeshOverlay
}) => {
  const pointsRef = useRef<THREE.Points>(null);
  const meshRef = useRef<THREE.Mesh>(null);

  useEffect(() => {
    console.log('PointCloud useEffect triggered, vertices length:', pointCloudData.vertices?.length);
    if (!pointCloudData.vertices.length) return;

    // Validate and clean vertex data (vertices come in groups of 3: x, y, z)
    const validVertices: number[] = [];
    for (let i = 0; i < pointCloudData.vertices.length; i += 3) {
      const x = pointCloudData.vertices[i];
      const y = pointCloudData.vertices[i + 1];
      const z = pointCloudData.vertices[i + 2];
      
      // Only include complete vertices where all coordinates are valid numbers
      if (!isNaN(x) && isFinite(x) && 
          !isNaN(y) && isFinite(y) && 
          !isNaN(z) && isFinite(z)) {
        validVertices.push(x, y, z);
      }
    }
    
    if (validVertices.length === 0) {
      console.warn('No valid vertices found in point cloud data');
      return;
    }

    // Calculate bounds for normalization and positioning
    const originalBounds = pointCloudData.metadata?.bounds || calculateBounds(validVertices);
    if (!originalBounds) {
      console.warn('Could not calculate bounds for normalization');
      return;
    }

    // Normalize and position the object
    const normalizedVertices = normalizeAndPositionObject(validVertices, originalBounds);
    console.log('Object normalized and positioned on ground plane');

    const geometry = new THREE.BufferGeometry();
    const vertices = new Float32Array(normalizedVertices);
    geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));

    // Handle colors with validation (colors come in groups of 3: r, g, b)
    const hasValidColors = pointCloudData.colors && pointCloudData.colors.length > 0;
    let validColors: number[] = [];
    
    if (hasValidColors && pointCloudData.colors) {
      const expectedColorCount = validVertices.length; // Same number of color values as vertex values
      
      for (let i = 0; i < Math.min(pointCloudData.colors.length, expectedColorCount); i += 3) {
        const r = pointCloudData.colors[i];
        const g = pointCloudData.colors[i + 1];
        const b = pointCloudData.colors[i + 2];
        
        // Only include colors where all RGB values are valid
        if (!isNaN(r) && isFinite(r) && 
            !isNaN(g) && isFinite(g) && 
            !isNaN(b) && isFinite(b)) {
          validColors.push(r, g, b);
        } else {
          // Use default bright color for invalid entries
          validColors.push(0.0, 1.0, 0.0); // Bright green
        }
      }
      
      if (validColors.length > 0) {
        const colors = new Float32Array(validColors);
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      }
    }

    // Only compute bounding sphere if we have valid positions
    try {
      geometry.computeBoundingSphere();
    } catch (error) {
      console.warn('Failed to compute bounding sphere:', error);
    }

    // Calculate appropriate point size based on normalized dimensions
    // Since objects are now normalized to 10 units, use that for sizing
    const normalizedSize = 10; // All objects are normalized to this size
    const objectSize = normalizedSize;
    
    // Dynamic point size that scales with object size and vertex density
    const vertexCount = validVertices.length / 3;
    const basePointSize = Math.max(objectSize * 0.02, 0.08); // Much larger base size for better visibility
    
    console.log('Point cloud sizing:', {
      objectSize,
      basePointSize,
      vertexCount,
      isSTL: pointCloudData.metadata?.pointCount !== vertexCount // Indicates STL conversion
    });
    
    // Create material with proper color handling and dynamic sizing
    const material = new THREE.PointsMaterial({
      size: basePointSize,
      sizeAttenuation: false, // Keep points same screen size regardless of distance
      vertexColors: hasValidColors,
      transparent: true,
      opacity: 0.9, // Slight transparency for better depth perception
      ...(hasValidColors ? {} : { color: 0x00FF00 }) // Brighter green for better visibility
    });

    if (pointsRef.current) {
      console.log('Updating PointCloud geometry and material');
      // Dispose old geometry and material
      if (pointsRef.current.geometry) {
        pointsRef.current.geometry.dispose();
      }
      if (pointsRef.current.material) {
        (pointsRef.current.material as THREE.Material).dispose();
      }
      
      pointsRef.current.geometry = geometry;
      pointsRef.current.material = material;
      console.log('PointCloud updated successfully');
    }

    // Create mesh surface overlay for "thin paper cover" effect (only if enabled)
    if (showMeshOverlay) {
      try {
        console.log('Creating mesh surface overlay...');
        
        // Check if this is likely from an STL file (dense point cloud from mesh conversion)
        const vertexCount = normalizedVertices.length / 3;
        const isFromSTL = vertexCount > 1000; // STL conversions typically have many vertices
        
        let meshGeometry: THREE.BufferGeometry;
        let meshMaterial: THREE.Material;
        
        // Simplified approach: Use the original vertices but with better material settings
        meshGeometry = new THREE.BufferGeometry();
        meshGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(normalizedVertices), 3));
        
        console.log('Creating surface with', normalizedVertices.length / 3, 'vertices');
        
        // Try to compute normals, but don't fail if it doesn't work
        try {
          meshGeometry.computeVertexNormals();
          console.log('Vertex normals computed successfully');
        } catch (error) {
          console.warn('Could not compute vertex normals:', error);
        }
        
        // Create material with high visibility settings
        if (isFromSTL) {
          // For STL files, use wireframe mode for better visibility
          meshMaterial = new THREE.MeshBasicMaterial({
            color: 0x4CAF50,
            transparent: true,
            opacity: 0.4,
            side: THREE.DoubleSide,
            wireframe: true,
            wireframeLinewidth: 1
          });
        } else {
          // For regular point clouds, use solid surface
          meshMaterial = new THREE.MeshBasicMaterial({
            color: hasValidColors ? 0xffffff : 0x4CAF50,
            transparent: true,
            opacity: 0.3,
            side: THREE.DoubleSide,
            wireframe: false,
            vertexColors: hasValidColors
          });
        }

        // Add colors if available
        if (hasValidColors && validColors.length > 0) {
          console.log('Adding', validColors.length / 3, 'vertex colors');
          const meshColors = new Float32Array(validColors);
          meshGeometry.setAttribute('color', new THREE.BufferAttribute(meshColors, 3));
        }
        
        console.log('Mesh material created:', {
          isFromSTL,
          hasValidColors,
          opacity: meshMaterial.opacity,
          transparent: meshMaterial.transparent,
          vertexColors: hasValidColors
        });

        if (meshRef.current) {
          // Dispose old mesh geometry and material
          if (meshRef.current.geometry) {
            meshRef.current.geometry.dispose();
          }
          if (meshRef.current.material) {
            (meshRef.current.material as THREE.Material).dispose();
          }
          
          meshRef.current.geometry = meshGeometry;
          meshRef.current.material = meshMaterial;
          meshRef.current.visible = true;
          
          // Debug mesh properties
          console.log('Mesh surface overlay created successfully');
          console.log('Mesh visible:', meshRef.current.visible);
          console.log('Mesh position:', meshRef.current.position);
          console.log('Mesh scale:', meshRef.current.scale);
          console.log('Geometry vertices:', meshGeometry.attributes.position?.count);
          console.log('Material opacity:', meshMaterial.opacity);
        }
        
        return () => {
          geometry.dispose();
          material.dispose();
          meshGeometry.dispose();
          meshMaterial.dispose();
        };
      } catch (error) {
        console.error('Error creating mesh surface:', error);
        return () => {
          geometry.dispose();
          material.dispose();
        };
      }
    } else {
      // Hide mesh if overlay is disabled
      if (meshRef.current) {
        meshRef.current.visible = false;
      }
      return () => {
        geometry.dispose();
        material.dispose();
      };
    }
  }, [pointCloudData, showQualityOverlay, showMeshOverlay]);

  useFrame(({ camera }) => {
    if (pointsRef.current) {
      // Dynamic point size based on camera distance (no rotation) 
      const material = pointsRef.current.material as THREE.PointsMaterial;
      if (material && material.size !== undefined) {
        // For normalized objects, use standard center and size
        const normalizedCenter = new THREE.Vector3(0, 5, 0); // Center of normalized object
        const normalizedObjectSize = 10; // All objects normalized to 10 units
        
        const distance = camera.position.distanceTo(normalizedCenter);
        
        // Adjust point size based on zoom level (closer = bigger points)
        const baseSize = normalizedObjectSize * 0.02; // Much larger base size
        const scaleFactor = Math.max(1.5, Math.min(8.0, normalizedObjectSize / distance * 4)); // More aggressive scaling
        material.size = Math.max(baseSize * scaleFactor, 0.05); // Much higher minimum size
        material.needsUpdate = true;
      }
    }
  });

  return (
    <group>
      <points ref={pointsRef} />
      <mesh ref={meshRef} />
    </group>
  );
};

const QualityOverlay: React.FC<{ 
  qualityMetrics: QualityMetrics | null;
  pointCloudData: PointCloudData;
}> = ({ qualityMetrics, pointCloudData }) => {
  if (!qualityMetrics) return null;

  // Calculate original bounds to transform quality overlay positions
  const originalBounds = pointCloudData.metadata?.bounds || calculateBounds(pointCloudData.vertices);
  if (!originalBounds) return null;

  // Transform function to convert original coordinates to normalized coordinates
  const transformToNormalized = (originalPosition: [number, number, number]) => {
    const width = originalBounds.max[0] - originalBounds.min[0];
    const height = originalBounds.max[1] - originalBounds.min[1];
    const depth = originalBounds.max[2] - originalBounds.min[2];
    
    const centerX = (originalBounds.max[0] + originalBounds.min[0]) / 2;
    const centerY = (originalBounds.max[1] + originalBounds.min[1]) / 2;
    const centerZ = (originalBounds.max[2] + originalBounds.min[2]) / 2;
    
    const maxDimension = Math.max(width, height, depth);
    const targetSize = 10;
    const scaleFactor = targetSize / maxDimension;
    
    // Apply same transformation as normalization
    let normalizedX = (originalPosition[0] - centerX) * scaleFactor;
    let normalizedY = (originalPosition[1] - centerY) * scaleFactor;
    let normalizedZ = (originalPosition[2] - centerZ) * scaleFactor;
    
    // Position on ground plane
    const minYScaled = (originalBounds.min[1] - centerY) * scaleFactor;
    normalizedY -= minYScaled;
    
    return [normalizedX, normalizedY, normalizedZ] as [number, number, number];
  };

  return (
    <>
      {qualityMetrics.coverage.gaps.map((gap, index) => {
        const normalizedPosition = transformToNormalized(gap.position);
        const normalizedSize = gap.size * (10 / Math.max(
          originalBounds.max[0] - originalBounds.min[0],
          originalBounds.max[1] - originalBounds.min[1],
          originalBounds.max[2] - originalBounds.min[2]
        ));
        
        return (
          <mesh key={index} position={normalizedPosition}>
            <sphereGeometry args={[normalizedSize * 0.1, 8, 8]} />
            <meshBasicMaterial 
              color={
                gap.severity === 'critical' ? '#ff4444' : 
                gap.severity === 'moderate' ? '#ff8800' : '#ffaa00'
              } 
              transparent 
              opacity={0.6} 
            />
          </mesh>
        );
      })}
    </>
  );
};

interface PointCloudViewerProps {
  pointCloudData: PointCloudData;
  qualityMetrics: QualityMetrics | null;
}

export const PointCloudViewer: React.FC<PointCloudViewerProps> = ({
  pointCloudData,
  qualityMetrics
}) => {
  const [showQualityOverlay, setShowQualityOverlay] = useState(true);
  const [showMeshOverlay, setShowMeshOverlay] = useState(true);
  const [viewMode, setViewMode] = useState<'3d' | 'top' | 'side' | 'front'>('3d');
  const controlsRef = useRef<any>(null);

  const handleViewModeChange = (newViewMode: '3d' | 'top' | 'side' | 'front') => {
    console.log('Button clicked, changing viewMode from', viewMode, 'to', newViewMode);
    console.log('controlsRef.current:', controlsRef.current);
    console.log('pointCloudData.metadata?.bounds:', pointCloudData.metadata?.bounds);
    console.log('pointCloudData.vertices length:', pointCloudData.vertices?.length);
    console.log('pointCloudData structure:', Object.keys(pointCloudData));
    setViewMode(newViewMode);
  };

  const getInitialCameraPosition = (): [number, number, number] => {
    // For normalized objects, use standard initial position
    // Objects are centered at origin and scaled to 10 units
    return [15, 15, 15]; // Position camera at a good 3D viewing angle
  };

  const getGradeColor = (grade: string) => {
    switch (grade) {
      case 'excellent': return '#22c55e';
      case 'good': return '#3b82f6';
      case 'acceptable': return '#f59e0b';
      case 'poor': return '#ef4444';
      default: return '#6b7280';
    }
  };

  return (
    <div className="point-cloud-viewer">
      <div className="viewer-header">
        <h3>3D Point Cloud Visualization</h3>
        <div className="viewer-controls">
          <div className="view-modes">
            <button 
              className={viewMode === '3d' ? 'active' : ''}
              onClick={() => handleViewModeChange('3d')}
            >
              3D
            </button>
            <button 
              className={viewMode === 'top' ? 'active' : ''}
              onClick={() => handleViewModeChange('top')}
            >
              Top
            </button>
            <button 
              className={viewMode === 'side' ? 'active' : ''}
              onClick={() => handleViewModeChange('side')}
            >
              Side
            </button>
            <button 
              className={viewMode === 'front' ? 'active' : ''}
              onClick={() => handleViewModeChange('front')}
            >
              Front
            </button>
          </div>
          
          <label className="overlay-toggle">
            <input
              type="checkbox"
              checked={showQualityOverlay}
              onChange={(e) => setShowQualityOverlay(e.target.checked)}
            />
            Quality Overlay
          </label>
          
          <label className="overlay-toggle">
            <input
              type="checkbox"
              checked={showMeshOverlay}
              onChange={(e) => setShowMeshOverlay(e.target.checked)}
            />
            Surface Cover
          </label>
        </div>
      </div>

      <div className="canvas-container">
        <Canvas style={{ background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)' }}>
          <PerspectiveCamera
            makeDefault
            position={getInitialCameraPosition()}
            fov={60}
            near={0.1}
            far={10000}
          />
          
          <ambientLight intensity={0.8} />
          <directionalLight position={[10, 10, 5]} intensity={1.2} />
          <directionalLight position={[-10, 5, -5]} intensity={0.4} /> {/* Additional lighting for better visibility */}
          
          <PointCloud
            pointCloudData={pointCloudData}
            qualityMetrics={qualityMetrics}
            showQualityOverlay={showQualityOverlay}
            showMeshOverlay={showMeshOverlay}
          />
          
          {showQualityOverlay && (
            <QualityOverlay 
              qualityMetrics={qualityMetrics} 
              pointCloudData={pointCloudData}
            />
          )}
          
          <CameraControls 
            ref={controlsRef}
            smoothTime={0.5}
          />
          
          <CameraController 
            viewMode={viewMode}
            pointCloudData={pointCloudData}
            controlsRef={controlsRef}
          />
          
          {/* Ground plane and grid with better contrast */}
          <gridHelper args={[20, 20, '#333333', '#555555']} position={[0, 0, 0]} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
            <planeGeometry args={[20, 20]} />
            <meshBasicMaterial color="#222222" transparent opacity={0.15} />
          </mesh>
        </Canvas>
      </div>

      <div className="viewer-info">
        <div className="point-stats">
          <span className="stat-label">Points:</span>
          <span className="stat-value">
            {pointCloudData.metadata?.pointCount?.toLocaleString() || 'N/A'}
          </span>
        </div>
        
        {qualityMetrics && (
          <div className="quality-score">
            <span className="score-label">Quality:</span>
            <span 
              className="score-value"
              style={{ color: getGradeColor(qualityMetrics.overallScore >= 90 ? 'excellent' : 
                                          qualityMetrics.overallScore >= 75 ? 'good' : 
                                          qualityMetrics.overallScore >= 60 ? 'acceptable' : 'poor') }}
            >
              {qualityMetrics.overallScore.toFixed(1)}%
            </span>
          </div>
        )}
      </div>

      <div className="legend">
        <h4>Color Legend</h4>
        <div className="legend-items">
          <div className="legend-item">
            <span className="color-box" style={{ backgroundColor: '#22c55e' }}></span>
            <span>Excellent Density</span>
          </div>
          <div className="legend-item">
            <span className="color-box" style={{ backgroundColor: '#f59e0b' }}></span>
            <span>Good Density</span>
          </div>
          <div className="legend-item">
            <span className="color-box" style={{ backgroundColor: '#ef4444' }}></span>
            <span>Poor Density</span>
          </div>
          {showQualityOverlay && qualityMetrics && qualityMetrics.coverage.gaps.length > 0 && (
            <div className="legend-item">
              <span className="color-box" style={{ backgroundColor: '#ff4444', opacity: 0.6 }}></span>
              <span>Coverage Gaps</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};