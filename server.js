require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');

const app = express();
app.use(cors({ origin: process.env.ALLOWED_ORIGIN || '*' }));
app.use(express.json());

const ZAPI_INSTANCE_ID = process.env.ZAPI_INSTANCE_ID;
const ZAPI_TOKEN = process.env.ZAPI_TOKEN;
const ZAPI_CLIENT_TOKEN = process.env.ZAPI_CLIENT_TOKEN;

// Guarda os códigos pendentes em memória: numero -> { codigo, expiraEm }
// Atenção: isso funciona enquanto o servidor rodar em uma única instância.
// Se for escalar para vários servidores, troque por um Redis (ou similar).
const codigosPendentes = new Map();

function gerarCodigo() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

// Limpa códigos expirados de tempos em tempos
setInterval(() => {
  const agora = Date.now();
  for (const [numero, registro] of codigosPendentes.entries()) {
    if (agora > registro.expiraEm) codigosPendentes.delete(numero);
  }
}, 60 * 1000);

app.post('/send-code', async (req, res) => {
  const { numero } = req.body || {};

  if (!numero || !/^\d{10,13}$/.test(numero)) {
    return res.status(400).json({ ok: false, erro: 'Número inválido. Envie apenas dígitos, com DDD.' });
  }

  const codigo = gerarCodigo();
  codigosPendentes.set(numero, { codigo, expiraEm: Date.now() + 5 * 60 * 1000 });

  try {
    // Número no formato que a Z-API espera (com código do país 55, se não vier)
    const numeroComPais = numero.startsWith('55') ? numero : `55${numero}`;

    const zapiUrl = `https://api.z-api.io/instances/${ZAPI_INSTANCE_ID}/token/${ZAPI_TOKEN}/send-text`;
    const resposta = await fetch(zapiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Client-Token': ZAPI_CLIENT_TOKEN
      },
      body: JSON.stringify({
        phone: numeroComPais,
        message: `Seu código de confirmação é: ${codigo}\nEle expira em 5 minutos. Não compartilhe com ninguém.`
      })
    });

    if (!resposta.ok) {
      const detalhe = await resposta.text().catch(() => '');
      console.error('Falha na Z-API:', resposta.status, detalhe);
      throw new Error('Falha ao enviar mensagem pela Z-API');
    }

    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    codigosPendentes.delete(numero);
    res.status(500).json({ ok: false, erro: 'Não foi possível enviar o código agora.' });
  }
});

app.post('/verify-code', (req, res) => {
  const { numero, codigo } = req.body || {};
  const registro = codigosPendentes.get(numero);

  if (!registro) {
    return res.status(400).json({ ok: false, erro: 'Nenhum código pendente para este número.' });
  }
  if (Date.now() > registro.expiraEm) {
    codigosPendentes.delete(numero);
    return res.status(400).json({ ok: false, erro: 'Código expirado. Solicite um novo.' });
  }
  if (String(codigo) !== registro.codigo) {
    return res.status(400).json({ ok: false, erro: 'Código incorreto.' });
  }

  codigosPendentes.delete(numero);
  res.json({ ok: true });
});

app.get('/', (req, res) => res.send('Backend de verificação WhatsApp rodando.'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor rodando na porta ${PORT}`));
