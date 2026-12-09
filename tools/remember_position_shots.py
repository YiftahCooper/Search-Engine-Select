"""A dragged selector stays where it was dragged, also after a restart. Pictures and
a check: the selector at its normal place, dragged lower, and after a restart.

Since 1.3.9 there is no Remember Where I Drag It setting: a drag is always
remembered. Two cases: a new install ("new", no saved setting), and an earlier
install where the retired setting was saved Off ("old-off": the old value must be
ignored and left as it was, never rewritten). Both must keep the dragged height.

Runs two disposable Zens one after the other (one per case), each restarted once
with the same disposable profile, on a private Xvfb screen, using zenshot.py and
zenprobe.py from the Zen-Mods repository and the fictional search engine of
readme_screenshots.py. Never touches any other Zen profile. Run (WSL):

    ZENSHOT_TOOLS=<Zen-Mods>/development/tools SES_REMEMBER_OUT=<folder> \
        python3 tools/remember_position_shots.py

Writes remember-<new|old-off>-<step>.png and one sheet per case (remember-<case>.png)
to SES_REMEMBER_OUT (default .backup-scratch/shots/), and prints the selector's top
at each step with PASS or FAIL for the expected place after the restart.
"""
import os, shutil, socketserver, sys, threading, time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import readme_screenshots as rs  # noqa: E402

OUT = Path(os.environ.get('SES_REMEMBER_OUT', rs.SCRATCH))
DRAG = 220  # CSS pixels down


def caption(path, text):
    from PIL import Image, ImageDraw, ImageFont
    img = Image.open(path)
    out = Image.new('RGB', (img.width, img.height + 56), (236, 236, 238))
    out.paste(img, (0, 56))
    ImageDraw.Draw(out).text((12, 12), text, fill=(20, 20, 20),
                             font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 26))
    out.save(path)


def sheet(paths, out, gap=24):
    from PIL import Image
    imgs = [Image.open(p) for p in paths]
    img = Image.new('RGB', (sum(i.width for i in imgs) + gap * (len(imgs) - 1), max(i.height for i in imgs)), (236, 236, 238))
    x = 0
    for i in imgs:
        img.paste(i, (x, 0))
        x += i.width + gap
    img.save(out)
    print(f'{out.name} {img.width}x{img.height}', flush=True)


RETIRED = 'extension.search-engine-select.remember-position'


def run(s, base, tag):
    prefs = {**rs.PREFS, **({RETIRED: False} if tag == 'old-off' else {})}
    crop = (1280 - 220, 0, 220, 800)
    tops, pictures = [], []

    def start(profile=None):
        # The old Off value is seeded on the first launch only: the launcher rewrites
        # user.js on a restart, so seeding it again would hide a runtime that changed it.
        z = s.zen(f'ses-remember-{tag}', mods=[rs.REPO], prefs=rs.PREFS if profile else prefs,
                  **({'profile': profile} if profile else {}))
        z.ready()
        rs.ZEN[:] = [z]
        s.fit(z)
        time.sleep(2)
        js = lambda body, *a: z.m.chrome(rs.WRAP % body, *a)
        js(rs.SETUP, base)
        rs.away()
        js('await sleep(800); return 1;')
        return z, js

    def shot(js, step, text):
        r = js('return rect(C());')
        tops.append(round(r['y']))
        path = OUT / f'remember-{tag}-{step}.png'
        s.grab(path, crop=crop)
        caption(path, text)
        pictures.append(path)
        print(f'{path.name}: top {round(r["y"])}', flush=True)

    z, js = start()
    shot(js, '1-normal', 'Normal place')
    x, y = rs.selector_centre(js)
    rs.pointer(rs.move(x, y))
    js('await sleep(700); return 1;')
    h = js("return rect(C().querySelector('#ses-drag-handle'));")
    hx, hy = h['x'] + h['w'] / 2, h['y'] + h['h'] / 2
    rs.pointer(rs.move(hx, hy), {'type': 'pointerDown', 'button': 0},
               *[rs.move(hx, hy + DRAG * k / 10) for k in range(1, 11)], {'type': 'pointerUp', 'button': 0})
    rs.away()
    js('await sleep(900); return 1;')
    shot(js, '2-dragged', 'Dragged lower')
    stored = js("return Services.prefs.getStringPref('extension.search-engine-select.y-coor', '(none)');")
    read_retired = f"const P = Services.prefs; return P.getPrefType('{RETIRED}') ? P.getBoolPref('{RETIRED}') : '(none)';"
    retired_after_drag = js(read_retired)
    profile = z.profile
    z.close(graceful=True)
    z, js = start(profile)
    shot(js, '3-after-restart', 'After a restart')
    retired = js(read_retired)
    z.close(graceful=True)
    shutil.rmtree(profile, ignore_errors=True)
    sheet(pictures, OUT / f'remember-{tag}.png')
    expected = False if tag == 'old-off' else '(none)'
    ok = (abs(tops[2] - tops[1]) <= 1 and tops[1] - tops[0] > DRAG / 2
          and retired_after_drag == expected and retired == expected)
    print(('PASS ' if ok else 'FAIL ') + f"a drag is remembered ({tag}): tops {tops}, stored y-coor {stored}, "
          f"retired setting after the drag {retired_after_drag}, after the restart {retired}", flush=True)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), rs.Handler)
    srv.daemon_threads = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{srv.server_address[1]}'
    display = os.environ.get('ZENSHOT_DISPLAY', '127.0.0.1:95')
    with rs.Screen(size=(1280, 800), scale=2, display=display) as s:
        for tag in ('new', 'old-off'):
            run(s, base, tag)
    srv.shutdown()


if __name__ == '__main__':
    main()
