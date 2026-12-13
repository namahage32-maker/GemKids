【GemKids 素材フォルダの使い方】

■ images/monsters/
  敵やボスの画像（.png / .jpg / .webp など）を入れるフォルダです。
  js/data/monsters.js の image: "" に "./assets/images/monsters/ファイル名.png" と書くと反映されます。

■ images/questions/
  問題のイラストや図を入れるフォルダです。
  js/data/questions.js の image: "" に "./assets/images/questions/ファイル名.png" と書くと反映されます。

■ images/icons/
  将来PWA化する際のアプリアイコン画像（192x192, 512x512など）を入れるフォルダです。

■ audio/se/
  正解音・不正解音・ボタン音などの効果音（.mp3 など）を入れるフォルダです。
  js/core/audio.js の CUSTOM_AUDIO_FILES にパスを設定すると反映されます。

■ audio/bgm/
  ホーム画面・バトル・ボス戦のBGM（.mp3 など）を入れるフォルダです。
  js/core/audio.js の CUSTOM_BGM_FILES にパスを設定すると反映されます。
