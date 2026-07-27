"""Shared constants: the pastel tag palette and Pomodoro defaults.

Exposed to the frontend via GET /meta so both ends agree.
"""

# Limited pastel palette. `key` is stored on projects; `hex` is a reference
# swatch (the frontend owns the actual rendered CSS variables).
PALETTE: list[dict[str, str]] = [
    {"key": "rose", "label": "Rose", "hex": "#F7C9D3"},
    {"key": "peach", "label": "Peach", "hex": "#FAD7BD"},
    {"key": "amber", "label": "Amber", "hex": "#F6E2A8"},
    {"key": "sage", "label": "Sage", "hex": "#CBE3C4"},
    {"key": "mint", "label": "Mint", "hex": "#BFE6DA"},
    {"key": "sky", "label": "Sky", "hex": "#C3DDF3"},
    {"key": "lilac", "label": "Lilac", "hex": "#D8CFF0"},
    {"key": "slate", "label": "Slate", "hex": "#D2D6DE"},
]

PALETTE_KEYS: list[str] = [c["key"] for c in PALETTE]
DEFAULT_COLOR = "sky"

# Classic Pomodoro defaults (minutes / rounds). Client may override per-session.
POMODORO_DEFAULTS = {
    "work_minutes": 25,
    "short_break_minutes": 5,
    "long_break_minutes": 15,
    "rounds_before_long_break": 4,
}
