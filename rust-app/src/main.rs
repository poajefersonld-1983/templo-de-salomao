use std::env;
use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::thread;
use std::time::Duration;

include!(concat!(env!("OUT_DIR"), "/embedded_assets.rs"));

const DEFAULT_PORT: u16 = 18517;
const MAX_HEADER_BYTES: usize = 8192;

#[derive(Debug)]
struct Config {
    port: Option<u16>,
    no_browser: bool,
    show_help: bool,
}

fn parse_args() -> Result<Config, String> {
    let mut cfg = Config {
        port: None,
        no_browser: false,
        show_help: false,
    };

    let mut args = env::args().skip(1);
    while let Some(arg) = args.next() {
        match arg.as_str() {
            "--help" | "-h" => cfg.show_help = true,
            "--no-browser" => cfg.no_browser = true,
            "--port" | "-p" => {
                let val = args
                    .next()
                    .ok_or_else(|| "Faltou informar o numero da porta apos --port".to_string())?;
                let parsed: u16 = val
                    .parse()
                    .map_err(|_| format!("Porta invalida: '{}'", val))?;
                cfg.port = Some(parsed);
            }
            other => return Err(format!("Argumento desconhecido: '{}'", other)),
        }
    }
    Ok(cfg)
}

fn print_help() {
    println!("Templo de Salomao — Executavel Local (2D & 3D em Covados)");
    println!("Uso:");
    println!("  templo-de-salomao [opcoes]");
    println!();
    println!("Opcoes:");
    println!("  --port, -p <N>   Define a porta TCP local (padrao: {} ou porta livre)", DEFAULT_PORT);
    println!("  --no-browser     Nao abre o navegador automaticamente");
    println!("  --help, -h       Exibe esta ajuda");
}

#[cfg(windows)]
#[link(name = "shell32")]
extern "system" {
    fn ShellExecuteW(
        hwnd: *mut core::ffi::c_void,
        lp_operation: *const u16,
        lp_file: *const u16,
        lp_parameters: *const u16,
        lp_directory: *const u16,
        n_show_cmd: i32,
    ) -> isize;
}

#[cfg(windows)]
fn to_wide_null(s: &str) -> Vec<u16> {
    s.encode_utf16().chain(std::iter::once(0)).collect()
}

#[cfg(windows)]
fn open_browser(url: &str) {
    let op = to_wide_null("open");
    let target = to_wide_null(url);
    const SW_SHOWNORMAL: i32 = 1;
    // Chamada oficial Win32 SHELL32.dll!ShellExecuteW (sem cmd.exe ou powershell)
    let rc = unsafe {
        ShellExecuteW(
            core::ptr::null_mut(),
            op.as_ptr(),
            target.as_ptr(),
            core::ptr::null(),
            core::ptr::null(),
            SW_SHOWNORMAL,
        )
    };
    if rc <= 32 {
        eprintln!("Aviso: nao foi possivel abrir o navegador automaticamente (codigo {}).", rc);
        eprintln!("Copie e abra manualmente no navegador: {}", url);
    }
}

#[cfg(not(windows))]
fn open_browser(url: &str) {
    println!("Abra manualmente no navegador: {}", url);
}

fn find_asset(request_path: &str) -> Option<&'static Asset> {
    let clean = request_path.split('?').next().unwrap_or("/");
    let normalized = if clean == "/" || clean.is_empty() {
        "/index.html"
    } else {
        clean
    };
    ASSETS.iter().find(|a| a.path == normalized)
}

fn send_simple_response(stream: &mut TcpStream, status: &str, body: &str, send_body: bool) {
    let headers = format!(
        "HTTP/1.1 {}\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Length: {}\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n\r\n",
        status,
        body.len()
    );
    let _ = stream.write_all(headers.as_bytes());
    if send_body && !body.is_empty() {
        let _ = stream.write_all(body.as_bytes());
    }
}

