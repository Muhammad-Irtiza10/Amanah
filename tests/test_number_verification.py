"""Manual test script for CAMARA Number Verification (fast-flow OAuth).

This flow requires a real browser redirect, so it can't run fully unattended.
Before running, start the FastAPI app in another terminal so it can receive
the redirect:

    .venv/Scripts/python.exe -m uvicorn api.main:app --reload

Then run this script: python tests/test_number_verification.py
For each simulator number it prints an authorization URL — open it in a
browser, complete the (silent) fast-flow auth, and paste back the `code`
and `state` shown by the /redirect response.
"""

import secrets
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from nac.client import build_authorization_url, verify_number

REDIRECT_URI = "http://localhost:8000/redirect"

SIMULATOR_NUMBERS = {
    "+99999991000": "verified=true",
    "+99999991001": "verified=false",
}


def main() -> None:
    for phone_number, expected in SIMULATOR_NUMBERS.items():
        print(f"\n--- {phone_number} (expected {expected}) ---")

        state = secrets.token_urlsafe(16)
        nonce = secrets.token_urlsafe(16)
        auth_url = build_authorization_url(phone_number, REDIRECT_URI, state, nonce)

        print(f"Open this URL in a browser:\n{auth_url}")
        code = input("Paste the 'code' from the /redirect response: ").strip()
        returned_state = input("Paste the 'state' from the /redirect response (or press Enter to reuse the generated one): ").strip()
        if not returned_state:
            returned_state = state

        verified = verify_number(code, returned_state, phone_number)
        print(f"verify_number: verified={verified}")


if __name__ == "__main__":
    main()
