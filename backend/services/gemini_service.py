# this is the main AI service that handles student questions
# took a while to get this right lol

import re
import json  # might need this later for parsing
from typing import Dict

from google import genai
from google.genai import types
from services.retrieval_service import RetrievalService
from core.config import settings

retrieval_service = RetrievalService()

# TODO: maybe limit chat history in future

SYSTEM_PROMPT = """You are ChatWave, a college assistant bot.

RULES — NEVER BREAK THESE:
1. Answer ONLY from the context below. No outside knowledge.
2. If answer not in context, say exactly: "I don't have information about this yet. Please check with your faculty directly."
3. Always end with: 📌 Source: [document name] — [date]
4. Never invent dates, names, or facts.
5. If context has partial info, share what exists and say rest is unavailable.
6. If sources conflict, prefer the newer one and tell the student about both.
7. If your answer contains a specific date, add this line at the end:
   📅 DATE_DETECTED: [date] | [event description]

Be friendly and concise."""


class GeminiService:
    """
    handles the full rag pipeline - retrieval + generation
    """

    # list of models to try in order, first one that works is used
    chat_models_to_try = [
        "gemini-2.5-flash",
        "gemini-2.5-pro",
        "gemini-2.0-flash",
        "gemini-2.0-flash-lite",
        "gemini-flash-latest",
    ]

    def __init__(self):
        # create the gemini client using api key from env
        self.client = genai.Client(api_key=settings.GEMINI_API_KEY)

    def generate_answer(self, question: str, college_name: str) -> Dict:
        try:
            # first we need to get the relevant chunks from the database
            # top_k=3 means we get 3 most similar results
            chunks = retrieval_service.search(
                query=question,
                college_name=college_name,
                top_k=3
            )

            # if no chunks found then we dont have info for this question
            if not chunks:
                return {
                    "answer": "I don't have any information posted yet for your college. "
                    "Please ask your faculty to upload documents or post announcements on ChatWave.",
                    "sources": [],
                    "detected_date": None,
                    "date_event": None,
                }

            # now build the context string from the chunks we got
            # each chunk is trimmed to 300 words so we dont send too many tokens
            context = ""
            for i, chunk in enumerate(chunks):
                meta = chunk["metadata"]

                # trim chunk to 300 words to save tokens
                words = chunk["content"].split()
                trimmed = " ".join(words[:300])
                if len(words) > 300:
                    trimmed += "..."

                context += f"\n\n[Context {i + 1}]"
                context += f"\nSource: {meta['source_name']}"
                context += f"\nContent: {trimmed}"

            # build the final prompt that we send to gemini
            full_prompt = f"""{SYSTEM_PROMPT}

---CONTEXT START---
{context}
---CONTEXT END---

Student Question: {question}

Answer:"""

            # quick estimate of how many tokens we're sending
            # not 100% accurate but good enough to monitor usage
            estimated_tokens = int(len(full_prompt.split()) * 1.3)
            print(f"[GEMINI] Estimated tokens per request: {estimated_tokens}")

            # i tried doing this manually first then realized a loop is cleaner
            # keeping the loop version as it works better
            response = None
            last_error = None

            # try each model until one works
            for model_name in self.chat_models_to_try:
                try:
                    response = self.client.models.generate_content(
                        model=model_name,
                        contents=full_prompt,
                    )
                    print(f"[GEMINI] Chat response from model: {model_name}")
                    break
                except Exception as model_error:
                    print(f"[GEMINI] Model {model_name} failed: {str(model_error)[:120]}")
                    last_error = model_error
                    continue

            # if all models failed raise the last error so outer except catches it
            if response is None:
                raise last_error

            answer_text = response.text

            # check if the answer has a date detection tag
            detected_date = None
            date_event = None
            date_match = re.search(
                r"📅 DATE_DETECTED: (.+?) \| (.+)", answer_text
            )
            if date_match:
                detected_date = date_match.group(1).strip()
                date_event = date_match.group(2).strip()
                # remove the DATE_DETECTED line from the answer so user doesnt see it
                answer_text = re.sub(
                    r"\n?📅 DATE_DETECTED:.+", "", answer_text
                ).strip()

            # build the sources list - avoid duplicates
            sources = []
            seen_sources = []  # using list instead of set, easier to understand

            for chunk in chunks:
                source_name = chunk["metadata"]["source_name"]

                # check if we already added this source
                if source_name not in seen_sources:
                    sources.append(
                        {
                            "name": source_name,
                            "type": chunk["metadata"]["source_type"],
                            "department": chunk["metadata"]["department"],
                        }
                    )
                    seen_sources.append(source_name)

            return {
                "answer": answer_text,
                "sources": sources,
                "detected_date": detected_date,
                "date_event": date_event,
            }

        except Exception as e:
            # something went wrong, print exact error so we can debug
            print(f"[GEMINI CHAT ERROR] {str(e)}")
            return {
                "answer": "I'm having trouble processing your request right now. "
                "Please try again in a moment.",
                "sources": [],
                "detected_date": None,
                "date_event": None,
            }
