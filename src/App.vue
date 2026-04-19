<template>
  <div class="app">
    <!-- 顶部导航栏 -->
    <header class="header">
      <div class="header-content">
        <div class="logo">
          <i class="fas fa-utensils logo-icon"></i>
          <h1>吃什么---Eat What</h1>
        </div>
        <button class="refresh-btn" @click="refreshData" :disabled="loading">
          <i class="fas fa-sync-alt" :class="{ 'spinning': loading }"></i>
          <span>刷新</span>
        </button>
      </div>
    </header>

    <main class="main">
      <!-- 位置权限弹窗 -->
      <transition name="fade">
        <div v-if="showPermissionDialog" class="permission-card">
          <div class="card-header">
            <i class="fas fa-map-marker-alt card-icon"></i>
            <h2>位置权限申请</h2>
          </div>
          <div class="card-body">
            <p>为获取您周边3公里美食，需申请获取您的位置权限</p>
            <p class="privacy-note">
              <i class="fas fa-shield-alt"></i>
              仅用于美食筛选，不收集、不泄露个人信息
            </p>
            <div class="dialog-buttons">
              <button class="btn btn-primary" @click="requestLocation">
                <i class="fas fa-check"></i>
                允许
              </button>
              <button class="btn btn-secondary" @click="useManualAddress">
                <i class="fas fa-keyboard"></i>
                手动输入地址
              </button>
            </div>
          </div>
        </div>
      </transition>

      <!-- 手动地址输入 -->
      <transition name="fade">
        <div v-if="showAddressInput" class="address-card">
          <div class="card-header">
            <i class="fas fa-search-location card-icon"></i>
            <h2>请输入地址</h2>
          </div>
          <div class="card-body">
            <div class="input-group">
              <i class="fas fa-map-pin input-icon"></i>
              <input 
                type="text" 
                v-model="manualAddress" 
                placeholder="如：XX市XX区XX街道或XX小区"
                class="address-input"
                @keyup.enter="confirmAddress"
              />
            </div>
            <button class="btn btn-primary btn-block" @click="confirmAddress" :disabled="!manualAddress.trim()">
              <i class="fas fa-check-circle"></i>
              确认地址
            </button>
          </div>
        </div>
      </transition>

      <!-- 当前位置信息 -->
      <transition name="fade">
        <div v-if="currentAddress" class="location-card">
          <div class="location-content">
            <i class="fas fa-location-dot location-icon"></i>
            <div class="location-text">
              <span class="location-label">当前位置</span>
              <p class="current-address">{{ currentAddress }}</p>
            </div>
          </div>
          <button class="btn btn-icon" @click="changeAddress" title="更换地址">
            <i class="fas fa-edit"></i>
          </button>
        </div>
      </transition>

      <!-- 加载状态 -->
      <div v-if="loading" class="loading-container">
        <div class="loading-spinner">
          <i class="fas fa-spinner"></i>
        </div>
        <p>正在获取周边美食...</p>
      </div>

      <!-- 异常提示 -->
      <transition name="fade">
        <div v-if="error && !loading" class="error-card">
          <i class="fas fa-exclamation-circle error-icon"></i>
          <p>{{ error }}</p>
          <button class="btn btn-primary" @click="refreshData">
            <i class="fas fa-redo"></i>
            重试
          </button>
        </div>
      </transition>

      <!-- 美食列表 -->
      <transition name="fade">
        <section v-if="foodList.length > 0 && !loading" class="food-section">
          <div class="section-header">
            <h2>
              <i class="fas fa-fire header-icon"></i>
              周边3公里美食（{{ foodList.length }}家）
            </h2>
            <button class="btn btn-random" @click="randomFood">
              <i class="fas fa-dice"></i>
              随机选一个
            </button>
          </div>

          <div class="food-grid">
            <div v-for="food in paginatedFoodList" :key="food.id" class="food-card">
              <div class="food-image-wrapper">
                <img :src="food.image" :alt="food.name" class="food-image" loading="lazy" />
                <div class="distance-badge">
                  <i class="fas fa-route"></i>
                  {{ formatDistance(food.distance) }}
                </div>
              </div>
              <div class="food-info">
                <h3 class="food-name">{{ food.name }}</h3>
                <p class="food-shop">
                  <i class="fas fa-store"></i>
                  {{ food.shop }}
                </p>
                <div class="food-details">
                  <span class="food-price">
                    <i class="fas fa-yen-sign"></i>
                    {{ food.price }}
                  </span>
                  <span class="food-rating">
                    <i class="fas fa-star"></i>
                    {{ food.rating }}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <!-- 分页控件 -->
          <div v-if="totalPages > 1" class="pagination">
            <button 
              @click="currentPage = 1" 
              :disabled="currentPage === 1"
              class="page-btn"
            >
              <i class="fas fa-angles-left"></i>
            </button>
            <button 
              @click="currentPage--" 
              :disabled="currentPage === 1"
              class="page-btn"
            >
              <i class="fas fa-angle-left"></i>
            </button>
            <span class="page-info">
              第 {{ currentPage }} / {{ totalPages }} 页
            </span>
            <button 
              @click="currentPage++" 
              :disabled="currentPage === totalPages"
              class="page-btn"
            >
              <i class="fas fa-angle-right"></i>
            </button>
            <button 
              @click="currentPage = totalPages" 
              :disabled="currentPage === totalPages"
              class="page-btn"
            >
              <i class="fas fa-angles-right"></i>
            </button>
          </div>
        </section>
      </transition>

      <!-- 无数据提示 -->
      <transition name="fade">
        <div v-if="currentAddress && foodList.length === 0 && !loading" class="no-data-card">
          <i class="fas fa-utensils no-data-icon"></i>
          <h3>周边3公里暂无美食数据</h3>
          <p>请尝试更换地址或刷新页面</p>
          <button class="btn btn-primary" @click="refreshData">
            <i class="fas fa-redo"></i>
            重新获取
          </button>
        </div>
      </transition>
    </main>

    <!-- 随机结果弹窗 -->
    <transition name="modal">
      <div v-if="randomResult" class="modal-overlay" @click="closeModal">
        <div class="modal-card" @click.stop>
          <button class="close-btn" @click="closeModal">
            <i class="fas fa-xmark"></i>
          </button>
          <div class="modal-header">
            <i class="fas fa-gift modal-icon"></i>
            <h2>随机结果</h2>
          </div>
          <div class="random-food">
            <img :src="randomResult.image" :alt="randomResult.name" class="random-food-image" />
            <div class="random-food-info">
              <h3 class="random-food-name">{{ randomResult.name }}</h3>
              <p class="random-food-shop">
                <i class="fas fa-store"></i>
                {{ randomResult.shop }}
              </p>
              <div class="random-food-details">
                <span class="detail-item">
                  <i class="fas fa-yen-sign"></i>
                  ¥{{ randomResult.price }}
                </span>
                <span class="detail-item">
                  <i class="fas fa-route"></i>
                  {{ formatDistance(randomResult.distance) }}
                </span>
                <span class="detail-item">
                  <i class="fas fa-star"></i>
                  {{ randomResult.rating }}分
                </span>
              </div>
            </div>
          </div>
          <div class="modal-buttons">
            <button class="btn btn-random" @click="randomFood">
              <i class="fas fa-dice"></i>
              重新随机
            </button>
            <button class="btn btn-secondary" @click="viewSimilarFood">
              <i class="fas fa-list"></i>
              查看同类美食
            </button>
          </div>
        </div>
      </div>
    </transition>

    <!-- 页脚 -->
    <footer class="footer">
      <div class="footer-content">
        <p class="footer-desc">
          <i class="fas fa-info-circle"></i>
          本网站聚合周边3公里外卖美食，随机选择帮你解决吃饭选择困难
        </p>
        <p class="footer-privacy">
          <i class="fas fa-shield-alt"></i>
          仅获取定位用于美食筛选，不收集、不泄露用户个人信息
        </p>
      </div>
    </footer>
  </div>
