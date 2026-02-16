export interface Song {
  id: number;
  number: string;
  category: 'hymnal' | 'local';
  titleAmharic: string;
  titleEnglish: string;
  lyrics: string[];
  background?: string;
  metadata?: {
    creator?: string;
    uploader?: string;
    updatedDate?: string;
    sourceFile?: string; // For tracking uploaded PDF/PPT files
    fileType?: 'manual' | 'pdf' | 'ppt';
  };
}

export interface User {
  id: string;
  name: string;
  role: 'admin' | 'user';
}