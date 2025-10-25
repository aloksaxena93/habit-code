#!/bin/bash

# Habit Code - Quick Deployment Script
# This script helps deploy to Vercel with minimal friction

echo "🚀 Habit Code Deployment Helper"
echo "================================"
echo ""

# Check if Vercel CLI is installed
if ! command -v vercel &> /dev/null
then
    echo "⚠️  Vercel CLI not found. Installing..."
    npm install -g vercel
    echo "✅ Vercel CLI installed"
    echo ""
fi

# Check if we're in a git repo
if [ ! -d .git ]; then
    echo "⚠️  Not a git repository. Initializing..."
    git init
    git add .
    git commit -m "Initial commit for deployment"
    echo "✅ Git repository initialized"
    echo ""
fi

# Ensure dependencies are installed
if [ ! -d node_modules ]; then
    echo "📦 Installing dependencies..."
    npm install
    echo "✅ Dependencies installed"
    echo ""
fi

# Run build test locally
echo "🔨 Testing production build..."
npm run build

if [ $? -eq 0 ]; then
    echo "✅ Build successful"
    echo ""
else
    echo "❌ Build failed. Please fix errors before deploying."
    exit 1
fi

# Ask which environment to deploy
echo "Which environment do you want to deploy to?"
echo "1) Production"
echo "2) Preview"
read -p "Enter choice (1 or 2): " choice

if [ "$choice" = "1" ]; then
    echo ""
    echo "🚀 Deploying to PRODUCTION..."
    vercel --prod
elif [ "$choice" = "2" ]; then
    echo ""
    echo "🚀 Deploying to PREVIEW..."
    vercel
else
    echo "Invalid choice. Exiting."
    exit 1
fi

echo ""
echo "✅ Deployment complete!"
echo ""
echo "📝 Next steps:"
echo "   1. Verify deployment works: Test the URL provided above"
echo "   2. Check environment variables in Vercel dashboard"
echo "   3. Test creating/editing tasks"
echo ""
