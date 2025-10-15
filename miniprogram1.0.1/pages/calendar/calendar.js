const app = getApp()

Page({
  data: {
    currentTab: 'calendar',
    currentView: 'daily', // 新增：视图类型 daily/monthly/yearly
    currentYear: 0,
    currentMonth: 0,
    calendarDays: [],
    monthlyStats: [], // 新增：月收益统计
    yearlyStats: [], // 新增：年收益统计
    selectedDate: '',
    selectedDateIncome: 0,
    selectedDateProducts: [],
    platformStats: [],
    productStats: [],
    totalInvestment: 0, // 新增：总投资
    totalIncome: 0 // 新增：总收益
  },

  onLoad: function() {
    const now = new Date()
    this.setData({
      currentYear: now.getFullYear(),
      currentMonth: now.getMonth() + 1
    }, () => {
      this.generateCalendar()
      this.calculateStats()
    })
  },

  onShow: function() {
    this.generateCalendar()
    this.calculateStats()
  },

  switchTab: function(e) {
    const tab = e.currentTarget.dataset.tab
    this.setData({
      currentTab: tab
    })
  },

  // 新增：切换视图类型
  switchView: function(e) {
    const view = e.currentTarget.dataset.view
    this.setData({
      currentView: view
    })
    
    if (view === 'monthly') {
      this.calculateMonthlyStats()
    } else if (view === 'yearly') {
      this.calculateYearlyStats()
    }
  },

  generateCalendar: function() {
    const { currentYear, currentMonth } = this.data
    const firstDay = new Date(currentYear, currentMonth - 1, 1)
    const lastDay = new Date(currentYear, currentMonth, 0)
    const daysInMonth = lastDay.getDate()
    
    const calendarDays = []
    
    const firstDayWeekday = firstDay.getDay()
    for (let i = 0; i < firstDayWeekday; i++) {
      calendarDays.push({
        day: '',
        date: '',
        isCurrentMonth: false,
        hasIncome: false,
        income: 0,
        incomeDetails: [] // 新增：收益详情
      })
    }
    
    for (let day = 1; day <= daysInMonth; day++) {
      const date = `${currentYear}-${currentMonth.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`
      const dayData = this.getDayIncomeData(date)
      
      calendarDays.push({
        day: day,
        date: date,
        isCurrentMonth: true,
        isToday: this.isToday(date),
        hasIncome: dayData.income > 0,
        income: dayData.income,
        incomeDetails: dayData.incomeDetails // 新增：收益详情
      })
    }
    
    const totalCells = 42
    const remainingCells = totalCells - calendarDays.length
    for (let i = 0; i < remainingCells; i++) {
      calendarDays.push({
        day: '',
        date: '',
        isCurrentMonth: false,
        hasIncome: false,
        income: 0,
        incomeDetails: []
      })
    }
    
    this.setData({ calendarDays })
  },

  getDayIncomeData: function(date) {
    const products = app.globalData.products
    let totalIncome = 0
    const dayProducts = []
    const incomeDetails = [] // 新增：按货币分类的收益详情
    
    products.forEach(product => {
      const startDate = product.startDate ? product.startDate.split(' ')[0] : ''
      const endDate = product.endDate ? product.endDate.split(' ')[0] : ''
      const currentStartDate = product.currentStartDate ? product.currentStartDate.split(' ')[0] : ''
      
      let dailyIncome = 0
      let isActive = false
      
      if (product.productMode === 'regular') {
        // 定期产品：在收益期内按高收益率计算
        if (date >= startDate && date <= endDate && product.amount && product.highRate) {
          dailyIncome = (product.amount * product.highRate / 100 / 365)
          isActive = true
        }
      } else {
        // 活期产品：从开始日期起按实际利率计算
        if (date >= currentStartDate && product.amount && product.currentRate) {
          dailyIncome = (product.amount * product.currentRate / 100 / 365)
          isActive = true
        }
      }
      
      if (isActive && dailyIncome > 0) {
        // 修改：根据货币类型使用正确的符号
        let currencySymbol = '¥' // 默认人民币
        if (product.currency === 'USD') currencySymbol = '$'
        if (product.currency === 'BTC') currencySymbol = '₿'
        
        totalIncome += dailyIncome
        
        // 添加到产品列表
        dayProducts.push({
          ...product,
          dailyIncome: dailyIncome.toFixed(2),
          currencySymbol: currencySymbol,
          displayRate: product.productMode === 'regular' ? product.highRate : product.currentRate
        })
        
        // 添加到收益详情（按货币分类）
        const existingDetail = incomeDetails.find(detail => detail.currency === product.currency)
        if (existingDetail) {
          existingDetail.income += dailyIncome
        } else {
          incomeDetails.push({
            currency: product.currency,
            currencySymbol: currencySymbol,
            income: dailyIncome
          })
        }
      }
    })
    
    // 格式化收益详情
    incomeDetails.forEach(detail => {
      detail.income = parseFloat(detail.income.toFixed(2))
    })
    
    return {
      income: parseFloat(totalIncome.toFixed(2)),
      products: dayProducts,
      incomeDetails: incomeDetails // 新增：返回收益详情
    }
  },

  isToday: function(date) {
    const today = new Date()
    const todayStr = `${today.getFullYear()}-${(today.getMonth() + 1).toString().padStart(2, '0')}-${today.getDate().toString().padStart(2, '0')}`
    return date === todayStr
  },

  selectDate: function(e) {
    const date = e.currentTarget.dataset.date
    if (!date) return
    
    const dayData = this.getDayIncomeData(date)
    this.setData({
      selectedDate: date,
      selectedDateIncome: dayData.income,
      selectedDateProducts: dayData.products
    })
  },

  // 新增：计算月收益统计
  calculateMonthlyStats: function() {
    const { currentYear, currentMonth } = this.data
    const monthlyStats = []
    
    // 计算当前月份的每一天收益
    const daysInMonth = new Date(currentYear, currentMonth, 0).getDate()
    let monthTotalIncome = 0
    const monthIncomeDetails = [] // 按货币分类的月收益
    
    for (let day = 1; day <= daysInMonth; day++) {
      const date = `${currentYear}-${currentMonth.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`
      const dayData = this.getDayIncomeData(date)
      
      monthTotalIncome += dayData.income
      
      // 累加各货币收益
      dayData.incomeDetails.forEach(detail => {
        const existingDetail = monthIncomeDetails.find(d => d.currency === detail.currency)
        if (existingDetail) {
          existingDetail.income += detail.income
        } else {
          monthIncomeDetails.push({
            currency: detail.currency,
            currencySymbol: detail.currencySymbol,
            income: detail.income
          })
        }
      })
    }
    
    // 格式化月收益详情
    monthIncomeDetails.forEach(detail => {
      detail.income = parseFloat(detail.income.toFixed(2))
    })
    
    monthlyStats.push({
      year: currentYear,
      month: currentMonth,
      totalIncome: parseFloat(monthTotalIncome.toFixed(2)),
      incomeDetails: monthIncomeDetails
    })
    
    this.setData({ monthlyStats })
  },

  // 新增：计算年收益统计
  calculateYearlyStats: function() {
    const { currentYear } = this.data
    const yearlyStats = []
    
    let yearTotalIncome = 0
    const yearIncomeDetails = [] // 按货币分类的年收益
    
    // 计算全年12个月的收益
    for (let month = 1; month <= 12; month++) {
      let monthIncome = 0
      const daysInMonth = new Date(currentYear, month, 0).getDate()
      
      for (let day = 1; day <= daysInMonth; day++) {
        const date = `${currentYear}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`
        const dayData = this.getDayIncomeData(date)
        monthIncome += dayData.income
        
        // 累加各货币收益
        dayData.incomeDetails.forEach(detail => {
          const existingDetail = yearIncomeDetails.find(d => d.currency === detail.currency)
          if (existingDetail) {
            existingDetail.income += detail.income
          } else {
            yearIncomeDetails.push({
              currency: detail.currency,
              currencySymbol: detail.currencySymbol,
              income: detail.income
            })
          }
        })
      }
      
      yearlyStats.push({
        year: currentYear,
        month: month,
        monthName: `${month}月`,
        totalIncome: parseFloat(monthIncome.toFixed(2)),
        incomeDetails: [] // 月视图不需要显示详情
      })
    }
    
    // 格式化年收益详情
    yearIncomeDetails.forEach(detail => {
      detail.income = parseFloat(detail.income.toFixed(2))
    })
    
    // 添加年总计
    yearlyStats.push({
      year: currentYear,
      month: 0,
      monthName: '年总计',
      totalIncome: parseFloat(yearTotalIncome.toFixed(2)),
      incomeDetails: yearIncomeDetails
    })
    
    this.setData({ yearlyStats })
  },

  calculateStats: function() {
    const products = app.globalData.products
    
    // 新增：计算总投资和总收益
    let totalInvestment = 0
    let totalIncome = 0
    
    // 平台统计
    const platformMap = {}
    products.forEach(product => {
      if (!platformMap[product.platform]) {
        platformMap[product.platform] = {
          platform: product.platform,
          productCount: 0,
          regularCount: 0,
          currentCount: 0,
          totalInvestmentCNY: 0,
          totalInvestmentUSD: 0,
          totalInvestmentBTC: 0,
          actualIncome: 0, // 实际收益（截至今日）
          totalRate: 0
        }
      }
      
      const platform = platformMap[product.platform]
      platform.productCount++
      
      // 统计产品类型数量
      if (product.productMode === 'regular') {
        platform.regularCount++
      } else {
        platform.currentCount++
      }
      
      if (product.amount) {
        // 按货币类型分别统计
        if (product.currency === 'USD') {
          platform.totalInvestmentUSD += parseFloat(product.amount || 0)
          totalInvestment += parseFloat(product.amount || 0)
        } else if (product.currency === 'BTC') {
          platform.totalInvestmentBTC += parseFloat(product.amount || 0)
          totalInvestment += parseFloat(product.amount || 0)
        } else {
          platform.totalInvestmentCNY += parseFloat(product.amount || 0)
          totalInvestment += parseFloat(product.amount || 0)
        }
        
        // 计算实际收益（截至今日）
        const incomes = this.calculateProductIncomes(product)
        platform.actualIncome += incomes.actualIncome
        totalIncome += incomes.actualIncome
      }
      
      // 计算平均收益率
      const rate = product.productMode === 'regular' ? product.highRate : product.currentRate
      platform.totalRate += parseFloat(rate || 0)
    })
    
    const platformStats = Object.values(platformMap).map(platform => ({
      ...platform,
      actualIncome: platform.actualIncome.toFixed(2),
      avgRate: platform.productCount > 0 ? (platform.totalRate / platform.productCount).toFixed(2) : '0.00',
      totalInvestmentCNY: platform.totalInvestmentCNY.toFixed(2),
      totalInvestmentUSD: platform.totalInvestmentUSD.toFixed(2),
      totalInvestmentBTC: platform.totalInvestmentBTC.toFixed(2),
      hasCNY: platform.totalInvestmentCNY > 0,
      hasUSD: platform.totalInvestmentUSD > 0,
      hasBTC: platform.totalInvestmentBTC > 0,
      productTypeText: this.getProductTypeText(platform.regularCount, platform.currentCount),
      productTypeClass: this.getProductTypeClass(platform.regularCount, platform.currentCount)
    }))
    
    // 产品统计 - 新增总投资和总收益
    const productMap = {}
    products.forEach(product => {
      if (!productMap[product.productType]) {
        productMap[product.productType] = {
          productType: product.productType,
          productCount: 0,
          regularCount: 0,
          currentCount: 0,
          platformCount: 0,
          platforms: new Set(),
          totalInvestmentCNY: 0,
          totalInvestmentUSD: 0,
          totalInvestmentBTC: 0,
          actualIncome: 0, // 实际收益（截至今日）
          totalRate: 0
        }
      }
      
      const productStat = productMap[product.productType]
      productStat.productCount++
      productStat.platforms.add(product.platform)
      
      // 统计产品类型数量
      if (product.productMode === 'regular') {
        productStat.regularCount++
      } else {
        productStat.currentCount++
      }
      
      if (product.amount) {
        // 按货币类型分别统计
        if (product.currency === 'USD') {
          productStat.totalInvestmentUSD += parseFloat(product.amount || 0)
        } else if (product.currency === 'BTC') {
          productStat.totalInvestmentBTC += parseFloat(product.amount || 0)
        } else {
          productStat.totalInvestmentCNY += parseFloat(product.amount || 0)
        }
        
        // 计算实际收益（截至今日）
        const incomes = this.calculateProductIncomes(product)
        productStat.actualIncome += incomes.actualIncome
      }
      
      // 计算平均收益率
      const rate = product.productMode === 'regular' ? product.highRate : product.currentRate
      productStat.totalRate += parseFloat(rate || 0)
    })
    
    const productStats = Object.values(productMap).map(product => ({
      ...product,
      platformCount: product.platforms.size,
      actualIncome: product.actualIncome.toFixed(2),
      avgRate: (product.totalRate / product.productCount).toFixed(2),
      totalInvestmentCNY: product.totalInvestmentCNY.toFixed(2),
      totalInvestmentUSD: product.totalInvestmentUSD.toFixed(2),
      totalInvestmentBTC: product.totalInvestmentBTC.toFixed(2),
      hasCNY: product.totalInvestmentCNY > 0,
      hasUSD: product.totalInvestmentUSD > 0,
      hasBTC: product.totalInvestmentBTC > 0,
      productTypeText: this.getProductTypeText(product.regularCount, product.currentCount),
      productTypeClass: this.getProductTypeClass(product.regularCount, product.currentCount)
    }))
    
    this.setData({
      platformStats,
      productStats,
      totalInvestment: parseFloat(totalInvestment.toFixed(2)),
      totalIncome: parseFloat(totalIncome.toFixed(2))
    })
  },

  // 计算产品收益（实际收益）
  calculateProductIncomes: function(product) {
    const today = new Date()
    let actualIncome = 0
    
    if (product.productMode === 'regular') {
      // 定期产品
      const start = new Date(product.startDate.replace(/-/g, '/'))
      const end = new Date(product.endDate.replace(/-/g, '/'))
      const totalDays = Math.max(0, Math.ceil((end - start) / (1000 * 60 * 60 * 24)))
      
      if (totalDays > 0 && product.amount && product.highRate) {
        // 实际收益：已过天数
        const passedDays = Math.max(0, Math.ceil((today - start) / (1000 * 60 * 60 * 24)))
        actualIncome = product.amount * product.highRate / 100 * (Math.min(passedDays, totalDays) / 365)
      }
    } else {
      // 活期产品
      const start = new Date(product.currentStartDate.replace(/-/g, '/'))
      const daysPassed = Math.max(0, Math.ceil((today - start) / (1000 * 60 * 60 * 24)))
      
      if (daysPassed > 0 && product.amount && product.currentRate) {
        // 实际收益：截至今日
        actualIncome = product.amount * product.currentRate / 100 * (daysPassed / 365)
      }
    }
    
    return {
      actualIncome: actualIncome
    }
  },

  // 获取产品类型显示文本
  getProductTypeText: function(regularCount, currentCount) {
    const parts = []
    if (regularCount > 0) parts.push(`${regularCount}定期`)
    if (currentCount > 0) parts.push(`${currentCount}活期`)
    return parts.join(' / ')
  },

  // 获取产品类型样式类
  getProductTypeClass: function(regularCount, currentCount) {
    if (regularCount > 0 && currentCount > 0) {
      return 'both';
    } else if (regularCount > 0) {
      return 'regular';
    } else if (currentCount > 0) {
      return 'current';
    }
    return '';
  }
})