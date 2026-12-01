# Bordas: gestos de borda para Android

App no estilo do *One Hand Operation+* da Samsung, para qualquer Android 8+ (feito pensando no Honor 400 Pro / MagicOS 9).
Uma alça fina fica na borda esquerda e/ou direita da tela, e cada jeito de deslizar a partir dela executa uma ação.

## Gestos (por borda)

| Gesto | Padrão |
|---|---|
| → Reto | Voltar |
| ↗ Diagonal para cima | Tela inicial |
| ↘ Diagonal para baixo | Notificações |
| ↑ Para cima (rente à borda) | Apps recentes |
| ↓ Para baixo (rente à borda) | Configurações rápidas |

São 5 gestos por lado (10 no total), cada um com a ação que você escolher. Opcionalmente, ligue **Gestos longos**
para que arrastar mais longe no reto e nas diagonais vire outro gesto (até 16 no total).

## Ações disponíveis

Voltar, tela inicial, recentes, último app, notificações, configurações rápidas, captura de tela, bloquear a tela,
menu de energia, tela dividida, lanterna, tocar/pausar, próxima/anterior faixa, volume (+, −, painel), câmera,
assistente de voz, **escanear QR code**, **abrir qualquer app**, **abrir uma tela específica de um app** (inclusive apps de sistema sem ícone, como o leitor de QR do Honor) e **abrir link ou atalho** (`https://`, `tel:`, `mailto:`, `https://wa.me/...`).

## Ajustes

Posição vertical, altura e largura da alça, distância mínima do gesto, distância do gesto longo, visibilidade da alça
(0% = transparente), ondulação com setinha saindo da borda (estilo do voltar do Android) e o nome da ação, vibração, mostrar o nome do gesto (para aprender) e funcionar ou não na horizontal.

## Outros recursos

- **Pausar em apps**: escolha apps (jogos, por exemplo) em que as alças somem sozinhas.
- **Bloco nas configurações rápidas** ("Gestos de borda") para pausar e ligar sem abrir o app.
- **Modo de teste**: faça os gestos dentro do app e veja qual ação seria executada, sem executar.
- **Restaurar padrão** de todas as ações e ajustes.

## Instalação

1. Baixe `Bordas-<versão>-android.apk` em *Releases* (tag `bordas-v...`) ou em *Actions → Build Bordas → Artifacts*.
2. Instale e abra o app → **Abrir Acessibilidade** → ligue **Bordas**.
   - Android 13+ com APK baixado: se aparecer *configuração restrita*, vá em **Informações do app → ⋮ → Permitir configurações restritas** e tente de novo.
3. Honor/MagicOS: *Configurações → Bateria → Inicialização de apps → Bordas* → **Gerenciar manualmente** com tudo ligado.

## Atualizações automáticas com o Obtainium

1. Instale o [Obtainium](https://github.com/ImranR98/Obtainium) no celular.
2. No celular, abra **[este link para adicionar o Bordas](https://apps.obtainium.imranr.dev/redirect?r=obtainium://app/%7B%22id%22%3A%22app.bordas.gestos%22%2C%22url%22%3A%22https%3A%2F%2Fgithub.com%2Frafaelpalvador%2Fapp-datalearning%22%2C%22author%22%3A%22rafaelpalvador%22%2C%22name%22%3A%22Bordas%22%2C%22preferredApkIndex%22%3A0%2C%22additionalSettings%22%3A%22%7B%5C%22includePrereleases%5C%22%3Afalse%2C%5C%22fallbackToOlderReleases%5C%22%3Atrue%2C%5C%22filterReleaseTitlesByRegEx%5C%22%3A%5C%22%5EBordas%5C%22%2C%5C%22filterReleaseNotesByRegEx%5C%22%3A%5C%22%5C%22%2C%5C%22verifyLatestTag%5C%22%3Afalse%2C%5C%22dontSortReleasesList%5C%22%3Afalse%2C%5C%22useLatestAssetDateAsReleaseDate%5C%22%3Afalse%2C%5C%22trackOnly%5C%22%3Afalse%2C%5C%22versionExtractionRegEx%5C%22%3A%5C%22%5C%22%2C%5C%22matchGroupToUse%5C%22%3A%5C%22%5C%22%2C%5C%22versionDetection%5C%22%3Atrue%2C%5C%22releaseDateAsVersion%5C%22%3Afalse%2C%5C%22apkFilterRegEx%5C%22%3A%5C%22%5EBordas%5C%22%2C%5C%22invertAPKFilter%5C%22%3Afalse%2C%5C%22autoApkFilterByArch%5C%22%3Atrue%2C%5C%22appName%5C%22%3A%5C%22Bordas%5C%22%2C%5C%22exemptFromBackgroundUpdates%5C%22%3Afalse%2C%5C%22skipUpdateNotifications%5C%22%3Afalse%2C%5C%22about%5C%22%3A%5C%22%5C%22%7D%22%7D)** e toque em **Adicionar**.
   Ele já vem configurado para pegar só as releases do Bordas (título `Bordas …`), e não as do Datum,
   que ficam no mesmo repositório.

Para adicionar à mão: em *Adicionar app*, cole `https://github.com/rafaelpalvador/app-datalearning` e, nas opções,
ative *Voltar para releases mais antigas* e use `^Bordas` em *Filtrar títulos das releases* e em *Filtrar APKs*.

## Navegação por gestos do Android

A borda da tela também é o "voltar" do sistema. O Bordas pede ao Android para reservar a área da alça, mas o sistema
aceita no máximo ~200 dp de altura por lado. Com alça maior que isso, o voltar do sistema pode ganhar a disputa.

## Como funciona

- `EdgeService`: serviço de acessibilidade que desenha as alças (`TYPE_ACCESSIBILITY_OVERLAY`, sem permissão de sobreposição)
  e executa ações globais (`performGlobalAction`). Não lê o conteúdo da tela (`canRetrieveWindowContent=false`).
- `EdgeHandleView`: recebe o toque, vibra ao passar dos limites e classifica o gesto com `GestureClassifier`
  (ângulo: até 22,5° = reto; até 62° = diagonal; acima = pela borda).
- `ActionRunner`: executa cada ação. `MainActivity`: tela de configuração em Jetpack Compose.

## Compilar

```bash
cd bordas
./gradlew testReleaseUnitTest assembleRelease   # precisa do Android SDK (ANDROID_HOME)
```

O GitHub Actions (`.github/workflows/build-bordas.yml`) compila a cada push que mexe em `bordas/`.
