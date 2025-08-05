import React, { useRef, useEffect, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';
import { PointCloudData, QualityMetrics } from '../types/ScanTypes';
import './PointCloudViewer.css';

interface PointCloudProps {
  pointCloudData: PointCloudData;
  qualityMetrics: QualityMetrics | null;
  showQualityOverlay: boolean;
}

const CameraController: React.FC<{ 
  viewMode: string;
  pointCloudData: PointCloudData;
}> = ({ viewMode, pointCloudData }) => {
  const { camera, controls } = useThree();
  
  useEffect(() => {
    if (!controls || !pointCloudData.metadata?.bounds) return;
    
    // Type assertion for OrbitControls
    const orbitControls = controls as any;
    
    const bounds = pointCloudData.metadata.bounds;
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

    let newPosition: [number, number, number];
    
    switch (viewMode) {
      case 'top':
        newPosition = [center[0], center[1] + size * 2, center[2]];
        break;
      case 'side':
        newPosition = [center[0] + size * 2, center[1], center[2]];
        break;
      case 'front':
        newPosition = [center[0], center[1], center[2] + size * 2];
        break;
      default:
        newPosition = [center[0] + size, center[1] + size, center[2] + size];
    }

    // Animate camera transition
    const startPosition = camera.position.clone();
    const endPosition = new THREE.Vector3(...newPosition);
    const targetPosition = new THREE.Vector3(...center);

    let progress = 0;
    const duration = 1000; // 1 second
    const startTime = Date.now();

    const animate = () => {
      const elapsed = Date.now() - startTime;
      progress = Math.min(elapsed / duration, 1);
      
      // Smooth easing
      const easedProgress = 1 - Math.pow(1 - progress, 3);
      
      camera.position.lerpVectors(startPosition, endPosition, easedProgress);
      
      if (orbitControls.target) {
        orbitControls.target.copy(targetPosition);
      }
      
      if (orbitControls.update) {
        orbitControls.update();
      }
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };

    animate();
  }, [camera, controls, viewMode, pointCloudData]);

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

    // Validate and clean vertex data
    const validVertices = pointCloudData.vertices.filter(v => !isNaN(v) && isFinite(v));
    if (validVertices.length === 0) {
      console.warn('No valid vertices found in point cloud data');
      return;
    }

    const geometry = new THREE.BufferGeometry();
    const vertices = new Float32Array(validVertices);
    geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));

    // Handle colors with validation
    const hasValidColors = pointCloudData.colors && 
                          pointCloudData.colors.length > 0 && 
                          pointCloudData.colors.every(c => !isNaN(c) && isFinite(c));

    if (hasValidColors && pointCloudData.colors) {
      const validColors = pointCloudData.colors.filter(c => !isNaN(c) && isFinite(c));
      const colors = new Float32Array(validColors);
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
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
              onClick={() => setViewMode('3d')}
            >
              3D
            </button>
            <button 
              className={viewMode === 'top' ? 'active' : ''}
              onClick={() => setViewMode('top')}
            >
              Top
            </button>
            <button 
              className={viewMode === 'side' ? 'active' : ''}
              onClick={() => setViewMode('side')}
            >
              Side
            </button>
            <button 
              className={viewMode === 'front' ? 'active' : ''}
              onClick={() => setViewMode('front')}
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
          
          <OrbitControls 
            enablePan={true}
            enableZoom={true}
            enableRotate={true}
            enableDamping={true}
            dampingFactor={0.05}
          />
          
          <CameraController 
            viewMode={viewMode}
            pointCloudData={pointCloudData}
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