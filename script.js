/* =====================================
   JAYDEB MOVIE PLAY
   MAIN JAVASCRIPT
===================================== */

const MOVIES_API = "./data/movies.json";
const POSTER_FOLDER = "./posters/";

// -------------------------------------
// LOAD MOVIES
// -------------------------------------

async function getMovies() {
    try {
        const response = await fetch(MOVIES_API + "?t=" + Date.now());

        if (!response.ok) {
            throw new Error("Movies data not found");
        }

        const data = await response.json();

        return Array.isArray(data) ? data : (data.movies || []);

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

        if (parsed.hostname.includes("youtu.be")) {
            return parsed.pathname.slice(1).split("/")[0];
        }

        if (
            parsed.hostname.includes("youtube.com") ||
            parsed.hostname.includes("youtube-nocookie.com")
        ) {
            if (parsed.pathname === "/watch") {
                return parsed.searchParams.get("v") || "";
            }

            const parts = parsed.pathname.split("/");

            if (["embed", "shorts", "live"].includes(parts[1])) {
                return parts[2] || "";
            }
        }

    } catch (error) {
        console.error("Invalid YouTube URL");
    }

    return "";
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
        return POSTER_FOLDER + movie.poster;
    }

    return "./posters/default.jpg";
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
        this.src = "./posters/default.jpg";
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
        encodeURIComponent(movie.id || "");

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

    const movies = list || await getMovies();

    container.replaceChildren();

    if (!movies.length) {
        container.innerHTML =
            '<div class="empty-state">No Movies Available</div>';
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
        ].join(" ").toLowerCase();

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

    if (!movieId) return;

    const movies = await getMovies();

    const movie = movies.find(item =>
        String(item.id) === String(movieId)
    );

    if (!movie) {
        const title = document.getElementById("watchTitle");

        if (title) title.textContent = "Movie Not Found";

        return;
    }

    const title = document.getElementById("watchTitle");
    const description = document.getElementById("watchDescription");
    const player = document.getElementById("videoPlayer");

    if (title) title.textContent = movie.title || "Movie";

    if (description) {
        description.textContent = movie.description || "";
    }

    if (player) {
        const embed = getYouTubeEmbed(movie.youtube_url);

        if (embed) {
            player.src = embed;
            player.allow =
                "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
            player.allowFullscreen = true;
        } else {
            player.removeAttribute("src");
        }
    }
}

// -------------------------------------
// INITIALIZE
// -------------------------------------

document.addEventListener("DOMContentLoaded", () => {

    if (document.getElementById("movieList")) {
        displayMovies();
    }

    const search = document.getElementById("searchInput");

    if (search) {
        search.addEventListener("input", searchMovies);
    }

    if (document.getElementById("videoPlayer")) {
        loadWatchMovie();
    }

});
