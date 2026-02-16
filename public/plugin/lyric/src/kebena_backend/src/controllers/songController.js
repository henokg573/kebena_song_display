// controllers/songController.js - FIXED VERSION WITH PROPER RESPONSE FORMAT
const db = require("../config/database");
const path = require("path");
const fs = require("fs").promises;
const pdfParse = require("pdf-parse");
const officeParser = require("officeparser");

// Path to uploads directory
const UPLOADS_DIR = path.join(process.cwd(), "uploads");

/**
 * Extract text content from PDF file
 */
async function extractPDFContent(filePath) {
  try {
    console.log(`📄 Extracting PDF content from: ${filePath}`);
    const dataBuffer = await fs.readFile(filePath);
    const pdfData = await pdfParse(dataBuffer);

    if (!pdfData.text || pdfData.text.trim().length === 0) {
      console.log("⚠️ No text found in PDF");
      return ["No text content found in PDF"];
    }

    // Split by pages or meaningful sections
    const fullText = pdfData.text;
    let slides = [];

    // Strategy 1: Split by double newlines (paragraphs)
    slides = fullText
      .split(/\n\n+/)
      .map((slide) => slide.trim())
      .filter((slide) => slide.length > 10); // Filter out very short content

    console.log(`📊 PDF parsing: ${slides.length} slides found by paragraph`);

    // Strategy 2: If no good splits, split by approximate page length
    if (slides.length < 2 && pdfData.numpages > 1) {
      console.log("📄 Splitting by pages...");
      const charsPerPage = Math.ceil(fullText.length / pdfData.numpages);
      slides = [];

      for (let i = 0; i < pdfData.numpages; i++) {
        const start = i * charsPerPage;
        const end = start + charsPerPage;
        const pageText = fullText.substring(start, end).trim();
        if (pageText) {
          slides.push(pageText);
        }
      }
    }

    // Strategy 3: If still no slides, return the whole text as one slide
    if (slides.length === 0) {
      slides = [fullText.trim()];
    }

    console.log(`✅ PDF extraction complete: ${slides.length} slides`);
    return slides;
  } catch (error) {
    console.error("❌ PDF extraction error:", error);
    return [`Error extracting PDF: ${error.message}`];
  }
}

/**
 * Extract text content from PPT/PPTX file
 */
async function extractPPTContent(filePath) {
  try {
    console.log(`📄 Extracting PowerPoint content from: ${filePath}`);

    // Use officeparser for PowerPoint files
    const text = await officeParser.parseOfficeAsync(filePath);

    if (!text || text.trim().length === 0) {
      console.log("⚠️ No text found in PowerPoint file");
      return ["No text content found in PowerPoint file"];
    }

    console.log(`📊 PowerPoint text length: ${text.length} characters`);

    // Multiple strategies for splitting into slides
    let slides = [];

    // Strategy 1: Split by multiple newlines (common slide separator)
    slides = text
      .split(/\n{3,}/)
      .map((slide) => slide.trim())
      .filter((slide) => slide.length > 10);

    console.log(`📊 Strategy 1: ${slides.length} slides found by newlines`);

    // Strategy 2: If not enough slides, try pattern matching
    if (slides.length < 2) {
      const slidePattern = /(?:Slide\s+\d+|^\d+\.|^\s*\d+\s*[).-])/gim;
      const parts = text.split(slidePattern);

      if (parts.length > 1) {
        slides = parts
          .map((part) => part.trim())
          .filter((part) => part.length > 10);
        console.log(`📊 Strategy 2: ${slides.length} slides found by pattern`);
      }
    }

    // Strategy 3: Split by every 5-10 lines
    if (slides.length < 2) {
      const lines = text.split("\n").filter((line) => line.trim().length > 0);
      slides = [];
      let currentSlide = [];

      for (let i = 0; i < lines.length; i++) {
        currentSlide.push(lines[i]);

        // Start new slide every 6 lines or if line indicates a new slide
        if (
          currentSlide.length >= 6 ||
          lines[i].match(/^(verse|chorus|bridge|refrain|stanza)/i) ||
          i === lines.length - 1
        ) {
          if (currentSlide.length > 0) {
            slides.push(currentSlide.join("\n"));
            currentSlide = [];
          }
        }
      }
      console.log(`📊 Strategy 3: ${slides.length} slides found by line count`);
    }

    // Clean up slides
    slides = slides.map((slide) => {
      return slide
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line.length > 0)
        .join("\n");
    });

    // If still no slides, use the whole text
    if (slides.length === 0) {
      slides = [text.trim()];
    }

    console.log(`✅ PowerPoint extraction complete: ${slides.length} slides`);
    return slides;
  } catch (error) {
    console.error("❌ PowerPoint extraction error:", error);
    return [`Error extracting PowerPoint: ${error.message}`];
  }
}

