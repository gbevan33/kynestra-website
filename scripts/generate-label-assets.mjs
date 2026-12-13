import fs from 'node:fs';
import path from 'node:path';

const registryPath = 'website-assets/registry.json';
const checkOnly = process.argv.includes('--check');
const manifest = JSON.parse(fs.readFileSync(registryPath, 'utf8'));

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function fitNameFontSize(value) {
  const characters = String(value).trim().length;
  // The vial mockup shows the center section of the 40 mm wrap.
  // Fit the complete product name inside that visible front panel.
  const estimated = Math.floor(680 / Math.max(1, characters * 0.6));
  return Math.max(72, Math.min(158, estimated));
}

function renderLabel(item) {
  const name = escapeXml(item.name);
  const strength = escapeXml(item.strength);
  const id = escapeXml(item.id);
  const nameFontSize = fitNameFontSize(item.name);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="40mm" height="20mm" viewBox="0 0 1200 600" data-label-format="2" data-label-size="40x20mm"><defs><linearGradient id="silver" x1="0" x2="1"><stop stop-color="#b8bbc0"/><stop offset=".5" stop-color="#f4f4f4"/><stop offset="1" stop-color="#b9bcc1"/></linearGradient></defs><rect x="2" y="2" width="1196" height="596" rx="25" fill="url(#silver)" stroke="#b0b2b7" stroke-width="3"/><path d="M28 2H1172Q1198 2 1198 28V108H2V28Q2 2 28 2" fill="#080808"/><text x="600" y="82" font-family="Arial,sans-serif" font-size="74" font-weight="700" fill="white" text-anchor="middle">Kynestra Biosciences</text><text x="600" y="257" font-family="Arial,sans-serif" font-size="${nameFontSize}" font-weight="700" text-anchor="middle">${name}</text><text x="600" y="400" font-family="Arial,sans-serif" font-size="158" font-weight="700" text-anchor="middle">${strength}</text><text x="600" y="480" font-family="Arial,sans-serif" font-size="78" font-weight="700" text-anchor="middle">${id}</text><path d="M48 505H1152" stroke="black" stroke-width="8"/><text x="600" y="551" font-family="Arial,sans-serif" font-size="44" font-weight="700" text-anchor="middle">For Research Use Only.</text><text x="600" y="591" font-family="Arial,sans-serif" font-size="40" font-weight="700" text-anchor="middle">Not for human or veterinary use.</text></svg>\n`;
}

const labels = [
  ...manifest.products,
  ...(manifest.backlog || []).filter(item => item.labelSvg)
];
let changed = 0;

for (const item of labels) {
  if (!item.labelSvg) throw new Error(`${item.id}: missing labelSvg`);
  const expected = renderLabel(item);
  const current = fs.existsSync(item.labelSvg) ? fs.readFileSync(item.labelSvg, 'utf8') : null;
  if (current === expected) continue;
  changed++;
  if (!checkOnly) {
    fs.mkdirSync(path.dirname(item.labelSvg), { recursive: true });
    fs.writeFileSync(item.labelSvg, expected);
  }
}

if (checkOnly && changed) {
  throw new Error(`${changed} label asset(s) do not match the standard format. Run: node scripts/generate-label-assets.mjs`);
}

console.log(checkOnly ? `Label assets current: ${labels.length}` : `Label assets generated: ${labels.length}; updated: ${changed}`);
