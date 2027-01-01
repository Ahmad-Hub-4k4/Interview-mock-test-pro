"""The drawings: every job role has its own chair, and interviews happen in a room.

Each function returns SVG text. Use img() to put one on a page.
"""
import base64

INK, WALL, FLOOR = "#1B1B3A", "#3345D6", "#1B1F5E"
MARIGOLD, CORAL, MINT, PLUM, SKY = "#FFB52E", "#F4623F", "#22AD84", "#9A5BD6", "#56B9EC"

# Side views facing right, standing on y=146 in a 120 x 150 box.
# {c} is the seat colour and {l} is the leg colour.
CHAIRS = {
    # Moulded shell on splayed legs
    "Python Developer": (MARIGOLD, """
        <path d="M50 94 36 146M82 94 96 146M42 124H90" stroke="{l}" stroke-width="5" fill="none" stroke-linecap="round"/>
        <path d="M25 22c-7 0-10 6-8 13l14 48c3 9 9 14 19 14h42c10 0 11-13 1-14l-34-4c-6-1-9-4-11-10L37 32c-2-7-6-10-12-10Z" fill="{c}"/>"""),
    # Tall stool with a low back
    "Web Developer": (CORAL, """
        <path d="M42 70 30 146M80 70 92 146M35 116H87M36 66 30 36" stroke="{l}" stroke-width="5" fill="none" stroke-linecap="round"/>
        <rect x="20" y="22" width="16" height="30" rx="8" fill="{c}"/>
        <rect x="28" y="60" width="66" height="15" rx="7.5" fill="{c}"/>"""),
    # Desk chair on wheels
    "Data Analyst": (MINT, """
        <path d="M60 94V126M30 136 60 126 90 136M32 74 28 92H50" stroke="{l}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="30" cy="140" r="6" fill="{l}"/><circle cx="60" cy="140" r="6" fill="{l}"/><circle cx="90" cy="140" r="6" fill="{l}"/>
        <path d="M48 62H80M66 62V84" stroke="{l}" stroke-width="6" stroke-linecap="round"/>
        <rect x="20" y="16" width="17" height="62" rx="8.5" fill="{c}"/>
        <rect x="28" y="82" width="68" height="16" rx="8" fill="{c}"/>"""),
    # Deep armchair
    "AI Engineer": (PLUM, """
        <path d="M30 130 26 146M92 130 96 146" stroke="{l}" stroke-width="6" stroke-linecap="round"/>
        <path d="M14 42c0-10 7-16 15-16s14 5 15 14l5 48h45c9 0 14 6 14 14v18c0 8-5 13-13 13H34c-9 0-14-5-15-14Z" fill="{c}"/>
        <path d="M48 94H96" stroke="#FFFFFF" stroke-opacity=".45" stroke-width="6" stroke-linecap="round"/>"""),
    # Bent steel tube, no back legs
    "Software Engineer": (SKY, """
        <path d="M26 20 38 90H86Q94 90 94 98V138Q94 146 86 146H30" stroke="{l}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M21 24a7 7 0 0 1 14-2l7 36a7 7 0 0 1-14 3Z" fill="{c}"/>
        <rect x="36" y="78" width="60" height="14" rx="7" fill="{c}"/>"""),
}

# The person asking the questions always gets this one.
INTERVIEWER = """
    <path d="M58 98 40 146M58 98 82 146" stroke="{l}" stroke-width="6" stroke-linecap="round"/>
    <path d="M18 16a10 10 0 0 1 20-2l9 66h44a10 10 0 0 1 0 20H40c-8 0-12-5-13-12Z" fill="{c}"/>"""


def _svg(width, height, body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" '
            f'width="{width}" height="{height}">{body}</svg>')


def role_colour(role):
    return CHAIRS[role][0]


def _chair(role, legs, colour=None):
    own_colour, shape = CHAIRS[role]
    return shape.format(c=colour or own_colour, l=legs)


def chair(role, legs="#7C80A8", colour=None):
    return _svg(120, 150, _chair(role, legs, colour))


