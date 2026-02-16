# 🎯 START HERE - PPT Upload Fixed!

## ⚡ 3-Minute Setup

Your PPT upload error has been **FIXED**! Follow these 3 steps:

---

## ✅ STEP 1: Update Password (30 seconds)

### What to do:
1. Open file: **`/kebena_backend/.env`**
2. Find line 13:
   ```env
   DB_PASSWORD=your_password_here
   ```
3. Replace `your_password_here` with your MySQL password
4. Save file

### Example:
```env
# Before
DB_PASSWORD=your_password_here

# After (example)
DB_PASSWORD=MyPassword123
```

**⚠️ This is REQUIRED! Nothing will work without this!**

---

## ✅ STEP 2: Setup Backend (2 minutes)

### Open terminal in `kebena_backend` folder:

```bash
cd kebena_backend
```

### Run these 3 commands:

```bash
# 1. Install dependencies (takes 1-2 min)
npm install

# 2. Create database and tables (takes 10 sec)
npm run init-db

# 3. Start server (stays running)
npm start
```

### ✅ Success looks like this:
```
🚀 Server running on port 5000
🌍 Environment: development
✅ Database connected successfully
📁 Directory exists: uploads
📁 Directory exists: uploads/ppts
```

**✋ KEEP THIS TERMINAL OPEN!**

---

## ✅ STEP 3: Start Frontend (30 seconds)

### Open NEW terminal (don't close the first one!)

### Go to project root and run:

```bash
npm run dev
```

### ✅ Success looks like this:
```
VITE ready in 500ms
➜  Local: http://localhost:5173
```

**✋ KEEP THIS TERMINAL OPEN TOO!**

---

## 🎉 Test It!

### Now you can:

1. **Open browser**: http://localhost:5173

2. **Login**:
   - Username: `admin`
   - Password: `admin123`

3. **Open Admin Panel**: Click ⚙️ icon

4. **Upload PPT**:
   - Click "Add from File" tab
   - Click "Choose File"
   - Select your .pptx file
   - Watch it extract slides! ✨

5. **Watch backend terminal**:
   ```
   📤 Processing uploaded file: YourFile.pptx
   📄 Processing PowerPoint file...
   ✅ Successfully extracted 8 slides from PowerPoint
   ```

6. **Edit slides** if needed

7. **Fill in details**:
   - Song number
   - Category
   - Amharic title
   - English title

8. **Click "Add Song"**

9. **Done!** 🎊

---

## 🚨 Troubleshooting

### "npm: command not found"
**Fix**: Install Node.js from https://nodejs.org

### "Access denied for user 'root'"
**Fix**: Double-check password in `.env` file

### "Cannot find module"
**Fix**: Run `npm install` in kebena_backend folder

### "Database does not exist"
**Fix**: Run `npm run init-db` in kebena_backend folder

### "Port 5000 already in use"
**Fix**: Close other programs using port 5000, or change port in `.env`

### Backend won't connect
**Fix**: Make sure MySQL service is running

---

## 📚 Need More Help?

- **Setup Guide**: `/QUICK_START_CHECKLIST.md`
- **Backend Help**: `/START_BACKEND.md`
- **Problems**: `/kebena_backend/TROUBLESHOOTING.md`
- **What Changed**: `/PPT_UPLOAD_FIX.md`

---

## 🎯 That's It!

You now have a **fully working PPT upload system**!

### What Was Fixed:
✅ Configuration file created  
✅ PPT extraction improved (4 strategies!)  
✅ Better error handling  
✅ Detailed logging  
✅ Complete documentation  

### What You Can Do:
✅ Upload PowerPoint files  
✅ Extract lyrics automatically  
✅ Edit extracted content  
✅ Save to database  
✅ Display in presentation mode  

---

## 🎵 Happy Song Managing!

Your Kebena Church Song Display system is ready to use.

**Questions?** Check the documentation files listed above.

**Working?** Great! Start uploading your church songs! 🙏

---

## Quick Reference

| Task | Command |
|------|---------|
| Start Backend | `cd kebena_backend && npm start` |
| Start Frontend | `npm run dev` |
| Initialize DB | `cd kebena_backend && npm run init-db` |
| Stop Server | Press `Ctrl + C` in terminal |
| Test Backend | Open http://localhost:5000 |
| Open App | Open http://localhost:5173 |

---

**Remember**: Keep both terminals open while using the app!

**Pro Tip**: Create .bat or .sh scripts to start both servers with one click! (Scripts already created: `start-backend.bat` and `start-backend.sh`)
