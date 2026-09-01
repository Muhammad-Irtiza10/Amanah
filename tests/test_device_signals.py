"""Throwaway script: calls Device Swap, Roaming Status, and Reachability
Status against the Nokia NaC sandbox simulator numbers.

Run with: python tests/test_device_signals.py
Requires a real NOKIA_NAC_API_KEY in .env.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from nac.client import check_device_swap, check_reachability, check_roaming_status, get_device_swap_date

DEVICE_SWAP_NUMBERS = {
    "+99999991000": "swapped=true",
    "+99999991001": "swapped=false",
}

ROAMING_NUMBERS = {
    "+99999991000": "roaming=true, countryCode=36, countryName=['HU']",
    "+99999991001": "roaming=false",
}

REACHABILITY_NUMBERS = {
    "+99999991000": "reachable=true, connectivity=['SMS']",
    "+99999991001": "reachable=true, connectivity=['DATA']",
    "+99999991002": "reachable=true, connectivity=['SMS','DATA']",
    "+99999991003": "reachable=false",
}


def main() -> None:
    print("=== Device Swap ===")
    for phone_number, expected in DEVICE_SWAP_NUMBERS.items():
        print(f"\n--- {phone_number} (expected {expected}) ---")
        print(f"check_device_swap: {check_device_swap(phone_number)}")
        print(f"get_device_swap_date: {get_device_swap_date(phone_number)}")

    print("\n=== Device Roaming Status ===")
    for phone_number, expected in ROAMING_NUMBERS.items():
        print(f"\n--- {phone_number} (expected {expected}) ---")
        print(f"check_roaming_status: {check_roaming_status(phone_number)}")

    print("\n=== Device Reachability Status ===")
    for phone_number, expected in REACHABILITY_NUMBERS.items():
        print(f"\n--- {phone_number} (expected {expected}) ---")
        print(f"check_reachability: {check_reachability(phone_number)}")


if __name__ == "__main__":
    main()
