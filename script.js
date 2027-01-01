/* =====================================
   JAYDEB MOVIE PLAY
   MAIN JAVASCRIPT
===================================== */

const MOVIES_API = "./data/movies.json";
const POSTER_FOLDER = "./posters/";

let allMovies = [];
let movieLoadError = "";

// -------------------------------------
// LOAD MOVIES FROM JSON
// -------------------------------------

async function getMovies() {
    try {
        const response = await fetch(
            MOVIES_API + "?t=" + Date.now(),
            { cache: "no-store" }
        );

        if (!response.ok) {
            throw new Error("HTTP Error: " + response.status);
        }

        const data = await response.json();

        let movies = [];

        if (Array.isArray(data)) {
            movies = data;
        } else if (data && Array.isArray(data.movies)) {
            movies = data.movies;
        }

        if (!movies.length) {
            throw new Error("No movie records found in movies.json");
        }

        movieLoadError = "";
        return movies;

    } catch (error) {
        console.error("Movie loading error:", error);
        movieLoadError = error.message;
        return [];
    }
}

// -------------------------------------
// YOUTUBE VIDEO ID
// -------------------------------------

function getYouTubeID(url) {
    if (!url) return "";

    try {
        const parsed = new URL(url);
        const host = parsed.hostname.toLowerCase();

        let videoId = "";

        if (
            host === "youtu.be" ||
            host === "www.youtu.be"
        ) {
            videoId = parsed.pathname.split("/").filter(Boolean)[0] || "";

        } else if (
            [
                "youtube.com",
                "www.youtube.com",
                "m.youtube.com",
                "youtube-nocookie.com",
                "www.youtube-nocookie.com"
            ].includes(host)
        ) {
            if (parsed.pathname === "/watch") {
                videoId = parsed.searchParams.get("v") || "";
            } else {
                const parts = parsed.pathname.split("/").filter(Boolean);

                if (["embed", "shorts", "live"].includes(parts[0])) {
                    videoId = parts[1] || "";
                }
            }
        }

        return /^[a-zA-Z0-9_-]{11}$/.test(videoId)
            ? videoId
            : "";

    } catch {
        return "";
    }
}

// -------------------------------------
// YOUTUBE EMBED
// -------------------------------------

function getYouTubeEmbed(url) {
    const id = getYouTubeID(url);

    if (!id) return "";

    return "https://www.youtube-nocookie.com/embed/" +
        encodeURIComponent(id);
}

// -------------------------------------
// POSTER URL - FIXED
// -------------------------------------

function getPoster(movie) {

    const title = String(movie.title || "").toLowerCase();

    if (title.includes("ghatak")) {
        return POSTER_FOLDER + "Ghatak.jpg";
    }

    if (title.includes("loc kargil")) {
        return POSTER_FOLDER + "LOC_Kargil.jpg";
    }

    if (title.includes("creature")) {
        return POSTER_FOLDER + "CREATURE.jpg";
    }

    if (title.includes("bhool bhulaiyaa")) {
        return POSTER_FOLDER + "Bhool_Bhulaiyaa.jpeg";
    }

    if (title.includes("shaapit")) {
        return POSTER_FOLDER + "Shaapit.jpg";
    }

    if (movie.poster_url) {
        return movie.poster_url;
    }

    if (movie.poster) {
        return POSTER_FOLDER +
            String(movie.poster)
                .split("/")
                .map(encodeURIComponent)
                .join("/");
    }

    return "";
}

// -------------------------------------
// CREATE MOVIE CARD
// -------------------------------------

function createMovieCard(movie) {

    const card = document.createElement("article");
    card.className = "movie-card";

    const poster = document.createElement("img");

    poster.className = "movie-poster";
    poster.src = getPoster(movie);
    poster.alt = movie.title || "Movie Poster";
    poster.loading = "lazy";

    poster.onerror = function () {
        this.onerror = null;
        this.style.display = "none";
        console.error("Poster not found:", this.src);
    };

    const info = document.createElement("div");
    info.className = "movie-info";

    const title = document.createElement("h3");
    title.className = "movie-title";
    title.textContent = movie.title || "Untitled Movie";

    const meta = document.createElement("p");
    meta.className = "movie-meta";

    meta.textContent = [
        movie.year || "",
        movie.category || "",
        movie.language || ""
    ].filter(Boolean).join(" • ");

    const button = document.createElement("a");

    button.className = "watch-btn";
    button.href = "./watch.html?id=" +
        encodeURIComponent(movie.id ?? "");

    button.textContent = "▶ WATCH NOW";

    info.append(title, meta, button);
    card.append(poster, info);

    return card;
}

