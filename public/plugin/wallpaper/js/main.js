// load all files in directory data/ and set filenames to json format

let files = [];
let fileNames = [];
let fileNamesJson = {};

const socket = io();

function file_reload() {
    fetch("/api/wallpapers")
        .then(response => response.json())
        .then(data => {
            files = data;
            // Clear arrays/objects before refilling
            fileNames = [];
            fileNamesJson = {};
            
            for (let i = 0; i < files.length; i++) {
                fileNames.push(files[i]);
                fileNamesJson[files[i]] = files[i];
            }
            // IMPORTANT: Call setWallpaper() HERE, inside .then(), 
            // after the data has arrived from the server.
            setWallpaper(); 
        })
        .catch(error => console.error("Error fetching wallpapers:", error));
}

// set wallpaper to div
function setWallpaper() {
    let html = "";
    // Iterate using the array length, not the object (which has no length property)
    for (let i = 0; i < fileNames.length; i++) {
        // Use the array index
        html += `<div class="file_item" style="background-image: url('/plugin/wallpaper/data/${fileNames[i]}');background-size: cover;" onclick="setWallpaperurl(${i})"><div class="file_name"> wallpaper ${i+1}</div></div>`;
    }
    
    // Update the HTML element
    const container = document.getElementById("file_container");
    if (container) {
        container.innerHTML = html;
    }
}

file_reload();

// wallpaper selected url
function setWallpaperurl(index) {
    const url = `/plugin/wallpaper/data/${fileNames[index]}`;

    // make selected file_item have full opacity and the rest have 0.5 opacity
    const fileItems = document.getElementsByClassName("file_item");
    for (let i = 0; i < fileItems.length; i++) {
        if (i === index) {
            fileItems[i].style.opacity = "1";
        } else {
            fileItems[i].style.opacity = "0.5";
        }
    }
    sendData(url);
    //console.log("Selected wallpaper URL:", url);
    //document.body.style.backgroundImage = `url(${url})`;
}

function sendData(data) {

    socket.emit("sendWallpaper", {type:"wallpaper", data:data});
}
// removed setWallpaper() from here because it must wait for fetch to complete 

// add wallpaper from file input and upload to server /data/ and then reload wallpapers
// Guard DOM lookups so this script can be loaded on pages that don't include the elements
const add_btn = document.getElementById("add_btn");
const fileInput = document.getElementById("wallpaper_input");

if (add_btn && fileInput) {
    console.log('clicked both')
    add_btn.addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', () => {
        const file = fileInput.files[0];
        if (!file) {
            console.warn('No file selected for wallpaper upload.');
            return;
        }

        const formData = new FormData();
        formData.append("wallpaper", file);

        fetch("/api/upload_wallpaper", {
            method: "POST",
            body: formData
        })
        .then(response => response.json())
        .then(data => {
            console.log("Upload successful:", data);
            file_reload(); // Reload wallpapers after successful upload
        })
        .catch(error => console.error("Error uploading wallpaper:", error));
    });

} else {
    // Elements not present on this page — don't attach handlers to avoid runtime errors
    // Helpful for pages that include this script but not the wallpaper UI
    // console.debug statements kept out of hot paths, but verbose message helps during development
    if (!add_btn) console.debug('Wallpaper: add button (#add_wallpaper) not found.');
    if (!fileInput) console.debug('Wallpaper: file input (#wallpaper_input) not found.');
}

