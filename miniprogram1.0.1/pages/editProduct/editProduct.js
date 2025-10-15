const app = getApp()

Page({
  data: {
    productId: null,
    product: null,
    platforms: [],
    productTypes: [],
    platformIndex: 0,
    productTypeIndex: 0,

    // 产品类型：regular-定期, current-活期
    productMode: 'regular',
    productModeList: ['regular', 'current'],
    productModeIndex: 0,

    form: {
      platform: '',
      productType: '',
      amount: '',
      currency: 'CNY',
      // 定期产品字段
      highRate: '',
      baseRate: '',
      startDate: '',
      endDate: '',
      // 活期产品字段
      currentRate: '',
      currentStartDate: '',
      // 公共字段
      enableReminder: true,
      productMode: 'regular',
      remark: ''
    },

    currencyList: ['CNY', 'USD', 'BTC'],
    currencyIndex: 0,

    // 定期时间字段
    startDateDate: '',
    startDateTime: '00:00',
    endDateDate: '',
    endDateTime: '00:00',
    // 活期时间字段
    currentStartDateDate: '',

    errorMessage: '',
    isLoading: true,
    showDeleteConfirm: false,
    showBackupConfirm: false
  },

  onLoad: function(options) {
    if (options.id) {
      this.setData({ productId: options.id })
      this.loadProductData()
    } else {
      wx.showToast({
        title: '产品ID不存在',
        icon: 'none'
      })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
    }
  },

  loadProductData: function() {
    this.setData({ isLoading: true })
    
    // 加载平台和产品类型
    const platforms = app.globalData.platforms || ['甲银行', '乙证券']
    const productTypes = app.globalData.productTypes || ['A产品', 'B产品']
    
    // 确保从本地存储加载最新数据
    const storedProducts = wx.getStorageSync('products') || []
    app.globalData.products = storedProducts
    
    const product = app.globalData.products.find(p => p.id === this.data.productId)
    
    if (product) {
      const platformIndex = platforms.findIndex(p => p === product.platform)
      const productTypeIndex = productTypes.findIndex(pt => pt === product.productType)
      const currencyIndex = this.data.currencyList.findIndex(c => c === (product.currency || 'CNY'))
      const productModeIndex = this.data.productModeList.findIndex(m => m === (product.productMode || 'regular'))
      
      this.setData({
        product: product,
        platforms: platforms,
        productTypes: productTypes,
        platformIndex: Math.max(0, platformIndex),
        productTypeIndex: Math.max(0, productTypeIndex),
        currencyIndex: Math.max(0, currencyIndex),
        productModeIndex: Math.max(0, productModeIndex),
        productMode: product.productMode || 'regular',
        form: {
          platform: product.platform,
          productType: product.productType,
          amount: product.amount.toString(),
          currency: product.currency || 'CNY',
          highRate: product.highRate ? product.highRate.toString() : '',
          baseRate: product.baseRate ? product.baseRate.toString() : '',
          startDate: product.startDate || '',
          endDate: product.endDate || '',
          currentRate: product.currentRate ? product.currentRate.toString() : '',
          currentStartDate: product.currentStartDate || '',
          enableReminder: !!product.enableReminder,
          productMode: product.productMode || 'regular',
          remark: product.remark || ''
        },
        isLoading: false
      }, () => this.syncDateParts())
    } else {
      wx.showToast({
        title: '产品不存在',
        icon: 'none'
      })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
    }
  },

  syncDateParts: function() {
    const sd = this.data.form.startDate || ''
    const ed = this.data.form.endDate || ''
    const csd = this.data.form.currentStartDate || ''
    const s = sd.split(' ')
    const e = ed.split(' ')
    const cs = csd.split(' ')
    
    this.setData({
      startDateDate: s[0] || '',
      startDateTime: s[1] || '00:00',
      endDateDate: e[0] || '',
      endDateTime: e[1] || '00:00',
      currentStartDateDate: cs[0] || ''
    })
  },

  // 产品类型切换
  onProductModeChange: function(e) {
    const index = parseInt(e.detail.value)
    const mode = this.data.productModeList[index]
    this.setData({ 
      productModeIndex: index, 
      productMode: mode,
      'form.productMode': mode
    })
  },

  onPlatformChange: function(e) {
    const index = parseInt(e.detail.value)
    const platform = this.data.platforms[index]
    this.setData({ platformIndex: index, 'form.platform': platform })
  },

  onProductTypeChange: function(e) {
    const index = parseInt(e.detail.value)
    const productType = this.data.productTypes[index]
    this.setData({ productTypeIndex: index, 'form.productType': productType })
  },

  onCurrencyChange: function(e) {
    const index = parseInt(e.detail.value)
    const currency = this.data.currencyList[index]
    this.setData({ 
      currencyIndex: index, 
      'form.currency': currency 
    })
  },

  // 输入处理
  onRemarkInput: function(e) {
    this.setData({ 'form.remark': e.detail.value })
  },

  onHighRateInput: function(e) { 
    let value = e.detail.value
    value = value.replace(/[^\d.]/g, '')
    const parts = value.split('.')
    if (parts.length > 2) {
      value = parts[0] + '.' + parts.slice(1).join('')
    }
    if (parts.length === 2 && parts[1].length > 2) {
      value = parts[0] + '.' + parts[1].substring(0, 2)
    }
    this.setData({ 'form.highRate': value }) 
    this.validateRateComparison(value, this.data.form.baseRate)
  },
  
  onBaseRateInput: function(e) { 
    let value = e.detail.value
    value = value.replace(/[^\d.]/g, '')
    const parts = value.split('.')
    if (parts.length > 2) {
      value = parts[0] + '.' + parts.slice(1).join('')
    }
    if (parts.length === 2 && parts[1].length > 2) {
      value = parts[0] + '.' + parts[1].substring(0, 2)
    }
    this.setData({ 'form.baseRate': value }) 
    this.validateRateComparison(this.data.form.highRate, value)
  },
  
  onCurrentRateInput: function(e) { 
    let value = e.detail.value
    value = value.replace(/[^\d.]/g, '')
    const parts = value.split('.')
    if (parts.length > 2) {
      value = parts[0] + '.' + parts.slice(1).join('')
    }
    if (parts.length === 2 && parts[1].length > 2) {
      value = parts[0] + '.' + parts[1].substring(0, 2)
    }
    this.setData({ 'form.currentRate': value }) 
  },

  onAmountInput: function(e) { 
    let value = e.detail.value
    value = value.replace(/[^\d.]/g, '')
    const parts = value.split('.')
    if (parts.length > 2) {
      value = parts[0] + '.' + parts.slice(1).join('')
    }
    if (parts.length === 2) {
      const maxDecimals = this.data.form.currency === 'BTC' ? 8 : 2
      if (parts[1].length > maxDecimals) {
        value = parts[0] + '.' + parts[1].substring(0, maxDecimals)
      }
    }
    this.setData({ 'form.amount': value }) 
  },

  validateRateComparison: function(highRate, baseRate) {
    if (highRate && baseRate) {
      const high = parseFloat(highRate)
      const base = parseFloat(baseRate)
      
      if (!isNaN(high) && !isNaN(base) && high < base) {
        wx.showToast({
          title: '高收益率应大于基础收益率',
          icon: 'none',
          duration: 2000
        })
      }
    }
  },

  onReminderChange: function(e) { 
    this.setData({ 'form.enableReminder': e.detail.value }) 
  },

  // 时间选择
  onStartDateChange: function(e) {
    const date = e.detail.value
    const time = this.data.startDateTime || '00:00'
    this.setData({ 
      startDateDate: date,
      'form.startDate': date + ' ' + time 
    })
  },
  
  onStartTimeChange: function(e) {
    const time = e.detail.value
    const date = this.data.startDateDate || '1970-01-01'
    this.setData({ 
      startDateTime: time,
      'form.startDate': date + ' ' + time 
    })
  },
  
  onEndDateChange: function(e) {
    const date = e.detail.value
    const time = this.data.endDateTime || '00:00'
    this.setData({ 
      endDateDate: date,
      'form.endDate': date + ' ' + time 
    })
  },
  
  onEndTimeChange: function(e) {
    const time = e.detail.value
    const date = this.data.endDateDate || '1970-01-01'
    this.setData({ 
      endDateTime: time,
      'form.endDate': date + ' ' + time 
    })
  },

  onCurrentStartDateChange: function(e) {
    const date = e.detail.value
    this.setData({ 
      currentStartDateDate: date,
      'form.currentStartDate': date + ' 00:00'
    })
  },

  // 表单验证
  validateForm: function() {
    const form = this.data.form
    const mode = this.data.productMode
    
    if (!form.platform || !form.platform.trim()) return '请选择平台名称'
    if (!form.productType || !form.productType.trim()) return '请选择产品名称'
    if (!form.amount || isNaN(form.amount)) return '请输入正确的投资金额'
    if (parseFloat(form.amount) <= 0) return '投资金额必须大于0'

    if (mode === 'regular') {
      if (!form.startDate) return '请选择开始时间'
      if (!form.endDate) return '请选择结束时间'

      const start = new Date(form.startDate.replace(/-/g,'/'))
      const end = new Date(form.endDate.replace(/-/g,'/'))
      if (isNaN(start.getTime())) return '开始时间格式不正确'
      if (isNaN(end.getTime())) return '结束时间格式不正确'
      if (end <= start) return '结束时间必须晚于开始时间'

      if (!form.highRate || isNaN(form.highRate)) return '请输入正确的高收益率'
      if (!form.baseRate || isNaN(form.baseRate)) return '请输入正确的基础收益率'

      if (parseFloat(form.highRate) <= 0) return '高收益率必须大于0'
      if (parseFloat(form.baseRate) < 0) return '基础收益率不能为负数'
      
      if (parseFloat(form.highRate) < parseFloat(form.baseRate)) {
        return '高收益率必须大于基础收益率'
      }
    } else {
      if (!form.currentStartDate) return '请选择开始时间'
      if (!form.currentRate || isNaN(form.currentRate)) return '请输入正确的当前利率'
      if (parseFloat(form.currentRate) <= 0) return '当前利率必须大于0'
    }

    return ''
  },

  // 直接修改（覆盖当前产品）
  updateProduct: function() {
    const error = this.validateForm()
    if (error) {
      this.setData({ errorMessage: error })
      wx.showModal({ 
        title: '提示', 
        content: error, 
        showCancel: false 
      })
      return
    }

    this.setData({ errorMessage: '' })

    const formData = {
      platform: this.data.form.platform.trim(),
      productType: this.data.form.productType.trim(),
      amount: parseFloat(this.data.form.amount),
      currency: this.data.form.currency,
      enableReminder: !!this.data.form.enableReminder,
      productMode: this.data.productMode,
      remark: this.data.form.remark || '',
      updateTime: new Date()
    }

    // 根据产品类型设置不同字段
    if (this.data.productMode === 'regular') {
      formData.highRate = parseFloat(this.data.form.highRate)
      formData.baseRate = parseFloat(this.data.form.baseRate)
      formData.startDate = this.data.form.startDate
      formData.endDate = this.data.form.endDate
      // 如果是定期转活期，清空活期相关字段
      formData.currentRate = ''
      formData.currentStartDate = ''
      // 保留原有的利率历史或创建新的
      if (this.data.product.rateHistory && this.data.product.productMode === 'regular') {
        formData.rateHistory = this.data.product.rateHistory
      } else {
        formData.rateHistory = [{ rate: parseFloat(this.data.form.highRate), startDate: this.data.form.startDate }]
      }
    } else {
      formData.currentRate = parseFloat(this.data.form.currentRate)
      formData.currentStartDate = this.data.form.currentStartDate
      // 如果是活期转定期，清空定期相关字段
      formData.highRate = ''
      formData.baseRate = ''
      formData.startDate = ''
      formData.endDate = ''
      // 保留原有的利率历史或创建新的
      if (this.data.product.rateHistory && this.data.product.productMode === 'current') {
        formData.rateHistory = this.data.product.rateHistory
      } else {
        formData.rateHistory = [{ rate: parseFloat(this.data.form.currentRate), startDate: this.data.form.currentStartDate }]
      }
    }

    // 更新产品
    const success = app.updateProduct(this.data.productId, formData)
    
    if (success) {
      wx.showToast({ 
        title: '修改成功', 
        icon: 'success',
        duration: 1500
      })
      
      setTimeout(() => {
        // 返回产品管理页面并刷新
        const pages = getCurrentPages()
        if (pages.length > 1) {
          const prevPage = pages[pages.length - 2]
          if (prevPage.route === 'pages/products/products') {
            prevPage.loadProducts()
          }
        }
        wx.navigateBack()
      }, 1500)
    } else {
      wx.showToast({ 
        title: '修改失败', 
        icon: 'none' 
      })
    }
  },

  // 备份新建（当前产品结束）
  backupAndCreate: function() {
    const error = this.validateForm()
    if (error) {
      this.setData({ errorMessage: error })
      wx.showModal({ 
        title: '提示', 
        content: error, 
        showCancel: false 
      })
      return
    }

    this.setData({ errorMessage: '' })

    // 1. 将当前产品标记为已结束
    const originalProduct = { ...this.data.product }
    originalProduct.status = 'ended'
    originalProduct.endTime = new Date()
    app.updateProduct(this.data.productId, originalProduct)

    // 2. 创建新产品
    const formData = {
      platform: this.data.form.platform.trim(),
      productType: this.data.form.productType.trim(),
      amount: parseFloat(this.data.form.amount),
      currency: this.data.form.currency,
      enableReminder: !!this.data.form.enableReminder,
      productMode: this.data.productMode,
      remark: this.data.form.remark || '',
      createTime: new Date()
    }

    if (this.data.productMode === 'regular') {
      formData.highRate = parseFloat(this.data.form.highRate)
      formData.baseRate = parseFloat(this.data.form.baseRate)
      formData.startDate = this.data.form.startDate
      formData.endDate = this.data.form.endDate
      formData.rateHistory = [{ rate: parseFloat(this.data.form.highRate), startDate: this.data.form.startDate }]
    } else {
      formData.currentRate = parseFloat(this.data.form.currentRate)
      formData.currentStartDate = this.data.form.currentStartDate
      formData.rateHistory = [{ rate: parseFloat(this.data.form.currentRate), startDate: this.data.form.currentStartDate }]
    }

    app.addProduct(formData)

    wx.showToast({ 
      title: '备份新建成功', 
      icon: 'success',
      duration: 1500
    })
    
    setTimeout(() => {
      // 返回产品管理页面并刷新
      const pages = getCurrentPages()
      if (pages.length > 1) {
        const prevPage = pages[pages.length - 2]
        if (prevPage.route === 'pages/products/products') {
          prevPage.loadProducts()
        }
      }
      wx.navigateBack()
    }, 1500)
  },

  // 显示备份确认弹窗
  showBackupConfirm: function() {
    this.setData({ showBackupConfirm: true })
  },

  hideBackupConfirm: function() {
    this.setData({ showBackupConfirm: false })
  },

  // 显示删除确认弹窗
  showDeleteConfirm: function() {
    this.setData({ showDeleteConfirm: true })
  },

  hideDeleteConfirm: function() {
    this.setData({ showDeleteConfirm: false })
  },

  // 删除产品
  deleteProduct: function() {
    const success = app.deleteProduct(this.data.productId)
    
    if (success) {
      wx.showToast({ 
        title: '删除成功', 
        icon: 'success',
        duration: 1500
      })
      
      setTimeout(() => {
        // 返回产品管理页面并刷新
        const pages = getCurrentPages()
        if (pages.length > 1) {
          const prevPage = pages[pages.length - 2]
          if (prevPage.route === 'pages/products/products') {
            prevPage.loadProducts()
          }
        }
        wx.navigateBack()
      }, 1500)
    } else {
      wx.showToast({ 
        title: '删除失败', 
        icon: 'none' 
      })
    }
    
    this.setData({ showDeleteConfirm: false })
  }
})