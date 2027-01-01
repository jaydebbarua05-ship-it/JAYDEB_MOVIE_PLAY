JAYDEB MOVIE PLAY + ADMIN PANEL

1) ZIP को Extract करें।
2) server.py में ये दो लाइनें खोजें और अपने गुप्त मान डालें:
   ADMIN_PASSWORD = os.environ.get("JAYDEB_ADMIN_PASSWORD", "CHANGE_THIS_ADMIN_PASSWORD")
   app.secret_key = os.environ.get("JAYDEB_SECRET_KEY", "CHANGE_THIS_SECRET_KEY_BEFORE_PUBLIC_USE")
   दोनों CHANGE_THIS... की जगह अलग मजबूत password/secret डालें। Admin password किसी से साझा न करें।
3) CMD में इस फोल्डर में जाएँ:
   cd /d D:\JAYDEB_MOVIE_PLAY_ADMIN
4) चलाएँ:
   python server.py
5) Website:
   http://127.0.0.1:5001
6) Admin:
   http://127.0.0.1:5001/admin

Admin में Movie Name, Description, Category, YouTube/direct MP4 link और Poster upload करें।
Movies movies.json में सेव होती हैं और posters static/posters में।

महत्वपूर्ण:
- केवल वे वीडियो जोड़ें जिन्हें दिखाने/शेयर करने का अधिकार आपके पास है।
- YouTube पर embedding बंद होने पर वीडियो वेबसाइट के अंदर नहीं चलेगा; Watch on YouTube लिंक उपलब्ध रहेगा।
- Direct MP4 URL केवल तभी जोड़ें जब वह वैध और आपके उपयोग के लिए अधिकृत हो।
- Public ngrok पर चलाने से पहले मजबूत Admin Password और SECRET KEY जरूर सेट करें।
- Flask built-in server production hosting के लिए नहीं है।
