# RO Multi (By Musgaum)

Navegador multi-abas em Electron para abrir e manter **4 abas simultâneas visíveis e ativas** na mesma tela, com gerenciador de senhas criptografado e recursos pensados para jogos no navegador.

## Recursos principais

- **4 abas simultâneas sempre ativas**: sessões isoladas (`persist:pane-1` a `persist:pane-4`) sem suspensão em segundo plano.
- **Layouts Paisagem (2×2) e Retrato (4×1)**: barra principal posicionável no topo, esquerda ou direita, com opção de ocultar barras e modo Tela Cheia (`F11`).
- **Gerenciador de senhas local**: armazenamento criptografado via Windows DPAPI (`safeStorage`), captura automática de logins, dropdown no campo de usuário e preenchimento em Shadow DOM / `<iframe>`.
- **Seleção automática de personagem**: preenchimento de login, clique em entrar e seleção automática do personagem configurado por aba.
- **Bandeja do sistema e atalhos**: opção de minimizar para a bandeja ao fechar e atalhos personalizáveis em **Configurações**.
- **Acesso pelo navegador do tablet**: servidor local opcional na rede Wi-Fi para visualizar e controlar as 4 abas pelo tablet.
- **Auto-atualização via GitHub**: checagem automática a cada 30 minutos e atualização direta pelo aplicativo.

## Instalação (Windows)

Baixe o instalador `RO-Multi-Setup.exe` na página de [Releases](https://github.com/musgaum/RO_Multi/releases).

## Desenvolvimento

```powershell
npm install
npm start
```

---

## Code Signing Policy

Free code signing provided by [SignPath.io](https://signpath.io/), certificate by [SignPath Foundation](https://signpath.org/).

### Team Roles
- **Committers and Reviewers**: `@musgaum` (Repository maintainer)
- **Approvers**: `@musgaum` (Repository maintainer)

### Privacy Policy
RO Multi does not collect, transmit, or share any telemetry, analytics, or user credentials externally. All saved passwords and application preferences are stored exclusively on the user's local machine under `%APPDATA%\ro-multi-browser` using Windows OS encryption (`safeStorage` / DPAPI). Network requests are limited to the web pages opened by the user and read-only update checks against `github.com/musgaum/RO_Multi`.
