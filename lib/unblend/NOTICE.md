# lib/unblend — 브라우저 안 스템 분리

- **unblend 1.0.1** (MIT) — https://github.com/Ryan5453/unblend · `LICENSE-unblend.txt`
  - `workers/onnx-worker.js`는 unblend의 onnx 일꾼에 **onnxruntime-web 1.26.0**(MIT, © Microsoft Corporation — https://github.com/microsoft/onnxruntime)을 esbuild로 묶은 것. 나머지 파일은 unblend `dist/` 그대로.
  - onnxruntime의 `.wasm`은 저장소에 넣지 않고 jsDelivr(`https://cdn.jsdelivr.net/npm/onnxruntime-web@1.26.0/dist/`)에서 받는다.
- **모델 가중치**는 저장소에 없다. 처음 쓸 때 Hugging Face(`huggingface.co/Ryan5453/unblend`, 고정 리비전)에서 받아 브라우저 Cache Storage(`unblend-models`)에 둔다.
  - HTDemucs · HTDemucs 6s(Meta, Défossez 외) · SCNet small — unblend는 가중치 라이선스를 'unlicensed'(명시된 라이선스 없음)로 적는다. 수업·연구용으로 쓰고, 만든 스템을 상업적으로 배포하지 않는다.
