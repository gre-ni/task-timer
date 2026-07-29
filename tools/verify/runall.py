"""Run every Phase 5 suite plus the core regression in one sandbox."""
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SUITES = ["drive.py", "phase5_toast.py", "phase5_dialog.py", "phase5_delete.py",
          "phase5_timer.py", "phase5_pomodoro.py", "phase5_menu.py",
          "phase5_keys.py"]

totals = {}
for name in SUITES:
    print(f"\n{'#' * 60}\n# {name}\n{'#' * 60}")
    r = subprocess.run([sys.executable, os.path.join(HERE, name)],
                       capture_output=True, text=True, env=os.environ)
    out = r.stdout + r.stderr
    print(out[-2600:])
    line = [l for l in out.splitlines() if l.startswith("PASS ")]
    totals[name] = line[-1] if line else "DID NOT COMPLETE"

print(f"\n{'=' * 60}\nSUMMARY")
for k, v in totals.items():
    print(f"  {k:24s} {v}")
