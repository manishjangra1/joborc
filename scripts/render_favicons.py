import os
import subprocess
import tempfile
from PIL import Image

svg_content = """<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body {
    width: 100vw;
    height: 100vh;
    background: transparent;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
  }
  svg {
    width: 100vw;
    height: 100vh;
  }
</style>
</head>
<body>
<svg viewBox="0 0 128 128" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect x="2" y="2" width="124" height="124" rx="26" fill="#0A0A0A" stroke="rgba(255, 255, 255, 0.35)" stroke-width="4"/>
  <circle cx="36" cy="36" r="13" fill="#FFFFFF"/>
  <path
      d="M36 36H78C96 36 106 48 106 64C106 80 96 92 78 92H52"
      stroke="#FFFFFF"
      stroke-width="14"
      stroke-linecap="round"
      stroke-linejoin="round"/>
  <circle cx="52" cy="92" r="13" fill="#C65D2E"/>
</svg>
</body>
</html>
"""

chrome_path = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
out_dir = "/Users/mittr/Documents/Personal-Manish/2026/Jobinn/apps/dashboard/public"

with tempfile.TemporaryDirectory() as tmp_dir:
    html_file = os.path.join(tmp_dir, "icon.html")
    with open(html_file, "w") as f:
        f.write(svg_content)

    # Render at 512x512 using headless Chrome
    png_512 = os.path.join(tmp_dir, "render_512.png")
    cmd = [
        chrome_path,
        "--headless=new",
        "--disable-gpu",
        "--hide-scrollbars",
        "--default-background-color=00000000",
        "--window-size=512,512",
        f"--screenshot={png_512}",
        f"file://{html_file}"
    ]
    subprocess.run(cmd, check=True)

    img = Image.open(png_512)
    img_512 = img.resize((512, 512), Image.Resampling.LANCZOS)
    img_512.save(os.path.join(out_dir, "icon-512x512.png"), "PNG")

    img_192 = img.resize((192, 192), Image.Resampling.LANCZOS)
    img_192.save(os.path.join(out_dir, "icon-192x192.png"), "PNG")

    img_180 = img.resize((180, 180), Image.Resampling.LANCZOS)
    img_180.save(os.path.join(out_dir, "apple-touch-icon.png"), "PNG")

    img_32 = img.resize((32, 32), Image.Resampling.LANCZOS)
    img_32.save(os.path.join(out_dir, "favicon-32x32.png"), "PNG")

    img_16 = img.resize((16, 16), Image.Resampling.LANCZOS)
    img_16.save(os.path.join(out_dir, "favicon-16x16.png"), "PNG")

    img_64 = img.resize((64, 64), Image.Resampling.LANCZOS)
    img_48 = img.resize((48, 48), Image.Resampling.LANCZOS)

    # Save multi-size favicon.ico
    img_256 = img.resize((256, 256), Image.Resampling.LANCZOS)
    img_256.save(
        os.path.join(out_dir, "favicon.ico"),
        format="ICO",
        sizes=[(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)]
    )

print("Rendered crisp vector favicons and icons with Headless Chrome & PIL successfully!")
