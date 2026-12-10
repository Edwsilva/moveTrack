#!/usr/bin/env node
/*
  Checagem automática do polimento visual (skill .claude/skills/polimento).

  Abre cada rota em três tamanhos, fotografa a página inteira e mede, no navegador, o que dá para
  medir sem opinião: fontes fora do padrão, cores fora da paleta, texto pequeno, contraste, alvos de
  toque, rolagem lateral, linhas longas demais, imagens e botões sem nome, ordem dos títulos, foco
  invisível e erros no console.

  Uso:
    node .claude/skills/polimento/scripts/auditoria-visual.cjs \
      --base http://localhost:3000 \
      --rotas /auth/login,/inicio,/pedidos \
      --saida /tmp/polimento/antes \
      [--cookies sessao-admin.json] [--tamanhos 1440x900,768x1024,390x844] [--rotulo admin] [--quadros]

  --cookies: arquivo JSON com uma lista de cookies no formato do Playwright (context.addCookies),
  para fotografar telas logadas. Nunca de produção (veja a Fase 4 da skill).

  --quadros: além da página inteira, uma captura da tela a cada 80% de rolagem (até 40), para páginas
  longas (listas, relatórios), para ver o que a pessoa vê a cada tela.

  Saída: <saida>/<rotulo>-<rota>-<largura>.png (e -quadro-NN.png), <saida>/achados.json e <saida>/resumo.md.
  O script só mede. Quem decide se um número é defeito é a pessoa ou o agente que lê o resumo.
*/
// Script de Node em CommonJS: roda com `node` puro, sem build, e acha o Playwright instalado no ambiente.
/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

function args() {
  const a = process.argv.slice(2);
  const o = {};
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith("--")) o[a[i].slice(2)] = a[i + 1]?.startsWith("--") || a[i + 1] === undefined ? true : a[++i];
  }
  if (!o.base || !o.rotas || !o.saida) {
    console.error("uso: --base URL --rotas /a,/b --saida pasta [--cookies arquivo.json] [--tamanhos 1440x900,390x844] [--rotulo nome]");
    process.exit(2);
  }
  return o;
}

const opc = args();
const marca = JSON.parse(fs.readFileSync(path.join(__dirname, "regua.json"), "utf8"));
const tamanhos = String(opc.tamanhos || "1440x900,768x1024,390x844").split(",").map((t) => t.trim().split(/x/i).map(Number));
if (tamanhos.some(([w, h]) => !(w > 0 && h > 0))) {
  console.error(`--tamanhos inválido: ${opc.tamanhos} (use 1440x900,390x844)`);
  process.exit(2);
}
const rotas = String(opc.rotas).split(",").map((r) => r.trim()).filter(Boolean).map((r) => (r.startsWith("/") ? r : "/" + r));
// Com sessão, só contra a máquina local ou uma prévia de branch da Vercel. Nunca produção.
if (opc.cookies) {
  const host = new URL(opc.base).hostname;
  const permitido = ["localhost", "127.0.0.1"].includes(host) || (host.endsWith(".vercel.app") && host.includes("-git-"));
  if (!permitido && !opc["alvo-de-teste"]) {
    console.error(`Recusado: --cookies contra ${host}. Telas logadas só em localhost ou numa prévia de branch (…-git-….vercel.app). Se este endereço comprovadamente não usa o banco de produção, repita com --alvo-de-teste.`);
    process.exit(2);
  }
}
const rotulo = opc.rotulo || "visitante";
fs.mkdirSync(opc.saida, { recursive: true });

