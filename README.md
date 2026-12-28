# werewolf-dos-amigos

**Lobisomem**, jogo de dedução social para 3 a 20 pessoas passando um celular só. São 61 personagens, regras da casa ajustáveis e visual de xilogravura alemã. A versão online, cada um no seu aparelho, ainda não foi feita.

## Rodar no computador

Não há instalação nem etapa de montagem. O jogo precisa de um servidor local, porque o navegador não abre os módulos direto do arquivo:

```bash
python3 -m http.server 8000 --directory jogo
```

Depois, abra http://localhost:8000.

## Testes

Precisa do Node 22 ou mais novo.

```bash
npm test
```

## Onde fica cada coisa

- `jogo/`: o jogo. `motor.js` tem as regras, `papeis.js` os personagens, `regras.js` as regras da casa e `app.js` as telas. `solo.html` é o protótipo contra bots.
- `design/`: programas em Python que desenham as cartas.
- `testes/`: testes das regras e simulador de partidas.
- `ESTRUTURA.md`: planejamento, pesquisa e fontes.
