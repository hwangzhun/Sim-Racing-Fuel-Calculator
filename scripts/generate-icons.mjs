import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';

const dir = 'icon/generated';
mkdirSync(dir, { recursive: true });
// Keep the exported geometry intact and use the white outline on dark surfaces.
const source = name => readFileSync(`icon/${name}.svg`, 'utf8').replaceAll('#020d12', '#ffffff');
const save = (name, data) => writeFileSync(`${dir}/${name}`, data);
const dark = '#0c0c0c';
const render = (svg, width, background) => new Resvg(svg, {
    fitTo: { mode: 'width', value: width }, background
}).render();

// Tighten the transparent margin for browser tabs, keeping the original artwork.
const favicon = source('icon').replace('viewBox="0 0 1000 1000"', 'viewBox="90 90 820 820"');
save('favicon.svg', favicon);
const sizes = [16, 32, 48];
// ICO directory entries point to one PNG payload per size.
const header = Buffer.alloc(6 + sizes.length * 16);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
const images = sizes.map((size, index) => {
    const png = render(favicon, size).asPng();
    save(`favicon-${size}x${size}.png`, png);
    const entry = 6 + index * 16;
    header[entry] = header[entry + 1] = size;
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(png.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += png.length;
    return png;
});
writeFileSync('favicon.ico', Buffer.concat([header, ...images]));

for (const [name, size] of [['apple-touch-icon', 180], ['android-chrome-192x192', 192], ['android-chrome-512x512', 512]]) {
    save(name + '.png', render(source(name), size, dark).asPng());
}

const mask = source('maskable-icon-512x512').replace('viewBox="0 0 512 512"', 'viewBox="-64 -64 640 640"');
const pixels = render(mask, 512).pixels;
for (let i = 0; i < 512 * 512; i++) {
    if (pixels[i * 4 + 3] && Math.hypot(i % 512 - 255.5, Math.floor(i / 512) - 255.5) > 512 * 0.4) {
        throw new Error('Maskable artwork exceeds the safe circle');
    }
}
save('maskable-icon-512x512.png', render(mask, 512, dark).asPng());

const wordmark = source('icon+text-W');
save('header.svg', wordmark);
save('icon.svg', source('icon'));
const logo = wordmark.slice(wordmark.indexOf('<svg'));
const card = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <rect width="1200" height="630" fill="${dark}"/>
    ${logo.replace('<svg ', '<svg x="100" y="115" width="1000" height="400" ')}
</svg>`;
save('share.png', render(card, 1200).asPng());
