/* =====================================
   JAYDEB MOVIE PLAY
   MAIN JAVASCRIPT
===================================== */

const MOVIES_API = "./data/movies.json";
const POSTER_FOLDER = "./posters/";
const DEFAULT_POSTER = "./posters/default.jpg";

// -------------------------------------
// LOAD MOVIES
// -------------------------------------

async function getMovies() {
    try {
        const response = await fetch(
            MOVIES_API + "?t=" + Date.now(),
            { cache: "no-store" }
        );

        if (!response.ok) {
            throw new Error("Movies data not found");
        }

        const data = await response.json();

        if (Array.isArray(data)) {
            return data;
        }

        return Array.isArray(data.movies) ? data.movies : [];

    } catch (error) {
        console.error("Movie loading error:", error);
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

        const validHosts = [
            "youtube.com",
            "www.youtube.com",
            "m.youtube.com",
            "youtube-nocookie.com",
            "www.youtube-nocookie.com",
            "youtu.be",
            "www.youtu.be"
        ];

        if (!validHosts.includes(host)) {
            return "";
        }

        let videoId = "";

        if (host.endsWith("youtu.be")) {
            videoId = parsed.pathname.split("/").filter(Boolean)[0] || "";
        } else if (parsed.pathname === "/watch") {
            videoId = parsed.searchParams.get("v") || "";
        } else {
            const parts = parsed.pathname.split("/").filter(Boolean);

            if (
                ["embed", "shorts", "live"].includes(parts[0])
            ) {
                videoId = parts[1] || "";
            }
        }

        return /^[a-zA-Z0-9_-]{11}$/.test(videoId)
            ? videoId
            : "";

    } catch (error) {
        console.error("Invalid YouTube URL:", error);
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
// POSTER URL
// -------------------------------------

function getPoster(movie) {
    if (movie.poster_url) {
        return movie.poster_url;
    }

    if (movie.poster) {
        return POSTER_FOLDER + movie.poster
            .split("/")
            .map(encodeURIComponent)
            .join("/");
    }

    return DEFAULT_POSTER;
}

// -------------------------------------
// MOVIE CARD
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
        this.src = DEFAULT_POSTER;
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

    const movies = list === null ? await getMovies() : list;

    container.replaceChildren();

    if (!movies.length) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = "No Movies Available";

        container.appendChild(empty);
        return;
    }

    movies.forEach(movie => {
        container.appendChild(createMovieCard(movie));
    });
}

// -------------------------------------
// SEARCH MOVIES
// -------------------------------------

async function searchMovies() {
    const input = document.getElementById("searchInput");

    if (!input) return;

    const keyword = input.value.toLowerCase().trim();

    const movies = await getMovies();

    const filtered = movies.filter(movie => {
        const text = [
            movie.title,
            movie.category,
            movie.language,
            movie.year
        ].filter(Boolean).join(" ").toLowerCase();

        return text.includes(keyword);
    });

    await displayMovies(filtered);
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

        if (player) {
            player.replaceChildren();
        }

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

    // Support both old and new JSON field names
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
        video.poster = getPoster(movie);

        player.appendChild(video);
        return;
    }

    // INVALID OR MISSING VIDEO LINK
    const message = document.createElement("p");

    message.className = "empty-state";
    message.textContent = "Video Not Available";

    player.appendChild(message);
}

// -------------------------------------
// INITIALIZE
// -------------------------------------

document.addEventListener("DOMContentLoaded", () => {

    // HOME PAGE
    if (document.getElementById("movieList")) {
        displayMovies();
    }

    // SEARCH
    const search = document.getElementById("searchInput");

    if (search) {
        search.addEventListener("input", searchMovies);
    }

    // WATCH PAGE
    if (
        document.getElementById("videoPlayer") ||
        document.getElementById("moviePlayer")
    ) {
        loadWatchMovie();
    }

});
