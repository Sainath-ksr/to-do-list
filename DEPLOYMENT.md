# TaskFlow Deployment Guide

This project can be deployed in two standard ways:
1. **Unified Single-Service Deployment** (Render / Railway / Fly.io / Heroku) — *Recommended for simplicity*
2. **Decoupled Deployment** (Backend on Render/Railway + Frontend on Vercel/Netlify)

---

## 1. Prerequisites (Cloud Database)
Because local MongoDB (`localhost:27017`) is not accessible on the internet, you will need a **free MongoDB Atlas** database:
1. Go to [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas) and create a free account.
2. Create a free M0 cluster (e.g. `Cluster0`).
3. Under **Database Access**, create a user (e.g. `taskflow_admin`) and password.
4. Under **Network Access**, click **Add IP Address** and choose **Allow Access From Anywhere** (`0.0.0.0/0`).
5. Click **Connect** → **Drivers** (Node.js) and copy the URI:
   ```
   mongodb+srv://<username>:<password>@cluster0.mongodb.net/todoapp?retryWrites=true&w=majority
   ```

---

## Option A: One-Click Unified Deployment on Render (Recommended)

Render can build the frontend and serve both the API and the React UI from a single service:

1. Push this project to your GitHub account:
   ```bash
   git init
   git add .
   git commit -m "Initial commit of TaskFlow"
   git remote add origin https://github.com/<your-username>/<repo-name>.git
   git push -u origin main
   ```
2. Go to [render.com](https://render.com) and create a free account.
3. Click **New +** → **Web Service** and connect your GitHub repository.
4. Configure the service:
   - **Name**: `taskflow-app`
   - **Environment**: `Node`
   - **Build Command**: `npm run build`
   - **Start Command**: `npm start`
5. Under **Environment Variables**, add:
   - `NODE_ENV`: `production`
   - `MONGODB_URI`: `mongodb+srv://<username>:<password>@cluster0...`
   - `JWT_SECRET`: `your_random_secure_jwt_secret_key`
6. Click **Deploy Web Service**. Render will build the Vite app, start the Express server, and provide a public URL (e.g., `https://taskflow-app.onrender.com`).

---

## Option B: Deploying on Railway

1. Install Railway CLI or connect via GitHub on [railway.app](https://railway.app).
2. Create a new project from your GitHub repository.
3. Add a **MongoDB** plugin on Railway or set the `MONGODB_URI` environment variable from MongoDB Atlas.
4. Set variables:
   - `MONGODB_URI`
   - `JWT_SECRET`
   - `NODE_ENV=production`
5. Railway will automatically detect `npm run build` and `npm start`.

---

## Option C: Decoupled (Vercel Frontend + Render Backend)

### 1. Deploy Backend (Render / Railway):
- Root directory: `server`
- Build command: `npm install`
- Start command: `node index.js`
- Set `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_URL` (your Vercel frontend URL).

### 2. Deploy Frontend (Vercel):
- Root directory: `client`
- Framework Preset: `Vite`
- Build command: `npm run build`
- Output directory: `dist`
- Create `client/vercel.json` for API proxy or configure `VITE_API_URL` to point to the backend URL.
