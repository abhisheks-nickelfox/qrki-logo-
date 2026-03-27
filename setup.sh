#!/bin/bash

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}🚀 College Logos Admin - Setup${NC}"
echo -e "${BLUE}════════════════════════════════${NC}"
echo ""

# Check Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js not installed${NC}"
    echo -e "${YELLOW}Install from: https://nodejs.org/${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Node.js $(node --version)${NC}"
echo -e "${GREEN}✓ npm $(npm --version)${NC}"
echo ""

# Install
echo -e "${YELLOW}📦 Installing packages...${NC}"
npm install
if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Installation failed${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Packages installed${NC}"
echo ""

# Build Frontend
echo -e "${YELLOW}🔨 Building frontend...${NC}"
npm run build:frontend
if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Build failed${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Frontend built${NC}"
echo ""

# Seed Database
echo -e "${YELLOW}🌱 Seeding database...${NC}"
npm run seed
if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Seeding failed${NC}"
    exit 1
fi
echo ""

# Success
echo -e "${GREEN}════════════════════════════════${NC}"
echo -e "${GREEN}✅ Setup Complete!${NC}"
echo -e "${GREEN}════════════════════════════════${NC}"
echo ""
echo -e "${BLUE}🎯 Next Steps:${NC}"
echo ""
echo -e "  ${YELLOW}1.${NC} Start the application:"
echo -e "     ${GREEN}npm start${NC}"
echo ""
echo -e "  ${YELLOW}2.${NC} Open browser:"
echo -e "     ${GREEN}http://localhost:3000${NC}"
echo ""
echo -e "  ${YELLOW}3.${NC} Login:"
echo -e "     Username: ${GREEN}admin${NC}"
echo -e "     Password: ${GREEN}admin123${NC}"
echo ""
echo -e "${BLUE}📁 Project Structure:${NC}"
echo -e "  ${GREEN}backend/${NC}  - API server & framework"
echo -e "  ${GREEN}frontend/${NC} - React admin UI"
echo ""
