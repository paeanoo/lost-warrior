import { createRouter, createWebHistory } from 'vue-router'
import MainMenu from '../views/MainMenu.vue'
import LevelSelect from '../views/LevelSelect.vue'
import GameScene from '../views/GameScene.vue'
import GameOver from '../views/GameOver.vue'
import MetaLab from '../views/MetaLab.vue'
import Auth from '../views/Auth.vue'
import Settings from '../views/Settings.vue'
import Diagnostic from '../pages/Diagnostic.vue'

const routes = [
  {
    path: '/',
    name: 'MainMenu',
    component: MainMenu
  },
  {
    path: '/auth',
    name: 'Auth',
    component: Auth
  },
  {
    path: '/levels',
    name: 'LevelSelect',
    component: LevelSelect
  },
  {
    path: '/game/:levelId',
    name: 'GameScene',
    component: GameScene
  },
  {
    path: '/gameover',
    name: 'GameOver',
    component: GameOver
  },
  {
    path: '/meta',
    name: 'MetaLab',
    component: MetaLab
  },
  {
    path: '/settings',
    name: 'Settings',
    component: Settings
  },
  {
    path: '/diagnostic',
    name: 'Diagnostic',
    component: Diagnostic
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router

