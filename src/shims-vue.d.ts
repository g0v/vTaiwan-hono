// 宣告 Vue 單檔元件的 TypeScript 模組型別。
declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}
