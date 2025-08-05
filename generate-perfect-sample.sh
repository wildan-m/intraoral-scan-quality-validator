#!/bin/bash

# Generate Perfect Quality STL Sample
# This script creates a high-density dental crown STL file designed to achieve 100% quality score

echo "🦷 Generating Perfect Quality Dental Crown STL..."
echo "================================================="

cd backend
npx ts-node src/generatePerfectSample.ts

echo ""
echo "✨ Perfect quality STL generated successfully!"
echo "📁 File location: sample-data/perfect-quality-crown.stl"
echo ""
echo "🎯 This file is designed to demonstrate:"
echo "   • 100% quality score"
echo "   • No coverage gaps"
echo "   • Excellent point density"
echo "   • Manufacturing readiness"
echo ""
echo "💡 Upload this file in the application to see perfect quality results!"