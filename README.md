# Cantinho

Notas, tarefas (lista e kanban) e pastas coloridas. Feito em Angular, com SQLite rodando no próprio navegador. Não tem backend.

## Como abrir

Dê dois cliques em `iniciar.bat`, ou rode `npm start`, e acesse http://localhost:4321.

## Onde ficam os dados

O banco SQLite é salvo dentro do navegador (IndexedDB), ligado ao endereço `localhost:4321`.

- Use sempre o mesmo navegador. Outro navegador ou outra porta começa vazio.
- Limpar os "dados de sites" do navegador apaga tudo.
- Faça backup de vez em quando em **Backup > Baixar backup (.sqlite)**, no menu lateral.

## Estrutura

| Pasta | O que tem |
| --- | --- |
| `src/app/core` | banco, regras de dados, tipos |
| `src/app/pages` | telas |
| `src/app/ui` | barra lateral, diálogos, busca, ícones |
| `src/styles` | cores e temas (`tokens.css`) e estilos |
