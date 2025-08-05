import React, { useRef, useEffect, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerspectiveCamera, CameraControls } from '@react-three/drei';
import * as THREE from 'three';
import { PointCloudData, QualityMetrics } from '../types/ScanTypes';
import './PointCloudViewer.css';

interface PointCloudProps {
  pointCloudData: PointCloudData;
  qualityMetrics: QualityMetrics | null;
  showQualityOverlay: boolean;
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
    
    console.log('CameraController viewMode changed to:', viewMode);
    console.log('Using bounds:', bounds);
    
    const center = [
      (bounds.max[0] + bounds.min[0]) / 2,
      (bounds.max[1] + bounds.min[1]) / 2,
      (bounds.max[2] + bounds.min[2]) / 2,
    ];

    const size = Math.max(
      bounds.max[0] - bounds.min[0],
      bounds.max[1] - bounds.min[1],
      bounds.max[2] - bounds.min[2]
    );

    const controls = controlsRef.current;
    console.log('About to focus on object with bounds:', bounds);
    console.log('- center:', center);
    console.log('- size:', size);
    
    // Use an async IIFE to handle the async operations
    (async () => {
      try {
        // Create a Three.js Box3 for fitToBox method
        const box3 = new THREE.Box3(
          new THREE.Vector3(bounds!.min[0], bounds!.min[1], bounds!.min[2]),
          new THREE.Vector3(bounds!.max[0], bounds!.max[1], bounds!.max[2])
        );

        // First, fit the entire object in view
        await controls.fitToBox(box3, true, {
          paddingTop: 0.1,
          paddingBottom: 0.1,
          paddingLeft: 0.1,
          paddingRight: 0.1
        });

        // Then adjust for specific view mode
        let newPosition: [number, number, number];
        const distance = size * 1.5; // Optimal viewing distance
        
        switch (viewMode) {
          case 'top':
            newPosition = [center[0], center[1] + distance, center[2]];
            break;
          case 'side':
            newPosition = [center[0] + distance, center[1], center[2]];
            break;
          case 'front':
            newPosition = [center[0], center[1], center[2] + distance];
            break;
          default:
            // For 3D view, use a diagonal position
            newPosition = [center[0] + distance * 0.7, center[1] + distance * 0.7, center[2] + distance * 0.7];
        }

        // Apply the specific view position
        await controls.setLookAt(
          newPosition[0], newPosition[1], newPosition[2], // camera position
          center[0], center[1], center[2], // target position
          true // enable smooth transition
        );
        
        console.log('Camera focused and positioned successfully');
      } catch (error) {
        console.error('Error focusing camera:', error);
        // Fallback to simple setLookAt
        try {
          const distance = size * 2;
          let fallbackPosition: [number, number, number];
          
          switch (viewMode) {
            case 'top':
              fallbackPosition = [center[0], center[1] + distance, center[2]];
              break;
            case 'side':
              fallbackPosition = [center[0] + distance, center[1], center[2]];
              break;
            case 'front':
              fallbackPosition = [center[0], center[1], center[2] + distance];
              break;
            default:
              fallbackPosition = [center[0] + distance, center[1] + distance, center[2] + distance];
          }
          
          controls.setLookAt(
            fallbackPosition[0], fallbackPosition[1], fallbackPosition[2],
            center[0], center[1], center[2],
            true
          );
        } catch (fallbackError) {
          console.error('Fallback positioning failed:', fallbackError);
        }
      }
    })();
    
  }, [viewMode, pointCloudData, controlsRef]);

  return null;
};

const PointCloud: React.FC<PointCloudProps> = ({ 
  pointCloudData, 
  qualityMetrics, 
  showQualityOverlay 
}) => {
  const pointsRef = useRef<THREE.Points>(null);
  const { scene } = useThree();

  useEffect(() => {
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

    const geometry = new THREE.BufferGeometry();
    const vertices = new Float32Array(validVertices);
    geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));

    // Handle colors with validation (colors come in groups of 3: r, g, b)
    const hasValidColors = pointCloudData.colors && pointCloudData.colors.length > 0;
    
    if (hasValidColors && pointCloudData.colors) {
      const validColors: number[] = [];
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
          // Use default color for invalid entries
          validColors.push(0.3, 0.7, 0.3); // Default green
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

    // Create material with proper color handling
    const material = new THREE.PointsMaterial({
      size: 0.05,
      vertexColors: hasValidColors,
      ...(hasValidColors ? {} : { color: 0x4CAF50 }) // Only set color if not using vertex colors
    });

    if (pointsRef.current) {
      // Dispose old geometry and material
      if (pointsRef.current.geometry) {
        pointsRef.current.geometry.dispose();
      }
      if (pointsRef.current.material) {
        (pointsRef.current.material as THREE.Material).dispose();
      }
      
      pointsRef.current.geometry = geometry;
      pointsRef.current.material = material;
    }

    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [pointCloudData, showQualityOverlay]);

  useFrame(() => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y += 0.005;
    }
  });

  return <points ref={pointsRef} />;
};

const QualityOverlay: React.FC<{ qualityMetrics: QualityMetrics | null }> = ({ 
  qualityMetrics 
}) => {
  if (!qualityMetrics) return null;

  return (
    <>
      {qualityMetrics.coverage.gaps.map((gap, index) => (
        <mesh key={index} position={gap.position}>
          <sphereGeometry args={[gap.size * 0.1, 8, 8]} />
          <meshBasicMaterial 
            color={
              gap.severity === 'critical' ? '#ff4444' : 
              gap.severity === 'moderate' ? '#ff8800' : '#ffaa00'
            } 
            transparent 
            opacity={0.6} 
          />
        </mesh>
      ))}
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
    const bounds = pointCloudData.metadata?.bounds;
    if (!bounds) return [0, 0, 10];

    const center = [
      (bounds.max[0] + bounds.min[0]) / 2,
      (bounds.max[1] + bounds.min[1]) / 2,
      (bounds.max[2] + bounds.min[2]) / 2,
    ];

    const size = Math.max(
      bounds.max[0] - bounds.min[0],
      bounds.max[1] - bounds.min[1],
      bounds.max[2] - bounds.min[2]
    );

    return [center[0] + size, center[1] + size, center[2] + size];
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
        </div>
      </div>

      <div className="canvas-container">
        <Canvas>
          <PerspectiveCamera
            makeDefault
            position={getInitialCameraPosition()}
            fov={60}
          />
          
          <ambientLight intensity={0.6} />
          <directionalLight position={[10, 10, 5]} intensity={0.8} />
          
          <PointCloud
            pointCloudData={pointCloudData}
            qualityMetrics={qualityMetrics}
            showQualityOverlay={showQualityOverlay}
          />
          
          {showQualityOverlay && (
            <QualityOverlay qualityMetrics={qualityMetrics} />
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
          
          <gridHelper args={[20, 20, '#444444', '#666666']} />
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