// "/aluno/guia" vira "aluno_guia" e "/aluno-guia" vira "aluno-guia": nomes diferentes, nenhuma captura sobrescrita.
const nomeArquivo = (rota) =>
  rota === "/" ? "inicio" : rota.replace(/^\/+|\/+$/g, "").replace(/\//g, "_").replace(/[^a-z0-9_-]+/gi, "-").toLowerCase();

// Tudo o que roda dentro da página. Recebe a régua e devolve achados crus.
function medir(regua) {
  const paleta = Object.entries({ ...regua.tokens, ...regua.tailwind }).map(([nome, hex]) => ({
    nome,
    rgb: [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)),
  }));
  // Entende rgb()/rgba(), color(srgb …) (color-mix in srgb), oklch() e oklab().
  // lab() e lch() também (é como o CSS do Tailwind 4 chega ao Chrome). Outros espaços (display-p3) voltam null e contam como "não medido", nunca como aprovado.
  const rgba = (s) => {
    if (!s) return null;
    let m = s.match(/rgba?\(([^)]+)\)/);
    if (m) {
      const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
      return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
    }
    m = s.match(/color\(srgb ([^)]+)\)/);
    if (m) {
      const p = m[1].split(/[ /]+/).filter(Boolean).map(Number);
      return { r: p[0] * 255, g: p[1] * 255, b: p[2] * 255, a: p.length > 3 ? p[3] : 1 };
    }
    // O Tailwind 4 e os tokens do shadcn usam oklch; color-mix devolve oklab. Converte os dois para sRGB.
    m = s.match(/okl(ch|ab)\(([^)]+)\)/);
    if (m) {
      const num = (v) => (v.endsWith("%") ? parseFloat(v) / 100 : v === "none" ? 0 : parseFloat(v));
      const p = m[2].split(/[ /]+/).filter(Boolean);
      const L = num(p[0]);
      let A = num(p[1]);
      let B = num(p[2]);
      if (m[1] === "ch") {
        const h = (num(p[2]) * Math.PI) / 180;
        [A, B] = [A * Math.cos(h), A * Math.sin(h)];
      }
      const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
      const mm = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
      const k = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
      const lin = [
        4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * k,
        -1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * k,
        -0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * k,
      ];
      const [r, g, b] = lin.map((v) => {
        const c = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.max(v, 0) ** (1 / 2.4) - 0.055;
        return Math.min(255, Math.max(0, c * 255));
      });
      return { r, g, b, a: p.length > 3 ? num(p[3]) : 1 };
    }
    // O CSS compilado pelo Tailwind 4 chega ao Chrome como lab()/lch() (CIE, D50).
    m = s.match(/\b(lab|lch)\(([^)]+)\)/);
    if (m) {
      const num = (v) => (v === "none" ? 0 : parseFloat(v));
      const p = m[2].split(/[ /]+/).filter(Boolean);
      const L = num(p[0]);
      let A = num(p[1]);
      let B = num(p[2]);
      if (m[1] === "lch") {
        const h = (num(p[2]) * Math.PI) / 180;
        [A, B] = [A * Math.cos(h), A * Math.sin(h)];
      }
      const fy = (L + 16) / 116;
      const fx = fy + A / 500;
      const fz = fy - B / 200;
      const e = 216 / 24389;
      const kk = 24389 / 27;
      const inv = (f) => (f ** 3 > e ? f ** 3 : (116 * f - 16) / kk);
      const X = inv(fx) * 0.3457 / 0.3585;
      const Y = L > kk * e ? fy ** 3 : L / kk;
      const Z = (inv(fz) * (1 - 0.3457 - 0.3585)) / 0.3585;
      // D50 → D65 (Bradford) e XYZ → sRGB linear
      const x = 0.9554734527042182 * X - 0.023098536874261423 * Y + 0.0632593086610217 * Z;
      const y = -0.028369706963208136 * X + 1.0099954580058226 * Y + 0.021041398966943008 * Z;
      const z = 0.012314001688319899 * X - 0.020507696433157046 * Y + 1.3303659366080753 * Z;
      const lin = [
        3.2409699419045226 * x - 1.537383177570094 * y - 0.4986107602930034 * z,
        -0.9692436362808796 * x + 1.8759675015077202 * y + 0.04155505740717559 * z,
        0.05563007969699366 * x - 0.20397695888897652 * y + 1.0569715142428786 * z,
      ];
      const [r, g, b] = lin.map((v) => {
        const c = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.max(v, 0) ** (1 / 2.4) - 0.055;
        return Math.min(255, Math.max(0, c * 255));
      });
      const alfa = p.length > 3 ? (p[3].endsWith("%") ? parseFloat(p[3]) / 100 : num(p[3])) : 1;
      return { r, g, b, a: alfa };
    }
    return null;
  };
  const sobre = (c, f) => ({ r: c.r * c.a + f.r * (1 - c.a), g: c.g * c.a + f.g * (1 - c.a), b: c.b * c.a + f.b * (1 - c.a), a: 1 });
  const hex = (c) => "#" + [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
  const maisPerto = (c) => {
    let melhor = null;
    for (const p of paleta) {
      const d = Math.hypot(c.r - p.rgb[0], c.g - p.rgb[1], c.b - p.rgb[2]);
      if (!melhor || d < melhor.d) melhor = { nome: p.nome, d };
    }
    return melhor;
  };
  const lum = (c) => {
    const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  };
  const contraste = (a, b) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
  const visivel = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    if (!(r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none")) return false;
    let opacidade = 1;
    for (let n = el; n; n = n.parentElement) opacidade *= Number(getComputedStyle(n).opacity);
    return opacidade > 0.05;
  };
  const quem = (el) => {
    const cls = [...el.classList].slice(0, 2).map((c) => "." + c).join("");
    const txt = (el.innerText || el.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 40);
    return `${el.tagName.toLowerCase()}${cls}${txt ? ` "${txt}"` : ""}`;
  };
  const fundo = (el) => {
    for (let n = el; n; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.backgroundImage && s.backgroundImage !== "none") return { imagem: true };
      const c = rgba(s.backgroundColor);
      if (c && c.a >= 0.95) return c;
      if (c && c.a > 0.05) return { imagem: true }; // fundo translúcido: não dá para medir com segurança
    }
    return { r: 255, g: 255, b: 255, a: 1 };
  };
  // Confere o fundo pelo que está de fato atrás do texto (pinturas e camadas irmãs, não só os pais).
  const fundoPorPonto = (el) => {
    el.scrollIntoView({ block: "center", behavior: "instant" }); // "instant": com scroll-behavior: smooth a posição ainda não chegou quando medimos
    const r = el.getBoundingClientRect();
    const pilha = document.elementsFromPoint(r.left + Math.min(r.width / 2, 12), r.top + r.height / 2);
    if (!pilha.length) return { imagem: true }; // fora da tela (ao lado): não medido
    for (const n of pilha) {
      if (n === el || el.contains(n)) continue;
      const pos = getComputedStyle(n).position;
      if ((pos === "fixed" || pos === "sticky") && !n.contains(el)) continue; // cabeçalho fixo passando por cima
      if (n.matches("img, video, canvas, picture, svg, mux-player")) return { imagem: true };
      const s = getComputedStyle(n);
      if (s.backgroundImage && s.backgroundImage !== "none") return { imagem: true };
      const c = rgba(s.backgroundColor);
      if (c && c.a >= 0.95) return c;
      if (c && c.a > 0.05) return { imagem: true };
    }
    return { r: 255, g: 255, b: 255, a: 1 };
  };
  const cortadoPorPai = (el) => {
    for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.overflowX !== "visible" || s.overflow === "hidden" || s.overflow === "clip") return n.getBoundingClientRect().right <= innerWidth + 1;
    }
    return false;
  };
  const normalizaFonte = (f) =>
    f.split(",")[0].trim().replace(/['"]/g, "").replace(/^__/, "").replace(/_[0-9a-f]{5,}$/i, "").replace(/_Fallback$/i, "").replace(/_/g, " ");
  const temTextoProprio = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1);

  const out = { fontes: {}, coresFora: {}, textoPequeno: [], contraste: [], toque: [], estouro: [], linhaLonga: [], semNome: [], titulos: [], semContrasteMedido: 0 };
  const largura = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > largura + 1) out.rolagemLateral = document.documentElement.scrollWidth - largura;

  for (const el of document.body.querySelectorAll("*")) {
    if (!visivel(el) || el.closest("svg, mux-player, video, iframe, [aria-hidden=true], nextjs-portal")) continue;
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();

    // Cores de fundo e borda (mesmo sem texto)
    const usar = (prop, valor) => {
      const c = rgba(valor);
      if (!c || c.a < 0.95) return;
      const p = maisPerto(c);
      if (p.d > regua.tolerancia) {
        const k = `${hex(c)} (${prop}, perto de ${p.nome}, distância ${Math.round(p.d)})`;
        const lista = (out.coresFora[k] ||= []);
        if (lista.length < 3) lista.push(quem(el));
      }
    };
    usar("fundo", s.backgroundColor);
    if (parseFloat(s.borderTopWidth) > 0) usar("borda", s.borderTopColor);
    if (parseFloat(s.borderBottomWidth) > 0 && s.borderBottomColor !== s.borderTopColor) usar("borda", s.borderBottomColor);

    if (r.right > largura + 1 && s.position !== "fixed" && !cortadoPorPai(el)) out.estouro.push(`${quem(el)} passa ${Math.round(r.right - largura)}px da tela`);

    // Alvos de toque no celular
    if (largura <= 480 && el.matches("a, button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab]")) {
      const dentroDeTexto = el.tagName === "A" && el.closest("p, li") && !el.closest("nav");
      if (!dentroDeTexto && (r.height < regua.alvoToqueMinimoPx || r.width < regua.alvoToqueMinimoPx)) out.toque.push(`${quem(el)} ${Math.round(r.width)}×${Math.round(r.height)}`);
    }
    // Interativos sem nome acessível
    if (el.matches("a, button, [role=button]") && !(el.innerText || "").trim() && !el.getAttribute("aria-label") && !el.getAttribute("aria-labelledby") && !el.querySelector("img[alt]:not([alt=''])") && !el.getAttribute("title")) out.semNome.push(quem(el) + " (" + (el.getAttribute("href") || "botão") + ")");
    if (el.tagName === "IMG" && !el.hasAttribute("alt")) out.semNome.push(`img sem alt: ${el.getAttribute("src")}`);
    if (/^H[1-6]$/.test(el.tagName)) out.titulos.push(`${el.tagName.toLowerCase()} ${(el.innerText || "").trim().slice(0, 50)}`);

    if (!temTextoProprio(el)) continue;
    const fam = normalizaFonte(s.fontFamily);
    out.fontes[fam] = (out.fontes[fam] || 0) + 1;
    const tam = parseFloat(s.fontSize);
    const etiqueta = s.textTransform === "uppercase" || parseFloat(s.letterSpacing) >= 1;
    if (tam < (etiqueta ? regua.texto.minimoEtiquetaPx : regua.texto.minimoPx)) out.textoPequeno.push(`${quem(el)} ${tam}px`);
    usar("texto", s.color);

    // Texto translúcido é medido pela cor que de fato aparece: a mistura com o fundo.
    const bruto = rgba(s.color);
    const efetiva = (fd) => (bruto.a < 1 ? sobre(bruto, fd) : bruto);
    let f = fundo(el);
    const grande = tam >= 24 || (tam >= 18.66 && Number(s.fontWeight) >= 700);
    const minimo = grande ? 3 : 4.5;
    if (bruto && !f.imagem && contraste(efetiva(f), f) < minimo) {
      // Segunda opinião antes de acusar: há pintura ou camada sólida atrás do texto que não é um pai?
      const atras = fundoPorPonto(el);
      if (atras.imagem || contraste(efetiva(atras), atras) >= minimo) f = atras;
    }
    if (bruto && !f.imagem) {
      const c = efetiva(f);
      const k = contraste(c, f);
      if (k < minimo) out.contraste.push(`${quem(el)} ${k.toFixed(2)}:1 (${hex(c)}${bruto.a < 1 ? ` = ${Math.round(bruto.a * 100)}% de opacidade` : ""} sobre ${hex(f)})`);
    } else out.semContrasteMedido++;

    if (el.matches("p, li, dd, blockquote") && r.width / tam > regua.linhaMaximaEm && (el.innerText || "").length > 120) out.linhaLonga.push(`${quem(el)} ${Math.round(r.width / tam)}em`);
  }
  // Ordem dos títulos: pular nível (h2 → h4) ou mais de um h1
  const niveis = out.titulos.map((t) => Number(t[1]));
  out.titulosPulados = niveis.flatMap((n, i) => (i && n > niveis[i - 1] + 1 ? [`${out.titulos[i - 1]} → ${out.titulos[i]}`] : []));
  out.h1 = niveis.filter((n) => n === 1).length;
  for (const k of ["textoPequeno", "contraste", "toque", "estouro", "linhaLonga", "semNome"]) out[k] = [...new Set(out[k])];
  return out;
}

