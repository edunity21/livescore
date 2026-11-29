# 📦 실습 자료 (samples)

발표자(수노 Premier)가 수노 Studio에서 내보낸 파일을 이 폴더에 올리고 `index.json`에 적으면,
참여자 화면(3단계 수노 카드 · 6단계 수노 탭 · 음원으로 악보 만들기)에 **📦 실습 자료** 단추가 생깁니다.
참여자는 자기 수노 내려받기를 쓰지 않고 버튼 하나로 불러옵니다. `items`가 비어 있으면 아무것도 보이지 않습니다.

```json
{ "items": [
  { "title": "우리들의 아침 · 밝은 밴드 팝",
    "link": "https://suno.com/song/곡-ID",
    "midi": "samples/morning_midi.zip",
    "mp3": "samples/morning.mp3",
    "vox": "samples/morning_vocals.mid",
    "note": "6단계 수노 MIDI 불러오기 · 음원으로 악보 만들기 실습" }
] }
```

- `title` 곡 이름(단추 글자, 40자까지) · `link` 수노 곡 페이지 주소(suno.com/song/…, 없어도 됨)
- `midi` Studio에서 받은 MIDI 압축 파일(.zip) 또는 .mid · `mp3` 완성곡 MP3 · `vox` 노래(Vocals) 스템(.mid 또는 .mp3)
- 파일 이름은 영문·숫자·한글·`-_.()`만, 경로는 `samples/`로 시작
- 곡은 수노에서 ‘링크가 있는 사람’에게 열어 두어야 참여자가 링크로 들을 수 있습니다
