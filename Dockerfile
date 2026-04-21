# Use the official Node.js image
FROM node:20-slim

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy source code
COPY . .

# Build the application
RUN npm run build

# Expose the port (Cloud Run will set PORT env var)
EXPOSE 3000

# Start the application
CMD ["npm", "run", "dev"]
