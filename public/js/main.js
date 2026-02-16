const bible_plugin=document.getElementById("bible_plugin");
const lyric_plugin=document.getElementById("lyric_plugin");
const wallpaper_plugin=document.getElementById("wallpaper_plugin");

// set onlckick listeners
bible_plugin.onclick=function(){
    // load bible plugin
    // check if device screen width is less than 600px, if so, load mobile version of the plugin
    if(window.innerWidth<=768){
        window.location.href="plugin/bible/mobile_view/index.html";
        return;
    }
    else{
        window.location.href="plugin/bible/index.html";
    }
};
lyric_plugin.onclick=function(){
    // load lyric plugin
    const isLocalDev = window.location.hostname === "localhost";
    const devLyricUrl = `${window.location.protocol}//${window.location.hostname}:3000/`;
    const buildLyricUrl = "/plugin/lyric/build/index.html";
    window.location.href = isLocalDev ? devLyricUrl : buildLyricUrl;
}
wallpaper_plugin.onclick=function(){
    // load wallpaper plugin
    window.location.href="/plugin/wallpaper/index.html";
}