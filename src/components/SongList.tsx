import { useState } from "react";
import { Song } from "../types";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { Search, Edit, Trash2, Music } from "lucide-react";

interface SongListProps {
  songs: Song[];
  onSelectSong: (song: Song) => void;
  isAdmin: boolean;
  onEditSong: (song: Song) => void;
  onDeleteSong: (id: number) => void;
}

export function SongList({
  songs,
  onSelectSong,
  isAdmin,
  onEditSong,
  onDeleteSong,
}: SongListProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredSongs = songs.filter((song) => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;

    return (
      song.number.toString().includes(query) ||
      song.titleAmharic.toLowerCase().includes(query) ||
      song.titleEnglish.toLowerCase().includes(query)
    );
  });

  // Sort songs by number
  const sortedSongs = [...filteredSongs].sort((a, b) => {
    return parseInt(a.number) - parseInt(b.number);
  });

  // Determine badge color based on category
  const getBadgeStyle = (category: "hymnal" | "local") => {
    if (category === "hymnal") {
      return { backgroundColor: "#F6EBD8", color: "#865014" };
    }
    return { backgroundColor: "#E0AE3F20", color: "#E0AE3F" };
  };

  const handleDelete = (e: React.MouseEvent, song: Song) => {
    e.stopPropagation();
    if (confirm(`Are you sure you want to delete "${song.titleEnglish}"?`)) {
      onDeleteSong(song.id);
    }
  };

  const handleEdit = (e: React.MouseEvent, song: Song) => {
    e.stopPropagation();
    onEditSong(song);
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Search Bar */}
      <div className="mb-4 relative flex-shrink-0">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 size-4 text-gray-400" />
        <Input
          type="text"
          placeholder="Search by number, Amharic or English title..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 pr-20 text-sm md:text-base"
        />
        {searchQuery && (
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
            <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
              {filteredSongs.length} found
            </span>
          </div>
        )}
      </div>

      {/* Song List */}
      <div className="flex-1 overflow-y-auto pr-2">
        {sortedSongs.length === 0 ? (
          <div className="text-center py-8 md:py-12 text-gray-500">
            <Music className="size-12 md:size-16 mx-auto mb-4 text-gray-300" />
            <p className="text-base md:text-lg">No songs found</p>
            <p className="text-xs md:text-sm mt-1">ምንም መዝሙር አልተገኘም</p>
            {searchQuery && (
              <p className="text-xs md:text-sm mt-2">
                Try a different search term
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-2 md:space-y-3">
            {sortedSongs.map((song) => (
              <div
                key={song.id}
                className="border border-gray-200 rounded-lg p-3 md:p-4 hover:border-[#E0AE3F] hover:bg-amber-50/50 transition-all duration-200 cursor-pointer group shadow-sm hover:shadow-md"
                onClick={() => onSelectSong(song)}
              >
                <div className="flex justify-between items-start gap-2 md:gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1 md:gap-2 mb-1 md:mb-2 flex-wrap">
                      <span
                        className="px-2 py-0.5 rounded-full text-xs font-medium border"
                        style={getBadgeStyle(song.category)}
                      >
                        #{song.number}
                      </span>
                      <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded hidden md:inline">
                        {song.lyrics.length} slide
                        {song.lyrics.length !== 1 ? "s" : ""}
                      </span>
                    </div>
                    <h3 className="text-gray-900 font-medium mb-1 group-hover:text-[#865014] transition-colors text-sm md:text-base truncate">
                      {song.titleAmharic}
                    </h3>
                    <p className="text-gray-600 text-xs md:text-sm truncate">
                      {song.titleEnglish}
                    </p>
                    <p className="text-xs text-gray-400 mt-1 md:mt-2">
                      {song.lyrics.length} slides
                    </p>
                  </div>

                  {isAdmin && (
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => handleEdit(e, song)}
                        className="hover:bg-[#F6EBD8] hover:text-[#865014] h-8 w-8 p-0"
                        title="Edit song"
                      >
                        <Edit className="size-3 md:size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => handleDelete(e, song)}
                        className="hover:bg-red-50 hover:text-red-600 h-8 w-8 p-0"
                        title="Delete song"
                      >
                        <Trash2 className="size-3 md:size-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="pt-3 md:pt-4 mt-3 md:mt-4 border-t flex-shrink-0">
        <div className="flex justify-between text-xs md:text-sm text-gray-500">
          <span>Total: {songs.length}</span>
          <span>Showing: {sortedSongs.length}</span>
        </div>
      </div>
    </div>
  );
}
