# 🎮 Jogo da Memória

Jogo da memória para **2 jogadores** na mesma tela, com **dois temas** (Frozen · Reino do Gelo e Pokémon · 1ª Geração), placar e cronômetro individuais por jogador, efeitos sonoros, música de fundo por tema e fogos de artifício na vitória.

É um **web app (PWA)** que roda no navegador, instala como app no **iPhone** (Safari → Compartilhar → *Adicionar à Tela de Início*) e é empacotado como **APK Android** via Capacitor.

## ▶️ Jogar (iPhone, Android, desktop)

- **Online / iPhone:** acesse a GitHub Page do repositório. No iPhone, pelo Safari, use *Compartilhar → Adicionar à Tela de Início* para virar um ícone em tela cheia (funciona offline).
- **Android:** instale o `jogo-memoria.apk` (ver abaixo).
- **Local:** `cd www && python3 -m http.server 8080` e abra `http://localhost:8080`.

## 📱 APK Android

O APK é compilado automaticamente pelo GitHub Actions (workflow **Build Android APK**).

1. Aba **Actions** → execução mais recente → baixe o artefato **`jogo-memoria-apk`**.
2. Copie o `.apk` para o celular e instale (ative *Instalar apps de fontes desconhecidas*).

> É um APK **debug** (assinado com a chave de debug) — ideal para uso pessoal / sideload. Para publicar na Play Store é preciso gerar uma chave de release própria.

### Compilar localmente

Requer Node 20+, Java 21 e Android SDK.

```bash
npm install
npx cap sync android
cd android && ./gradlew assembleDebug
# APK em: android/app/build/outputs/apk/debug/app-debug.apk
```

## 🗂️ Estrutura

```
www/                 # o jogo (servido pelo Pages e empacotado no APK)
  index.html         # telas: escolha de tema → nomes → tabuleiro → vitória
  scripts.js         # lógica, temas, música por tema, sons (Web Audio)
  styles.css         # estilos + paletas Frozen/Pokémon + responsivo
  manifest.webmanifest, sw.js, icon-*.png   # PWA (instalável / offline)
  images/            # cartas dos dois temas + versos
  musica.mp3         # trilha do tema Frozen
  pokemon-theme.mp3  # trilha do tema Pokémon
capacitor.config.json
android/             # projeto Android (Capacitor)
.github/workflows/   # pages.yml (deploy) + android.yml (APK)
```

## 🎨 Trocar cartas / temas

Cada tema é um objeto em `www/scripts.js` (`const TEMAS`). Para trocar imagens, adicione os arquivos em `www/images/` e ajuste `personagens`, `img` (extensão) e `verso`. Para adicionar um tema novo, crie uma entrada em `TEMAS`, um botão em `index.html` e, se quiser, uma paleta em `styles.css` (`body.tema-...`).

---
🤖 Base do jogo feita por Rodrigo Capel; temas, PWA e empacotamento Android ajustados com Claude.
