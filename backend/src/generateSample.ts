import { SampleSTLGenerator } from './utils/generateSampleSTL';
import path from 'path';

const outputPath = path.join(__dirname, '../../sample-data/tooth-crown-sample.stl');
SampleSTLGenerator.saveSampleFile(outputPath);

console.log('Sample STL file generated successfully!');