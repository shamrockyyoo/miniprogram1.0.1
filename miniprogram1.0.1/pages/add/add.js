const app = getApp()

Page({
  data: {
    isEdit: false,
    editId: null,
    platforms: [],
    productTypes: [],
    platformIndex: 0,
    productTypeIndex: 0,

    showPlatformModal: false,
    showProductTypeModal: false,
    showDeletePlatformModal: false,
    showDeleteProductTypeModal: false,
    showRenamePlatformModal: false,
    showRenameProductTypeModal: false,

    newPlatformName: '',
    newProductTypeName: '',
    renamePlatformName: '',
    renameProductTypeName: '',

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
      remark: '' // 新增：备注字段
    },

    // 修改：增加比特币支持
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
    isLoading: true
  },

  onLoad: function(options) {
    this.loadPlatformsAndProductTypes()
    if (options.id) {
      this.setData({ isEdit: true, editId: parseInt(options.id) }, () => {
        this.loadProductData()
      })
    } else {
      this.setDefaultDateTime()
    }
  },

  onShow: function() {
    this.loadPlatformsAndProductTypes()
  },

  loadPlatformsAndProductTypes: function() {
    this.setData({ isLoading: true })
    
    const platforms = app.globalData.platforms || ['甲银行', '乙证券']
    const productTypes = app.globalData.productTypes || ['A产品', 'B产品']
    
    const data = { 
      platforms, 
      productTypes,
      isLoading: false
    }

    if (!this.data.form.platform && platforms.length > 0) {
      data.platformIndex = 0
      data['form.platform'] = platforms[0]
    }
    if (!this.data.form.productType && productTypes.length > 0) {
      data.productTypeIndex = 0
      data['form.productType'] = productTypes[0]
    }
    
    this.setData(data)
  },

  loadProductData: function() {
    // 确保从本地存储加载最新数据
    const storedProducts = wx.getStorageSync('products') || []
    app.globalData.products = storedProducts
    
    const product = app.globalData.products.find(p => p.id === this.data.editId)
    if (product) {
      const platformIndex = this.data.platforms.findIndex(p => p === product.platform)
      const productTypeIndex = this.data.productTypes.findIndex(pt => pt === product.productType)
      const currencyIndex = this.data.currencyList.findIndex(c => c === (product.currency || 'CNY'))
      const productModeIndex = this.data.productModeList.findIndex(m => m === (product.productMode || 'regular'))
      
      this.setData({
        platformIndex: Math.max(0, platformIndex),
        productTypeIndex: Math.max(0, productTypeIndex),
        currencyIndex: Math.max(0, currencyIndex),
        productModeIndex: Math.max(0, productModeIndex),
        productMode: product.productMode || 'regular',
        form: {
          platform: product.platform,
          productType: product.productType,
          amount: product.amount,
          currency: product.currency || 'CNY',
          highRate: product.highRate || '',
          baseRate: product.baseRate || '',
          startDate: product.startDate || '',
          endDate: product.endDate || '',
          currentRate: product.currentRate || '',
          currentStartDate: product.currentStartDate || '',
          enableReminder: !!product.enableReminder,
          productMode: product.productMode || 'regular',
          remark: product.remark || '' // 加载备注
        }
      }, () => this.syncDateParts())
    }
  },

  setDefaultDateTime: function() {
    const now = new Date()
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
    const fmt = (d) => {
      const y = d.getFullYear()
      const m = (d.getMonth()+1).toString().padStart(2,'0')
      const dd = d.getDate().toString().padStart(2,'0')
      return `${y}-${m}-${dd}`
    }
    this.setData({
      'form.startDate': fmt(now) + ' 00:00',
      'form.endDate': fmt(nextWeek) + ' 00:00',
      'form.currentStartDate': fmt(now) + ' 00:00',
      currentStartDateDate: fmt(now)
    }, () => this.syncDateParts())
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

  // 新增：备注输入
  onRemarkInput: function(e) {
    this.setData({ 'form.remark': e.detail.value })
  },

  // 定期产品输入 - 增强验证
  onHighRateInput: function(e) { 
    let value = e.detail.value
    // 移除除数字和小数点外的字符
    value = value.replace(/[^\d.]/g, '')
    // 确保只有一个小数点
    const parts = value.split('.')
    if (parts.length > 2) {
      value = parts[0] + '.' + parts.slice(1).join('')
    }
    // 限制小数位数为2位
    if (parts.length === 2 && parts[1].length > 2) {
      value = parts[0] + '.' + parts[1].substring(0, 2)
    }
    this.setData({ 'form.highRate': value }) 
    
    // 实时验证高收益率是否大于基础收益率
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
    
    // 实时验证高收益率是否大于基础收益率
    this.validateRateComparison(this.data.form.highRate, value)
  },
  
  // 活期产品输入 - 增强验证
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

  // 投资金额输入 - 支持小数点，根据货币类型限制小数位数
  onAmountInput: function(e) { 
    let value = e.detail.value
    // 移除除数字和小数点外的字符
    value = value.replace(/[^\d.]/g, '')
    
    // 确保只有一个小数点
    const parts = value.split('.')
    if (parts.length > 2) {
      value = parts[0] + '.' + parts.slice(1).join('')
    }
    
    // 根据货币类型限制小数位数
    if (parts.length === 2) {
      const maxDecimals = this.data.form.currency === 'BTC' ? 8 : 2
      if (parts[1].length > maxDecimals) {
        value = parts[0] + '.' + parts[1].substring(0, maxDecimals)
      }
    }
    
    this.setData({ 'form.amount': value }) 
  },

  // 验证收益率比较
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

  onReminderChange: function(e) { this.setData({ 'form.enableReminder': e.detail.value }) },

  // 定期时间选择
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

  // 活期时间选择
  onCurrentStartDateChange: function(e) {
    const date = e.detail.value
    this.setData({ 
      currentStartDateDate: date,
      'form.currentStartDate': date + ' 00:00'
    })
  },

  showAddPlatformModal: function() { this.setData({ showPlatformModal: true, newPlatformName: '' }) },
  hideAddPlatformModal: function() { this.setData({ showPlatformModal: false, newPlatformName: '' }) },
  onNewPlatformInput: function(e) { this.setData({ newPlatformName: e.detail.value }) },
  confirmAddPlatform: function() {
    const name = (this.data.newPlatformName || '').trim()
    if (!name) return wx.showToast({ title: '请输入平台名称', icon: 'none' })
    
    app.addPlatform(name)
    this.loadPlatformsAndProductTypes()
    const idx = this.data.platforms.findIndex(p => p === name)
    this.setData({ 
      platformIndex: idx, 
      'form.platform': name, 
      showPlatformModal: false,
      newPlatformName: ''
    })
    wx.showToast({ title: '添加成功', icon: 'success' })
  },

  showAddProductTypeModal: function() { this.setData({ showProductTypeModal: true, newProductTypeName: '' }) },
  hideAddProductTypeModal: function() { this.setData({ showProductTypeModal: false, newProductTypeName: '' }) },
  onNewProductTypeInput: function(e) { this.setData({ newProductTypeName: e.detail.value }) },
  confirmAddProductType: function() {
    const name = (this.data.newProductTypeName || '').trim()
    if (!name) return wx.showToast({ title: '请输入产品名称', icon: 'none' })
    
    app.addProductType(name)
    this.loadPlatformsAndProductTypes()
    const idx = this.data.productTypes.findIndex(p => p === name)
    this.setData({ 
      productTypeIndex: idx, 
      'form.productType': name, 
      showProductTypeModal: false,
      newProductTypeName: ''
    })
    wx.showToast({ title: '添加成功', icon: 'success' })
  },

  showRenamePlatformModal: function() {
    if (!this.data.form.platform) return
    this.setData({ 
      showRenamePlatformModal: true, 
      renamePlatformName: this.data.form.platform 
    })
  },
  
  hideRenamePlatformModal: function() { 
    this.setData({ 
      showRenamePlatformModal: false, 
      renamePlatformName: '' 
    }) 
  },
  
  onRenamePlatformInput: function(e) { 
    this.setData({ renamePlatformName: e.detail.value }) 
  },
  
  confirmRenamePlatform: function() {
    const oldName = this.data.form.platform
    const newName = (this.data.renamePlatformName || '').trim()
    if (!newName) return wx.showToast({ title: '请输入新的平台名称', icon: 'none' })
    if (newName === oldName) {
      this.setData({ showRenamePlatformModal: false })
      return
    }
    
    const platformIndex = app.globalData.platforms.indexOf(oldName)
    if (platformIndex !== -1) {
      app.globalData.platforms[platformIndex] = newName
      app.savePlatforms()
      
      app.globalData.products.forEach(product => {
        if (product.platform === oldName) {
          product.platform = newName
        }
      })
      app.saveProducts()
      
      this.loadPlatformsAndProductTypes()
      const idx = this.data.platforms.findIndex(p => p === newName)
      this.setData({ 
        platformIndex: idx, 
        'form.platform': newName, 
        showRenamePlatformModal: false,
        renamePlatformName: ''
      })
      wx.showToast({ title: '重命名成功', icon: 'success' })
    }
  },

  showRenameProductTypeModal: function() {
    if (!this.data.form.productType) return
    this.setData({ 
      showRenameProductTypeModal: true, 
      renameProductTypeName: this.data.form.productType 
    })
  },
  
  hideRenameProductTypeModal: function() { 
    this.setData({ 
      showRenameProductTypeModal: false, 
      renameProductTypeName: '' 
    }) 
  },
  
  onRenameProductTypeInput: function(e) { 
    this.setData({ renameProductTypeName: e.detail.value }) 
  },
  
  confirmRenameProductType: function() {
    const oldName = this.data.form.productType
    const newName = (this.data.renameProductTypeName || '').trim()
    if (!newName) return wx.showToast({ title: '请输入新的产品名称', icon: 'none' })
    if (newName === oldName) {
      this.setData({ showRenameProductTypeModal: false })
      return
    }
    
    const typeIndex = app.globalData.productTypes.indexOf(oldName)
    if (typeIndex !== -1) {
      app.globalData.productTypes[typeIndex] = newName
      app.saveProductTypes()
      
      app.globalData.products.forEach(product => {
        if (product.productType === oldName) {
          product.productType = newName
        }
      })
      app.saveProducts()
      
      this.loadPlatformsAndProductTypes()
      const idx = this.data.productTypes.findIndex(p => p === newName)
      this.setData({ 
        productTypeIndex: idx, 
        'form.productType': newName, 
        showRenameProductTypeModal: false,
        renameProductTypeName: ''
      })
      wx.showToast({ title: '重命名成功', icon: 'success' })
    }
  },

  // 增强表单验证
  validateForm: function() {
    const form = this.data.form
    const mode = this.data.productMode
    
    if (!form.platform || !form.platform.trim()) return '请选择平台名称'
    if (!form.productType || !form.productType.trim()) return '请选择产品名称'
    if (!form.amount || isNaN(form.amount)) return '请输入正确的投资金额'
    if (parseFloat(form.amount) <= 0) return '投资金额必须大于0'

    if (mode === 'regular') {
      // 定期产品验证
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
      
      // 验证高收益率大于基础收益率
      if (parseFloat(form.highRate) < parseFloat(form.baseRate)) {
        return '高收益率必须大于基础收益率'
      }
    } else {
      // 活期产品验证
      if (!form.currentStartDate) return '请选择开始时间'
      if (!form.currentRate || isNaN(form.currentRate)) return '请输入正确的当前利率'
      if (parseFloat(form.currentRate) <= 0) return '当前利率必须大于0'
    }

    return ''
  },

  submitForm: function() {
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
      remark: this.data.form.remark || '' // 保存备注
    }

    // 根据产品类型设置不同字段
    if (this.data.productMode === 'regular') {
      // 定期产品
      formData.highRate = parseFloat(this.data.form.highRate)
      formData.baseRate = parseFloat(this.data.form.baseRate)
      formData.startDate = this.data.form.startDate
      formData.endDate = this.data.form.endDate
      formData.rateHistory = [{ rate: parseFloat(this.data.form.highRate), startDate: this.data.form.startDate }]
    } else {
      // 活期产品
      formData.currentRate = parseFloat(this.data.form.currentRate)
      formData.currentStartDate = this.data.form.currentStartDate
      formData.rateHistory = [{ rate: parseFloat(this.data.form.currentRate), startDate: this.data.form.currentStartDate }]
    }

    // 生成唯一ID
    const productId = 'prod_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9)
    formData.id = productId

    // 添加日历提醒（仅定期产品）
    if (formData.enableReminder && this.data.productMode === 'regular') {
      this.addToCalendar(formData)
    }

    let success = false
    let message = ''

    // 确保全局数据存在
    if (!app.globalData.products) {
      app.globalData.products = []
    }

    if (this.data.isEdit) {
      // 编辑模式
      const productIndex = app.globalData.products.findIndex(p => p.id === this.data.editId)
      if (productIndex !== -1) {
        app.globalData.products[productIndex] = formData
        success = true
        message = '更新成功'
      } else {
        success = false
        message = '产品不存在'
      }
    } else {
      // 新增模式
      app.globalData.products.push(formData)
      success = true
      message = '添加成功'
    }

    if (success) {
      // 保存到本地存储
      wx.setStorageSync('products', app.globalData.products)
      
      wx.showToast({ 
        title: message, 
        icon: 'success',
        duration: 1500
      })
      
      setTimeout(() => {
        if (this.data.isEdit) {
          wx.navigateBack()
        } else {
          this.setDefaultDateTime()
          this.setData({
            'form.highRate': '',
            'form.baseRate': '',
            'form.currentRate': '',
            'form.amount': '',
            'form.remark': '',
            'form.enableReminder': true
          })
        }
      }, 1500)
    } else {
      wx.showToast({ 
        title: message, 
        icon: 'none' 
      })
    }
  },

  addToCalendar: function(product) {
    const startDate = new Date(product.endDate.replace(/-/g, '/'))
    const reminderTime = new Date(startDate.getTime() - 60 * 60 * 1000) // 提前1小时提醒
    
    // 根据货币类型选择符号
    let currencySymbol = '¥'
    if (product.currency === 'USD') currencySymbol = '$'
    if (product.currency === 'BTC') currencySymbol = '₿'
    
    // 检查是否支持添加到日历
    if (wx.addPhoneCalendar) {
      wx.addPhoneCalendar({
        title: `[到期提醒] ${product.platform}-${product.productType}`,
        startTime: Math.floor(reminderTime.getTime() / 1000),
        endTime: Math.floor(startDate.getTime() / 1000),
        allDay: false,
        description: `产品到期提醒\n平台：${product.platform}\n产品：${product.productType}\n金额：${currencySymbol}${product.amount}\n收益率：${product.highRate}%`,
        alarm: true,
        success: () => {
          console.log('已添加到系统日历')
          wx.showToast({
            title: '已添加日历提醒',
            icon: 'success'
          })
        },
        fail: (err) => {
          console.warn('添加到日历失败:', err)
        }
      })
    }
  },

  onSortPlatforms: function() {
    const that = this
    wx.showActionSheet({
      itemList: ['按名称 A→Z', '按名称 Z→A'],
      success(res) {
        const idx = res.tapIndex
        const arr = (app.globalData.platforms || []).slice()
        arr.sort((a,b)=> idx===0 ? a.localeCompare(b) : b.localeCompare(a))
        app.globalData.platforms = arr
        app.savePlatforms()
        
        const cur = that.data.form.platform || arr[0] || ''
        const i = arr.findIndex(v => v === cur)
        that.setData({ 
          platforms: arr, 
          platformIndex: i>=0?i:0, 
          'form.platform': arr[i>=0?i:0] || '' 
        })
      }
    })
  },

  onSortProductTypes: function() {
    const that = this
    wx.showActionSheet({
      itemList: ['按名称 A→Z', '按名称 Z→A'],
      success(res) {
        const idx = res.tapIndex
        const arr = (app.globalData.productTypes || []).slice()
        arr.sort((a,b)=> idx===0 ? a.localeCompare(b) : b.localeCompare(a))
        app.globalData.productTypes = arr
        app.saveProductTypes()
        
        const cur = that.data.form.productType || arr[0] || ''
        const i = arr.findIndex(v => v === cur)
        that.setData({ 
          productTypes: arr, 
          productTypeIndex: i>=0?i:0, 
          'form.productType': arr[i>=0?i:0] || '' 
        })
      }
    })
  },

  showDeletePlatformModal: function() {
    if (!this.data.form.platform) return
    this.setData({ showDeletePlatformModal: true })
  },
  
  hideDeletePlatformModal: function() { 
    this.setData({ showDeletePlatformModal: false }) 
  },
  
  confirmDeletePlatform: function() {
    const name = this.data.form.platform
    if (!name) return
    
    const productsUsingPlatform = app.globalData.products.filter(p => p.platform === name)
    if (productsUsingPlatform.length > 0) {
      wx.showModal({
        title: '无法删除',
        content: `该平台下有${productsUsingPlatform.length}个产品，请先删除或转移这些产品`,
        showCancel: false
      })
      this.setData({ showDeletePlatformModal: false })
      return
    }
    
    let list = app.globalData.platforms || []
    list = list.filter(p => p !== name)
    app.globalData.platforms = list
    app.savePlatforms()
    
    const newName = list[0] || ''
    this.setData({
      platforms: list,
      platformIndex: 0,
      'form.platform': newName,
      showDeletePlatformModal: false
    })
    wx.showToast({ title: '已删除', icon: 'success' })
  },

  showDeleteProductTypeModal: function() {
    if (!this.data.form.productType) return
    this.setData({ showDeleteProductTypeModal: true })
  },
  
  hideDeleteProductTypeModal: function() { 
    this.setData({ showDeleteProductTypeModal: false }) 
  },
  
  confirmDeleteProductType: function() {
    const name = this.data.form.productType
    if (!name) return
    
    const productsUsingType = app.globalData.products.filter(p => p.productType === name)
    if (productsUsingType.length > 0) {
      wx.showModal({
        title: '无法删除',
        content: `该产品类型下有${productsUsingType.length}个产品，请先删除或修改这些产品`,
        showCancel: false
      })
      this.setData({ showDeleteProductTypeModal: false })
      return
    }
    
    let list = app.globalData.productTypes || []
    list = list.filter(p => p !== name)
    app.globalData.productTypes = list
    app.saveProductTypes()
    
    const newName = list[0] || ''
    this.setData({
      productTypes: list,
      productTypeIndex: 0,
      'form.productType': newName,
      showDeleteProductTypeModal: false
    })
    wx.showToast({ title: '已删除', icon: 'success' })
  }
})