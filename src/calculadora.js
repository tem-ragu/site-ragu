// Calculadora de preço para iFood: preço no app = preço do balcão ÷ (1 − taxa total).
// Tudo roda no navegador. Nada é enviado nem salvo.
import { track } from './analytics.js';

const form = document.querySelector('[data-calc]');
const out = document.querySelector('[data-resultado]');

if (form && out) {
  const $ = (sel) => out.querySelector(sel);
  const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const pct = (n) => `${n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;
  const COMISSAO = { propria: '12', ifood: '23' };

  // Aceita "30", "30,5", "30.50", "1.234,56".
  const numero = (v) => {
    let s = String(v ?? '').trim().replace(/\s|R\$|%/g, '');
    if (!s) return NaN;
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    return Number(s);
  };
  const campo = (nome) => numero(form.elements[nome]?.value);
  // Arredonda para cima, para nunca sobrar menos que o balcão.
  const acima = (n) => Math.ceil(n * 100 - 1e-6) / 100;

  let registrado = false;

  const erro = (msg) => {
    $('[data-erro]').textContent = msg;
    $('[data-erro]').hidden = false;
    $('[data-ok]').hidden = true;
  };

  const calcular = () => {
    const balcao = campo('balcao');
    const antecipa = form.elements.antecipa.checked;
    const taxas = ['comissao', 'online', 'antecipacao'].map((n) => {
      if (n === 'antecipacao' && !antecipa) return 0;
      const v = campo(n);
      return Number.isFinite(v) ? v : 0;
    });
    const taxa = taxas.reduce((a, b) => a + b, 0);
    const pedidos = campo('pedidos');

    if (!Number.isFinite(balcao) || balcao <= 0) return erro('Coloque o preço do balcão para ver o resultado.');
    if (taxas.some((t) => t < 0)) return erro('As taxas não podem ser negativas.');
    if (taxa >= 100) return erro('A soma das taxas precisa ser menor que 100%.');

    const fator = 1 - taxa / 100;
    const preco = acima(balcao / fator);
    const fica = preco * (taxa / 100);
    const sobra = preco - fica;

    // Valores em centavos, como aparecem no extrato: preço, taxa e repasse.
    const cent = (n) => Math.round(n * 100) / 100;
    const errado = cent(balcao * (1 + taxa / 100));
    const sobraErrado = cent(errado - cent(errado * (taxa / 100)));
    const perda = cent(balcao - sobraErrado);

    $('[data-erro]').hidden = true;
    $('[data-ok]').hidden = false;
    $('[data-preco]').textContent = brl.format(preco);
    $('[data-aumento]').textContent = `${pct(Math.round((preco / balcao - 1) * 1000) / 10)} a mais que o preço do balcão.`;
    $('[data-t-app]').textContent = brl.format(preco);
    $('[data-t-taxa-rotulo]').textContent = `o iFood fica com ${pct(taxa)}`;
    $('[data-t-taxa]').textContent = `− ${brl.format(fica)}`;
    $('[data-t-sobra]').textContent = brl.format(sobra);

    $('[data-e-taxa]').textContent = pct(taxa);
    $('[data-e-preco]').textContent = brl.format(errado);
    $('[data-e-sobra]').textContent = brl.format(sobraErrado);
    const temPerda = perda >= 0.01;
    $('[data-e-numeros]').hidden = !temPerda;
    $('[data-e-pequena]').hidden = temPerda;
    $('[data-e-perda]').textContent = brl.format(perda);

    const mes = $('[data-e-mes]');
    const mesRotulo = $('[data-e-mes-rotulo]');
    if (Number.isFinite(pedidos) && pedidos > 0) {
      const n = Math.round(pedidos);
      mes.textContent = brl.format(cent(perda * n));
      mesRotulo.textContent = `a menos por mês, em ${n.toLocaleString('pt-BR')} unidades vendidas`;
      mes.parentElement.classList.remove('calc-num-vazio');
    } else {
      mes.textContent = '—';
      mesRotulo.textContent = 'por mês: informe as unidades vendidas por mês para ver';
      mes.parentElement.classList.add('calc-num-vazio');
    }

    if (!registrado) { registrado = true; track('calculadora_ifood'); }
  };

  form.addEventListener('input', calcular);
  form.addEventListener('change', (e) => {
    if (e.target.name === 'antecipa') {
      form.elements.antecipacao.disabled = !e.target.checked;
      calcular();
    }
    if (e.target.name === 'entrega') {
      form.elements.comissao.value = COMISSAO[e.target.value] ?? form.elements.comissao.value;
      calcular();
    }
  });
  form.addEventListener('submit', (e) => e.preventDefault());

  calcular();
  registrado = false;
}
