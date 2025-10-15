Component({
  properties: {
    showShareModal: {
      type: Boolean,
      value: false
    },
    userInfo: {
      type: Object,
      value: {}
    }
  },

  data: {
    expiryOptions: ['1天', '7天', '30天', '永久'],
    expiryIndex: 1, // 默认7天
    shareLink: '',
    expiryTime: '',
    accessCount: 0,
    joinedShares: []
  },

  methods: {
    // 阻止事件冒泡
    stopPropagation() {
      return;
    },

    // 隐藏模态框
    hideModal() {
      this.setData({
        showShareModal: false
      });
      this.triggerEvent('close');
    },

    // 有效期选择变化
    onExpiryChange(e) {
      this.setData({
        expiryIndex: e.detail.value
      });
    },

    // 生成共享链接
    async generateShareLink() {
      const app = getApp();
      const { expiryIndex } = this.data;
      const expiryDays = [1, 7, 30, 36500][expiryIndex];

      wx.showLoading({
        title: '生成中...',
      });

      try {
        // 生成8位共享ID
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let shareId = '';
        for (let i = 0; i < 8; i++) {
          shareId += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        
        // 计算过期时间
        const expiryTime = new Date();
        expiryTime.setDate(expiryTime.getDate() + expiryDays);
        
        // 使用本地存储保存共享数据
        const shareData = {
          shareId: shareId,
          ownerName: this.data.userInfo.nickName || '币币用户',
          createTime: new Date().toISOString(),
          expiryTime: expiryTime.toISOString(),
          accessCount: 0,
          isActive: true,
          products: app.globalData.products || []
        };
        
        // 保存到本地存储
        let shares = wx.getStorageSync('local_shares') || {};
        shares[shareId] = shareData;
        wx.setStorageSync('local_shares', shares);
        
        const shareLink = `pages/index/index?shareId=${shareId}`;
        
        wx.hideLoading();

        this.setData({
          shareLink: shareLink,
          expiryTime: expiryTime.toLocaleDateString(),
          accessCount: 0
        });

        wx.showToast({
          title: '共享链接已生成',
          icon: 'success'
        });
        
      } catch (error) {
        wx.hideLoading();
        console.error('生成共享链接失败:', error);
        wx.showToast({
          title: '生成失败，请重试',
          icon: 'none'
        });
      }
    },

    // 复制链接
    copyLink() {
      wx.setClipboardData({
        data: this.data.shareLink,
        success: () => {
          wx.showToast({
            title: '链接已复制',
            icon: 'success'
          });
        }
      });
    },

    // 分享给朋友
    shareToFriend() {
      wx.shareAppMessage({
        title: '查看我的投资产品数据',
        path: this.data.shareLink,
        imageUrl: '/images/share-cover.png'
      });
    },

    // 撤销共享链接
    async revokeShareLink() {
      try {
        if (this.data.shareLink) {
          // 从链接中提取shareId
          const shareId = this.data.shareLink.split('shareId=')[1];
          let shares = wx.getStorageSync('local_shares') || {};
          delete shares[shareId];
          wx.setStorageSync('local_shares', shares);
          
          this.setData({
            shareLink: '',
            expiryTime: '',
            accessCount: 0
          });
          
          wx.showToast({
            title: '共享已撤销',
            icon: 'success'
          });
        }
      } catch (error) {
        console.error('撤销共享失败:', error);
        wx.showToast({
          title: '撤销失败，请重试',
          icon: 'none'
        });
      }
    },

    // 退出共享
    async leaveShare(e) {
      const shareId = e.currentTarget.dataset.shareid;
      
      try {
        // 从本地存储中移除
        let joinedShares = wx.getStorageSync('joined_shares') || [];
        joinedShares = joinedShares.filter(share => share.shareId !== shareId);
        wx.setStorageSync('joined_shares', joinedShares);
        
        // 更新显示
        this.setData({
          joinedShares: joinedShares
        });
        
        wx.showToast({
          title: '已退出共享',
          icon: 'success'
        });
        
      } catch (error) {
        console.error('退出共享失败:', error);
        wx.showToast({
          title: '退出失败，请重试',
          icon: 'none'
        });
      }
    },

    // 加载已加入的共享
    loadJoinedShares() {
      try {
        const joinedShares = wx.getStorageSync('joined_shares') || [];
        this.setData({
          joinedShares: joinedShares
        });
      } catch (error) {
        console.error('加载共享数据失败:', error);
      }
    }
  },

  observers: {
    'showShareModal': function(show) {
      if (show) {
        this.loadJoinedShares();
        // 重置表单状态
        if (!this.data.shareLink) {
          this.setData({
            expiryIndex: 1,
            expiryTime: '',
            accessCount: 0
          });
        }
      }
    }
  },

  lifetimes: {
    attached() {
      this.loadJoinedShares();
    }
  }
});