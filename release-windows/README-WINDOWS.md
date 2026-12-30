# Templo de Salomão (2D & 3D) — Executável para Windows (64-bit)

Este diretório contém o executável portátil **`templo-de-salomao.exe`** (`PE32+ x86-64` para Windows 10/11 64-bit), compilado em **Rust puro** com toda a aplicação 2D e 3D embutida na memória.

---

## Como Executar

1. Dê um **duplo clique** em `templo-de-salomao.exe`.
2. Uma janela de console se abrirá iniciando um servidor local privado apenas no seu computador (`http://127.0.0.1:18517/`).
3. Seu navegador padrão abrirá automaticamente exibindo o Templo de Salomão em 2D e 3D.
4. Mantenha a janela do console aberta enquanto utiliza o aplicativo; para encerrar, basta fechar a janela ou pressionar `Ctrl+C`.

### Opções de linha de comando (opcional)
- `templo-de-salomao.exe --port 8080` — escolhe uma porta local específica.
- `templo-de-salomao.exe --no-browser` — inicia apenas o servidor local sem abrir o navegador automaticamente.
- `templo-de-salomao.exe --help` — exibe as opções disponíveis.

---

## Garantias de Segurança ("Livre de Qualquer Vírus")

O programa foi projetado e compilado com rigor de auditoria e transparência:

- **Zero dependências externas de terceiros:** o arquivo `rust-app/Cargo.toml` possui `[dependencies]` vazio. O executável usa **exclusivamente a biblioteca padrão oficial do Rust (`std`)** e os próprios arquivos compilados da aplicação web (`dist/`).
- **Código-fonte pequeno e auditável:** toda a lógica está em ~215 linhas legíveis em `rust-app/src/main.rs` e `rust-app/build.rs`.
- **Somente loopback local (`127.0.0.1`):** nunca escuta em `0.0.0.0`, não aceita conexões de outros computadores da rede, não dispara alerta de Firewall de rede pública e não realiza nenhuma requisição à internet.
- **Zero gravação em disco:** os arquivos HTML/CSS/JS ficam embutidos somente na memória do executável; nada é extraído para `%TEMP%` ou Registro do Windows.
- **Sem packers ou ofuscadores (sem UPX):** o binário foi compilado diretamente pelo compilador oficial `rustc` + `rust-lld`, sem compressão executável ou técnicas que gerem suspeita heurística.
- **Somente DLLs nativas do próprio Windows:** verificado via `objdump -p`, o executável importa apenas bibliotecas oficiais do sistema operacional:
  - `KERNEL32.dll`
  - `msvcrt.dll`
  - `ntdll.dll`
  - `SHELL32.dll` (chamada oficial `ShellExecuteW` para abrir a URL no navegador)
  - `api-ms-win-core-synch-l1-2-0.dll`
  - `WS2_32.dll` (Winsock2 para o servidor HTTP local em `127.0.0.1`)

---

## Verificação de Integridade (SHA-256)

O hash oficial registrado em `SHA256SUMS.txt` é:

```text
5e44212ec797fa5c7c4f2fafe6d49a27aa6dbafb8dc8952da883adf5525dfdb3  templo-de-salomao.exe
```

No Prompt de Comando (CMD) ou PowerShell do Windows, você pode conferir que o arquivo não foi alterado executando:

```bat
certutil -hashfile templo-de-salomao.exe SHA256
```

---

## Sobre o Aviso do Windows SmartScreen

Como este executável não possui uma assinatura digital comercial paga (*Authenticode*), o Windows Defender SmartScreen pode exibir a tela azul *"O Windows protegeu o computador"* na primeira execução por se tratar de um programa novo e desconhecido nos servidores da Microsoft.

- Isso **não** significa presença de vírus; ocorre com qualquer executável compilado de forma independente sem certificado pago.
- Se preferir compilar você mesmo o `.exe` diretamente no seu Windows a partir do código-fonte transparente:
  1. Instale o Rust oficial em https://rustup.rs/
  2. Abra o terminal na pasta `rust-app/`
  3. Execute `cargo build --release`
  4. O seu próprio executável será gerado em `rust-app/target/release/templo-de-salomao.exe`.
