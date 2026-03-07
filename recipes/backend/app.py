"""
app.py  –  Badimaa's Kitchen AI Chatbot Backend
Flask server with rule-based recipe Q&A + optional OpenAI integration

Run:  python app.py
API:  POST http://127.0.0.1:5000/chat
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import json, os, re

app = Flask(__name__)
CORS(app)

# ── Load recipe knowledge base ────────────────────────────────────────────────
_here = os.path.dirname(os.path.abspath(__file__))
with open(os.path.join(_here, "recipes.json"), encoding="utf-8") as f:
    RECIPES = json.load(f)

print(f"✅ Loaded {len(RECIPES)} recipes from recipes.json")


# ── Keyword search ────────────────────────────────────────────────────────────

def find_recipe(query: str):
    """Return the recipe dict that best matches the query, or None."""
    q = query.lower()
    best, best_score = None, 0
    for recipe in RECIPES.values():
        score = 0
        for kw in recipe.get("keywords", []):
            if kw.lower() in q:
                score += 2
        if recipe["name"].lower() in q:
            score += 5
        if score > best_score:
            best_score, best = score, recipe
    return best if best_score > 0 else None


def detect_qtype(query: str) -> str:
    """Detect what aspect of the recipe the user is asking about."""
    q = query.lower()

    # Ingredients — English + Hindi transliteration + Devanagari
    if any(w in q for w in [
        "ingredient", "need", "require", "samagri", "saamagri", "kya chahiye",
        "सामग्री", "क्या चाहिए", "चाहिए", "सामान", "सब्जियाँ"
    ]):
        return "ingredients"

    # Time — English + Hindi transliteration + Devanagari
    if any(w in q for w in [
        "time", "long", "minute", "hour", "kitna", "der", "samay",
        "समय", "कितना", "देर", "घंटे", "मिनट", "कितनी देर"
    ]):
        return "time"

    # Method — English + Hindi transliteration + Devanagari
    if any(w in q for w in [
        "method", "how", "cook", "make", "prepare", "step", "recipe", "kaise", "banao", "banaye",
        "रेसिपी", "कैसे", "विधि", "बनाएं", "बनाओ", "बनाना", "बनायें", "कैसे बनाएं", "कैसे बनाते"
    ]):
        return "method"

    # Tip — English + Hindi transliteration + Devanagari
    if any(w in q for w in [
        "tip", "trick", "secret", "advice", "salah", "suggestion",
        "टिप", "सलाह", "तरीका", "राज़", "सुझाव"
    ]):
        return "tip"

    # Serving — English + Hindi transliteration + Devanagari
    if any(w in q for w in [
        "serve", "serving", "khane ke saath", "eat with",
        "परोसें", "खाएं", "किसके साथ", "खाना"
    ]):
        return "serving"

    return "general"



def build_response(recipe: dict, qtype: str, lang: str) -> str:
    """Compose a natural-language answer, fully in the requested language."""
    name = recipe["name"] if lang == "en" else recipe.get("name_hi", recipe["name"])

    if qtype == "ingredients":
        # Use Hindi ingredients list if available
        ing_list = recipe.get("ingredients_hi", recipe["ingredients"]) if lang == "hi" \
                   else recipe["ingredients"]
        ing = "\n".join(f"• {i}" for i in ing_list)
        return (f"**{name}** के लिए सामग्री:\n\n{ing}"
                if lang == "hi" else
                f"For **{name}**, you will need:\n\n{ing}")

    if qtype == "time":
        t = recipe.get("time", "varies")
        return (f"**{name}** बनाने में लगभग **{t}** लगता है। 😊"
                if lang == "hi" else
                f"**{name}** takes approximately **{t}** to prepare. 😊")

    if qtype == "method":
        m = recipe.get("method_hi", recipe.get("method", "Method not available.")) if lang == "hi" \
            else recipe.get("method", "Method not available.")
        return (f"**{name} कैसे बनाएं:**\n\n{m}"
                if lang == "hi" else
                f"**How to make {name}:**\n\n{m}")

    if qtype == "tip":
        tip = recipe.get("tip_hi", recipe.get("tip", "")) if lang == "hi" \
              else recipe.get("tip", "No special tips yet!")
        return (f"💡 **{name} के लिए बड़ीमाँ की सलाह:** {tip}"
                if lang == "hi" else
                f"💡 **Badimaa's tip for {name}:** {tip}")

    if qtype == "serving":
        sv = recipe.get("serving_hi", recipe.get("serving", "")) if lang == "hi" \
             else recipe.get("serving", "Serve as you like!")
        return (f"**{name}** को इस तरह परोसें: {sv}"
                if lang == "hi" else
                f"**{name}** is best served like this: {sv}")

    # General overview
    t    = recipe.get("time", "?")
    tip  = recipe.get("tip_hi" if lang == "hi" else "tip", "")
    ings = recipe.get("ingredients_hi", recipe["ingredients"]) if lang == "hi" \
           else recipe["ingredients"]
    ing_preview = "، ".join(ings[:4]) if lang == "hi" else ", ".join(ings[:4])

    if lang == "hi":
        r  = f"🍽️ **{name}** — बड़ीमाँ की खास रेसिपी!\n\n"
        r += f"⏱️ समय: {t}\n"
        r += f"📋 मुख्य सामग्री: {', '.join(ings[:4])}...\n"
        if tip: r += f"\n💡 सलाह: {tip}"
    else:
        r  = f"🍽️ **{name}** — one of Badimaa's specials!\n\n"
        r += f"⏱️ Cook time: {t}\n"
        r += f"📋 Key ingredients: {ing_preview}...\n"
        if tip: r += f"\n💡 Tip: {tip}"
    return r



def list_recipes(lang: str) -> str:
    names = [r["name"] for r in RECIPES.values()]
    if lang == "en":
        return ("Here are all of Badimaa's recipes 🍲\n\n"
                + "\n".join(f"• {n}" for n in names)
                + "\n\nAsk me anything about any of these!")
    names_hi = [r.get("name_hi", r["name"]) for r in RECIPES.values()]
    return ("बड़ीमाँ की रसोई में ये सभी व्यंजन हैं 🍲\n\n"
            + "\n".join(f"• {n}" for n in names_hi)
            + "\n\nकिसी भी रेसिपी के बारे में पूछें!")


def fallback(lang: str) -> str:
    if lang == "en":
        return ("I'm not sure about that! 😊 You can ask me about:\n"
                "Methi Paratha, Bharwa Bhindi, Mix Veggie Aachar, "
                "Dahi Vada, Dal Tadka, Gulab Jamun or Kheer.")
    return ("मुझे यह नहीं पता! 😊 आप इनके बारे में पूछ सकते हैं:\n"
            "मेथी पराठा, भरवाँ भिंडी, मिक्स वेजी अचार, "
            "दही वड़ा, दाल तड़का, गुलाब जामुन या खीर।")


# ── Optional OpenAI integration ───────────────────────────────────────────────

def openai_reply(message: str, lang: str):
    """Return OpenAI reply if OPENAI_API_KEY is set, else None."""
    key = os.environ.get("OPENAI_API_KEY")
    if not key:
        return None
    try:
        import openai
        openai.api_key = key
        sys_prompt = (
            "You are Badimaa, a warm Indian grandmother who loves cooking. "
            "Answer cooking/recipe questions with care and warmth. "
            "Keep responses short and friendly. "
            f"Respond in {'Hindi' if lang == 'hi' else 'English'}."
        )
        resp = openai.ChatCompletion.create(
            model="gpt-3.5-turbo",
            messages=[
                {"role": "system", "content": sys_prompt},
                {"role": "user",   "content": message},
            ],
            max_tokens=300,
        )
        return resp.choices[0].message.content
    except Exception as e:
        print(f"[OpenAI error] {e}")
        return None


# ── Routes ────────────────────────────────────────────────────────────────────

@app.route("/chat", methods=["POST"])
def chat():
    data = request.get_json(silent=True) or {}
    message = (data.get("message") or "").strip()
    lang    = data.get("lang", "en")       # 'en' | 'hi'

    if not message:
        return jsonify({"reply": "Please type or speak a question! 😊"})

    # "list all recipes" type questions
    list_kw = [
        "all recipes", "what recipes", "what can", "show me", "list", "sabhi",
        "सभी", "सभी रेसिपी", "क्या रेसिपी", "लिस्ट", "बताओ"
    ]
    if any(kw in message.lower() for kw in list_kw):
        return jsonify({"reply": list_recipes(lang)})

    # Try OpenAI if configured
    oa = openai_reply(message, lang)
    if oa:
        return jsonify({"reply": oa})

    # Rule-based search
    recipe = find_recipe(message)
    if recipe:
        qtype = detect_qtype(message)
        return jsonify({"reply": build_response(recipe, qtype, lang)})

    return jsonify({"reply": fallback(lang)})


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "recipes": len(RECIPES)})


# ── Entry point ───────────────────────────────────────────────────────────────

if __name__ == "__main__":
    print("🥘  Badimaa's Kitchen AI Backend")
    print(f"📚  {len(RECIPES)} recipes loaded")
    print("🌐  http://127.0.0.1:5000")
    app.run(debug=True, port=5000)
