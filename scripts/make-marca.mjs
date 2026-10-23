// Recria a logo em camadas a partir da arte original (imagens/logo.jpeg, fundo
// preto): xícara, letreiro e grãos viram PNGs transparentes separados, para a
// abertura do site animar cada parte (vapor, brilho, grãos flutuando).
// Uso: node scripts/make-marca.mjs
import sharp from "sharp";
import path from "path";

const src = path.resolve("imagens/logo.jpeg");
const outDir = path.resolve("public/marca");

const { data, info } = await sharp(src)
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
const { width, height, channels } = info;

// Chave de luminância "desmultiplicada": o preto vira transparência e a cor é
// recuperada dividindo pelo alfa — assim brilhos e sombras do vermelho e do
// dourado continuam fiéis sobre qualquer fundo escuro.
const LO = 14; // abaixo disso é fundo (ruído do JPEG)
const keyed = Buffer.from(data);
for (let i = 0; i < keyed.length; i += channels) {
  const r = data[i], g = data[i + 1], b = data[i + 2];
  const m = Math.max(r, g, b);
  const a = Math.max(0, Math.min(1, (m - LO) / (255 - LO)));
  if (a <= 0) {
    keyed[i + 3] = 0;
    continue;
  }
  // desmultiplica (a cor "por trás" do preto)
  keyed[i] = Math.min(255, Math.round(r / Math.max(a, m / 255)));
  keyed[i + 1] = Math.min(255, Math.round(g / Math.max(a, m / 255)));
  keyed[i + 2] = Math.min(255, Math.round(b / Math.max(a, m / 255)));
  keyed[i + 3] = Math.round(a * 255);
}
const base = () => sharp(keyed, { raw: { width, height, channels } });

/** Recorta uma região da logo e apaga (alfa 0) os retângulos de `holes`. */
async function layer(name, rect, holes = []) {
  const { left, top, w, h } = rect;
  let buf = await base()
    .extract({ left, top, width: w, height: h })
    .raw()
    .toBuffer();
  for (const hole of holes) {
    for (let y = hole.top; y < hole.top + hole.h; y++) {
      for (let x = hole.left; x < hole.left + hole.w; x++) {
        const ly = y - top, lx = x - left;
        if (lx < 0 || ly < 0 || lx >= w || ly >= h) continue;
        buf[(ly * w + lx) * channels + 3] = 0;
      }
    }
  }
  await sharp(buf, { raw: { width: w, height: h, channels } })
    .trim({ threshold: 1 })
    .png({ compressionLevel: 9 })
    .toFile(path.join(outDir, `${name}.png`));
  console.log("OK ->", name);
}

const CUP = { left: 480, top: 40, w: 430, h: 290 };
// O gancho do "C" de Café sobe até o pé da xícara: cada camada abre mão do
// pedaço da outra nessa faixa.
const C_HOOK = { left: 480, top: 286, w: 76, h: 60 };
const CUP_FOOT = { left: 556, top: 286, w: 360, h: 60 };
// Topo do "d" de "do" e do acento, à direita do pé da xícara
const D_TOP = { left: 768, top: 300, w: 150, h: 40 };
// Grão solto da coluna lateral que invade a área do letreiro/logo
const STRAY_BEAN = { left: 190, top: 0, w: 160, h: 300 };
// Laço do "F" de Feirante, que invade a coluna dos grãos
const F_LOOP = { left: 190, top: 470, w: 160, h: 338 };
// Xícara com o grão (símbolo da marca)
await layer("xicara", CUP, [C_HOOK, D_TOP]);
// Letreiro "Café do Feirante MS" + ornamento, sem a xícara e sem os grãos
await layer("letreiro", { left: 190, top: 295, w: 1090, h: 480 }, [CUP_FOOT, STRAY_BEAN]);
// Grãos torrados da lateral (usados flutuando nas bordas da abertura)
await layer("graos", { left: 0, top: 0, w: 340, h: height }, [F_LOOP]);
// Logo inteira sem os grãos laterais (navbar/rodapé/OG)
await layer("logo", { left: 190, top: 40, w: 1090, h: 735 }, [STRAY_BEAN]);
