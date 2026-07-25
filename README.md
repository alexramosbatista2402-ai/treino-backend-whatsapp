# Backend de verificação por WhatsApp

Esse servidor faz duas coisas para o seu app de treino:

1. `POST /send-code` — gera um código de 6 dígitos e manda pelo WhatsApp para o número informado.
2. `POST /verify-code` — confere se o código digitado no app bate com o que foi enviado.

O app (`index.html`) já está pronto para chamar essas duas rotas. Falta só publicar
este backend e apontar o app para ele.

## Passo a passo

### 1. Criar conta na Z-API
A Z-API é um serviço (pago, com plano de teste) que conecta um número de WhatsApp comum
a uma API de envio de mensagens — não exige aprovação da Meta como a API oficial do
WhatsApp Business.

1. Crie conta em https://www.z-api.io
2. Crie uma instância e conecte um número de WhatsApp escaneando o QR Code (igual ao WhatsApp Web)
3. Copie o **ID da instância**, o **Token** e o **Client-Token** — você vai usá-los no `.env`

> Alternativas: Twilio WhatsApp API ou a API oficial da Meta (Cloud API). Ambas pedem
> processos de verificação mais burocráticos; a Z-API é a forma mais rápida de começar.

### 2. Configurar o projeto
```bash
cd backend-whatsapp
npm install
cp .env.example .env
```
Edite o `.env` com os dados da sua instância Z-API e a URL do seu app no GitHub Pages.

### 3. Testar localmente
```bash
npm start
```
O servidor sobe em `http://localhost:3000`.

### 4. Publicar o backend
Suba este backend em algum serviço gratuito/simples, por exemplo:
- Render.com (free tier)
- Railway.app
- Fly.io

Configure lá as mesmas variáveis de ambiente do `.env`.

### 5. Conectar o app ao backend
No arquivo `index.html`, procure por:
```js
const WA_CONFIG = {
  API_BASE_URL: 'https://SEU-BACKEND-AQUI.exemplo.com'
};
```
Troque pela URL pública do backend publicado (ex: `https://seu-app.onrender.com`).

Pronto — a partir daí, o "Enviar código" no app vai realmente disparar a mensagem
pelo WhatsApp, e a confirmação vai validar de verdade contra este servidor.

## Segurança
- Os códigos ficam guardados em memória (RAM) com expiração de 5 minutos.
- Se for rodar mais de uma instância do servidor ao mesmo tempo, troque o `Map()`
  em memória por um Redis, senão um código gerado em uma instância pode não ser
  encontrado por outra.
- Nunca deixe o `.env` (com os tokens da Z-API) público no GitHub.
