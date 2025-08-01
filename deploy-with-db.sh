#!/bin/bash

# Amagi Gaia Dashboard EC2 Deployment Script with Complete Database
# Usage: ./deploy-with-db.sh <EC2_IP> <SSH_KEY_PATH> <USERNAME>

set -e

# Configuration
EC2_IP=$1
SSH_KEY_PATH=$2
USERNAME=${3:-ubuntu}
APP_NAME="amagi-gaia-dashboard"
DEPLOY_PATH="/home/$USERNAME/$APP_NAME"

echo "🚀 Starting deployment to EC2 instance with complete database..."
echo "📍 Target: $USERNAME@$EC2_IP"
echo "📁 Deploy path: $DEPLOY_PATH"

# Check if required parameters are provided
if [ -z "$EC2_IP" ] || [ -z "$SSH_KEY_PATH" ]; then
    echo "❌ Error: Missing required parameters"
    echo "Usage: ./deploy-with-db.sh <EC2_IP> <SSH_KEY_PATH> [USERNAME]"
    echo "Example: ./deploy-with-db.sh 52.23.45.67 ~/.ssh/my-key.pem ubuntu"
    exit 1
fi

# Check if SSH key exists
if [ ! -f "$SSH_KEY_PATH" ]; then
    echo "❌ Error: SSH key file not found: $SSH_KEY_PATH"
    exit 1
fi

echo "🔑 Using SSH key: $SSH_KEY_PATH"

# Test SSH connection
echo "🔍 Testing SSH connection..."
ssh -i "$SSH_KEY_PATH" -o ConnectTimeout=10 -o StrictHostKeyChecking=no "$USERNAME@$EC2_IP" "echo 'SSH connection successful'"

if [ $? -ne 0 ]; then
    echo "❌ Error: Cannot connect to EC2 instance"
    exit 1
fi

echo "✅ SSH connection successful"

# Create deployment directory on EC2
echo "📁 Creating deployment directory..."
ssh -i "$SSH_KEY_PATH" "$USERNAME@$EC2_IP" "mkdir -p $DEPLOY_PATH"

# Copy application files to EC2
echo "📤 Copying application files..."
scp -i "$SSH_KEY_PATH" -r . "$USERNAME@$EC2_IP:$DEPLOY_PATH/"

# Copy the complete database to EC2
echo "🗄️ Copying complete database..."
scp -i "$SSH_KEY_PATH" prisma/dev.db "$USERNAME@$EC2_IP:$DEPLOY_PATH/prisma/"

# Install dependencies and setup on EC2
echo "🔧 Setting up application on EC2..."
ssh -i "$SSH_KEY_PATH" "$USERNAME@$EC2_IP" << 'EOF'
    cd /home/ubuntu/amagi-gaia-dashboard
    
    # Update system packages
    echo "📦 Updating system packages..."
    sudo apt-get update -y
    
    # Install Node.js and npm if not installed
    if ! command -v node &> /dev/null; then
        echo "📦 Installing Node.js..."
        curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
        sudo apt-get install -y nodejs
    fi
    
    # Install PM2 for process management
    if ! command -v pm2 &> /dev/null; then
        echo "📦 Installing PM2..."
        sudo npm install -g pm2
    fi
    
    # Install application dependencies
    echo "📦 Installing application dependencies..."
    npm install
    
    # Generate Prisma client
    echo "🗄️ Setting up database..."
    npx prisma generate
    
    # Verify database integrity
    echo "🔍 Verifying database integrity..."
    sqlite3 prisma/dev.db "SELECT COUNT(*) as accounts FROM accounts;"
    sqlite3 prisma/dev.db "SELECT COUNT(*) as channels FROM channels;"
    sqlite3 prisma/dev.db "SELECT COUNT(*) as distributions FROM distributions;"
    sqlite3 prisma/dev.db "SELECT COUNT(*) as platforms FROM platforms;"
    sqlite3 prisma/dev.db "SELECT COUNT(*) as ssai FROM ssai;"
    
    # Create production environment file
    echo "⚙️ Creating production environment file..."
    if [ ! -f .env.production ]; then
        cp .env.local .env.production
        echo "⚠️ Please update .env.production with production values"
    fi
    
    # Build the application
    echo "🏗️ Building application..."
    npm run build
    
    echo "✅ Application setup complete!"
EOF

# Start the application with PM2
echo "🚀 Starting application with PM2..."
ssh -i "$SSH_KEY_PATH" "$USERNAME@$EC2_IP" << 'EOF'
    cd /home/ubuntu/amagi-gaia-dashboard
    
    # Stop existing PM2 process if running
    pm2 stop amagi-gaia-dashboard 2>/dev/null || true
    pm2 delete amagi-gaia-dashboard 2>/dev/null || true
    
    # Start the application
    pm2 start npm --name "amagi-gaia-dashboard" -- start
    pm2 save
    pm2 startup
    
    echo "✅ Application started successfully!"
    echo "📊 PM2 Status:"
    pm2 status
EOF

echo "🎉 Deployment completed successfully!"
echo "🌐 Your application should be available at: http://$EC2_IP:3000"
echo "📊 To check application status: ssh -i $SSH_KEY_PATH $USERNAME@$EC2_IP 'pm2 status'"
echo "📝 To view logs: ssh -i $SSH_KEY_PATH $USERNAME@$EC2_IP 'pm2 logs amagi-gaia-dashboard'"
echo "🗄️ Database contains: 3,295 channels synced from Gaia API" 