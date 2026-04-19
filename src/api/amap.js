const AMAP_KEY = import.meta.env.VITE_AMAP_KEY
const BASE_URL = import.meta.env.DEV ? '/amap-api' : 'https://restapi.amap.com'

export async function geocodeAddress(address) {
  const url = `${BASE_URL}/v3/geocode/geo?key=${AMAP_KEY}&address=${encodeURIComponent(address)}&output=JSON`
  const response = await fetch(url)
  const data = await response.json()
  if (data.status === '1' && data.geocodes && data.geocodes.length > 0) {
    const location = data.geocodes[0].location
    const [longitude, latitude] = location.split(',')
    return { longitude, latitude }
  }
  throw new Error('地址解析失败')
}

export async function fetchNearbyRestaurants(latitude, longitude) {
  const location = `${longitude},${latitude}`
  const types = '050100|050200|050300|050400|050500|050600|050700|050800|050900'
  const url = `${BASE_URL}/v3/place/around?key=${AMAP_KEY}&location=${location}&types=${types}&radius=3000&sortrule=weight&page_size=50&output=JSON`
  const response = await fetch(url)
  const data = await response.json()
  if (data.status === '1' && data.pois) {
    return data.pois
  }
  throw new Error('获取附近餐厅失败')
}
