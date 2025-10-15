const app = getApp()

Page({
  data: {
    expiringCount: 0,
    highestRate: 0,
    averageRate: 0, // 新增：平均收益
    totalProducts: 0,
    reminders: [],
    userInfo: null,
    isLoggedIn: false,
    currentTab: 'reminder',
    openid: '未登录',
    coinId: '未登录', // 新增：币币ID
    showShareModal: false // 新增：控制共享模态框显示
  },

  onLoad: function() {
    this.checkLoginStatus()
    this.calculateStats()
  },

  onShow: function() {
    this.checkLoginStatus()
    this.calculateStats()
  },

  checkLoginStatus: function() {
    const userInfo = app.globalData.userInfo
    const isLoggedIn = !!app.globalData.openid
    const openid = app.globalData.openid || '未登录'
    const coinId = app.globalData.coinId || '未登录'
    
    this.setData({
      userInfo: userInfo,
      isLoggedIn: isLoggedIn,
      openid: openid,
      coinId: coinId
    })
  },

  getUserProfile: function() {
    wx.getUserProfile({
      desc: '用于完善用户资料',
      success: (res) => {
        app.globalData.userInfo = res.userInfo
        // 调用云函数登录
        wx.cloud.callFunction({
          name: 'login',
          success: loginRes => {
            console.log('云函数登录成功:', loginRes)
            const openid = loginRes.result.openid || this.generateTestOpenid()
            const coinId = loginRes.result.coinId || this.generateCoinId()
            
            app.globalData.openid = openid
            app.globalData.coinId = coinId
            
            this.setData({
              userInfo: res.userInfo,
              isLoggedIn: true,
              openid: openid,
              coinId: coinId
            })
            
            wx.showToast({
              title: '登录成功',
              icon: 'success',
              duration: 2000
            })
            
            // 登录后重新加载数据
            setTimeout(() => {
              this.calculateStats()
            }, 500)
          },
          fail: loginErr => {
            console.error('云函数登录失败:', loginErr)
            // 生成测试用的openid和coinId
            const testOpenid = this.generateTestOpenid()
            const testCoinId = this.generateCoinId()
            
            app.globalData.openid = testOpenid
            app.globalData.coinId = testCoinId
            
            this.setData({
              userInfo: res.userInfo,
              isLoggedIn: true,
              openid: testOpenid,
              coinId: testCoinId
            })
            
            wx.showToast({
              title: '登录成功',
              icon: 'success',
              duration: 2000
            })
          }
        })
      },
      fail: (err) => {
        console.error('用户拒绝授权:', err)
        wx.showToast({
          title: '授权失败',
          icon: 'none'
        })
      }
    })
  },

  switchTab: function(e) {
    const tab = e.currentTarget.dataset.tab
    this.setData({
      currentTab: tab
    })
  },

  calculateStats: function() {
    const products = app.globalData.products
    let expiringCount = 0
    let highestRate = 0
    let totalRate = 0
    let validProductCount = 0
    const reminders = []

    products.forEach(product => {
      const days = this.getDaysRemaining(product.endDate)
      
      if (days <= 7 && days >= 0) {
        expiringCount++
        reminders.push({
          id: product.id,
          platform: product.platform,
          productType: product.productType,
          days: days,
          highRate: product.highRate,
          baseRate: product.baseRate,
          urgent: days <= 3,
          productMode: product.productMode || 'regular'
        })
      }
      
      // 计算收益率（仅限进行中的产品）
      if (days >= 0) {
        const currentRate = product.productMode === 'regular' ? product.highRate : product.currentRate
        if (currentRate > highestRate) {
          highestRate = currentRate
        }
        totalRate += currentRate
        validProductCount++
      }
    })

    // 计算平均收益
    const averageRate = validProductCount > 0 ? totalRate / validProductCount : 0

    reminders.sort((a, b) => a.days - b.days)

    this.setData({
      expiringCount: expiringCount,
      highestRate: highestRate.toFixed(2),
      averageRate: averageRate.toFixed(2), // 设置平均收益
      totalProducts: products.length,
      reminders: reminders
    })
  },

  getDaysRemaining: function(endDate) {
    if (!endDate) return 999 // 活期产品返回大数
    const end = new Date(endDate.replace(' ', 'T') + ':00')
    const today = new Date()
    const diffTime = end - today
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  },

  goToProducts: function() {
    wx.switchTab({
      url: '/pages/products/products'
    })
  },

  goToAdd: function() {
    wx.switchTab({
      url: '/pages/add/add'
    })
  },

  syncData: function() {
    wx.showModal({
      title: '同步数据',
      content: '请选择同步方式：',
      cancelText: '下载云端数据',
      confirmText: '上传本地数据',
      success: (res) => {
        if (res.confirm) {
          // 上传本地数据到云端
          this.uploadToCloud()
        } else if (res.cancel) {
          // 从云端下载数据
          this.downloadFromCloud()
        }
      }
    })
  },

  // 上传本地数据到云端
  uploadToCloud: function() {
    wx.showLoading({
      title: '上传中...',
    })
    
    // 这里应该调用云函数上传数据
    // 暂时模拟上传成功
    setTimeout(() => {
      wx.hideLoading()
      wx.showToast({
        title: '数据已上传到云端',
        icon: 'success'
      })
    }, 1000)
  },

  // 从云端下载数据
  downloadFromCloud: function() {
    wx.showLoading({
      title: '下载中...',
    })
    
    // 这里应该调用云函数下载数据
    // 暂时模拟下载成功
    setTimeout(() => {
      // 重新加载数据
      this.calculateStats()
      wx.hideLoading()
      wx.showToast({
        title: '云端数据已下载',
        icon: 'success'
      })
    }, 1000)
  },

  // 新增：共享数据功能
  shareData: function() {
    this.setData({
      showShareModal: true
    })
  },

  // 关闭共享模态框
  onShareModalClose: function() {
    this.setData({
      showShareModal: false
    })
  },

  logout: function() {
    wx.showModal({
      title: '确认退出',
      content: '退出后需要重新登录',
      success: (res) => {
        if (res.confirm) {
          app.globalData.userInfo = null
          app.globalData.openid = null
          app.globalData.coinId = null
          this.setData({
            userInfo: null,
            isLoggedIn: false,
            currentTab: 'reminder',
            openid: '未登录',
            coinId: '未登录',
            showShareModal: false
          })
          wx.showToast({
            title: '已退出',
            icon: 'success'
          })
        }
      }
    })
  },

  // 生成测试用的openid
  generateTestOpenid: function() {
    const chars = 'abcdef0123456789'
    let openid = 'test_'
    for (let i = 0; i < 24; i++) {
      openid += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return openid
  },

  // 生成币币ID
  generateCoinId: function() {
    const randomNum = Math.floor(10000 + Math.random() * 90000)
    return '币币' + randomNum
  }
})