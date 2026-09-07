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


SUPPORTED_SIGNALS = [
    "sim_swap",
    "device_swap",
    "roaming",
    "reachability",
    "number_verification",
]

DETERMINISTIC_FALLBACK_REASONING = (
    "Deterministic fallback used because external LLM providers were unavailable. "
    "Signals selected from transaction risk context."
)


def deterministic_signal_selector(transaction: dict | None = None) -> dict:
    """Deterministic local safety policy for selecting CAMARA signals when
    external LLM providers are unavailable.

    Thresholds are calibrated against normal vs. fraud distributions in
    ml/data/generate_synthetic.py and ml/risk_engine.py:
    - Normal daytime transfers: 06:00 to 22:00, amount < $500, novelty < 0.5
    - Elevated-risk: single anomaly (novelty >= 0.5, odd hour <6 or >=23, or amount >= $500)
    - High-risk: multiple compounding risk flags (high amount + new beneficiary, etc.)
    """
    if not transaction:
        return {
            "signals": list(SUPPORTED_SIGNALS),
            "reasoning": DETERMINISTIC_FALLBACK_REASONING,
        }

    amount = float(transaction.get("amount", 0.0))
    hour_of_day = int(transaction.get("hour_of_day", 12))
    beneficiary_novelty = float(transaction.get("beneficiary_novelty", 0.0))

    is_elevated_amount = amount >= 500.0
    is_high_amount = amount >= 1500.0
    is_unusual_hour = hour_of_day < 6 or hour_of_day >= 23
    is_new_beneficiary = beneficiary_novelty >= 0.5

    # HIGH-RISK: combination of high amount, new beneficiary, or unusual hour
    if (
        (is_high_amount and is_new_beneficiary)
        or (is_new_beneficiary and is_unusual_hour)
        or (is_high_amount and is_unusual_hour)
    ):
        signals = ["sim_swap", "device_swap", "roaming", "reachability", "number_verification"]
    # ELEVATED-RISK: any single risk flag
    elif is_new_beneficiary or is_unusual_hour or is_elevated_amount:
        signals = ["sim_swap", "device_swap", "roaming", "reachability"]
    # LOWER-RISK: ordinary amount, normal transaction hour, established beneficiary
    else:
        signals = ["number_verification"]

    return {
        "signals": signals,
        "reasoning": DETERMINISTIC_FALLBACK_REASONING,
    }


def call_llm_json(system_prompt: str, user_prompt: str, transaction: dict | None = None) -> dict:
    """Call Groq first; fall back to Gemini Flash if Groq errors or rate-limits.
    If both external LLM providers fail or are unavailable, fall back to
    deterministic signal selection based on transaction risk context.

    Both external prompts ask for strict JSON output; this returns it parsed.
    """
    # 1. Primary: Groq
    try:
        raw = _call_groq(system_prompt, user_prompt)
        parsed = json.loads(raw)
        print("[agent/llm] signal_selector=groq")
        return parsed
    except Exception as exc:
        print(f"[agent/llm] Groq failed ({exc.__class__.__name__}), falling back to Gemini")

    # 2. Secondary: Gemini Flash
    try:
        raw = _call_gemini(system_prompt, user_prompt)
        parsed = json.loads(raw)
        print("[agent/llm] signal_selector=gemini")
        return parsed
    except Exception as exc:
        print(f"[agent/llm] Gemini failed ({exc.__class__.__name__}), falling back to deterministic safety policy")

    # 3. Deterministic Safety Fallback (Zero external network/credential dependencies)
    print("[agent/llm] signal_selector=deterministic_fallback")
    return deterministic_signal_selector(transaction)
