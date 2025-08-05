#!/usr/bin/env ts-node

import { SampleSTLGenerator } from './utils/generateSampleSTL';
import path from 'path';

// Generate perfect quality STL file
const outputPath = path.join(__dirname, '../../sample-data/perfect-quality-crown.stl');

console.log('🦷 Generating Perfect Quality Dental Crown STL...');
console.log('==================================================');

try {
  SampleSTLGenerator.savePerfectQualityFile(outputPath);
  
  console.log('\n✅ Success!');
  console.log('📁 File saved to:', outputPath);
  console.log('\n🎯 This STL file is designed to achieve 100% quality score:');
  console.log('   • High-density mesh (64 circumference segments)');
  console.log('   • Multiple height layers (32 layers)');
  console.log('   • Complete surface coverage');
  console.log('   • No gaps or missing areas');
  console.log('   • Uniform point distribution');
  console.log('   • Proper surface normals');
  console.log('\n📊 Expected Quality Metrics:');
  console.log('   • Overall Score: 100%');
  console.log('   • Point Density: Excellent');
  console.log('   • Coverage: Complete');
  console.log('   • Surface Quality: Perfect');
  console.log('   • Manufacturing Ready: Yes');
  
  console.log('\n🚀 Usage:');
  console.log('   1. Start the application (frontend + backend)');
  console.log('   2. Upload this file: perfect-quality-crown.stl');
  console.log('   3. Observe 100% quality score with no red overlays');

} catch (error) {
  console.error('❌ Error generating perfect STL file:', error);
  process.exit(1);
}