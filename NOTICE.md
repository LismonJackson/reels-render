# Third-Party Notices & Lineage

`AG-Cartoon-World-Studio` is an Antigravity-native adaptation and engineering upgrade of `cartoon-world` (`v1.1`), licensed under the MIT License (see [`LICENSE`](./LICENSE)).

## Assets & External Catalogs
- **Poly Haven (`polyhaven.com`)**: 3D models and PBR textures fetched by `tools/fetch_assets.py` are released under **CC0 1.0 Universal (Public Domain)**.
- **poly.pizza (`poly.pizza`)**: `tools/find_assets.py` and `tools/fetch_assets.py` strictly filter and enforce **Public Domain (CC0)** models only; CC-BY models are automatically rejected.
- Every download records exact source URLs, authors, and licences in `engine/public/assets/credits.json`.

## Runtime Dependencies
- **Three.js** (`MIT`), **React / React Three Fiber** (`MIT`), **postprocessing** (`Zlib`), **Remotion** (see Remotion's license terms for company/commercial usage at `remotion.dev/license`).
- **FFmpeg**, **Pillow**, **NumPy**, and optional **faster-whisper** / **edge-tts** are installed locally by the user.

## Added in 7.0 (reel pipeline)
- **Montserrat** (`engine/public/fonts/Montserrat.ttf`), The Montserrat Project Authors, **SIL Open Font License 1.1**. Used for captions and labels.
- **Kokoro-82M** voice model (**Apache-2.0**) run through **kokoro-onnx** (**MIT**). The model files are downloaded on first use and are not part of this package.
- **PocketSphinx** (**BSD-2-Clause**) for word timings. **esbuild** (**MIT**) and **puppeteer-core** (**Apache-2.0**) for the fast renderer.
- Reel scripts in `reels/` are original text. Their facts were checked against the pages named in each `# source:` line (mostly Wikipedia, CC BY-SA; facts are not copyrightable, wording is our own).
- Score and sound effects are synthesized by `tools/reel_audio.py`; no third-party audio is included.
