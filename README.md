# 🔐 Secure Media

A comprehensive, secure, encrypted media storage application with advanced security features. Store photos, videos, and audio files safely with end-to-end encryption, multi-factor authentication, and intelligent search capabilities.

## 🚀 Quick Start

### Prerequisites
- **Node.js** (v18 or higher)
- **npm** (comes with Node.js)

### Step 1: Set Up Backend

1. **Navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Create environment file:**
   ```bash
   # Copy the example file
   copy env.example .env
   ```
   
   Then edit `.env` and set a strong `JWT_SECRET`:
   ```
   DATABASE_URL="file:./dev.db"
   JWT_SECRET="your-super-secret-key-change-this-in-production"
   SESSION_TTL="3600"
   ```

4. **Set up the database:**
   ```bash
   npx prisma migrate deploy
   ```

5. **Start the backend server:**
   ```bash
   npm run dev
   ```
   
   The server will start on **http://localhost:4000**

### Step 2: Set Up Frontend

1. **Open a new terminal** and navigate to frontend directory:
   ```bash
   cd frontend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Create environment file:**
   ```bash
   # Copy the example file
   copy env.example .env
   ```
   
   The `.env` file should contain:
   ```
   VITE_API_URL=http://localhost:4000
   ```

4. **Start the frontend development server:**
   ```bash
   npm run dev
   ```
   
   The app will open at **http://localhost:5173**

## ✨ Features

### 🔐 Security & Authentication
- **End-to-End Encryption:** AES-256-GCM encryption for all files
- **Two-Step Unlock:** Master password + optional 4-digit PIN for file access
- **Intrusion Detection:** Automatic alerts after multiple failed login attempts
- **Session Management:** Auto-logout timer with visual countdown
- **Zero-Knowledge Architecture:** Server cannot decrypt your files

### 🔍 Search & Discovery
- **Text Search:** Real-time search by filename
- **Voice Search:** Use Web Speech API to search by voice commands
- **Smart Filtering:** Instant results as you type

### 🎨 User Experience
- **Dark/Light Mode:** Smooth theme switching with preference persistence
- **Enhanced Profile Display:** Beautiful avatar and capitalized username
- **Bulk Operations:** Select multiple files with Ctrl/Cmd+Click
- **Download All:** One-click ZIP download of all files
- **Responsive Design:** Fully mobile-responsive interface

### 📁 File Management
- **Multi-Format Support:** Photos, videos, and audio files
- **Large File Support:** Up to 500MB per file
- **Drag & Drop Upload:** Intuitive file upload interface
- **Preview Mode:** View files before downloading
- **Secure Deletion:** Files permanently removed with encryption keys

### 🔄 Recovery & Backup
- **Security Questions:** 5 personal questions for password recovery
- **Email Recovery:** (Coming soon) Email-based password reset
- **Recycle Bin:** (Coming soon) Temporary file recovery with password protection

## 📖 Usage

### First Time Setup

1. **Create Your Account:**
   - Enter a username
   - Create a strong password (minimum 10 characters)
   - Answer 5 security questions (for password recovery)
   - Optionally set up email for additional recovery (coming soon)
   - Click "Create Account"

2. **Log In:**
   - Enter your username and password
   - Click "Access Vault"
   - Session timer starts automatically (default: 1 hour)

### Managing Files

- **Upload:** Drag and drop files (photos, videos, audio) or click the upload area
- **Search:** Use the search bar to find files by name, or click the microphone icon for voice search
- **View:** Click "View" on any file (requires PIN if enabled)
- **Bulk Select:** Hold Ctrl (Windows/Linux) or Cmd (Mac) and click multiple files
- **Download:** Click "Download" to save a file to your device
- **Download Selected:** Select multiple files and download as ZIP
- **Download All:** Click "Download All" to get all files as a ZIP archive
- **Delete:** Click "Delete" to permanently remove a file

### Security Features

#### PIN Protection
- Set up a 4-digit PIN for additional file access protection
- PIN is required when viewing sensitive files
- PIN is stored securely with bcrypt hashing

#### Session Timer
- Automatic logout after inactivity period
- Visual countdown timer in header
- Warning colors when session is about to expire:
  - Yellow: Less than 10 minutes remaining
  - Red: Less than 5 minutes remaining

#### Theme Switching
- Toggle between dark and light themes
- Theme preference saved automatically
- Smooth animated transitions

### Password Recovery

If you forget your password:
1. Click "Forgot password?" on the login screen
2. Enter your username
3. Click "Load my questions"
4. Answer all 5 security questions correctly
5. Enter a new password
6. Click "Reset password"

**Note:** Email-based recovery is coming soon for additional security.

## 🛠️ Development

### Backend Commands

```bash
cd backend

