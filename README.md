# Templo de Salomão — Reconstrução Bíblica Interativa (2D & 3D em Côvados)

Aplicação web interativa em **2D e 3D** do **Templo de Salomão**, modelada fielmente às Escrituras (**1 Reis 6–8**, **2 Crônicas 3–5**, **Êxodo 25–30** e **Ezequiel 8:16 / 47:1**) na escala nativa `1 unidade = 1 côvado` e alinhada geograficamente e astronomicamente ao **Monte Moriá, Jerusalém (`31°46'41" N, 35°14'07" E`)**.

- **Acesse online (GitHub Pages):** https://poajefersonld-1983.github.io/templo-de-salomao/
- **Download do executável Windows 64-bit (Rust puro, sem dependências externas):** [Última Release (v1.4.0)](https://github.com/poajefersonld-1983/templo-de-salomao/releases/latest) (ou pasta [`release-windows/`](release-windows/))

---

## Principais Recursos

### 1. Maquete 3D Interativa 360° (Three.js)
- **Modos de inspeção externa e interna:** *Completo*, *Sem Teto*, *Corte Longitudinal L–O*, *Raio-X*, *Entrar no Lugar Santo* e **Slider de Corte Vertical (4 a 40+ côvados)**.
- **Alternância de medidas em tempo real:**
  - **Côvado Padrão (`0,45 m`)** vs. **Côvado Real / 1ª Medida (`0,525 m`, 2 Cr 3:3)**.
  - **Pórtico (*Ulam*):** **30 côvados** (1 Rs 6) vs. **120 côvados** (2 Cr 3:4).
- **Interior Sagrado completo:** Santo dos Santos (`20×20×20` côv + Câmara Superior de `10` côv), Arca da Aliança com varais, 2 Grandes Querubins (`10` côv alt × `20` côv envergadura), Véu (*Parokhet*) e portas de oliveira, Lugar Santo (`40×20×30` côv) com janelas de clerestório, Altar de Incenso, 10 Candelabros e 10 Mesas dos Pães (`5` ao Sul, `5` ao Norte).
- **Exterior e Átrio Interno:** Colunas Jaquim (Sul) e Boaz (Norte), Câmaras Laterais de 3 andares (`5`, `6` e `7` côv sobre ressaltos de pedra com escada em caracol ao Sul), Altar de Holocausto (`20×20×10` côv), Mar de Fundição (`Ø 10×5` côv a Sudeste sobre 12 Bois nas 4 direções cardeais), 10 Bases Móveis com Pias e muro de 3 fiadas de pedra + 1 fiada de cedro.

### 2. Planta Arquitetônica 2D Interativa (4 Vistas + Régua)
- **Planta Térreo**, **2º e 3º Andares** (ressaltos 5→6→7 côv), **Corte Longitudinal L–O** e **Mapa de Jerusalém & Trópico**.
- **Modo Dividido (3D + 2D)** sincronizado, zoom, pan, cotas dinâmicas e **Régua de Medição** em côvados e metros.

### 3. Visões de Satélite de Jerusalém (`3D no Satélite` + 3 Abas 2D)
- **`3D no Satélite`:** modelo 3D interativo completo em 360° (Three.js) erguido diretamente sobre a esplanada limpa de satélite do Monte do Templo em Jerusalém (sem o Domo da Rocha), mantendo todos os cortes internos, Pórtico `30`/`120` côv, Sol & Caminho da Lua e edição de nomes!
- **`Satélite Atual`:** imagem real de satélite do Monte do Templo em Jerusalém (Zoom 19), com zoom, pan, coordenadas Lat/Lon ao vivo, marcos atuais e escala em côvados/metros.
- **`Satélite + Templo`:** foto atual com o Domo da Rocha visível e a planta do Templo de Salomão sobreposta em escala real (`0,45 m` ou `0,525 m`), slider de opacidade (`15–100%`), alternância entre as **3 hipóteses arqueológicas** (*Consenso Central / Domo da Rocha*, *Hipótese Norte / Domo das Tábuas* e *Hipótese Sul / entre Domo e Al-Aqsa*), sincronização de nomes personalizados e projeção opcional de Sol e Lua.
- **`Satélite Didático`:** reconstrução didática em vista de satélite com o Domo da Rocha removido digitalmente e o Templo de Salomão posicionado no local com sombras solares coerentes com a fotografia aérea.

### 4. Alinhamento em Jerusalém, Trópico de Câncer, Sol e Caminho da Lua
- **Orientação cardeal bíblica:** fachada voltada para o **Leste (`90°`)** e Santo dos Santos a **Oeste (`270°`)**, com relevo contextual do Monte Moriá, Vale do Cedrom, Monte das Oliveiras e Cidade de Davi / Ofel.
- **Relação ao Trópico de Câncer (`23°26' N`):** Jerusalém está `8,34°` (`~927 km`) ao Norte do Trópico, fazendo com que o Sol culmine sempre ao Sul (`34,8°` no inverno a `81,7°` no verão).
- **Simulador 24h de Sol e Lua com Trava de Sinergia:** cada data astronômica (Equinócio de Outono / 15 Etanim, Equinócio de Primavera / 15 Nisã, Rosh Chodesh / 1º Tishri, Solstício de Verão e Solstício de Inverno) trava automaticamente a **Fase Lunar** correspondente (com cadeado `🔒 Travada à data` e opção de destravar manualmente), exibindo **caminho celeste 3D da Lua em tubo luminoso**, **projeção do caminho lunar no solo**, **linha de prumo e marcador no chão**, **caminho e projeção lunar em todas as vistas 2D**, estrelas noturnas e atalhos rápidos **`☾ Nascer Lua`** e **`☾ Lua no Alto`**.

### 5. Inspetor Escritural, Renomeação Personalizada e Transparência
- Clique em qualquer estrutura ou etiqueta no 3D, no 2D ou no Catálogo para consultar versículos, medidas em côvados/metros e a distinção clara entre **Bíblico Explícito** e **Reconstrução Arquitetônica**.
- **Renomear elementos e etiquetas:** no topo do painel direito (**Inspetor**), você pode alterar livremente o nome exibido de qualquer elemento (como `Jaquim (Sul)` e `Boaz (Norte)`), com atualização instantânea no 3D, 2D e Catálogo, salvamento automático no navegador e botão **Restaurar**.

---

## Executável Windows (Rust Puro)

O executável portátil `release-windows/templo-de-salomao.exe` foi compilado em **Rust puro usando apenas a biblioteca padrão (`std`)**, com **zero dependências externas**, sem gravação em disco, sem acesso à internet e escutando estritamente em `127.0.0.1`.

- **SHA-256 (`v1.4.0`):** `5efef8d46758dad0fc26f1ffb8393bcdb11ceebc5239832f98bbddcd72d0d041`
- Mais detalhes de auditoria e compilação em [`release-windows/README-WINDOWS.md`](release-windows/README-WINDOWS.md).

---

## Rodar ou Compilar Localmente

```bash
# 1. Frontend (Vite + Three.js)
npm install
npm run dev       # servidor de desenvolvimento
npm run build     # gera dist/

# 2. Executável standalone em Rust (embute dist/ na memória)
cd rust-app
cargo build --release
```
