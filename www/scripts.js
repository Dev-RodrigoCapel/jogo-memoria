/* ============================================================
   JOGO DA MEMÓRIA — 2 jogadores · 2 temas (Frozen / Pokémon)
   placar e tempo individuais · fogos na vitória · PWA
============================================================ */
'use strict';

/* ============================================================
   TEMAS — cada tema define cartas, verso, música, cores e textos
============================================================ */
const TEMAS = {
  frozen: {
    nome: 'Reino do Gelo',
    subtitulo: '❄ dois jogadores · quem encontra mais pares vence ❄',
    botao: 'Começar ❄',
    denovo: 'Jogar de novo ❄',
    tituloMini: '❄ Reino do Gelo ❄',
    particula: '#ffffff',
    classe: 'tema-frozen',
    musica: 'musica.mp3',
    verso: 'images/verso.jpg',
    personagens: ['olaf','anna','frozen','kristoff','amigo','bruni','general','guarda','sven'],
    img: p => `images/${p}.jpg`
  },
  pokemon: {
    nome: 'Pokémon 1ª Geração',
    subtitulo: '⚡ dois jogadores · quem encontra mais pares vence ⚡',
    botao: 'Começar ⚡',
    denovo: 'Jogar de novo ⚡',
    tituloMini: '⚡ Pokémon 1ª Geração ⚡',
    particula: '#ffe066',
    classe: 'tema-pokemon',
    musica: 'pokemon-theme.mp3',
    verso: 'images/verso3.png',
    personagens: ['pikachu','bubasaur','charmander','squardou','gengar','mew','miau','pidioto','puffy'],
    img: p => `images/${p}.png`
  }
};
let temaAtual = TEMAS.frozen;
let PERSONAGENS = temaAtual.personagens;

