// Gera as artes do perfil. Sem dependências: só o Node 20+.
// Uso: GITHUB_TOKEN=... node gerador/gerar.mjs
// Sem token, usa a última contagem salva em gerador/contribuicoes.json.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const saida = join(aqui, '..', 'assets');
mkdirSync(saida, { recursive: true });

const icones = JSON.parse(readFileSync(join(aqui, 'icones.json'), 'utf8'));
const FONTES = Object.fromEntries(['texto', 'forte', 'titulo'].map((n) =>
  [n, `@font-face{font-family:${n};src:url(data:font/woff2;base64,${readFileSync(join(aqui, 'fontes', `${n}.woff2`)).toString('base64')}) format("woff2")}`]));

// Preto, grafite e um branco sujo. Nenhuma outra cor.
const C = { fundo: '#08090B', cartao: '#0E1013', borda: '#282C32', rocha: ['#121418', '#191C21', '#22262C', '#2D3239'], ferro: '#4A515B', aco: '#7D858F', suave: '#A3AAB3', texto: '#ECEAE5' };

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const q = (x, y, w, h, f, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"${extra}/>`;
const t = (x, y, tam, cor, txt, fam = 'texto', extra = '') => `<text x="${x}" y="${y}" font-size="${tam}" font-family="${fam},Arial,sans-serif" fill="${cor}"${extra}>${esc(txt)}</text>`;
const sorteio = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let v = Math.imul(s ^ (s >>> 15), 1 | s);
  v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v;
  return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
};
const svg = (w, h, titulo, css, corpo, fontes = ['texto', 'forte', 'titulo']) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(titulo)}"><title>${esc(titulo)}</title><style>${fontes.map((f) => FONTES[f]).join('')}${css}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>${corpo}</svg>`;

async function contribuicoes() {
  const cache = join(aqui, 'contribuicoes.json');
  const token = process.env.GITHUB_TOKEN;
  if (token) {
    const query = `{user(login:"kalebefx"){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{contributionCount}}}}}}`;
    const r = await fetch('https://api.github.com/graphql', {
      method: 'POST', headers: { authorization: `bearer ${token}`, 'user-agent': 'gerador-perfil' }, body: JSON.stringify({ query }),
    });
    const cal = (await r.json())?.data?.user?.contributionsCollection?.contributionCalendar;
    if (!cal) throw new Error(`O GitHub não devolveu as contribuições (HTTP ${r.status})`);
    const semanas = cal.weeks.slice(-53).map((s) => s.contributionDays.reduce((a, d) => a + d.contributionCount, 0));
    writeFileSync(cache, JSON.stringify({ total: cal.totalContributions, semanas }) + '\n');
  }
  if (!existsSync(cache)) throw new Error('Sem GITHUB_TOKEN e sem contagem salva.');
  return JSON.parse(readFileSync(cache, 'utf8'));
}

// A caverna: cada bloco do teto é uma semana; quanto mais contribuições, mais fundo.
function capa({ total, semanas }) {
  const W = 1000, H = 470, r = sorteio(4), n = semanas.length, passo = W / n;
  const maior = Math.max(...semanas, 1);
  let s = `<defs><clipPath id="k"><rect width="${W}" height="${H}" rx="10"/></clipPath></defs><g clip-path="url(#k)">${q(0, 0, W, H, C.fundo)}`;
  const fundura = semanas.map((v) => Math.sqrt(v / maior));
  // Paredes ao fundo: a mesma forma, mais larga e mais escura.
  for (let i = 0; i < 27; i++) {
    const f = Math.max(...fundura.slice(Math.max(0, i * 2 - 2), i * 2 + 4));
    s += q((i * W) / 26 - 20, 0, W / 26 + 1, Math.round(50 + f * 205 + r() * 34), C.rocha[0]);
  }
  semanas.forEach((v, i) => {
    const h = Math.round(14 + r() * 16 + fundura[i] * 212), x = (i * passo).toFixed(1);
    const tom = v === 0 ? C.rocha[1] : fundura[i] > 0.7 ? C.ferro : fundura[i] > 0.4 ? C.rocha[3] : C.rocha[2];
    s += `<g class="bloco" style="animation-delay:${(i * 0.028).toFixed(2)}s">` + q(x, 0, (passo - 2).toFixed(1), h, tom) + q(x, 0, 4, h, C.fundo, ' opacity=".28"') + '</g>';
  });
  s += t(42, 388, 158, C.texto, 'Kalebe Xavier', 'titulo', ' letter-spacing="-2"');
  s += t(46, 434, 30, C.texto, 'Back-end Java · Spring Boot', 'forte');
  s += t(954, 434, 21, C.suave, `${total} contribuições no ano. Cada bloco é uma semana.`, 'texto', ' text-anchor="end"') + '</g>';
  return svg(W, H, `Kalebe Xavier, back-end Java e Spring Boot. Caverna formada por ${total} contribuições no último ano: cada bloco do teto é uma semana.`,
    '.bloco{animation:desce 1.4s cubic-bezier(.16,1,.3,1) backwards}@keyframes desce{from{transform:translateY(-260px)}}', s);
}