# Run in development mode (auto-reload)
npm run dev

# Build for production
npm run build

# Run production build
npm start

# Type check
npm run lint

# Database commands
npx prisma migrate deploy    # Apply migrations
npx prisma db push           # Push schema changes
npx prisma generate          # Generate Prisma client
```

### Frontend Commands

```bash
cd frontend

# Run development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Lint code
npm run lint
```

## 🔒 Advanced Security Features

### Encryption & Storage
- **AES-256-GCM Encryption:** Military-grade encryption for all files
- **Master Key System:** Unique encryption key per user, derived from password
- **Zero-Knowledge:** Server cannot decrypt files without user password
- **Encrypted Metadata:** File names and metadata are also encrypted

### Authentication
- **Password Hashing:** bcrypt with 12 rounds
- **Security Questions:** Hashed answers for password recovery
- **PIN Protection:** Optional 4-digit PIN for file access
- **Session Tokens:** JWT-based authentication with expiration
- **Failed Login Tracking:** Monitors and alerts on suspicious activity

### Privacy & Access Control
- **Auto-Logout:** Configurable session timeout with countdown
- **Intrusion Detection:** Alerts after multiple failed attempts
- **Theme Persistence:** User preferences stored securely
- **Bulk Operations:** Secure multi-file operations

### Coming Soon
- **Email Recovery:** Email-based password reset
- **Recycle Bin:** Password-protected file recovery
- **Storage Dashboard:** Usage statistics and analytics
- **Masonry Gallery View:** Password-protected gallery mode

## 📁 Project Structure

```
secure-media/
├── backend/                    # Express.js API server
│   ├── src/
│   │   ├── routes/            # API endpoints
│   │   │   ├── auth.ts        # Authentication routes
│   │   │   └── photos.ts      # File management routes
│   │   ├── services/           # Business logic
│   │   │   ├── userService.ts # User management
│   │   │   └── photoService.ts # File operations
│   │   ├── security/          # Encryption utilities
│   │   │   └── crypto.ts      # AES encryption
│   │   ├── middleware/        # Express middleware
│   │   │   └── auth.ts        # Authentication middleware
│   │   ├── session/           # Session management
│   │   └── config.ts          # Configuration
│   ├── prisma/
│   │   ├── schema.prisma     # Database schema
│   │   └── migrations/       # Database migrations
│   └── uploads/               # Encrypted file storage
│
└── frontend/                   # React + Vite application
    └── src/
        ├── api/               # API client
        │   ├── auth.ts        # Auth API calls
        │   ├── photos.ts      # File API calls
        │   └── client.ts      # HTTP client
        ├── components/        # React components
        │   ├── SearchBar.tsx  # Search with voice
        │   ├── ThemeToggle.tsx # Theme switcher
        │   └── PinModal.tsx   # PIN entry modal
        ├── App.tsx            # Main application
        ├── types.ts           # TypeScript types
        └── index.css          # Global styles
```

## 🚀 Production Deployment

### Backend Deployment

1. **Build the backend:**
   ```bash
   cd backend
   npm run build
   ```

2. **Set production environment variables:**
   ```bash
   DATABASE_URL="file:./prod.db"  # or PostgreSQL connection string
   JWT_SECRET="your-very-strong-secret-key-here"
   SESSION_TTL="3600"
   PORT="4000"
   NODE_ENV="production"
   ```

3. **Run database migrations:**
   ```bash
   npx prisma migrate deploy
   ```

4. **Start the server:**
   ```bash
   npm start
   ```

### Frontend Deployment

1. **Build the frontend:**
   ```bash
   cd frontend
   npm run build
   ```

2. **Set production API URL:**
   ```bash
   VITE_API_URL=https://your-backend-domain.com
   ```

3. **Deploy the `dist/` folder** to your hosting service (Vercel, Netlify, etc.)

### Recommended Hosting

- **Backend:** Railway, Render, Heroku, or any Node.js hosting
- **Frontend:** Vercel, Netlify, or any static hosting
- **Database:** SQLite (file-based) or PostgreSQL for production

### Environment Variables Summary

**Backend (.env):**
- `DATABASE_URL` - Database connection string
- `JWT_SECRET` - Strong random secret for JWT tokens
- `SESSION_TTL` - Session timeout in seconds (default: 3600)
- `PORT` - Server port (default: 4000)
- `UPLOAD_DIR` - Upload directory (default: uploads)

**Frontend (.env):**
- `VITE_API_URL` - Backend API URL

## ⚙️ Configuration

### Backend Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | SQLite database path | `file:./dev.db` |
| `JWT_SECRET` | Secret for JWT tokens | **Required** |
| `SESSION_TTL` | Session timeout in seconds | `3600` |
| `PORT` | Server port | `4000` |
| `UPLOAD_DIR` | Photo storage directory | `uploads` |

### Frontend Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_API_URL` | Backend API URL | `http://localhost:4000` |