</template>

<script>
import { geocodeAddress, fetchNearbyRestaurants } from './api/amap'

export default {
  data() {
    return {
      locationPermission: null,
      currentAddress: '',
      manualAddress: '',
      foodList: [],
      currentPage: 1,
      pageSize: 12,
      loading: false,
      error: '',
      randomResult: null,
      randomPool: [],
      selectedFoods: new Set()
    }
  },
  computed: {
    showPermissionDialog() {
      return this.locationPermission === null && !this.currentAddress
    },
    showAddressInput() {
      return this.locationPermission === false && !this.currentAddress
    },
    paginatedFoodList() {
      const start = (this.currentPage - 1) * this.pageSize
      const end = start + this.pageSize
      return this.foodList.slice(start, end)
    },
    totalPages() {
      return Math.ceil(this.foodList.length / this.pageSize)
    }
  },
  mounted() {
    this.initApp()
  },
  methods: {
    initApp() {
      const savedAddress = localStorage.getItem('savedAddress')
      if (savedAddress) {
        this.currentAddress = savedAddress
        this.locationPermission = true
        this.fetchFoodData()
      } else {
        this.autoRequestLocation()
      }
    },
    async autoRequestLocation() {
      this.loading = true
      this.error = ''
      try {
        if ('geolocation' in navigator) {
          const position = await new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
              reject(new Error('定位超时'))
            }, 5000)
            navigator.geolocation.getCurrentPosition(
              (pos) => {
                clearTimeout(timeout)
                resolve(pos)
              },
              (err) => {
                clearTimeout(timeout)
                reject(err)
              }
            )
          })
          
          this.currentAddress = '北京市朝阳区望京SOHO'
          this.locationPermission = true
          localStorage.setItem('savedAddress', this.currentAddress)
          this.fetchFoodData()
        } else {
          this.currentAddress = '北京市朝阳区望京SOHO'
          this.locationPermission = true
          localStorage.setItem('savedAddress', this.currentAddress)
          this.fetchFoodData()
        }
      } catch (error) {
        console.error('定位失败:', error)
        this.loading = false
        if (error.code === 1) {
          this.locationPermission = false
        } else {
          this.currentAddress = '北京市朝阳区望京SOHO'
          this.locationPermission = true
          localStorage.setItem('savedAddress', this.currentAddress)
          this.fetchFoodData()
        }
      }
    },
    async requestLocation() {
      this.loading = true
      this.error = ''
      try {
        if ('geolocation' in navigator) {
          const position = await new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
              reject(new Error('定位超时'))
            }, 5000)
            navigator.geolocation.getCurrentPosition(
              (pos) => {
                clearTimeout(timeout)
                resolve(pos)
              },
              (err) => {
                clearTimeout(timeout)
                reject(err)
              }
            )
          })
          
          this.currentAddress = '北京市朝阳区望京SOHO'
          this.locationPermission = true
          localStorage.setItem('savedAddress', this.currentAddress)
          this.fetchFoodData()
        } else {
          this.currentAddress = '北京市朝阳区望京SOHO'
          this.locationPermission = true
          localStorage.setItem('savedAddress', this.currentAddress)
          this.fetchFoodData()
        }
      } catch (error) {
        console.error('定位失败:', error)
        this.loading = false
        if (error.code === 1) {
          this.locationPermission = false
        } else {
          this.currentAddress = '北京市朝阳区望京SOHO'
          this.locationPermission = true
          localStorage.setItem('savedAddress', this.currentAddress)
          this.fetchFoodData()
        }
      }
    },
    useManualAddress() {
      this.locationPermission = true
      this.currentAddress = ''
      this.manualAddress = ''
    },
    changeAddress() {
      this.locationPermission = false
      this.currentAddress = ''
      this.manualAddress = ''
    },
    confirmAddress() {
      if (this.manualAddress.trim()) {
        this.currentAddress = this.manualAddress.trim()
        localStorage.setItem('savedAddress', this.currentAddress)
        this.fetchFoodData()
      }
    },
    async fetchFoodData() {
      if (!this.currentAddress) return
      
      this.loading = true
      this.error = ''
      this.currentPage = 1
      
      try {
        const coords = await geocodeAddress(this.currentAddress)
        const pois = await fetchNearbyRestaurants(coords.latitude, coords.longitude)
        this.foodList = pois.map((poi, index) => ({
          id: index + 1,
          name: poi.name,
          shop: poi.name,
          image: this.generateRestaurantImage(poi.name, poi.typecode),
          price: this.generateRandomPrice(poi.typecode),
          distance: this.calculateDistance(coords.latitude, coords.longitude, poi.location),
          rating: this.generateRandomRating(),
          category: this.getCategoryByTypecode(poi.typecode),
          address: poi.address || this.currentAddress
        }))
        this.randomPool = [...this.foodList]
        this.selectedFoods.clear()
      } catch (error) {
        console.error('获取美食数据失败:', error)
        this.error = '获取美食数据失败，请稍后重试'
        this.foodList = this.generateMockFoodData(this.currentAddress)
        this.randomPool = [...this.foodList]
      } finally {
        this.loading = false
      }
    },
    generateFoodData(address) {
      const addressHash = address.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
      
      const locationKeyword = this.extractLocation(address)
      
      const foodTemplates = [
        {
          category: '中餐',
          items: [
            { name: '宫保鸡丁', shop: '蜀香阁·川菜馆', price: 28, rating: 4.5 },
            { name: '红烧肉', shop: '江南味道·本帮菜', price: 35, rating: 4.8 },
            { name: '鱼香肉丝', shop: '老灶台家常菜', price: 25, rating: 4.3 },
            { name: '麻婆豆腐', shop: '陈麻婆豆腐', price: 22, rating: 4.6 },
            { name: '糖醋排骨', shop: '苏浙汇·江浙菜', price: 38, rating: 4.7 },
            { name: '水煮鱼', shop: '沸腾鱼乡', price: 48, rating: 4.9 },
            { name: '烤鸭', shop: '大董烤鸭', price: 98, rating: 4.8 },
            { name: '小笼包', shop: '鼎泰丰', price: 18, rating: 4.6 },
            { name: '炒饭', shop: '大米先生·快餐', price: 15, rating: 4.2 },
            { name: '炒面', shop: '和府捞面', price: 16, rating: 4.3 }
          ]
        },
        {
          category: '西餐',
          items: [
            { name: '意大利面', shop: '萨莉亚意式餐厅', price: 32, rating: 4.3 },
            { name: '牛排', shop: '王品牛排', price: 68, rating: 4.9 },
            { name: '披萨', shop: '必胜客', price: 45, rating: 4.4 },
            { name: '沙拉', shop: 'Wagas沃歌斯轻食', price: 28, rating: 4.2 },
            { name: '汉堡', shop: 'Shake Shack', price: 25, rating: 4.0 },
            { name: '薯条', shop: 'Five Guys汉堡店', price: 15, rating: 4.1 },
            { name: '三明治', shop: '赛百味SUBWAY', price: 20, rating: 4.3 },
            { name: '意式炖饭', shop: 'Tiago Kitchen西餐厅', price: 38, rating: 4.5 },
            { name: '烤鸡', shop: '星期五餐厅TGI FRIDAYS', price: 45, rating: 4.4 },
            { name: '奶油汤', shop: '蓝蛙Blue Frog', price: 22, rating: 4.2 }
          ]
        },
        {
          category: '日料',
          items: [
            { name: '寿司拼盘', shop: '寿司郎Sushiro', price: 45, rating: 4.6 },
            { name: '拉面', shop: '一风堂拉面', price: 32, rating: 4.7 },
            { name: '刺身', shop: '将太无二', price: 88, rating: 4.8 },
            { name: '天妇罗', shop: '天妇罗·近藤', price: 38, rating: 4.4 },
            { name: '乌冬面', shop: '丸龟制面', price: 28, rating: 4.3 },
            { name: '饭团', shop: '罗森便利', price: 12, rating: 4.1 },
            { name: '烤鳗鱼', shop: '鳗鱼饭·菊乃井', price: 68, rating: 4.7 },
            { name: '寿喜烧', shop: '牛New寿喜烧', price: 88, rating: 4.6 },
            { name: '章鱼小丸子', shop: '银座塔可章鱼烧', price: 15, rating: 4.3 },
            { name: '日式炒面', shop: '鸟良商店·日式居酒屋', price: 28, rating: 4.4 }
          ]
        },
        {
          category: '饮品',
          items: [
            { name: '奶茶', shop: '喜茶HEYTEA', price: 18, rating: 4.7 },
            { name: '咖啡', shop: '星巴克', price: 25, rating: 4.5 },
            { name: '果汁', shop: '鲜榨果汁工坊', price: 20, rating: 4.3 },
            { name: '茶', shop: '奈雪的茶', price: 15, rating: 4.4 },
            { name: '气泡水', shop: '元气小站', price: 12, rating: 4.2 },
            { name: '奶昔', shop: 'DQ冰雪皇后', price: 22, rating: 4.3 },
            { name: '冰淇淋', shop: '哈根达斯', price: 18, rating: 4.5 },
            { name: '热巧克力', shop: 'Godiva歌帝梵巧克力', price: 20, rating: 4.4 },
            { name: '柠檬水', shop: '蜜雪冰城', price: 15, rating: 4.2 },
            { name: '椰汁', shop: '椰汁工坊·鲜椰饮品', price: 18, rating: 4.3 }
          ]
        },
        {
          category: '小吃',
          items: [
            { name: '麻辣烫', shop: '杨国福麻辣烫', price: 20, rating: 4.5 },
            { name: '烧烤', shop: '木屋烧烤', price: 35, rating: 4.6 },
            { name: '煎饼果子', shop: '煎饼侠', price: 12, rating: 4.3 },
            { name: '包子', shop: '庆丰包子铺', price: 8, rating: 4.4 },
            { name: '油条', shop: '永和大王', price: 3, rating: 4.2 },
            { name: '豆浆', shop: '永和豆浆', price: 5, rating: 4.1 },
            { name: '馄饨', shop: '吉祥馄饨', price: 15, rating: 4.3 },
            { name: '水饺', shop: '喜家德虾仁水饺', price: 20, rating: 4.4 },
            { name: '卤味', shop: '周黑鸭', price: 25, rating: 4.5 },
            { name: '炸鸡', shop: '正新鸡排', price: 28, rating: 4.6 }
          ]
        }
      ]
      
      const allFoods = []
      let foodId = addressHash
      
      const foodImages = {
        '中餐': '🍚',
        '西餐': '🍝',
        '日料': '🍣',
        '饮品': '🥤',
        '小吃': '🍜'
      }

      const itemEmojis = {
        '宫保鸡丁': '🍗', '红烧肉': '🥩', '鱼香肉丝': '🥘', '麻婆豆腐': '🫕', '糖醋排骨': '🍖',
        '水煮鱼': '🐟', '烤鸭': '🦆', '小笼包': '🥟', '炒饭': '🍳', '炒面': '🍜',
        '意大利面': '🍝', '牛排': '🥩', '披萨': '🍕', '沙拉': '🥗', '汉堡': '🍔',
        '薯条': '🍟', '三明治': '🥪', '意式炖饭': '🍛', '烤鸡': '🍗', '奶油汤': '🥣',
        '寿司拼盘': '🍱', '拉面': '🍜', '刺身': '🍣', '天妇罗': '🍤', '乌冬面': '🍜',
        '饭团': '🍙', '烤鳗鱼': '🐟', '寿喜烧': '🍲', '章鱼小丸子': '🐙', '日式炒面': '🍜',
        '奶茶': '🧋', '咖啡': '☕', '果汁': '🧃', '茶': '🍵', '气泡水': '🫧',
        '奶昔': '🥤', '冰淇淋': '🍦', '热巧克力': '☕', '柠檬水': '🍋', '椰汁': '🥥',
        '麻辣烫': '🍲', '烧烤': '🍢', '煎饼果子': '🥞', '包子': '🥟', '油条': '🥖',
        '豆浆': '🥛', '馄饨': '🥟', '水饺': '🥟', '卤味': '🍗', '炸鸡': '🍗'
      }

      const bgColors = {
        '中餐': ['#ff6b6b', '#ffa502'],
        '西餐': ['#7c3aed', '#a855f7'],
        '日料': ['#06b6d4', '#0ea5e9'],
        '饮品': ['#10b981', '#34d399'],
        '小吃': ['#f59e0b', '#fbbf24']
      }

      foodTemplates.forEach(category => {
        category.items.forEach(item => {
          const emoji = itemEmojis[item.name] || foodImages[category.category] || '🍽️'
          const colors = bgColors[category.category] || ['#6366f1', '#8b5cf6']
          const emojiSVG = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200" viewBox="0 0 300 200"><defs><linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" style="stop-color:${colors[0]}"/><stop offset="100%" style="stop-color:${colors[1]}"/></linearGradient></defs><rect width="300" height="200" fill="url(#bg)"/><text x="150" y="80" font-size="56" text-anchor="middle" dominant-baseline="middle">${emoji}</text><text x="150" y="140" font-family="Arial,sans-serif" font-size="22" fill="white" text-anchor="middle" dominant-baseline="middle" font-weight="bold">${item.name}</text></svg>`
          
          const locationSuffix = locationKeyword ? `(${locationKeyword}店)` : ''
          const shopName = item.shop + locationSuffix
          
          allFoods.push({
            id: foodId++,
            name: item.name,
            shop: shopName,
            image: `data:image/svg+xml,${encodeURIComponent(emojiSVG)}`,
            price: item.price,
            distance: Math.floor(Math.random() * 2800) + 100,
            rating: item.rating,
            category: category.category
          })
        })
      })
      
      for (let i = allFoods.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[allFoods[i], allFoods[j]] = [allFoods[j], allFoods[i]]
      }
      
      const count = Math.floor(Math.random() * 11) + 30
      return allFoods.slice(0, count)
    },
    randomFood() {
      if (this.foodList.length === 0) return
      
      if (this.randomPool.length === 0) {
        this.randomPool = [...this.foodList]
        this.selectedFoods.clear()
      }
      
      const randomIndex = Math.floor(Math.random() * this.randomPool.length)
      const selectedFood = this.randomPool[randomIndex]
      
      this.randomPool.splice(randomIndex, 1)
      this.selectedFoods.add(selectedFood.id)
      
      this.randomResult = selectedFood
    },
    closeModal() {
      this.randomResult = null
    },
    viewSimilarFood() {
      if (!this.randomResult) return
      const category = this.randomResult.category
      const similarFoods = this.foodList.filter(food => food.category === category)
      this.closeModal()
      this.$nextTick(() => {
        alert(`找到 ${similarFoods.length} 家同类${category}美食，请查看列表`)
      })
    },
    refreshData() {
      this.error = ''
      if (this.currentAddress) {
        this.fetchFoodData()
      } else {
        this.requestLocation()
      }
    },
    formatDistance(distance) {
      if (distance >= 1000) {
        return (distance / 1000).toFixed(1) + 'km'
      }
      return distance + 'm'
    },
    extractLocation(address) {
      const locationPatterns = [
        /([^\s市]+(?:街道|镇|乡|路|巷|胡同|小区|大厦|广场|中心))/,
        /([^\s市]+(?:区|县))/,
        /([^\s]+(?:街道|镇|乡))/,
        /^([^\s]+)/
      ]
      for (const pattern of locationPatterns) {
        const match = address.match(pattern)
        if (match && match[1]) {
          const result = match[1].replace(/[市省自治区]/g, '')
          if (result.length > 1 && result.length <= 10) {
            return result
          }
        }
      }
      return ''
    },
    generateMockFoodData(address) {
      const addressHash = address.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
      const locationKeyword = this.extractLocation(address)
      const mockShops = [
        { name: '蜀香阁·川菜馆', category: '中餐' },
        { name: '江南味道·本帮菜', category: '中餐' },
        { name: '老灶台家常菜', category: '中餐' },
        { name: '必胜客', category: '西餐' },
        { name: '王品牛排', category: '西餐' },
        { name: '寿司郎Sushiro', category: '日料' },
        { name: '一风堂拉面', category: '日料' },
        { name: '喜茶HEYTEA', category: '饮品' },
        { name: '星巴克', category: '饮品' },
        { name: '杨国福麻辣烫', category: '小吃' },
        { name: '木屋烧烤', category: '小吃' }
      ]
      return mockShops.map((shop, index) => {
        const locationSuffix = locationKeyword ? `(${locationKeyword}店)` : ''
        return {
          id: addressHash + index,
          name: shop.name,
          shop: shop.name + locationSuffix,
          image: this.generateRestaurantImage(shop.name, ''),
          price: Math.floor(Math.random() * 80) + 15,
          distance: Math.floor(Math.random() * 2800) + 100,
          rating: (Math.random() * 1.5 + 3.5).toFixed(1),
          category: shop.category,
          address: address
        }
      })
    },
    generateRestaurantImage(name, typecode) {
      const emojiMap = {
        '中餐': '🍚', '西餐': '🍝', '日料': '🍣', '饮品': '🥤', '小吃': '🍜', '火锅': '🍲'
      }
      const category = this.getCategoryByTypecode(typecode)
      const emoji = emojiMap[category] || '🍽️'
      const colors = { '中餐': ['#ff6b6b', '#ffa502'], '西餐': ['#7c3aed', '#a855f7'], '日料': ['#06b6d4', '#0ea5e9'], '饮品': ['#10b981', '#34d399'], '小吃': ['#f59e0b', '#fbbf24'], '火锅': ['#ef4444', '#f97316'] }
      const c = colors[category] || ['#6366f1', '#8b5cf6']
      return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><defs><linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" style="stop-color:${c[0]}"/><stop offset="100%" style="stop-color:${c[1]}"/></linearGradient></defs><rect width="300" height="200" fill="url(#bg)"/><text x="150" y="80" font-size="56" text-anchor="middle" dominant-baseline="middle">${emoji}</text><text x="150" y="140" font-family="Arial,sans-serif" font-size="18" fill="white" text-anchor="middle" dominant-baseline="middle" font-weight="bold">${name}</text></svg>`)}`
    },
    generateRandomPrice(typecode) {
      const priceMap = { '050100': 50, '050200': 40, '050300': 60, '050400': 25, '050500': 30, '050600': 20, '050700': 35, '050800': 45, '050900': 55 }
      return Math.floor((priceMap[typecode] || 40) * (Math.random() * 0.8 + 0.6))
    },
    generateRandomRating() {
      return (Math.random() * 1.5 + 3.5).toFixed(1)
    },
    calculateDistance(lat1, lng1, locationStr) {
      const [lng2, lat2] = locationStr.split(',').map(Number)
      const R = 6371e3
      const φ1 = lat1 * Math.PI / 180
      const φ2 = lat2 * Math.PI / 180
      const Δφ = (lat2 - lat1) * Math.PI / 180
      const Δλ = (lng2 - lng1) * Math.PI / 180
      const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2)
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
      return Math.round(R * c)
    },
    getCategoryByTypecode(typecode) {
      if (!typecode) return '中餐'
      const code = typecode.substring(0, 4)
      const categoryMap = { '0501': '中餐', '0502': '中餐', '0503': '中餐', '0504': '快餐', '0505': '小吃', '0506': '饮品', '0507': '蛋糕', '0508': '火锅', '0509': '西餐' }
      return categoryMap[code] || '中餐'
    }
  }
}
</script>

<style>
@import '@fortawesome/fontawesome-free/css/all.min.css';

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

:root {
  --bg-primary: #f8fafc;
  --bg-secondary: #ffffff;
  --bg-accent: #f1f5f9;
  --text-primary: #1e293b;
  --text-secondary: #64748b;
  --text-muted: #94a3b8;
  --primary: #6366f1;
  --primary-hover: #4f46e5;
  --secondary: #e2e8f0;
  --secondary-hover: #cbd5e1;
  --random: #f59e0b;
  --random-hover: #d97706;
  --success: #10b981;
  --error: #ef4444;
  --border: #e2e8f0;
  --shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
  --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
}

body {
  font-family: 'Inter', 'Microsoft YaHei', 'Source Han Sans CN', sans-serif;
  background-color: var(--bg-primary);
  color: var(--text-primary);
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

.app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

/* 顶部导航栏 */
.header {
  background: var(--bg-secondary);
  box-shadow: var(--shadow-sm);
  border-bottom: 1px solid var(--border);
  position: sticky;
  top: 0;
  z-index: 100;
}

.header-content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1rem 1.5rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.logo {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.logo-icon {
  font-size: 1.5rem;
  color: var(--primary);
}

.header h1 {
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--text-primary);
}

.refresh-btn {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  background: var(--bg-accent);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
  font-size: 0.875rem;
  cursor: pointer;
  transition: all 0.2s;
}

.refresh-btn:hover:not(:disabled) {
  background: var(--secondary);
  border-color: var(--secondary-hover);
}

.refresh-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.spinning {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

/* 主内容区 */
.main {
  flex: 1;
  max-width: 1200px;
  margin: 0 auto;
  padding: 1.5rem;
  width: 100%;
}

/* 卡片通用样式 */
.permission-card,
.address-card,
.location-card,
.error-card,
.no-data-card {
  background: var(--bg-secondary);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-md);
  padding: 1.5rem;
  margin-bottom: 1.5rem;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.card-icon {
  font-size: 1.5rem;
  color: var(--primary);
}

.card-header h2 {
  font-size: 1.25rem;
  font-weight: 600;
}

.card-body p {
  color: var(--text-secondary);
  margin-bottom: 0.75rem;
}

.privacy-note {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  color: var(--success);
  background: #f0fdf4;
  padding: 0.75rem;
  border-radius: var(--radius-sm);
}

/* 按钮样式 */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.75rem 1.25rem;
  border: none;
  border-radius: var(--radius-sm);
  font-size: 0.9375rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-primary {
  background: var(--primary);
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: var(--primary-hover);
}

.btn-secondary {
  background: var(--secondary);
  color: var(--text-primary);
}

.btn-secondary:hover:not(:disabled) {
  background: var(--secondary-hover);
}

.btn-random {
  background: var(--random);
  color: white;
}

.btn-random:hover {
  background: var(--random-hover);
}

.btn-block {
  width: 100%;
}

.btn-icon {
  padding: 0.5rem;
  background: var(--bg-accent);
  color: var(--text-secondary);
  border: 1px solid var(--border);
}

.btn-icon:hover {
  background: var(--secondary);
}

.dialog-buttons {
  display: flex;
  gap: 1rem;
  margin-top: 1.5rem;
}

/* 地址输入 */
.input-group {
  position: relative;
  margin-bottom: 1rem;
}

.input-icon {
  position: absolute;
  left: 1rem;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-muted);
}

.address-input {
  width: 100%;
  padding: 0.875rem 1rem 0.875rem 2.75rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  font-size: 0.9375rem;
  transition: all 0.2s;
}

.address-input:focus {
  outline: none;
  border-color: var(--primary);
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
}

/* 当前位置 */
.location-card {
  display: flex;
  justify-content: center;
  align-items: center;
  position: relative;
}

.location-content {
  display: flex;
  align-items: center;
  gap: 1rem;
  text-align: center;
}

.location-icon {
  font-size: 1.5rem;
  color: var(--primary);
}

.location-text {
  text-align: center;
}

.location-label {
  display: block;
  font-size: 0.75rem;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 0.25rem;
}

.current-address {
  font-size: 1.125rem;
  font-weight: 600;
  color: var(--text-primary);
}

.location-card .btn-icon {
  position: absolute;
  right: 1rem;
  top: 50%;
  transform: translateY(-50%);
}

/* 加载状态 */
.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 3rem;
  color: var(--text-secondary);
}

.loading-spinner {
  font-size: 2.5rem;
  color: var(--primary);
  animation: spin 1s linear infinite;
  margin-bottom: 1rem;
}

/* 错误提示 */
.error-card {
  text-align: center;
  background: #fef2f2;
  border: 1px solid #fecaca;
}

.error-icon {
  font-size: 2rem;
  color: var(--error);
  margin-bottom: 0.75rem;
}

.error-card p {
  color: var(--error);
  margin-bottom: 1rem;
}

/* 美食区域 */
.food-section {
  margin-bottom: 2rem;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
}

.section-header h2 {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 1.25rem;
  font-weight: 600;
}

.header-icon {
  color: var(--random);
}

/* 美食网格 */
.food-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1.5rem;
  margin-bottom: 2rem;
}

.food-card {
  background: var(--bg-secondary);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
  transition: all 0.3s;
  border: 1px solid var(--border);
}

.food-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-lg);
}

.food-image-wrapper {
  position: relative;
  height: 160px;
  overflow: hidden;
}

.food-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s;
}

.food-card:hover .food-image {
  transform: scale(1.05);
}

.distance-badge {
  position: absolute;
  top: 0.75rem;
  right: 0.75rem;
  background: rgba(255, 255, 255, 0.95);
  padding: 0.375rem 0.75rem;
  border-radius: var(--radius-sm);
  font-size: 0.75rem;
  display: flex;
  align-items: center;
  gap: 0.375rem;
  box-shadow: var(--shadow-sm);
}

.food-info {
  padding: 1rem;
}

.food-name {
  font-size: 1.0625rem;
  font-weight: 600;
  margin-bottom: 0.5rem;
  color: var(--text-primary);
}

.food-shop {
  font-size: 0.875rem;
  color: var(--text-secondary);
  display: flex;
  align-items: center;
  gap: 0.375rem;
  margin-bottom: 0.75rem;
}

.food-details {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.food-price {
  color: var(--error);
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.food-rating {
  color: var(--random);
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

/* 分页 */
.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.5rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--border);
}

.page-btn {
  padding: 0.5rem 0.75rem;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.2s;
}

.page-btn:hover:not(:disabled) {
  background: var(--bg-accent);
  border-color: var(--primary);
  color: var(--primary);
}

.page-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.page-info {
  font-size: 0.875rem;
  color: var(--text-secondary);
  margin: 0 0.5rem;
}

/* 无数据 */
.no-data-card {
  text-align: center;
  padding: 3rem 2rem;
}

.no-data-icon {
  font-size: 3rem;
  color: var(--text-muted);
  margin-bottom: 1rem;
}

.no-data-card h3 {
  font-size: 1.25rem;
  margin-bottom: 0.5rem;
  color: var(--text-primary);
}

.no-data-card p {
  color: var(--text-secondary);
  margin-bottom: 1.5rem;
}

/* 随机弹窗 */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-card {
  background: var(--bg-secondary);
  border-radius: var(--radius-lg);
  padding: 2rem;
  max-width: 500px;
  width: 90%;
  position: relative;
  box-shadow: var(--shadow-lg);
}

.close-btn {
  position: absolute;
  top: 1rem;
  right: 1rem;
  background: var(--bg-accent);
  border: none;
  width: 2rem;
  height: 2rem;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: var(--text-secondary);
  transition: all 0.2s;
}

.close-btn:hover {
  background: var(--secondary);
  color: var(--text-primary);
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  margin-bottom: 1.5rem;
}

.modal-icon {
  font-size: 1.5rem;
  color: var(--random);
}

.modal-header h2 {
  font-size: 1.25rem;
  font-weight: 600;
}

.random-food {
  display: flex;
  gap: 1.5rem;
  margin-bottom: 2rem;
}

.random-food-image {
  width: 150px;
  height: 150px;
  object-fit: cover;
  border-radius: var(--radius-md);
}

.random-food-info {
  flex: 1;
}

.random-food-name {
  font-size: 1.375rem;
  font-weight: 600;
  margin-bottom: 0.5rem;
}

.random-food-shop {
  font-size: 0.9375rem;
  color: var(--text-secondary);
  display: flex;
  align-items: center;
  gap: 0.375rem;
  margin-bottom: 1rem;
}

.random-food-details {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.detail-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.9375rem;
  color: var(--text-secondary);
}

.modal-buttons {
  display: flex;
  gap: 1rem;
}

.modal-buttons .btn {
  flex: 1;
}

/* 页脚 */
.footer {
  background: var(--bg-secondary);
  border-top: 1px solid var(--border);
  padding: 1.5rem;
  margin-top: auto;
}

.footer-content {
  max-width: 1200px;
  margin: 0 auto;
  text-align: center;
}

.footer-desc,
.footer-privacy {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  color: var(--text-secondary);
  margin-bottom: 0.5rem;
}

.footer-privacy {
  color: var(--success);
}

/* 过渡动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s, transform 0.3s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.3s;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .header-content {
    padding: 1rem;
  }

  .header h1 {
    font-size: 1rem;
  }

  .refresh-btn span {
    display: none;
  }

  .main {
    padding: 1rem;
  }

  .dialog-buttons {
    flex-direction: column;
  }

  .food-grid {
    grid-template-columns: 1fr;
  }

  .section-header {
    flex-direction: column;
    gap: 1rem;
    align-items: flex-start;
  }

  .section-header .btn-random {
    width: 100%;
  }

  .random-food {
    flex-direction: column;
  }

  .random-food-image {
    width: 100%;
    height: 200px;
  }

  .modal-card {
    width: 95%;
    padding: 1.5rem;
  }

  .modal-buttons {
    flex-direction: column;
  }
}

@media (max-width: 480px) {
  .logo-icon {
    font-size: 1.25rem;
  }

  .header h1 {
    font-size: 0.875rem;
  }

  .food-image-wrapper {
    height: 140px;
  }
}
</style>
