import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { authService } from './services/auth'

try {
  const app = createApp(App)
  app.use(router)
  
  // 初始化认证服务（检查登录状态并加载云端存档）
  authService.init().then(() => {
    console.log('认证服务初始化完成')
  }).catch(error => {
    console.error('认证服务初始化失败:', error)
  })
  
  app.mount('#app')
  console.log('Vue应用已成功挂载')
} catch (error) {
  console.error('Vue应用挂载失败:', error)
  document.body.innerHTML = `
    <div style="color: white; padding: 20px; text-align: center;">
      <h1>应用加载失败</h1>
      <p>错误信息: ${error.message}</p>
      <p>请检查浏览器控制台获取更多信息</p>
    </div>
  `
}

