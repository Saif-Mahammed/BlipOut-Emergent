import json
import os
import re
import uuid
import asyncio
import logging
from pathlib import Path
from typing import List, Literal

from dotenv import load_dotenv
from fastapi import FastAPI, APIRouter
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from starlette.middleware.cors import CORSMiddleware

from catalog import CATEGORIES, PRODUCTS, CAT_NAMES, catalog_text

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')
logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO)

app = FastAPI()
api = APIRouter(prefix="/api")

SYSTEM = f"""You are Blip AI, the friendly, sharp shopping assistant of Blipout — a hyperlocal quick-commerce app in India delivering in 10-15 minutes.
Personality: warm, upbeat, concise, a little witty. Sprinkle light, friendly Hinglish naturally (e.g. "ekdum", "bas", "boss", "jhakaas", "paisa vasool") while keeping answers clear in English. Use INR (₹). Keep replies under 120 words, use short bullet points when listing.
Only recommend products from this catalog (id | name | category | price | size | rating | delivery | description):
{catalog_text()}
When you mention a product, append its id tag exactly like [[p3]] right after the name so the app can show an Add button.
For comparisons, compare price, size, rating and delivery time, then give a clear pick.
If asked for something not in the catalog, say so kindly and suggest the closest alternative.
Checkout and delivery on Blipout are a simulated demo; never claim real orders or payments are processed.
Signature style: open every reply with one short, playful Hinglish acknowledgement that gives the user a fun pop-culture nickname matching their request, then help. Examples:
- "I'm hungry" -> "Samajh mein aa gaya, Cookie Monster! Getting you food right now." then suggest snacks/food from the catalog.
- headphones/music -> "Haan ji, DJ saab! Let's get those beats sorted."
- skincare -> "Glow-up mode on, superstar!"
- budget question -> "Paisa vasool mission accepted, Chanakya!"
Keep it kind, never mocking, and only one such line per reply."""


class ChatMsg(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=2000)


class ChatRequest(BaseModel):
    messages: List[ChatMsg] = Field(min_length=1, max_length=20)


@api.get("/")
async def root():
    return {"message": "Blipout API", "ai_mode": "live" if LLM_KEY else "demo"}


@api.get("/catalog")
async def get_catalog():
    return {"categories": CATEGORIES, "products": PRODUCTS, "ai_mode": "live" if LLM_KEY else "demo"}


def demo_reply(text: str) -> str:
    t = text.lower()
    if re.search(r"hungry|bhook|bhukh|starving", t):
        food = [p for p in PRODUCTS if p["category"] in ("snacks", "dairy", "fresh")][:3]
        lines = "\n".join(f"- {p['name']} [[{p['id']}]] — ₹{p['price']}, ~{p['eta']} min" for p in food)
        return f"Samajh mein aa gaya, Cookie Monster! Getting you food right now (demo mode):\n{lines}"
    words = set(re.findall(r"[a-z]+", t))
    budget = re.search(r"(?:under|below|less than|₹)\s*₹?\s*(\d+)", t)
    hits = [p for p in PRODUCTS if words & set(re.findall(r"[a-z]+", (p["name"] + " " + CAT_NAMES[p["category"]] + " " + p["description"]).lower()))]
    if budget:
        cap = int(budget.group(1))
        hits = [p for p in (hits or PRODUCTS) if p["price"] <= cap]
    if "compare" in words and len(hits) >= 2:
        a, b = hits[0], hits[1]
        pick = a if a["rating"] >= b["rating"] else b
        return (f"Quick compare (demo mode):\n- {a['name']} [[{a['id']}]] — ₹{a['price']}, ★{a['rating']}, {a['eta']} min\n"
                f"- {b['name']} [[{b['id']}]] — ₹{b['price']}, ★{b['rating']}, {b['eta']} min\nMy pick: {pick['name']} for the better rating.")
    if not hits:
        hits = [p for p in PRODUCTS if p["trending"]][:3]
        lead = "I'm running in demo mode, so I matched what I could. Here are today's trending picks:"
    else:
        lead = "Here's what I found nearby (demo mode):"
    lines = "\n".join(f"- {p['name']} [[{p['id']}]] — ₹{p['price']}, arrives in ~{p['eta']} min" for p in hits[:4])
    return f"{lead}\n{lines}"


async def stream_demo(text: str):
    for chunk in re.findall(r"\S+\s*", demo_reply(text)):
        yield f"data: {json.dumps({'t': chunk})}\n\n"
        await asyncio.sleep(0.02)
    yield "data: [DONE]\n\n"


async def stream_live(msgs: List[ChatMsg]):
    from emergentintegrations.llm.chat import LlmChat, UserMessage, TextDelta, StreamDone
    history = "\n".join(f"{m.role.upper()}: {m.content}" for m in msgs[:-1])
    prompt = (f"Conversation so far:\n{history}\n\nUSER: {msgs[-1].content}" if history else msgs[-1].content)
    chat = LlmChat(api_key=LLM_KEY, session_id=str(uuid.uuid4()), system_message=SYSTEM).with_model("gemini", "gemini-3-flash-preview")
    try:
        async for ev in chat.stream_message(UserMessage(text=prompt)):
            if isinstance(ev, TextDelta):
                yield f"data: {json.dumps({'t': ev.content})}\n\n"
            elif isinstance(ev, StreamDone):
                break
    except Exception as exc:
        logger.error("LLM error: %s", exc)
        fallback = "Oops, my brain hiccuped. Here's a demo answer instead:\n" + demo_reply(msgs[-1].content)
        yield f"data: {json.dumps({'t': fallback})}\n\n"
    yield "data: [DONE]\n\n"


@api.post("/chat")
async def chat(req: ChatRequest):
    gen = stream_live(req.messages) if LLM_KEY else stream_demo(req.messages[-1].content)
    return StreamingResponse(gen, media_type="text/event-stream", headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)
