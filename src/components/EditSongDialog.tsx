import { useState } from 'react';
import { Song } from '../types';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import { X, Save, Music, AlertCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Alert, AlertDescription } from './ui/alert';

interface EditSongDialogProps {
  song: Song;
  onClose: () => void;
  onSave: (updatedSong: Partial<Song>) => void;
}

export function EditSongDialog({ song, onClose, onSave }: EditSongDialogProps) {
  const [formData, setFormData] = useState({
    number: song.number,
    category: song.category,
    titleAmharic: song.titleAmharic,
    titleEnglish: song.titleEnglish,
    lyrics: song.lyrics.join('\n\n'),
  });
  const [error, setError] = useState<string>('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    // Validation
    if (!formData.number.trim()) {
      setError('Song number is required');
      return;
    }
    
    if (!formData.titleAmharic.trim()) {
      setError('Amharic title is required');
      return;
    }
    
    if (!formData.titleEnglish.trim()) {
      setError('English title is required');
      return;
    }
    
    if (!formData.lyrics.trim()) {
      setError('Lyrics are required');
      return;
    }

    const lyricsArray = formData.lyrics
      .split('\n\n')
      .map(slide => slide.trim())
      .filter(slide => slide.length > 0);

    if (lyricsArray.length === 0) {
      setError('Please enter lyrics for the song');
      return;
    }

    onSave({
      number: formData.number.trim(),
      category: formData.category,
      titleAmharic: formData.titleAmharic.trim(),
      titleEnglish: formData.titleEnglish.trim(),
      lyrics: lyricsArray,
    });
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Music className="size-5" />
            Edit Song
          </DialogTitle>
          <DialogDescription>
            Update song details and lyrics. Changes will be saved immediately.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle className="size-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="edit-number" className="mb-2 block">
                Song Number *
              </Label>
              <Input
                id="edit-number"
                value={formData.number}
                onChange={(e) => setFormData({ ...formData, number: e.target.value })}
                placeholder="e.g., 001"
                required
                className="w-full"
              />
            </div>

            <div>
              <Label htmlFor="edit-category" className="mb-2 block">
                Category *
              </Label>
              <Select
                value={formData.category}
                onValueChange={(value: 'hymnal' | 'local') =>
                  setFormData({ ...formData, category: value })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="hymnal">Hymnal (ውዳሴ)</SelectItem>
                  <SelectItem value="local">Local Song (ሀገርኛ)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="edit-titleAmharic" className="mb-2 block">
              Amharic Title *
            </Label>
            <Input
              id="edit-titleAmharic"
              value={formData.titleAmharic}
              onChange={(e) => setFormData({ ...formData, titleAmharic: e.target.value })}
              placeholder="የአማርኛ ርዕስ"
              required
            />
          </div>

          <div>
            <Label htmlFor="edit-titleEnglish" className="mb-2 block">
              English Title *
            </Label>
            <Input
              id="edit-titleEnglish"
              value={formData.titleEnglish}
              onChange={(e) => setFormData({ ...formData, titleEnglish: e.target.value })}
              placeholder="English Title"
              required
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <Label htmlFor="edit-lyrics">
                Song Lyrics *
              </Label>
              <span className="text-xs text-gray-500">
                {formData.lyrics.split('\n\n').filter(s => s.trim()).length} slides
              </span>
            </div>
            <Textarea
              id="edit-lyrics"
              value={formData.lyrics}
              onChange={(e) => setFormData({ ...formData, lyrics: e.target.value })}
              rows={12}
              required
              className="font-mono text-sm"
              placeholder="Enter first slide here...

Press Enter twice to create a new slide

Each section separated by blank lines becomes a slide"
            />
            <div className="flex items-center gap-2 text-xs text-gray-500 mt-2">
              <AlertCircle className="size-3" />
              <span>Separate slides with double line breaks (blank lines)</span>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="min-w-[100px]"
            >
              <X className="size-4 mr-2" />
              Cancel
            </Button>
            <Button
              type="submit"
              style={{ backgroundColor: '#865014', color: 'white' }}
              className="min-w-[100px] hover:opacity-90"
            >
              <Save className="size-4 mr-2" />
              Save Changes
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}