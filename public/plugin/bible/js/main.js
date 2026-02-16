var bibleTitle = [];
var bibleTitleshort = [];
let selected_book_index=0;
let selected_chapter_index=0;
let selected_bible_data;
let chapter_data_count=[];
let chapter_data=[];
let final_chapter_data=[];
let final_numbers_data=[];
let selectd_verse=0;
let show_status=0;
let history_holder;
let message_data_holder = [];
// initialize history holder as an array to avoid push on undefined
history_holder = [];
let add_btn_status=0;
// book title list holder (assigned on DOMContentLoaded)
let old_list_holder;
let new_list_holder;
// chapter and verse input (assigned on DOMContentLoaded)
let chapter_input;
let verse_input;
let socket = (typeof io === 'function') ? io() : null;

// mobile redirect
if(window.innerWidth<=768){
    window.location.href="mobile_view/";
}

// get xml file and assign to 
async function getbibletitle(filename){
    let xmlDoc;
    try{
        const response = await fetch(filename);
        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status} for file: ${filename}`);
        }
        const xmlText = await response.text();
        xmlDoc = parseXmlString(xmlText);
        //console.log(xmlDoc);
    }
    catch(error)
    {
        console.error('Failed to load or parse XML data:', error);
    }
    return xmlDoc;
}

// perse xml data
function parseXmlString(xmlString) {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlString, "text/xml");
    
    // Check for XML parsing errors (optional but highly recommended)
    const parseError = xmlDoc.getElementsByTagName("parsererror")[0];
    if (parseError) {
        throw new Error('XML Parsing Error: ' + parseError.textContent);
    }
    
    return xmlDoc;
}
// display book title(default)
async function get_title(filename){
       var xmlData= await getbibletitle(filename);
    //console.log(xmlData);
    if (!xmlData) {
        console.error('get_title: XML data not loaded. Check fetch path or server.');
        return;
    }
    booktitle(xmlData);
    //return xmlData;
}
    const prev_btn=document.getElementById('prev_button');
    const next_btn=document.getElementById('next_button');
    const show_btn=document.getElementById('show_button');
// Defer DOM-dependent initialization to DOMContentLoaded
function init() {
    old_list_holder = document.getElementById('old_book_list');
    new_list_holder = document.getElementById('new_book_list');
    chapter_input = document.getElementById('chapter_input');
    verse_input = document.getElementById('verse_input');

    const bible_type_select = document.getElementById('bible_type_select');
    if (bible_type_select) {
        bible_type_select.addEventListener('change', (e) => {
            const selected_type=e.target;
            const selected_index=selected_type.selectedIndex;
            load_bible_data(selected_index);
        });
    }


    

    // config status
   
    if (prev_btn) {
        prev_btn.addEventListener('click',()=>{
            const load_verse_list=document.getElementById('bible_versus_list');
            if(selectd_verse>0){
                loadverse(selectd_verse-1,"chapter");
                const selected_verse_element=load_verse_list.getElementsByTagName('ul')[0].getElementsByTagName('li')[selectd_verse];
                selected_verse_element.scrollIntoView({behavior: "smooth", block: "center"});
            }
        });
    }

    if (next_btn) {
        next_btn.addEventListener('click',()=>{
            const load_verse_list=document.getElementById('bible_versus_list');
            if(selectd_verse<chapter_data.length-1){
                loadverse(selectd_verse+1,"chapter");
                const selected_verse_element=load_verse_list.getElementsByTagName('ul')[0].getElementsByTagName('li')[selectd_verse];
                selected_verse_element.scrollIntoView({behavior: "smooth", block: "center"});
            }
        });
    }

    if (show_btn) {
        show_btn.addEventListener('click',()=>{
            if(show_status==0){
                show_status=1;
                show_btn.classList.add('active_btn');
                show_btn.textContent="Hide";
            }
            else{
                show_btn.classList.remove('active_btn');
                show_btn.textContent="Show";
                show_status=0;
            }
            
            var data=current_data(show_status);
            if (socket) {
                send_data_to_screen(data);
                if(show_status==1)
                set_history();
            }
            //console.log(data);
        });
    }

    if (chapter_input) {
        chapter_input.addEventListener('input', (e) => {
            const chapter_number=e.target.value;
            if(chapter_number !=""){
                selectedChapter(selected_book_index,chapter_number-1);
                verse_input.value="";
                verse_input.placeholder=`1 - ${chapter_data.length}`;
                verse_input.max=chapter_data.length;
                verse_input.min=1;
            }
        });
    }

    if (verse_input) {
        verse_input.addEventListener('input', (e) => {
            const verse_number=e.target.value;
            const load_verse_list=document.getElementById('bible_versus_list');
            if(verse_number !=""){
                loadverse(verse_number-1,"chapter");
                const selected_verse_element=load_verse_list.getElementsByTagName('ul')[0].getElementsByTagName('li')[verse_number-1];
                selected_verse_element.scrollIntoView({behavior: "smooth", block: "center"});
            }
        });
    }

    load_bible_data(0);
    get_title('data/book_name_amh.xml');

    // choose old or new testament
    const old_book_title = document.getElementById('old_book_title');
    const new_book_title = document.getElementById('new_book_title');

    // scroll list to old testment list
  
        old_book_title.addEventListener('click', function () {
            console.log('old_book_title clicked');
            // Because bibleTitle/li elements are loaded async, we ensure they exist
            const allBookItems = document.querySelectorAll('.book_list_item ul li');
            if (allBookItems.length > 0) {
                // goto first element of old testament
                allBookItems[0].scrollIntoView({ behavior: 'smooth' });
            }
        });
 

    // scroll list to new testment list
        new_book_title.addEventListener('click', function () {
            const allBookItems = document.querySelectorAll('.book_list_item ul li');
            if (allBookItems.length >= 40) {
                // goto first element of new testament (index 39)
                allBookItems[39].scrollIntoView({ behavior: 'smooth' });
            }
        });
    
}

document.addEventListener('DOMContentLoaded', init);
function booktitle(xmlData){
    if (!xmlData) {
        console.error('booktitle: xmlData is undefined');
        return;
    }

    old_list_holder.innerHTML="";
    new_list_holder.innerHTML="";
    const books = xmlData.getElementsByTagName('book');
    const bookData = [];
    const shortBookData = [];
    for (let book of books) {
        // Use querySelector to find a child element named 'L'
        const titleElement = book.querySelector('L');
        const shortTitleElement = book.querySelector('S');
        // Use optional chaining (?.) and default value for safety
        const title = titleElement?.textContent || 'No Title Found';
        const shortTitle = shortTitleElement?.textContent || 'No Short Title';
        //html += `<li>${title.trim()}</li>`;
        bookData.push(title.trim());
        shortBookData.push(shortTitle.trim());
    }
    bibleTitleshort=shortBookData;
    bibleTitle=bookData;
    //console.log(bibleTitle);
    // Display the titles in the respective list holders
    let htmlOld = '<ul>';
    let htmlNew = '<ul>';
    for(let i=0;i<bibleTitle.length;i++){
        if(i<39){
            htmlOld += `<li onclick="loadBook('${i}')"><div>${bibleTitle[i]}</div></li>`;
        }
        else{
            htmlNew += `<li onclick="loadBook('${i}')"><div>${bibleTitle[i]}</div></li>`;
        }
    }
    old_list_holder.innerHTML = htmlOld + '</ul>';
    new_list_holder.innerHTML = htmlNew + '</ul>';

}

// load book when clicked
function loadBook(bookIndex){
    //console.log("Loading book index: " + bookIndex);
    if (!selected_bible_data) {
        console.error('loadBook: selected_bible_data is not loaded');
        return;
    }
    // add list_item_active class to selected book
    const allBookItems = document.querySelectorAll('.book_list_item ul li');
    allBookItems.forEach((item, index) => {
        if(index == bookIndex){
            item.classList.add('list_item_active');
        }else{
            item.classList.remove('list_item_active');
        }
    });

    // list book contain chapter
    const books = selected_bible_data.getElementsByTagName('book');
    const chapterData=[];
    for(var i=0;i<books.length;i++)
    {
        const bookElement=books[i];
        const chapters=bookElement.getElementsByTagName('chapter');
        chapterData.push(chapters.length);
    }
    chapter_data_count=chapterData;

    //console.log(chapterData[bookIndex]);
    //set chapter input max value
    chapter_input.max=chapterData[bookIndex];
    chapter_input.min=1;
    // set chapter input placeholder text
    chapter_input.value="";
    chapter_input.placeholder=`1 - ${chapterData[bookIndex]}`;
    verse_input.value="";
    verse_input.placeholder=`Select chapter first`;
    // load first chapter of the selected book
    selectedChapter(bookIndex,0);
}

// (bible type select initialized in init())

async function load_bible_data(type)
{
    let bible_data_holder;
    switch(type)
    {
        case 0:
            bible_data_holder= await getbibletitle('data/amh/AmharicBible.xml');
            console.log(bible_data_holder);
            break;
        case 1:
            bible_data_holder= await getbibletitle('data/amh/AmharicNASVBible.xml');
            console.log(bible_data_holder);
            break;
        case 2:
            bible_data_holder= await getbibletitle('data/amh/AmharicNSTBible.xml');
            console.log(bible_data_holder);
            break;
    }
    selected_bible_data=bible_data_holder;
    selectedChapter(selected_book_index,selected_chapter_index);
}

// select book name

function selectedChapter(book_index,chapter_index)
{
    if (!selected_bible_data) {
        console.error('selectedChapter: selected_bible_data is not loaded');
        return;
    }
    const books = selected_bible_data.getElementsByTagName('book');
    if (!books || books.length <= book_index) {
        console.error('selectedChapter: book index out of range', book_index);
        return;
    }
    let selected_book = books[book_index];
    const chapter = selected_book.getElementsByTagName('chapter');
    if (!chapter || chapter.length <= chapter_index) {
        console.error('selectedChapter: chapter index out of range', chapter_index);
        return;
    }
    let selected_chapter = chapter[chapter_index];
    const verses = selected_chapter.getElementsByTagName('verse');
    const verseData=[];
    for(let verse of verses)
    {
        verseData.push(verse.textContent.trim());
    }
    
    chapter_data=verseData;
    selected_book_index=book_index;
    selected_chapter_index=chapter_index;
    diplaySelectedChapter(book_index,chapter_index,verseData);
}
// choose old or new testament
// (Moved to init function)


// display the whole chapter
function diplaySelectedChapter(book,chapter,verseData)
{
    const bibleView=document.getElementById('bible_versus_list');
    const bibleViewTitle=document.getElementById('bible_selected_chapter');
    bibleView.innerHTML="";
    bibleViewTitle.innerHTML=`${bibleTitleshort[book]} ${chapter+1}`;
    var html="<ul>";
    var number;
    var ch_final=[];
    var num_final=[];
    for(let i=0;i<verseData.length;i++)
    {
        number=i+1;
        if(verseData[i] !=""){
        html +=`<li onclick="loadverse(${i},'chapter')"><div>${number}</div><div>${verseData[i]}</div></li>`;
        ch_final.push(verseData[i]);
        num_final.push(number);
        }
        else{
            html+=`<li style="display:none"></li>`;
        }
    }
    html+="</ul>";
    
    final_chapter_data=ch_final;
    bibleView.innerHTML=html;
    final_numbers_data=num_final;
    //console.log(num_final);
}

function loadverse(indexv,place)
{
    let data;
    const allVerseItems = document.querySelectorAll('.bible_versus_list ul li');

     allVerseItems.forEach((item, index) => {
        if(index == indexv){
            item.classList.add('active');
        }else{
            item.classList.remove('active');
        }
    });
    selectd_verse=indexv;
    verse_input.value=indexv+1;
    if(show_status==1)
    {
        //console.log('hi');
        data=current_data(show_status);
        if(add_btn_status==1){
            for_quee();
        }
        else{
            send_data_to_screen(data);
            if(place!="history")
            set_history();
        }   
        console.log(history_holder);
    }
}

// (chapter and verse input listeners initialized in init())

// Scale the preview iframe (intrinsic 1920x1080) to fill its parent while preserving aspect ratio
function scalePreviewIframe(){
    const iframe = document.getElementById('preview_iframe');
    const container = document.getElementById('preview_content');
    if(!iframe || !container) return;
    const pw = container.clientWidth;
    const ph = container.clientHeight;
    const intrinsicW = 1920;
    const intrinsicH = 1080;
    const scale = Math.min(pw / intrinsicW, ph / intrinsicH) || 1;
    iframe.style.width = intrinsicW + 'px';
    iframe.style.height = intrinsicH + 'px';
    iframe.style.transformOrigin = '0 0';
    iframe.style.transform = 'scale(' + scale + ')';
    // center the scaled iframe in the container
    const left = (pw - intrinsicW * scale) / 2;
    const top = (ph - intrinsicH * scale) / 2;
    iframe.style.left = left + 'px';
    iframe.style.top = top + 'px';
}

window.addEventListener('resize', scalePreviewIframe);
window.addEventListener('load', scalePreviewIframe);
document.addEventListener('DOMContentLoaded', scalePreviewIframe);
const _previewIframe = document.getElementById('preview_iframe');
if(_previewIframe){
    _previewIframe.addEventListener('load', scalePreviewIframe);
}

// (prev/next/show handlers initialized in init(); current_data remains below)

function current_data(statusm){
    const bookName = (bibleTitleshort && bibleTitleshort[selected_book_index]) || '';
    const verseText = (chapter_data && chapter_data[selectd_verse]) || '';
    return {
        config:'bible_data',
        button_status: typeof statusm === 'undefined' ? 0 : statusm,
        book_name: bookName,
        chapter_number: selected_chapter_index,
        selected_number: selectd_verse,
        selected_verse_text: verseText
    };
}
// get last data and configure all

if (socket) {
    socket.on("receiveData", (data) => {
        show_status = data['button_status'];
        // configure show/hide button
        if (show_status == 1) {
            button_config(0);
        }
        else {
            button_config(1);
        }
    });
}

// button config
function button_config(stat)
{
    if (stat == 0) {
        show_status = 1;
        if (show_btn) {
            show_btn.classList.add('active_btn');
            show_btn.textContent = "Hide";
        }
    }
    else {
        if (show_btn) {
            show_btn.classList.remove('active_btn');
            show_btn.textContent = "Show";
        }
        show_status = 0;
    }
}

// send data to view screen

function send_data_to_screen(data)
{
    if (socket && typeof socket.emit === 'function'&& data['selected_verse_text']!="") {
        socket.emit("sendData", data);
    }
}

// set histroy function

function set_history()
{
    const bookName = (bibleTitleshort && bibleTitleshort[selected_book_index]) || '';
    let his_data={book_name: bookName,
        book_index: selected_book_index,
        chapter_number: selected_chapter_index,
        selected_number: selectd_verse,};
    if (!Array.isArray(history_holder)) history_holder = [];
    history_holder.push(his_data);
    update_history_ui();
}
// update history ui
const history_list_ui=document.getElementById('history_list_ui');
function update_history_ui()
{
    if (!history_list_ui) return;
    history_list_ui.innerHTML = '';
    var html="<ul>";

    // flip history_holder
    var fliped_history=history_holder.slice().reverse();
    //history_holder=fliped_history;

    if (!Array.isArray(fliped_history)) return;
    fliped_history.forEach((item, index) => {
        const li = document.createElement('li');
        html +=`<li onclick="loadHistory(${index})">${item.book_name} ${item.chapter_number+1}:${item.selected_number+1}</li>`;
    });
    html += "</ul>";
    history_list_ui.innerHTML = html;
}

// load history function
function loadHistory(index)
{
    var fliped_history=history_holder.slice().reverse();
    if (!Array.isArray(fliped_history)) return;
    const item = fliped_history[index];
    if (!item) return;
    loadBook(item.book_index);
    selectedChapter(item.book_index, item.chapter_number);
    loadverse(item.selected_number,"history");
}

// for quee function

const for_quee_list_ui=document.getElementById('for_next_verses');
const add_btn=document.getElementById('add_btn');
let quee_holder;
add_btn.addEventListener('click',()=>{
        //console.log(add_btn_status);
        if(add_btn_status==0){
            add_btn_status=1;
            add_btn.classList.add('add_btn_active');
            add_btn.textContent="+";
        }
        else{
            add_btn_status=0;
            add_btn.classList.remove('add_btn_active');
            add_btn.textContent="+";
        }
    });
function for_quee(){
    if (!Array.isArray(quee_holder)) quee_holder = [];
    quee_holder.push({book_name: bibleTitleshort[selected_book_index],
        book_index: selected_book_index,
        chapter_number: selected_chapter_index,
        selected_number: selectd_verse,});
    update_for_quee_ui();
}

// update for quee ui
function update_for_quee_ui()
{
    if (!for_quee_list_ui) return;
    for_quee_list_ui.innerHTML = '';
    var html="<ul>";
    if (!Array.isArray(quee_holder)) return;
    quee_holder.forEach((item, index) => {
        const li = document.createElement('li');
        html +=`<li onclick="loadForQuee(${index})">${item.book_name} ${item.chapter_number+1}:${item.selected_number+1}</li>`;
    });
    html += "</ul>";
    for_quee_list_ui.innerHTML = html;
}

// load for quee function
function loadForQuee(index)
{
    if (!Array.isArray(quee_holder)) return;
    const item = quee_holder[index];
    if (!item) return;
    loadBook(item.book_index);
    selectedChapter(item.book_index, item.chapter_number);
    loadverse(item.selected_number,"forquee");
    // remove the loaded item from quee_holder
    quee_holder.splice(index, 1);
    update_for_quee_ui();
}

// close chat function
const close_btn=document.getElementById('close_btn');
const chat_display_container=document.getElementById('chat_display_container');
close_btn.addEventListener('click',()=>{
    if (chat_display_container) {
        chat_display_container.style.display = 'none';
    }
});

// receive message function
socket.on("messageReceive",(data)=>{
        //console.log(data);
        message_data_holder.push(data);
        message_display(data);
    });

// message display function
const chat_big_message=document.getElementById('chat_big_message');
const chat_big_username=document.getElementById('chat_big_username');
const chat_big_time=document.getElementById('chat_big_time');
const chat_history_list=document.getElementById('chat_history_list');
function message_display(data){
    //alert("message_display");
    chat_big_message.textContent=data.message;
    chat_big_username.textContent=data.username;
    chat_big_time.textContent=data.time;
    let html="";
    if(message_data_holder!=null)
    {
        chat_history_list.innerHTML="";
        // add to history list
        
        for(let i=0;i<message_data_holder.length;i++){
            html +=`<li onclick="loadMessage(${i})"><div>${message_data_holder[i].message}</div><div>${message_data_holder[i].username}</div><div>${message_data_holder[i].time}</div></li>`;
        }
        chat_history_list.innerHTML = html;
    }
    chat_display_container.style.display = 'flex';
    
    
}
// load message function
function loadMessage(index)
{
    if (!Array.isArray(message_data_holder)) return;
    const item = message_data_holder[index];
    if (!item) return;
    chat_big_message.textContent=item.message;
    chat_big_username.textContent=item.username;
    chat_big_time.textContent=item.time;
}

// create shortcut key for next and previous verse
document.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
       next_btn.click();
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
        prev_btn.click();
    }
    if (event.key === 'Shift') {
        show_status=1;
        show_btn.classList.add('active_btn');
        show_btn.textContent="Hide";
        var data=current_data(1);
            if (socket) {
                send_data_to_screen(data);
                if(show_status==1)
                set_history();
            }

    }
    if (event.key === 'Escape') {
        show_status=0;
        show_btn.classList.remove('active_btn');
        show_btn.textContent="Show";
        var data=current_data(0);
            if (socket) {
                send_data_to_screen(data);
                if(show_status==1)
                set_history();
            }
    }
});