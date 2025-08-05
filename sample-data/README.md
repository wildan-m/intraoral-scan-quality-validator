# Sample Data

This directory contains sample intraoral scan files for testing the quality validator.

## Files

### `tooth-crown-sample.stl` (4 KB)
- Basic generated tooth crown model for demonstration
- **20 segments** with lower density
- Shows mixed quality scores with some gaps
- **Expected Quality**: 70-85%

### `perfect-quality-crown.stl` (469 KB) ⭐
- **Ultra-high-density perfect quality crown** designed for 90%+ quality score
- **96 circumference segments** × **48 height layers** = **9,600 triangles**
- Complete surface coverage with no gaps
- Uniform point distribution with **28,800 vertices**
- Proper surface normals throughout
- **Expected Quality**: 90%+ (Minimal red quality overlays)

### `tooth_crown_model_0804170356_generate.stl` (10.5 MB)
- Real-world dental crown model (landscape orientation)
- High detail from actual dental scanning
- Tests orientation handling and normalization
- **Expected Quality**: Variable (depends on scan quality)

## Usage

Upload these files through the web interface to test the quality analysis features:

1. Point density analysis
2. Coverage assessment  
3. Manufacturing readiness validation
4. Real-time feedback visualization

### Testing Quality Scores

#### For **Perfect Quality Demonstration**:
1. Upload `perfect-quality-crown.stl`
2. Select **"🔬 Full Detail"** processing quality (no limit)
3. Expected results:
   - ✅ **90%+ Quality Score**
   - ✅ **Minimal or no red quality overlay spheres**
   - ✅ **Mostly green point density colors**
   - ✅ **"Manufacturing Ready" status**
   - ✅ **All 28,800 points processed** (no downsampling)

#### For **Quality Issues Demonstration**:
1. Upload `tooth-crown-sample.stl` 
2. Select "Fast" processing quality (5K points)
3. Expected results:
   - ⚠️ **70-85% Quality Score**
   - ⚠️ **Some red/yellow quality overlays**
   - ⚠️ **Mixed density colors**
   - ⚠️ **Potential gaps identified**

## File Generation

The sample STL file is generated programmatically to demonstrate:
- Proper STL format structure
- Realistic dental crown geometry
- Varying point densities for quality analysis
- Surface normal calculations