/**
 * Get all songs
 * GET /api/songs
 */
const getAllSongs = async (req, res) => {
  try {
    console.log("🎵 [API] GET /api/songs called");
    console.log("📋 Query params:", req.query);

    const { category, search, limit, offset } = req.query;

    // Build query
    let query = `
      SELECT 
        s.id,
        s.number,
        s.category,
        s.title_amharic,
        s.title_english,
        s.lyrics,
        s.source_file,
        s.file_type,
        s.created_at,
        s.updated_at,
        s.view_count,
        s.last_viewed,
        s.is_active
    `;

    // Check if users table exists
    try {
      const [usersTable] = await db.query("SHOW TABLES LIKE 'users'");
      if (usersTable.length > 0) {
        query += `,
          u1.username as creator_username,
          u2.username as uploader_username
        FROM songs s
        LEFT JOIN users u1 ON s.creator_id = u1.id
        LEFT JOIN users u2 ON s.uploader_id = u2.id
        WHERE s.is_active = TRUE`;
      } else {
        query += `
        FROM songs s
        WHERE s.is_active = TRUE`;
        console.log("⚠️ Users table not found, skipping JOIN");
      }
    } catch (tableError) {
      console.warn("⚠️ Could not check tables:", tableError.message);
      query += `
      FROM songs s
      WHERE s.is_active = TRUE`;
    }

    const params = [];

    // Filter by category
    if (category && ["hymnal", "local"].includes(category)) {
      query += " AND s.category = ?";
      params.push(category);
      console.log(`🔍 Filtering by category: ${category}`);
    }

    // Search by number or title
    if (search) {
      query +=
        " AND (s.number LIKE ? OR s.title_amharic LIKE ? OR s.title_english LIKE ?)";
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
      console.log(`🔍 Searching for: ${search}`);
    }

    query += " ORDER BY s.number ASC, s.created_at DESC";

    // Pagination
    if (limit) {
      query += " LIMIT ?";
      params.push(parseInt(limit));

      if (offset) {
        query += " OFFSET ?";
        params.push(parseInt(offset));
      }
    }

    console.log("📝 Executing query...");
    console.log("SQL:", query.substring(0, 200) + "...");
    console.log("Params:", params);

    const [songs] = await db.query(query, params);

    console.log(`✅ Query returned ${songs.length} songs`);

    // Parse JSON lyrics safely
    const formattedSongs = songs.map((song) => {
      let parsedLyrics = [];
      try {
        if (typeof song.lyrics === "string") {
          parsedLyrics = JSON.parse(song.lyrics);
        } else if (Array.isArray(song.lyrics)) {
          parsedLyrics = song.lyrics;
        }
      } catch (parseError) {
        console.warn(
          `⚠️ Could not parse lyrics for song ${song.id}:`,
          parseError.message
        );
        parsedLyrics = [`Error parsing lyrics: ${parseError.message}`];
      }

      return {
        id: song.id,
        number: song.number,
        category: song.category,
        titleAmharic: song.title_amharic,
        titleEnglish: song.title_english,
        lyrics: parsedLyrics,
        metadata: {
          creator: song.creator_username || "Unknown",
          uploader: song.uploader_username || "Unknown",
          sourceFile: song.source_file,
          fileType: song.file_type,
          createdAt: song.created_at,
          updatedAt: song.updated_at,
          viewCount: song.view_count || 0,
          lastViewed: song.last_viewed,
          isActive: song.is_active,
        },
      };
    });

    res.json({
      success: true,
      count: formattedSongs.length,
      songs: formattedSongs,
    });
  } catch (error) {
    console.error("❌ Get songs error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

/**
 * Get single song by ID
 * GET /api/songs/:id
 */
const getSongById = async (req, res) => {
  try {
    const songId = req.params.id;
    console.log(`🎵 Getting song by ID: ${songId}`);

    // Check if users table exists first
    let query;
    let params = [songId];

    try {
      const [tables] = await db.query("SHOW TABLES LIKE 'users'");
      if (tables.length > 0) {
        query = `
          SELECT 
            s.*,
            u1.username as creator_username,
            u1.full_name as creator_full_name,
            u2.username as uploader_username,
            u2.full_name as uploader_full_name
          FROM songs s
          LEFT JOIN users u1 ON s.creator_id = u1.id
          LEFT JOIN users u2 ON s.uploader_id = u2.id
          WHERE s.id = ? AND s.is_active = TRUE
        `;
      } else {
        query = `
          SELECT s.*
          FROM songs s
          WHERE s.id = ? AND s.is_active = TRUE
        `;
      }
    } catch (tableError) {
      query = `
        SELECT s.*
        FROM songs s
        WHERE s.id = ? AND s.is_active = TRUE
      `;
    }

    const [songs] = await db.query(query, params);

    if (songs.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Song not found",
      });
    }

    const song = songs[0];

    // Update view count
    await db.query(
      "UPDATE songs SET view_count = COALESCE(view_count, 0) + 1, last_viewed = NOW() WHERE id = ?",
      [songId]
    );

    // Parse lyrics safely
    let parsedLyrics = [];
    try {
      if (typeof song.lyrics === "string") {
        parsedLyrics = JSON.parse(song.lyrics);
      } else if (Array.isArray(song.lyrics)) {
        parsedLyrics = song.lyrics;
      }
    } catch (parseError) {
      console.warn(
        `⚠️ Could not parse lyrics for song ${songId}:`,
        parseError.message
      );
      parsedLyrics = [`Error parsing lyrics: ${parseError.message}`];
    }

    const response = {
      success: true,
      song: {
        id: song.id,
        number: song.number,
        category: song.category,
        titleAmharic: song.title_amharic,
        titleEnglish: song.title_english,
        lyrics: parsedLyrics,
        metadata: {
          creator: song.creator_username || "Unknown",
          creatorFullName: song.creator_full_name || "Unknown",
          uploader: song.uploader_username || "Unknown",
          uploaderFullName: song.uploader_full_name || "Unknown",
          sourceFile: song.source_file,
          fileType: song.file_type,
          createdAt: song.created_at,
          updatedDate: song.updated_at,
          viewCount: (song.view_count || 0) + 1,
          lastViewed: song.last_viewed || new Date().toISOString(),
        },
      },
    };

    res.json(response);
  } catch (error) {
    console.error("❌ Get song error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

/**
 * Create new song (Admin only)
 * POST /api/songs
 */
const createSong = async (req, res) => {
  try {
    const { number, category, titleAmharic, titleEnglish, lyrics, fileType } =
      req.body;

    // Validate user is authenticated
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    // Validate input
    if (!number || !category || !titleAmharic || !titleEnglish || !lyrics) {
      return res.status(400).json({
        success: false,
        message:
          "All fields are required: number, category, titleAmharic, titleEnglish, lyrics",
      });
    }

    // Validate category
    if (!["hymnal", "local"].includes(category)) {
      return res.status(400).json({
        success: false,
        message: 'Category must be either "hymnal" or "local"',
      });
    }

    // Validate lyrics is an array
    if (!Array.isArray(lyrics) || lyrics.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Lyrics must be a non-empty array of slides",
      });
    }

    // Check if number already exists
    const [existing] = await db.query(
      "SELECT id FROM songs WHERE number = ? AND is_active = TRUE",
      [number]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: `Song number ${number} already exists`,
      });
    }

    // Insert song
    const [result] = await db.query(
      `INSERT INTO songs 
       (number, category, title_amharic, title_english, lyrics, file_type, creator_id, uploader_id) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        number,
        category,
        titleAmharic,
        titleEnglish,
        JSON.stringify(lyrics),
        fileType || "manual",
        req.user.id,
        req.user.id,
      ]
    );

    res.status(201).json({
      success: true,
      message: "Song created successfully",
      songId: result.insertId,
    });
  } catch (error) {
    console.error("❌ Create song error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

/**
 * Get stats (Admin only)
 */
const getStats = async (req, res) => {
  try {
    const [[{ total }]] = await db.query("SELECT COUNT(*) as total FROM songs");
    const [[{ active }]] = await db.query(
      "SELECT COUNT(*) as active FROM songs WHERE is_active = TRUE"
    );

    res.json({
      success: true,
      stats: {
        totalSongs: total,
        activeSongs: active,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Scan uploads folder for unprocessed files (Admin only)
 */
const scanUploads = async (req, res) => {
  try {
    console.log("🔍 Scanning uploads directory:", UPLOADS_DIR);

    // Ensure uploads directory exists
    try {
      await fs.access(UPLOADS_DIR);
    } catch (error) {
      console.log("📁 Uploads directory not found, creating it...");
      await fs.mkdir(UPLOADS_DIR, { recursive: true });
      console.log("✅ Created uploads directory");
    }

    // Read all files
    let allFiles = [];
    try {
      allFiles = await fs.readdir(UPLOADS_DIR);
      console.log(`📄 Found ${allFiles.length} total files`);
    } catch (readError) {
      console.error("❌ Could not read uploads directory:", readError.message);
      return res.status(500).json({
        success: false,
        message: "Could not read uploads directory",
        error: readError.message,
      });
    }

    // Filter for PPT, PPTX, and PDF files
    const songFiles = allFiles.filter((file) => {
      const ext = path.extname(file).toLowerCase();
      return [".pdf", ".ppt", ".pptx"].includes(ext);
    });

    console.log(`🎵 Found ${songFiles.length} song files`);

    // Get file details
    const fileDetails = [];
    for (const filename of songFiles) {
      try {
        const filePath = path.join(UPLOADS_DIR, filename);
        const stats = await fs.stat(filePath);
        const ext = path.extname(filename).toLowerCase().substring(1);

        fileDetails.push({
          filename,
          fileType: ext,
          fileSize: stats.size,
          uploadedAt: stats.mtime,
          readableSize: formatBytes(stats.size),
        });
      } catch (fileError) {
        console.warn(`⚠️ Could not read file ${filename}:`, fileError.message);
      }
    }

    // Sort by upload date (newest first)
    fileDetails.sort((a, b) => b.uploadedAt.getTime() - a.uploadedAt.getTime());

    res.json({
      success: true,
      count: fileDetails.length,
      files: fileDetails,
    });
  } catch (error) {
    console.error("❌ Scan uploads error:", error);
    res.status(500).json({
      success: false,
      message: "Server error while scanning uploads",
      error: error.message,
    });
  }
};

/**
 * Process uploaded file (Admin only) - FIXED RESPONSE FORMAT
 */
const processUploadedFile = async (req, res) => {
  console.log("🔄 processUploadedFile called with body:", req.body);

  try {
    const { filename } = req.body;

    if (!filename) {
      console.log("❌ No filename provided");
      return res.json({
        success: false,
        message: "Filename is required",
        extraction: {
          slides: ["No filename provided"],
          slideCount: 1,
          fileType: "unknown",
          filename: "",
          fileSize: 0,
          extractedAt: new Date().toISOString(),
        },
      });
    }

    console.log(`🔍 Processing file: "${filename}"`);

    const filePath = path.join(UPLOADS_DIR, filename);

    // Check if file exists
    try {
      await fs.access(filePath);
      console.log(`✅ File exists: ${filePath}`);
    } catch (error) {
      console.log(`❌ File not found: ${filePath}`);

      // Try to find the file with different encoding
      let allFiles = [];
      try {
        allFiles = await fs.readdir(UPLOADS_DIR);
        console.log("📄 Available files:", allFiles);
      } catch (e) {
        // ignore
      }

      return res.json({
        success: false,
        message: `File "${filename}" not found in uploads folder`,
        extraction: {
          slides: [`File not found: ${filename}`],
          slideCount: 1,
          fileType: "unknown",
          filename: filename,
          fileSize: 0,
          extractedAt: new Date().toISOString(),
        },
      });
    }

    // Get file stats
    const stats = await fs.stat(filePath);
    const ext = path.extname(filename).toLowerCase();

    console.log(`📊 File info: ${stats.size} bytes, extension: ${ext}`);

    // Extract content based on file type
    let slides = [];
    let extractionSuccess = true;
    let extractionMessage = "";

    try {
      if (ext === ".pdf") {
        console.log("📄 Extracting PDF content...");
        slides = await extractPDFContent(filePath);
        extractionMessage = `Extracted ${slides.length} slides from PDF`;
      } else if (ext === ".ppt" || ext === ".pptx") {
        console.log("📄 Extracting PowerPoint content...");
        slides = await extractPPTContent(filePath);
        extractionMessage = `Extracted ${slides.length} slides from PowerPoint`;
      } else {
        extractionSuccess = false;
        extractionMessage = `Unsupported file type: ${ext}`;
        slides = [`Unsupported file type: ${ext}. Please use PDF or PPT/PPTX.`];
      }
    } catch (extractionError) {
      console.error("❌ Extraction error:", extractionError);
      extractionSuccess = false;
      extractionMessage = `Extraction failed: ${extractionError.message}`;
      slides = [`Error extracting content: ${extractionError.message}`];
    }

    // If no slides were extracted, create placeholders
    if (
      !slides ||
      slides.length === 0 ||
      (slides.length === 1 && slides[0].startsWith("Error"))
    ) {
      console.log("⚠️ No content extracted, using placeholders");
      slides = [
        `File: ${filename}`,
        `Type: ${ext.toUpperCase()}`,
        `Size: ${formatBytes(stats.size)}`,
        "",
        "=== MANUAL ENTRY REQUIRED ===",
        "",
        "The file content could not be automatically extracted.",
        "Please enter the song lyrics manually below:",
        "",
        "Verse 1:",
        "[Enter first verse lyrics]",
        "",
        "Chorus:",
        "[Enter chorus lyrics]",
        "",
        "Verse 2:",
        "[Enter second verse lyrics]",
        "",
        "Bridge (optional):",
        "[Enter bridge lyrics]",
      ];
      extractionMessage = "No content extracted - manual entry required";
    }

    const response = {
      success: extractionSuccess,
      message: extractionMessage,
      extraction: {
        slides: slides,
        slideCount: slides.length,
        fileType: ext.substring(1), // Remove the dot
        filename: filename,
        fileSize: stats.size,
        extractedAt: new Date().toISOString(),
      },
      slides: slides, // Keep for backward compatibility
      slideCount: slides.length,
      fileSize: stats.size,
      extractedAt: new Date().toISOString(),
      status: extractionSuccess ? "completed" : "partial",
    };

    console.log(
      `✅ Processed file "${filename}": ${slides.length} slides extracted`
    );

    res.json(response);
  } catch (error) {
    console.error("❌ ERROR in processUploadedFile:", error);
    console.error("❌ Stack trace:", error.stack);

    // Return error response with guaranteed slides
    res.json({
      success: false,
      message: `Error: ${error.message}`,
      extraction: {
        slides: [`Error processing file: ${error.message}`],
        slideCount: 1,
        fileType: "error",
        filename: "",
        fileSize: 0,
        extractedAt: new Date().toISOString(),
      },
    });
  }
};

/**
 * Test file processing endpoint
 */
const testFileProcessing = async (req, res) => {
  try {
    const { filename } = req.params;

    if (!filename) {
      return res.status(400).json({
        success: false,
        message: "Filename is required",
      });
    }

    const filePath = path.join(UPLOADS_DIR, filename);

    // Check if file exists
    try {
      await fs.access(filePath);
    } catch (error) {
      return res.status(404).json({
        success: false,
        message: "File not found in uploads directory",
      });
    }

    // Get file extension to determine type
    const ext = path.extname(filename).toLowerCase();
    let result;

    if (ext === ".pdf") {
      console.log("🧪 Testing PDF extraction...");
      result = await extractPDFContent(filePath);
    } else if (ext === ".ppt" || ext === ".pptx") {
      console.log("🧪 Testing PowerPoint extraction...");
      result = await extractPPTContent(filePath);
    } else {
      return res.status(400).json({
        success: false,
        message: "Unsupported file type",
      });
    }

    res.json({
      success: true,
      message: "File processed successfully",
      data: {
        slides: result,
        slideCount: result.length,
        filename: filename,
      },
    });
  } catch (error) {
    console.error("❌ Test file processing error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

/**
 * Upload a song file (PDF/PPT) - FIXED WITH SLIDE EXTRACTION
 */
const uploadSongFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded",
      });
    }

    console.log(`✅ File uploaded: ${req.file.filename}`);
    console.log(`   Original: ${req.file.originalname}`);
    console.log(`   Size: ${req.file.size} bytes`);
    console.log(`   Type: ${req.file.mimetype}`);

    // Extract slides from the uploaded file
    let slides = [];
    const ext = path.extname(req.file.originalname).toLowerCase();
    const filePath = path.join(UPLOADS_DIR, req.file.filename);
    let extractionSuccess = true;
    let extractionMessage = "File uploaded successfully";

    try {
      if (ext === ".pdf") {
        console.log("📄 Extracting PDF content...");
        slides = await extractPDFContent(filePath);
        extractionMessage = `Extracted ${slides.length} slides from PDF`;
      } else if (ext === ".ppt" || ext === ".pptx") {
        console.log("📄 Extracting PowerPoint content...");
        slides = await extractPPTContent(filePath);
        extractionMessage = `Extracted ${slides.length} slides from PowerPoint`;
      } else {
        extractionSuccess = false;
        extractionMessage = `Unsupported file type: ${ext}`;
        slides = [`Unsupported file type: ${ext}. Please use PDF or PPT/PPTX.`];
      }
    } catch (extractionError) {
      console.error("❌ Extraction error:", extractionError);
      extractionSuccess = false;
      extractionMessage = `Extraction failed: ${extractionError.message}`;
      slides = [`Error extracting content: ${extractionError.message}`];
    }

    // If no slides were extracted, create placeholders
    if (
      !slides ||
      slides.length === 0 ||
      (slides.length === 1 && slides[0].startsWith("Error"))
    ) {
      console.log("⚠️ No content extracted, using placeholders");
      slides = [
        `File: ${req.file.originalname}`,
        `Type: ${ext.toUpperCase()}`,
        `Size: ${formatBytes(req.file.size)}`,
        "",
        "=== MANUAL ENTRY REQUIRED ===",
        "",
        "The file content could not be automatically extracted.",
        "Please enter the song lyrics manually below:",
      ];
      extractionMessage = "No content extracted - manual entry required";
    }

    res.json({
      success: extractionSuccess,
      message: extractionMessage,
      extraction: {
        slides: slides,
        slideCount: slides.length,
        fileType: ext.substring(1),
        filename: req.file.filename,
        originalname: req.file.originalname,
        fileSize: req.file.size,
        extractedAt: new Date().toISOString(),
      },
      filename: req.file.filename,
      originalname: req.file.originalname,
      size: req.file.size,
      mimetype: req.file.mimetype,
      uploadPath: UPLOADS_DIR,
    });
  } catch (error) {
    console.error("❌ Upload song file error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

/**
 * Create song from existing uploaded file
 */
const createSongFromFile = async (req, res) => {
  try {
    const { filename, number, category, titleAmharic, titleEnglish, lyrics } =
      req.body;

    if (!filename || !number || !category || !titleAmharic || !titleEnglish) {
      return res.status(400).json({
        success: false,
        message:
          "Filename, number, category, titleAmharic, and titleEnglish are required",
      });
    }

    // Validate user is authenticated
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    // Validate category
    if (!["hymnal", "local"].includes(category)) {
      return res.status(400).json({
        success: false,
        message: 'Category must be either "hymnal" or "local"',
      });
    }

    // Check if number already exists
    const [existing] = await db.query(
      "SELECT id FROM songs WHERE number = ? AND is_active = TRUE",
      [number]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: `Song number ${number} already exists`,
      });
    }

    // Get file extension
    const ext = path.extname(filename).toLowerCase();
    let fileType = ext === ".pdf" ? "pdf" : "powerpoint";

    // Use provided lyrics or default placeholder
    let songLyrics = [];
    if (lyrics && Array.isArray(lyrics) && lyrics.length > 0) {
      songLyrics = lyrics;
    } else {
      // Try to extract content from the file
      try {
        const filePath = path.join(UPLOADS_DIR, filename);

        if (ext === ".pdf") {
          songLyrics = await extractPDFContent(filePath);
        } else if (ext === ".ppt" || ext === ".pptx") {
          songLyrics = await extractPPTContent(filePath);
        } else {
          songLyrics = [
            `Song ${number}: ${titleAmharic} / ${titleEnglish}`,
            "Content extraction not supported for this file type.",
            "Please edit the lyrics manually.",
          ];
        }

        // If extraction failed, use placeholders
        if (
          !songLyrics ||
          songLyrics.length === 0 ||
          (songLyrics.length === 1 && songLyrics[0].includes("Error"))
        ) {
          songLyrics = [
            `Song ${number}: ${titleAmharic} / ${titleEnglish}`,
            "",
            "Verse 1:",
            "[Enter lyrics here]",
            "",
            "Chorus:",
            "[Enter chorus here]",
            "",
            "Verse 2:",
            "[Enter lyrics here]",
          ];
        }
      } catch (error) {
        console.warn(
          "⚠️ Could not extract content, using placeholders:",
          error.message
        );
        songLyrics = [
          `Song ${number}: ${titleAmharic} / ${titleEnglish}`,
          "",
          "Verse 1:",
          "[Enter lyrics here]",
          "",
          "Chorus:",
          "[Enter chorus here]",
        ];
      }
    }

    // Insert song
    const [result] = await db.query(
      `INSERT INTO songs 
       (number, category, title_amharic, title_english, lyrics, file_type, creator_id, uploader_id, source_file) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        number,
        category,
        titleAmharic,
        titleEnglish,
        JSON.stringify(songLyrics),
        fileType,
        req.user.id,
        req.user.id,
        filename,
      ]
    );

    res.status(201).json({
      success: true,
      message: "Song created successfully",
      songId: result.insertId,
      slides: songLyrics,
      slideCount: songLyrics.length,
      filename: filename,
    });
  } catch (error) {
    console.error("❌ Create song from file error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

/**
 * Update song (Admin only)
 */
const updateSong = async (req, res) => {
  try {
    const songId = req.params.id;
    const { number, category, titleAmharic, titleEnglish, lyrics } = req.body;

    // Check if song exists
    const [existing] = await db.query("SELECT id FROM songs WHERE id = ?", [
      songId,
    ]);

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Song not found",
      });
    }

    // Update song
    await db.query(
      `UPDATE songs 
       SET number = ?, category = ?, title_amharic = ?, title_english = ?, lyrics = ?, updated_at = NOW()
       WHERE id = ?`,
      [
        number,
        category,
        titleAmharic,
        titleEnglish,
        JSON.stringify(lyrics),
        songId,
      ]
    );

    res.json({
      success: true,
      message: "Song updated successfully",
    });
  } catch (error) {
    console.error("❌ Update song error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

/**
 * Delete song (Admin only)
 */
const deleteSong = async (req, res) => {
  try {
    const songId = req.params.id;

    // Check if song exists
    const [existing] = await db.query("SELECT id FROM songs WHERE id = ?", [
      songId,
    ]);

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Song not found",
      });
    }

    // Soft delete (set is_active to false)
    await db.query("UPDATE songs SET is_active = FALSE WHERE id = ?", [songId]);

    res.json({
      success: true,
      message: "Song deleted successfully",
    });
  } catch (error) {
    console.error("❌ Delete song error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

/**
 * Debug endpoint to check file system
 */
const debugFileSystem = async (req, res) => {
  try {
    const debugInfo = {
      currentDirectory: process.cwd(),
      uploadsDir: UPLOADS_DIR,
      uploadsDirExists: false,
      filesInUploads: [],
    };

    // Check if uploads directory exists
    try {
      await fs.access(UPLOADS_DIR);
      debugInfo.uploadsDirExists = true;

      // List files
      const files = await fs.readdir(UPLOADS_DIR);
      debugInfo.filesInUploads = files.map((file) => {
        const ext = path.extname(file).toLowerCase();
        return {
          filename: file,
          extension: ext,
          isSongFile: [".pdf", ".ppt", ".pptx"].includes(ext),
        };
      });
    } catch (error) {
      debugInfo.uploadsDirError = error.message;
    }

    res.json({
      success: true,
      debug: debugInfo,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

/**
 * Helper function to format bytes
 */
function formatBytes(bytes, decimals = 2) {
  if (bytes === 0) return "0 Bytes";

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"];

  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
}

// Export all functions
module.exports = {
  getAllSongs,
  getSongById,
  createSong,
  getStats,
  scanUploads,
  processUploadedFile,
  testFileProcessing,
  uploadSongFile,
  createSongFromFile,
  updateSong,
  deleteSong,
  debugFileSystem,
  extractPDFContent,
  extractPPTContent,
};
