// initilize bible data
    let bible_data;
    bible_data = {};
   let bibleTitle;
   let bibleTitleshort; 
   let selected_bible_data;
   let message_data_holder=[];

   let username="";
 
    // selected state and chapter/verse data
    let selected_book_index = 0;
    let selected_chapter_index = 0;
    let chapter_data_count = [];
    let chapter_data = [];
    let final_chapter_data = [];
    let final_numbers_data = [];
    let selectd_verse = 0;
    let show_status = 0;
    let history_holder = [];
    // chapter view (assigned on DOMContentLoaded)
    let chapter_view_ui;
    // book title list holder and selectors (assigned on DOMContentLoaded)
    let book_title_list_holder_ui;
    let bible_type_selector;
    let show_hide_btn; // assigned on DOMContentLoaded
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

function booktitle(xmlData){
    if (!xmlData) {
        console.error('booktitle: xmlData is undefined');
        return;
    }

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
    let html = '<ul>';
    for(let i=0;i<bibleTitle.length;i++){
        
            html += `<li onclick="loadBook('${i}')"><div>${bibleTitle[i]}</div></li>`;
        }
    book_title_list_holder_ui.innerHTML = html + '</ul>';
}




document.addEventListener('DOMContentLoaded', function() {
    // assign book title list holders and UI elements
    book_title_list_holder_ui = document.getElementById('book_list_item');
    chapter_view_ui = document.getElementById('chapter_item');
    bible_type_selector = document.getElementById('select_book_type');
    // other UI elements
    div_book_title = document.getElementById('div_book_title');
    close_btn = document.getElementById('close_btn');
    bible_ref_container = document.getElementById('bible_ref_container');
    chapter_view = document.getElementById('chapter_data');
    const menu_btn = document.getElementById('menu_btn');
    show_hide_btn = document.getElementById('show_hide_btn');

    // attach menu and close listeners if present
    if (menu_btn) menu_btn.addEventListener('click', () => toggle_bible_ref(1));
    if (close_btn) close_btn.addEventListener('click', () => toggle_bible_ref(0));
    if (show_hide_btn) {
        show_hide_btn.addEventListener('click', () => {
            // toggle show status
            if (show_status == 0) {
                show_status = 1;
            } else {
                show_status = 0;
            }
            // always send updated status to connected screen
            const data = current_data(show_status);
            send_data_to_screen(data);
            // update local UI highlights/scroll
            loadverse(selectd_verse, "normal");
            btn_show_hide_bible();
        });
    }

    get_title('../../bible/data/book_name_amh.xml');
    load_bible_data(0,1);
    //loadBook(0);

    // attach selector listener only if element exists
    if (bible_type_selector) {
        bible_type_selector.addEventListener('change', function() {
            const index = bible_type_selector.selectedIndex;
            console.log(index);
            load_bible_data(index,0);
        });
    }
});


// bible type selector is attached after DOMContentLoaded



async function load_bible_data(type,loadbookfirst)
{
    let bible_data_holder;
    
    switch(type)
    {
        case 0:
            bible_data_holder= await getbibletitle('../../bible/data/amh/AmharicBible.xml');
            //console.log(bible_data_holder);
            break;
        case 1:
            bible_data_holder= await getbibletitle('../../bible/data/amh/AmharicNASVBible.xml');
           // console.log(bible_data_holder);
            break;
        case 2:
            bible_data_holder= await getbibletitle('../../bible/data/amh/AmharicNSTBible.xml');
            //console.log(bible_data_holder);
            break;
    }
    if(loadbookfirst==1){
        //loadBook(0);
    }
    selected_bible_data=bible_data_holder;
    //selectedChapter(selected_book_index,selected_chapter_index);
}
let div_book_title;
// load book when clicked
function loadBook(bookIndex){
    //console.log("Loading book index: " + bookIndex);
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
    /**
    chapter_input.max=chapterData[bookIndex];
    chapter_input.min=1;
    // set chapter input placeholder text
    chapter_input.value="";
    chapter_input.placeholder=`1 - ${chapterData[bookIndex]}`;
    verse_input.value="";
    verse_input.placeholder=`Select chapter first`;
    // load first chapter of the selected book
    */
   selected_book_index=bookIndex;
   selected_chapter_index=0;
   chapterViewLoader(chapterData[bookIndex]);
    div_book_title.textContent=`${bibleTitle[bookIndex]} ${selected_chapter_index+1}`;
    //selectedChapter(bookIndex,0);
}

