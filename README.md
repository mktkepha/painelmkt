# Painel de Gestão de Marketing Kepha

Painel do plano de marketing 2027 (atividades mês a mês, seção Geral, Instagram com métricas e anexos), rodando em **GitHub Pages** com dados no **Supabase**.

## O que tem aqui

| Arquivo | Para quê |
|---|---|
| `index.html` | O painel |
| `supa.js` | Ligação do painel com o Supabase (banco, tempo real e arquivos) |
| `config.js` | **Você preenche**: URL do projeto e chave pública do Supabase |
| `supabase/01_schema.sql` | Cria tabelas, permissões, tempo real e o bucket de arquivos |
| `supabase/02_dados_migrados.sql` | As 43 atividades que estavam no painel antigo |
| `migracao/` | Cópia dos dados e do PDF anexado no painel antigo |
| `manifest.json`, `sw.js`, `icons/` | Permitem instalar o painel como app (Chrome/Edge: ícone "Instalar" na barra de endereço) |

## Passo a passo

### 1. Supabase (uma vez)
1. Abra o seu projeto em [supabase.com](https://supabase.com) → **SQL Editor** → **New query**.
2. Cole todo o conteúdo de `supabase/01_schema.sql` e clique em **Run**.
3. Faça o mesmo com `supabase/02_dados_migrados.sql`.
4. Vá em **Project Settings → API** e copie a **Project URL** e a chave **anon public**.

### 2. Configurar
Abra `config.js` e cole a URL e a anon key nos lugares indicados.
A anon key é pública por natureza (vai para o navegador). **Nunca** coloque a `service_role` aqui.

### 3. GitHub
1. Crie um repositório novo (ex.: `painel-marketing-kepha`) e envie estes arquivos.
2. Em **Settings → Pages**, escolha **Deploy from a branch**, branch `main`, pasta `/ (root)`.
3. Em 1 a 2 minutos o painel fica no ar em `https://SEU-USUARIO.github.io/painel-marketing-kepha/`.

## Acesso
Configurado como **aberto**: qualquer pessoa com o link vê, edita, envia e apaga arquivos.
Se quiser restringir depois, dá para trocar as políticas do `01_schema.sql` por login com e-mail do Supabase Auth.

## Limites (plano gratuito do Supabase)
- Até **50 MB por arquivo** (ajustável em `config.js`, até o limite do seu plano).
- **1 GB** de armazenamento de arquivos e **500 MB** de banco no total.
- Qualquer formato de arquivo é aceito. Imagens, vídeos e PDF abrem no navegador; os demais baixam com o nome original.