// Um desenho pequeno por projeto, com o que ele faz.
const cenas = {
  orion() { // semana em blocos de tempo
    const dias = [[0, 22, 1], [28, 14, 0], [8, 30, 0], [0, 14, 0], [44, 18, 1], [18, 26, 1], [52, 14, 0], [4, 18, 0], [30, 34, 1], [12, 16, 1], [36, 20, 0], [0, 40, 0]];
    const col = [0, 0, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6];
    return Array.from({ length: 7 }, (_, i) => q(292 + i * 12.5, 26, 10.5, 70, C.rocha[2])).join('') +
      dias.map(([y, h, f], i) => q(292 + col[i] * 12.5, 26 + y, 10.5, h, f ? C.texto : C.ferro, ` class="cresce" style="animation-delay:${i * 0.07}s;transform-origin:0 ${26 + y}px"`)).join('');
  },
  financeiro() { // sobra de cada mês; nos últimos, cabe
    return [12, 18, 9, 22, 28, 20, 34, 42, 37, 50, 58, 70].map((v, i) =>
      q((292 + i * 7.3).toFixed(1), 96 - v, 5.3, v, i > 8 ? C.texto : C.ferro, ` class="cresce" style="animation-delay:${i * 0.07}s;transform-origin:0 96px"`)).join('');
  },
  salao() { // agenda: horários livres e marcados
    const cheio = { '0-1': 1, '0-3': 0, '1-0': 0, '1-3': 1, '2-2': 0, '3-1': 0, '3-2': 1, '4-0': 1, '4-3': 0 };
    let s = '';
    for (let x = 0; x < 5; x++) for (let y = 0; y < 4; y++) {
      const c = cheio[`${x}-${y}`];
      s += q(292 + x * 17.6, 26 + y * 17.8, 15.6, 15.8, c === undefined ? C.rocha[2] : c ? C.texto : C.ferro);
    }
    return s;
  },
  constancia() { // dias preenchidos, cada vez mais
    let s = '';
    const r = sorteio(11);
    for (let x = 0; x < 9; x++) for (let y = 0; y < 7; y++)
      s += q((292 + x * 9.8).toFixed(1), (26 + y * 10.2).toFixed(1), 7.8, 8.2, r() < 0.2 + x * 0.09 ? (r() < 0.45 ? C.texto : C.ferro) : C.rocha[2]);
    return s;
  },
};

const PROJETOS = [
  { id: 'orion', nome: 'Orion', linhas: ['Organiza a semana pelos atributos', 'que você quer evoluir.'], papel: 'Meu projeto para aprender back-end', stack: 'Java 21 · Spring Boot · JWT · PostgreSQL' },
  { id: 'financeiro', nome: 'App Financeiro', linhas: ['Responde “isso cabe?” mês a mês,', 'com um agente de IA no chat.'], papel: 'Sou o PO: decido e acompanho', stack: 'TypeScript · Node.js · React · SQLite' },
  { id: 'salao', nome: 'Sistema do Salão', linhas: ['Agenda, caixa e estoque para um', 'salão de beleza de verdade.'], papel: 'Meu 1º freela, em dupla: back-end', stack: 'Java 21 · Spring Boot · Angular' },
  { id: 'constancia', nome: 'Constância', linhas: ['Painel e wallpaper que mostram', 'o dia de quem programa.'], papel: 'Meu projeto open source', stack: 'Node.js · JavaScript · SSE' },
];
const moldura = (w, h, rx) => `<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="${rx}" fill="${C.cartao}" stroke="${C.borda}" stroke-width="1.5"/>`;
const CRESCE = '.cresce{animation:cresce 1.1s cubic-bezier(.16,1,.3,1) backwards}@keyframes cresce{from{transform:scaleY(0)}}';

