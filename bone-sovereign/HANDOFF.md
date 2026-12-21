# 骸王の巡行 — 引き継ぎメモ

## 目的
ダークファンタジーの雰囲気を持つオープンワールドを3DCGで歩き回るブラウザゲーム。
世界観・名前・キャラクター・造形はすべてオリジナル（既存作品のキャラや地名は使わない）。

## これまでの状態（クラウドセッション）
- Angelo 本体は使っていない。Blender 5.3 の Python API（pip の `bpy`）で、
  プリミティブを組み合わせたローポリモデルを作っただけ（`blender/*.py` → `web/assets/*.glb`）。
  見た目が素朴なので、**Angelo で作り直す**のが次の方針。
- ゲーム側は途中：`web/src/data.js`（地名・NPC・会話・クエスト）、`web/src/terrain.js`（地形・当たり判定）。
  three.js 0.187 は `web/vendor/three/` に同梱済み。

## 次にやること（Angelo を使える PC で）
1. Angelo を起動し、設定 > AI Providers > External AI apps (MCP) で **Connect Claude Code** を押す。
2. この PC の Claude Code をこのリポジトリで起動し、Angelo の MCP ツール（`angelo_*`）で作業する。
   - Angelo のエージェント／Media Studio／Generation Flows でキャラと建物を作り直す。
   - 書き出しは File > Export > Web (.glb, Three.js)（エージェントは `angelo_web_export`）で `web/assets/` へ。
3. 既存の GLB と同じ名前・構成（キャラは Idle/Walk/Run などのアニメ名、ボーン名に `.` を使わない）で
   置き換えれば、ゲーム側はそのまま使える。

## 登場する主なもの（オリジナル設定）
- 骸王ヴォルクス（プレイヤー）：深紅の法衣、骨の角の冠、青緑に光る目、骨の籠の杖
- 黒骨騎士（従者）：黒い鎧に骨の肋飾り、大剣と盾
- ヴェイルグレイヴ大霊廟、古の環状列石、囁きの森、リンデ村、城塞都市ベルフォルト、鏡の湖、灰角の丘
