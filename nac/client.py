"""Nokia Network-as-Code API clients: SIM Swap (raw CAMARA passthrough) and
Number Verification (network_as_code SDK, fast-flow OAuth)."""

import json
import os
import urllib.parse
from pathlib import Path

import requests
from dotenv import load_dotenv
from network_as_code import NetworkAsCodeApi

load_dotenv()

BASE_URL = "https://network-as-code.p-eu.apihub.nokia.io/passthrough/camara/v1/sim-swap/sim-swap/v0"
RAPIDAPI_HOST = "network-as-code.nokia.rapidapi.com"
TIMEOUT_SECONDS = 10


def _headers() -> dict:
    api_key = os.getenv("NOKIA_NAC_API_KEY")
    if not api_key or api_key == "your_key_here":
        raise RuntimeError("NOKIA_NAC_API_KEY is not set — add your real key to .env")
    return {
        "x-rapidapi-host": RAPIDAPI_HOST,
        "x-rapidapi-key": api_key,
        "Content-Type": "application/json",
    }


def _post(base_url: str, path: str, body: dict) -> dict:
    url = f"{base_url}/{path}"
    try:
        response = requests.post(url, json=body, headers=_headers(), timeout=TIMEOUT_SECONDS)
    except requests.RequestException as exc:
        return {"error": "request_failed", "detail": str(exc)}

    if response.status_code != 200:
        return {"error": f"http_{response.status_code}", "detail": response.text}

    return response.json()


def check_sim_swap(phone_number: str, max_age: int = 240) -> dict:
    """Check whether the SIM for phone_number has been swapped in the last max_age hours."""
    return _post(BASE_URL, "check", {"phoneNumber": phone_number, "maxAge": max_age})


def get_sim_swap_date(phone_number: str) -> dict:
    """Retrieve the timestamp of the latest SIM swap for phone_number."""
    return _post(BASE_URL, "retrieve-date", {"phoneNumber": phone_number})


# --- Device Swap (raw CAMARA passthrough, same pattern as SIM Swap) ---

DEVICE_SWAP_BASE_URL = "https://network-as-code.p-eu.apihub.nokia.io/passthrough/camara/v1/device-swap/device-swap/v1"


def check_device_swap(phone_number: str, max_age: int = 120) -> dict:
    """Check whether the device for phone_number has been swapped in the last max_age hours."""
    return _post(DEVICE_SWAP_BASE_URL, "check", {"phoneNumber": phone_number, "maxAge": max_age})


def get_device_swap_date(phone_number: str) -> dict:
    """Retrieve the timestamp of the latest device swap for phone_number."""
    return _post(DEVICE_SWAP_BASE_URL, "retrieve-date", {"phoneNumber": phone_number})


# --- Number Verification (network_as_code SDK, CAMARA fast-flow OAuth) ---

_sdk_client: NetworkAsCodeApi | None = None

# Pending authorization `state` values, persisted to disk so the /redirect
# route (running in a separate uvicorn process) can validate them.
_STATE_STORE_PATH = Path(__file__).resolve().parent / ".pending_auth_state.json"


def _get_sdk_client() -> NetworkAsCodeApi:
    global _sdk_client
    if _sdk_client is None:
        api_key = os.getenv("NOKIA_NAC_API_KEY")
        if not api_key or api_key == "your_key_here":
            raise RuntimeError("NOKIA_NAC_API_KEY is not set — add your real key to .env")
        _sdk_client = NetworkAsCodeApi(rapidapi_host=RAPIDAPI_HOST, api_key=api_key)
    return _sdk_client


def _load_pending_states() -> set:
    if _STATE_STORE_PATH.exists():
        return set(json.loads(_STATE_STORE_PATH.read_text()))
    return set()


def _save_pending_states(states: set) -> None:
    _STATE_STORE_PATH.write_text(json.dumps(list(states)))


def get_client_credentials() -> tuple[str, str]:
    """Fetch the NaC client_id and client_secret for this API key."""
    result = _get_sdk_client().oauth.get_client_credentials()
    return result.client_id, result.client_secret


def get_fast_flow_auth_endpoint() -> str:
    """Fetch the fast-flow CSP authorization endpoint from NaC well-known metadata."""
    result = _get_sdk_client().well_known_metadata.get_oauth_authorization_server()
    return result.fast_flow_csp_auth_endpoint


def build_authorization_url(phone_number: str, redirect_uri: str, state: str, nonce: str) -> str:
    """Build the fast-flow authorization URL for verifying phone_number.

    Registers `state` so the /redirect callback can validate it later.
    """
    auth_endpoint = get_fast_flow_auth_endpoint()
    client_id, _ = get_client_credentials()

    params = {
        "scope": "dpv:FraudPreventionAndDetection number-verification:verify",
        "response_type": "code",
        "client_id": client_id,
        "redirect_uri": redirect_uri,
        "login_hint": phone_number,
        "prompt": "none",
        "state": state,
        "nonce": nonce,
    }

    pending = _load_pending_states()
    pending.add(state)
    _save_pending_states(pending)

    return f"{auth_endpoint}?{urllib.parse.urlencode(params)}"


def validate_state(state: str) -> bool:
    """Consume and validate a `state` value issued by build_authorization_url."""
    pending = _load_pending_states()
    if state not in pending:
        return False
    pending.discard(state)
    _save_pending_states(pending)
    return True


def verify_number(code: str, state: str, phone_number: str) -> bool:
    """Verify phone_number against the device that completed the fast-flow auth."""
    response = _get_sdk_client().number_verification.verify(state=state, code=code, phone_number=phone_number)
    return response.device_phone_number_verified


# --- Device Roaming Status & Reachability Status (network_as_code SDK) ---
#
# Unlike SIM Swap / Device Swap, these go through NaC's native device-status
# endpoints rather than the generic CAMARA passthrough, so they're called via
# the SDK (confirmed against the installed package) instead of raw REST.

def check_roaming_status(phone_number: str) -> dict:
    """Get the current roaming status and country info for phone_number."""
    response = _get_sdk_client().device_status.retrieve_roaming_status(device={"phone_number": phone_number})

    result = {
        "phoneNumber": response.device.phone_number if response.device else phone_number,
        "lastStatusTime": response.last_status_time.isoformat(),
        "roaming": response.roaming,
    }
    if response.country_code is not None:
        result["countryCode"] = response.country_code
    if response.country_name is not None:
        result["countryName"] = response.country_name
    return result


def check_reachability(phone_number: str) -> dict:
    """Get the current reachability status for phone_number."""
    response = _get_sdk_client().device_status.retrieve_reachability_status(device={"phone_number": phone_number})

    result = {
        "phoneNumber": response.device.phone_number if response.device else phone_number,
        "lastStatusTime": response.last_status_time.isoformat(),
        "reachable": response.reachable,
    }
    if response.connectivity is not None:
        result["connectivity"] = list(response.connectivity)
    return result
