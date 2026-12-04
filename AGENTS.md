vue/nuxtの実装を行う場合、上からtemplate→script→styleの順番で実装すること。

Vue/Nuxt の `<script>` 内では、次の順番で記述すること。

1. import、型定義、コンポーネントの宣言（`defineProps`、`defineEmits` など）
2. 定数
3. 変数とリアクティブな状態（`let`、`ref`、`reactive` など）
4. 汎用関数
5. 派生状態（`computed` など）
6. 機能固有の処理とイベントハンドラー
7. 監視処理（`watch`、`watchEffect` など）
8. ライフサイクルフック（`onMounted`、`onBeforeUnmount` など）

初期化順に依存する宣言は、依存先を先に記述すること。
