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

# Curated project icons. Like the palette, the backend owns the semantic keys
# and the frontend owns which glyph renders for each (Remix Icon), so the
# icon library stays swappable without a data migration.
PROJECT_ICONS: list[dict[str, str]] = [
    {"key": "folder", "label": "Folder"},
    {"key": "quill", "label": "Writing"},
    {"key": "book", "label": "Reading"},
    {"key": "code", "label": "Code"},
    {"key": "palette", "label": "Design"},
    {"key": "music", "label": "Music"},
    {"key": "mic", "label": "Audio"},
    {"key": "camera", "label": "Photo"},
    {"key": "film", "label": "Video"},
    {"key": "outdoors", "label": "Outdoors"},
    {"key": "run", "label": "Running"},
    {"key": "bike", "label": "Cycling"},
    {"key": "fitness", "label": "Fitness"},
    {"key": "study", "label": "Study"},
    {"key": "briefcase", "label": "Work"},
    {"key": "home", "label": "Home"},
    {"key": "plant", "label": "Garden"},
    {"key": "cook", "label": "Cooking"},
    {"key": "language", "label": "Language"},
    {"key": "money", "label": "Finance"},
    {"key": "chat", "label": "Social"},
    {"key": "heart", "label": "Health"},
    {"key": "star", "label": "Personal"},
    {"key": "idea", "label": "Ideas"},
    {"key": "flask", "label": "Research"},
    {"key": "game", "label": "Games"},
    {"key": "pen", "label": "Craft"},
    {"key": "puzzle", "label": "Side project"},
]

ICON_KEYS: list[str] = [i["key"] for i in PROJECT_ICONS]
DEFAULT_ICON = "folder"

# Classic Pomodoro defaults (minutes / rounds). Client may override per-session.
POMODORO_DEFAULTS = {
    "work_minutes": 25,
    "short_break_minutes": 5,
    "long_break_minutes": 15,
    "rounds_before_long_break": 4,
}
