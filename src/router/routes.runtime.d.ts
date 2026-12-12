// 宣告執行時路由表別名的 TypeScript 型別。
declare module '#routes-runtime' {
  import type { RouteRecordRaw } from 'vue-router'

  export const routes: RouteRecordRaw[]
}