def interviewer(colour=WALL, legs="#7C80A8"):
    """Turned round, so it faces the candidate."""
    return _svg(120, 150, f'<g transform="translate(120 0) scale(-1 1)">'
                          f"{INTERVIEWER.format(c=colour, l=legs)}</g>")


def logo(second=WALL):
    """Two chairs facing each other. The gap between them is the interview."""
    seat = '<path d="M5 6v17h13M7 23v12M17 23v12" stroke="{c}" stroke-width="5.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
    return _svg(52, 40, seat.format(c=MARIGOLD)
                + f'<g transform="translate(52 0) scale(-1 1)">{seat.format(c=second)}</g>')


def room(role):
    """The interview room: 640 x 460, with the floor starting at y=359."""
    legs = "#C9CEFF"
    return _svg(640, 460, f"""
        <style>
            .in {{ animation: sit .9s cubic-bezier(.2,.8,.2,1) both }}
            @keyframes sit {{ from {{ transform: translateX(-70px) }} }}
            @media (prefers-reduced-motion: reduce) {{ .in {{ animation: none }} }}
        </style>
        <path d="M282 118 196 359H444L358 118Z" fill="#4254E4"/>
        <rect y="359" width="640" height="101" fill="{FLOOR}"/>
        <ellipse cx="320" cy="420" rx="250" ry="24" fill="#2A2F7C"/>
        <path d="M320 0V72" stroke="{INK}" stroke-width="4"/>
        <path d="M262 118a58 50 0 0 1 116 0Z" fill="{CORAL}"/>
        <path d="M304 118a16 13 0 0 0 32 0Z" fill="#FFE7B0"/>
        <circle cx="520" cy="92" r="36" fill="#FFFFFF"/>
        <path d="M520 68V92L536 102" stroke="{INK}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <g transform="translate(90 58)">
            <rect width="92" height="72" rx="3" fill="{INK}"/><rect x="7" y="7" width="78" height="58" fill="#FFFFFF"/>
            <path d="M16 16h30v20H28l-7 7v-7h-5Z" fill="{MINT}"/><path d="M76 32H48v18h16l7 7v-7h5Z" fill="{MARIGOLD}"/>
        </g>
        <path d="M320 296V412M286 416H354" stroke="{legs}" stroke-width="9" stroke-linecap="round"/>
        <rect x="222" y="286" width="196" height="14" rx="7" fill="#FFFFFF"/>
        <path d="M352 279h48l6 7h-60Z" fill="#DDE1FF"/><path d="M366 275 392 281" stroke="{CORAL}" stroke-width="4" stroke-linecap="round"/>
        <path d="M250 252h22l-3 34h-16Z" fill="#AEB8FF"/><path d="M251 264h20l-2 22h-16Z" fill="#E9ECFF"/>
        <g class="in"><g transform="translate(46 170) scale(1.7)">{_chair(role, legs)}</g></g>
        <g transform="translate(594 170) scale(-1.7 1.7)">{INTERVIEWER.format(c="#FFFFFF", l=legs)}</g>
    """)


def waiting_row(role, done, total):
    """Progress: one chair per question. Answered ones are in the role's colour."""
    chairs = []
    for i in range(total):
        colour = role_colour(role) if i < done else "#A9AECB"
        opacity = 1 if i <= done else 0.45
        chairs.append(f'<g transform="translate({i * 112} 0)" opacity="{opacity}">'
                      f'{_chair(role, "#7C80A8", colour)}</g>')
        if i == done:  # the question being answered now
            chairs.append(f'<rect x="{i * 112 + 24}" y="154" width="74" height="9" rx="4.5" fill="{WALL}"/>')
    return _svg(total * 112 + 8, 166, "".join(chairs))


def data_uri(svg):
    return "data:image/svg+xml;base64," + base64.b64encode(svg.encode()).decode()


def img(svg, css_class="", alt=""):
    return f'<img class="{css_class}" alt="{alt}" src="{data_uri(svg)}">'
