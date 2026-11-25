// ============================================================================
// O ENCAIXE DO POSTER
// ----------------------------------------------------------------------------
// Roda com:  node teste/poster.js
const path = require('path');
const P = require(path.join(__dirname, '..', 'public', 'assets', 'poster.js'));

let falhas = 0;
const ok = (c, m, e) => {
  console.log((c ? '  OK  ' : '  FALHA') + '  ' + m + (e !== undefined ? '  -> ' + e : ''));
  if (!c) falhas++;
};

console.log('=== de 0 a 80 pessoas, nada sai do poster nem se sobrepõe ===');
{
  let fora = [], sobre = [], conta = [], miuda = [];
  for (let n = 0; n <= 80; n++) {
    const e = P.encaixar(n);
    if (e.cabem + e.fora !== n || e.placas.length !== e.cabem) conta.push(n);
    e.placas.forEach((p, i) => {
      if (p.x < P.MARGEM - 1 || p.x + p.l > P.L - P.MARGEM + 1 ||
          p.y < P.TETO_MIN || p.y + p.a > P.CHAO + 1) fora.push(n);
      if (p.a < P.PLACA_MIN - 0.01) miuda.push(n);
      e.placas.slice(i + 1).forEach(q => {
        if (p.x < q.x + q.l && q.x < p.x + p.l && p.y < q.y + q.a && q.y < p.y + p.a) sobre.push(n);
      });
    });
  }
  ok(!fora.length, 'todas dentro da margem', [...new Set(fora)].join() || undefined);
  ok(!sobre.length, 'nenhuma por cima da outra', [...new Set(sobre)].join() || undefined);
  ok(!conta.length, 'cabem + fora fecha com o total', conta.join() || undefined);
  ok(!miuda.length, 'nenhuma abaixo do mínimo legível');
}

console.log('\n=== quantas cabem ===');
{
  let max = 0;
  for (let n = 1; n <= 80; n++) if (P.encaixar(n).fora === 0) max = n;
  ok(max >= 40, 'pelo menos 40 sem ninguém de fora', max);
  ok(P.encaixar(80).fora > 0, 'passando disso, avisa');
}

console.log('\n=== até 14 pessoas a lista não cobre a foto ===');
for (const n of [1, 3, 6, 8, 14]) ok(P.encaixar(n).topo > 1000, n + ' pessoas', Math.round(P.encaixar(n).topo));

console.log('\n=== o título só afirma o que a lista permite ===');
{
  const m = { tipo: 'membro', nivel: 5 }, s = { tipo: 'superfã' }, semNivel = { tipo: 'membro', nivel: '' };
  ok(P.tituloDaLista([m]) === 'Subiu de nível', 'um com nível');
  ok(P.tituloDaLista([m, m]) === 'Subiram de nível', 'vários com nível');
  ok(P.tituloDaLista([s, s]) === 'Novos superfãs', 'só superfãs');
  ok(P.tituloDaLista([s, m]) === 'Destaques da live', 'misturado');
  ok(P.tituloDaLista([semNivel]) === 'Destaques da live', 'sem nível não "subiu"');
}

console.log(falhas ? '\n' + falhas + ' falha(s)' : '\ntudo certo');
process.exit(falhas ? 1 : 0);