fn handle_client(mut stream: TcpStream) {
    let _ = stream.set_read_timeout(Some(Duration::from_secs(5)));
    let _ = stream.set_write_timeout(Some(Duration::from_secs(10)));

    let mut buffer = [0u8; MAX_HEADER_BYTES];
    let mut total = 0usize;

    loop {
        match stream.read(&mut buffer[total..]) {
            Ok(0) => break,
            Ok(n) => {
                total += n;
                if buffer[..total].windows(4).any(|w| w == b"\r\n\r\n") {
                    break;
                }
                if total >= MAX_HEADER_BYTES {
                    send_simple_response(&mut stream, "431 Request Header Fields Too Large", "Cabecalho muito grande", true);
                    return;
                }
            }
            Err(_) => return,
        }
    }

    if total == 0 {
        return;
    }

    let req_text = String::from_utf8_lossy(&buffer[..total]);
    let first_line = req_text.lines().next().unwrap_or("");
    let mut parts = first_line.split_whitespace();
    let method = parts.next().unwrap_or("");
    let raw_target = parts.next().unwrap_or("/");

    if method != "GET" && method != "HEAD" {
        send_simple_response(&mut stream, "405 Method Not Allowed", "Metodo nao permitido", true);
        return;
    }

    let is_head = method == "HEAD";
    let clean_path = raw_target.split('?').next().unwrap_or("/");

    if let Some(asset) = find_asset(clean_path) {
        let header = format!(
            "HTTP/1.1 200 OK\r\nContent-Type: {}\r\nContent-Length: {}\r\nCache-Control: {}\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n\r\n",
            asset.content_type,
            asset.bytes.len(),
            asset.cache_control
        );
        if stream.write_all(header.as_bytes()).is_ok() && !is_head {
            let _ = stream.write_all(asset.bytes);
        }
    } else if clean_path == "/favicon.ico" {
        let header = "HTTP/1.1 204 No Content\r\nContent-Length: 0\r\nConnection: close\r\n\r\n";
        let _ = stream.write_all(header.as_bytes());
    } else {
        send_simple_response(&mut stream, "404 Not Found", "Recurso nao encontrado", !is_head);
    }
}

fn bind_loopback(requested_port: Option<u16>) -> std::io::Result<TcpListener> {
    if let Some(p) = requested_port {
        return TcpListener::bind(("127.0.0.1", p));
    }
    TcpListener::bind(("127.0.0.1", DEFAULT_PORT))
        .or_else(|_| TcpListener::bind(("127.0.0.1", 0)))
}

fn main() {
    let cfg = match parse_args() {
        Ok(c) => c,
        Err(msg) => {
            eprintln!("Erro: {}", msg);
            print_help();
            std::process::exit(2);
        }
    };

    if cfg.show_help {
        print_help();
        return;
    }

    let listener = match bind_loopback(cfg.port) {
        Ok(l) => l,
        Err(err) => {
            eprintln!("Nao foi possivel iniciar o servidor local em 127.0.0.1: {}", err);
            std::process::exit(1);
        }
    };

    let local_port = listener.local_addr().map(|a| a.port()).unwrap_or(DEFAULT_PORT);
    let url = format!("http://127.0.0.1:{}/", local_port);

    println!("==============================================================");
    println!("  Templo de Salomao — Reconstrucao Biblica 2D & 3D");
    println!("  Monte Moria, Jerusalem (1 unidade = 1 covado)");
    println!("==============================================================");
    println!("  Endereco local : {}", url);
    println!("  Recursos embut.: {} arquivo(s) na memoria", ASSETS.len());
    println!("  Seguranca      : 100% offline, somente loopback 127.0.0.1,");
    println!("                   zero gravacao em disco e zero rede externa.");
    println!();
    println!("  Mantenha esta janela aberta enquanto usa o programa.");
    println!("  Para encerrar, feche esta janela ou pressione Ctrl+C.");
    println!("==============================================================");

    if !cfg.no_browser {
        let url_clone = url.clone();
        thread::spawn(move || {
            thread::sleep(Duration::from_millis(250));
            open_browser(&url_clone);
        });
    }

    for conn in listener.incoming() {
        match conn {
            Ok(stream) => {
                thread::spawn(move || handle_client(stream));
            }
            Err(err) => {
                eprintln!("Aviso de conexao local: {}", err);
            }
        }
    }
}
