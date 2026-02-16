# 👋 START HERE FIRST!

## Welcome to Kebena Church Song Display System

This is a **complete, ready-to-use** church song presentation system. Everything has been prepared for you!

---

## 🎯 What You Need to Do (3 Simple Steps)

### Step 1: Install Prerequisites (One-Time)

You need these installed on your computer:

1. **Node.js** - [Download here](https://nodejs.org/) (click the big green button)
2. **MySQL** - [Download here](https://dev.mysql.com/downloads/mysql/) (choose your OS)

That's it! Just install these two programs.

---

### Step 2: Run Setup (One-Time)

**Windows Users:**
```
Double-click: setup-windows.bat
```

**Mac/Linux Users:**
```
Open Terminal in this folder, then:
chmod +x setup.sh start.sh
./setup.sh
```

Wait 2-3 minutes while it sets everything up automatically.

---

### Step 3: Start the Application (Every Time)

**Windows Users:**
```
Double-click: start.bat
```

**Mac/Linux Users:**
```
./start.sh
```

Your browser will open automatically at http://localhost:5173

**Login with:**
- Username: `admin`
- Password: `admin123`

✅ **You're done! That's all!**

---

## 🎊 What Happens Next?

After you login, you'll see:
- **Hymnal Songs** section on the left
- **Local Songs** section on the right
- **Admin Panel** button at the top (click to add songs)

---

## 📖 Adding Your First Song

1. Click **"Admin Panel"** (settings icon at top right)
2. Go to **"Manual"** tab
3. Fill in the form:
   - Song Number: `001`
   - Category: Choose "Hymnal" or "Local Song"
   - Amharic Title: Type the Amharic title
   - English Title: Type the English title
   - Lyrics: Type the song lyrics (press Enter twice between verses)
4. Click **"Add Song"**

🎉 **Your first song is added!**

---

## 🖥️ Using for Worship Service

### Basic Use
1. Click any song from the list
2. Song opens in full screen
3. Use arrow keys (← →) to change slides
4. Press Esc to close

### For Projector/Second Screen
1. Open any song
2. Press **`P`** key (or click Monitor icon)
3. A new window opens - this is for your projector!
4. Drag that window to your projector/second screen
5. Press F11 in that window for full screen
6. Navigate from your main window - projector updates automatically

Perfect for worship services! 🙌

---

## 📁 Importing Many Songs at Once

If you have PowerPoint (PPTX) or PDF files with song lyrics:

### Method 1: Upload Files
1. Click "Admin Panel" → "Upload" tab
2. Click to select your PPTX or PDF file
3. System extracts slides automatically
4. Add song number and titles
5. Click "Add Song"

### Method 2: Auto-Detect (For Many Files)
1. Copy all your PPTX/PDF files to: `kebena_backend/uploads/`
2. Click "Admin Panel" → "Auto-Detect" tab
3. Click "Scan Folder"
4. Click "Process" for each file
5. Add song details
6. Click "Add Song"
7. Repeat for all files

---

## ❓ Having Problems?

### MySQL Error on Setup

**Problem:** "Cannot connect to database"

**Solution:**
1. Make sure MySQL is installed and running
2. Open file: `kebena_backend/.env`
3. Find line: `DB_PASSWORD=`
4. If your MySQL has a password, add it: `DB_PASSWORD=your_password`
5. Save file and run setup again

### File Upload Not Working

**Problem:** Files won't upload

**Solution:**
1. Make sure the backend is running (you should see two command windows)
2. Check if folder exists: `kebena_backend/uploads/`
3. If not, create it manually

### Can't Login

**Solution:** Run this in Terminal/Command Prompt:
```bash
cd kebena_backend
npm run init-db
```
Then login with: admin / admin123

---

## 📚 Need More Help?

We have detailed guides for everything:

1. **[QUICK_START.md](QUICK_START.md)** - 5-minute quick start guide
2. **[COMPLETE_SETUP_GUIDE.md](COMPLETE_SETUP_GUIDE.md)** - Detailed installation (60+ pages)
3. **[README.md](README.md)** - Full documentation
4. **[TROUBLESHOOTING.md](TROUBLESHOOTING.md)** - Fix common problems

---

## 🎓 Next Steps After Setup

1. ✅ **Change admin password** (click your name at top right)
2. ✅ **Add 5-10 test songs**
3. ✅ **Practice using presentation mode**
4. ✅ **Test with your projector**
5. ✅ **Import your church songs**
6. ✅ **Ready for worship service!**

---

## ⚠️ Important First-Time Tasks

### 1. Change Admin Password
1. Login as admin
2. Click your name (top right)
3. Select "Change Password"
4. Use a strong password

### 2. Configure MySQL Password (if you have one)
1. Open `kebena_backend/.env`
2. Set `DB_PASSWORD=your_mysql_password`
3. Save file

### 3. Test Everything
- [ ] Can add song manually
- [ ] Can upload PPTX file
- [ ] Can view song in presentation mode
- [ ] Presentation mode (P key) works
- [ ] Can edit song
- [ ] Can delete song

---

## 🎹 Keyboard Shortcuts

**In Song Viewer:**
- `←` - Previous slide
- `→` - Next slide
- `Space` - Play/Pause auto-advance
- `P` - Open presentation window
- `Esc` - Close viewer

---

## 📊 Quick Stats

- **Languages:** Amharic & English
- **Song Categories:** Hymnal & Local Songs
- **File Support:** PPTX, PDF
- **Users:** Admin & Regular users
- **Features:** 10+ major features

---

## 🌟 What Makes This Special?

✨ **Presentation Mode** - Separate window for projector  
✨ **Auto-Detect Files** - Batch import from folder  
✨ **Full Editing** - Edit any song anytime  
✨ **Bilingual** - Amharic & English support  
✨ **Keyboard Control** - Fast navigation  
✨ **Customizable** - Change backgrounds, themes  

---

## 📞 Need Help?

If you're stuck:
1. Check [TROUBLESHOOTING.md](TROUBLESHOOTING.md)
2. Read [COMPLETE_SETUP_GUIDE.md](COMPLETE_SETUP_GUIDE.md)
3. Email: support@kebenachurch.org

---

## 🎉 Ready to Begin!

You have everything you need. Just follow the 3 steps at the top:

1. ✅ Install Node.js & MySQL
2. ✅ Run setup script
3. ✅ Start application

**It's that simple! Let's get started! 🚀**

---

**Made with ❤️ for Kebena SDA Church**

**May your worship be blessed! 🙏**
