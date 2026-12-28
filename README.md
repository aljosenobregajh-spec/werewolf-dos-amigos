# werewolf-dos-amigos

**Lobisomem**, jogo de dedução social para 3 a 20 pessoas. São 61 personagens, regras da casa ajustáveis e visual de xilogravura alemã. Há dois modos: passando um celular só, ou online, cada um no seu aparelho.

## Colocar a versão online no ar, de graça

O modo online precisa de um servidor, que guarda os papéis em segredo. Ele roda no plano gratuito da Cloudflare. Nele, passar do limite diário faz o jogo parar de responder até o dia seguinte, sem cobrança. Se o cadastro oferecer um plano pago, não aceite. O mesmo endereço serve os dois modos, e este repositório pode continuar privado.

1. Crie uma conta em https://dash.cloudflare.com/sign-up.
2. Em **Workers & Pages**, crie uma aplicação importando um repositório e autorize o GitHub só para este.
3. Mantenha o nome `werewolf-dos-amigos` (precisa ser igual ao de `wrangler.jsonc`), deixe o comando de build vazio e o de publicação em `npx wrangler deploy`.
4. Publique. O endereço termina em `.workers.dev`. Cada envio para `main` atualiza o site.

## Instalar no celular

Abra o endereço do site no celular e toque em **Instalar no celular**, na tela inicial: o jogo mostra os passos para o aparelho. Depois de instalado, o modo de um celular só funciona sem internet. O online precisa dela.

Ao mudar qualquer arquivo de `jogo/`, rode `npm run app` antes de enviar: é o que faz os celulares receberem a versão nova. `npm test` avisa se você esquecer.

## Rodar no computador

Para os dois modos, com o servidor local:

```bash
npm install
```

```bash
npm run online
```

Só o modo de um celular não precisa de instalação. O jogo precisa de um servidor local, porque o navegador não abre os módulos direto do arquivo:

```bash
python3 -m http.server 8000 --directory jogo
```

Depois, abra http://localhost:8000.

## Testes

Precisa do Node 22 ou mais novo.

```bash
npm test
```

Partidas completas no servidor local, um navegador por pessoa (precisa do Playwright):

```bash
npm run teste-online
```

## Onde fica cada coisa

- `jogo/`: o jogo. `motor.js` tem as regras, `papeis.js` os personagens, `regras.js` as regras da casa e `app.js` as telas. `solo.html` é o protótipo contra bots.
- `online/`: o servidor. `sala.js` tem as etapas, o tempo e o que cada pessoa pode ver; `servidor.js` cuida da rede.
- `design/`: programas em Python que desenham as cartas.
- `testes/`: testes das regras e simulador de partidas.
- `ESTRUTURA.md`: planejamento, pesquisa e fontes.
