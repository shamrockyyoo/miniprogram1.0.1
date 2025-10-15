Page({
  data: {
    isLoading: true,
    product: null,
    newRate: '',
    showDatePicker: false,
    effectiveDate: '',
    effectiveTime: '',
    productId: ''
  },

  onLoad: function(options) {
    if (options.id) {
      this.setData({
        productId: options.id
      });
      this.loadProductData(options.id);
    } else {
      wx.showToast({
        title: '产品ID不存在',
        icon: 'error',
        duration: 2000
      });
      setTimeout(() => {
        wx.navigateBack();
      }, 2000);
    }
  },

  loadProductData: function(productId) {
    const app = getApp();
    
    // 修改：确保从本地存储加载最新数据
    let products = app.globalData.products || [];
    if (products.length === 0) {
      products = wx.getStorageSync('products') || [];
      app.globalData.products = products;
    }
    
    console.log('查找产品，ID:', productId, '所有产品:', products);
    
    const product = products.find(p => p.id === productId);
    
    if (product) {
      console.log('找到产品:', product);
      // 修改：确保利率历史记录正确初始化
      if (!product.rateHistory || product.rateHistory.length === 0) {
        product.rateHistory = [{
          rate: product.currentRate,
          date: product.createDate || this.getCurrentDate(),
          time: '00:00',
          timestamp: product.createTime || Date.now(),
          isInitial: true
        }];
      }
      
      this.setData({
        product: product,
        isLoading: false
      });
    } else {
      console.log('未找到产品，可用ID:', products.map(p => p.id));
      wx.showToast({
        title: '产品不存在',
        icon: 'error'
      });
      setTimeout(() => {
        wx.navigateBack();
      }, 2000);
    }
  },

  onNewRateInput: function(e) {
    let value = e.detail.value;
    // 修改：允许输入小数点和数字
    value = value.replace(/[^\d.]/g, '');
    // 确保只有一个小数点
    const parts = value.split('.');
    if (parts.length > 2) {
      value = parts[0] + '.' + parts.slice(1).join('');
    }
    // 限制小数位数为2位
    if (parts.length === 2 && parts[1].length > 2) {
      value = parts[0] + '.' + parts[1].substring(0, 2);
    }
    this.setData({
      newRate: value
    });
  },

  useCurrentDate: function() {
    this.setData({
      showDatePicker: false,
      effectiveDate: '',
      effectiveTime: ''
    });
  },

  toggleDatePicker: function() {
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toTimeString().slice(0, 5);
    
    this.setData({
      showDatePicker: true,
      effectiveDate: this.data.effectiveDate || dateStr,
      effectiveTime: this.data.effectiveTime || timeStr
    });
  },

  onEffectiveDateChange: function(e) {
    this.setData({
      effectiveDate: e.detail.value
    });
  },

  onEffectiveTimeChange: function(e) {
    this.setData({
      effectiveTime: e.detail.value
    });
  },

  viewRateHistory: function() {
    if (this.data.product.rateHistory && this.data.product.rateHistory.length > 0) {
      wx.showModal({
        title: '利率历史记录',
        content: this.formatRateHistory(),
        showCancel: false,
        confirmText: '知道了'
      });
    }
  },

  formatRateHistory: function() {
    if (!this.data.product.rateHistory) return '暂无历史记录';
    
    // 修改：修复undefined显示问题
    return this.data.product.rateHistory
      .map((record, index) => {
        // 修改：如果是第一个记录且没有日期，显示创建日期
        let dateTime;
        if (index === 0 && (!record.date || record.date === 'undefined')) {
          dateTime = this.data.product.createDate ? this.data.product.createDate + ' ' + (record.time || '00:00') : '创建日期';
        } else {
          dateTime = `${record.date || '创建日期'} ${record.time || '00:00'}`;
        }
        
        const rateText = `${record.rate}%`;
        return `${dateTime}：${rateText}`;
      })
      .join('\n');
  },

  getCurrentDate: function() {
    const now = new Date();
    return now.toISOString().split('T')[0];
  },

  submitRateChange: function() {
    const { newRate, product } = this.data;
    
    if (!newRate) {
      wx.showToast({
        title: '请输入新利率',
        icon: 'none'
      });
      return;
    }

    const newRateNum = parseFloat(newRate);
    if (isNaN(newRateNum)) {
      wx.showToast({
        title: '请输入有效的利率',
        icon: 'none'
      });
      return;
    }

    if (newRateNum === parseFloat(product.currentRate)) {
      wx.showToast({
        title: '新利率与当前利率相同',
        icon: 'none'
      });
      return;
    }

    wx.showModal({
      title: '确认修改',
      content: `确定将利率从 ${product.currentRate}% 修改为 ${newRate}% 吗？`,
      success: (res) => {
        if (res.confirm) {
          this.saveRateChange();
        }
      }
    });
  },

  saveRateChange: function() {
    const { newRate, product, showDatePicker, effectiveDate, effectiveTime } = this.data;
    const app = getApp();
    
    const updatedProduct = {
      ...product,
      currentRate: parseFloat(newRate),
      rateHistory: product.rateHistory || []
    };

    const now = new Date();
    const historyRecord = {
      rate: parseFloat(newRate),
      date: showDatePicker ? effectiveDate : now.toISOString().split('T')[0],
      time: showDatePicker ? effectiveTime : now.toTimeString().slice(0, 5),
      timestamp: now.getTime()
    };

    // 修改：确保第一个记录有正确的日期
    if (updatedProduct.rateHistory.length > 0) {
      const firstRecord = updatedProduct.rateHistory[0];
      if (!firstRecord.date || firstRecord.date === 'undefined') {
        firstRecord.date = product.createDate || this.getCurrentDate();
        firstRecord.time = firstRecord.time || '00:00';
      }
    }

    updatedProduct.rateHistory.unshift(historyRecord);

    let products = app.globalData.products || [];
    const productIndex = products.findIndex(p => p.id === product.id);
    if (productIndex !== -1) {
      products[productIndex] = updatedProduct;
      app.globalData.products = products;
      
      // 修改：保存到本地存储
      wx.setStorageSync('products', products);
      
      // 修改：更新云数据库
      this.updateCloudData(products);
    }

    wx.showToast({
      title: '修改成功',
      icon: 'success',
      duration: 2000,
      success: () => {
        setTimeout(() => {
          const pages = getCurrentPages();
          const prevPage = pages[pages.length - 2];
          if (prevPage && prevPage.updateProductList) {
            prevPage.updateProductList();
          }
          wx.navigateBack();
        }, 2000);
      }
    });
  },

  updateCloudData: function(products) {
    const app = getApp();
    if (app.globalData.userInfo && app.globalData.userInfo.openid) {
      const db = wx.cloud.database();
      db.collection('user_products').where({
        _openid: app.globalData.userInfo.openid
      }).update({
        data: {
          products: products,
          updateTime: new Date()
        },
        success: (res) => {
          console.log('云数据更新成功', res);
        },
        fail: (err) => {
          console.error('云数据更新失败', err);
        }
      });
    }
  },

  navigateBack: function() {
    wx.navigateBack();
  }
});