from flask import Flask, render_template, request, redirect, url_for, session, flash, abort
from werkzeug.utils import secure_filename
from urllib.parse import urlparse, parse_qs
from functools import wraps
import json, os, re, uuid

app = Flask(__name__)
app.secret_key = os.environ.get("JAYDEB_SECRET_KEY", "CHANGE_THIS_SECRET_KEY_BEFORE_PUBLIC_USE")
ADMIN_PASSWORD = "Jaydeb1989#"
DATA_FILE = os.path.join(os.path.dirname(__file__), "movies.json")
UPLOAD_DIR = os.path.join(app.static_folder, "posters")
ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp", "gif"}
os.makedirs(UPLOAD_DIR, exist_ok=True)

def load_movies():
    if not os.path.exists(DATA_FILE):
        return []
    try:
        with open(DATA_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
        return data if isinstance(data, list) else []
    except (json.JSONDecodeError, OSError):
        return []

def save_movies(movies):
    with open(DATA_FILE, "w", encoding="utf-8") as f:
        json.dump(movies, f, ensure_ascii=False, indent=2)

def youtube_id(value):
    value = (value or "").strip()
    if re.fullmatch(r"[A-Za-z0-9_-]{11}", value):
        return value
    try:
        p = urlparse(value)
        host = (p.hostname or "").lower()
        if host in ("youtu.be", "www.youtu.be"):
            candidate = p.path.strip("/").split("/")[0]
        elif host in ("youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com"):
            if p.path == "/watch":
                candidate = parse_qs(p.query).get("v", [""])[0]
            else:
                parts = p.path.strip("/").split("/")
                candidate = parts[1] if len(parts) >= 2 and parts[0] in ("embed", "shorts", "live") else ""
        else:
            return None
        return candidate if re.fullmatch(r"[A-Za-z0-9_-]{11}", candidate) else None
    except Exception:
        return None

def is_allowed_url(value):
    p = urlparse((value or "").strip())
    return p.scheme in ("http", "https") and bool(p.netloc)

def admin_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if not session.get("admin_logged_in"):
            return redirect(url_for("admin_login"))
        return fn(*args, **kwargs)
    return wrapper

@app.after_request
def headers(response):
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response

@app.route("/")
def home():
    return render_template("index.html", movies=load_movies())

@app.route("/watch/<movie_id>")
def watch(movie_id):
    movie = next((m for m in load_movies() if m.get("id") == movie_id), None)
    if not movie:
        abort(404)
    vid = youtube_id(movie.get("youtube_id")) or youtube_id(movie.get("video_link"))
    return render_template("watch.html", movie=movie, youtube_id=vid)

@app.route("/admin", methods=["GET", "POST"])
def admin_login():
    if session.get("admin_logged_in"):
        return redirect(url_for("admin_dashboard"))
    error = ""
    if request.method == "POST":
        if request.form.get("password", "") == ADMIN_PASSWORD and not ADMIN_PASSWORD.startswith("CHANGE_THIS"):
            session["admin_logged_in"] = True
            return redirect(url_for("admin_dashboard"))
        error = "पासवर्ड गलत है या server.py में पहले Admin Password सेट करें।"
    return render_template("login.html", error=error)

@app.route("/admin/dashboard")
@admin_required
def admin_dashboard():
    return render_template("dashboard.html", movies=load_movies())

@app.route("/admin/add", methods=["POST"])
@admin_required
def add_movie():
    title = request.form.get("title", "").strip()
    description = request.form.get("description", "").strip()
    link = request.form.get("video_link", "").strip()
    category = request.form.get("category", "Other").strip() or "Other"
    if not title or not link:
        flash("Movie Name और Video Link जरूरी हैं।", "error")
        return redirect(url_for("admin_dashboard"))

    vid = youtube_id(link)
    if not vid and not is_allowed_url(link):
        flash("सही YouTube URL या http/https वीडियो लिंक डालें।", "error")
        return redirect(url_for("admin_dashboard"))

    poster_path = ""
    file = request.files.get("poster")
    if file and file.filename:
        ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else ""
        if ext not in ALLOWED_EXTENSIONS:
            flash("Poster के लिए PNG, JPG, JPEG, WEBP या GIF फाइल चुनें।", "error")
            return redirect(url_for("admin_dashboard"))
        filename = secure_filename(file.filename)
        unique_name = f"{uuid.uuid4().hex}_{filename}"
        file.save(os.path.join(UPLOAD_DIR, unique_name))
        poster_path = url_for("static", filename=f"posters/{unique_name}")

    movies = load_movies()
    movies.insert(0, {
        "id": uuid.uuid4().hex[:12],
        "title": title,
        "description": description,
        "category": category,
        "video_link": link,
        "youtube_id": vid,
        "poster": poster_path
    })
    save_movies(movies)
    flash("Movie सफलतापूर्वक जोड़ दी गई।", "success")
    return redirect(url_for("admin_dashboard"))

@app.route("/admin/delete/<movie_id>", methods=["POST"])
@admin_required
def delete_movie(movie_id):
    movies = load_movies()
    kept = [m for m in movies if m.get("id") != movie_id]
    if len(kept) == len(movies):
        abort(404)
    save_movies(kept)
    flash("Movie हटा दी गई।", "success")
    return redirect(url_for("admin_dashboard"))

@app.route("/admin/logout", methods=["POST"])
@admin_required
def admin_logout():
    session.clear()
    return redirect(url_for("home"))

if __name__ == "__main__":
    print("JAYDEB MOVIE PLAY + ADMIN is starting...")
    print("Website: http://127.0.0.1:5001")
    print("Admin:   http://127.0.0.1:5001/admin")
    if ADMIN_PASSWORD.startswith("CHANGE_THIS"):
        print("IMPORTANT: Set ADMIN_PASSWORD in server.py before using admin.")
    app.run(host="0.0.0.0", port=5001, debug=False)
