const sharp = require("sharp");
const fs = require("fs");
const path = require("path");

const CHARCOAL = "#1A1A1A";
const GOLD = "#C5A059";
const OUT = path.join(__dirname, "..", "assets", "images");

const INFINITY_PATH =
  "M512 512 C560 450 610 372 690 372 C780 372 840 440 840 512 C840 584 780 652 690 652 " +
  "C610 652 560 574 512 512 C464 450 414 372 334 372 C244 372 184 440 184 512 " +
  "C184 584 244 652 334 652 C414 652 464 574 512 512 Z";

function svg({ background, scale, color = GOLD }) {
  const bg = background ? `<rect width="1024" height="1024" fill="${background}"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
    ${bg}
    <g transform="translate(512 512) scale(${scale}) translate(-512 -512)">
      <path d="${INFINITY_PATH}" fill="none" stroke="${color}" stroke-width="56"
            stroke-linecap="round" stroke-linejoin="round"/>
    </g>
  </svg>`;
}

async function write(name, options, size = 1024) {
  const file = path.join(OUT, name);
  await sharp(Buffer.from(svg(options))).resize(size, size).png().toFile(file);
  console.log("wrote", path.relative(process.cwd(), file));
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  await write("icon.png", { background: CHARCOAL, scale: 1.0 });
  await write("adaptive-icon.png", { background: null, scale: 0.78 });
  await write("splash-icon.png", { background: null, scale: 1.0 });
  await write("favicon.png", { background: CHARCOAL, scale: 1.0 }, 48);
  await write("notification-icon.png", { background: null, scale: 1.3, color: "#FFFFFF" }, 96);
})();
