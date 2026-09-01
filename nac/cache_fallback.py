"""Cached known-good NaC responses for demo-safe degradation.

Nokia's sandbox can be slow or rate-limited during judging. Every function
here returns the exact shape its live nac.client counterpart returns, built
from the confirmed simulator-number responses in PROJECT_BRIEF.md section 5a,
so callers can swap live <-> cached without changing what they get back.
Timestamps are computed relative to "now" so cached responses still look
fresh no matter when the demo actually runs.
"""

from datetime import datetime, timedelta, timezone


def _iso(hours_ago: float) -> str:
    return (datetime.now(timezone.utc) - timedelta(hours=hours_ago)).isoformat()


# --- Number Verification ---

NUMBER_VERIFICATION_CACHE: dict[str, bool] = {
    "+99999991000": True,
    "+99999991001": False,
}


def verify_number_cached(phone_number: str) -> bool:
    """Cached Number Verification outcome for a known simulator number.

    Unknown numbers default to False (unverified) — the safer default for a
    fraud-prevention signal that can't be confirmed.
    """
    return NUMBER_VERIFICATION_CACHE.get(phone_number, False)


# --- SIM Swap ---

SIM_SWAP_CACHE = {
    "+99999991000": {"swapped": True, "swap_hours_ago": 3},
    "+99999991001": {"swapped": False, "swap_hours_ago": 720},
}
_SIM_SWAP_DEFAULT = {"swapped": False, "swap_hours_ago": 720}


def check_sim_swap_cached(phone_number: str) -> dict:
    """Cached SIM Swap check for a known simulator number."""
    entry = SIM_SWAP_CACHE.get(phone_number, _SIM_SWAP_DEFAULT)
    return {"swapped": entry["swapped"]}


def get_sim_swap_date_cached(phone_number: str) -> dict:
    """Cached SIM Swap latest-change date for a known simulator number."""
    entry = SIM_SWAP_CACHE.get(phone_number, _SIM_SWAP_DEFAULT)
    return {"latestSimChange": _iso(entry["swap_hours_ago"])}


# --- Device Swap ---

DEVICE_SWAP_CACHE = {
    "+99999991000": {"swapped": True, "swap_hours_ago": 5},
    "+99999991001": {"swapped": False, "swap_hours_ago": 480},
}
_DEVICE_SWAP_DEFAULT = {"swapped": False, "swap_hours_ago": 480}


def check_device_swap_cached(phone_number: str) -> dict:
    """Cached Device Swap check for a known simulator number."""
    entry = DEVICE_SWAP_CACHE.get(phone_number, _DEVICE_SWAP_DEFAULT)
    return {"swapped": entry["swapped"]}


def get_device_swap_date_cached(phone_number: str) -> dict:
    """Cached Device Swap latest-change date for a known simulator number."""
    entry = DEVICE_SWAP_CACHE.get(phone_number, _DEVICE_SWAP_DEFAULT)
    return {"latestDeviceChange": _iso(entry["swap_hours_ago"])}


# --- Device Roaming Status ---

ROAMING_CACHE = {
    "+99999991000": {"roaming": True, "countryCode": 36, "countryName": ["HU"]},
    "+99999991001": {"roaming": False},
}


def check_roaming_status_cached(phone_number: str) -> dict:
    """Cached Roaming Status for a known simulator number."""
    entry = ROAMING_CACHE.get(phone_number, {"roaming": False})
    result = {
        "phoneNumber": phone_number,
        "lastStatusTime": _iso(0),
        "roaming": entry["roaming"],
    }
    if entry["roaming"]:
        result["countryCode"] = entry["countryCode"]
        result["countryName"] = entry["countryName"]
    return result


# --- Device Reachability Status ---

REACHABILITY_CACHE = {
    "+99999991000": {"reachable": True, "connectivity": ["SMS"]},
    "+99999991001": {"reachable": True, "connectivity": ["DATA"]},
    "+99999991002": {"reachable": True, "connectivity": ["SMS", "DATA"]},
    "+99999991003": {"reachable": False},
}


def check_reachability_cached(phone_number: str) -> dict:
    """Cached Reachability Status for a known simulator number."""
    entry = REACHABILITY_CACHE.get(phone_number, {"reachable": False})
    result = {
        "phoneNumber": phone_number,
        "lastStatusTime": _iso(0),
        "reachable": entry["reachable"],
    }
    if entry["reachable"]:
        result["connectivity"] = entry["connectivity"]
    return result
