# Changelog

Todas as mudanças notáveis do **RO Multi** serão documentadas neste arquivo.

## [1.0.11] - 2026-12-24

### Correções
- **Recarregamento garantido em abas travadas**: ao clicar em **Recarregar Todas** (ou no botão de atualizar de uma aba), se o processo da aba estiver travado e não responder em 1,5s, ele é reiniciado e recarregado à força automaticamente.

## [1.0.10] - 2026-12-24

### Correções
- **Tela preta no mapa do jogo (Windows)**: removidos os limites restritivos de heap V8 e limpeza/redução agressiva de cache em disco adicionados na `v1.0.8`, que podiam impedir o carregamento de texturas WebGL (ex.: Prontera) mantendo o mapa preto enquanto a interface ficava visível.

## [1.0.9] - 2026-12-24

### Correções
- **Build Android (`RO-Multi-Android.apk`)**: alinhada a versão do motor GeckoView (`136`) com o Android SDK 35 para gerar e publicar o `.apk` automaticamente na Release do GitHub.

## [1.0.8] - 2026-12-24

### Novidades
- **Controle de volume por aba (0–100%) e Mudo**: ao clicar no ícone de caixa de som da aba, abre uma janelinha com barra horizontal de volume e caixa **Mudo** ao lado (salvo entre versões).
- **Silenciar ao minimizar ou ocultar na bandeja**: nova opção em **Configurações → Áudio** que silencia automaticamente todas as abas quando a janela é minimizada ou escondida na bandeja.
- **Botão de Sugestões (GitHub)**: novo ícone de balão de conversa na barra principal para enviar sugestões ou relatos diretamente para o GitHub.
- **Atualização automática mais fluida**: verifica atualizações logo ao iniciar, baixa automaticamente em segundo plano sem janela extra e pergunta apenas se deseja reiniciar (com contagem regressiva de 30s no botão **Não** e lembrete a cada 1 hora).
- **Links no navegador externo**: popups, links para outros domínios e links das notas de versão agora abrem automaticamente no navegador padrão do sistema.
- **Versão Android independente (APK)**: adicionado projeto Android nativo com 4 abas isoladas (GeckoView) e build automático do `RO-Multi-Android.apk` nas releases do GitHub.

### Correções e Otimizações
- **Fim dos travamentos nas abas**: corrigido excesso de varreduras no DOM e chamadas IPC contínuas durante o jogo, eliminado vazamento de memória em efeitos sonoros (`Audio`) e adicionada recuperação automática de abas travadas.
- **Menor uso de memória e disco**: limites configurados para cache de disco (32 MB), cache de mídia (16 MB) e heap V8 por aba (384 MB), além de limpeza automática do cache HTTP ao iniciar (mantendo logins e senhas intactos).

## [1.0.7] - 2026-12-24

### Novidades
- **Botões 1, 2, 3 e 4 na barra principal**: adicionados logo após os botões de Paisagem e Retrato para maximizar rapidamente cada aba, desmarcando os demais botões do mesmo conjunto.
- **Atalhos para maximizar abas 1 a 4**: novos atalhos configuráveis nas Configurações (`Ctrl+Alt+1` a `Ctrl+Alt+4` por padrão) para maximizar ou restaurar cada aba.

## [1.0.6] - 2026-12-23

### Novidades
- **Confirmação de reinício após atualização**: ao baixar uma atualização, o aplicativo agora pergunta se deseja reiniciar imediatamente, exibindo uma contagem regressiva de **30 segundos** no botão **Sim** (reiniciando automaticamente ao zerar). Caso recuse, a pergunta volta a aparecer a cada **1 hora**.

## [1.0.5] - 2026-12-23

### Novidades
- **Suporte a idiomas (Português BR, Inglês e Espanhol)**: tradução completa do aplicativo e da bandeja do sistema, seletor com bandeiras nas Configurações e janela inicial de escolha de idioma na primeira abertura (Brasil, EUA e Espanha).
- **Acesso pelo navegador mais compacto e discreto**: botões de **Paisagem (2×2)** e **Retrato (1×4)** no lugar do botão `2×2`, remoção da caixa de texto e dos botões Enviar/Enter, e barra/botões reduzidos para ocupar menos tela.

### Ajustes
- Texto atualizado para *"Ativar acesso pelo navegador"* nas Configurações.
- Substituição de *"Full Changelog"* por *"Todas as mudanças"* nas notas de versão.

## [1.0.4] - 2026-12-23

### Novidades
- **Opções de atalhos no instalador (Setup)**: durante a instalação no Windows, agora é possível escolher individualmente se deseja criar o ícone no **Menu Iniciar**, na **Área de Trabalho** e/ou **fixar na Barra de Tarefas**.

## [1.0.3] - 2026-12-23

### Novidades
- **Layout Retrato 1×4**: o botão de modo retrato agora organiza as 4 abas em 1 coluna e 4 linhas para melhor visualização vertical.
- **Preservação de estado ao atualizar**: silenciamento das abas (`mute`), aba maximizada, posição/tamanho da janela e demais preferências são mantidos após atualizações.
- **Notas da versão no app e no GitHub**: ao atualizar, uma janela exibe automaticamente as novidades e correções da versão (também acessível em **Configurações → Ver notas da versão**), além da geração automática das notas nas releases do GitHub.
- **Confirmação de atalho em uso**: ao definir uma tecla que já está atribuída a outra ação, o app pergunta se deseja definir mesmo assim e desativa o atalho conflitante se confirmado (com proteção da tecla `F11`).
- **Reconexão automática por aba**: nova opção nas Configurações para ativar o recarregamento periódico de cada aba com intervalo configurável em minutos.
- **Janela de apoio (PIX) ao iniciar**: exibição do QR Code e código **Pix Copia-e-cola** clicável, copiando automaticamente com balão de confirmação por 3 segundos.

### Correções
- **Captura de atalhos com Shift**: corrigido o reconhecimento de combinações como `Ctrl+Shift+1` para não serem registradas nem interpretadas como `Ctrl+Shift+!`.

## [1.0.2] - 2026-12-23

### Novidades
- **Auto-atualização pelo GitHub**: verificação automática a cada 30 minutos e aplicação direta de atualizações pelo aplicativo.
- **Tela cheia (F11)**: adicionado botão dedicado na barra principal e atalho fixo `F11` para alternar tela cheia.
- **Editor de atalhos personalizados**: configuração das teclas de atalho das ações diretamente nas Configurações.

## [1.0.1] - 2026-12-20

### Novidades
- **Seleção automática de personagem**: suporte para selecionar e entrar automaticamente com o personagem configurado por aba após o login.
- **Modo Tablet**: servidor local para controlar e visualizar as 4 abas pelo navegador do tablet na mesma rede Wi-Fi.

### Correções
- Corrigida a renderização dos painéis, lock de instância única e o recarregamento de todas as abas simultaneamente.

## [1.0.0] - 2026-12-18

### Novidades
- Lançamento inicial do **RO Multi** com 4 abas simultâneas ativas e isoladas (`persist:pane-1` a `persist:pane-4`).
- Gerenciador de senhas criptografado com preenchimento automático e preservação de dados entre versões.
- Barra principal reposicionável (topo, esquerda ou direita) e suporte a minimização na bandeja do sistema.