function cartao(p) {
  let s = moldura(400, 220, 8) + cenas[p.id]() + t(22, 55, 38, C.texto, p.nome, 'titulo');
  p.linhas.forEach((l, i) => (s += t(22, 86 + i * 22, 17, C.suave, l)));
  s += t(22, 154, 17, C.texto, p.papel, 'forte') + q(22, 170, 356, 1.5, C.borda) + t(22, 198, 16, C.suave, p.stack);
  return svg(400, 220, `${p.nome}: ${p.linhas.join(' ')} ${p.papel}. ${p.stack}.`, CRESCE, s);
}

const HORAS = [['Java', '15 cursos', 89], ['Web e redes', '3 cursos', 50], ['Semana da Engenharia', 'FAMA', 30], ['Git e GitHub', '3 cursos', 24], ['Lógica e Python', '3 cursos', 18]];
function horas() {
  const total = HORAS.reduce((a, g) => a + g[2], 0);
  let y = 126, s = '';
  HORAS.forEach(([nome, det, h], g) => {
    const linhas = Math.ceil(h / 30);
    s += t(36, y + 21, 27, C.texto, nome, 'forte') + t(36, y + 47, 21, C.suave, `${det} · ${h}h`);
    let b = '';
    for (let i = 0; i < h; i++) b += q(364 + (i % 30) * 20, y + 3 + Math.floor(i / 30) * 20, 17, 17, g === 0 ? C.texto : C.aco);
    s += `<g class="fila" style="animation-delay:${g * 0.14}s">${b}</g>`;
    y += Math.max(linhas * 20, 50) + 26;
  });
  const H = y + 4;
  return svg(1000, H, `${total} horas de estudo concluídas: ${HORAS.map((g) => `${g[0]}, ${g[2]} horas`).join('; ')}.`,
    '.fila{animation:fila 1.3s cubic-bezier(.16,1,.3,1) backwards}@keyframes fila{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}',
    moldura(1000, H, 10) + t(36, 80, 62, C.texto, `${total} horas de estudo`, 'titulo') + t(964, 78, 22, C.suave, 'cada bloco é 1 hora', 'texto', ' text-anchor="end"') + s);
}

function etiqueta(icone, texto) {
  const larg = Math.round(texto.length * 8.3), x = icone ? 38 : 16, w = x + larg + 14;
  return svg(w, 36, texto, '', `<rect x=".75" y=".75" width="${w - 1.5}" height="34.5" rx="5" fill="${icone ? C.cartao : C.rocha[2]}" stroke="${icone ? C.borda : C.ferro}" stroke-width="1.5"/>` +
    (icone ? `<path transform="translate(12 9) scale(.75)" fill="${C.suave}" d="${icones[icone]}"/>` : '') +
    t(x, 23.5, 16, C.texto, texto, 'forte', ` textLength="${larg}" lengthAdjust="spacingAndGlyphs"`), ['forte']);
}
const STACK = { openjdk: 'Java 21', springboot: 'Spring Boot', springsecurity: 'Spring Security', hibernate: 'JPA / Hibernate', postgresql: 'PostgreSQL', flyway: 'Flyway', junit5: 'JUnit 5', apachemaven: 'Maven', git: 'Git', typescript: 'TypeScript', nodedotjs: 'Node.js', react: 'React', angular: 'Angular', githubactions: 'GitHub Actions' };

const dados = await contribuicoes();
const grava = (n, x) => writeFileSync(join(saida, `${n}.svg`), x);
grava('capa', capa(dados));
grava('horas', horas());
PROJETOS.forEach((p) => grava(p.id, cartao(p)));
Object.entries(STACK).forEach(([i, n]) => grava(`stack-${i}`, etiqueta(i, n)));
grava('contato-linkedin', etiqueta(null, 'LinkedIn'));
grava('contato-email', etiqueta(null, 'E-mail'));
console.log(`Pronto: ${dados.total} contribuições em ${dados.semanas.length} semanas.`);
