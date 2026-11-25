// ============================================================================
// O POSTER DO MURAL, DESENHADO DIRETO NO CANVAS
// ----------------------------------------------------------------------------
// Antes o poster era HTML e o html2canvas "fotografava" a tela. O problema não
// era o desenho, era o teto: ele não sabe fazer brilho, sombra, blur nem corte
// inclinado, então tudo que separa uma arte de uma tela de aplicativo ficava
// proibido. Aqui o canvas que aparece no mural JÁ É o PNG de 1080x1920 — não há
// uma segunda versão pra sair diferente.
//
// Só usa o que o Safari do iPad também tem: nada de `ctx.filter`, `roundRect`
// ou `letterSpacing`.
// ============================================================================
(function (raiz) {
  'use strict';

  const L = 1080, A = 1920;
  const FONTE = '"Barlow Condensed", "Rajdhani", "Arial Narrow", sans-serif';
  const INCLINA = 0.2;          // o quanto as placas deitam (tangente do ângulo)

  const CORES_TIPO = {
    presenteador: { forte: '#3E7BFA', clara: '#8FB6FF', funda: '#16338F' },
    membro:       { forte: '#FF7A1A', clara: '#FFC184', funda: '#8F3206' },
    'superfã':    { forte: '#C64FF2', clara: '#EBB0FF', funda: '#5E1690' }
  };
  const ROTULO = { presenteador: 'Presenteador', membro: 'Membro', 'superfã': 'Novo superfã' };

  // Os mesmos glifos do mural, em 24x24. `traco` é contorno; `cheio`, preenchido.
  const ICONES = {
    presenteador: { traco: 'M20 12v10H4V12M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z' },
    membro:       { traco: 'M5 13l7-7 7 7M5 20l7-7 7 7' },
    'superfã':    { cheio: 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z' }
  };
  const COROA = 'M3 8l4.2 3 4.8-6.2L16.8 11 21 8l-2 10H5L3 8z';

  // ==========================================================================
  // O ENCAIXE: só conta, sem tela — é o que o teste cobre
  // --------------------------------------------------------------------------
  // Poucas pessoas: placas grandes, uma coluna. Muitas: duas colunas, antes de
  // espremer. `topo` é onde o bloco começa; tudo acima dele é da foto.
  // ==========================================================================
  const MARGEM = 60;
  const CHAO = A - 96;           // nada encosta no pé: o story cobre essa faixa
  const TETO_MIN = 470;          // com a lista lotada, a foto ainda fica com isto
  const FOTO_FIM = 1020;         // com pouca gente, as placas começam daqui pra baixo
  const CABECALHO = 96;
  const UMA_COLUNA_ATE = 6;
  const PLACA_MIN = 52;
  // sozinha ou em dupla, a placa é a manchete; daí pra cima, lista
  // (e em duas colunas a placa é curta: alta demais, o conteúdo não cabe nela)
  const placaMax = qtd => (qtd === 1 ? 210 : qtd === 2 ? 190 : qtd > UMA_COLUNA_ATE ? 108 : 164);

  function encaixar(qtd) {
    const colunas = qtd > UMA_COLUNA_ATE ? 2 : 1;
    const filas = Math.ceil(qtd / colunas);
    if (!qtd) return { colunas: 1, filas: 0, cabem: 0, fora: 0, placas: [], cabecalhoY: CHAO, topo: A, fotoY: 0 };

    // A primeira abre o poster um pouco maior — só onde há hierarquia pra mostrar.
    const destaque = colunas === 1 && qtd >= 2 ? 1.18 : 1;
    const peso = filas - 1 + destaque;

    const altura = teto => {
      const util = CHAO - teto - CABECALHO;
      return util / (peso + 0.13 * (filas - 1));   // 0.13 da placa é o vão
    };
    // Primeiro sem invadir a foto; se a placa ficaria miúda, sobe por cima dela.
    const conforto = colunas === 1 ? 96 : 78;
    let h = altura(FOTO_FIM);
    if (h < conforto) h = Math.min(conforto, altura(TETO_MIN));
    h = Math.max(PLACA_MIN, Math.min(placaMax(qtd), h));

    const vao = h * 0.13;
    const cabemFilas = Math.min(filas,
      Math.floor((CHAO - TETO_MIN - CABECALHO + vao - h * (destaque - 1)) / (h + vao) + 1e-6));
    const cabem = Math.min(qtd, cabemFilas * colunas);

    const bloco = CABECALHO + h * (cabemFilas - 1 + destaque) + vao * (cabemFilas - 1);
    // Sobrou espaço (pouca gente): assenta um pouco abaixo do meio da sobra, que
    // deixa a foto respirar sem largar um buraco no pé.
    const sobra = Math.max(0, CHAO - FOTO_FIM - bloco);
    const topo = CHAO - bloco - sobra * 0.38;
    // e a foto desce um pouco pra acompanhar, em vez de abrir um vazio entre as duas
    const fotoY = Math.min(130, sobra * 0.3);

    const vaoCol = 24;
    const larg = (L - MARGEM * 2 - vaoCol * (colunas - 1)) / colunas;
    const placas = [];
    let y = topo + CABECALHO;
    for (let f = 0; f < cabemFilas; f++) {
      const alt = f === 0 ? h * destaque : h;
      for (let c = 0; c < colunas && placas.length < cabem; c++) {
        // sobrou uma sozinha na última fila: vai pro meio, não pro canto
        const sozinha = colunas === 2 && placas.length === cabem - 1 && c === 0;
        const x = sozinha ? (L - larg) / 2 : MARGEM + c * (larg + vaoCol);
        placas.push({ x, y, l: larg, a: alt, destaque: f === 0 && destaque > 1 });
      }
      y += alt + vao;
    }
    return { colunas, filas: cabemFilas, cabem, fora: qtd - cabem, placas, cabecalhoY: topo, topo, fotoY };
  }

  // O título da lista só afirma o que dá pra saber pela própria lista.
  function tituloDaLista(linhas) {
    if (linhas.every(p => p.tipo === 'superfã')) return linhas.length > 1 ? 'Novos superfãs' : 'Novo superfã';
    if (linhas.every(p => p.tipo !== 'superfã' && p.nivel)) return linhas.length > 1 ? 'Subiram de nível' : 'Subiu de nível';
    return 'Destaques da live';
  }

  // ---------- miudezas de desenho ----------
  function novoCanvas(l, a) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(l)); c.height = Math.max(1, Math.round(a));
    return c;
  }
  function placa(ctx, x, y, l, a, inclina = INCLINA) {
    const d = a * inclina;
    ctx.beginPath();
    ctx.moveTo(x + d, y); ctx.lineTo(x + l, y);
    ctx.lineTo(x + l - d, y + a); ctx.lineTo(x, y + a);
    ctx.closePath();
  }
  function grad(ctx, x0, y0, x1, y1, paradas) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    paradas.forEach(([p, c]) => g.addColorStop(p, c));
    return g;
  }
  // sorteio com semente: as brasas não podem pular de lugar a cada pessoa nova
  function sorteio(semente) {
    let s = semente >>> 0;
    return () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // hex, rgb() ou hsl() -> a mesma cor com outra opacidade
  let sonda = null;
  function alfa(cor, op) {
    if (!sonda) sonda = novoCanvas(1, 1).getContext('2d', { willReadFrequently: true });
    sonda.clearRect(0, 0, 1, 1);
    sonda.fillStyle = '#000'; sonda.fillStyle = cor;
    sonda.fillRect(0, 0, 1, 1);
    const d = sonda.getImageData(0, 0, 1, 1).data;
    return 'rgba(' + d[0] + ',' + d[1] + ',' + d[2] + ',' + op + ')';
  }
  function fonte(peso, px, italico = true) {
    return (italico ? 'italic ' : '') + peso + ' ' + px.toFixed(1) + 'px ' + FONTE;
  }
  function larguraEspacada(ctx, txt, esp) {
    const letras = Array.from(txt);
    return letras.reduce((s, c) => s + ctx.measureText(c).width, 0) + esp * Math.max(0, letras.length - 1);
  }
  function escreverEspacado(ctx, txt, x, y, esp) {
    for (const c of Array.from(txt)) { ctx.fillText(c, x, y); x += ctx.measureText(c).width + esp; }
  }
  // Número não leva reticência: "1231…" é outro nível. Encolhe o quanto for.
  function caberInteiro(ctx, txt, peso, px, max) {
    ctx.font = fonte(peso, px);
    return { txt, px: px * Math.min(1, max / ctx.measureText(txt).width) };
  }
  // Encolhe até 62% e só depois corta: nome cortado é pior que nome menor.
  function caber(ctx, txt, peso, px, max) {
    ctx.font = fonte(peso, px);
    const l = ctx.measureText(txt).width;
    if (l <= max) return { txt, px };
    const menor = Math.max(px * 0.62, px * max / l * 0.98);   // 0.98: a largura do texto não encolhe bem em linha reta
    ctx.font = fonte(peso, menor);
    if (ctx.measureText(txt).width <= max) return { txt, px: menor };
    // Array.from: cortar no meio de um emoji deixa um quadradinho no lugar
    let letras = Array.from(txt);
    while (letras.length > 1 && ctx.measureText(letras.join('') + '…').width > max) letras.pop();
    return { txt: letras.join('').trimEnd() + '…', px: menor };
  }

  // ==========================================================================
  // O FUNDO
  // ==========================================================================

  // Blur sem `filter`: encolhe e estica em passos. Serve porque aqui o blur é
  // sempre forte — ninguém vai ver detalhe nenhum nele.
  function borrar(fonteImg, sx, sy, sl, sa, l, a) {
    const p1 = novoCanvas(64, 64 * a / l);
    const c1 = p1.getContext('2d');
    c1.imageSmoothingQuality = 'high';
    c1.drawImage(fonteImg, sx, sy, sl, sa, 0, 0, p1.width, p1.height);
    const p2 = novoCanvas(14, 14 * a / l);
    const c2 = p2.getContext('2d');
    c2.imageSmoothingQuality = 'high';
    c2.drawImage(p1, 0, 0, p2.width, p2.height);
    return p2;
  }

  function desenharFundo(ctx, o, enc) {
    const base = (o.cores && o.cores.base2) || '#050403';
    ctx.fillStyle = o.foto ? base : o.tema.bg;
    ctx.fillRect(0, 0, L, A);

    if (o.foto) desenharFoto(ctx, o.foto, base, enc);
    else desenharSemFoto(ctx, o.tema);

    if (!enc.placas.length) return;

    // A LUZ DE TRÁS DA LISTA: é ela que amarra a arte com as placas, em vez de
    // a foto acabar e começar um vazio preto.
    const acento = corDeAcento(o);
    const meio = (enc.topo + CHAO) / 2, raio = Math.max(620, (CHAO - enc.topo) * 0.75);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.translate(L / 2, meio); ctx.scale(1, raio / 900);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 900);
    g.addColorStop(0, alfa(acento, 0.26));
    g.addColorStop(0.5, alfa(acento, 0.10));
    g.addColorStop(1, alfa(acento, 0));
    ctx.fillStyle = g; ctx.fillRect(-900, -900, 1800, 1800);
    ctx.restore();

    // e o escuro por cima da foto, só onde a lista passa
    ctx.fillStyle = grad(ctx, 0, enc.topo - 130, 0, A, [
      [0, 'rgba(0,0,0,0)'], [0.2, 'rgba(0,0,0,.45)'], [0.7, 'rgba(0,0,0,.5)'], [1, 'rgba(0,0,0,.82)']
    ]);
    ctx.fillRect(0, enc.topo - 130, L, A);
  }

  function desenharFoto(ctx, foto, base, enc) {
    const fl = foto.naturalWidth || foto.width, fa = foto.naturalHeight || foto.height;

    // Largura cheia sempre que der: cortar dos lados come o nome da tropa, que
    // costuma ir de ponta a ponta. Só foto deitada é ampliada, pra não virar
    // uma tira no topo.
    const alvoMin = enc.placas.length ? 900 : 1250;
    const e = Math.max(L / fl, alvoMin / fa);
    const l = fl * e, a = fa * e;
    const x = (L - l) / 2;
    const visivel = Math.min(a, A);
    // com a lista vazia o poster é só a foto: ela assenta no meio
    // Descer só serve pra foto de topo escuro, que some no fundo. Numa foto clara
    // sobraria uma faixa atravessada em cima — essa fica colada no topo.
    const desce = enc.placas.length ? Math.min(enc.fotoY, A - visivel) : (A - visivel) * 0.35;
    const topo = corDoTopo(foto, fl, fa);
    const y = topo.luz < 34 ? Math.max(0, desce) : 0;

    // 1. a própria foto, borrada, cobrindo o poster inteiro
    const fundo = borrar(foto, 0, fa * 0.35, fl, fa * 0.65, L, A);
    ctx.save();
    ctx.imageSmoothingQuality = 'high';
    ctx.globalAlpha = 0.62;
    ctx.translate(0, A); ctx.scale(1, -1);        // espelhada: o pé da foto encosta nele mesmo
    ctx.drawImage(fundo, 0, 0, L, A);
    ctx.restore();

    // o que sobra em cima quando ela desce continua a cor do topo da própria foto
    if (y > 0) {
      ctx.fillStyle = grad(ctx, 0, 0, 0, y * 2 + 200, [[0, topo.cor], [0.55, topo.cor], [1, alfa(topo.cor, 0)]]);
      ctx.fillRect(0, 0, L, y * 2 + 200);
    }

    // 2. a foto nítida, derretendo no borrado em vez de terminar numa linha
    if (visivel >= A) {
      ctx.drawImage(foto, x, y, l, a);
    } else {
      const camada = novoCanvas(L, visivel);
      const c = camada.getContext('2d');
      c.imageSmoothingQuality = 'high';
      c.drawImage(foto, x, 0, l, a);
      c.globalCompositeOperation = 'destination-out';
      c.fillStyle = grad(c, 0, visivel * 0.76, 0, visivel, [
        [0, 'rgba(0,0,0,0)'], [0.45, 'rgba(0,0,0,.3)'], [0.8, 'rgba(0,0,0,.82)'], [1, 'rgba(0,0,0,1)']
      ]);
      c.fillRect(0, visivel * 0.76, L, visivel);
      if (y > 0) {
        const some = Math.min(64, y);
        c.fillStyle = grad(c, 0, 0, 0, some, [[0, 'rgba(0,0,0,1)'], [1, 'rgba(0,0,0,0)']]);
        c.fillRect(0, 0, L, some);
      }
      ctx.drawImage(camada, 0, y);
    }

    // 3. o pé do poster morre na cor da foto
    ctx.fillStyle = grad(ctx, 0, A * 0.55, 0, A, [[0, alfa(base, 0)], [1, alfa(base, 0.9)]]);
    ctx.fillRect(0, A * 0.55, L, A * 0.45);
  }

  function corDoTopo(foto, fl, fa) {
    const c = novoCanvas(16, 2).getContext('2d', { willReadFrequently: true });
    c.drawImage(foto, 0, 0, fl, Math.max(1, fa * 0.03), 0, 0, 16, 2);
    const d = c.getImageData(0, 0, 16, 2).data, n = d.length / 4;
    let r = 0, g = 0, b = 0;
    for (let i = 0; i < d.length; i += 4) { r += d[i] / n; g += d[i + 1] / n; b += d[i + 2] / n; }
    return { luz: r * 0.3 + g * 0.59 + b * 0.11,
             cor: 'rgb(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ')' };
  }

  // Sem foto: as cores da marca. Apresentável, e atrás do que importa.
  function desenharSemFoto(ctx, t) {
    ctx.fillStyle = grad(ctx, 0, 0, L * 0.3, A, [[0, t.card], [1, t.bg]]);
    ctx.fillRect(0, 0, L, A);
    const bola = (x, y, r, cor, op) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, alfa(cor, op)); g.addColorStop(1, alfa(cor, 0));
      ctx.fillStyle = g; ctx.fillRect(0, 0, L, A);
    };
    bola(L * 0.5, 120, 1050, t.ember1, 0.5);
    bola(L * 0.95, 900, 800, t.ember2, 0.32);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 7; i++) {
      placa(ctx, -300 + i * 230, -40, 92, 1150, 0.5);
      ctx.fillStyle = grad(ctx, 0, 0, 0, 1100, [[0, alfa(t.ember1, 0.13)], [1, alfa(t.ember1, 0)]]);
      ctx.fill();
    }
    ctx.restore();
  }

  function corDeAcento(o) {
    if (o.foto) return (o.cores && o.cores.brasa) || '#8a8f9c';
    return o.tema.ember1;
  }
  function corDeAcentoClara(o) {
    if (o.foto) return (o.cores && o.cores.brasaClara) || '#ffffff';
    return o.tema.brasa1 || '#ffffff';
  }

  // As brasas em duas camadas — as de longe grandes e apagadas, as de perto
  // miúdas e acesas. Ficam ATRÁS de quem subiu de nível, nunca por cima.
  function desenharBrasas(ctx, o) {
    const rnd = sorteio(7);
    const cor = corDeAcento(o), clara = corDeAcentoClara(o);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 90; i++) {
      const longe = i % 4 === 0;
      const x = rnd() * L, y = A * (0.4 + rnd() * 0.6);
      const r = longe ? 14 + rnd() * 26 : 1.6 + rnd() * 3.6;
      const op = longe ? 0.04 + rnd() * 0.09 : 0.35 + rnd() * 0.5;
      if (!longe) {
        // a de perto sobe: um risco curto, não uma bolinha
        ctx.save();
        ctx.translate(x, y); ctx.rotate(-0.5 + rnd() * 0.9);
        ctx.scale(1, 1.4 + rnd() * 2.4);
        brilho(ctx, 0, 0, r * 2.6, [[0, alfa(clara, op)], [0.25, alfa(cor, op * 0.8)], [1, alfa(cor, 0)]]);
        ctx.restore();
      } else {
        brilho(ctx, x, y, r, [[0, alfa(cor, op)], [0.7, alfa(cor, op * 0.7)], [1, alfa(cor, 0)]]);
      }
    }
    ctx.restore();
  }
  function brilho(ctx, x, y, r, paradas) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    paradas.forEach(([p, c]) => g.addColorStop(p, c));
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Grão: é pra ser sentido, não visto. Esparso e de alfa baixo — forte, vira
  // chiado de JPEG ruim.
  let grao = null;
  function desenharGrao(ctx) {
    if (!grao) {
      grao = novoCanvas(256, 256);
      const c = grao.getContext('2d'), im = c.createImageData(256, 256), rnd = sorteio(31);
      for (let i = 0; i < im.data.length; i += 4) {
        im.data[i] = im.data[i + 1] = im.data[i + 2] = 255;
        im.data[i + 3] = rnd() < 0.6 ? 0 : rnd() * 15;
      }
      c.putImageData(im, 0, 0);
    }
    ctx.fillStyle = ctx.createPattern(grao, 'repeat');
    ctx.fillRect(0, 0, L, A);
  }

  // ==========================================================================
  // A LISTA
  // ==========================================================================
  function desenharCabecalho(ctx, o, enc, linhas) {
    const txt = tituloDaLista(linhas).toUpperCase();
    const px = 50, esp = 7, y = enc.cabecalhoY + 44;
    const acento = corDeAcento(o), clara = corDeAcentoClara(o);
    ctx.save();
    ctx.font = fonte(800, px);
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const l = larguraEspacada(ctx, txt, esp);
    const x = (L - l) / 2;
    ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 3;
    ctx.fillStyle = '#FFFFFF';
    escreverEspacado(ctx, txt, x, y, esp);

    // os riscos dos lados, acabando em ponta
    ctx.shadowColor = alfa(acento, 0.9); ctx.shadowBlur = 18; ctx.shadowOffsetY = 0;
    const de = MARGEM, ate = x - 32;
    [[de, ate], [L - de, L - ate]].forEach(([longe, perto]) => {
      const dir = perto > longe ? 1 : -1;
      ctx.fillStyle = grad(ctx, longe, 0, perto, 0, [[0, alfa(acento, 0)], [0.6, acento], [1, clara]]);
      ctx.beginPath();
      ctx.moveTo(longe, y); ctx.lineTo(perto, y - 4); ctx.lineTo(perto - dir * 6, y + 4);
      ctx.closePath(); ctx.fill();
    });
    ctx.restore();
  }

  function desenharIcone(ctx, desenho, cx, cy, tam, cor) {
    if (typeof Path2D === 'undefined') return;
    ctx.save();
    ctx.translate(cx - tam / 2, cy - tam / 2); ctx.scale(tam / 24, tam / 24);
    if (desenho.cheio) { ctx.fillStyle = cor; ctx.fill(new Path2D(desenho.cheio)); }
    else {
      ctx.strokeStyle = cor; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.stroke(new Path2D(desenho.traco));
    }
    ctx.restore();
  }

  function desenharPlaca(ctx, p, r) {
    const cor = CORES_TIPO[p.tipo] || CORES_TIPO.membro;
    const { x, y, l, a } = r;
    const d = a * INCLINA;
    // O conteúdo se mede pela placa, mas não só pela altura: placa curta e alta
    // faria o número engolir o nome.
    const k = Math.min(a, l * 0.2);
    const curta = l < 600;
    const temNivel = p.tipo !== 'superfã' && p.nivel;

    ctx.save();

    // o brilho da cor do tipo, vazando por trás da placa
    ctx.save();
    ctx.shadowColor = alfa(cor.forte, r.destaque ? 0.75 : 0.45);
    ctx.shadowBlur = r.destaque ? 54 : 30;
    ctx.fillStyle = '#0A0808';
    placa(ctx, x, y, l, a); ctx.fill();
    ctx.restore();

    // o corpo: escuro, tingido pela cor do tipo nas duas pontas
    placa(ctx, x, y, l, a);
    ctx.save(); ctx.clip();
    ctx.fillStyle = grad(ctx, x, 0, x + l, 0, [
      [0, alfa(cor.funda, 0.95)], [0.38, alfa(cor.funda, 0.4)], [0.62, alfa(cor.funda, 0.34)], [1, alfa(cor.funda, 0.95)]
    ]);
    ctx.fillRect(x, y, l, a);
    ctx.fillStyle = grad(ctx, 0, y, 0, y + a, [
      [0, 'rgba(255,255,255,.16)'], [0.5, 'rgba(255,255,255,.03)'], [0.5, 'rgba(0,0,0,.12)'], [1, 'rgba(0,0,0,.34)']
    ]);
    ctx.fillRect(x, y, l, a);

    // a aba do ícone, na cor cheia
    const aba = k * 0.98;
    placa(ctx, x, y, aba + d, a);
    ctx.fillStyle = grad(ctx, x, y, x + aba, y + a, [[0, cor.clara], [0.35, cor.forte], [1, cor.funda]]);
    ctx.fill();
    // o filete claro que separa a aba do corpo
    placa(ctx, x + aba + a * 0.06, y, a * 0.04 + d, a);
    ctx.fillStyle = alfa(cor.clara, 0.85); ctx.fill();
    ctx.restore();

    // o contorno: luz em cima, quase nada embaixo
    placa(ctx, x, y, l, a);
    ctx.strokeStyle = grad(ctx, 0, y, 0, y + a, [[0, alfa(cor.clara, 0.75)], [1, alfa(cor.forte, 0.25)]]);
    ctx.lineWidth = r.destaque ? 3 : 2;
    ctx.stroke();

    const cy = y + a / 2;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 2;
    desenharIcone(ctx, ICONES[p.tipo] || ICONES.membro, x + (aba + d) / 2, cy, k * 0.5, '#FFFFFF');
    ctx.restore();

    // --- o lado direito: o nível é a notícia da linha ---
    let fim = x + l - d - k * 0.2;
    ctx.textBaseline = 'alphabetic';
    if (temNivel) {
      const num = caberInteiro(ctx, String(p.nivel), 900, k * 0.86, l * 0.3);
      ctx.font = fonte(900, num.px);
      const lNum = ctx.measureText(num.txt).width;
      const baseNum = cy + num.px * 0.355;
      ctx.save();
      ctx.textAlign = 'left';
      ctx.shadowColor = alfa(cor.forte, 0.95); ctx.shadowBlur = k * 0.22;
      ctx.fillStyle = grad(ctx, 0, baseNum - num.px * 0.7, 0, baseNum, [[0, '#FFFFFF'], [0.45, '#FFFFFF'], [1, cor.clara]]);
      ctx.fillText(num.txt, fim - lNum, baseNum);
      ctx.restore();

      fim -= lNum + k * 0.18;
      // Em duas colunas a palavra "nível" saía do espaço do nome, e nome cortado
      // é pior: a legenda de baixo diz ("nível de membro").
      if (!curta) {
        const pxRot = k * 0.2, espRot = pxRot * 0.1;
        ctx.font = fonte(700, pxRot);
        const lRot = larguraEspacada(ctx, 'NÍVEL', espRot);
        ctx.fillStyle = cor.clara;
        ctx.textAlign = 'left';
        escreverEspacado(ctx, 'NÍVEL', fim + k * 0.05 - lRot, cy + pxRot * 0.35, espRot);
        fim -= lRot + k * 0.13;
      }
    } else {
      ctx.save();
      ctx.shadowColor = alfa(cor.forte, 0.95); ctx.shadowBlur = k * 0.2;
      desenharIcone(ctx, { cheio: COROA }, fim - k * 0.24, cy, k * 0.54, cor.clara);
      ctx.restore();
      fim -= k * 0.68;
    }

    // --- nome e tipo ---
    const ini = x + aba + d + k * 0.16;
    const max = fim - ini;
    const nome = caber(ctx, String(p.nome == null ? '' : p.nome).toUpperCase(), 800, k * (k >= 84 ? 0.48 : 0.56), max);
    // placa baixa: a legenda viraria poeira. A cor e o ícone já dizem o tipo.
    let comRotulo = k >= 84;
    const pxTipo = k * (curta ? 0.205 : 0.19);
    const tipo = ROTULO[p.tipo] || p.tipo || '';
    let rotulo = (curta && temNivel ? 'Nível de ' + tipo : tipo).toUpperCase();
    if (comRotulo) {
      ctx.font = fonte(700, pxTipo);
      const cabe = r => larguraEspacada(ctx, r, pxTipo * 0.12) <= max + k * 0.06;
      if (!cabe(rotulo)) rotulo = tipo.toUpperCase();
      comRotulo = cabe(rotulo);
    }
    const alto = nome.px * 0.7 + (comRotulo ? k * 0.12 + pxTipo * 0.7 : 0);
    const baseNome = cy - alto / 2 + nome.px * 0.7;
    ctx.save();
    ctx.textAlign = 'left';
    ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2;
    ctx.font = fonte(800, nome.px);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(nome.txt, ini, baseNome);
    if (comRotulo) {
      ctx.font = fonte(700, pxTipo);
      ctx.fillStyle = cor.clara;
      escreverEspacado(ctx, rotulo,
        ini - k * 0.05, cy + alto / 2, pxTipo * 0.12);
    }
    ctx.restore();

    ctx.restore();
  }

  // ==========================================================================
  // o: { linhas, foto, cores, tema }  ->  { fora }
  // ==========================================================================
  function desenhar(canvas, o) {
    if (canvas.width !== L || canvas.height !== A) { canvas.width = L; canvas.height = A; }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, L, A);
    const enc = encaixar(o.linhas.length);

    desenharFundo(ctx, o, enc);
    if (enc.placas.length) {
      desenharBrasas(ctx, o);
      desenharCabecalho(ctx, o, enc, o.linhas);
      enc.placas.forEach((r, i) => desenharPlaca(ctx, o.linhas[i], r));
    }
    desenharGrao(ctx);
    return { fora: enc.fora };
  }

  // As fontes só baixam quando alguém usa, e canvas não conta como "usar": sem
  // pedir na mão, o poster sai na fonte reserva. Os nomes vão junto porque a
  // Google Fonts parte o arquivo por alfabeto.
  function carregarFontes(textos) {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    const t = 'ABCÇÃÉÍNÍVEL0123456789' + (textos || []).join('').toUpperCase();
    return Promise.all([700, 800, 900].map(p =>
      document.fonts.load('italic ' + p + ' 40px "Barlow Condensed"', t).catch(() => {})));
  }

  const api = { L, A, MARGEM, CHAO, TETO_MIN, PLACA_MIN, encaixar, tituloDaLista, desenhar, carregarFontes };
  raiz.Poster = api;
  // o teste roda isto no Node, onde não existe `window`
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