// chapter view loader
function chapterViewLoader(maxChapters)
{
    if (!chapter_view_ui) return;
    let html = '<ul>';
    chapter_view_ui.innerHTML = '';
    for (var i = 0; i < maxChapters; i++) {
        html += `<li onclick="selectedChapter('${selected_book_index}','${i}')"><div>${i+1}</div></li>`;
    }
    html += '</ul>';
    chapter_view_ui.innerHTML = html;
}
// old and new testament title click event
const old_book_title=document.getElementById('old_book_title');
const new_book_title=document.getElementById('new_book_title');
old_book_title.addEventListener('click',function(){
    //console.log('old_book_title clicked');
    //const oldList = document.querySelector('#old_book_list');
    // scroll container to top
    //if(oldList) oldList.scrollTop = 0;
    const allBookItems = document.querySelectorAll('.book_list_item ul li');
    if (allBookItems.length > 0) {
        // goto first element of old testament
        allBookItems[0].scrollIntoView({ behavior: 'smooth' });
    }
});
new_book_title.addEventListener('click',function(){
    //console.log('new_book_title clicked');
    const allBookItems = document.querySelectorAll('.book_list_item ul li');
    if (allBookItems.length >= 40) {
        // goto first element of new testament (index 39)
        allBookItems[39].scrollIntoView({ behavior: 'smooth' });
    }
    // scroll container to top
    //if(newList) newList.scrollTop = 0;
});
// select chapter when clicked
function selectedChapter(bookIndex,chapterIndex){
    selected_book_index=bookIndex;
    selected_chapter_index=chapterIndex;
    // get selected chapter data
    const books = selected_bible_data.getElementsByTagName('book');
    const bookElement=books[bookIndex];
    const chapters=bookElement.getElementsByTagName('chapter');
    const chapterElement=chapters[chapterIndex];
    const verses=chapterElement.getElementsByTagName('verse');
    const verseData=[];
    const verseNumbers=[];
    for(let verse of verses)
    {
        verseData.push(verse.textContent.trim());
        verseNumbers.push(verse.getAttribute('vnumber'));
    }
    chapter_data=verseData;
    final_chapter_data=verseData;
    final_numbers_data=verseNumbers;
    // populate chapter view with chapter data
    chapter_view_config(chapter_data);
    var intchapterIndex=parseInt(chapterIndex);
    div_book_title.textContent=`${bibleTitle[bookIndex]} ${intchapterIndex+1}`;
    //console.log("Selected Book"+selected_book_index+" Verse Data "+verseData);
    }

    // close btn and related containers (assigned on DOMContentLoaded)
    let close_btn;
    let bible_ref_container;
    let chapter_view;

// chapter view config
function chapter_view_config(chapter_data)
{
    let html="<ul>";
    for(var i=0;i<chapter_data.length;i++)
    {
        if(chapter_data[i] !=""){
        html+=`<li onclick="loadverse('${i}','normal')"><div>${i+1}</div><div> ${chapter_data[i]}</div></li>`;
        }
        else{
            html+=`<li style="display:none"></li>`;
        }
    }
    html+="</ul>";
    chapter_view.innerHTML=html;
    toggle_bible_ref(0);
}

// bible ref show/hide function
function toggle_bible_ref(num){
    if(num==1){
        bible_ref_container.style.display="block";
    }
    else{
        bible_ref_container.style.display="none";
    }

}

// socket (guarded) and menu/show controls (assigned on DOMContentLoaded)
let socket = (typeof io === 'function') ? io() : null;

// get data from server
if (socket) {
    socket.on('receiveData', (data) => {
        console.log(data);
        if (data['config'] == 'bible_data') {
            config_data(data);
        }
    });
}

// configure received data
function config_data(data){
    show_status=data['button_status'];
    //console.log(show_status);
    btn_show_hide_bible();
}
// show/hide handler is attached during DOMContentLoaded; no duplicate needed here.
// button show/hide bible verse on mobile view
function btn_show_hide_bible(){
    if(show_status==1){
        show_hide_btn.textContent="Hide";
        show_hide_btn.classList.add('list_item_active');
    }
    else{
        show_hide_btn.textContent="Show";
        show_hide_btn.classList.remove('list_item_active');
    }
}

