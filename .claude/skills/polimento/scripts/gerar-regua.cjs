#!/usr/bin/env node
// Regera regua.json a partir de src/app/globals.css e da paleta do Tailwind instalada.
// Uso (na raiz do repositório, depois do pnpm install): node .claude/skills/polimento/scripts/gerar-regua.cjs
/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("node:fs");
const path = require("node:path");
const [css,tw,out]=[process.argv[2]||"src/app/globals.css",process.argv[3]||"node_modules/tailwindcss/theme.css",process.argv[4]||path.join(__dirname,"regua.json")];
const conv=(s)=>{s=s.trim();if(s.startsWith('#'))return s.toLowerCase();const m=s.match(/oklch\(([^)]+)\)/);if(!m)return null;
const n=v=>v.endsWith('%')?parseFloat(v)/100:parseFloat(v);const p=m[1].split(/\s+/);const L=n(p[0]),C=n(p[1]),h=n(p[2]||'0')*Math.PI/180;
const A=C*Math.cos(h),B=C*Math.sin(h);const l=(L+0.3963377774*A+0.2158037573*B)**3,mm=(L-0.1055613458*A-0.0638541728*B)**3,k=(L-0.0894841775*A-1.291485548*B)**3;
return '#'+[4.0767416621*l-3.3077115913*mm+0.2309699292*k,-1.2684380046*l+2.6097574011*mm-0.3413193965*k,-0.0041960863*l-0.7034186147*mm+1.707614701*k].map(v=>{const c=v<=0.0031308?12.92*v:1.055*Math.max(v,0)**(1/2.4)-0.055;return Math.round(Math.min(1,Math.max(0,c))*255).toString(16).padStart(2,'0')}).join('')};
const g=fs.readFileSync(css,'utf8');const tokens={};
for(const [bloco,suf] of [[/:root\s*{([^}]*)}/,''],[/\.dark\s*{([^}]*)}/,'-escuro']]){const b=g.match(bloco)[1];for(const m of b.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)){const h=conv(m[2]);if(h)tokens[m[1]+suf]=h}}
const t=fs.readFileSync(tw,'utf8');const fam=['gray','slate','red','emerald','green','amber','blue','orange','violet','purple','pink','cyan'];const tail={branco:'#ffffff',preto:'#000000'};
for(const m of t.matchAll(/--color-([a-z]+)-(\d+):\s*([^;]+);/g)){if(fam.includes(m[1]))tail[m[1]+'-'+m[2]]=conv(m[3])}
const r={_leia:"Régua da checagem automática do polimento do moveTrack. 'tokens' são as variáveis de src/app/globals.css (tema claro e, com sufixo -escuro, o .dark), convertidas de oklch para hex. 'tailwind' são as famílias da paleta padrão do Tailwind 4 que o código já usa para estados (cinza, verde-esmeralda, vermelho, âmbar, azul, laranja dos gráficos, violeta/roxo das etiquetas). Cor de fora entra aqui só junto com a mudança no código que a justifica. Regere com o comando da Fase 2 da skill se globals.css mudar.",
fontes:["Geist","Geist Mono"],fontesDeApoio:["Geist Fallback","Geist Mono Fallback","system-ui","sans-serif","monospace","ui-monospace","Arial","Helvetica"],
tokens,tailwind:tail,tolerancia:10,texto:{minimoPx:14,minimoEtiquetaPx:12},alvoToqueMinimoPx:44,linhaMaximaEm:42};
fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n');console.log(Object.keys(tokens).length,Object.keys(tail).length);
