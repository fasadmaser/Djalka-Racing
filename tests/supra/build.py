"""Rebuild test-supra.html from the repository root with esbuild 0.25.12 on PATH."""
from pathlib import Path
import subprocess

root = Path(__file__).resolve().parents[2]
bundle = subprocess.check_output([
    'esbuild', 'supra-test.js', '--bundle', '--format=iife', '--global-name=SupraTest',
    '--target=chrome70', '--minify-whitespace', '--legal-comments=inline',
], cwd=root, text=True)
assert '</script' not in bundle.lower()
template = Path(__file__).with_name('page.html.in').read_text()
license_text = (root/'vendor/LICENSE').read_text()
(root/'test-supra.html').write_text(template.replace('/* ENGINE */', '/*\n'+license_text+'*/\n'+bundle))
