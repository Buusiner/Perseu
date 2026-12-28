# Perseu landing

## Contexto
- Landing do Perseu: HTML, CSS e JS puros, Inter, fundo preto, hospedada na Vercel.
- Design system em `site/landing/perseu-system.css` e `site/landing/design-system.html`. É a única fonte de cor, degradê, raio, espaço, tipografia e tempo de movimento. Componentes com prefixo `ps-`.
- Proibido sem pedido explícito: login, onboarding, painel, admin, banco, pagamentos, deploy, `git push`, `site/index.html`.
- Não copiar marca, texto ou assets da OpenAI, do Skydive ou de qualquer referência. Não inventar números, depoimentos, logos de clientes ou funções.
- O Perseu cria e publica conteúdo para apps no TikTok e no Instagram. A Lia cria os posts e o Téo responde comentários e DMs. A conexão oficial com TikTok e Instagram e o pagamento online ainda não estão no ar: não mostrar como se estivessem.

## Skills (regra ativa)
Usar sempre as skills que combinam com a tarefa, até o usuário dizer "desativar skills". Só as que a tarefa pede: carregar todas gasta mais. As regras deste arquivo e o design system valem mais que qualquer skill.
- Tela, layout e movimento: `impeccable`, sempre dentro dos tokens. Ela nunca troca cor, fonte, raio, degradê ou logo.
- Antes de entregar uma tela: `web-design-guidelines` nos arquivos alterados. Corrigir acessibilidade, foco e movimento.
- Escrever ou mudar código: `ponytail`.
- Erro ou lentidão: `diagnosing-bugs`, antes de tentar corrigir.
- Tabela, SQL ou permissão no Supabase: `supabase-postgres-best-practices`.
- Login, pagamento ou admin: `security-review` antes do commit.
- Decisão grande, cara ou difícil de desfazer: `grilling`, com perguntas curtas em português. No resto, decidir e relatar.
- Antes de cada commit de código: `code-review` no nível `low`.
- Se uma skill pedir subagente, fazer aqui mesmo, a menos que o usuário peça um.
- Prints e erros de console: `webapp-testing` não está instalada (falta Playwright). Usar o navegador do app ou o Chrome sem janela. Para 375px reais, carregar a página num iframe de 375px, porque o Chrome sem janela não abre janelas tão estreitas.

## Economia (tokens e custo)
- Ler só o necessário: `grep` e leitura por trechos, não arquivos inteiros. Não reler o que já foi lido na sessão.
- Não reinstalar skills nem refazer trabalho já commitado. Conferir se um arquivo existe antes de criar.
- Não ler o código dos scripts das skills: rodar com `--help`.
- Uma parte por sessão. Depois do commit da parte, `/clear`. `/context` mostra o que ocupa espaço; `/compact` se a conversa ficar longa.
- Pedir confirmação só em decisão real. No resto, decidir, fazer e relatar.
- Respostas curtas: o que mudou, arquivos, hash do commit.

## Código limpo
- Um arquivo, uma responsabilidade. CSS só com variáveis do `perseu-system.css`, sem cor ou espaço soltos.
- Nomes em português ou inglês, sem misturar no mesmo arquivo. Sem código morto, sem comentário que repete o código.
- JS sem biblioteca e sem dependência nova. Animação com CSS e Web Animations API, só `transform` e `opacity` quando possível. `prefers-reduced-motion` mostra o estado final.
- HTML semântico, `alt` em imagens, foco visível, contraste mínimo 4.5:1 no texto. Branco sobre o degradê de acento só em rótulos curtos (fica em ~3:1).
- Commits pequenos, uma parte por commit. Antes do commit: `git status`, `git diff --stat`, nada fora do escopo.