/* ============================================================
   SONS — Web Audio API (sem arquivos externos)
============================================================ */
const som = (() => {
  let ac = null;
  let ligado = true;

  function ctx(){
    if(!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
    if(ac.state === 'suspended') ac.resume();
    return ac;
  }
  function nota(freq, dur, tipo, vol, quando, destino){
    const a = ctx();
    const t0 = a.currentTime + (quando || 0);
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = tipo; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(destino || a.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function ruido(dur, vol, freqFiltro, quando){
    const a = ctx();
    const t0 = a.currentTime + (quando || 0);
    const buf = a.createBuffer(1, a.sampleRate * dur, a.sampleRate);
    const d = buf.getChannelData(0);
    for(let i = 0; i < d.length; i++) d[i] = (Math.random()*2-1) * Math.pow(1 - i/d.length, 2);
    const s = a.createBufferSource(); s.buffer = buf;
    const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freqFiltro; f.Q.value = 0.9;
    const g = a.createGain(); g.gain.value = vol;
    s.connect(f).connect(g).connect(a.destination);
    s.start(t0);
  }
  return {
    _ctx: ctx,
    alternar(){ ligado = !ligado; return ligado; },
    get ligado(){ return ligado; },
    flip(){ if(!ligado) return; ruido(0.07, 0.18, 2600); nota(1400, 0.06, 'sine', 0.05, 0); },
    acerto(){
      if(!ligado) return;
      const seq = [523.25, 659.25, 783.99, 1046.5];
      seq.forEach((f, i) => { nota(f, 0.45, 'sine', 0.16, i*0.085); nota(f*2, 0.30, 'triangle', 0.05, i*0.085); });
      ruido(0.25, 0.06, 6000, 0.05);
    },
    erro(){
      if(!ligado) return;
      const a = ctx(); const t0 = a.currentTime;
      const o = a.createOscillator(); const g = a.createGain(); const f = a.createBiquadFilter();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(196, t0); o.frequency.exponentialRampToValueAtTime(98, t0 + 0.45);
      f.type = 'lowpass'; f.frequency.value = 900;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.14, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.5);
      o.connect(f).connect(g).connect(a.destination);
      o.start(t0); o.stop(t0 + 0.55);
      nota(82, 0.4, 'sine', 0.10, 0.06);
    },
    vez(){ if(!ligado) return; nota(440, 0.12, 'sine', 0.06, 0); nota(587, 0.14, 'sine', 0.05, 0.09); },
    vitoria(){
      if(!ligado) return;
      const acordes = [[523.25,659.25,783.99],[587.33,739.99,880.00],[659.25,830.61,987.77],[783.99,987.77,1174.66,1567.98]];
      acordes.forEach((ac2, i) => ac2.forEach(f => { nota(f, 0.6, 'triangle', 0.10, i*0.22); nota(f/2, 0.6, 'sine', 0.06, i*0.22); }));
      ruido(0.5, 0.08, 5000, 0.9);
    },
    pop(){ if(!ligado) return; ruido(0.30, 0.10, 350 + Math.random()*500); ruido(0.15, 0.05, 2500 + Math.random()*2000, 0.02); }
  };
})();

/* ---------- estado ---------- */
const estado = {
  jogadores: [ { nome:'Jogador 1', pares:0, tempoMs:0 }, { nome:'Jogador 2', pares:0, tempoMs:0 } ],
  vez: 0, inicioVez: null, travado: false, primeira: null, segunda: null,
  paresRestantes: PERSONAGENS.length, rodando: false
};

/* ---------- elementos ---------- */
const $ = id => document.getElementById(id);
const tabuleiro = $('tabuleiro');
const telaTemas = $('tela-temas');
const telaInicial = $('tela-inicial');
const telaFinal = $('tela-final');
const jogo = $('jogo');
const paineis = [$('painel-j1'), $('painel-j2')];
const elPares = [$('pares1'), $('pares2')];
const elTempo = [$('tempo1'), $('tempo2')];
const elNomes = [$('placar-nome1'), $('placar-nome2')];

/* ============================================================
   MÚSICA DE FUNDO — troca a trilha conforme o tema
============================================================ */
const trilha = (() => {
  const a = new Audio();
  a.loop = true; a.volume = 0.10; a.preload = 'auto';
  return {
    carregar(src){ const abs = new URL(src, location.href).href; if(a.src !== abs){ a.src = src; } },
    tocar(){ try{ a.currentTime = 0; }catch(e){} a.play().catch(() => {}); },
    pausar(){ a.pause(); },
    retomar(){ a.play().catch(() => {}); }
  };
})();

/* ============================================================
   SELEÇÃO E APLICAÇÃO DE TEMA
============================================================ */
function aplicarTema(chave){
  temaAtual = TEMAS[chave] || TEMAS.frozen;
  PERSONAGENS = temaAtual.personagens;
  document.body.classList.remove('tema-frozen', 'tema-pokemon');
  document.body.classList.add(temaAtual.classe);
  $('tela-inicial').querySelector('.subtitulo').textContent = temaAtual.subtitulo;
  document.querySelector('.titulo-mini').textContent = temaAtual.tituloMini;
  $('btn-iniciar').textContent = temaAtual.botao;
  $('btn-denovo').textContent = temaAtual.denovo;
  trilha.carregar(temaAtual.musica);
  document.title = 'Jogo da Memória — ' + temaAtual.nome;
}

/* ============================================================
   MONTAGEM DO TABULEIRO
============================================================ */
function montarTabuleiro(){
  tabuleiro.innerHTML = '';
  const cartas = [...PERSONAGENS, ...PERSONAGENS]
    .map(p => ({ p, ordem: Math.random() }))
    .sort((a,b) => a.ordem - b.ordem);
  for(const { p } of cartas){
    const card = document.createElement('div');
    card.className = 'memory-card';
    card.dataset.framework = p;
    card.innerHTML =
      `<img class="front-face" src="${temaAtual.img(p)}" alt="${p}">` +
      `<img class="back-face" src="${temaAtual.verso}" alt="verso da carta">`;
    card.addEventListener('click', virarCarta);
    tabuleiro.appendChild(card);
  }
}

/* ============================================================
   LÓGICA DO JOGO
============================================================ */
function virarCarta(){
  if(estado.travado || !estado.rodando) return;
  if(this === estado.primeira) return;
  if(this.classList.contains('matched')) return;
  this.classList.add('flip');
  som.flip();
  if(!estado.primeira){ estado.primeira = this; return; }
  estado.segunda = this;
  verificarPar();
}
function verificarPar(){
  const acertou = estado.primeira.dataset.framework === estado.segunda.dataset.framework;
  acertou ? marcarPar() : desfazerJogada();
}
function marcarPar(){
  som.acerto();
  estado.primeira.classList.add('matched');
  estado.segunda.classList.add('matched');
  estado.primeira.removeEventListener('click', virarCarta);
  estado.segunda.removeEventListener('click', virarCarta);
  const j = estado.jogadores[estado.vez];
  j.pares++; elPares[estado.vez].textContent = j.pares;
  atualizarCoroa(); limparJogada();
  estado.paresRestantes--;
  if(estado.paresRestantes === 0) fimDeJogo();
}
function desfazerJogada(){
  som.erro(); estado.travado = true;
  estado.primeira.classList.add('erro'); estado.segunda.classList.add('erro');
  setTimeout(() => {
    estado.primeira.classList.remove('flip','erro'); estado.segunda.classList.remove('flip','erro');
    limparJogada(); passarVez();
  }, 1000);
}
function limparJogada(){ estado.primeira = null; estado.segunda = null; estado.travado = false; }
function passarVez(){ acumularTempo(); estado.vez = 1 - estado.vez; estado.inicioVez = performance.now(); som.vez(); atualizarPaineis(); }
function atualizarPaineis(){ paineis.forEach((p,i) => p.classList.toggle('ativo', i === estado.vez)); }
function atualizarCoroa(){
  const [a,b] = estado.jogadores;
  paineis[0].classList.toggle('lider', a.pares > b.pares);
  paineis[1].classList.toggle('lider', b.pares > a.pares);
}

/* ============================================================
   TEMPO POR JOGADOR
============================================================ */
function acumularTempo(){
  if(estado.inicioVez !== null){
    estado.jogadores[estado.vez].tempoMs += performance.now() - estado.inicioVez;
    estado.inicioVez = null;
  }
}
function formatarTempo(ms){ const s = Math.floor(ms/1000); return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`; }
function tickRelogio(){
  if(estado.rodando){
    for(let i=0;i<2;i++){
      let ms = estado.jogadores[i].tempoMs;
      if(i === estado.vez && estado.inicioVez !== null) ms += performance.now() - estado.inicioVez;
      elTempo[i].textContent = formatarTempo(ms);
    }
  }
  requestAnimationFrame(tickRelogio);
}

/* ============================================================
   CONTROLES / INÍCIO / FIM
============================================================ */
document.querySelectorAll('.tema-card').forEach(b =>
  b.addEventListener('click', function(){
    aplicarTema(this.dataset.tema);
    telaTemas.classList.remove('visivel');
    telaInicial.classList.add('visivel');
  })
);
$('btn-voltar-tema').addEventListener('click', () => {
  telaInicial.classList.remove('visivel');
  telaTemas.classList.add('visivel');
});
$('btn-trocar').addEventListener('click', () => {
  estado.rodando = false; trilha.pausar();
  jogo.classList.add('escondido');
  telaFinal.classList.remove('visivel'); pararFogos();
  telaInicial.classList.remove('visivel');
  telaTemas.classList.add('visivel');
});

$('btn-iniciar').addEventListener('click', iniciar);
$('btn-denovo').addEventListener('click', () => { telaFinal.classList.remove('visivel'); pararFogos(); iniciar(); });
$('btn-reiniciar').addEventListener('click', iniciar);

let musicaPermitida = true;
$('btn-musica').addEventListener('click', function(){
  musicaPermitida = !musicaPermitida;
  if(musicaPermitida && estado.rodando) trilha.retomar(); else trilha.pausar();
  this.classList.toggle('mudo', !musicaPermitida);
});
$('btn-som').addEventListener('click', function(){
  const ligado = som.alternar();
  this.textContent = ligado ? '\u{1F50A}' : '\u{1F507}';
  this.classList.toggle('mudo', !ligado);
});
document.querySelectorAll('#tela-inicial input').forEach(inp =>
  inp.addEventListener('keydown', e => { if(e.key === 'Enter') iniciar(); })
);

function iniciar(){
  estado.jogadores[0] = { nome: ($('nome1').value.trim() || 'Jogador 1'), pares:0, tempoMs:0 };
  estado.jogadores[1] = { nome: ($('nome2').value.trim() || 'Jogador 2'), pares:0, tempoMs:0 };
  estado.vez = 0; estado.paresRestantes = PERSONAGENS.length; estado.rodando = true;
  limparJogada();
  elNomes[0].textContent = estado.jogadores[0].nome;
  elNomes[1].textContent = estado.jogadores[1].nome;
  elPares[0].textContent = elPares[1].textContent = '0';
  elTempo[0].textContent = elTempo[1].textContent = '0:00';
  paineis.forEach(p => p.classList.remove('lider'));
  montarTabuleiro(); atualizarPaineis();
  telaInicial.classList.remove('visivel');
  jogo.classList.remove('escondido');
  trilha.carregar(temaAtual.musica);
  if(musicaPermitida) trilha.tocar();
  estado.inicioVez = performance.now();
}

function fimDeJogo(){
  acumularTempo(); estado.rodando = false;
  const [a,b] = estado.jogadores;
  let venc = null, motivo = '';
  if(a.pares !== b.pares){ venc = a.pares > b.pares ? a : b; motivo = `com ${venc.pares} pares encontrados`; }
  else if(a.tempoMs !== b.tempoMs){ venc = a.tempoMs < b.tempoMs ? a : b; motivo = `no desempate pelo menor tempo (${formatarTempo(venc.tempoMs)})`; }
  if(venc){
    $('msg-vencedor').textContent = `${venc.nome} venceu!`;
    $('msg-detalhe').textContent = `Vitória ${motivo}`;
  } else {
    $('msg-vencedor').textContent = 'Empate perfeito!';
    $('msg-detalhe').textContent = 'Mesmos pares, mesmo tempo 👑👑';
  }
  $('resumo-final').innerHTML = estado.jogadores.map(j => `
    <div class="bloco ${venc === j ? 'vencedor' : ''}">
      <h4>${venc === j ? '🏆 ' : ''}${j.nome}</h4>
      <p>${j.pares} ${j.pares === 1 ? 'par' : 'pares'}<br>tempo: ${formatarTempo(j.tempoMs)}</p>
    </div>`).join('');
  setTimeout(() => { telaFinal.classList.add('visivel'); som.vitoria(); iniciarFogos(); }, 900);
}

/* ============================================================
   NEVE / PARTÍCULAS (fundo)
============================================================ */
(function neve(){
  const cv = $('neve'), cx = cv.getContext('2d');
  let W, H, flocos;
  function dimensiona(){
    W = cv.width = innerWidth; H = cv.height = innerHeight;
    flocos = Array.from({length: Math.min(140, W/8|0)}, () => ({
      x: Math.random()*W, y: Math.random()*H, r: 0.8 + Math.random()*2.6,
      v: 0.3 + Math.random()*0.9, o: 0.25 + Math.random()*0.6, s: Math.random()*100
    }));
  }
  dimensiona(); addEventListener('resize', dimensiona);
  (function anima(){
    cx.clearRect(0,0,W,H);
    cx.fillStyle = temaAtual.particula;
    const t = performance.now()/1000;
    for(const f of flocos){
      f.y += f.v; f.x += Math.sin(t + f.s)*0.4;
      if(f.y > H + 4){ f.y = -4; f.x = Math.random()*W; }
      cx.globalAlpha = f.o; cx.beginPath(); cx.arc(f.x, f.y, f.r, 0, 7); cx.fill();
    }
    cx.globalAlpha = 1; requestAnimationFrame(anima);
  })();
})();

/* ============================================================
   FOGOS DE ARTIFÍCIO (vitória)
============================================================ */
let fogosAtivos = false, fogosRAF = null;
function iniciarFogos(){
  const cv = $('fogos'), cx = cv.getContext('2d');
  cv.width = innerWidth; cv.height = innerHeight; fogosAtivos = true;
  const cores = ['#36c7ff','#9fdcff','#ff5ea8','#ffd166','#b388ff','#7CFFB2','#ffffff'];
  const foguetes = [], particulas = [];
  function lancar(){
    foguetes.push({ x: cv.width*(0.15 + Math.random()*0.7), y: cv.height + 10,
      vx: (Math.random()-0.5)*2, vy: -(9 + Math.random()*4),
      alvo: cv.height*(0.15 + Math.random()*0.35), cor: cores[(Math.random()*cores.length)|0] });
  }
  let ultimoPop = 0;
  function explodir(f){
    const agora = performance.now();
    if(agora - ultimoPop > 220){ som.pop(); ultimoPop = agora; }
    const n = 60 + (Math.random()*50|0);
    for(let i=0;i<n;i++){
      const a = Math.random()*Math.PI*2, v = 1.5 + Math.random()*5;
      particulas.push({ x:f.x, y:f.y, vx:Math.cos(a)*v, vy:Math.sin(a)*v,
        vida: 60 + Math.random()*40, max: 100, cor: Math.random()<0.85 ? f.cor : '#ffffff', r: 1.2 + Math.random()*1.8 });
    }
  }
  let cont = 0;
  (function anima(){
    if(!fogosAtivos) return;
    fogosRAF = requestAnimationFrame(anima);
    cx.globalCompositeOperation = 'destination-out'; cx.fillStyle = 'rgba(0,0,0,.18)'; cx.fillRect(0,0,cv.width,cv.height);
    cx.globalCompositeOperation = 'lighter';
    if(cont++ % 28 === 0) lancar();
    if(Math.random() < 0.02) lancar();
    for(let i=foguetes.length-1;i>=0;i--){
      const f = foguetes[i]; f.x += f.vx; f.y += f.vy; f.vy += 0.08;
      cx.fillStyle = f.cor; cx.beginPath(); cx.arc(f.x, f.y, 2.4, 0, 7); cx.fill();
      if(f.y <= f.alvo || f.vy >= 0){ explodir(f); foguetes.splice(i,1); }
    }
    for(let i=particulas.length-1;i>=0;i--){
      const p = particulas[i]; p.x += p.vx; p.y += p.vy; p.vy += 0.045; p.vx *= 0.985; p.vy *= 0.985; p.vida--;
      if(p.vida <= 0){ particulas.splice(i,1); continue; }
      cx.globalAlpha = Math.min(1, p.vida/40); cx.fillStyle = p.cor; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 7); cx.fill();
    }
    cx.globalAlpha = 1;
  })();
}
function pararFogos(){
  fogosAtivos = false; if(fogosRAF) cancelAnimationFrame(fogosRAF);
  const cv = $('fogos'); cv.getContext('2d').clearRect(0,0,cv.width,cv.height);
}

/* relógio global + tema inicial */
aplicarTema('frozen');
tickRelogio();
