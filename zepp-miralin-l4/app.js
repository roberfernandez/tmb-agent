import { BaseApp } from '@zeppos/zml/base-app'

App(
  BaseApp({
    globalData: {},

    onCreate(options) {
      this.globalData.serviceLaunch = options
    },

    onDestroy(options) {
      console.log('Miralin tancat')
    },
  }),
)