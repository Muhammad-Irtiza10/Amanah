"""Groq (primary) / Gemini Flash (fallback) LLM wiring for the agent's
reasoning step, per PROJECT_BRIEF.md section 4 step 4.

This is the only place in the codebase that talks to an LLM — it's part of
the restricted "agent layer" (approved tools only: LangGraph, Groq, Gemini).
The ML risk scoring (ml/risk_engine.py) is separate original code and never
calls an LLM.
"""

import json
import os

from dotenv import load_dotenv

load_dotenv()

GROQ_MODEL = "openai/gpt-oss-120b"
GEMINI_MODEL = "gemini-flash-latest"

_groq_client = None


def _get_groq_client():
    global _groq_client
    if _groq_client is None:
        from groq import Groq

        api_key = os.getenv("GROQ_API_KEY")
        if not api_key or api_key == "your_key_here":
            raise RuntimeError("GROQ_API_KEY is not set — add your real key to .env")
        _groq_client = Groq(api_key=api_key)
    return _groq_client


def _call_groq(system_prompt: str, user_prompt: str) -> str:
    client = _get_groq_client()
    response = client.chat.completions.create(
        model=GROQ_MODEL,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        response_format={"type": "json_object"},
        temperature=0,
    )
    return response.choices[0].message.content


def _call_gemini(system_prompt: str, user_prompt: str) -> str:
    from google import genai
    from google.genai import types

    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key or api_key == "your_key_here":
        raise RuntimeError("GEMINI_API_KEY is not set — add your real key to .env")

    client = genai.Client(api_key=api_key)
    response = client.models.generate_content(
        model=GEMINI_MODEL,
        contents=user_prompt,
        config=types.GenerateContentConfig(
            system_instruction=system_prompt,
            response_mime_type="application/json",
        ),
    )
    return response.text


def call_llm_json(system_prompt: str, user_prompt: str) -> dict:
    """Call Groq first; fall back to Gemini Flash if Groq errors or rate-limits.

    Both prompts must ask for strict JSON output; this returns it parsed.
    """
    try:
        raw = _call_groq(system_prompt, user_prompt)
    except Exception as exc:
        print(f"[agent/llm] Groq failed ({exc}), falling back to Gemini")
        raw = _call_gemini(system_prompt, user_prompt)

    return json.loads(raw)
