import { useState, useEffect } from "react";
import { Song } from "../types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import {
  Plus,
  Palette,
  Upload,
  FileText,
  X,
  CheckCircle,
  Loader2,
  AlertCircle,
  Edit2,
  Trash2,
  FolderOpen,
  RefreshCw,
  Save,
  Image as ImageIcon,
  Eye,
} from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "./ui/alert";
import { Card } from "./ui/card";
import { songAPI } from "../services/api";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./ui/table";

interface AdminPanelProps {
  songs: Song[];
  onAddSong: (song: Omit<Song, "id">) => void;
  onEditSong: (id: number, song: Partial<Song>) => void;
  onDeleteSong: (id: number) => void;
  onClose: () => void;
  background: string;
  onBackgroundChange: (bg: string) => void;
  extendedScreenBackground: string;
  onExtendedScreenBackgroundChange: (bg: string) => void;
}

interface ExtractedSlide {
  slideNumber: number;
  content: string;
}

interface DetectedFile {
  filename: string;
  fileType: string;
  fileSize: number;
  uploadedAt: string;
  readableSize?: string;
}

export function AdminPanel({
  songs,
  onAddSong,
  onEditSong,
  onDeleteSong,
  onClose,
  background,
  onBackgroundChange,
  extendedScreenBackground,
  onExtendedScreenBackgroundChange,
}: AdminPanelProps) {
  // Manual entry state
  const [manualSong, setManualSong] = useState({
    number: "",
    category: "hymnal" as "hymnal" | "local",
    titleAmharic: "",
    titleEnglish: "",
    lyrics: "",
  });

  // File upload state
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [extractedSlides, setExtractedSlides] = useState<ExtractedSlide[]>([]);
  const [fileSongData, setFileSongData] = useState({
    number: "",
    category: "hymnal" as "hymnal" | "local",
    titleAmharic: "",
    titleEnglish: "",
  });

  // Edit song state
  const [editingSong, setEditingSong] = useState<Song | null>(null);
  const [editFormData, setEditFormData] = useState({
    number: "",
    category: "hymnal" as "hymnal" | "local",
    titleAmharic: "",
    titleEnglish: "",
    lyrics: "",
  });

  // Auto-detect files state
  const [detectedFiles, setDetectedFiles] = useState<DetectedFile[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [processingFile, setProcessingFile] = useState<string | null>(null);
  const [selectedDetectedFile, setSelectedDetectedFile] =
    useState<DetectedFile | null>(null);
  const [detectedSlides, setDetectedSlides] = useState<ExtractedSlide[]>([]);
  const [detectedFileSongData, setDetectedFileSongData] = useState({
    number: "",
    category: "hymnal" as "hymnal" | "local",
    titleAmharic: "",
    titleEnglish: "",
  });

  // Background image upload state
  const [backgroundImageFile, setBackgroundImageFile] = useState<File | null>(
    null,
  );
  const [isUploadingBackground, setIsUploadingBackground] = useState(false);

  // Handle file upload
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fileExtension = file.name.split(".").pop()?.toLowerCase();
    if (!["pdf", "ppt", "pptx"].includes(fileExtension || "")) {
      toast.error("Invalid file type", {
        description: "Please upload a PDF, PPT, or PPTX file",
      });
      return;
    }

    setUploadedFile(file);
    setIsProcessing(true);
    setExtractedSlides([]);

    toast.info("Uploading file...", {
      description: `Processing ${file.name}`,
    });

    try {
      const response = await songAPI.uploadFile(file);

      if (response.success) {
        // Extract slides from response
        const slidesData = response.extraction?.slides || response.slides || [];
        const slides: ExtractedSlide[] = slidesData.map(
          (content: string, index: number) => ({
            slideNumber: index + 1,
            content,
          }),
        );

        setExtractedSlides(slides);

        // Auto-fill song data from filename
        const filename = file.name.replace(/\.[^/.]+$/, ""); // Remove extension
        setFileSongData({
          number: "",
          category: "hymnal",
          titleAmharic: filename,
          titleEnglish: filename,
        });

        toast.success("File processed successfully!", {
          description: `Extracted ${slides.length} slides`,
        });
      } else {
        throw new Error(response.message || "Failed to process file");
      }
    } catch (error: any) {
      console.error("File upload error:", error);
      toast.error("File upload failed", {
        description: error.message || "Could not process file",
      });

      // Create placeholder slides for manual entry
      setExtractedSlides([
        {
          slideNumber: 1,
          content: `File: ${file.name}\n\n=== MANUAL ENTRY REQUIRED ===\n\nPlease enter the song lyrics manually below:`,
        },
      ]);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRemoveFile = () => {
    setUploadedFile(null);
    setExtractedSlides([]);
    setFileSongData({
      number: "",
      category: "hymnal",
      titleAmharic: "",
      titleEnglish: "",
    });
  };

  const handleSubmitFromFile = (e: React.FormEvent) => {
    e.preventDefault();

    if (!uploadedFile) {
      toast.error("Please upload a file");
      return;
    }

    if (
      !fileSongData.number ||
      !fileSongData.titleAmharic ||
      !fileSongData.titleEnglish
    ) {
      toast.error("Please fill all required fields");
      return;
    }

    onAddSong({
      number: fileSongData.number,
      category: fileSongData.category,
      titleAmharic: fileSongData.titleAmharic,
      titleEnglish: fileSongData.titleEnglish,
      lyrics: extractedSlides.map((slide) => slide.content),
      metadata: {
        creator: "Admin",
        uploader: "Admin",
        updatedDate: new Date().toISOString().split("T")[0],
        sourceFile: uploadedFile.name,
        fileType: uploadedFile.name.endsWith(".pdf") ? "pdf" : "ppt",
      },
    });

    toast.success("Song added successfully!", {
      description: `${fileSongData.titleEnglish} with ${extractedSlides.length} slides`,
    });

    handleRemoveFile();
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !manualSong.number ||
      !manualSong.titleAmharic ||
      !manualSong.titleEnglish
    ) {
      toast.error("Please fill all required fields");
      return;
    }

    if (!manualSong.lyrics) {
      toast.error("Please enter lyrics for the song");
      return;
    }

    const lyricsArray = manualSong.lyrics
      .split("\n\n")
      .map((slide) => slide.trim())
      .filter((slide) => slide.length > 0);

    if (lyricsArray.length === 0) {
      toast.error("Please enter lyrics for the song");
      return;
    }

    onAddSong({
      number: manualSong.number,
      category: manualSong.category,
      titleAmharic: manualSong.titleAmharic,
      titleEnglish: manualSong.titleEnglish,
      lyrics: lyricsArray,
      metadata: {
        creator: "Admin",
        uploader: "Admin",
        updatedDate: new Date().toISOString().split("T")[0],
        fileType: "manual",
      },
    });

    toast.success("Song added successfully!", {
      description: `${manualSong.titleEnglish} with ${lyricsArray.length} slides`,
    });

    setManualSong({
      number: "",
      category: "hymnal",
      titleAmharic: "",
      titleEnglish: "",
      lyrics: "",
    });
  };

  const updateSlideContent = (slideNumber: number, newContent: string) => {
    setExtractedSlides((slides) =>
      slides.map((slide) =>
        slide.slideNumber === slideNumber
          ? { ...slide, content: newContent }
          : slide,
      ),
    );
  };

  // Edit song functions
  const startEditingSong = (song: Song) => {
    setEditingSong(song);
    setEditFormData({
      number: song.number,
      category: song.category,
      titleAmharic: song.titleAmharic,
      titleEnglish: song.titleEnglish,
      lyrics: song.lyrics.join("\n\n"),
    });
  };

  const cancelEditingSong = () => {
    setEditingSong(null);
    setEditFormData({
      number: "",
      category: "hymnal",
      titleAmharic: "",
      titleEnglish: "",
      lyrics: "",
    });
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!editingSong) return;

    if (
      !editFormData.number ||
      !editFormData.titleAmharic ||
      !editFormData.titleEnglish
    ) {
      toast.error("Please fill all required fields");
      return;
    }

    if (!editFormData.lyrics) {
      toast.error("Please enter lyrics for the song");
      return;
    }

    const lyricsArray = editFormData.lyrics
      .split("\n\n")
      .map((slide) => slide.trim())
      .filter((slide) => slide.length > 0);

    if (lyricsArray.length === 0) {
      toast.error("Please enter lyrics for the song");
      return;
    }

    onEditSong(editingSong.id, {
      number: editFormData.number,
      category: editFormData.category,
      titleAmharic: editFormData.titleAmharic,
      titleEnglish: editFormData.titleEnglish,
      lyrics: lyricsArray,
    });

    toast.success("Song updated successfully!");
    cancelEditingSong();
  };

  const handleDeleteWithConfirm = (song: Song) => {
    if (
      window.confirm(`Are you sure you want to delete "${song.titleEnglish}"?`)
    ) {
      onDeleteSong(song.id);
    }
  };

  // Auto-detect files functions
  const scanUploadsFolder = async () => {
    setIsScanning(true);
    setDetectedFiles([]);

    try {
      toast.info("Scanning uploads folder...");
      const response = await songAPI.scanUploads();

      if (response.success && response.files) {
        setDetectedFiles(response.files);
        toast.success(`Found ${response.files.length} files in uploads folder`);
      } else {
        toast.error("No files found or scan failed");
      }
    } catch (error: any) {
      console.error("Scan error:", error);
      toast.error("Failed to scan uploads folder", {
        description: error.message || "Check if backend is running",
      });
    } finally {
      setIsScanning(false);
    }
  };

  const processDetectedFile = async (file: DetectedFile) => {
    setProcessingFile(file.filename);
    setSelectedDetectedFile(file);
    setDetectedSlides([]);

    try {
      toast.info(`Processing ${file.filename}...`);
      const response = await songAPI.processUploadFile(file.filename);

      if (response.success) {
        const slidesData = response.extraction?.slides || response.slides || [];
        const slides: ExtractedSlide[] = slidesData.map(
          (content: string, index: number) => ({
            slideNumber: index + 1,
            content,
          }),
        );

        setDetectedSlides(slides);

        // Auto-fill song data from filename
        const filename = file.filename.replace(/\.[^/.]+$/, "");
        setDetectedFileSongData({
          number: "",
          category: "hymnal",
          titleAmharic: filename,
          titleEnglish: filename,
        });

        toast.success("File processed successfully!", {
          description: `Extracted ${slides.length} slides`,
        });
      } else {
        throw new Error(response.message || "Failed to process file");
      }
    } catch (error: any) {
      console.error("Process file error:", error);
      toast.error("Failed to process file", {
        description: error.message,
      });

      // Create placeholder slides
      setDetectedSlides([
        {
          slideNumber: 1,
          content: `File: ${file.filename}\n\n=== MANUAL ENTRY REQUIRED ===\n\nPlease enter the song lyrics below:`,
        },
      ]);
    } finally {
      setProcessingFile(null);
    }
  };

  const cancelDetectedFile = () => {
    setSelectedDetectedFile(null);
    setDetectedSlides([]);
    setDetectedFileSongData({
      number: "",
      category: "hymnal",
      titleAmharic: "",
      titleEnglish: "",
    });
  };

  const handleSubmitDetectedFile = (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedDetectedFile) {
      toast.error("No file selected");
      return;
    }

    if (
      !detectedFileSongData.number ||
      !detectedFileSongData.titleAmharic ||
      !detectedFileSongData.titleEnglish
    ) {
      toast.error("Please fill all required fields");
      return;
    }

    onAddSong({
      number: detectedFileSongData.number,
      category: detectedFileSongData.category,
      titleAmharic: detectedFileSongData.titleAmharic,
      titleEnglish: detectedFileSongData.titleEnglish,
      lyrics: detectedSlides.map((slide) => slide.content),
      metadata: {
        creator: "Admin",
        uploader: "Admin",
        updatedDate: new Date().toISOString().split("T")[0],
        sourceFile: selectedDetectedFile.filename,
        fileType: selectedDetectedFile.fileType,
      },
    });

    toast.success("Song added successfully!", {
      description: `${detectedFileSongData.titleEnglish} with ${detectedSlides.length} slides`,
    });

    cancelDetectedFile();
    scanUploadsFolder(); // Refresh the list
  };

  const updateDetectedSlideContent = (
    slideNumber: number,
    newContent: string,
  ) => {
    setDetectedSlides((slides) =>
      slides.map((slide) =>
        slide.slideNumber === slideNumber
          ? { ...slide, content: newContent }
          : slide,
      ),
    );
  };

  // Background image upload function
  const handleBackgroundImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Invalid file type", {
        description: "Please upload an image file (JPG, PNG, etc.)",
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("File too large", {
        description: "Please upload an image smaller than 5MB",
      });
      return;
    }

    setBackgroundImageFile(file);
    setIsUploadingBackground(true);

    try {
      // Create local URL (in production, upload to server)
      const imageUrl = URL.createObjectURL(file);

      // Update the extended screen background
      onExtendedScreenBackgroundChange(imageUrl);

      toast.success("Background image uploaded successfully!", {
        description: "Extended screen background has been updated",
      });
    } catch (error: any) {
      console.error("Background upload error:", error);
      toast.error("Failed to upload background image", {
        description: error.message || "Please try again",
      });
    } finally {
      setIsUploadingBackground(false);
      setBackgroundImageFile(null);
    }
  };

  const removeBackgroundImage = () => {
    onExtendedScreenBackgroundChange("");
    toast.info("Background image removed", {
      description: "Extended screen will use default background",
    });
  };

  const backgroundPresets = [
    { name: "Church Brown", value: "#865014" },
    { name: "Church Gold", value: "#E0AE3F" },
    { name: "Dark Blue", value: "#1a1a2e" },
    { name: "Deep Purple", value: "#2d1b69" },
    { name: "Forest Green", value: "#1b4332" },
    { name: "Charcoal", value: "#1a1a1a" },
  ];

  const handleExtendedPresetSelect = (bg: string) => {
    onExtendedScreenBackgroundChange(bg);
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg md:text-xl">Admin Panel</DialogTitle>
          <DialogDescription className="text-sm md:text-base">
            Add, edit, or delete songs and configure presentation settings.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="manage-songs" className="w-full">
          <TabsList className="grid w-full grid-cols-5 h-auto mb-4">
            <TabsTrigger
              value="manage-songs"
              className="flex flex-col items-center gap-1 py-2 px-1 text-xs"
            >
              <Edit2 className="size-4" />
              <span>Manage</span>
            </TabsTrigger>
            <TabsTrigger
              value="auto-detect"
              className="flex flex-col items-center gap-1 py-2 px-1 text-xs"
            >
              <FolderOpen className="size-4" />
              <span>Auto-Detect</span>
            </TabsTrigger>
            <TabsTrigger
              value="add-from-file"
              className="flex flex-col items-center gap-1 py-2 px-1 text-xs"
            >
              <Upload className="size-4" />
              <span>Upload</span>
            </TabsTrigger>
            <TabsTrigger
              value="add-manually"
              className="flex flex-col items-center gap-1 py-2 px-1 text-xs"
            >
              <FileText className="size-4" />
              <span>Manual</span>
            </TabsTrigger>
            <TabsTrigger
              value="settings"
              className="flex flex-col items-center gap-1 py-2 px-1 text-xs"
            >
              <Palette className="size-4" />
              <span>Settings</span>
            </TabsTrigger>
          </TabsList>

          {/* Manage Songs Tab */}
          <TabsContent value="manage-songs" className="space-y-4">
            <Alert className="text-sm">
              <Edit2 className="size-4" />
              <AlertDescription>
                Edit or delete existing songs. Click the edit button to modify
                song details.
              </AlertDescription>
            </Alert>

            {editingSong ? (
              <form onSubmit={handleEditSubmit} className="space-y-4">
                <Card className="p-3 border-l-4 border-[#865014] bg-[#F6EBD8]">
                  <h3 className="font-medium text-[#865014]">
                    Editing: {editingSong.titleEnglish}
                  </h3>
                </Card>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="edit-number" className="text-sm">
                      Song Number *
                    </Label>
                    <Input
                      id="edit-number"
                      value={editFormData.number}
                      onChange={(e) =>
                        setEditFormData({
                          ...editFormData,
                          number: e.target.value,
                        })
                      }
                      required
                      className="text-sm"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="edit-category" className="text-sm">
                      Category *
                    </Label>
                    <Select
                      value={editFormData.category}
                      onValueChange={(value: "hymnal" | "local") =>
                        setEditFormData({ ...editFormData, category: value })
                      }
                    >
                      <SelectTrigger className="text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="hymnal" className="text-sm">
                          Hymnal (ውዳሴ)
                        </SelectItem>
                        <SelectItem value="local" className="text-sm">
                          Local Song (ሀገርኛ)
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-titleAmharic" className="text-sm">
                    Amharic Title *
                  </Label>
                  <Input
                    id="edit-titleAmharic"
                    value={editFormData.titleAmharic}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        titleAmharic: e.target.value,
                      })
                    }
                    required
                    className="text-sm"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-titleEnglish" className="text-sm">
                    English Title *
                  </Label>
                  <Input
                    id="edit-titleEnglish"
                    value={editFormData.titleEnglish}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        titleEnglish: e.target.value,
                      })
                    }
                    required
                    className="text-sm"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-lyrics" className="text-sm">
                    Song Lyrics *
                    <span className="text-xs text-gray-500 ml-2">
                      (Separate slides with double line breaks)
                    </span>
                  </Label>
                  <Textarea
                    id="edit-lyrics"
                    value={editFormData.lyrics}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        lyrics: e.target.value,
                      })
                    }
                    rows={10}
                    required
                    className="font-mono text-sm"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={cancelEditingSong}
                    className="text-sm"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    className="text-sm bg-[#865014] text-white hover:bg-[#6b4010]"
                  >
                    <Save className="size-4 mr-2" />
                    Save Changes
                  </Button>
                </div>
              </form>
            ) : (
              <div className="border rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[80px]">#</TableHead>
                        <TableHead>Amharic Title</TableHead>
                        <TableHead>English Title</TableHead>
                        <TableHead className="w-[100px]">Category</TableHead>
                        <TableHead className="w-[80px]">Slides</TableHead>
                        <TableHead className="w-[120px] text-right">
                          Actions
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {songs.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={6}
                            className="text-center text-gray-500 py-8 text-sm"
                          >
                            No songs available. Add some songs to get started.
                          </TableCell>
                        </TableRow>
                      ) : (
                        songs.map((song) => (
                          <TableRow key={song.id} className="group">
                            <TableCell className="font-medium text-sm">
                              {song.number}
                            </TableCell>
                            <TableCell className="text-sm">
                              {song.titleAmharic}
                            </TableCell>
                            <TableCell className="text-sm">
                              {song.titleEnglish}
                            </TableCell>
                            <TableCell>
                              <span
                                className="text-xs px-2 py-1 rounded whitespace-nowrap"
                                style={{
                                  backgroundColor:
                                    song.category === "hymnal"
                                      ? "#F6EBD8"
                                      : "#E0AE3F40",
                                  color: "#865014",
                                }}
                              >
                                {song.category === "hymnal"
                                  ? "Hymnal"
                                  : "Local"}
                              </span>
                            </TableCell>
                            <TableCell className="text-sm">
                              {song.lyrics.length}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => startEditingSong(song)}
                                  className="h-8 w-8 p-0 hover:bg-[#F6EBD8]"
                                  title="Edit song"
                                >
                                  <Edit2 className="size-3" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDeleteWithConfirm(song)}
                                  className="h-8 w-8 p-0 text-red-600 hover:bg-red-50"
                                  title="Delete song"
                                >
                                  <Trash2 className="size-3" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </TabsContent>

          {/* Auto-Detect Files Tab */}
          <TabsContent value="auto-detect" className="space-y-4">
            <Alert className="text-sm">
              <FolderOpen className="size-4" />
              <AlertDescription>
                Automatically detect PPTX and PDF files in the uploads folder.
              </AlertDescription>
            </Alert>

            {!selectedDetectedFile ? (
              <>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                  <h3 className="font-medium text-sm">
                    Files in Uploads Folder
                  </h3>
                  <Button
                    onClick={scanUploadsFolder}
                    disabled={isScanning}
                    size="sm"
                    className="bg-[#865014] text-white hover:bg-[#6b4010] text-sm"
                  >
                    {isScanning ? (
                      <>
                        <Loader2 className="size-4 mr-2 animate-spin" />
                        Scanning...
                      </>
                    ) : (
                      <>
                        <RefreshCw className="size-4 mr-2" />
                        Scan Folder
                      </>
                    )}
                  </Button>
                </div>

                {detectedFiles.length === 0 ? (
                  <Card className="p-6 text-center">
                    <FolderOpen className="size-12 mx-auto mb-3 text-gray-400" />
                    <h3 className="mb-1 text-gray-700 text-sm font-medium">
                      No Files Found
                    </h3>
                    <p className="text-xs text-gray-500 mb-3">
                      Click "Scan Folder" to detect PPTX and PDF files.
                    </p>
                    <p className="text-xs text-gray-400">
                      Place files in: /kebena_backend/uploads/
                    </p>
                  </Card>
                ) : (
                  <div className="border rounded-lg overflow-hidden">
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="min-w-[150px]">
                              Filename
                            </TableHead>
                            <TableHead className="w-[80px]">Type</TableHead>
                            <TableHead className="w-[80px]">Size</TableHead>
                            <TableHead className="w-[120px] text-right">
                              Actions
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {detectedFiles.map((file) => (
                            <TableRow key={file.filename}>
                              <TableCell className="font-mono text-xs">
                                <div className="truncate max-w-[200px]">
                                  {file.filename}
                                </div>
                              </TableCell>
                              <TableCell>
                                <span className="text-xs px-2 py-1 rounded bg-blue-100 text-blue-800">
                                  {file.fileType.toUpperCase()}
                                </span>
                              </TableCell>
                              <TableCell className="text-xs">
                                {file.readableSize ||
                                  `${Math.round(file.fileSize / 1024)} KB`}
                              </TableCell>
                              <TableCell className="text-right">
                                <Button
                                  onClick={() => processDetectedFile(file)}
                                  disabled={processingFile === file.filename}
                                  size="sm"
                                  className="bg-[#865014] text-white hover:bg-[#6b4010] text-xs"
                                >
                                  {processingFile === file.filename ? (
                                    <>
                                      <Loader2 className="size-3 mr-1 animate-spin" />
                                      Processing...
                                    </>
                                  ) : (
                                    "Process"
                                  )}
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <form onSubmit={handleSubmitDetectedFile} className="space-y-4">
                <Card className="p-3 border-l-4 border-[#E0AE3F] bg-[#F6EBD8]">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {processingFile ? (
                        <Loader2 className="size-6 animate-spin text-[#865014]" />
                      ) : (
                        <CheckCircle className="size-6 text-[#865014]" />
                      )}
                      <div>
                        <p className="font-medium text-[#865014] text-sm">
                          {selectedDetectedFile.filename}
                        </p>
                        <p className="text-xs text-gray-600">
                          {detectedSlides.length} slides •{" "}
                          {selectedDetectedFile.readableSize ||
                            `${Math.round(selectedDetectedFile.fileSize / 1024)} KB`}
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={cancelDetectedFile}
                      className="h-8 w-8 p-0"
                    >
                      <X className="size-4" />
                    </Button>
                  </div>
                </Card>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="detected-number" className="text-sm">
                      Song Number *
                    </Label>
                    <Input
                      id="detected-number"
                      value={detectedFileSongData.number}
                      onChange={(e) =>
                        setDetectedFileSongData({
                          ...detectedFileSongData,
                          number: e.target.value,
                        })
                      }
                      placeholder="e.g., 001"
                      required
                      className="text-sm"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="detected-category" className="text-sm">
                      Category *
                    </Label>
                    <Select
                      value={detectedFileSongData.category}
                      onValueChange={(value: "hymnal" | "local") =>
                        setDetectedFileSongData({
                          ...detectedFileSongData,
                          category: value,
                        })
                      }
                    >
                      <SelectTrigger className="text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="hymnal" className="text-sm">
                          Hymnal (ውዳሴ)
                        </SelectItem>
                        <SelectItem value="local" className="text-sm">
                          Local Song (ሀገርኛ)
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="detected-titleAmharic" className="text-sm">
                    Amharic Title *
                  </Label>
                  <Input
                    id="detected-titleAmharic"
                    value={detectedFileSongData.titleAmharic}
                    onChange={(e) =>
                      setDetectedFileSongData({
                        ...detectedFileSongData,
                        titleAmharic: e.target.value,
                      })
                    }
                    placeholder="የአማርኛ ርዕስ"
                    required
                    className="text-sm"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="detected-titleEnglish" className="text-sm">
                    English Title *
                  </Label>
                  <Input
                    id="detected-titleEnglish"
                    value={detectedFileSongData.titleEnglish}
                    onChange={(e) =>
                      setDetectedFileSongData({
                        ...detectedFileSongData,
                        titleEnglish: e.target.value,
                      })
                    }
                    placeholder="English Title"
                    required
                    className="text-sm"
                  />
                </div>

                {detectedSlides.length > 0 && (
                  <div className="space-y-2">
                    <Label className="text-sm">
                      Extracted Slides ({detectedSlides.length})
                    </Label>
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                      {detectedSlides.map((slide) => (
                        <Card key={slide.slideNumber} className="p-2">
                          <Label className="text-xs text-gray-500 mb-1 block">
                            Slide {slide.slideNumber}
                          </Label>
                          <Textarea
                            value={slide.content}
                            onChange={(e) =>
                              updateDetectedSlideContent(
                                slide.slideNumber,
                                e.target.value,
                              )
                            }
                            rows={3}
                            className="font-mono text-xs"
                          />
                        </Card>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-3 border-t">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={cancelDetectedFile}
                    className="text-sm"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    className="text-sm bg-[#865014] text-white hover:bg-[#6b4010]"
                  >
                    <Plus className="size-4 mr-2" />
                    Add Song ({detectedSlides.length} slides)
                  </Button>
                </div>
              </form>
            )}
          </TabsContent>

          {/* Add from File Tab */}
          <TabsContent value="add-from-file" className="space-y-4">
            <Alert className="text-sm">
              <Upload className="size-4" />
              <AlertDescription>
                Upload a PPT, PPTX, or PDF file and extract slides.
              </AlertDescription>
            </Alert>

            {!uploadedFile ? (
              <div
                className="border-2 border-dashed rounded-lg p-6 md:p-8 text-center cursor-pointer hover:border-[#E0AE3F] hover:bg-[#F6EBD8]/30 transition-colors"
                style={{ borderColor: "#865014" }}
                onClick={() =>
                  document.getElementById("fileUploadAuto")?.click()
                }
              >
                <Upload className="size-10 md:size-12 mx-auto mb-3 text-[#865014]" />
                <h3 className="text-base md:text-lg mb-1 text-[#865014] font-medium">
                  Upload Song File
                </h3>
                <p className="text-xs md:text-sm text-gray-600 mb-3">
                  Click to select or drag and drop
                  <br />
                  Supported: PDF, PPT, PPTX
                </p>
                <Button
                  type="button"
                  size="sm"
                  className="bg-[#865014] text-white hover:bg-[#6b4010]"
                  onClick={() =>
                    document.getElementById("fileUploadAuto")?.click()
                  }
                >
                  <Upload className="size-4 mr-2" />
                  Select File
                </Button>
                <Input
                  id="fileUploadAuto"
                  type="file"
                  accept=".pdf,.ppt,.pptx"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>
            ) : (
              <form onSubmit={handleSubmitFromFile} className="space-y-4">
                <Card className="p-3 border-l-4 border-[#E0AE3F] bg-[#F6EBD8]">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {isProcessing ? (
                        <Loader2 className="size-6 animate-spin text-[#865014]" />
                      ) : (
                        <CheckCircle className="size-6 text-[#865014]" />
                      )}
                      <div>
                        <p className="font-medium text-[#865014] text-sm">
                          {uploadedFile.name}
                        </p>
                        <p className="text-xs text-gray-600">
                          {isProcessing
                            ? "Processing file..."
                            : `${extractedSlides.length} slides • ${Math.round(uploadedFile.size / 1024)} KB`}
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleRemoveFile}
                      disabled={isProcessing}
                      className="h-8 w-8 p-0"
                    >
                      <X className="size-4" />
                    </Button>
                  </div>
                </Card>

                {!isProcessing && (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <Label htmlFor="file-number" className="text-sm">
                          Song Number *
                        </Label>
                        <Input
                          id="file-number"
                          value={fileSongData.number}
                          onChange={(e) =>
                            setFileSongData({
                              ...fileSongData,
                              number: e.target.value,
                            })
                          }
                          placeholder="e.g., 001"
                          required
                          className="text-sm"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="file-category" className="text-sm">
                          Category *
                        </Label>
                        <Select
                          value={fileSongData.category}
                          onValueChange={(value: "hymnal" | "local") =>
                            setFileSongData({
                              ...fileSongData,
                              category: value,
                            })
                          }
                        >
                          <SelectTrigger className="text-sm">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="hymnal" className="text-sm">
                              Hymnal (ውዳሴ)
                            </SelectItem>
                            <SelectItem value="local" className="text-sm">
                              Local Song (ሀገርኛ)
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="file-titleAmharic" className="text-sm">
                        Amharic Title *
                      </Label>
                      <Input
                        id="file-titleAmharic"
                        value={fileSongData.titleAmharic}
                        onChange={(e) =>
                          setFileSongData({
                            ...fileSongData,
                            titleAmharic: e.target.value,
                          })
                        }
                        placeholder="የአማርኛ ርዕስ"
                        required
                        className="text-sm"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="file-titleEnglish" className="text-sm">
                        English Title *
                      </Label>
                      <Input
                        id="file-titleEnglish"
                        value={fileSongData.titleEnglish}
                        onChange={(e) =>
                          setFileSongData({
                            ...fileSongData,
                            titleEnglish: e.target.value,
                          })
                        }
                        placeholder="English Title"
                        required
                        className="text-sm"
                      />
                    </div>

                    {extractedSlides.length > 0 && (
                      <div className="space-y-2">
                        <Label className="text-sm">
                          Extracted Slides ({extractedSlides.length})
                        </Label>
                        <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                          {extractedSlides.map((slide) => (
                            <Card key={slide.slideNumber} className="p-2">
                              <Label className="text-xs text-gray-500 mb-1 block">
                                Slide {slide.slideNumber}
                              </Label>
                              <Textarea
                                value={slide.content}
                                onChange={(e) =>
                                  updateSlideContent(
                                    slide.slideNumber,
                                    e.target.value,
                                  )
                                }
                                rows={3}
                                className="font-mono text-xs"
                              />
                            </Card>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex justify-end gap-2 pt-3 border-t">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleRemoveFile}
                        className="text-sm"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        size="sm"
                        className="text-sm bg-[#865014] text-white hover:bg-[#6b4010]"
                      >
                        <Plus className="size-4 mr-2" />
                        Add Song ({extractedSlides.length} slides)
                      </Button>
                    </div>
                  </>
                )}
              </form>
            )}
          </TabsContent>

          {/* Add Manually Tab */}
          <TabsContent value="add-manually">
            <form onSubmit={handleManualSubmit} className="space-y-4">
              <Alert className="text-sm">
                <FileText className="size-4" />
                <AlertDescription>
                  Manually enter all song details and lyrics.
                </AlertDescription>
              </Alert>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="manual-number" className="text-sm">
                    Song Number *
                  </Label>
                  <Input
                    id="manual-number"
                    value={manualSong.number}
                    onChange={(e) =>
                      setManualSong({ ...manualSong, number: e.target.value })
                    }
                    placeholder="e.g., 001"
                    required
                    className="text-sm"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="manual-category" className="text-sm">
                    Category *
                  </Label>
                  <Select
                    value={manualSong.category}
                    onValueChange={(value: "hymnal" | "local") =>
                      setManualSong({ ...manualSong, category: value })
                    }
                  >
                    <SelectTrigger className="text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="hymnal" className="text-sm">
                        Hymnal (ውዳሴ)
                      </SelectItem>
                      <SelectItem value="local" className="text-sm">
                        Local Song (ሀገርኛ)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="manual-titleAmharic" className="text-sm">
                  Amharic Title *
                </Label>
                <Input
                  id="manual-titleAmharic"
                  value={manualSong.titleAmharic}
                  onChange={(e) =>
                    setManualSong({
                      ...manualSong,
                      titleAmharic: e.target.value,
                    })
                  }
                  placeholder="የአማርኛ ርዕስ"
                  required
                  className="text-sm"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="manual-titleEnglish" className="text-sm">
                  English Title *
                </Label>
                <Input
                  id="manual-titleEnglish"
                  value={manualSong.titleEnglish}
                  onChange={(e) =>
                    setManualSong({
                      ...manualSong,
                      titleEnglish: e.target.value,
                    })
                  }
                  placeholder="English Title"
                  required
                  className="text-sm"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="manual-lyrics" className="text-sm">
                  Song Lyrics *
                  <span className="text-xs text-gray-500 ml-2">
                    (Separate slides with double line breaks)
                  </span>
                </Label>
                <Textarea
                  id="manual-lyrics"
                  value={manualSong.lyrics}
                  onChange={(e) =>
                    setManualSong({ ...manualSong, lyrics: e.target.value })
                  }
                  placeholder="Enter first slide here...\n\nPress Enter twice for new slide\n\nEach section becomes a slide"
                  rows={10}
                  required
                  className="font-mono text-sm"
                />
                <p className="text-xs text-gray-500 mt-1">
                  💡 Tip: Add a blank line between verses to create separate
                  slides
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onClose}
                  className="text-sm"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  className="text-sm bg-[#865014] text-white hover:bg-[#6b4010]"
                >
                  <Plus className="size-4 mr-2" />
                  Add Song
                </Button>
              </div>
            </form>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="space-y-6">
            {/* Main Presentation Background */}
            <div>
              <Label className="text-sm font-medium mb-2 block">
                Presentation Background Color
              </Label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {backgroundPresets.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => onBackgroundChange(preset.value)}
                    className={`p-3 rounded-lg border transition-all text-xs ${
                      background === preset.value
                        ? "ring-2 ring-[#E0AE3F] border-[#865014]"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                    style={{
                      backgroundColor: preset.value,
                    }}
                  >
                    <span className="text-white font-medium drop-shadow-lg">
                      {preset.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <Label htmlFor="customColor" className="text-sm">
                Custom Background Color
              </Label>
              <div className="flex gap-2 mt-1">
                <Input
                  id="customColor"
                  type="color"
                  value={background}
                  onChange={(e) => onBackgroundChange(e.target.value)}
                  className="w-12 h-10"
                />
                <Input
                  type="text"
                  value={background}
                  onChange={(e) => onBackgroundChange(e.target.value)}
                  placeholder="#1a1a2e"
                  className="flex-1 text-sm"
                />
              </div>
            </div>

            {/* Extended Screen Background Image Section */}
            <div className="space-y-4 pt-4 border-t">
              <div>
                <Label className="text-sm font-medium block">
                  Extended Screen Background
                </Label>
                <p className="text-xs text-gray-500 mt-1">
                  This image appears on the extended screen when no song is
                  displayed
                </p>
              </div>

              <div className="space-y-3">
                {/* Background Image Upload Area */}
                {!extendedScreenBackground ? (
                  <div
                    className="border-2 border-dashed rounded-lg p-4 text-center cursor-pointer hover:border-[#E0AE3F] hover:bg-[#F6EBD8]/30 transition-colors"
                    style={{ borderColor: "#865014" }}
                    onClick={() =>
                      document.getElementById("backgroundImageUpload")?.click()
                    }
                  >
                    <ImageIcon className="size-8 mx-auto mb-2 text-[#865014]" />
                    <h3 className="text-sm mb-1 text-[#865014] font-medium">
                      Upload Background Image
                    </h3>
                    <p className="text-xs text-gray-600">
                      Click to select an image
                      <br />
                      Recommended: 1920x1080 landscape
                    </p>
                    <Button
                      type="button"
                      disabled={isUploadingBackground}
                      size="sm"
                      className="mt-2 bg-[#865014] text-white hover:bg-[#6b4010] text-xs"
                    >
                      {isUploadingBackground ? (
                        <>
                          <Loader2 className="size-3 mr-2 animate-spin" />
                          Uploading...
                        </>
                      ) : (
                        <>
                          <Upload className="size-3 mr-2" />
                          Select Image
                        </>
                      )}
                    </Button>
                    <Input
                      id="backgroundImageUpload"
                      type="file"
                      accept="image/*"
                      onChange={handleBackgroundImageUpload}
                      className="hidden"
                    />
                  </div>
                ) : (
                  <Card className="p-3 border-l-4 border-[#E0AE3F] bg-[#F6EBD8]">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="size-5 text-[#865014]" />
                        <div>
                          <p className="font-medium text-[#865014] text-sm">
                            Background Image Set
                          </p>
                          <p className="text-xs text-gray-600">
                            Displayed on extended screen when idle
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={removeBackgroundImage}
                        className="h-8 w-8 p-0"
                        title="Remove background image"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>

                    {/* Preview */}
                    <div>
                      <Label className="text-xs mb-1 block">Preview</Label>
                      <div
                        className="h-32 rounded-lg overflow-hidden border border-gray-300"
                        style={{
                          backgroundImage: `url(${extendedScreenBackground})`,
                          backgroundSize: "cover",
                          backgroundPosition: "center",
                        }}
                      >
                        <div className="w-full h-full bg-black/40 flex items-center justify-center">
                          <span className="text-white text-sm font-medium">
                            Extended Screen
                          </span>
                        </div>
                      </div>
                      <div className="flex justify-end gap-2 mt-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            document
                              .getElementById("backgroundImageReplace")
                              ?.click()
                          }
                          className="text-xs"
                        >
                          Replace
                        </Button>
                        <Input
                          id="backgroundImageReplace"
                          type="file"
                          accept="image/*"
                          onChange={handleBackgroundImageUpload}
                          className="hidden"
                        />
                      </div>
                    </div>
                  </Card>
                )}

                {/* Default Background Options */}
                <div>
                  <Label className="text-xs mb-2 block">Or use a preset:</Label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => handleExtendedPresetSelect("")}
                      className={`p-2 rounded border transition-colors text-center ${
                        !extendedScreenBackground
                          ? "border-[#865014] ring-1 ring-[#865014]"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <div className="h-12 rounded mb-1 bg-gradient-to-br from-gray-800 to-black"></div>
                      <span className="text-xs">Default Black</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleExtendedPresetSelect(
                          "linear-gradient(135deg, #865014 0%, #E0AE3F 100%)",
                        )
                      }
                      className={`p-2 rounded border transition-colors text-center ${
                        extendedScreenBackground ===
                        "linear-gradient(135deg, #865014 0%, #E0AE3F 100%)"
                          ? "border-[#865014] ring-1 ring-[#865014]"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <div
                        className="h-12 rounded mb-1"
                        style={{
                          background:
                            "linear-gradient(135deg, #865014 0%, #E0AE3F 100%)",
                        }}
                      ></div>
                      <span className="text-xs">Church Gradient</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleExtendedPresetSelect(
                          "linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)",
                        )
                      }
                      className={`p-2 rounded border transition-colors text-center ${
                        extendedScreenBackground ===
                        "linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)"
                          ? "border-[#865014] ring-1 ring-[#865014]"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <div
                        className="h-12 rounded mb-1"
                        style={{
                          background:
                            "linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)",
                        }}
                      ></div>
                      <span className="text-xs">Blue Gradient</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Preview Section */}
            <div className="bg-gray-50 p-3 rounded-lg border">
              <h4 className="text-sm font-medium mb-2">Presentation Preview</h4>
              <div
                className="h-20 rounded flex items-center justify-center text-white text-sm md:text-base font-medium shadow-inner"
                style={{ backgroundColor: background }}
              >
                Sample Text / ናሙና ፅሁፍ
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
