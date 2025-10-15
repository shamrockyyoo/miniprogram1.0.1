App({
  globalData: {
    userInfo: null,
    openid: null,
    coinId: null, // 新增：存储币币ID
    products: [],
    platforms: ['甲银行', '乙证券'],
    productTypes: ['A产品', 'B产品'],
    env: 'cloud1-2gqvv38wf61b6d7e'
  },
  
  onLaunch: function(options) {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力')
    } else {
      wx.cloud.init({
        env: this.globalData.env,
        traceUser: true
      })
    }
    
    this.loadLocalData()
    
    // 新增：检查是否有共享ID参数
    if (options.query && options.query.shareId) {
      this.handleShareJoin(options.query.shareId);
    }
  },
  
  // 新增：处理共享加入的方法
  handleShareJoin: function(shareId) {
    try {
      // 从本地存储获取共享数据
      const shares = wx.getStorageSync('local_shares') || {};
      const shareData = shares[shareId];
      
      if (!shareData) {
        wx.showToast({
          title: '共享链接不存在',
          icon: 'none'
        });
        return;
      }
      
      // 检查是否过期
      const expiryTime = new Date(shareData.expiryTime);
      if (new Date() > expiryTime) {
        wx.showToast({
          title: '共享链接已过期',
          icon: 'none'
        });
        return;
      }
      
      // 保存到已加入的共享列表
      let joinedShares = wx.getStorageSync('joined_shares') || [];
      const existingIndex = joinedShares.findIndex(share => share.shareId === shareId);
      
      const joinedShare = {
        shareId: shareId,
        ownerName: shareData.ownerName,
        joinTime: new Date().toLocaleDateString(),
        products: shareData.products
      };

      if (existingIndex !== -1) {
        joinedShares[existingIndex] = joinedShare;
      } else {
        joinedShares.push(joinedShare);
      }

      wx.setStorageSync('joined_shares', joinedShares);
      
      // 更新访问次数
      shareData.accessCount += 1;
      shares[shareId] = shareData;
      wx.setStorageSync('local_shares', shares);
      
      wx.showToast({
        title: `已加入${shareData.ownerName}的共享`,
        icon: 'success'
      });
      
    } catch (error) {
      console.error('加入共享失败:', error);
      wx.showToast({
        title: '加入失败',
        icon: 'none'
      });
    }
  },
  
  loadLocalData: function() {
    try {
      // 修改：统一使用 'products' 作为存储键名
      const products = wx.getStorageSync('products') || []
      const platforms = wx.getStorageSync('investmentPlatforms') || ['甲银行', '乙证券']
      const productTypes = wx.getStorageSync('investmentProductTypes') || ['A产品', 'B产品']
      
      if (products) this.globalData.products = products
      if (platforms) this.globalData.platforms = platforms
      if (productTypes) this.globalData.productTypes = productTypes
      
      console.log('本地数据加载成功:', {
        products: this.globalData.products.length,
        platforms: this.globalData.platforms.length,
        productTypes: this.globalData.productTypes.length
      })
    } catch (e) {
      console.error('加载本地数据失败:', e)
    }
  },
  
  saveProducts: function() {
    try {
      // 修改：统一使用 'products' 作为存储键名
      wx.setStorageSync('products', this.globalData.products)
    } catch (e) {
      console.error('保存产品数据失败:', e)
    }
  },
  
  savePlatforms: function() {
    try {
      wx.setStorageSync('investmentPlatforms', this.globalData.platforms)
    } catch (e) {
      console.error('保存平台数据失败:', e)
    }
  },
  
  saveProductTypes: function() {
    try {
      wx.setStorageSync('investmentProductTypes', this.globalData.productTypes)
    } catch (e) {
      console.error('保存产品类型数据失败:', e)
    }
  },
  
  addPlatform: function(platformName) {
    if (!this.globalData.platforms.includes(platformName)) {
      this.globalData.platforms.push(platformName)
      this.savePlatforms()
    }
    return platformName
  },
  
  addProductType: function(productTypeName) {
    if (!this.globalData.productTypes.includes(productTypeName)) {
      this.globalData.productTypes.push(productTypeName)
      this.saveProductTypes()
    }
    return productTypeName
  },
  
  addProduct: function(product) {
    // 修改：生成字符串ID，避免数字ID的问题
    const newId = 'prod_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9)
    
    const newProduct = {
      ...product,
      id: newId,
      createTime: new Date(),
      currency: product.currency || 'CNY',
      productMode: product.productMode || 'regular',
      rateHistory: product.rateHistory || []
    }
    
    this.globalData.products.push(newProduct)
    this.saveProducts()
    
    this.addPlatform(product.platform)
    this.addProductType(product.productType)
    
    return newProduct
  },
  
  updateProduct: function(id, updatedProduct) {
    const index = this.globalData.products.findIndex(p => p.id === id)
    if (index !== -1) {
      this.globalData.products[index] = {
        ...updatedProduct,
        id: id,
        updateTime: new Date(),
        currency: updatedProduct.currency || 'CNY',
        productMode: updatedProduct.productMode || 'regular',
        rateHistory: updatedProduct.rateHistory || []
      }
      this.saveProducts()
      this.addPlatform(updatedProduct.platform)
      this.addProductType(updatedProduct.productType)
      return true
    }
    return false
  },

  // 更新活期产品利率
  updateCurrentRate: function(id, newRate, effectiveDate) {
    const index = this.globalData.products.findIndex(p => p.id === id)
    if (index !== -1) {
      const product = this.globalData.products[index]
      
      // 添加新的利率记录
      if (!product.rateHistory) {
        product.rateHistory = []
      }
      
      product.rateHistory.push({
        rate: parseFloat(newRate),
        startDate: effectiveDate,
        updateTime: new Date()
      })
      
      // 更新当前利率
      product.currentRate = parseFloat(newRate)
      
      this.saveProducts()
      return true
    }
    return false
  },
  
  deleteProduct: function(id) {
    const index = this.globalData.products.findIndex(p => p.id === id)
    if (index !== -1) {
      this.globalData.products.splice(index, 1)
      this.saveProducts()
      return true
    }
    return false
  },

  // 新增：创建共享链接
  createShareLink: async function() {
    try {
      const db = wx.cloud.database()
      const result = await db.collection('shared_calendars').add({
        data: {
          _openid: this.globalData.openid,
          creatorName: this.globalData.coinId || '币币用户',
          createdTime: new Date(),
          joinedUsers: [this.globalData.openid], // 创建者自动加入
          products: this.globalData.products // 共享所有产品数据
        }
      })
      
      // 生成小程序页面路径
      const sharePath = `/pages/index/index?shareId=${result._id}`
      return sharePath
    } catch (error) {
      console.error('创建共享链接失败:', error)
      throw error
    }
  },

  // 新增：加入共享日历
  joinSharedCalendar: async function(shareId) {
    try {
      const db = wx.cloud.database()
      const _ = db.command
      
      // 更新共享日历，添加当前用户
      await db.collection('shared_calendars').doc(shareId).update({
        data: {
          joinedUsers: _.push(this.globalData.openid)
        }
      })
      
      // 获取共享的产品数据
      const sharedData = await db.collection('shared_calendars').doc(shareId).get()
      return sharedData.data.products
    } catch (error) {
      console.error('加入共享日历失败:', error)
      throw error
    }
  }
})