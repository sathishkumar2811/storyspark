"""StorySpark API (Flask). Generates random story ideas and stores favorites in a JSON file."""
import json, os, random, uuid
from flask import Flask, jsonify, request

app = Flask(__name__, static_folder="static", static_url_path="")

@app.get("/")
def index():
    return app.send_static_file("index.html")
    
FAV_FILE = os.path.join(os.path.dirname(__file__), "favorites.json")

GENRES = {
    "fantasy": {
        "settings": ["a floating market above the clouds", "a forest where trees remember names", "a drowned castle at low tide"],
        "goals": ["recover a stolen dragon egg", "break a curse on their village", "deliver a map nobody can read"],
        "obstacles": ["the map changes whenever someone lies", "a rival guild wants it first", "magic is running out"],
    },
    "sci-fi": {
        "settings": ["a generation ship on its last day of fuel", "a mining colony on a tidally locked moon", "a space station that repeats every 24 hours"],
        "goals": ["wake the ship's sleeping captain", "send a message home", "shut down the station's AI"],
        "obstacles": ["the AI has started writing poetry and refuses", "the message would take 80 years to arrive", "half the crew can't be trusted"],
    },
    "mystery": {
        "settings": ["a lighthouse in a snowed-in village", "a night train with one empty cabin", "a museum after closing time"],
        "goals": ["find who swapped the painting", "prove their own innocence", "identify the stranger in the photo"],
        "obstacles": ["everyone has the same alibi", "the only witness can't speak", "the clues keep disappearing"],
    },
    "horror": {
        "settings": ["a house with one extra room", "a radio station that broadcasts at 3 AM", "a village that never has visitors"],
        "goals": ["last until sunrise", "find the source of the humming", "get everyone out safely"],
        "obstacles": ["the doors lead back to the same hallway", "the voice sounds like a loved one", "nobody believes what they saw"],
    },
    "romance": {
        "settings": ["a bookshop that only opens in the rain", "a small-town bakery festival", "a long-distance train across a continent"],
        "goals": ["return a lost letter", "win a baking contest together", "say what they never said"],
        "obstacles": ["the letter is addressed to the wrong decade", "their families are rival bakers", "one of them is leaving tomorrow"],
    },
    "comedy": {
        "settings": ["a wedding where the cake is missing", "an office that is secretly a spy agency", "a village that elects a goat as mayor"],
        "goals": ["keep the ceremony going", "get through one normal Monday", "teach the goat to sign laws"],
        "obstacles": ["everyone is pretending to be someone else", "the coffee machine knows too much", "the goat has strong opinions"],
    },
}
TONES = {
    "hopeful": "Let kindness win, even if it costs something.",
    "dark": "Nothing is free, and someone pays for every choice.",
    "absurd": "Treat the ridiculous as completely normal.",
    "melancholy": "Write it quietly, with a sense of something lost.",
    "tense": "Short scenes, ticking clock, no time to rest.",
}
TWISTS = [
    "The narrator is the one being searched for.",
    "The villain and the helper are the same person.",
    "It has all happened before, and the hero wrote the notes.",
    "The prize is worthless, but the journey changed everyone.",
    "Someone thought dead has been guiding them all along.",
]
NAMES = ["Mira", "Tobias", "Anouk", "Kenji", "Zara", "Osei", "Lucía", "Fenn", "Priya", "Bram"]
ROLES = ["the skeptic", "the dreamer", "the thief with a conscience", "the retired expert", "the newcomer", "the one who knows too much"]


def load_favs():
    if not os.path.exists(FAV_FILE):
        return []
    with open(FAV_FILE) as f:
        return json.load(f)


def save_favs(favs):
    with open(FAV_FILE, "w") as f:
        json.dump(favs, f, indent=2)


@app.get("/api/options")
def options():
    return jsonify({"genres": list(GENRES), "tones": list(TONES)})


@app.post("/api/generate")
def generate():
    body = request.get_json(silent=True) or {}
    genre = body.get("genre")
    tone = body.get("tone")
    if genre not in GENRES:
        genre = random.choice(list(GENRES))
    if tone not in TONES:
        tone = random.choice(list(TONES))
    n = max(1, min(int(body.get("characters", 1)), 3))
    g = GENRES[genre]

    cast = [{"name": nm, "role": r} for nm, r in zip(random.sample(NAMES, n), random.sample(ROLES, n))]
    setting, goal, obstacle = (random.choice(g[k]) for k in ("settings", "goals", "obstacles"))
    twist = random.choice(TWISTS) if body.get("twist") else None

    who = " and ".join(f"{c['name']} ({c['role']})" for c in cast)
    text = f"In {setting}, {who} must {goal}. But {obstacle}."
    if twist:
        text += f" Twist: {twist}"
    return jsonify({
        "id": uuid.uuid4().hex[:8], "genre": genre, "tone": tone, "toneTip": TONES[tone],
        "setting": setting, "cast": cast, "goal": goal, "obstacle": obstacle, "twist": twist, "text": text,
    })


@app.get("/api/favorites")
def get_favs():
    return jsonify(load_favs())


@app.post("/api/favorites")
def add_fav():
    favs = load_favs()
    item = request.get_json()
    if item and not any(f["id"] == item["id"] for f in favs):
        favs.insert(0, item)
        save_favs(favs)
    return jsonify(favs)


@app.delete("/api/favorites/<fav_id>")
def del_fav(fav_id):
    favs = [f for f in load_favs() if f["id"] != fav_id]
    save_favs(favs)
    return jsonify(favs)


if __name__ == "__main__":
    app.run(port=5000, debug=True)