// -------------------------------------
// DISPLAY MOVIES
// -------------------------------------

async function displayMovies(list = null) {

    const container = document.getElementById("movieList");

    if (!container) return;

    if (list === null) {
        allMovies = await getMovies();
        list = allMovies;
    }

    container.replaceChildren();

    if (!list.length) {

        const empty = document.createElement("div");
        empty.className = "empty-state";

        empty.textContent = movieLoadError
            ? "Movie Loading Error: " + movieLoadError
            : "No Movies Available";

        container.appendChild(empty);
        return;
    }

    list.forEach(movie => {
        container.appendChild(createMovieCard(movie));
    });
}

// -------------------------------------
// SEARCH MOVIES
// -------------------------------------

function searchMovies() {

    const input = document.getElementById("searchInput");

    if (!input) return;

    const keyword = input.value.toLowerCase().trim();

    const filtered = allMovies.filter(movie => {

        const text = [
            movie.title,
            movie.category,
            movie.language,
            movie.year
        ].filter(Boolean).join(" ").toLowerCase();

        return text.includes(keyword);
    });

    displayMovies(filtered);
}

// -------------------------------------
// WATCH MOVIE
// -------------------------------------

async function loadWatchMovie() {

    const params = new URLSearchParams(window.location.search);
    const movieId = params.get("id");

    const title = document.getElementById("watchTitle");
    const description = document.getElementById("watchDescription");

    const player =
        document.getElementById("videoPlayer") ||
        document.getElementById("moviePlayer");

    if (!movieId) {
        if (title) title.textContent = "Movie ID Missing";
        return;
    }

    const movies = await getMovies();

    const movie = movies.find(item =>
        String(item.id) === String(movieId)
    );

    if (!movie) {
        if (title) title.textContent = "Movie Not Found";
        if (player) player.textContent = "Movie Not Found";
        return;
    }

    if (title) {
        title.textContent = movie.title || "Movie";
    }

    document.title =
        (movie.title || "Movie") + " - JAYDEB MOVIE PLAY";

    if (description) {
        description.textContent = movie.description || "";
    }

    if (!player) {
        console.error("Video player element not found");
        return;
    }

    player.replaceChildren();

    const videoLink =
        movie.youtube_url ||
        movie.video_link ||
        "";

    const youtubeEmbed = getYouTubeEmbed(videoLink);

    // YOUTUBE VIDEO
    if (youtubeEmbed) {

        const iframe = document.createElement("iframe");

        iframe.src = youtubeEmbed;
        iframe.title = movie.title || "Movie Player";

        iframe.allow =
            "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";

        iframe.allowFullscreen = true;
        iframe.referrerPolicy = "strict-origin-when-cross-origin";

        iframe.style.width = "100%";
        iframe.style.height = "100%";
        iframe.style.border = "0";

        player.appendChild(iframe);
        return;
    }

    // DIRECT MP4 VIDEO
    if (
        /^https?:\/\//i.test(videoLink) &&
        /\.mp4(?:$|[?#])/i.test(videoLink)
    ) {

        const video = document.createElement("video");

        video.src = videoLink;
        video.controls = true;
        video.playsInline = true;
        video.preload = "metadata";
        video.style.width = "100%";
        video.poster = getPoster(movie);

        player.appendChild(video);
        return;
    }

    player.textContent = "Video Not Available";
}

// -------------------------------------
// INITIALIZE WEBSITE
// -------------------------------------

document.addEventListener("DOMContentLoaded", async () => {

    const movieList = document.getElementById("movieList");

    if (movieList) {
        await displayMovies();
    }

    const search = document.getElementById("searchInput");

    if (search) {
        search.addEventListener("input", searchMovies);
    }

    if (
        document.getElementById("videoPlayer") ||
        document.getElementById("moviePlayer")
    ) {
        await loadWatchMovie();
    }

});
