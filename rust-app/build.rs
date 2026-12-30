use std::env;
use std::fs::{self, File};
use std::io::Write;
use std::path::{Path, PathBuf};

fn content_type_for(path: &Path) -> (&'static str, &'static str) {
    let ext = path
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or("")
        .to_ascii_lowercase();

    match ext.as_str() {
        "html" | "htm" => ("text/html; charset=utf-8", "no-cache"),
        "js" | "mjs" => ("application/javascript; charset=utf-8", "public, max-age=31536000, immutable"),
        "css" => ("text/css; charset=utf-8", "public, max-age=31536000, immutable"),
        "svg" => ("image/svg+xml", "public, max-age=31536000, immutable"),
        "png" => ("image/png", "public, max-age=31536000, immutable"),
        "jpg" | "jpeg" => ("image/jpeg", "public, max-age=31536000, immutable"),
        "webp" => ("image/webp", "public, max-age=31536000, immutable"),
        "woff2" => ("font/woff2", "public, max-age=31536000, immutable"),
        "json" => ("application/json; charset=utf-8", "no-cache"),
        _ => ("application/octet-stream", "no-cache"),
    }
}

fn collect_files(base: &Path, current: &Path, out: &mut Vec<(String, PathBuf)>) {
    let mut entries: Vec<_> = fs::read_dir(current)
        .expect("Falha ao ler diretorio dist")
        .map(|e| e.expect("Erro ao ler entrada em dist").path())
        .collect();
    entries.sort();

    for path in entries {
        if path.is_dir() {
            collect_files(base, &path, out);
        } else if path.is_file() {
            let rel = path
                .strip_prefix(base)
                .expect("Caminho relativo invalido")
                .to_string_lossy()
                .replace('\\', "/");
            let web_path = format!("/{}", rel);
            out.push((web_path, path));
        }
    }
}

fn main() {
    let manifest_dir = PathBuf::from(env::var("CARGO_MANIFEST_DIR").unwrap());
    let dist_dir = manifest_dir
        .join("../dist")
        .canonicalize()
        .expect("Pasta ../dist nao encontrada. Execute 'npm run build' antes de compilar o Rust.");

    println!("cargo:rerun-if-changed={}", dist_dir.display());

    let mut files = Vec::new();
    collect_files(&dist_dir, &dist_dir, &mut files);

    let out_dir = PathBuf::from(env::var("OUT_DIR").unwrap());
    let dest_path = out_dir.join("embedded_assets.rs");
    let mut f = File::create(&dest_path).expect("Nao foi possivel criar embedded_assets.rs");

    writeln!(f, "pub struct Asset {{").unwrap();
    writeln!(f, "    pub path: &'static str,").unwrap();
    writeln!(f, "    pub content_type: &'static str,").unwrap();
    writeln!(f, "    pub cache_control: &'static str,").unwrap();
    writeln!(f, "    pub bytes: &'static [u8],").unwrap();
    writeln!(f, "}}").unwrap();
    writeln!(f).unwrap();
    writeln!(f, "pub static ASSETS: &[Asset] = &[").unwrap();

    for (web_path, disk_path) in &files {
        println!("cargo:rerun-if-changed={}", disk_path.display());
        let (ctype, cache) = content_type_for(disk_path);
        let abs_str = disk_path.to_str().expect("Caminho UTF-8 invalido");
        writeln!(f, "    Asset {{").unwrap();
        writeln!(f, "        path: {:?},", web_path).unwrap();
        writeln!(f, "        content_type: {:?},", ctype).unwrap();
        writeln!(f, "        cache_control: {:?},", cache).unwrap();
        writeln!(f, "        bytes: include_bytes!(r#\"{}\"#),", abs_str).unwrap();
        writeln!(f, "    }},").unwrap();
    }

    writeln!(f, "];").unwrap();
}