// get current bible data to send to screen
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
// send data to screen
function send_data_to_screen(data){
    socket.emit('sendData', data);
}

// load verse when clicked
function loadverse(verseIndex,place){
    // ensure verseIndex is a number
    verseIndex = Number(verseIndex);
    selectd_verse = verseIndex;
    var data;
    data=current_data(show_status);
    if(place=="normal"&&data['selected_verse_text']!=""&&data['button_status']==1){
        send_data_to_screen(data);
        //set_history();
    }
    // set active selected li item (verses list inside #chapter_data)
    const allVerseItems = document.querySelectorAll('#chapter_data ul li');
    if (allVerseItems.length === 0) return;
    allVerseItems.forEach((item, index) => {
        if(index === verseIndex){
            item.classList.add('item_active');
        }else{
            item.classList.remove('item_active');
        }
    });
    // scroll to selected verse
    const selectedVerseItem = allVerseItems[verseIndex];
    if (selectedVerseItem) {
        selectedVerseItem.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
}

//set action for prev/next button
const prev_btn=document.getElementById('prev_btn');
const next_btn=document.getElementById('next_btn');
prev_btn.addEventListener('click',()=>{
    var new_verse_index=selectd_verse-1;
    if(new_verse_index<0){
        new_verse_index=0;
    }
    loadverse(new_verse_index,"normal");
});
next_btn.addEventListener('click',()=>{
    var new_verse_index=selectd_verse+1;
    if(new_verse_index>=chapter_data.length){
        new_verse_index=chapter_data.length-1;
    }   
    loadverse(new_verse_index,"normal");
} );

// menu button event
const name_form = document.getElementById('name_form');
const name_input = document.getElementById('name_input');
const close_name_btn = document.getElementById('close_name_btn');
const item_message = document.getElementById('item_message');
const item_sync = document.getElementById('item_sync');

item_message.addEventListener('click',()=>{
    
    if (username != null && String(username).trim() !== '') {
        message_box.style.display = 'flex';
    }
    else{
        //console.log('name is not Set');
        name_form_display(1);
    }

});



// all message box event

const message_box=document.getElementById('message_box');
const close_chat_btn=document.getElementById('close_chat_btn');
const send_message_btn=document.getElementById('send_btn');

close_chat_btn.addEventListener('click',()=>{
    message_box.style.display='none';
});

// set send button event
send_message_btn.addEventListener('click',()=>{
    if(message_input.value.trim()!=""){
        message_sender();
        message_input.value="";
    }
});

// message sender function

function message_sender()
{
    const message_input=document.getElementById('message_input');
    const message_text=message_input.value;
    const date_time=new Date();
    // set hr 12 format
    let hr=date_time.getHours();
    let min=date_time.getMinutes();
    let ampm="AM";
    if(hr>=12){
        ampm="PM";
        hr=hr-12;
    }
    const hr_min=hr+":"+min+" "+ampm;
    let mdata={
        username:username,
        message:message_text,
        time:hr_min
    }
    socket.emit("messageSend",mdata);
}

socket.on("messageReceive",(data)=>{
    //console.log(data);
    message_data_holder.push(data);
    message_display();
});
// message item holder
const message_item=document.getElementById('message_item');
// message display function
function message_display()
{
    let html="<ul>";
    for(let i=0;i<message_data_holder.length;i++)
    {
        html+=`
        <li><div>${message_data_holder[i].message}</div><div><div>${message_data_holder[i].username}</div><div>${message_data_holder[i].time}</div></div></li>`;
    }
    html+="</ul>";
    message_item.innerHTML=html;
}

// name form event

close_name_btn.addEventListener('click',()=>{
    name_form_display(0);
});
function name_form_display(i)
{
    if(i==0)
    {
        name_form.style.display='none';
    }
    else
    {
        name_form.style.display='flex';
    }
}
const name_submit=document.getElementById('name_submit');
name_submit.addEventListener('click',()=>{
    //console.log('name_send');
    if(name_input.value.trim() !== "")
    {
        username=name_input.value;
        console.log(name_input.value);
        name_form_display(0);
    }
});

// mobile redirect
if(window.innerWidth>768){
    window.location.href="../index.html";
}