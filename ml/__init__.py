import os
import platform

# On macOS Apple Silicon, XGBoost's OpenMP thread initialization can trigger
# an EXC_BAD_ACCESS segmentation fault when unpickling the serialized ensemble
# artifact. Constrain OpenMP to one thread by default on Apple Silicon while
# respecting any explicit user override.
if platform.system() == "Darwin" and platform.machine() == "arm64":
    os.environ.setdefault("OMP_NUM_THREADS", "1")
