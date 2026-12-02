# BREX do projeto (FTT-00-00-00-022A)

Herda a BREX base da skill /dev (Power of 10 adaptado, seções 8 e 9). Este projeto só acrescenta:

- Sigla `FTT`. Todo arquivo em `src/` e `server/` tem cabeçalho DMC presente na `docs/DMRL.md`.
- Nível atual N1→N2: regras S2 (tamanho e complexidade) são aviso; S1 são erro.
- `npm run brex` = `tsc --noEmit` + `eslint --max-warnings 0` + `depcruise` + `check-dmc`.
- Exceção: comentário `// brex-excecao P10-xx: motivo` na linha anterior, listada na Nota de Expedição.
- A chave `service_role` nunca vai para `src/` nem para o Git.