// Foco visível = o elemento muda de cara quando recebe foco. Compara o estilo focado com o mesmo
// elemento sem foco; uma sombra ou um sublinhado que já estavam lá antes não contam.
async function percorrerFoco(pagina, limite = 40) {
  const invisiveis = [];
  let vistos = 0;
  for (let i = 0; i < limite; i++) {
    await pagina.keyboard.press("Tab");
    const r = await pagina.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      if (el.tagName === "NEXTJS-PORTAL") return { marcado: true, nome: "" }; // sobreposição do next dev
      // Lê o próprio elemento, os pseudo-elementos e os primeiros descendentes: o realce do foco
      // pode estar num filho (.alvo:focus-visible .valor) ou num ::after.
      const assinatura = (n, pseudo) => {
        const s = getComputedStyle(n, pseudo);
        const contorno = s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0 && !/rgba\([^)]*,\s*0\)|transparent/.test(s.outlineColor) ? `${s.outlineWidth} ${s.outlineColor}` : "";
        return [contorno, s.boxShadow, s.textDecorationLine, s.backgroundColor, s.color, s.borderColor, s.transform, s.opacity, pseudo ? s.content : ""].join("|");
      };
      const ler = () =>
        [assinatura(el), assinatura(el, "::before"), assinatura(el, "::after"), ...[...el.querySelectorAll("*")].slice(0, 20).map((n) => assinatura(n))].join("§");
      const focado = ler();
      el.blur();
      const solto = ler();
      el.focus({ preventScroll: true });
      const nome = `${el.tagName.toLowerCase()}${[...el.classList].slice(0, 2).map((c) => "." + c).join("")} "${(el.innerText || el.getAttribute("aria-label") || "").trim().slice(0, 30)}"`;
      return { marcado: focado !== solto, nome };
    });
    if (!r) break;
    vistos++;
    if (!r.marcado) invisiveis.push(r.nome);
  }
  return { invisiveis: [...new Set(invisiveis)], vistos, limite };
}

