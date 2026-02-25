#!/bin/bash

echo "🎨 Starting Sherlock Frontend..."

cd "$(dirname "$0")/frontend"

# Start the development server
npm run dev
