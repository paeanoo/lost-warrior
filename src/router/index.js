import { createRouter, createWebHistory } from 'vue-router'
import MainMenu from '../views/MainMenu.vue'
import LevelSelect from '../views/LevelSelect.vue'
import GameScene from '../views/GameScene.vue'
import GameOver from '../views/GameOver.vue'
import Auth from '../views/Auth.vue'
import Settings from '../views/Settings.vue'
import Diagnostic from '../pages/Diagnostic.vue'
import PlayerStats from '../views/PlayerStats.vue'
import Shop from '../views/Shop.vue'
import Attributes from '../views/Attributes.vue'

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
    path: '/settings',
    name: 'Settings',
    component: Settings
  },
  {
    path: '/diagnostic',
    name: 'Diagnostic',
    component: Diagnostic
  },
  {
    path: '/stats',
    name: 'PlayerStats',
    component: PlayerStats
  },
  {
    path: '/shop',
    name: 'Shop',
    component: Shop
  },
  {
    path: '/attributes',
    name: 'Attributes',
    component: Attributes
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router