async function medirRota(navegador, cookies, rota, w, h) {
  const ctx = await navegador.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: "no-preference" });
  const erros = [];
  const registro = { rota, rotulo, largura: w, status: null, urlFinal: null, captura: null, erros, focoInvisivel: [] };
  try {
    if (cookies) await ctx.addCookies(cookies);
    const pagina = await ctx.newPage();
    pagina.on("pageerror", (e) => erros.push(e.message));
    pagina.on("console", (m) => m.type() === "error" && erros.push("console: " + m.text().slice(0, 200)));
    try {
      const resp = await pagina.goto(opc.base.replace(/\/$/, "") + rota, { waitUntil: "networkidle", timeout: 60000 });
      registro.status = resp ? resp.status() : null;
    } catch (e) {
      erros.push("navegação: " + e.message.split("\n")[0]);
      return registro; // sem página, nada a medir: o resumo mostra "não medido"
    }
    if (registro.status >= 400) erros.push(`a página respondeu ${registro.status}`);
    // Rola até o fim para disparar revelações por rolagem. Com --quadros, fotografa a tela a cada
    // passo: numa página de scrollytelling a captura inteira não mostra o que o visitante vê.
    const base = path.join(opc.saida, `${rotulo}-${nomeArquivo(rota)}-${w}`);
    for (let passo = 0; passo <= 200; passo++) {
      const { y, fim } = await pagina.evaluate(() => ({ y: scrollY, fim: scrollY + innerHeight >= document.documentElement.scrollHeight - 2 }));
      if (opc.quadros && passo < 40) await pagina.screenshot({ path: `${base}-quadro-${String(passo).padStart(2, "0")}.png` }).catch(() => {});
      if (fim) break;
      await pagina.evaluate(() => scrollBy(0, Math.round(innerHeight * 0.8)));
      await pagina.waitForTimeout(opc.quadros ? 450 : 120);
      if ((await pagina.evaluate(() => scrollY)) === y) break;
    }
    await pagina.evaluate(() => scrollTo(0, 0));
    await pagina.waitForTimeout(400);
    registro.urlFinal = pagina.url();
    registro.captura = `${base}.png`;
    await pagina.screenshot({ path: registro.captura, fullPage: true }).catch((e) => erros.push("captura: " + e.message));
    const medida = await pagina.evaluate(medir, marca).catch((e) => ({ erro: e.message }));
    if (medida.erro) erros.push("medição: " + medida.erro.split("\n")[0]);
    else Object.assign(registro, medida, { medido: true });
    if (w >= 1024) {
      // Sem transições durante a leitura: no meio de uma transição o estilo focado ainda é o de antes.
      await pagina.addStyleTag({ content: "*, *::before, *::after { transition: none !important; animation: none !important; }" }).catch(() => {});
      await pagina.evaluate(() => { scrollTo(0, 0); document.activeElement?.blur(); });
      const foco = await percorrerFoco(pagina);
      registro.focoInvisivel = foco.invisiveis;
      registro.focoConferidos = foco.vistos;
      registro.focoLimite = foco.limite;
    }
  } catch (e) {
    // A página saiu do ar, redirecionou no meio da medição etc.: registra e segue para a próxima.
    erros.push("interrompido: " + e.message.split("\n")[0]);
  } finally {
    await ctx.close().catch(() => {});
  }
  return registro;
}

