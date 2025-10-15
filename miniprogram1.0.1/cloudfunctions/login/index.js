// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()

  try {
    // 检查用户配置是否存在
    const userProfile = await db.collection('user-profiles')
      .where({
        _openid: wxContext.OPENID
      })
      .get()

    let userCoinId = ''

    // 如果用户配置不存在，创建新的
    if (userProfile.data.length === 0) {
      // 生成"币币"+5位随机数字
      const randomNum = Math.floor(10000 + Math.random() * 90000)
      userCoinId = '币币' + randomNum

      // 创建用户配置记录
      await db.collection('user-profiles').add({
        data: {
          _openid: wxContext.OPENID,
          coinId: userCoinId,
          createdTime: db.serverDate(),
          updatedTime: db.serverDate()
        }
      })
    } else {
      // 使用已有的用户ID
      userCoinId = userProfile.data[0].coinId
    }

    return {
      openid: wxContext.OPENID,
      appid: wxContext.APPID,
      unionid: wxContext.UNIONID,
      coinId: userCoinId
    }

  } catch (error) {
    console.error('云函数执行错误:', error)
    // 如果出错，返回基本信息
    return {
      openid: wxContext.OPENID,
      appid: wxContext.APPID,
      unionid: wxContext.UNIONID,
      coinId: '币币' + Math.floor(10000 + Math.random() * 90000)
    }
  }
}