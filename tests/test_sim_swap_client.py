"""Throwaway script: calls nac.client against the Nokia NaC sandbox simulator numbers.

Run with: python tests/test_sim_swap_client.py
Requires a real NOKIA_NAC_API_KEY in .env.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from nac.client import check_sim_swap, get_sim_swap_date

SIMULATOR_NUMBERS = {
    "+99999991000": "swapped=true",
    "+99999991001": "swapped=false",
}


def main() -> None:
    for phone_number, expected in SIMULATOR_NUMBERS.items():
        print(f"\n--- {phone_number} (expected {expected}) ---")

        check_result = check_sim_swap(phone_number)
        print(f"check_sim_swap: {check_result}")

        date_result = get_sim_swap_date(phone_number)
        print(f"get_sim_swap_date: {date_result}")


if __name__ == "__main__":
    main()
