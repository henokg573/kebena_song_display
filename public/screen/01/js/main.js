const socket = io();
let currentMode = null;
let lastBibleData = null;
let currentSong = null;
let currentSongSlide = 0;

socket.on("receiveData", (data) => {
  if (!data || Object.keys(data).length === 0) {
    return;
  }
  lastBibleData = data;
  show_bible_data(data);
});

socket.on("songEvent", (message) => {
  if (!message || !message.type) return;

  switch (message.type) {
    case "song_state":
      currentSong = message.data?.song || null;
      currentSongSlide = message.data?.currentSlide ?? 0;
      if (currentSong) {
        currentMode = "song";
        show_song_data();
      }
      break;
    case "select_song":
      currentSong = message.data?.song || null;
      currentSongSlide = message.data?.slideIndex ?? 0;
      currentMode = currentSong ? "song" : null;
      show_song_data();
      break;
    case "change_slide":
      if (!currentSong) return;
      currentSongSlide = message.data?.slideIndex ?? currentSongSlide;
      currentMode = "song";
      show_song_data();
      break;
    case "clear_song":
      if (currentMode === "song") {
        currentSong = null;
        currentSongSlide = 0;
        currentMode = null;
        if (lastBibleData && lastBibleData.button_status == 1) {
          show_bible_data(lastBibleData);
        } else {
          hide_display();
        }
      }
      break;
  }
});

//declare objects
const bible_verse_text=document.getElementById('bible_verse_text');
const bible_verse_number=document.getElementById('bible_verse_number');
const bible_present_container=document.getElementById('bible_present');

function hide_display() {
  bible_present_container.style='display:none';
}

function show_bible_data(data)
{
  if (data['button_status'] == 1) {
    currentMode = "bible";
    bible_present_container.style='display:flex';
    bible_verse_text.textContent=data['selected_verse_text'];
    var chapterint=parseInt(data['chapter_number'])+1;
    var address=`${data['book_name']} ${chapterint}፥${data['selected_number']+1} `;
    bible_verse_number.textContent=address;
  }
  else if (currentMode === "bible") {
    hide_display();
  }
}

function show_song_data() {
  if (!currentSong) {
    hide_display();
    return;
  }
  bible_present_container.style='display:flex';
  bible_verse_text.textContent = currentSong.lyrics?.[currentSongSlide] || "";
  const title = currentSong.titleEnglish || currentSong.titleAmharic || "Song";
  const total = currentSong.lyrics?.length || 0;
  bible_verse_number.textContent = `${title} ${currentSongSlide + 1}/${total}`;
}

// recieve wallpaper data
socket.on("receiveWallpaper", (data) => {
    //const box = document.getElementById("messageBox");
    if (!data || Object.keys(data).length === 0) {
      //box.textContent = "No data yet.";
      return;
    }
    //console.log("Data received: on Show", data);
    // show data on view
    show_wallpaper_data(data);
    //console.log("book :"+data['book_name']+"/nverse :"+data['selected_verse_text']);
    //renderTable(data);
    });
//declare objects
const wallpaper_present_container=document.getElementById('wallpaper_present');
function show_wallpaper_data(data)
{
  wallpaper_present_container.style='display:flex';
  wallpaper_present_container.style.backgroundImage = `url(${data['data']})`;
  wallpaper_present_container.style.backgroundSize = 'cover';
  wallpaper_present_container.style.backgroundPosition = 'center';
  wallpaper_present_container.style.backgroundRepeat = 'no-repeat';
  wallpaper_present_container.style.backgroundAttachment = 'fixed';
}