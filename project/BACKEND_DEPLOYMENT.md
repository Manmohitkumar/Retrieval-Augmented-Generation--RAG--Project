# Backend Deployment Guide

## Deploy to Railway (Recommended)

### Step 1: Create Railway Account
1. Go to [Railway.app](https://railway.app)
2. Sign up with GitHub
3. Create a new project

### Step 2: Deploy Backend
1. **Option A: Deploy from GitHub**
   - Connect your GitHub repository
   - Select the `project` folder
   - Railway will auto-detect Node.js

2. **Option B: Deploy from CLI**
   ```bash
   npm install -g @railway/cli
   railway login
   railway init
   railway up
   ```

### Step 3: Configure Environment Variables
In Railway dashboard, add these variables:
- `OPENAI_API_KEY`: Your OpenAI API key
- `PORT`: Railway sets this automatically
- `CORS_ORIGIN`: Your Vercel frontend URL

### Step 4: Update Frontend
Once deployed, update your frontend API calls to use the Railway URL:
```javascript
// In your frontend components, change:
const response = await fetch('/api/query', {
  // Change to:
const response = await fetch('https://your-railway-app.railway.app/api/query', {
```

## Alternative: Deploy to Render

1. Go to [Render.com](https://render.com)
2. Create a new Web Service
3. Connect your GitHub repository
4. Set build command: `npm install`
5. Set start command: `node server.js`
6. Add environment variables

## Alternative: Deploy to Heroku

1. Create Heroku account
2. Install Heroku CLI
3. Run:
   ```bash
   heroku create your-rag-backend
   heroku config:set OPENAI_API_KEY=your_key
   git push heroku main
   ```

## Environment Variables Required

- `OPENAI_API_KEY`: For AI-powered responses
- `PORT`: Server port (auto-set by platform)
- `CORS_ORIGIN`: Your frontend URL for CORS

## Health Check
Your backend includes a health check endpoint: `/api/stats`
