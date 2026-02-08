# Kebena Church Song Display Web Application

A professional song display system for church worship services with presentation mode, song management, and automatic file processing.

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![Node](https://img.shields.io/badge/node-%3E%3D14.0.0-green)
![MySQL](https://img.shields.io/badge/mysql-%3E%3D5.7-orange)
![License](https://img.shields.io/badge/license-ISC-lightgrey)

---

## ✨ Features

### For Regular Users
- 📖 Browse hymnal and local songs by number or title
- 🔍 Search songs in Amharic or English
- 🎵 View songs in presentation mode with navigation controls
- 🖥️ **Projector Mode** - Display songs on external screen/projector
- ⌨️ Keyboard shortcuts for efficient control
- 🌓 Dark/Light theme toggle for presentations

### For Administrators
- ➕ Add songs via manual entry or file upload (PPTX/PDF)
- ✏️ Edit existing songs (number, titles, lyrics)
- 🗑️ Delete songs from library
- 📁 **Auto-detect files** - Scan uploads folder and process multiple files
- 🎨 Customize presentation backgrounds
- 👥 User management
- 📊 Song statistics and analytics

---

## 🚀 Quick Start

### Windows
```cmd
1. Extract the project folder
2. Double-click: setup-windows.bat
3. Double-click: start.bat
4. Open: http://localhost:5173
```

### Mac/Linux
```bash
1. Extract the project folder
2. Open Terminal in project folder
3. Run: chmod +x setup.sh start.sh
4. Run: ./setup.sh
5. Run: ./start.sh
6. Open: http://localhost:5173
```

### Default Login
- **Username:** admin
- **Password:** admin123

⚠️ **Change password after first login!**

---

## 📋 Prerequisites

- **Node.js** 14.x or higher - [Download](https://nodejs.org/)
- **MySQL** 5.7 or higher - [Download](https://dev.mysql.com/downloads/mysql/)
- **Web Browser** - Chrome, Firefox, Safari, or Edge

---

## 📦 Installation

See **[COMPLETE_SETUP_GUIDE.md](COMPLETE_SETUP_GUIDE.md)** for detailed installation instructions.

### Quick Install

1. **Install dependencies:**
   ```bash
   # Backend
   cd kebena_backend
   npm install
   
   # Frontend
   cd ..
   npm install
   ```

2. **Configure database:**
   - Edit `kebena_backend/.env`
   - Set your MySQL password

3. **Initialize database:**
   ```bash
   cd kebena_backend
   npm run init-db
   ```

4. **Start application:**
   ```bash
   # Backend (Terminal 1)
   cd kebena_backend
   npm start
   
   # Frontend (Terminal 2)
   npm run dev
   ```

---

## 🎯 Usage

### Adding Songs

#### Method 1: Manual Entry
1. Click **Admin Panel** (Settings icon)
2. Go to **"Manual"** tab
3. Fill in song details and lyrics
4. Separate slides with double line breaks
5. Click **"Add Song"**

#### Method 2: Upload File
1. Click **Admin Panel**
2. Go to **"Upload"** tab
3. Click to select PPTX or PDF file
4. System extracts slides automatically
5. Add song number and titles
6. Review/edit slides
7. Click **"Add Song"**

#### Method 3: Auto-Detect Files
1. Copy PPTX/PDF files to `kebena_backend/uploads/`
2. Click **Admin Panel** → **"Auto-Detect"** tab
3. Click **"Scan Folder"**
4. Click **"Process"** for each file
5. Add song details
6. Click **"Add Song"**

### Presenting Songs

1. **Select a song** from Hymnal or Local Songs list
2. Song opens in viewer with controls
3. **Navigate:** Use arrow keys or click buttons
4. **Presentation Mode:** 
   - Press **P** or click **Monitor icon**
   - Drag new window to projector/second screen
   - Press **F11** for fullscreen
5. **Auto-advance:** Click Play button or press Space
6. **Change theme:** Click Sun/Moon icon

### Editing Songs

1. Click **Admin Panel** → **"Manage"** tab
2. Find song in table
3. Click **Edit icon** (pencil)
4. Make changes
5. Click **"Save Changes"**

### Keyboard Shortcuts

**In Song Viewer:**
- `←/→` - Previous/Next slide
- `Space` - Play/Pause auto-advance
- `P` - Open presentation mode
- `Esc` - Close viewer

**In Presentation Mode:**
- Slides sync with main viewer automatically
- Control from main window

---

## 🏗️ Project Structure

```
kebena-church-app/
├── kebena_backend/           # Backend API server
│   ├── src/
│   │   ├── config/          # Database configuration
│   │   ├── controllers/     # Route handlers
│   │   ├── middleware/      # Auth, upload middleware
│   │   ├── routes/          # API routes
│   │   ├── utils/           # File processing utilities
│   │   └── server.js        # Main server file
│   ├── uploads/             # Uploaded files storage
│   ├── .env                 # Environment variables
│   └── package.json
│
├── components/              # React components
│   ├── AdminPanel.tsx       # Admin interface
│   ├── SongViewer.tsx       # Presentation viewer
│   ├── SongList.tsx         # Song browser
│   ├── LoginScreen.tsx      # Authentication
│   └── ui/                  # Reusable UI components
│
├── services/                # API client
│   └── api.ts              # Backend API calls
│
├── data/                    # Static data
│   └── songs.ts            # Sample songs
│
├── styles/                  # Global styles
│   └── globals.css
│
├── setup-windows.bat        # Windows setup script
├── setup.sh                 # Mac/Linux setup script
├── start.bat                # Windows start script
├── start.sh                 # Mac/Linux start script
└── package.json             # Frontend dependencies
```

---

## 🔧 Configuration

### Backend Configuration (`.env`)

```env
# Database
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=kebena_church_db
DB_PORT=3306

# Server
PORT=5000
NODE_ENV=development

# Security
JWT_SECRET=change_this_secret
JWT_EXPIRES_IN=7d

# File Upload
MAX_FILE_SIZE=10485760  # 10MB
UPLOAD_DIR=uploads
```

### Frontend Configuration

Edit `services/api.ts` to change API URL:
```typescript
const API_URL = 'http://localhost:5000/api';
```

---

## 📡 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/change-password` - Change password

### Songs
- `GET /api/songs` - Get all songs
- `GET /api/songs/:id` - Get single song
- `POST /api/songs` - Create song (admin)
- `PUT /api/songs/:id` - Update song (admin)
- `DELETE /api/songs/:id` - Delete song (admin)
- `POST /api/songs/upload` - Upload file (admin)
- `GET /api/songs/scan-uploads` - Scan uploads folder (admin)
- `POST /api/songs/process-upload` - Process detected file (admin)
- `GET /api/songs/stats` - Get statistics (admin)

See [API_TESTING_GUIDE.md](kebena_backend/API_TESTING_GUIDE.md) for full documentation.

---

## 🐛 Troubleshooting

### Common Issues

**1. Backend won't start**
```bash
# Check MySQL is running
mysql -u root -p

# Verify .env credentials
cd kebena_backend
cat .env
```

**2. File upload fails**
```bash
# Create uploads folder
mkdir kebena_backend/uploads

# Set permissions (Mac/Linux)
chmod 755 kebena_backend/uploads
```

**3. Port already in use**
```bash
# Change port in .env
PORT=5001
```

**4. Cannot login**
```bash
# Reset database
cd kebena_backend
npm run init-db
```

See [COMPLETE_SETUP_GUIDE.md](COMPLETE_SETUP_GUIDE.md#troubleshooting) for more solutions.

---

## 📚 Documentation

- **[COMPLETE_SETUP_GUIDE.md](COMPLETE_SETUP_GUIDE.md)** - Detailed setup instructions
- **[NEW_FEATURES_IMPLEMENTED.md](NEW_FEATURES_IMPLEMENTED.md)** - Feature documentation
- **[ADMIN_QUICK_REFERENCE.md](ADMIN_QUICK_REFERENCE.md)** - Admin guide
- **[DATABASE_SETUP.md](DATABASE_SETUP.md)** - Database schema
- **[TROUBLESHOOTING.md](TROUBLESHOOTING.md)** - Common issues

---

## 🔐 Security

- Passwords hashed with bcrypt
- JWT token authentication
- SQL injection protection
- File upload validation
- Rate limiting on API
- CORS configuration
- Helmet security headers

### Production Deployment

1. Change all default passwords
2. Set strong `JWT_SECRET`
3. Enable HTTPS
4. Configure firewall
5. Regular backups
6. Update dependencies

---

## 🚀 Deployment

### Production Build

```bash
# Build frontend
npm run build

# Start backend in production
cd kebena_backend
NODE_ENV=production npm start
```

### Using PM2

```bash
# Install PM2
npm install -g pm2

# Start backend
cd kebena_backend
pm2 start src/server.js --name kebena-backend

# Auto-restart on reboot
pm2 save
pm2 startup
```

### Docker (Optional)

```bash
# Coming soon - Docker support planned for v2.0
```

---

## 🛠️ Technologies Used

### Frontend
- **React** 18 - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **Shadcn/ui** - Component library
- **Lucide React** - Icons
- **Sonner** - Toast notifications

### Backend
- **Node.js** - Runtime
- **Express** - Web framework
- **MySQL** - Database
- **JWT** - Authentication
- **Multer** - File uploads
- **pdf-parse** - PDF processing
- **officeparser** - PPTX processing
- **bcryptjs** - Password hashing

---

## 📄 License

ISC License - Free for church and personal use.

---

## 👥 Credits

**Developed for:** Kebena SDA Church  
**Version:** 1.0.0  
**Last Updated:** December 2024

---

## 🙏 Support

For issues or questions:
1. Check [TROUBLESHOOTING.md](TROUBLESHOOTING.md)
2. Review [COMPLETE_SETUP_GUIDE.md](COMPLETE_SETUP_GUIDE.md)
3. Contact: support@kebenachurch.org

---

## 🎉 Getting Started Checklist

- [ ] Node.js installed
- [ ] MySQL installed and running
- [ ] Run setup script
- [ ] Database initialized
- [ ] Backend started (port 5000)
- [ ] Frontend started (port 5173)
- [ ] Logged in successfully
- [ ] Changed admin password
- [ ] Added first song
- [ ] Tested presentation mode
- [ ] Tested file upload

**Ready to worship! 🙌**