## 🐛 Troubleshooting

### Backend won't start
- Check that `.env` file exists and `JWT_SECRET` is set
- Ensure database migrations are applied: `npx prisma migrate deploy`
- Check if port 4000 is already in use

### Frontend can't connect to backend
- Verify backend is running on port 4000
- Check `VITE_API_URL` in `frontend/.env` matches backend URL
- Ensure CORS is enabled (should be by default)

### Database errors
- Delete `backend/dev.db` and run `npx prisma migrate deploy` again
- Check `DATABASE_URL` in `.env` is correct

### Files not uploading
- Check `uploads/` directory exists in backend folder
- Verify file size is under 500MB
- Check browser console for errors

## 📝 Technical Details

### Database
- **Development:** SQLite database (`dev.db`) for easy setup
- **Production:** PostgreSQL recommended for better performance
- **Schema:** Includes User, SecurityQuestion, Photo, and DeletedFile models
- **Migrations:** Prisma handles all database migrations

### Storage
- **Location:** Files stored in `backend/uploads/` directory
- **Encryption:** Each file encrypted with unique IV and auth tag
- **File Size Limit:** 500MB per file (supports large videos)
- **Supported Formats:** 
  - Images: `image/*` (JPEG, PNG, GIF, WebP, etc.)
  - Videos: `video/*` (MP4, AVI, MOV, WebM, etc.)
  - Audio: `audio/*` (MP3, WAV, OGG, AAC, etc.)

### Sessions
- **Storage:** In-memory session store (lost on server restart)
- **Token Type:** JWT with configurable expiration
- **Default TTL:** 3600 seconds (1 hour)
- **Auto-Logout:** Configurable inactivity timeout

### Security
- **Encryption Algorithm:** AES-256-GCM
- **Key Derivation:** PBKDF2 with 250,000 iterations
- **Password Hashing:** bcrypt with 12 rounds
- **PIN Hashing:** bcrypt (when implemented)
- **Session Security:** HTTP-only cookies recommended for production

### Performance
- **File Upload:** Streaming encryption for large files
- **Search:** Client-side filtering for instant results
- **Voice Search:** Web Speech API (browser-dependent)
- **Theme Switching:** CSS variables for smooth transitions

## 🔐 Security Reminders

- **Never commit** `.env` files to version control
- Use a **strong, random** `JWT_SECRET` in production
- Keep your password and security answers **private**
- Regularly backup your database and `uploads/` folder

## 🎯 Feature Roadmap

### ✅ Completed
- ✅ End-to-end encryption
- ✅ Security questions recovery
- ✅ Text and voice search
- ✅ PIN protection for files
- ✅ Dark/Light theme toggle
- ✅ Auto-logout timer
- ✅ Bulk file selection
- ✅ Enhanced profile display
- ✅ Download all as ZIP

### 🚧 In Progress
- 🔄 Email-based password recovery
- 🔄 Intrusion alert system (backend)
- 🔄 Recycle bin with recovery
- 🔄 Storage dashboard
- 🔄 Masonry gallery view

### 📋 Planned
- 📋 Two-factor authentication (2FA)
- 📋 File tagging and organization
- 📋 Advanced analytics
- 📋 Mobile app
- 📋 Cloud sync options

## 🤝 Contributing

This is a personal project, but suggestions and improvements are welcome!

## 📄 License

Private project - All rights reserved

---

**Enjoy your secure media vault!** 🎉🔐

# Secure-media-
Secure Media is a private, end-to-end encrypted vault for storing photos, videos, and audio. Users can securely upload, view, download, and manage files with password protection, PIN verification, and security-question recovery—ensuring only the rightful owner can access their media.
