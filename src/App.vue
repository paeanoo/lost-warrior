<template>
  <div id="app-wrapper">
    <router-view v-if="routerReady" />
    <div v-else class="loading-screen">
      <p>加载中...</p>
    </div>
  </div>
</template>

<script>
export default {
  name: 'App',
  data() {
    return {
      routerReady: false
    }
  },
  mounted() {
    console.log('App组件已挂载')
    // 确保路由已准备好
    this.$nextTick(() => {
      this.routerReady = true
      console.log('路由已准备好')
    })
  }
}
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: 'Courier New', monospace;
  background: #1a1a2e;
  color: #eee;
  overflow-x: hidden;
  overflow-y: auto;
}

#app {
  width: 100vw;
  height: 100vh;
}

#app-wrapper {
  width: 100%;
  min-height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
}

.loading-screen {
  width: 100vw;
  height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  color: #eee;
  font-size: 1.5rem;
}
</style>

