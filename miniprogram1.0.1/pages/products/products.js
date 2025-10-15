const app = getApp()

Page({
  data: {
    products: [],
    filteredProducts: [],
    currentFilter: 'active', // 默认改为"进行中"
    isLoading: true
  },

  onLoad: function() {
    this.loadProducts()
  },

  onShow: function() {
    this.loadProducts()
  },

  loadProducts: function() {
    this.setData({ isLoading: true })
    
    // 修改：确保从本地存储加载最新数据
    const storedProducts = wx.getStorageSync('products') || []
    app.globalData.products = storedProducts
    
    const products = app.globalData.products || []
    
    this.setData({
      products: products,
      isLoading: false
    }, () => {
      this.applyFilters()
    })
  },

  applyFilters: function() {
    let filtered = this.data.products
    
    switch (this.data.currentFilter) {
      case 'active':
        filtered = filtered.filter(product => this.getDaysRemaining(product) >= 0)
        break
      case 'expiring':
        filtered = filtered.filter(product => {
          const days = this.getDaysRemaining(product)
          return days <= 7 && days >= 0
        })
        break
      case 'all':
        // 全部产品，不过滤
        break
    }

    filtered = filtered.map(product => {
      const days = this.getDaysRemaining(product)
      const status = this.getStatusInfo(days, product)
      
      return {
        ...product,
        days: days,
        ...status,
        urgent: days <= 3 && days >= 0,
        expired: days < 0,
        // 活期产品显示利率历史
        rateHistoryText: this.getRateHistoryText(product),
        // 显示备注（如果有）
        hasRemark: !!product.remark,
        remarkText: product.remark || ''
      }
    })

    this.setData({
      filteredProducts: filtered
    })
  },

  getDaysRemaining: function(product) {
    if (product.productMode === 'current') {
      // 活期产品永不过期
      return 999
    }
    
    // 定期产品计算剩余天数
    const end = new Date(product.endDate.replace(' ', 'T') + ':00')
    const today = new Date()
    const diffTime = end - today
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  },

  getStatusInfo: function(days, product) {
    if (product.productMode === 'current') {
      return {
        statusText: '进行中',
        statusClass: 'active',
        modeText: '活期',
        modeColor: '#e7783c', // 活期颜色
        statusColor: '#e7783c' // 活期颜色
      }
    }
    
    // 定期产品状态
    if (days < 0) {
      return {
        statusText: '已结束',
        statusClass: 'expired',
        modeText: '定期',
        modeColor: '#58a7ac', // 定期颜色
        statusColor: '#7b7b7b' // 已结束颜色
      }
    } else if (days <= 3) {
      return {
        statusText: '即将到期',
        statusClass: 'expiring',
        modeText: '定期',
        modeColor: '#58a7ac', // 定期颜色
        statusColor: '#ff0000' // 红色警告
      }
    } else {
      return {
        statusText: '进行中',
        statusClass: 'active',
        modeText: '定期',
        modeColor: '#58a7ac', // 定期颜色
        statusColor: '#58a7ac' // 定期颜色
      }
    }
  },

  // 获取利率历史显示文本
  getRateHistoryText: function(product) {
    if (product.productMode !== 'current' || !product.rateHistory) {
      return ''
    }
    
    const history = product.rateHistory
    if (history.length <= 1) {
      return ''
    }
    
    // 修改：反转顺序，从旧到新显示
    const reversedHistory = [...history].reverse();
    return reversedHistory.map(item => item.rate.toFixed(1) + '%').join('→')
  },

  setFilter: function(e) {
    const filter = e.currentTarget.dataset.filter
    this.setData({
      currentFilter: filter
    }, () => {
      this.applyFilters()
    })
  },

  // 修改：将删除产品改为修改产品
  editProduct: function(e) {
    const id = e.currentTarget.dataset.id
    console.log('点击修改产品，产品ID:', id)
    
    const product = this.data.products.find(p => p.id === id)
    
    if (product) {
      console.log('跳转到修改产品页面，产品:', product)
      
      // 跳转到修改产品页面
      const url = `/pages/editProduct/editProduct?id=${id}`
      console.log('跳转URL:', url)
      
      wx.navigateTo({
        url: url,
        success: function(res) {
          console.log('跳转成功', res)
        },
        fail: function(err) {
          console.error('跳转失败详情:', err)
          wx.showToast({
            title: `跳转失败: ${err.errMsg || '未知错误'}`,
            icon: 'none',
            duration: 3000
          })
        }
      })
    }
  },

  // 修改活期利率 - 修复点击无效问题
  editRate: function(e) {
    const id = e.currentTarget.dataset.id
    console.log('点击修改利率，产品ID:', id)
    
    const product = this.data.products.find(p => p.id === id)
    
    if (product && product.productMode === 'current') {
      console.log('跳转到编辑利率页面，产品:', product)
      
      // 确保路径正确
      const url = `/pages/editRate/editRate?id=${id}`
      console.log('跳转URL:', url)
      
      wx.navigateTo({
        url: url,
        success: function(res) {
          console.log('跳转成功', res)
        },
        fail: function(err) {
          console.error('跳转失败详情:', err)
          wx.showToast({
            title: `跳转失败: ${err.errMsg || '未知错误'}`,
            icon: 'none',
            duration: 3000
          })
        }
      })
    } else {
      wx.showToast({
        title: '只有活期产品可以修改利率',
        icon: 'none'
      })
    }
  },

  // 修改：添加更新产品列表的方法
  updateProductList: function() {
    this.loadProducts()
  }
})