(async () => {
  const navegador = await chromium.launch();
  // Aceita a lista de cookies ou o arquivo inteiro do context.storageState() ({ cookies, origins }).
  const lidos = opc.cookies ? JSON.parse(fs.readFileSync(opc.cookies, "utf8")) : null;
  const cookies = lidos ? (Array.isArray(lidos) ? lidos : lidos.cookies) : null;
  const achados = [];
  for (const rota of rotas) {
    for (const [w, h] of tamanhos) achados.push(await medirRota(navegador, cookies, rota, w, h));
  }
  await navegador.close();
  fs.writeFileSync(path.join(opc.saida, "achados.json"), JSON.stringify(achados, null, 2));

  const linhas = [`# Checagem automática — ${rotulo}`, "", `Base: ${opc.base} · ${new Date().toISOString()}`, ""];
  linhas.push("| Rota | Largura | Status | Fontes | Cores fora | Texto pequeno | Contraste | Toque | Rolagem lateral | Linha longa | Sem nome | Foco invisível | Erros |", "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |");
  for (const a of achados) {
    const foraDaMarca = Object.keys(a.fontes || {}).filter((f) => !marca.fontes.includes(f) && !marca.fontesDeApoio.includes(f));
    linhas.push(`| ${a.rota}${a.urlFinal && new URL(a.urlFinal).pathname !== a.rota.split("?")[0] ? ` → ${new URL(a.urlFinal).pathname}` : ""} | ${a.largura} | ${a.status ?? "—"}${a.status >= 400 ? " ⚠" : ""} | ${!a.medido ? "⚠ NÃO MEDIDO" : foraDaMarca.length ? "⚠ " + foraDaMarca.join(", ") : "ok"} | ${Object.keys(a.coresFora || {}).length} | ${(a.textoPequeno || []).length} | ${(a.contraste || []).length} | ${(a.toque || []).length} | ${a.rolagemLateral ? a.rolagemLateral + "px" : "—"} | ${(a.linhaLonga || []).length} | ${(a.semNome || []).length} | ${a.focoInvisivel.length} | ${a.erros.length} |`);
  }
  linhas.push("", "## Detalhes", "");
  for (const a of achados) {
    const blocos = [
      ["Fontes usadas (elementos com texto)", Object.entries(a.fontes || {}).map(([f, n]) => `${f}: ${n}`)],
      ["Cores fora da paleta", Object.entries(a.coresFora || {}).map(([k, v]) => `${k} — ${v.join("; ")}`)],
      ["Texto pequeno", a.textoPequeno],
      ["Contraste baixo", a.contraste],
      ["Alvo de toque pequeno", a.toque],
      ["Passa da tela", (a.estouro || []).slice(0, 10)],
      ["Linha longa demais", a.linhaLonga],
      ["Sem nome acessível", a.semNome],
      ["Títulos que pulam nível", a.titulosPulados],
      ["Foco invisível (Tab)", a.focoInvisivel],
      ["Erros", a.erros],
    ].filter(([, v]) => v && v.length);
    linhas.push(`### ${a.rota} · ${a.largura}px${a.h1 !== 1 && a.h1 !== undefined ? ` · ${a.h1} h1` : ""}`, "", `Captura: \`${a.captura ?? "nenhuma"}\``, "");
    const notas = [];
    if (a.medido && a.semContrasteMedido) notas.push(`${a.semContrasteMedido} textos sem contraste medido (sobre pintura, fundo translúcido ou cor em outro espaço): confira na captura`);
    if (a.focoConferidos !== undefined) notas.push(`foco conferido nas primeiras ${a.focoConferidos} paradas do Tab (limite ${a.focoLimite})`);
    if (notas.length) linhas.push(...notas.map((n) => `_${n}_`), "");
    for (const [t, v] of blocos) linhas.push(`**${t}**`, ...v.slice(0, 15).map((x) => `- ${x}`), v.length > 15 ? `- … e mais ${v.length - 15}` : "", "");
  }
  fs.writeFileSync(path.join(opc.saida, "resumo.md"), linhas.join("\n"));
  const falhas = achados.filter((a) => !a.medido).length;
  console.log(`${falhas ? `atenção: ${falhas} de ${achados.length} telas NÃO medidas` : `ok: ${achados.length} telas medidas`} · resumo em ${path.join(opc.saida, "resumo.md")}`);
  if (falhas) process.exitCode = 3; // para quem chama em sequência perceber que algo ficou de fora
})().catch((e) => {
  console.error("falhou:", e.message);
  process.exit(1);
});
