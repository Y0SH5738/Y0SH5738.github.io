const songList = [];
const SL = document.getElementById('songPrint');
const shuffleButton = document.getElementById('shuffle');
const songPlayer = document.getElementById('song');
const audio = document.getElementById('audio');
const collapsibleList = document.getElementById('all');
audio.loop = false;

async function saveAudioToCache(songs) {
    const cache = await window.caches.open('song-cache');
    for (const song of songs) {
        const path = 'songs/' + song;
        try {
            if (!(await cache.match(path))) await cache.add(path);
        } catch (error) {
            console.error('no song cache', song, error);
        }
    }
}

if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js');
}

let songsList = [];   
let currentSong;
let latestRequest = 0;

function nextSong() {
    if (songsList.length === 0) songsList = songList.slice();

    let choices = songsList.filter(s => s !== currentSong);
    if (choices.length === 0) choices = songsList;

    return choices[Math.floor(Math.random() * choices.length)];
}

async function setSong(song) {
    const request = ++latestRequest;
    currentSong = song;
    SL.textContent = song;
    SL.onclick = () => setSong(song);

    const i = songsList.indexOf(song);
    if (i !== -1) songsList.splice(i, 1);

    const path = 'songs/' + song;
    const cache = await window.caches.open('song-cache');
    const cached = await cache.match(path);
    const blob = cached ? await cached.blob() : null;

    if (request !== latestRequest) return;

    if (songPlayer.src.startsWith('blob:')) URL.revokeObjectURL(songPlayer.src);
    songPlayer.src = blob ? URL.createObjectURL(blob) : path;  
    audio.load();
    audio.play().catch(err => console.warn('playback did not start:', err));
}

audio.addEventListener('ended', () => setSong(nextSong()));
shuffleButton.addEventListener('click', () => setSong(nextSong()));

function init() {
    collapsibleList.innerHTML = songList
        .map(song => `<li onclick='setSong("${song}")'>${song}</li><div class="divide"></div>`)
        .join('');

    setSong(nextSong());
}

fetch('./songs.json')
    .then(res => res.json())
    .then(data => {
        for (const x in data) songList.push(String(data[x]));
        saveAudioToCache(songList);
        init();
    });